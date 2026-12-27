import { availableParallelism } from "node:os";

import { defineConfig } from "vite-plus";
import { BaseSequencer, type TestSpecification } from "vite-plus/test/node";

import { socialCalcBuildInput, socialCalcBuildPlugin, socialCalcV8CoveragePlugin } from "./build";
import { thresholdContract } from "./coverage-thresholds.mjs";
// The suite mixes CPU-heavy formula checks with VM startup and status waits.
// A bounded 2.2x fork pool minimizes the measured tail without making
// low-core CI inherit a workstation-specific worker count.
const testMaxWorkers = Math.min(40, Math.ceil(availableParallelism() * 2.2));

const v8Mode = process.env.SOCIALCALC_COVERAGE === "1";
const istanbulMode = !v8Mode;
if (istanbulMode) process.env.SOCIALCALC_COVERAGE_ISTANBUL = "1";

const mutationTestFiles = process.env.SOCIALCALC_MUTATION_TESTS
  ? (JSON.parse(process.env.SOCIALCALC_MUTATION_TESTS) as string[])
  : undefined;

const mutationRun = process.env.SOCIALCALC_MUTATION_RUN === "1";

// Vitest's include list controls discovery, not execution order. Stryker runs
// static mutants against the whole owned suite and bails on the first failure.
// Check constructor defaults, pristine UMD tables and validation boundaries
// before paying for editor, command and recalc-heavy suites.
const mutationContracts = [
  "test/spreadsheetcontrol-constructor-contract.test.ts",
  "test/sheet-static-tables.test.ts",
  "test/formula1-metadata-parity.test.ts",
  "test/data-validation-mutation-survivors.test.ts",
] as const;

function contractPriority({ moduleId }: TestSpecification) {
  const path = moduleId.replaceAll("\\", "/");
  const index = mutationContracts.findIndex((file) => path === file || path.endsWith(`/${file}`));
  return index === -1 ? mutationContracts.length : index;
}

class MutationSequencer extends BaseSequencer {
  override async sort(files: TestSpecification[]) {
    // Stable sort preserves Vitest's cache-aware order for the remaining
    // specs, including perTest runs where no contract is selected.
    const ordered = await super.sort(files);
    return ordered.sort((a, b) => contractPriority(a) - contractPriority(b));
  }
}

const focusedTestRun =
  mutationRun ||
  process.argv.some(
    (argument) =>
      argument === "-t" ||
      argument === "--testNamePattern" ||
      argument === "--test-name-pattern" ||
      argument === "--changed" ||
      argument.startsWith("--changed=") ||
      argument === "--shard" ||
      argument.startsWith("--shard=") ||
      /(?:^|[/\\])(?:test|e2e)[/\\].+\.(?:test|spec)\.[cm]?[jt]sx?$/.test(argument),
  );

export default defineConfig({
  build: {
    emptyOutDir: false,
    minify: false,
    rolldownOptions: {
      input: socialCalcBuildInput,
    },
  },
  fmt: {
    ignorePatterns: ["js/*.generated.js"],
    overrides: [
      {
        files: ["dist/SocialCalc.js"],
        // EtherCalc's headless adapter rewrites this legacy UMD expression
        // verbatim. Preserve the bundle's historical quote form.
        options: { singleQuote: true },
      },
    ],
  },
  lint: {
    ignorePatterns: ["dist/**", "dev/**", "js/*.generated.js"],
    options: {
      denyWarnings: true,
      typeAware: true,
      typeCheck: true,
    },
  },
  plugins: v8Mode
    ? [socialCalcBuildPlugin(), socialCalcV8CoveragePlugin()]
    : [socialCalcBuildPlugin()],
  test: {
    maxWorkers: testMaxWorkers,
    ...(mutationRun && mutationTestFiles ? { sequence: { sequencer: MutationSequencer } } : {}),
    coverage: istanbulMode
      ? {
          // The default gate uses source counters injected into a fresh UMD by
          // test/global-setup.ts. SocialCalc is a vm.Script-loaded global
          // script, so Vitest cannot instrument the shipping sources through
          // its normal module transform.
          enabled: !focusedTestRun,
          provider: "istanbul" as const,
          include: ["js/**/*.ts", "lemma/**/*.ts"],
          exclude: ["test/**", "dist/**", "**/*.d.ts", "**/*.lean", "**/*.dfy", "**/*.mjs"],
          reporter: ["text", "lcov"],
          thresholds: {
            statements: 100,
            branches: 100,
            functions: 100,
            lines: 100,
          },
        }
      : {
          // Explicit SOCIALCALC_COVERAGE=1 retains the V8+sourcemap diagnostic
          // and the shared shipping threshold contract used by merged browser
          // coverage. JSON is required by merge-browser-coverage.mjs.
          exclude: thresholdContract.exclude,
          reporter: ["text", "lcov", "json"],
          thresholds: {
            statements: thresholdContract.global.statements,
            branches: thresholdContract.global.branches,
            functions: thresholdContract.global.functions,
            lines: thresholdContract.global.lines,
            ...Object.fromEntries(
              Object.entries(thresholdContract.perFile).map(([file, t]) => [
                file,
                {
                  statements: t.statements,
                  branches: t.branches,
                  functions: t.functions,
                  lines: t.lines,
                },
              ]),
            ),
          },
        },
    globalSetup: istanbulMode && !mutationRun ? ["./test/global-setup.ts"] : undefined,
    include: mutationTestFiles ?? ["test/**/*.test.ts"],
  },
});
