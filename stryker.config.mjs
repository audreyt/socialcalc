// Stryker mutation-testing config.
//
// Four modes, selected by env var:
//
// 1. Per-file full-scope run (`MUTATE_TARGET=js/<source>.ts vp run mutate`)
//    — mutates exactly one module from ALL_MUTATE_FILES against the FULL
//    test subset stryker-file.mjs's `testsByFile` maps to that module (not
//    a stripped-down slice — the same set `vp run mutate:file` would use).
//    This is what .github/workflows/mutation.yml's `mutate-full` matrix job
//    runs, once per module, in parallel: comprehensive (every one of the 16
//    shipping modules gets gated) but far more attributable and far faster
//    wall-clock than mutating all 13 in a single sandboxed process against
//    the whole suite. Refuses to run (throws) if the target isn't in
//    ALL_MUTATE_FILES or has no testsByFile entry — a silently-untested
//    module is a bug, not an empty-suite no-op.
//
//    Break threshold is looked up per module in
//    stryker-mutation-baseline.json: a module with no recorded, actually-
//    measured baseline gets `break: null` (report-only — Stryker still
//    runs and scores it, it just can't fail the build on a number nobody
//    ever measured). Only after a real `MUTATE_TARGET=<module> vp run
//    mutate` run establishes a floor does that module's registry entry
//    flip to `measured: true` with a concrete number, and only then does
//    it gate. scripts/mutate-release-gate.mjs (run in CI on a `v*` tag
//    push, after the matrix) refuses to let a release proceed unless EVERY
//    module in ALL_MUTATE_FILES has both a fresh report and a measured,
//    passing baseline — an unmeasured module blocks a release exactly like
//    a regressed one; 80 is never treated as if it were evidence. Reports
//    go to `reports/mutation/<module-basename>/`.
//
// 2. Focused critical-baseline run (`MUTATE_SCOPE=critical vp run mutate`)
//    — mutates only CRITICAL_FILES (the 3 modules with the tightest
//    correctness bar: formula lexer/parser, operand-stack coercions, and
//    formula-reference rewrite algebra) against the deterministic union of
//    their `testsByFile` subsets. Small, fast, and reproducible enough to gate
//    a PR. `socialcalcconstants.ts` is intentionally covered only by the full
//    16-module matrix because its large data-table mutation profile needs a
//    separate literal-value baseline rather than this algorithmic gate.
//    The non-null break threshold below is the actual measured floor (see
//    the measurement note, never a guess). Reports go to
//    `reports/mutation/critical/`.
//
// 3. Per-file sandboxed iteration (`vp run mutate:file <path>`) —
//    stryker-file.mjs forwards MUTATE_TARGET and MUTATE_TESTS so the selected
//    module uses the same runner and owned tests as a matrix leg. A line range
//    also sets MUTATE_PARTIAL_RANGE, which moves reports and incremental state
//    under `<module>-partial` and disables the full-module break floor.
//
//    No inPlace mode is supported. In-place mutation is unsafe for this
//    concatenated global-script build and is prohibited by the mutation gate.
//
// 4. Legacy full-sandbox run (`vp run mutate`, no MUTATE_SCOPE/
//    MUTATE_TARGET) — mutates every file in ALL_MUTATE_FILES in one
//    sandboxed process against the whole Vitest suite. Report-only
//    (`break: null`): a 16-module combined run can't honestly map to any
//    single module's registered floor. `vp run mutate:all`
//    (scripts/mutate-all.mjs) remains the supported way to get full-16
//    coverage locally with per-module reports.
//
// Filtered test subsets keep sandboxed per-file runs attributable without
// weakening the isolation guarantee.

import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";

import { basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { testsByFile, ALL_MUTATE_FILES, mutationIncrementalFile } from "./stryker-file.mjs";

const here = dirname(fileURLToPath(import.meta.url));
// Per-module measured baseline registry — see its own $description for the
// "report-only until actually measured" contract this file enforces.
const mutationBaseline = JSON.parse(readFileSync(`${here}/stryker-mutation-baseline.json`, "utf8"));

// Release-critical baseline: pure formula lexer/parser (formula-parse.ts),
// operand-stack coercions (formula-operand.ts), A1/coordinate-rewrite
// algebra (formula-ref.ts) — the LemmaScript-verified core a bad edit is
// most likely to silently corrupt sheet math through. socialcalcconstants.ts
// is deliberately NOT in this set: it's a large default-style/string data
// table (not algorithmic control flow), its mutation profile is
// dominated by hundreds of StringLiteral default-value mutants that need
// a different remediation strategy (literal-value assertions, not
// boundary/error/reference-behaviour tests), and mixing it into the PR
// gate's target-zero-unexplained-survivors bar would either block PRs on
// an unrelated, much larger backlog or force a diluted threshold that
// hides real regressions in the 3 algorithm modules. It stays covered
// (never globally excluded) by the full 16-module per-file matrix below.
const CRITICAL_FILES = ["js/formula-parse.ts", "js/formula-operand.ts", "js/formula-ref.ts"];

const scope = process.env.MUTATE_SCOPE?.trim();
const isCriticalScope = scope === "critical";

const target = process.env.MUTATE_TARGET?.trim();
if (target && !ALL_MUTATE_FILES.includes(target)) {
  throw new Error(
    `MUTATE_TARGET=${target} is not one of ALL_MUTATE_FILES (${ALL_MUTATE_FILES.join(", ")}). ` +
      "Add it to stryker-file.mjs's testsByFile — ALL_MUTATE_FILES picks it up automatically — before gating it.",
  );
}

// Release shards restrict mutate to a complementary line range but still
// target the full module (owned tests, runner choice). Exploratory
// MUTATE_PARTIAL_RANGE is separate and must never produce release evidence.
const shardId = process.env.MUTATE_SHARD?.trim() || undefined;
const shardRange = process.env.MUTATE_SHARD_RANGE?.trim() || undefined;
const isShard = Boolean(shardId && shardRange);
if (shardId && !shardRange) {
  throw new Error("MUTATE_SHARD requires MUTATE_SHARD_RANGE (startLine-endLine).");
}
if (shardRange && !shardId) {
  throw new Error("MUTATE_SHARD_RANGE requires MUTATE_SHARD (1-based shard index).");
}
if (isShard && !target) {
  throw new Error("Shard mode requires MUTATE_TARGET.");
}

const mutate = isCriticalScope
  ? CRITICAL_FILES
  : target
    ? isShard
      ? [`${target}:${shardRange}`]
      : [target]
    : ALL_MUTATE_FILES;

// Deterministic test subset for the critical scope: union of testsByFile's
// entries for CRITICAL_FILES, deduped.
const criticalTests = [
  ...new Set(CRITICAL_FILES.flatMap((f) => testsByFile[f.replace(/^js\//, "")] ?? [])),
];

// Per-file scope's test subset: exactly what testsByFile maps for that one
// module — the same tests `vp run mutate:file` would use. Refuse to run
// with a missing/empty mapping rather than silently falling back to the
// full suite (which would hide a genuinely untested module behind a slow,
// misleadingly "passing" run) — do not silently omit a caller.
const targetTests = target ? testsByFile[target.replace(/^js\//, "")] : undefined;
if (target && (!targetTests || targetTests.length === 0)) {
  throw new Error(
    `MUTATE_TARGET=${target} has no (or an empty) testsByFile entry in stryker-file.mjs. ` +
      "Refusing to mutate a module with no known test-coverage mapping — add one first.",
  );
}

const testsFilter =
  process.env.MUTATE_TESTS?.trim() ??
  (isCriticalScope ? criticalTests.join(" ") : target ? targetTests.join(" ") : undefined);

function parsePositiveInt(value, fallback) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

const COMMAND_RUNNER_TARGETS = new Set(["js/formatnumber2.ts", "js/socialcalcconstants.ts"]);
const useCommandRunner = !isCriticalScope && (!target || COMMAND_RUNNER_TARGETS.has(target));
// Bound both sides: the cap avoids multiplying memory/scheduler contention
// (8 workers x 2-worker command-runner Vitest pools roughly saturates a
// 16-core host), while the floor keeps small CI runners from silently
// downshifting below the release-evidence concurrency of 4. Release evidence
// may pin that value explicitly with STRYKER_CONCURRENCY=4.
const defaultConcurrency = Math.max(4, Math.min(8, availableParallelism()));
const TEST_RUNNER_MAX_WORKERS = parsePositiveInt(process.env.TEST_RUNNER_MAX_WORKERS, 2);
const testCommand = testsFilter
  ? `vp test run --maxWorkers=${TEST_RUNNER_MAX_WORKERS} ${testsFilter}`
  : `vp test --maxWorkers=${TEST_RUNNER_MAX_WORKERS}`;

process.env.SOCIALCALC_MUTATION_RUN = "1";

const testFiles = testsFilter?.split(/\s+/u).filter(Boolean);
if (testFiles?.length) {
  // vite.config.ts reads this before the Vitest runner creates its test
  // project. JSON avoids shell parsing and keeps wildcard entries intact.
  process.env.SOCIALCALC_MUTATION_TESTS = JSON.stringify(testFiles);
}

// Scope labels namespace reports. Three distinct layouts:
//   full module → reports/mutation/<module>/
//   release shard → reports/mutation/<module>-shard-<n>/  (break: null)
//   exploratory partial → reports/mutation/<module>-partial/  (never release evidence)
const partialRange = process.env.MUTATE_PARTIAL_RANGE?.trim() || undefined;
const isPartialRange = partialRange !== undefined;
if (isShard && isPartialRange) {
  throw new Error(
    "MUTATE_SHARD and MUTATE_PARTIAL_RANGE are mutually exclusive — shards are release legs; partial ranges are exploratory only.",
  );
}
const moduleBase = target ? basename(target, ".ts") : "full";
const cacheScope = isCriticalScope
  ? "critical"
  : isShard
    ? `${moduleBase}-shard-${shardId}`
    : moduleBase;
const scopeLabel = isCriticalScope
  ? "critical"
  : isShard
    ? `${moduleBase}-shard-${shardId}`
    : `${moduleBase}${isPartialRange ? "-partial" : ""}`;

// Measured 2026-07-12 on the exact 3-file critical scope (formula-parse.ts,
// formula-operand.ts, formula-ref.ts), against the deterministic 23-file
// `criticalTests` union, sandboxed, concurrency 4, with NO mutator exclusions.
// socialcalcconstants.ts is deliberately not in this PR-critical scope: it
// remains covered without exclusions by the full 16-module per-file matrix.
//
// Fresh run completed 2026-07-12 18:06:
//   1440 tested, 1280 killed, 88 timeout, 72 survived => 95.00% score.
//   Per-file: formula-parse.ts 97.17% (18 survived, 34 timeout),
//   formula-operand.ts 91.99% (27 survived, 36 timeout), formula-ref.ts
//   94.22% (27 survived, 18 timeout).
//
// The disposition registry (stryker-mutation-disposition.json) contains 44
// proof-reviewed equivalent-mutant entries (43 still survived in this fresh
// report; one, id=476, is now killed incidentally and was left in place as
// a still-valid proof). The remaining 29 fresh formula survivors are NOT
// dispositioned: new boundary/error/type/reference tests in the three
// survivor test files target them, but no isolated-sandbox Stryker rerun
// has confirmed any of the 29 actually flip to Killed, so they are
// UNVERIFIED gaps pending a real rerun, never claimed "covered" or
// "resolved" here. scripts/verify-mutation-disposition.mjs recomputes this
// exact 43-matched/29-open split from a fresh report and fails loudly if it
// disagrees. The 548 constants survivors are a separate, larger figure
// outside this critical registry, visible to the full matrix; nothing here
// claims zero undispositioned survivors anywhere in the codebase.
//
// Critical break threshold is the measured integer floor of this fresh score.
const CRITICAL_BREAK_THRESHOLD = 95;

function measuredBreakFor(file) {
  const entry = mutationBaseline.modules[file];
  return entry?.measured ? entry.break : null;
}

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  mutate,
  // Build the all-mutant switch bundle once after Stryker instruments the
  // sandbox. Per-mutant test processes only read it; rebuilding concurrently
  // raced on dist/SocialCalc.instrumented.js and made kill results unstable.
  buildCommand: "vp build",

  // The native runner keeps one Vitest worker alive and uses per-test coverage
  // for runtime mutants. formatnumber2.ts and socialcalcconstants.ts retain the
  // command runner because each active mutant must re-evaluate their top-level
  // tables/defaults in a fresh process; switching a mutant after bundle
  // initialization produces false survivors. The legacy all-files mode also
  // uses the command runner because it includes those modules.
  testRunner: useCommandRunner ? "command" : "vitest",
  commandRunner: useCommandRunner
    ? {
        command: testCommand,
      }
    : undefined,
  vitest: {
    configFile: "vite.config.ts",
    // Shipping sources are concatenated into a generated vm.Script bundle, so
    // Vitest's import graph cannot infer source-to-test relationships.
    related: false,
  },
  coverageAnalysis: useCommandRunner ? "off" : "perTest",

  // Stryker's sandbox preprocessor calls the removed
  // `ts.parseConfigFileTextToJson` API against whatever `tsconfigFile`
  // resolves to (default "tsconfig.json") on every sandboxed run, which
  // crashes under typescript@7 (see js/formula1.ts-era note: the whole TS7
  // programmatic API was dropped, only `tsc` CLI ships now). We don't use
  // the `@stryker-mutator/typescript-checker` plugin (there is no `checkers`
  // entry below), so nothing else reads
  // this option — point it at a file that doesn't exist so the sandbox
  // preprocessor's existence guard (`project.files.get(...)`) short-circuits
  // and skips the broken rewrite entirely.
  tsconfigFile: "tsconfig.stryker-disabled.json",

  // Isolated sandboxes only; never mutate the caller's working tree. The
  // native Vitest runner uses one test thread per Stryker worker; command
  // targets cap each child Vitest pool separately.
  concurrency: parsePositiveInt(process.env.STRYKER_CONCURRENCY, defaultConcurrency),

  reporters: ["clear-text", "progress", "html", "json"],
  htmlReporter: { fileName: `reports/mutation/${scopeLabel}/index.html` },
  jsonReporter: { fileName: `reports/mutation/${scopeLabel}/mutation.json` },

  thresholds: {
    high: 90,
    low: 70,
    // Per-shard floors are meaningless; release-gate merges shards first.
    break: isCriticalScope
      ? CRITICAL_BREAK_THRESHOLD
      : target && !isPartialRange && !isShard
        ? measuredBreakFor(target)
        : null,
  },

  // Full-suite timing across all 4,921 tests (2026-12-27): slowest single test
  // is 3.12 s (editor/control waitEditor/waitForStatus 3 s polls), financial
  // RATE/IRR/XIRR/PPMT tests are <= 584 ms (lemma-finance-policy-facade) and
  // <= 149 ms (formula-financial-functions / formula-coverage), differential
  // <= 516 ms, adversarial <= 253 ms. With timeoutFactor: 2, 10000 ms gives
  // >= 10 s fixed slack plus 2x measured runtime (16.2 s for the slowest
  // 3.12 s poll test, 11.2 s for a 584 ms test) while cutting 60 s
  // infinite-loop timeouts by ~50 s each.
  timeoutMS: 10000,
  timeoutFactor: 2,

  incremental: true,
  incrementalFile: mutationIncrementalFile(cacheScope, partialRange),
  tempDirName: ".stryker-tmp",

  logLevel: "info",
  // @stryker-mutator/vitest-runner serializes `this.ctx.config` with
  // JSON.stringify at debug/trace level, which crashes under Vitest 5.1.2's
  // circular resolvedProjects[0].viteConfig.test reference.
  fileLogLevel: "info",

  ignorePatterns: ["node_modules", "dist", "coverage", "reports", ".stryker-tmp", "images", ".git"],
};
