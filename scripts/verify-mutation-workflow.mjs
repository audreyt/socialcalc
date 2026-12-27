#!/usr/bin/env node
// @ts-nocheck
// Static contracts for PR, scheduled, dispatched and reusable mutation runs.
// Every full run must reach the same whole-module evidence gate, including
// the release.yml caller. This does not execute GitHub Actions or Stryker.

import { readFileSync, existsSync } from "node:fs";
import { strict as assert } from "node:assert";
import {
  ALL_MUTATE_FILES,
  testsByFile,
  MUTATION_SHARDS,
  mutationMatrixLegs,
  validateShardRanges,
} from "../stryker-file.mjs";

const mutationPath = ".github/workflows/mutation.yml";
const releasePath = ".github/workflows/release.yml";
const mutation = readFileSync(mutationPath, "utf8");
const release = readFileSync(releasePath, "utf8");

function jobIf(source, job) {
  const match = source.match(
    new RegExp(`^  ${job}:\\n(?:    .*\\n)*?    if: >-\\n((?:      .*\\n)+)`, "m"),
  );
  assert(match, `${job} must have a multiline if expression`);
  return match[1]
    .replace(/^      /gm, "")
    .replace(/\s+$/g, "")
    .replace(/\n/g, " ");
}

const criticalIf = jobIf(mutation, "critical");
const discoverIf = jobIf(mutation, "mutate-discover");
const aggregateIf = jobIf(mutation, "release-gate");

// Compare the actual job expressions, not a separate model of the caller.
// PRs have no scope input. A reusable call inherits its caller's event, so
// full dispatches and full calls both select the matrix by explicit scope.
assert.equal(criticalIf, "github.event_name == 'pull_request' || inputs.scope == 'critical'");
assert.equal(discoverIf, "github.event_name == 'schedule' || inputs.scope == 'full'");
assert.equal(
  aggregateIf,
  `always() && (${discoverIf} || inputs.enforce_release == true)`,
  "every full matrix must aggregate even after failure; enforced callers cannot skip evidence",
);
assert.match(mutation, /^  schedule:\n(?:    #.*\n)*    - cron: /m);
for (const trigger of ["workflow_dispatch", "workflow_call"]) {
  const inputs = mutation.match(new RegExp(`^  ${trigger}:\\n((?:    .*\\n)+)`, "m"))?.[1];
  assert(inputs, `missing ${trigger} inputs`);
  assert.match(inputs, /^      scope:\n(?:        .*\n)*?        default: full$/m);
  if (trigger === "workflow_dispatch") {
    assert.match(inputs, /^        options:\n          - full\n          - critical$/m);
  } else {
    assert.match(
      inputs,
      /^      enforce_release:\n        description: .*\n        type: boolean\n        default: false$/m,
    );
  }
}

// The release call is the only tag trigger. A distinct literal concurrency
// prefix prevents the reusable workflow from deadlocking behind its caller.
assert.doesNotMatch(mutation, /^push:\s*$/m);
assert.doesNotMatch(mutation, /^\s+tags:\s*v\*/m);
assert.match(mutation, /^  group: mutation-\$\{\{ github\.ref \}\}$/m);
const caller = release.match(/^  mutation:\n(?:    .*\n)+/m)?.[0];
assert(caller, "release must call the reusable mutation workflow");
assert.match(caller, /^    name: full mutation testing$/m);
assert.match(caller, /^    if: github\.ref_type == 'tag'$/m);
assert.match(
  caller,
  /^    uses: \.\/\.github\/workflows\/mutation\.yml\n    with:\n      scope: full\n      enforce_release: true\n    needs: candidate$/m,
  "the candidate must precede an enforced full mutation run",
);

assert.equal(
  (mutation.match(/ref: \$\{\{ github\.sha \}\}/g) ?? []).length,
  4,
  "every mutation job must checkout caller SHA",
);
// ALL_MUTATE_FILES is the single source of truth for modules. Every entry
// must be a real source with at least one real test path, and the baseline
// registry must have exactly the same 16 keys. The matrix expands shards.
assert.equal(
  ALL_MUTATE_FILES.length,
  16,
  "release mutation matrix must cover all 16 shipping modules",
);
const baseline = JSON.parse(readFileSync("stryker-mutation-baseline.json", "utf8"));
assert.deepEqual(
  Object.keys(baseline.modules).sort(),
  [...ALL_MUTATE_FILES].sort(),
  "baseline/module set drift",
);
for (const file of ALL_MUTATE_FILES) {
  assert.ok(existsSync(file), `mutation target missing: ${file}`);
  const tests = testsByFile[file.replace(/^js\//, "")];
  assert.ok(tests?.length, `mutation target has no testsByFile mapping: ${file}`);
  for (const test of tests) assert.ok(existsSync(test), `mapped mutation test missing: ${test}`);
}

// Shard declarations must be complementary whole-file ranges and only cover
// modules that exist in ALL_MUTATE_FILES.
const legs = mutationMatrixLegs();
const shardedModules = Object.keys(MUTATION_SHARDS);
assert.deepEqual(
  Object.fromEntries(shardedModules.map((file) => [file, MUTATION_SHARDS[file].length])),
  {
    "js/socialcalc-3.ts": 8,
    "js/socialcalctableeditor.ts": 4,
    "js/socialcalcspreadsheetcontrol.ts": 2,
    "js/socialcalcconstants.ts": 2,
    "js/formula1.ts": 2,
  },
  "unexpected release shard topology",
);
for (const file of shardedModules) {
  assert.ok(ALL_MUTATE_FILES.includes(file), `shard target not in ALL_MUTATE_FILES: ${file}`);
  const text = readFileSync(file, "utf8");
  const eofLine = text.split("\n").length;
  const check = validateShardRanges(MUTATION_SHARDS[file], eofLine);
  assert.equal(check.ok, true, `${file}: ${check.detail}`);
}
// Matrix leg count = modules + extra shards beyond the first per sharded module.
const extraShardLegs = shardedModules.reduce((n, f) => n + MUTATION_SHARDS[f].length - 1, 0);
assert.equal(
  legs.length,
  ALL_MUTATE_FILES.length + extraShardLegs,
  "matrix legs must equal modules plus extra shards",
);
assert.equal(new Set(legs.map((leg) => leg.slug)).size, legs.length, "duplicate artifact slug");
for (const file of ALL_MUTATE_FILES) {
  const base = file.slice(3, -3);
  const byFile = legs.filter((leg) => leg.file === file);
  const specs = MUTATION_SHARDS[file];
  const expected = specs
    ? specs.map(({ shard, startLine, endLine }) => ({
        file,
        slug: `${base}-shard-${shard}`,
        shard: String(shard),
        range: `${startLine}-${endLine}`,
      }))
    : [{ file, slug: base, shard: "", range: "" }];
  assert.deepEqual(
    byFile.sort((a, b) => Number(a.shard) - Number(b.shard)),
    expected,
    file,
  );
}
assert.equal(legs[0].slug, "socialcalc-3-shard-7", "schedule the longest estimated leg first");

// The discover output feeds a fail-fast-disabled matrix, and every leg uploads
// its own JSON under the exact directory consumed by release-gate.
assert.match(mutation, /outputs:\n\s+files: \$\{\{ steps\.list\.outputs\.files \}\}/);
assert.match(mutation, /mutationMatrixLegs\(\)/);
assert.match(mutation, /vp exec node scripts\/mutation-shard-parity\.mjs\n/);
assert.match(
  mutation,
  /matrix:\n\s+leg: \$\{\{ fromJson\(needs\.mutate-discover\.outputs\.files\) \}\}/,
);
assert.match(
  mutation,
  /mutate-full:\n    name: mutation \(full scope, \$\{\{ matrix\.leg\.slug \}\}\)\n    needs: mutate-discover\n    strategy:\n      fail-fast: false\n      max-parallel: 20\n      matrix:/,
);
assert.match(
  mutation,
  /^          name: mutation-report-\$\{\{ github\.run_attempt \}\}-critical$/m,
);
assert.match(
  mutation,
  /^          name: mutation-report-\$\{\{ github\.run_attempt \}\}-\$\{\{ steps\.meta\.outputs\.slug \}\}$/m,
);
assert.match(mutation, /path: reports\/mutation\/\$\{\{ steps\.meta\.outputs\.slug \}\}\//);
assert.match(mutation, /MUTATE_SHARD: \$\{\{ matrix\.leg\.shard \}\}/);
assert.match(mutation, /MUTATE_SHARD_RANGE: \$\{\{ matrix\.leg\.range \}\}/);
assert.match(mutation, /MUTATE_TARGET: \$\{\{ matrix\.leg\.file \}\}/);
assert.match(mutation, /timeout-minutes: 360/);
assert.match(mutation, /if-no-files-found: warn/);
assert.match(
  mutation,
  /^  release-gate:\n    name: mutation \(release gate — all 16 modules enforced\)\n    needs: mutate-full$/m,
);
assert.match(
  mutation,
  /^          pattern: mutation-report-\$\{\{ github\.run_attempt \}\}-\*\n          path: artifacts$/m,
);
assert.match(mutation, /^          merge-multiple: false$/m);
assert.match(
  mutation,
  /^          MUTATION_ARTIFACT_PREFIX: mutation-report-\$\{\{ github\.run_attempt \}\}-\n        run: vp run mutate:release-gate$/m,
);
const gate = readFileSync("scripts/mutate-release-gate.mjs", "utf8");
assert.match(gate, /export function validMeasuredBaseline/);
assert.match(gate, /GITHUB_ACTIONS === "true"/);
assert.match(gate, /if \(isCI \|\| artifactPrefix !== "mutation-report-"\) return null/);
assert.match(gate, /process\.env\.GITHUB_RUN_ATTEMPT/);
assert.match(gate, /invalid mutation report shape/);
assert.match(gate, /mutation report contains no mutants/);
assert.match(gate, /no fresh report found/);
assert.match(gate, /export function evaluateFileReport/);
assert.match(gate, /export function normalizeReportFileKey/);
assert.match(gate, /export function mergeShardReports/);
assert.match(gate, /export function loadShardReports/);
assert.match(gate, /MUTATION_SHARDS/);
assert.match(gate, /not owned by this leg/);
assert.match(gate, /has unrecognized status/);
assert.match(gate, /STRYKER_MUTANT_STATUSES/);
assert.match(gate, /missing shard report/);
assert.match(gate, /overlapping mutant locus/);
assert.match(gate, /await evaluateRelease\(ALL_MUTATE_FILES,/);
assert.match(gate, /await verifyModuleEvidence\(/);

// Third-party actions are immutable commit-SHA references in both workflows.
// Local reusable workflow calls (`./.github/workflows/...`) are not third-party
// and are exempt from the SHA-pin requirement.
for (const source of [mutation, release]) {
  for (const match of source.matchAll(/uses:\s*([^\s#]+)\s*(?:#|$)/gm)) {
    const ref = match[1].trim();
    if (ref.startsWith("./")) continue;
    assert.match(ref, /@[0-9a-f]{40}$/, `action must be SHA-pinned: ${ref}`);
  }
}

console.log(
  `mutation/release workflow contracts: 16 modules, ${legs.length} matrix legs (shards for ${shardedModules.join(", ")}), PR critical scope, scheduled/dispatched/called full aggregation, enforced release, artifacts, baselines, pins and concurrency verified`,
);
