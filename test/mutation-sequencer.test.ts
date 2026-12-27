import { relative } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";
import { BaseSequencer, createVitest } from "vite-plus/test/node";

import { testsByFile } from "../stryker-file.mjs";

afterEach(() => {
  vi.unstubAllEnvs();
});

// Resolve the project's actual Vitest config and specs without recursively
// running the suites or rebuilding the UMD in globalSetup.
async function executionOrder(files: readonly string[], mutation: boolean) {
  vi.stubEnv("SOCIALCALC_MUTATION_RUN", mutation ? "1" : undefined);
  vi.stubEnv("SOCIALCALC_MUTATION_TESTS", JSON.stringify(files));
  const ctx = await createVitest({ watch: false, cache: false });
  try {
    const specs = await ctx.globTestSpecifications();
    const sequencer = new ctx.config.sequence.sequencer(ctx);
    const ordered = await sequencer.sort([...specs].reverse());
    const defaults = await new BaseSequencer(ctx).sort([...specs].reverse());
    const paths = (list: typeof specs) =>
      list.map(({ moduleId }) => relative(ctx.config.root, moduleId).replaceAll("\\", "/"));
    return { actual: paths(ordered), defaults: paths(defaults) };
  } finally {
    await ctx.close();
  }
}

test.each([
  ["formula1.ts", "test/formula1-metadata-parity.test.ts"],
  ["socialcalc-3.ts", "test/sheet-static-tables.test.ts"],
  ["socialcalcspreadsheetcontrol.ts", "test/spreadsheetcontrol-constructor-contract.test.ts"],
  ["socialcalcdatavalidation.ts", "test/data-validation-mutation-survivors.test.ts"],
] as const)(
  "%s checks its fast contract first and keeps every owned spec",
  async (module, contract) => {
    const owned = testsByFile[module];
    const { actual, defaults } = await executionOrder([...owned].reverse(), true);
    expect(actual).toEqual([contract, ...defaults.filter((file) => file !== contract)]);
    expect([...actual].sort()).toEqual([...owned].sort());
  },
);

test("mixed mutation globs run cheap contracts first, not larger suites", async () => {
  const { actual } = await executionOrder(
    [
      "test/sheet-coverage-a.test.ts",
      "test/*-static-tables.test.ts",
      "test/*-constructor-contract.test.ts",
    ],
    true,
  );
  expect(actual).toEqual([
    "test/spreadsheetcontrol-constructor-contract.test.ts",
    "test/sheet-static-tables.test.ts",
    "test/sheet-coverage-a.test.ts",
  ]);
});

test("an include list alone does not change ordinary Vitest scheduling", async () => {
  const { actual, defaults } = await executionOrder(
    ["test/sheet-static-tables.test.ts", "test/sheet-coverage-a.test.ts"],
    false,
  );
  expect(actual).toEqual(defaults);
});
