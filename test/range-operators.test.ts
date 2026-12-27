import { expect, test } from "vite-plus/test";
import { loadSocialCalc, recalcSheet, scheduleCommands } from "./helpers/socialcalc";

async function sample() {
  const SC = await loadSocialCalc();
  const sheet = new SC.Sheet();
  await scheduleCommands(SC, sheet, [
    "set A1 text t apple",
    "set A2 text t pear",
    "set A3 text t fig",
    "set B1 value n 1",
    "set B2 value n 2",
    "set B3 value n 3",
    "name define SCORES B1:B3",
  ]);
  const evaluate = (formula: string) =>
    SC.Formula.evaluate_parsed_formula(SC.Formula.ParseFormulaIntoTokens(formula), sheet, true);
  return { SC, sheet, evaluate };
}

test("a comparison is a FILTER mask, never a remainder on the operand stack", async () => {
  const { SC, sheet } = await sample();
  await scheduleCommands(SC, sheet, [
    "set D1 formula FILTER(A1:A3,B1:B3>1)",
    "set E1 formula FILTER(A1:A3,B1:B3>5)",
    "set F1 formula FILTER(A1:A3,SCORES=2)",
    "set G1 formula SUM(FILTER(B1:B3,B1:B3>=3))",
    "set H1 formula FILTER(A1:A3,2<>B1:B3)",
  ]);
  await recalcSheet(SC, sheet);
  expect([sheet.cells.D1.datavalue, sheet.cells.D2.datavalue, sheet.cells.D3]).toEqual([
    "pear",
    "fig",
    undefined,
  ]);
  expect(sheet.cells.E1.valuetype).toBe("e#CALC!");
  expect(sheet.cells.F1.datavalue).toBe("pear");
  expect(sheet.cells.F2).toBeUndefined();
  expect(sheet.cells.G1.datavalue).toBe(3);
  expect([sheet.cells.H1.datavalue, sheet.cells.H2.datavalue]).toEqual(["apple", "fig"]);
});

test("both operands contribute exactly once for every binary range operator", async () => {
  const { evaluate } = await sample();
  const cases: Record<string, readonly (number | string)[]> = {
    "B1:B3+1": [2, 3, 4],
    "4-B1:B3": [3, 2, 1],
    "B1:B3*B1:B3": [1, 4, 9],
    "6/B1:B3": [6, 3, 2],
    "2^SCORES": [2, 4, 8],
    'A1:A3&"!"': ["apple!", "pear!", "fig!"],
    "B1:B3<2": [1, 0, 0],
    "B1:B3<=2": [1, 1, 0],
    "2>=B1:B3": [1, 1, 0],
    "B1:B3=1": [1, 0, 0],
    "B1:B3<>1": [0, 1, 1],
    "B1:B3>2": [0, 0, 1],
    "B1:B3*-1": [-1, -2, -3],
    "B1:B3=B1:B3": [1, 1, 1],
  };
  for (const [formula, values] of Object.entries(cases)) {
    const result = evaluate(formula);
    expect(result.type, formula).toBe("array");
    expect(
      result.value.cells.flat().map((cell: { value: unknown }) => cell.value),
      formula,
    ).toEqual(values);
  }
  expect(evaluate("SUM(B1:B3*B1:B3)").value).toBe(14);
  expect(evaluate("SUM(B1:B3+B1:B2)").type).toBe("e#VALUE!");
  expect(evaluate("B1:B100001>1").type).toBe("e#VALUE!");
  expect(evaluate("B1:B1+1")).toMatchObject({ type: "n", value: 2 });
});

test("horizontal masks address each column and cross-sheet masks read their own sheet", async () => {
  const { SC, evaluate } = await sample();
  SC.Formula.AddSheetToCache(
    "MARKS",
    "version:1.5\ncell:A1:v:3\ncell:B1:v:1\nsheet:c:2:r:1\n",
    false,
  );
  expect(evaluate("MARKS!A1:B1>1")).toMatchObject({
    type: "array",
    value: { rows: 1, cols: 2, cells: [[{ value: 1 }, { value: 0 }]] },
  });
  expect(evaluate('A1:A2&REPT("x",500001)').type).toBe("e#VALUE!");
});

test("direct evaluators acquire and release a work budget and propagate unrelated errors", async () => {
  const { SC, sheet } = await sample();
  const tokens = SC.Formula.ParseFormulaIntoTokens("1+1");
  expect(SC.Formula.EvaluateFormulaTokens(tokens, sheet, [], false)).toMatchObject({
    type: "n",
    value: 2,
  });
  const cause = new Error("name lookup failed");
  Object.defineProperty(sheet.names, "BROKEN", {
    get() {
      throw cause;
    },
  });
  expect(() =>
    SC.Formula.evaluate_parsed_formula(SC.Formula.ParseFormulaIntoTokens("BROKEN"), sheet),
  ).toThrow(cause);
  expect(SC.Formula.CompileRegex("[a-z]+", "")?.test("red")).toBe(true);
});
