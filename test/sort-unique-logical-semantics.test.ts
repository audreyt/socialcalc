import { expect, test } from "vite-plus/test";
import { loadSocialCalc, recalcSheet, scheduleCommands } from "./helpers/socialcalc";

async function runSheet(commands: string[]) {
  const SC = await loadSocialCalc();
  const sheet = new SC.Sheet();
  await scheduleCommands(SC, sheet, commands, true, 4000);
  await recalcSheet(SC, sheet, 4000);
  return {
    SC,
    sheet,
    cell: (coord: string) => sheet.cells[coord],
    evaluate: (formula: string) =>
      SC.Formula.evaluate_parsed_formula(SC.Formula.ParseFormulaIntoTokens(formula), sheet, true),
  };
}

test("SORT puts blank cells last in both ascending and descending and preserves blank type", async () => {
  const { sheet } = await runSheet([
    "set E1 value n 5",
    "set E2 value n 3",
    "set A1 formula SORT(E1:E6)",
    "set B1 formula SORT(E1:E6,1,-1)",
  ]);

  expect(["A1", "A2", "A3", "A4", "A5", "A6"].map((c) => sheet.cells[c]?.datavalue)).toEqual([
    3,
    5,
    "",
    "",
    "",
    "",
  ]);
  expect(["A1", "A2", "A3", "A4", "A5", "A6"].map((c) => sheet.cells[c]?.valuetype)).toEqual([
    "n",
    "n",
    "b",
    "b",
    "b",
    "b",
  ]);
  expect(["B1", "B2", "B3", "B4", "B5", "B6"].map((c) => sheet.cells[c]?.datavalue)).toEqual([
    5,
    3,
    "",
    "",
    "",
    "",
  ]);
  expect(["B1", "B2", "B3", "B4", "B5", "B6"].map((c) => sheet.cells[c]?.valuetype)).toEqual([
    "n",
    "n",
    "b",
    "b",
    "b",
    "b",
  ]);
});

test("SORT ranks numbers < text < logicals < errors < blanks; TRUE is not sorted as 1", async () => {
  const { sheet } = await runSheet([
    "set E1 text t b",
    "set E2 text t A",
    "set E3 value n 10",
    "set E4 value n 2",
    "set E5 text t a",
    "set E6 constant nl 1 TRUE",
    "set A1 formula SORT(E1:E6)",
    "set B1 formula SORT(E1:E6,1,-1)",
    "set C1 formula UNIQUE(E1:E6)",
  ]);

  expect(["A1", "A2", "A3", "A4", "A5", "A6"].map((c) => sheet.cells[c]?.datavalue)).toEqual([
    2,
    10,
    "A",
    "a",
    "b",
    1,
  ]);
  expect(["A1", "A2", "A3", "A4", "A5", "A6"].map((c) => sheet.cells[c]?.valuetype)).toEqual([
    "n",
    "n",
    "t",
    "t",
    "t",
    "nl",
  ]);

  expect(["B1", "B2", "B3", "B4", "B5", "B6"].map((c) => sheet.cells[c]?.datavalue)).toEqual([
    1,
    "b",
    "A",
    "a",
    10,
    2,
  ]);
  expect(["B1", "B2", "B3", "B4", "B5", "B6"].map((c) => sheet.cells[c]?.valuetype)).toEqual([
    "nl",
    "t",
    "t",
    "t",
    "n",
    "n",
  ]);

  expect(["C1", "C2", "C3", "C4", "C5", "C6"].map((c) => sheet.cells[c]?.datavalue)).toEqual([
    "b",
    "A",
    10,
    2,
    "a",
    1,
  ]);
  expect(["C1", "C2", "C3", "C4", "C5", "C6"].map((c) => sheet.cells[c]?.valuetype)).toEqual([
    "t",
    "t",
    "n",
    "n",
    "t",
    "nl",
  ]);
});

test("SORT and SORTBY order FALSE < TRUE after text, errors after logicals, and blanks last in both directions", async () => {
  const { evaluate } = await runSheet([
    "set A1 constant nl 1 TRUE",
    "set A2 constant e#REF! 0 #REF!",
    "set A3 text t z",
    "set A4 constant nl 0 FALSE",
    "set A5 value n 1",
    "set A6 value n 0",
    "set A8 constant e#DIV/0! 0 #DIV/0!",
    "set B1 text t r-true",
    "set B2 text t r-ref",
    "set B3 text t r-text",
    "set B4 text t r-false",
    "set B5 text t r-one",
    "set B6 text t r-zero",
    "set B7 text t r-blank",
    "set B8 text t r-div0",
  ]);

  const sortAsc: any = evaluate("SORT(A1:B8,1,1)");
  expect(sortAsc.value.cells.map((r: any[]) => r[1].value)).toEqual([
    "r-zero",
    "r-one",
    "r-text",
    "r-false",
    "r-true",
    "r-div0",
    "r-ref",
    "r-blank",
  ]);

  const sortDesc: any = evaluate("SORT(A1:B8,1,-1)");
  expect(sortDesc.value.cells.map((r: any[]) => r[1].value)).toEqual([
    "r-ref",
    "r-div0",
    "r-true",
    "r-false",
    "r-text",
    "r-one",
    "r-zero",
    "r-blank",
  ]);

  const sortByAsc: any = evaluate("SORTBY(B1:B8,A1:A8,1)");
  expect(sortByAsc.value.cells.map((r: any[]) => r[0].value)).toEqual([
    "r-zero",
    "r-one",
    "r-text",
    "r-false",
    "r-true",
    "r-div0",
    "r-ref",
    "r-blank",
  ]);

  const sortByDesc: any = evaluate("SORTBY(B1:B8,A1:A8,-1)");
  expect(sortByDesc.value.cells.map((r: any[]) => r[0].value)).toEqual([
    "r-ref",
    "r-div0",
    "r-true",
    "r-false",
    "r-text",
    "r-one",
    "r-zero",
    "r-blank",
  ]);
});

test("SORT and SORTBY break ties between blank keys using secondary sort keys", async () => {
  const { evaluate } = await runSheet([
    "set A2 value n 10",
    "set A4 value n 20",
    "set B1 value n 9",
    "set B2 value n 2",
    "set B3 value n 1",
    "set B4 value n 5",
  ]);

  const multi: any = evaluate("SORT(A1:B4,1,1,2,1)");
  expect(multi.value.cells.map((r: any[]) => r[1].value)).toEqual([2, 5, 1, 9]);

  const multiBy: any = evaluate("SORTBY(B1:B4,A1:A4,-1,B1:B4,1)");
  expect(multiBy.value.cells.map((r: any[]) => r[0].value)).toEqual([5, 2, 1, 9]);
});

test("UNIQUE keeps logicals distinct from numbers, merges numeric formats, stays case-sensitive, and preserves blanks", async () => {
  const { evaluate } = await runSheet([
    "set A1 value n 1",
    "set A2 constant n$ 1 $1",
    "set A3 constant n% 1 100%",
    "set A4 constant nl 1 TRUE",
    "set A5 value n 0",
    "set A6 constant nl 0 FALSE",
    "set A7 text t A",
    "set A8 text t a",
    "set A9 color #112233",
    "set A11 constant e#REF! 0 #REF!",
    "set A12 constant e#REF! 0 #REF!",
  ]);

  const res: any = evaluate("UNIQUE(A1:A12)");
  expect(res.type).toBe("array");
  expect(res.value.cells.map((r: any[]) => [r[0].type, r[0].value])).toEqual([
    ["n", 1],
    ["nl", 1],
    ["n", 0],
    ["nl", 0],
    ["t", "A"],
    ["t", "a"],
    ["b", ""],
    ["e#REF!", 0],
  ]);
});

test("CompareTypedCells enforces blanks < numbers < text < logicals < errors directly (while SORT pins blanks last)", async () => {
  const SC = await loadSocialCalc();
  const cmp = SC.Formula.CompareTypedCells;
  const num = { type: "n", value: 1 };
  const txt = { type: "t", value: "a" };
  const fls = { type: "nl", value: 0 };
  const tru = { type: "nl", value: 1 };
  const err = { type: "e#REF!", value: 0 };
  const blk = { type: "b", value: "" };

  expect(cmp(blk, num)).toBeLessThan(0);
  expect(cmp(num, txt)).toBeLessThan(0);
  expect(cmp(txt, fls)).toBeLessThan(0);
  expect(cmp(fls, tru)).toBeLessThan(0);
  expect(cmp(tru, fls)).toBeGreaterThan(0);
  expect(cmp(fls, fls)).toBe(0);
  expect(cmp(tru, err)).toBeLessThan(0);
  expect(cmp(blk, err)).toBeLessThan(0);
  expect(cmp(blk, blk)).toBe(0);
});
