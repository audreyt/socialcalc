#!/usr/bin/env node
// Builds and checks verified Bend cores in core/<name>/{kernel,LAWS,PROOF}.bend.
//
//   node scripts/core.mjs build   prove every core, emit js/<name>-kernel.generated.js, update lock
//   node scripts/core.mjs check   prove again, re-emit to a temp dir, compare with committed files

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const lockPath = join(root, "core/core.lock.json");
const SOURCES = ["kernel.bend", "LAWS.bend", "PROOF.bend"];

/** @returns {string[]} */
export const cores = () => {
  const list = readdirSync(join(root, "core"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  if (list.length === 0) {
    throw new Error("core/: expected at least one core directory");
  }
  return list;
};

/** @param {string} name */
const outputPath = (name) => `js/${name}-kernel.generated.js`;

/** @param {string} name */
function kernelConstName(name) {
  const pascal = name
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join("");
  const ident = `${pascal}Kernel`;
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(ident)) {
    throw new Error(`core/${name}: invalid kernel identifier "${ident}"`);
  }
  return ident;
}

/** @param {Buffer | string} buf */
const sha256Buffer = (buf) => createHash("sha256").update(buf).digest("hex");
/** @param {string} path */
const sha256File = (path) => sha256Buffer(readFileSync(path));

/**
 * Hashes of everything a core is made of. Tests compare this with core/core.lock.json.
 * @param {string} name
 * @returns {Record<string, string>}
 */
export function coreFiles(name) {
  const files = [...SOURCES.map((file) => `core/${name}/${file}`), outputPath(name)];
  return Object.fromEntries(files.map((file) => [file, sha256File(join(root, file))]));
}

/**
 * Wraps a Bend-emitted ES module (which ends with one `export default { ... };`)
 * into a global script defining `const <Name>Kernel = (function () { ... })();`
 * for SocialCalc's concatenated UMD factory.
 * @param {string} name
 * @param {string} moduleSource
 * @param {string} compilerVersion
 * @returns {string}
 */
export function wrapEmittedModule(name, moduleSource, compilerVersion) {
  const version = compilerVersion.trim();
  if (!version) {
    throw new Error(`core/${name}: compilerVersion is required`);
  }
  const normalized = moduleSource.replace(/\r\n/g, "\n");
  const defaultMatches = [...normalized.matchAll(/(?:^|[;\n])[ \t]*export[ \t]+default\b/g)];
  if (defaultMatches.length !== 1) {
    throw new Error(
      `core/${name}: expected exactly 1 default export in Bend output, found ${defaultMatches.length}`,
    );
  }
  const match = /(^|[;\n])[ \t]*export[ \t]+default[ \t]+(\{[\s\S]*\});[ \t]*\n?$/.exec(normalized);
  if (!match) {
    throw new Error(
      `core/${name}: Bend output must end with a single default object export (\`export default { ... };\`)`,
    );
  }
  const prefix = normalized.slice(0, match.index + match[1].length);
  if (/(?:^|[;\n])[ \t]*(?:export|import)\b/.test(prefix)) {
    throw new Error(`core/${name}: unexpected ES module import/export statement in Bend output`);
  }
  const exportedObject = match[2];
  if (/(?:^|[;\n])[ \t]*(?:export|import)\b/.test(exportedObject)) {
    throw new Error(`core/${name}: unexpected ES module statement inside default export object`);
  }

  const constName = kernelConstName(name);
  const versionText = `Bend ${version.replace(/^bend\s+/i, "")}`;
  const sep = match[1] === ";" ? ";\n" : match[1];
  const body = `${normalized.slice(0, match.index)}${sep}return ${exportedObject};`.trimEnd();

  return [
    `// Generated from core/${name}/kernel.bend (proved by LAWS.bend and PROOF.bend) — do not edit.`,
    `// Regenerate with: node scripts/core.mjs build`,
    `// Runtime helpers emitted by ${versionText} (https://github.com/bendlang/bend): Copyright 2026 HigherOrderCO, Apache-2.0 (see LICENSE.txt and LEGAL.txt).`,
    `/** @type {${constName}Api} */`,
    `const ${constName} = (function () {`,
    `"use strict";`,
    body,
    `})();`,
    "",
  ].join("\n");
}

const run = (command, args, options = {}) =>
  execFileSync(command, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });

/** Bend can exit 0 with open or false laws, so the exact verdict line decides. */
function prove(name) {
  const verdict = run("bend", ["PROOF.bend", "--verdict"], { cwd: join(root, "core", name) });
  const lines = verdict.replace(/\r\n/g, "\n").trim().split("\n");
  if (lines.length !== 1 || lines[0] !== "ALL PROOFS CHECK") {
    throw new Error(`core/${name}: ${verdict.trim()}`);
  }
}

function emitWrapped(name, scratchDir, compilerVersion) {
  const rawPath = join(scratchDir, `${name}.mjs`);
  run("bend", ["kernel.bend", "-o", rawPath], { cwd: join(root, "core", name) });
  const raw = readFileSync(rawPath, "utf8");
  return wrapEmittedModule(name, raw, compilerVersion);
}

const bendVersion = () => run("bend", ["version"]).trim();

function build() {
  const version = bendVersion();
  const scratch = mkdtempSync(join(tmpdir(), "socialcalc-core-"));
  try {
    for (const name of cores()) {
      prove(name);
      const wrapped = emitWrapped(name, scratch, version);
      writeFileSync(join(root, outputPath(name)), wrapped);
      console.log(`PROVED ${name}`);
    }
    const files = Object.assign({}, ...cores().map(coreFiles));
    writeFileSync(lockPath, `${JSON.stringify({ bend: version, files }, null, 2)}\n`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function check() {
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  const foundBend = bendVersion();
  if (foundBend !== lock.bend) {
    throw new Error(`core/core.lock.json needs ${lock.bend}, found ${foundBend}`);
  }
  const coreList = cores();
  const expectedKeys = coreList
    .flatMap((name) => [...SOURCES.map((file) => `core/${name}/${file}`), outputPath(name)])
    .sort();
  const lockKeys = Object.keys(lock.files ?? {}).sort();
  if (
    expectedKeys.length !== lockKeys.length ||
    expectedKeys.some((key, index) => key !== lockKeys[index])
  ) {
    throw new Error("core/core.lock.json file list differs from core/ directories: run build");
  }

  const scratch = mkdtempSync(join(tmpdir(), "socialcalc-core-"));
  try {
    for (const name of coreList) {
      prove(name);
      const freshPath = join(scratch, `${name}-kernel.generated.js`);
      writeFileSync(freshPath, emitWrapped(name, scratch, foundBend));
      const committedRel = outputPath(name);
      const committedPath = join(root, committedRel);
      const freshHash = sha256File(freshPath);
      const committedHash = sha256File(committedPath);
      if (freshHash !== committedHash) {
        throw new Error(`${committedRel} differs from freshly emitted output: run build`);
      }
      if (freshHash !== lock.files[committedRel]) {
        throw new Error(`${committedRel} is stale vs core/core.lock.json: run build`);
      }
      for (const [file, hash] of Object.entries(coreFiles(name))) {
        if (lock.files[file] !== hash) {
          throw new Error(`${file} differs from core/core.lock.json: run build`);
        }
      }
      console.log(`PROVED ${name}`);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const commands = { build, check };
  const [name] = process.argv.slice(2);
  const command = Object.hasOwn(commands, name ?? "") ? commands[name] : null;
  if (!command || process.argv.length !== 3) {
    console.error("usage: node scripts/core.mjs build | check");
    process.exit(2);
  }
  command();
}
