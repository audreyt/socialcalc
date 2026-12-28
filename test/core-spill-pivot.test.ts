import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { describe, expect, test } from "vite-plus/test";
import { loadSocialCalc, scheduleCommands } from "./helpers/socialcalc";

const root = fileURLToPath(new URL("..", import.meta.url));

function loadKernel(): typeof SpillPivotKernel {
  const source = readFileSync(join(root, "js/spill-pivot-kernel.generated.js"), "utf8");
  return vm.runInNewContext(`${source}\nSpillPivotKernel;`) as typeof SpillPivotKernel;
}

function makeList<T>(items: T[]): SpillPivotKernelTypes.List<T> {
  let list: SpillPivotKernelTypes.List<T> = { $: "Nil" };
  for (let i = items.length - 1; i >= 0; i--) {
    list = { $: "Con", head: items[i]!, tail: list };
  }
  return list;
}

describe("SpillPivotKernel direct contract", () => {
  test("exposes exactly the 14 public functions", () => {
    const kernel = loadKernel();
    expect(Object.keys(kernel).sort()).toEqual([
      "agg_contributes",
      "agg_status",
      "classify_cell_edit",
      "classify_claim",
      "classify_filter_mask",
      "classify_filter_result",
      "classify_resize",
      "compare_group_key",
      "has_claim_collision",
      "keep_unique",
      "plan_rect_status",
      "scan_mutation_decision",
      "stable_tie",
      "type_rank",
    ]);
  });

  test("plan_rect_status enforces precedence with SocialCalc 702/65536/100000 bounds", () => {
    const kernel = loadKernel();
    expect(kernel.plan_rect_status(0, 0, 0, 5, 702, 65536, 0).$).toBe("RectInvalidShape");
    expect(kernel.plan_rect_status(0, 0, 5, 0, 702, 65536, 0).$).toBe("RectInvalidShape");
    expect(kernel.plan_rect_status(0, 1, 1, 1, 702, 65536, 0).$).toBe("RectBoundsOverflow");
    expect(kernel.plan_rect_status(1, 0, 1, 1, 702, 65536, 0).$).toBe("RectBoundsOverflow");
    expect(kernel.plan_rect_status(702, 1, 1, 2, 702, 65536, 100000).$).toBe("RectBoundsOverflow");
    expect(kernel.plan_rect_status(1, 65536, 2, 1, 702, 65536, 100000).$).toBe(
      "RectBoundsOverflow",
    );
    expect(kernel.plan_rect_status(1, 1, 250, 401, 702, 65536, 100000).$).toBe("RectResourceLimit");
    expect(kernel.plan_rect_status(1, 1, 250, 400, 702, 65536, 100000).$).toBe("RectOk");
    expect(kernel.plan_rect_status(702, 65536, 1, 1, 702, 65536, 100000).$).toBe("RectOk");
  });

  test("classify_claim covers all 64 flag combinations", () => {
    const kernel = loadKernel();
    const bools = [false, true];
    for (const a of bools) {
      for (const b of bools) {
        for (const s of bools) {
          for (const f of bools) {
            for (const u of bools) {
              for (const m of bools) {
                const expected = a
                  ? "ClaimAllowed"
                  : f || u || m
                    ? "ClaimCollision"
                    : b || s
                      ? "ClaimReclaimable"
                      : "ClaimCollision";
                expect(kernel.classify_claim(a, b, s, f, u, m).$).toBe(expected);
              }
            }
          }
        }
      }
    }
  });

  test("resize, unique, stable tie, filter, rank, group key, and aggregate policies", () => {
    const kernel = loadKernel();
    expect(kernel.classify_resize(true, true).$).toBe("ResizeRetained");
    expect(kernel.classify_resize(false, true).$).toBe("ResizeGrown");
    expect(kernel.classify_resize(true, false).$).toBe("ResizeStale");
    expect(kernel.classify_resize(false, false).$).toBe("ResizeOutside");

    expect(kernel.keep_unique(0, 0, 2, false)).toBe(true);
    expect(kernel.keep_unique(1, 0, 2, false)).toBe(false);
    expect(kernel.keep_unique(0, 0, 2, true)).toBe(false);
    expect(kernel.keep_unique(1, 1, 1, true)).toBe(true);

    expect(kernel.stable_tie(true, 9, 0).$).toBe("TieUseCmp");
    expect(kernel.stable_tie(false, 1, 4).$).toBe("TieLt");
    expect(kernel.stable_tie(false, 4, 1).$).toBe("TieGt");
    expect(kernel.stable_tie(false, 3, 3).$).toBe("TieEq");

    expect(kernel.classify_filter_mask(true, true).$).toBe("FilterErr");
    expect(kernel.classify_filter_mask(true, false).$).toBe("FilterErr");
    expect(kernel.classify_filter_mask(false, true).$).toBe("FilterKeep");
    expect(kernel.classify_filter_mask(false, false).$).toBe("FilterDrop");

    expect(kernel.classify_filter_result(2, false).$).toBe("FilterKept");
    expect(kernel.classify_filter_result(0, true).$).toBe("FilterIfEmpty");
    expect(kernel.classify_filter_result(0, false).$).toBe("FilterCalcErr");

    expect(kernel.type_rank({ $: "ValNum" })).toBe(0);
    expect(kernel.type_rank({ $: "ValTxt" })).toBe(1);
    expect(kernel.type_rank({ $: "ValErr" })).toBe(2);
    expect(kernel.type_rank({ $: "ValBlank" })).toBe(3);

    expect(kernel.compare_group_key(0, 1, true, 5, 1).$).toBe("TieLt");
    expect(kernel.compare_group_key(2, 1, true, 1, 5).$).toBe("TieGt");
    expect(kernel.compare_group_key(1, 1, true, 1, 5).$).toBe("TieUseCmp");
    expect(kernel.compare_group_key(1, 1, false, 1, 5).$).toBe("TieLt");

    expect(kernel.agg_contributes({ $: "AggCountA" }, { $: "ValTxt" })).toBe(true);
    expect(kernel.agg_contributes({ $: "AggCountA" }, { $: "ValBlank" })).toBe(false);
    expect(kernel.agg_contributes({ $: "AggAverage" }, { $: "ValNum" })).toBe(true);
    expect(kernel.agg_contributes({ $: "AggAverage" }, { $: "ValTxt" })).toBe(false);
    expect(kernel.agg_status({ $: "AggAverage" }, 0).$).toBe("AggDiv0");
    expect(kernel.agg_status({ $: "AggAverage" }, 1).$).toBe("AggOk");
    expect(kernel.agg_status({ $: "AggSum" }, 0).$).toBe("AggOk");
  });

  test("tail-recursive claim and mutation scans handle 50,000 entries without stack overflow", () => {
    const kernel = loadKernel();
    const reclaimable: SpillPivotKernelTypes.ClaimInput = {
      $: "ClaimInput",
      is_anchor: false,
      is_blank: false,
      is_same_owner: true,
      is_foreign_owner: false,
      has_user_content: false,
      is_merged: false,
    };
    const foreign: SpillPivotKernelTypes.ClaimInput = {
      $: "ClaimInput",
      is_anchor: false,
      is_blank: false,
      is_same_owner: false,
      is_foreign_owner: true,
      has_user_content: false,
      is_merged: false,
    };

    const bigClaims = Array.from({ length: 50000 }, () => reclaimable);
    expect(kernel.has_claim_collision(makeList(bigClaims))).toBe(false);
    bigClaims[49999] = foreign;
    expect(kernel.has_claim_collision(makeList(bigClaims))).toBe(true);

    const cleanAnchor: SpillPivotKernelTypes.MutationFlag = {
      $: "MutationFlag",
      has_spill_owner: false,
      has_pivot_owner: false,
      has_spill_anchor: true,
      has_pivot_anchor: false,
    };
    const pivotOwned: SpillPivotKernelTypes.MutationFlag = {
      $: "MutationFlag",
      has_spill_owner: false,
      has_pivot_owner: true,
      has_spill_anchor: false,
      has_pivot_anchor: false,
    };
    const bigFlags = Array.from({ length: 50000 }, () => cleanAnchor);
    expect(kernel.scan_mutation_decision(makeList(bigFlags), false).$).toBe("MutAllow");
    expect(kernel.scan_mutation_decision(makeList(bigFlags), true).$).toBe("MutSpillErr");
    bigFlags[49999] = pivotOwned;
    expect(kernel.scan_mutation_decision(makeList(bigFlags), false).$).toBe("MutPivotErr");
  });
});

describe("SpillPivotKernel shipping host guards and collision integration", () => {
  test("Formula and Pivot host wrappers guard NaN, negative, fractional, and >2^23/>2^47 inputs", async () => {
    const SC = await loadSocialCalc();
    const F = SC.Formula;
    const P = SC.Pivot;
    const huge = 1e18;

    expect(F.PlanSpillStatus(1, 1, Number.NaN, 1, 702, 65536, 100)).toBe(1);
    expect(F.PlanSpillStatus(1, 1, 1.5, 1, 702, 65536, 100)).toBe(1);
    expect(F.PlanSpillStatus(huge, 1, 1, 1, 702, 65536, 100)).toBe(2);
    expect(F.PlanSpillStatus(8388608, 1, 1, 1, 8388607, 65536, 100)).toBe(2);
    expect(F.PlanSpillStatus(10000000, 1, 1, 1, 9000000, 65536, 100)).toBe(2);
    expect(F.PlanSpillStatus(1, 1, 10000000, 1, 702, 20000000, 9000000)).toBe(3);
    expect(F.PlanSpillStatus(1, 1, 10000000, 1, 702, 20000000, 10000000)).toBe(0);
    expect(F.PlanSpillStatus(1, 1, 10000000, 1, 702, 20000000, Number.POSITIVE_INFINITY)).toBe(0);
    expect(F.PlanSpillStatus(1, 1, 1, 1, 702, 65536, Number.NaN)).toBe(3);
    expect(F.PlanSpillStatus(1, 1, 1, 1, 702, 65536, Number.POSITIVE_INFINITY)).toBe(0);
    expect(F.PlanSpillStatus(1, 1, 1, 1, 702, 65536, huge)).toBe(0);
    expect(F.KeepUniqueItem(huge, huge, 1, false)).toBe(true);
    expect(F.KeepUniqueItem(1e18, 2e18, 5, false)).toBe(false);
    expect(F.KeepUniqueItem(-1, 0, 5, false)).toBe(false);
    expect(F.KeepUniqueItem(Number.NaN, Number.NaN, 1, false)).toBe(false);
    expect(F.KeepUniqueItem(1.5, 0, 5, false)).toBe(false);
    expect(F.KeepUniqueItem(-1, 0, 1.5, true)).toBe(false);
    expect(F.KeepUniqueItem(0, 0, 1e18, true)).toBe(false);
    expect(F.StableTieCompare(-7, 5, 2)).toBe(-7);
    expect(F.StableTieCompare(0, -2, -1)).toBe(-1);
    expect(F.StableTieCompare(0, -1, -2)).toBe(1);
    expect(F.StableTieCompare(0, 1e18, 2e18)).toBe(-1);
    expect(F.StableTieCompare(0, 1e18, 1e18)).toBe(0);
    expect(F.ClassifyFilterResult(huge, false)).toBe(0);

    expect(P.PlanPivotStatus(1, 1, Number.NaN, 1, 702, 65536, 100)).toBe(1);
    expect(P.PlanPivotStatus(1, 1, 1.5, 1, 702, 65536, 100)).toBe(1);
    expect(P.PlanPivotStatus(huge, 1, 1, 1, 702, 65536, 100)).toBe(2);
    expect(P.PlanPivotStatus(8388608, 1, 1, 1, 8388607, 65536, 100)).toBe(2);
    expect(P.PlanPivotStatus(10000000, 1, 1, 1, 9000000, 65536, 100)).toBe(2);
    expect(P.PlanPivotStatus(1, 1, 10000000, 1, 702, 20000000, 9000000)).toBe(3);
    expect(P.PlanPivotStatus(1, 1, 10000000, 1, 702, 20000000, 10000000)).toBe(0);
    expect(P.PlanPivotStatus(1, 1, 1, 1, 702, 65536, Number.NaN)).toBe(3);
    expect(P.PlanPivotStatus(1, 1, 1, 1, 702, 65536, Number.POSITIVE_INFINITY)).toBe(0);
    expect(P.PlanPivotStatus(1, 1, 1, 1, 702, 65536, huge)).toBe(0);
    expect(P.CompareGroupKey(huge, huge, -5, 0, 1)).toBe(-5);
    expect(P.CompareGroupKey(-1, 0, 0, 0, 0)).toBe(-1);
    expect(P.CompareGroupKey(1e18, 2e18, 0, 0, 0)).toBe(-1);
    expect(P.CompareGroupKey(0, 0, 0, -1, -2)).toBe(1);
    expect(P.CompareGroupKey(0, 0, 0, 1e18, 2e18)).toBe(-1);
    expect(P.AggregateContributes(99, "n")).toBe(true);
    expect(P.AggregateContributes(99, "t")).toBe(false);
    expect(P.AggregateStatus(99, 0)).toBe(0);
    expect(P.AggregateContributesNumeric("n")).toBe(true);
    expect(P.AggregateContributesNumeric("t")).toBe(false);
    expect(P.AggregateContributesCountA("t")).toBe(true);
    expect(P.AggregateContributesCountA("b")).toBe(false);
    expect(P.IsNumericType("n")).toBe(true);
    expect(P.IsNumericType("t")).toBe(false);
    expect(P.IsBlankType("b")).toBe(true);
    expect(P.IsBlankType("n")).toBe(false);
  });

  test("PrepareSpillMutation preserves first-blocker order across spill and pivot cells", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    const spillChild = sheet.GetAssuredCell("B1");
    spillChild.spillowner = "A1";
    const pivotChild = sheet.GetAssuredCell("B2");
    pivotChild.pivotowner = "D1";

    expect(SC.PrepareSpillMutation(sheet, ["B1:B2"], false)).toBe(SC.SpillCommandError);

    const sheet2 = new SC.Sheet();
    const firstPivot = sheet2.GetAssuredCell("B1");
    firstPivot.pivotowner = "D1";
    const secondSpill = sheet2.GetAssuredCell("B2");
    secondSpill.spillowner = "A1";

    expect(SC.PrepareSpillMutation(sheet2, ["B1:B2"], false)).toBe(SC.Pivot.CommandError);
  });

  test("MaterializeSpill and RefreshPivot classify foreign-owner, blank-formatted, and merged collisions", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    const foreign = sheet.GetAssuredCell("D1");
    foreign.spillowner = "Z1";
    const arr = {
      type: "array",
      value: {
        rows: 1,
        cols: 2,
        cells: [
          [
            { type: "n", value: 1 },
            { type: "n", value: 2 },
          ],
        ],
      },
    };
    expect(SC.MaterializeSpill(sheet, "C1", arr)).toBeNull();

    // Presentation is not content. The value is temporary, the style is not.
    const sheetBlank = new SC.Sheet();
    await scheduleCommands(SC, sheetBlank, ["set D1 bgcolor #eeeeee"]);
    const bgcolor = sheetBlank.cells.D1.bgcolor;
    expect(bgcolor).toBeTruthy();
    expect(SC.MaterializeSpill(sheetBlank, "C1", arr)).toEqual({ type: "n", value: 1 });
    expect(sheetBlank.cells.D1).toMatchObject({ bgcolor, spillowner: "C1", datavalue: 2 });
    SC.ClearSpill(sheetBlank, sheetBlank.cells.C1);
    expect(sheetBlank.cells.D1).toMatchObject({ bgcolor, valuetype: "b", datavalue: "" });
    expect(sheetBlank.cells.D1.spillowner).toBeUndefined();

    // Pivot collision against a foreign spill cell fails with #PIVOT!.
    const sheetPivot = new SC.Sheet();
    await scheduleCommands(SC, sheetPivot, [
      "set A1 value t Cat",
      "set B1 value t Val",
      "set A2 value t x",
      "set B2 value n 10",
    ]);
    const blocker = sheetPivot.GetAssuredCell("E2");
    blocker.spillowner = "Z1";
    sheetPivot.pivots = {
      D1: {
        anchor: "D1",
        source: "A1:B2",
        rowFields: ["Cat"],
        colFields: [],
        valueFields: [{ field: "Val", agg: "sum" }],
      },
    };
    const err = SC.Pivot.RefreshPivot(sheetPivot, "D1");
    expect(err).toBe("#PIVOT! (output collides with existing content)");
  });
});
