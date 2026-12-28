import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { expect, test } from "vite-plus/test";
import { loadSocialCalc, recalcSheet, scheduleCommands } from "./helpers/socialcalc";

const root = fileURLToPath(new URL("..", import.meta.url));
const loadKernel = () => {
  const generated = readFileSync(join(root, "js/array-shape-kernel.generated.js"), "utf8");
  return vm.runInNewContext(`${generated}\nArrayShapeKernel;`) as typeof ArrayShapeKernel;
};

const toList = <T>(items: T[]): ArrayShapeKernelTypes.List<T> => {
  let list: ArrayShapeKernelTypes.List<T> = { $: "Nil" };
  for (let i = items.length - 1; i >= 0; i--) {
    list = { $: "Con", head: items[i]!, tail: list };
  }
  return list;
};

const fromList = <T>(list: ArrayShapeKernelTypes.List<T>): T[] => {
  const out: T[] = [];
  for (let cur = list; cur.$ === "Con"; cur = cur.tail) out.push(cur.head);
  return out;
};

test("ArrayShapeKernel exposes exactly the fourteen planned exports", () => {
  const kernel = loadKernel();
  expect(Object.keys(kernel).sort()).toEqual([
    "choose_indices",
    "coerce_scalar",
    "expand_is_src",
    "plan_expand",
    "plan_rect",
    "plan_stack",
    "plan_wrap",
    "select_extent",
    "stack_is_src",
    "tocol_filter",
    "transpose_dims",
    "transpose_pos",
    "variadic_item_action",
    "wrap_slot",
  ]);
});

test("ArrayShapeKernel enforces exact SocialCalc 702 / 65536 / 100000 bounds without overflow", () => {
  const K = loadKernel();
  expect(K.plan_rect(1, 702, 702, 65536, 100000)).toEqual({ $: "DimOk", rows: 1, cols: 702 });
  expect(K.plan_rect(1, 703, 702, 65536, 100000)).toEqual({ $: "DimNum" });
  expect(K.plan_rect(65536, 1, 702, 65536, 100000)).toEqual({ $: "DimOk", rows: 65536, cols: 1 });
  expect(K.plan_rect(65537, 1, 702, 65536, 100000)).toEqual({ $: "DimNum" });
  expect(K.plan_rect(200, 500, 702, 65536, 100000)).toEqual({ $: "DimOk", rows: 200, cols: 500 });
  expect(K.plan_rect(200, 501, 702, 65536, 100000)).toEqual({ $: "DimNum" });
  expect(K.plan_rect(0, 703, 702, 65536, 100000)).toEqual({ $: "DimValue" });
  expect(K.plan_rect(65537, 0, 702, 65536, 100000)).toEqual({ $: "DimValue" });
  // Axis bounds guard Nat.mul so huge dimensions at 2^47-1 return DimNum instead of throwing.
  const limit = 140737488355327;
  expect(K.plan_rect(limit, limit, 702, 65536, 100000)).toEqual({ $: "DimNum" });
  expect(K.plan_wrap(true, 1, 100001, 1, 702, 65536, 100000)).toEqual({ $: "DimNum" });
  expect(K.plan_wrap(true, 1, 100000, 1, 702, 65536, 100000)).toEqual({ $: "DimNum" });
  expect(K.plan_wrap(true, 1, 65536, 1, 702, 65536, 100000)).toEqual({
    $: "DimOk",
    rows: 65536,
    cols: 1,
  });
  expect(
    K.plan_stack(
      false,
      toList([
        { $: "Dims", rows: 50001, cols: 1 },
        { $: "Dims", rows: 50001, cols: 1 },
      ]),
      702,
      65536,
      100000,
    ),
  ).toEqual({ $: "DimNum" });
  expect(K.plan_stack(true, { $: "Nil" }, 702, 65536, 100000)).toEqual({ $: "DimValue" });
});

test("ArrayShapeKernel transpose, choose, take/drop, tocol, wrap, expand contracts", () => {
  const K = loadKernel();
  const td = K.transpose_dims(3, 5);
  expect(td).toEqual({ $: "Dims", rows: 5, cols: 3 });
  expect(K.transpose_dims(td.rows, td.cols)).toEqual({ $: "Dims", rows: 3, cols: 5 });
  const tp = K.transpose_pos(2, 4);
  expect(tp).toEqual({ $: "Coord", row: 4, col: 2 });
  expect(K.transpose_pos(tp.row, tp.col)).toEqual({ $: "Coord", row: 2, col: 4 });

  const chosen = K.choose_indices(
    4,
    toList([
      { $: "Signed", dir: { $: "Fwd" }, mag: 1 },
      { $: "Signed", dir: { $: "Rev" }, mag: 1 },
      { $: "Signed", dir: { $: "Rev" }, mag: 4 },
    ]),
  );
  expect(chosen.$).toBe("Some");
  if (chosen.$ === "Some") expect(fromList(chosen.value)).toEqual([0, 3, 0]);
  expect(K.choose_indices(4, { $: "Nil" })).toEqual({ $: "None" });
  expect(K.choose_indices(4, toList([{ $: "Signed", dir: { $: "Rev" }, mag: 0 }]))).toEqual({
    $: "None",
  });
  expect(K.choose_indices(4, toList([{ $: "Signed", dir: { $: "Fwd" }, mag: 5 }]))).toEqual({
    $: "None",
  });

  expect(K.select_extent(3, { $: "Signed", dir: { $: "Fwd" }, mag: 0 }, true)).toEqual({
    $: "SpanCalc",
  });
  expect(K.select_extent(3, { $: "Signed", dir: { $: "Rev" }, mag: 0 }, false)).toEqual({
    $: "SpanOk",
    start: 0,
    count: 3,
  });
  expect(K.select_extent(3, { $: "Signed", dir: { $: "Rev" }, mag: 10 }, true)).toEqual({
    $: "SpanOk",
    start: 0,
    count: 3,
  });
  expect(K.select_extent(3, { $: "Signed", dir: { $: "Rev" }, mag: 3 }, false)).toEqual({
    $: "SpanCalc",
  });

  const kinds = toList<ArrayShapeKernelTypes.CellKind>([
    { $: "Val" },
    { $: "Blank" },
    { $: "Err" },
  ]);
  for (const [mode, expected] of [
    [0, [0, 1, 2]],
    [1, [0, 2]],
    [2, [0, 1]],
    [3, [0]],
  ] as const) {
    const res = K.tocol_filter(mode, kinds);
    expect(res.$).toBe("Some");
    if (res.$ === "Some") expect(fromList(res.value)).toEqual(expected);
  }
  expect(K.tocol_filter(4, kinds)).toEqual({ $: "None" });

  expect(K.wrap_slot(5, 2, true, 2, 0)).toEqual({ $: "From", idx: 4 });
  expect(K.wrap_slot(5, 2, true, 2, 1)).toEqual({ $: "Pad" });
  expect(K.wrap_slot(5, 2, false, 0, 2)).toEqual({ $: "From", idx: 4 });
  expect(K.wrap_slot(5, 2, false, 1, 2)).toEqual({ $: "Pad" });
  expect(K.plan_expand(3, 2, 2, 1000, 702, 65536, 100000)).toEqual({ $: "DimValue" });
  expect(K.expand_is_src(2, 3, 1, 2)).toBe(true);
  expect(K.expand_is_src(2, 3, 2, 0)).toBe(false);
  expect(K.stack_is_src(2, 1)).toBe(true);
  expect(K.stack_is_src(2, 2)).toBe(false);
});

test("ArrayShapeKernel list loops stay tail-recursive at 50,000 elements", () => {
  const K = loadKernel();
  const N = 50_000;

  const selectors: ArrayShapeKernelTypes.Signed[] = [];
  for (let i = 0; i < N; i++) {
    selectors.push({ $: "Signed", dir: { $: i % 2 === 0 ? "Fwd" : "Rev" }, mag: (i % 5) + 1 });
  }
  const chosen = K.choose_indices(5, toList(selectors));
  expect(chosen.$).toBe("Some");
  if (chosen.$ === "Some") {
    const picked = fromList(chosen.value);
    expect(picked.length).toBe(N);
    expect(picked[0]).toBe(0);
    expect(picked[1]).toBe(3);
    expect(picked[N - 1]).toBe(0);
  }

  const kinds: ArrayShapeKernelTypes.CellKind[] = [];
  for (let i = 0; i < N; i++) {
    kinds.push(i % 3 === 0 ? { $: "Val" } : i % 3 === 1 ? { $: "Blank" } : { $: "Err" });
  }
  const kept = K.tocol_filter(3, toList(kinds));
  expect(kept.$).toBe("Some");
  if (kept.$ === "Some") {
    const indices = fromList(kept.value);
    expect(indices.length).toBe(Math.ceil(N / 3));
    expect(indices[0]).toBe(0);
    expect(indices.at(-1)).toBe(N - 2);
  }

  const shapes: ArrayShapeKernelTypes.Dims[] = [];
  for (let i = 0; i < N; i++) {
    shapes.push({ $: "Dims", rows: 1, cols: 1 });
  }
  expect(K.plan_stack(false, toList(shapes), 702, 65536, 100000)).toEqual({
    $: "DimOk",
    rows: N,
    cols: 1,
  });
  expect(K.plan_stack(true, toList(shapes), 702, 65536, 100000)).toEqual({ $: "DimNum" });
});

test("ArrayShapeFunctions clamps huge/negative inputs and reports exact errors", async () => {
  const SC = await loadSocialCalc();
  const sheet = new SC.Sheet();
  await scheduleCommands(SC, sheet, ["set A1 value n 1", "set B1 value n 2"], true, 4000);
  await recalcSheet(SC, sheet);
  const evaluate = (formula: string) =>
    SC.Formula.evaluate_parsed_formula(SC.Formula.ParseFormulaIntoTokens(formula), sheet, true);

  // Above 2^47 - 1 (clampArrayShapeNat upper branch).
  expect(evaluate("SEQUENCE(1000000000000000)").type).toBe("e#NUM!");
  expect(evaluate("EXPAND(A1:B1,1000000000000000)").type).toBe("e#NUM!");
  expect(evaluate("TAKE(A1:B1,0,1000000000000000)").type).toBe("e#CALC!");
  const takeHuge: any = evaluate("TAKE(A1:B1,1,1000000000000000)");
  expect(takeHuge.type).toBe("array");
  expect(takeHuge.value.cells.map((row: any[]) => row.map((c: any) => c.value))).toEqual([[1, 2]]);
  expect(evaluate("DROP(A1:B1,0,1000000000000000)").type).toBe("e#CALC!");
  expect(evaluate("CHOOSECOLS(A1:B1,-1000000000000000)").type).toBe("e#VALUE!");

  // Fractional/NaN integers rejected before entering the Bend kernel.
  expect(evaluate("SEQUENCE(2,1.5)").type).toBe("e#VALUE!");
  expect(evaluate("SEQUENCE(2,NaN)").type).toBe("e#VALUE!");
  expect(evaluate("CHOOSECOLS(A1:B1,1.5)").type).toBe("e#VALUE!");
  expect(evaluate("CHOOSECOLS(A1:B1,NaN)").type).toBe("e#VALUE!");
  expect(evaluate("WRAPROWS(A1:B1,1.5)").type).toBe("e#VALUE!");
  expect(evaluate("WRAPROWS(A1:B1,1000000000000000)").type).toBe("e#NUM!");

  // Negative integers rejected for ignore/wrap_count/expand targets.
  expect(evaluate("TOCOL(A1:B1,-1)").type).toBe("e#VALUE!");
  expect(evaluate("WRAPROWS(A1:B1,-1)").type).toBe("e#VALUE!");
  expect(evaluate("EXPAND(A1:B1,-1)").type).toBe("e#VALUE!");
  expect(evaluate("EXPAND(A1:B1,1,-1)").type).toBe("e#VALUE!");

  // Direct call with a synthetic 0x1 array exercises HSTACK DimValue -> #VALUE!.
  const rawOperand: any[] = [
    { type: "start", value: "" },
    { type: "array", value: { rows: 0, cols: 1, cells: [] } },
  ];
  const foperand: any[] = [];
  SC.Formula.CopyFunctionArgs(rawOperand, foperand);
  const result: any[] = [];
  SC.Formula.ArrayShapeFunctions("HSTACK", result, foperand, sheet);
  expect(result[0].type).toBe("e#VALUE!");
});
