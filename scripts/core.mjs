#!/usr/bin/env node
// Builds and checks verified Bend cores in core/<name>/{kernel,LAWS,PROOF}.bend.
//
//   node scripts/core.mjs build   prove every core, emit js/<name>-kernel.generated.js, update lock
//   node scripts/core.mjs check   prove again, re-emit to a temp dir, compare with committed files

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { parse } from "@babel/parser";
import { minify } from "vite-plus";

const root = fileURLToPath(new URL("..", import.meta.url));
const lockPath = join(root, "core/core.lock.json");
export const SOURCES = ["kernel.bend", "LAWS.bend", "PROOF.bend"];

/** @param {string} name */
export const coreDir = (name) => join(root, "core", name);

/** Public functions each core is allowed and required to expose. */
const CORE_EXPORTS = {
  "formula-ref": ["adjust", "offset", "replace"],
  workday: [
    "decode_weekend_code",
    "is_legal_mask",
    "is_working_day",
    "workday_step",
    "networkdays_count",
  ],
  "array-shape": [
    "plan_rect",
    "transpose_dims",
    "transpose_pos",
    "choose_indices",
    "select_extent",
    "tocol_filter",
    "plan_wrap",
    "wrap_slot",
    "plan_expand",
    "expand_is_src",
    "plan_stack",
    "stack_is_src",
    "coerce_scalar",
    "variadic_item_action",
  ],
  "spill-pivot": [
    "plan_rect_status",
    "classify_claim",
    "classify_resize",
    "keep_unique",
    "stable_tie",
    "classify_filter_mask",
    "classify_filter_result",
    "type_rank",
    "compare_group_key",
    "agg_contributes",
    "agg_status",
    "has_claim_collision",
    "scan_mutation_decision",
    "classify_cell_edit",
  ],
};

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
 * Wraps a Bend-emitted ES module (ending with one `export default { ... };`)
 * into a global script defining `const <Name>Kernel = (function () { ... })();`,
 * keeping only the core's public exports and pruning unreachable Bend runtime
 * helpers with Oxc (without mangling or stripping whitespace).
 * @param {string} name
 * @param {string} moduleSource
 * @param {string} compilerVersion
 * @returns {Promise<string>}
 */
export async function wrapEmittedModule(name, moduleSource, compilerVersion) {
  const version = compilerVersion.trim();
  if (!version) {
    throw new Error(`core/${name}: compilerVersion is required`);
  }
  const requiredExports = Object.hasOwn(CORE_EXPORTS, name) ? CORE_EXPORTS[name] : null;
  if (!requiredExports) {
    throw new Error(`core/${name}: missing public export list in CORE_EXPORTS`);
  }

  const normalized = moduleSource.replace(/\r\n/g, "\n");
  const ast = parse(normalized, { sourceType: "module" });
  const body = ast.program.body;
  const defaultDecls = body.filter((stmt) => stmt.type === "ExportDefaultDeclaration");
  if (defaultDecls.length !== 1) {
    throw new Error(
      `core/${name}: expected exactly 1 default export in Bend output, found ${defaultDecls.length}`,
    );
  }
  const hasOtherModuleSyntax = body.some(
    (stmt) =>
      stmt.type === "ImportDeclaration" ||
      stmt.type === "ExportNamedDeclaration" ||
      stmt.type === "ExportAllDeclaration",
  );
  if (hasOtherModuleSyntax) {
    throw new Error(`core/${name}: unexpected ES module import/export statement in Bend output`);
  }
  const lastStmt = body.at(-1);
  if (
    !lastStmt ||
    lastStmt.type !== "ExportDefaultDeclaration" ||
    lastStmt.declaration.type !== "ObjectExpression"
  ) {
    throw new Error(
      `core/${name}: Bend output must end with a single default object export (\`export default { ... };\`)`,
    );
  }

  /** @type {Map<string, string>} */
  const exportedProps = new Map();
  for (const prop of lastStmt.declaration.properties) {
    if (prop.type !== "ObjectProperty" || prop.computed) {
      throw new Error(`core/${name}: unsupported property shape in Bend default export`);
    }
    const key =
      prop.key.type === "StringLiteral"
        ? prop.key.value
        : prop.key.type === "Identifier"
          ? prop.key.name
          : null;
    if (!key) {
      throw new Error(`core/${name}: unsupported property key in Bend default export`);
    }
    exportedProps.set(key, normalized.slice(prop.start ?? 0, prop.end ?? 0));
  }

  const missing = requiredExports.filter((fn) => !exportedProps.has(fn));
  if (missing.length > 0) {
    throw new Error(`core/${name}: Bend output missing required export(s): ${missing.join(", ")}`);
  }

  const constName = kernelConstName(name);
  const keptProps = requiredExports.map((fn) => `  ${exportedProps.get(fn)},`).join("\n");
  const prefix = normalized.slice(0, lastStmt.start ?? 0).trimEnd();
  const iife = [
    `const ${constName} = (function () {`,
    `"use strict";`,
    prefix,
    `return {`,
    keptProps,
    `};`,
    `})();`,
    "",
  ].join("\n");

  const pruned = await minify(outputPath(name), iife, {
    compress: {
      unused: true,
      joinVars: false,
      sequences: false,
    },
    mangle: false,
    codegen: {
      removeWhitespace: false,
      legalComments: "none",
    },
  });
  if (pruned.errors.length > 0) {
    throw new Error(
      `core/${name}: failed to prune generated JS:\n${pruned.errors.map((e) => e.message).join("\n")}`,
    );
  }

  const versionText = `Bend ${version.replace(/^bend\s+/i, "")}`;
  return [
    `// Generated from core/${name}/kernel.bend (proved by LAWS.bend and PROOF.bend) — do not edit.`,
    `// Regenerate with: node scripts/core.mjs build`,
    `// Runtime helpers emitted by ${versionText} (https://github.com/bendlang/bend): Copyright 2026 HigherOrderCO, Apache-2.0 (see LICENSE.txt and LEGAL.txt).`,
    `/** @type {${constName}Api} */`,
    pruned.code.trimEnd(),
    "",
  ].join("\n");
}

const run = (command, args, options = {}) =>
  execFileSync(command, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });

/** Bend can exit 0 with open or false laws, so the exact verdict line decides. */
function prove(name) {
  const verdict = run("bend", ["PROOF.bend", "--verdict"], { cwd: coreDir(name) });
  const lines = verdict.replace(/\r\n/g, "\n").trim().split("\n");
  if (lines.length !== 1 || lines[0] !== "ALL PROOFS CHECK") {
    throw new Error(`core/${name}: ${verdict.trim()}`);
  }
}

async function emitWrapped(name, scratchDir, compilerVersion) {
  const rawPath = join(scratchDir, `${name}.mjs`);
  run("bend", ["kernel.bend", "-o", rawPath], { cwd: coreDir(name) });
  const raw = readFileSync(rawPath, "utf8");
  return wrapEmittedModule(name, raw, compilerVersion);
}

const bendVersion = () => run("bend", ["version"]).trim();

async function build() {
  const version = bendVersion();
  const scratch = mkdtempSync(join(tmpdir(), "socialcalc-core-"));
  try {
    for (const name of cores()) {
      prove(name);
      const wrapped = await emitWrapped(name, scratch, version);
      writeFileSync(join(root, outputPath(name)), wrapped);
      console.log(`PROVED ${name}`);
    }
    const files = Object.assign({}, ...cores().map(coreFiles));
    writeFileSync(lockPath, `${JSON.stringify({ bend: version, files }, null, 2)}\n`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

async function check() {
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
      writeFileSync(freshPath, await emitWrapped(name, scratch, foundBend));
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

const isMain =
  Boolean(process.argv[1]) &&
  realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
if (isMain) {
  const commands = { build, check };
  const [name] = process.argv.slice(2);
  const command = Object.hasOwn(commands, name ?? "") ? commands[name] : null;
  if (!command || process.argv.length !== 3) {
    console.error("usage: node scripts/core.mjs build | check");
    process.exit(2);
  }
  await command();
}
