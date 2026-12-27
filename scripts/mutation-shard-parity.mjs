#!/usr/bin/env node
// vp exec node scripts/mutation-shard-parity.mjs [proof.json]
// Instrument only: this proves the partition, not a score or a baseline.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Instrumenter } from "@stryker-mutator/instrumenter";
import {
  MUTATION_SHARDS,
  mutationIncrementalFile,
  mutationMatrixLegs,
  validateShardRanges,
} from "../stryker-file.mjs";

const instrumenter = new Instrumenter({
  debug() {},
  info() {},
  isDebugEnabled: () => false,
  warn: console.warn,
  error: console.error,
});

// Stryker core's ProjectReader translates inclusive lines to zero-based
// positions. The instrumenter requires containment of the *whole* AST node.
async function instrument(name, content, range) {
  const mutate = range
    ? [
        {
          start: { line: range.startLine - 1, column: 0 },
          end: { line: range.endLine - 1, column: Number.MAX_SAFE_INTEGER },
        },
      ]
    : true;
  const { mutants } = await instrumenter.instrument([{ name, content, mutate }], {
    plugins: null,
    legacyDecorators: true,
    excludedMutations: [],
    ignorers: [],
  });
  assert(mutants.length, `${name}: empty instrumenter output`);
  return mutants.map((m) => mutantKey(m, 1));
}

// Instrumenter positions are zero-based; JSON reports use one-based lines
// AND columns. The enclosing file is fixed; run-local numeric IDs may repeat.
export function mutantKey(mutant, offset = 0) {
  const { start, end } = mutant.location;
  return JSON.stringify([
    mutant.mutatorName,
    start.line + offset,
    start.column + offset,
    end.line + offset,
    end.column + offset,
    mutant.replacement,
  ]);
}

function checkIdentities(file, expected, actual) {
  const remaining = new Set(expected);
  assert.equal(remaining.size, expected.length, `${file}: ambiguous unsharded identities`);
  for (const key of actual) {
    assert(remaining.delete(key), `${file}: duplicate or unexpected mutant ${key.slice(0, 180)}`);
  }
  if (remaining.size) {
    const first = remaining.values().next().value;
    assert.fail(
      `${file}: missing ${remaining.size} unsharded mutant(s), first: ${first.slice(0, 180)}`,
    );
  }
}

// Called on the same parsed reports used to compute the module score.
export async function verifyModuleEvidence(file, reports, cwd) {
  const source = readFileSync(join(cwd, file), "utf8");
  const legs = mutationMatrixLegs().filter((leg) => leg.file === file);
  assert.equal(reports.length, legs.length, `${file}: incomplete set of reports`);
  const actual = [];
  for (const { slug, range } of legs) {
    const report = reports.find((item) => item.slug === slug);
    assert(report, `missing report for ${slug}`);
    assert.equal(report.source === source, true, `${slug}: source differs from checkout`);
    const spec = range ? `${file}:${range}` : file;
    assert.deepEqual(report.config?.mutate, [spec], `${slug}: unexpected mutation scope`);
    assert.equal(
      report.config.incrementalFile,
      mutationIncrementalFile(slug),
      `${slug}: stale or partial incremental cache`,
    );
    for (const mutant of report.mutants) {
      assert(mutant.location?.start && mutant.location.end, `${slug}: missing mutant location`);
      assert(!["Ignored", "Pending"].includes(mutant.status), `${slug}: ${mutant.status} mutant`);
      actual.push(mutantKey(mutant));
    }
  }
  checkIdentities(file, await instrument(file, source), actual);
}

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

// Exercise actual ranged instrumentation independently of the full run.
// A mere count or start-line histogram cannot detect cross-boundary losses.
async function proveShards() {
  const proof = [];
  for (const [file, specs] of Object.entries(MUTATION_SHARDS)) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    const eof = source.split("\n").length;
    const check = validateShardRanges(specs, eof);
    assert(check.ok, `${file}: ${check.detail}`);
    const whole = await instrument(file, source);
    const merged = [];
    const shards = [];
    for (const spec of check.shards) {
      const keys = await instrument(file, source, spec);
      merged.push(...keys);
      shards.push({ ...spec, count: keys.length });
    }
    checkIdentities(file, whole, merged);
    proof.push({
      file,
      eof,
      sourceSha256: digest(source),
      shards,
      unsharded: whole.length,
      merged: merged.length,
      unshardedSha256: digest(JSON.stringify(whole.sort())),
      mergedSha256: digest(JSON.stringify(merged.sort())),
    });
  }
  return proof;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const json = JSON.stringify(await proveShards(), null, 2);
  if (process.argv[2]) writeFileSync(process.argv[2], `${json}\n`);
  else console.log(json);
}
