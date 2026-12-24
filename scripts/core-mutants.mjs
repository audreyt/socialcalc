#!/usr/bin/env node
// Plants small single-fault mutations into a Bend core's kernel.bend and runs
// PROOF.bend against each in a temporary copy. A survivor shows for certain
// that no law forbids that change (or that it makes no difference); zero
// survivors does NOT show that LAWS.bend is complete, because helper lemmas
// and proof scripts in PROOF.bend break on nearly any kernel edit.
// Manual tool — not wired into CI or release gates.
//
//   node scripts/core-mutants.mjs [core] [--jobs N]

import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { coreDir, cores, SOURCES } from "./core.mjs";

const TIMEOUT_MS = 60_000;
const [KERNEL_FILE, , PROOF_FILE] = SOURCES;

const CMP_NEIGHBORS = {
  is_lt: ["is_le", "is_gt", "is_eq"],
  is_le: ["is_lt", "is_ge", "is_eq"],
  is_gt: ["is_ge", "is_lt", "is_eq"],
  is_ge: ["is_gt", "is_le", "is_eq"],
  is_eq: ["is_lt", "is_le", "is_gt", "is_ge"],
};

const activeChildren = new Set();
const scratchDirs = new Set();
let interrupted = false;

function killGroup(child) {
  if (!child.pid) return;
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch (error) {
    if (error?.code !== "ESRCH") {
      try {
        child.kill("SIGKILL");
      } catch {
        // Child exited between the process-group kill and fallback kill.
      }
    }
  }
}

function cleanupAll() {
  for (const child of activeChildren) killGroup(child);
  activeChildren.clear();
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
  scratchDirs.clear();
}

function runBend(args, cwd) {
  if (interrupted) return Promise.resolve({ ok: false, timedOut: false, firstLine: "interrupted" });
  return new Promise((done) => {
    const child = spawn("bend", args, { cwd, stdio: ["ignore", "pipe", "pipe"], detached: true });
    activeChildren.add(child);
    let out = "";
    let timedOut = false;
    let settled = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup(child);
    }, TIMEOUT_MS);
    timer.unref();
    for (const s of [child.stdout, child.stderr]) {
      s.setEncoding("utf8");
      s.on("data", (chunk) => (out += chunk));
    }
    const finish = (code, err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      activeChildren.delete(child);
      const firstLine =
        (err ? err.message : out)
          .split(/\r?\n/)
          .map((line) => line.trim())
          .find(Boolean) ?? "";
      done({
        ok: !timedOut && !err && code === 0 && firstLine === "ALL PROOFS CHECK",
        timedOut,
        firstLine,
      });
    };
    child.on("error", (err) => finish(null, err));
    child.on("close", (code) => finish(code, null));
  });
}

// ---- Lightweight Bend parser ----

function stripComment(line) {
  const idx = line.indexOf("#");
  return idx === -1
    ? { code: line, comment: "" }
    : { code: line.slice(0, idx), comment: line.slice(idx) };
}

const indentOf = (line) => line.length - line.trimStart().length;

function findClose(str, openIdx, openCh, closeCh) {
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === openCh) depth++;
    else if (str[i] === closeCh && --depth === 0) return i;
  }
  return -1;
}

function splitTop(str, sep) {
  const parts = [];
  const depth = [0, 0, 0, 0];
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const open = "({<[".indexOf(ch);
    const close =
      ch === ">" && (str[i - 1] === "-" || str[i - 1] === "=") ? -1 : ")}>]".indexOf(ch);
    if (open !== -1) depth[open]++;
    else if (close !== -1) depth[close]--;
    else if (
      depth.every((d) => d === 0) &&
      (sep === "," ? ch === "," : ch === " " || ch === "\t")
    ) {
      if (sep === "," || i > start) parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  if (sep === "," || start < str.length) parts.push(str.slice(start));
  return parts;
}

function unwrapArg(typeStr, wrapper) {
  if (!typeStr?.startsWith(`${wrapper}<`) || !typeStr.endsWith(">")) return null;
  return (
    splitTop(typeStr.slice(wrapper.length + 1, -1), ",")
      .at(-1)
      ?.trim() ?? null
  );
}

function bindPattern(pattern, expectedType, ctorInfo, env) {
  const trimmed = pattern.trim();
  const varMatch = /^[+-]?([a-z_][A-Za-z0-9_]*)$/.exec(trimmed);
  if (varMatch) {
    if (varMatch[1] !== "_" && expectedType) env.set(varMatch[1], expectedType);
    return;
  }
  const ctorMatch = /^([A-Z][A-Za-z0-9_]*)\{/.exec(trimmed);
  if (!ctorMatch) return;
  const open = ctorMatch[0].length - 1;
  const close = findClose(trimmed, open, "{", "}");
  const inner = close === -1 ? "" : trimmed.slice(open + 1, close).trim();
  if (!inner) return;
  const parts = splitTop(inner, ",");
  const fields = ctorInfo.get(ctorMatch[1]);
  if (fields) {
    for (let k = 0; k < parts.length && k < fields.length; k++) {
      bindPattern(parts[k], fields[k].type, ctorInfo, env);
    }
  } else if (ctorMatch[1] === "Some") {
    bindPattern(parts[0], unwrapArg(expectedType, "Maybe"), ctorInfo, env);
  } else if (ctorMatch[1] === "Con") {
    bindPattern(parts[0], unwrapArg(expectedType, "List"), ctorInfo, env);
    if (parts[1]) bindPattern(parts[1], expectedType, ctorInfo, env);
  } else {
    for (const part of parts) bindPattern(part, null, ctorInfo, env);
  }
}

function parseKernel(src) {
  const lines = src.split("\n");
  const ctorInfo = new Map();
  const siblings = new Map();
  const exprLines = [];
  const matches = [];
  const skip = new Set();

  // Pass 1: data types, sibling constructors, and non-expression blocks.
  for (let i = 0; i < lines.length; ) {
    const trimmed = stripComment(lines[i]).code.trim();
    const ind = indentOf(lines[i]);
    if (!trimmed || trimmed.startsWith("import ")) {
      skip.add(i++);
      continue;
    }
    if (/^type\s+[A-Za-z0-9_.]+\s+is\s+Data\s*:/.test(trimmed)) {
      const ctors = [];
      skip.add(i++);
      while (
        i < lines.length &&
        (!stripComment(lines[i]).code.trim() || indentOf(lines[i]) > ind)
      ) {
        const sub = stripComment(lines[i]).code;
        skip.add(i++);
        const cm = /^\s*([A-Za-z0-9_.]+)\s*\{([^}]*)\}/.exec(sub);
        if (!cm) continue;
        const fields = cm[2].trim()
          ? splitTop(cm[2].trim(), ",")
              .map((p) => /^\s*[+-]?([A-Za-z0-9_]+)\s*:\s*(.+?)\s*$/.exec(p))
              .filter(Boolean)
              .map((fm) => ({ name: fm[1], type: fm[2] }))
          : [];
        ctors.push({ name: cm[1], sig: fields.map((f) => f.type).join("|") });
        ctorInfo.set(cm[1], fields);
      }
      for (const c of ctors) {
        const sibs = ctors.filter((o) => o.name !== c.name && o.sig === c.sig).map((o) => o.name);
        if (sibs.length > 0) siblings.set(c.name, sibs);
      }
      continue;
    }
    if (/^law\s+/.test(trimmed)) {
      skip.add(i++);
      while (
        i < lines.length &&
        (!stripComment(lines[i]).code.trim() || indentOf(lines[i]) > ind)
      ) {
        skip.add(i++);
      }
      continue;
    }
    i++;
  }

  // Pass 2: function signatures, match blocks, case bindings, expression lines.
  let defEnv = new Map();
  const active = [];
  for (let i = 0; i < lines.length; i++) {
    if (skip.has(i)) continue;
    const trimmed = stripComment(lines[i]).code.trim();
    const ind = indentOf(lines[i]);
    while (active.length > 0 && ind <= active.at(-1).indent) active.pop();

    if (ind === 0 && /^def\s+/.test(trimmed)) {
      let sig = trimmed;
      while (!sig.endsWith(":") && i + 1 < lines.length) {
        sig += ` ${stripComment(lines[++i]).code.trim()}`;
      }
      defEnv = new Map();
      const open = sig.indexOf("(");
      const close = open === -1 ? -1 : findClose(sig, open, "(", ")");
      if (close !== -1) {
        for (const p of splitTop(sig.slice(open + 1, close), ",")) {
          const pm = /^\s*[+-]?([a-z_][A-Za-z0-9_]*)\s*:\s*(.+?)\s*$/.exec(p);
          if (pm) defEnv.set(pm[1], pm[2]);
        }
      }
      continue;
    }
    if (/^match\b.*:\s*$/.test(trimmed)) {
      const parentEnv = active.at(-1)?.branches.at(-1)?.env ?? defEnv;
      const scrutinees = trimmed
        .slice(5, -1)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((v) => parentEnv.get(v) ?? null);
      const block = { indent: ind, scrutinees, branches: [] };
      matches.push(block);
      active.push(block);
      continue;
    }
    if (/^case\b.*:\s*$/.test(trimmed)) {
      const top = active.at(-1);
      const env = new Map(active.at(-2)?.branches.at(-1)?.env ?? defEnv);
      const pats = splitTop(trimmed.slice(4, -1).trim(), " ");
      for (let k = 0; k < pats.length; k++) {
        bindPattern(pats[k], top?.scrutinees[k] ?? null, ctorInfo, env);
      }
      top?.branches.push({ indent: ind, start: -1, end: -1, env });
      continue;
    }
    const branch = active.at(-1)?.branches.at(-1);
    const env = branch && ind > branch.indent ? branch.env : defEnv;
    if (branch && ind > branch.indent) {
      if (branch.start === -1) branch.start = i;
      branch.end = i;
    }
    exprLines.push({ index: i, env });
  }

  return { lines, exprLines, siblings, matches };
}

// ---- Mutant generation ----

/** Generates all single-fault mutants of a Bend `kernel.bend` source string. */
export function generateMutants(src) {
  const { lines, exprLines, siblings, matches } = parseKernel(src);
  const mutants = [];
  const seen = new Set([src]);

  function add(idx, nextLine) {
    if (nextLine === lines[idx]) return;
    const copy = lines.slice();
    copy[idx] = nextLine;
    const source = copy.join("\n");
    if (seen.has(source)) return;
    seen.add(source);
    mutants.push({ line: idx + 1, old: lines[idx].trim(), next: nextLine.trim(), source });
  }

  for (const { index: i, env } of exprLines) {
    const { code, comment } = stripComment(lines[i]);
    if (!code.trim()) continue;
    const put = (start, end, text) =>
      add(i, code.slice(0, start) + text + code.slice(end) + comment);

    for (const m of code.matchAll(/\b(is_lt|is_le|is_gt|is_ge|is_eq)\b/g)) {
      for (const nb of CMP_NEIGHBORS[m[1]]) put(m.index, m.index + m[1].length, nb);
    }
    for (const m of code.matchAll(/\b(is_lt|is_le|is_gt|is_ge|is_eq)\s*\(/g)) {
      const open = m.index + m[0].length - 1;
      const close = findClose(code, open, "(", ")");
      const parts = close === -1 ? [] : splitTop(code.slice(open + 1, close), ",");
      if (parts.length === 2 && parts[0].trim() !== parts[1].trim()) {
        put(open + 1, close, `${parts[1].trim()}, ${parts[0].trim()}`);
      }
    }
    for (const m of code.matchAll(/\b(\d+)n\b/g)) {
      const val = BigInt(m[1]);
      put(m.index, m.index + m[0].length, `${val + 1n}n`);
      if (val > 0n) put(m.index, m.index + m[0].length, `${val - 1n}n`);
    }
    for (const [re, a, b] of [
      [/\bNat\.(add|sub)\b/g, "Nat.add", "Nat.sub"],
      [/\b(True|False)\{\}/g, "True{}", "False{}"],
      [/\bBool\.(and|or)\b/g, "Bool.and", "Bool.or"],
    ]) {
      for (const m of code.matchAll(re)) put(m.index, m.index + m[0].length, m[0] === a ? b : a);
    }
    for (const m of code.matchAll(/\bSome\{/g)) {
      const close = findClose(code, m.index + m[0].length - 1, "{", "}");
      if (close !== -1) put(m.index, close + 1, "None{}");
    }
    for (const m of code.matchAll(/\b([A-Z][A-Za-z0-9_]*)\{/g)) {
      for (const sib of siblings.get(m[1]) ?? []) put(m.index, m.index + m[1].length, sib);
    }
    for (const m of code.matchAll(/\b([A-Za-z_][A-Za-z0-9_.]*)\s*([({])/g)) {
      const open = m.index + m[0].length - 1;
      const close = findClose(code, open, m[2], m[2] === "(" ? ")" : "}");
      const parts = close === -1 ? [] : splitTop(code.slice(open + 1, close), ",");
      if (parts.length < 2) continue;
      const args = parts.map((p) => {
        const name = p.trim();
        return { name, ty: /^[a-z_][A-Za-z0-9_]*$/.test(name) ? (env.get(name) ?? null) : null };
      });
      for (let a = 0; a < args.length; a++) {
        for (let b = a + 1; args[a].ty && b < args.length; b++) {
          if (args[b].ty !== args[a].ty || args[b].name === args[a].name) continue;
          const swapped = parts.slice();
          swapped[a] = parts[a].replace(args[a].name, args[b].name);
          swapped[b] = parts[b].replace(args[b].name, args[a].name);
          put(open + 1, close, swapped.join(","));
        }
      }
    }
  }

  for (const m of matches) {
    const singles = m.branches.filter((b) => b.start !== -1 && b.end === b.start);
    for (let a = 0; a < singles.length; a++) {
      for (let b = a + 1; b < singles.length; b++) {
        const iA = singles[a].start;
        const iB = singles[b].start;
        const pA = stripComment(lines[iA]);
        const pB = stripComment(lines[iB]);
        const tA = pA.code.trim();
        const tB = pB.code.trim();
        if (tA === tB) continue;
        const copy = lines.slice();
        copy[iA] = " ".repeat(indentOf(lines[iA])) + tB + pA.comment;
        copy[iB] = " ".repeat(indentOf(lines[iB])) + tA + pB.comment;
        const source = copy.join("\n");
        if (seen.has(source)) continue;
        seen.add(source);
        mutants.push({
          line: iA + 1,
          otherLine: iB + 1,
          old: `${tA} | ${tB}`,
          next: `${tB} | ${tA}`,
          source,
        });
      }
    }
  }

  return mutants;
}

// ---- Proof runner & CLI ----

async function runPool(items, concurrency, worker) {
  const results = Array.from({ length: items.length });
  let next = 0;
  const runOne = async () => {
    while (!interrupted) {
      const idx = next++;
      if (idx >= items.length) return;
      results[idx] = await worker(items[idx], idx);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, runOne));
  return results;
}

async function checkCore(target, jobs) {
  const files = {};
  for (const file of SOURCES) {
    const full = join(target.dir, file);
    if (!existsSync(full)) throw new Error(`missing required file: ${full}`);
    files[file] = readFileSync(full, "utf8");
  }

  const scratch = mkdtempSync(join(tmpdir(), "socialcalc-core-mutants-"));
  scratchDirs.add(scratch);
  try {
    const baseDir = join(scratch, "baseline");
    mkdirSync(baseDir);
    for (const file of SOURCES) writeFileSync(join(baseDir, file), files[file]);
    const base = await runBend([PROOF_FILE], baseDir);
    rmSync(baseDir, { recursive: true, force: true });
    if (!base.ok) {
      throw new Error(
        `${target.name}: unchanged kernel failed proof check (${base.timedOut ? "timeout" : base.firstLine || "unknown error"})`,
      );
    }

    const mutants = generateMutants(files[KERNEL_FILE]);
    if (mutants.length === 0) {
      console.log(`${target.name}: 0 rejected, 0 survived, 0 invalid, 0 timeout`);
      return false;
    }

    const outcomes = await runPool(mutants, jobs, async (mutant, idx) => {
      const dir = join(scratch, `m-${idx}`);
      mkdirSync(dir);
      try {
        for (const file of SOURCES) {
          writeFileSync(join(dir, file), file === KERNEL_FILE ? mutant.source : files[file]);
        }
        const proof = await runBend([PROOF_FILE], dir);
        if (proof.timedOut) return { mutant, outcome: "timeout" };
        if (proof.ok) return { mutant, outcome: "survived" };
        const check = await runBend([KERNEL_FILE, "--check-only"], dir);
        if (check.timedOut) return { mutant, outcome: "timeout" };
        return { mutant, outcome: check.ok ? "rejected" : "invalid" };
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    const counts = { rejected: 0, survived: 0, invalid: 0, timeout: 0 };
    for (const entry of outcomes) {
      if (!entry) continue;
      counts[entry.outcome]++;
      if (entry.outcome === "survived" || entry.outcome === "timeout") {
        const tag = entry.outcome === "survived" ? "SURVIVED" : "TIMEOUT ";
        const loc = entry.mutant.otherLine
          ? `${target.displayKernel}:${entry.mutant.line},${entry.mutant.otherLine}`
          : `${target.displayKernel}:${entry.mutant.line}`;
        console.log(`${tag} ${loc}  ${entry.mutant.old}  ->  ${entry.mutant.next}`);
      }
    }
    console.log(
      `${target.name}: ${counts.rejected} rejected, ${counts.survived} survived, ${counts.invalid} invalid, ${counts.timeout} timeout`,
    );
    return counts.survived === 0 && counts.timeout === 0 && counts.rejected > 0;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
    scratchDirs.delete(scratch);
  }
}

function usage() {
  console.error("usage: node scripts/core-mutants.mjs [core] [--jobs N]");
  process.exit(2);
}

function parseArgs(argv) {
  let target = null;
  let jobs = Math.min(8, Math.max(1, availableParallelism()));
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--jobs" || arg === "-j" || arg.startsWith("--jobs=")) {
      const raw = arg.startsWith("--jobs=") ? arg.slice(7) : argv[++i];
      if (!raw || !/^\d+$/.test(raw) || Number(raw) < 1) usage();
      jobs = Number(raw);
    } else if (arg.startsWith("-") || target) {
      usage();
    } else {
      target = arg;
    }
  }
  return { target, jobs };
}

function resolveTargets(target) {
  const known = cores();
  if (!target) {
    return known.map((name) => ({
      name,
      dir: coreDir(name),
      displayKernel: `core/${name}/${KERNEL_FILE}`,
    }));
  }
  if (known.includes(target)) {
    return [{ name: target, dir: coreDir(target), displayKernel: `core/${target}/${KERNEL_FILE}` }];
  }
  const resolved = resolve(target);
  if (existsSync(resolved) && statSync(resolved).isDirectory()) {
    return [{ name: target, dir: resolved, displayKernel: join(target, KERNEL_FILE) }];
  }
  console.error(`unknown core "${target}" (available: ${known.join(", ")})`);
  process.exit(2);
}

async function main() {
  for (const [signal, code] of [
    ["SIGINT", 130],
    ["SIGTERM", 143],
  ]) {
    process.on(signal, () => {
      interrupted = true;
      cleanupAll();
      process.exit(code);
    });
  }
  process.on("exit", cleanupAll);

  const { target, jobs } = parseArgs(process.argv.slice(2));
  let ok = true;
  for (const entry of resolveTargets(target)) {
    if (!(await checkCore(entry, jobs))) ok = false;
  }
  if (!ok) process.exit(1);
}

const isMain =
  Boolean(process.argv[1]) &&
  realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
