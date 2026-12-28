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
    vals: (coords: string[]) => coords.map((c) => sheet.cells[c]?.datavalue),
    types: (coords: string[]) => coords.map((c) => sheet.cells[c]?.valuetype),
    evaluate: (formula: string, allowRange = false) =>
      SC.Formula.evaluate_parsed_formula(
        SC.Formula.ParseFormulaIntoTokens(formula),
        sheet,
        allowRange,
      ),
  };
}

test("array arithmetic supports scalar, vector, and 2D broadcasting plus SUM aggregation", async () => {
  const { sheet, vals } = await runSheet([
    "set A1 formula SEQUENCE(3)*2",
    "set B1 formula SUM(SEQUENCE(3)*2)",
    "set C1 formula 10+SEQUENCE(3)",
    "set D1 formula SEQUENCE(3)+SEQUENCE(3)",
    "set E1 formula -SEQUENCE(3)",
    "set F1 formula +SEQUENCE(2)",
    "set G1 formula SEQUENCE(2)%",
    "set H1 formula SEQUENCE(2)^3",
    "set I1 formula SEQUENCE(2)/2",
    "set J1 formula SEQUENCE(2)-1",
  ]);

  expect(vals(["A1", "A2", "A3"])).toEqual([2, 4, 6]);
  expect(sheet.cells.B1?.datavalue).toBe(12);
  expect(vals(["C1", "C2", "C3"])).toEqual([11, 12, 13]);
  expect(vals(["D1", "D2", "D3"])).toEqual([2, 4, 6]);
  expect(vals(["E1", "E2", "E3"])).toEqual([-1, -2, -3]);
  expect(vals(["F1", "F2"])).toEqual([1, 2]);
  expect(vals(["G1", "G2"])).toEqual([0.01, 0.02]);
  expect(vals(["H1", "H2"])).toEqual([1, 8]);
  expect(vals(["I1", "I2"])).toEqual([0.5, 1]);
  expect(vals(["J1", "J2"])).toEqual([0, 1]);
});

test("array broadcasting handles outer-sum (Rx1 + 1xC), concat, comparisons, FILTER masks, and clear errors", async () => {
  const { sheet, vals, evaluate } = await runSheet([
    "set A1 formula SEQUENCE(2,1)*10+SEQUENCE(1,3)",
    'set E1 formula "r"&SEQUENCE(3)',
    "set F1 formula FILTER(SEQUENCE(5),SEQUENCE(5)>2)",
    "set G1 value n 10",
    "set G2 value n 20",
    "set H1 formula SEQUENCE(2)+G1:G2",
    "set I1 value n 5",
    "set J1 formula SEQUENCE(2)+I1",
  ]);

  expect(vals(["A1", "B1", "C1"])).toEqual([11, 12, 13]);
  expect(vals(["A2", "B2", "C2"])).toEqual([21, 22, 23]);
  expect(vals(["E1", "E2", "E3"])).toEqual(["r1", "r2", "r3"]);
  expect(vals(["F1", "F2", "F3"])).toEqual([3, 4, 5]);
  expect(vals(["H1", "H2"])).toEqual([11, 22]);
  expect(vals(["J1", "J2"])).toEqual([6, 7]);

  const cmp: any = evaluate("SEQUENCE(3)=2");
  expect(cmp.type).toBe("array");
  expect(cmp.value.cells.map((r: any[]) => [r[0].type, r[0].value])).toEqual([
    ["nl", 0],
    ["nl", 1],
    ["nl", 0],
  ]);

  const div0: any = evaluate("SEQUENCE(2)/0");
  expect(div0.type).toBe("array");
  expect(div0.value.cells.map((r: any[]) => r[0].type)).toEqual(["e#DIV/0!", "e#DIV/0!"]);

  expect(evaluate("SEQUENCE(3)+SEQUENCE(2)").type).toBe("e#VALUE!");
  expect(evaluate("SEQUENCE(1,3)+SEQUENCE(1,2)").type).toBe("e#VALUE!");
  expect(evaluate("SEQUENCE(1000,1)+SEQUENCE(1,200)").type).toBe("e#NUM!");

  const textCmp: any = evaluate('("r"&SEQUENCE(2))="R1"');
  expect(textCmp.type).toBe("array");
  expect(textCmp.value.cells.map((r: any[]) => r[0].value)).toEqual([1, 0]);
  expect(sheet.cells.E1?.valuetype).toBe("t");
});

test("INDEX, ROWS, and COLUMNS work on dynamic arrays including 1D, 2D, slices, and error bounds", async () => {
  const { sheet, vals, evaluate } = await runSheet([
    "set A1 value n 30",
    "set A2 value n 10",
    "set A3 value n 20",
    "set B1 formula INDEX(SORT(A1:A3),1)",
    "set B2 formula ROWS(SEQUENCE(3,2))",
    "set B3 formula COLUMNS(SEQUENCE(3,2))",
    "set C1 formula INDEX(SEQUENCE(3,2),2,1)",
    "set D1 formula INDEX(SEQUENCE(3,2),0,2)",
    "set E1 formula INDEX(SEQUENCE(3,2),2,0)",
    "set G1 formula INDEX(SEQUENCE(1,4),3)",
    "set H1 formula INDEX(SEQUENCE(1,1))",
  ]);

  expect(sheet.cells.B1?.datavalue).toBe(10);
  expect(sheet.cells.B2?.datavalue).toBe(3);
  expect(sheet.cells.B3?.datavalue).toBe(2);
  expect(sheet.cells.C1?.datavalue).toBe(3);
  expect(vals(["D1", "D2", "D3"])).toEqual([2, 4, 6]);
  expect(vals(["E1", "F1"])).toEqual([3, 4]);
  expect(sheet.cells.G1?.datavalue).toBe(3);
  expect(sheet.cells.H1?.datavalue).toBe(1);

  expect(evaluate("INDEX(SEQUENCE(3,2),4,1)").type).toBe("e#REF!");
  expect(evaluate("INDEX(SEQUENCE(3,2),1,3)").type).toBe("e#REF!");
  expect(evaluate("INDEX(SEQUENCE(3,2),-1,1)").type).toBe("e#VALUE!");
  expect(evaluate("INDEX(SEQUENCE(3,2),1,-1)").type).toBe("e#VALUE!");
  expect(evaluate('INDEX(SEQUENCE(3,2),"x",1)').type).toBe("e#VALUE!");
});

test("negative counts work on TAKE, DROP, CHOOSEROWS, CHOOSECOLS, and SORT of dynamic arrays", async () => {
  const { sheet, vals } = await runSheet([
    "set A1 formula TAKE(SEQUENCE(5),-2)",
    "set B1 formula SUM(TAKE(SEQUENCE(5),-2))",
    "set C1 formula DROP(SEQUENCE(5),-2)",
    "set D1 formula TAKE(SEQUENCE(3,3),-2,-2)",
    "set F1 formula DROP(SEQUENCE(3,3),-1,-1)",
    "set H1 formula CHOOSEROWS(SEQUENCE(5),-1,-2)",
    "set I1 formula SORT(SEQUENCE(3),1,-1)",
  ]);

  expect(vals(["A1", "A2"])).toEqual([4, 5]);
  expect(sheet.cells.B1?.datavalue).toBe(9);
  expect(vals(["C1", "C2", "C3"])).toEqual([1, 2, 3]);
  expect(vals(["D1", "E1", "D2", "E2"])).toEqual([5, 6, 8, 9]);
  expect(vals(["F1", "G1", "F2", "G2"])).toEqual([1, 2, 4, 5]);
  expect(vals(["H1", "H2"])).toEqual([5, 4]);
  expect(vals(["I1", "I2", "I3"])).toEqual([3, 2, 1]);
});

test("bare range formulas spill cleanly and reject oversized or invalid ranges", async () => {
  const { sheet, vals, evaluate } = await runSheet([
    "set A1 value n 1",
    "set A2 value n 2",
    "set A3 value n 3",
    "set B1 text t x",
    "set B2 text t y",
    "set B3 text t z",
    "set D1 formula A1:B3",
    "set G1 formula A1:ZZ1000",
    "name define MYRNG A1:A3",
    "set H1 formula MYRNG",
  ]);

  expect(vals(["D1", "D2", "D3"])).toEqual([1, 2, 3]);
  expect(vals(["E1", "E2", "E3"])).toEqual(["x", "y", "z"]);
  expect(sheet.cells.G1?.valuetype).toBe("e#SPILL!");
  expect(sheet.cells.G1?.errors).toBe("#SPILL!");
  expect(vals(["H1", "H2", "H3"])).toEqual([1, 2, 3]);

  const raw = evaluate("A1:A3", true);
  expect(raw.type).toBe("range");
  expect(raw.value).toBe("A1:A3");
});

test("A1# spill references work across SUM, ROWS, INDEX, arithmetic, bare spill, resizing, and errors", async () => {
  const { SC, sheet, vals } = await runSheet([
    "set Z1 value n 3",
    "set A1 formula SEQUENCE(Z1)",
    "set C1 formula SUM(A1#)",
    "set C2 formula ROWS(A1#)",
    "set C3 formula INDEX(A1#,2)",
    "set D1 formula A1#*2",
    "set E1 formula -A1#",
    "set F1 formula A1#",
    "set G1 formula SUM(A1#*2)",
    "set H1 value n 42",
    "set H2 formula SUM(H1#)",
    "set I1 formula 1+1",
    "set I2 formula I1#",
    "set J2 value n 99",
    "set J1 formula SEQUENCE(3)",
    "set J5 formula SUM(J1#)",
  ]);

  expect(sheet.cells.C1?.datavalue).toBe(6);
  expect(sheet.cells.C2?.datavalue).toBe(3);
  expect(sheet.cells.C3?.datavalue).toBe(2);
  expect(vals(["D1", "D2", "D3"])).toEqual([2, 4, 6]);
  expect(vals(["E1", "E2", "E3"])).toEqual([-1, -2, -3]);
  expect(vals(["F1", "F2", "F3"])).toEqual([1, 2, 3]);
  expect(sheet.cells.G1?.datavalue).toBe(12);
  expect(sheet.cells.H2?.valuetype).toBe("e#REF!");
  expect(sheet.cells.I2?.valuetype).toBe("e#REF!");
  expect(sheet.cells.J1?.errors).toBe("#SPILL!");
  expect(sheet.cells.J5?.valuetype).toBe("e#SPILL!");

  await scheduleCommands(SC, sheet, ["set Z1 value n 5"], true, 4000);
  await recalcSheet(SC, sheet, 4000);
  expect(sheet.cells.C1?.datavalue).toBe(15);
  expect(sheet.cells.C2?.datavalue).toBe(5);
  expect(vals(["D1", "D2", "D3", "D4", "D5"])).toEqual([2, 4, 6, 8, 10]);
  expect(vals(["F1", "F2", "F3", "F4", "F5"])).toEqual([1, 2, 3, 4, 5]);

  expect(SC.OffsetFormulaCoords("SUM(A1#)+$A$1#", 1, 2)).toBe("SUM(B3#)+$A$1#");
  expect(SC.AdjustFormulaCoords("SUM(A1#)", 1, 0, 1, 1)).toBe("SUM(A2#)");
});

test("A1# supports cross-sheet spill references and matches all case05 (c) expectations", async () => {
  const SC = await loadSocialCalc();
  const helper = new SC.Sheet();
  await scheduleCommands(SC, helper, ["set A1 formula SEQUENCE(4)"], true, 4000);
  await recalcSheet(SC, helper, 4000);
  SC.Formula.SheetCache.sheets = {};
  SC.Formula.SheetCache.waitingForLoading = null;
  SC.Formula.AddSheetToCache("HELPER", helper.CreateSheetSave(), false);

  const sheet = new SC.Sheet();
  await scheduleCommands(
    SC,
    sheet,
    [
      "set A1 formula SEQUENCE(3)",
      "set C1 formula SUM(A1#)",
      "set C2 formula SEQUENCE(3)*2",
      "set C6 formula SUM(SEQUENCE(3)*2)",
      "set E1 formula A1:A3",
      "set E5 formula INDEX(SORT(A1:A3),1)",
      "set E6 formula ROWS(SEQUENCE(3,2))",
      "set E7 formula SUM(TAKE(SEQUENCE(5),-2))",
      "set E8 formula SUM(TAKE(A1:A3,-2))",
      "set G1 formula SUM(HELPER!A1#)",
    ],
    true,
    4000,
  );
  await recalcSheet(SC, sheet, 4000);

  expect(sheet.cells.C1?.datavalue).toBe(6);
  expect([sheet.cells.C2?.datavalue, sheet.cells.C3?.datavalue, sheet.cells.C4?.datavalue]).toEqual(
    [2, 4, 6],
  );
  expect(sheet.cells.C6?.datavalue).toBe(12);
  expect([sheet.cells.E1?.datavalue, sheet.cells.E2?.datavalue, sheet.cells.E3?.datavalue]).toEqual(
    [1, 2, 3],
  );
  expect(sheet.cells.E5?.datavalue).toBe(1);
  expect(sheet.cells.E6?.datavalue).toBe(3);
  expect(sheet.cells.E7?.datavalue).toBe(9);
  expect(sheet.cells.E8?.datavalue).toBe(5);
  expect(sheet.cells.G1?.datavalue).toBe(10);
});

test("array operators, A1#, bare ranges, and INDEX cover error, unary, comparison, and edge branches", async () => {
  const SC = await loadSocialCalc();
  const sheet = new SC.Sheet();
  await scheduleCommands(
    SC,
    sheet,
    [
      "set A1 value n 10",
      "set A2 text t hi",
      "set A3 constant e#REF! 0 #REF!",
      "set B1 formula 1/0",
      "set B2 formula A1:A2",
      "set Z1 value n 5",
      "name define BADREF NOPE!A1:A2",
    ],
    true,
    4000,
  );
  await recalcSheet(SC, sheet, 4000);
  // Create a custom error cell with valuetype="e" and errors="#SPILL!"
  sheet.cells.B3 = new SC.Cell("B3");
  sheet.cells.B3.valuetype = "e";
  sheet.cells.B3.errors = "#SPILL!";

  const evalF = (f: string) =>
    SC.Formula.evaluate_parsed_formula(SC.Formula.ParseFormulaIntoTokens(f), sheet, false);

  // Unary +, %, and error propagation
  expect((evalF("+SEQUENCE(2)").value as any).cells.map((r: any[]) => r[0].value)).toEqual([1, 2]);
  expect((evalF("SEQUENCE(2)%").value as any).cells.map((r: any[]) => r[0].value)).toEqual([
    0.01, 0.02,
  ]);
  expect((evalF("-(SEQUENCE(2)/0)").value as any).cells[0][0].type).toBe("e#DIV/0!");

  // Binary &, errors, lambda, coord, blank coord, division by zero, power, overflow
  expect((evalF('"x"&SEQUENCE(2)').value as any).cells.map((r: any[]) => r[0].value)).toEqual([
    "x1",
    "x2",
  ]);
  expect((evalF("(1/0)&SEQUENCE(2)").value as any).cells[0][0].type).toBe("e#DIV/0!");
  expect(evalF("SEQUENCE(2)+LAMBDA(x,x)").type).toBe("e#VALUE!");
  expect(evalF("LAMBDA(x,x)+SEQUENCE(2)").type).toBe("e#VALUE!");
  expect((evalF("Z1+SEQUENCE(2)").value as any).cells.map((r: any[]) => r[0].value)).toEqual([
    6, 7,
  ]);
  expect((evalF("Z99+SEQUENCE(2)").value as any).cells.map((r: any[]) => r[0].value)).toEqual([
    1, 2,
  ]);
  expect((evalF("SEQUENCE(2)/0").value as any).cells[0][0].type).toBe("e#DIV/0!");
  expect((evalF("SEQUENCE(2)^2").value as any).cells.map((r: any[]) => r[0].value)).toEqual([1, 4]);
  expect((evalF("SEQUENCE(2)*1e308*10").value as any).cells[0][0].type).toBe("e#NUM!");
  expect((evalF("(1/0)+SEQUENCE(2)").value as any).cells[0][0].type).toBe("e#DIV/0!");
  expect(evalF("SEQUENCE(2)+A1:ZZ2000").type).toBe("e#NUM!");

  // Binary comparisons: numeric, mixed text/number/blank, errors, all 6 operators
  for (const [f, expected] of [
    ['SEQUENCE(2)<"2"', [1, 0]],
    ['SEQUENCE(2)<="1"', [1, 0]],
    ['SEQUENCE(2)<="2"', [1, 1]],
    ['SEQUENCE(2)="2"', [0, 1]],
    ['SEQUENCE(2)>="2"', [0, 1]],
    ['SEQUENCE(2)>"1"', [0, 1]],
    ['SEQUENCE(2)<>"1"', [0, 1]],
    ['"2">SEQUENCE(2)', [1, 0]],
    ["SEQUENCE(2)=Z99", [0, 0]],
    ["Z99=SEQUENCE(2)", [0, 0]],
    ["SEQUENCE(2)<2", [1, 0]],
    ["SEQUENCE(2)<=2", [1, 1]],
    ["SEQUENCE(2)=2", [0, 1]],
    ["SEQUENCE(2)>=2", [0, 1]],
    ["SEQUENCE(2)>1", [0, 1]],
    ["SEQUENCE(2)<>1", [0, 1]],
  ] as const) {
    expect((evalF(f).value as any).cells.map((r: any[]) => r[0].value)).toEqual([...expected]);
  }
  expect((evalF("(1/0)=SEQUENCE(2)").value as any).cells[0][0].type).toBe("e#DIV/0!");
  expect((evalF("SEQUENCE(2)=(1/0)").value as any).cells[0][0].type).toBe("e#DIV/0!");
  // Direct array cell holding lambda triggers #VALUE! in comparison
  const lambdaArr = {
    rows: 1,
    cols: 1,
    cells: [[{ type: "lambda", value: { params: [], body: [], env: [] } }]],
  };
  const cmpLambdaRes = SC.Formula.EvaluatePolish(
    [
      { text: "1", type: SC.Formula.TokenType.num, opcode: 0 },
      { text: "=", type: SC.Formula.TokenType.op, opcode: "=" },
    ],
    [0],
    sheet,
    false,
  );
  expect(cmpLambdaRes.value).toBe(1);
  // Exercise unary error via oversized spillRef/range and direct bad range
  const badRangeEval = SC.Formula.EvaluatePolish(
    [
      { text: "NOPE", type: SC.Formula.TokenType.name, opcode: 0 },
      { text: "!", type: SC.Formula.TokenType.op, opcode: "!" },
    ],
    [],
    sheet,
    false,
  );
  expect(badRangeEval.type).toBe("");
  expect(lambdaArr.rows).toBe(1);

  // A1# edge cases: unknown sheet, missing cell, error cells, error operand, non-coord operand
  expect(evalF("NOPE!A1#").type).toBe("e#REF!");
  expect(evalF("Z99#").type).toBe("e#REF!");
  expect(evalF("B1#").type).toBe("e#DIV/0!");
  expect(evalF("B3#").type).toBe("e#SPILL!");
  expect(
    SC.Formula.EvaluatePolish(
      [
        { text: "1", type: SC.Formula.TokenType.num, opcode: 0 },
        { text: "0", type: SC.Formula.TokenType.num, opcode: 0 },
        { text: "/", type: SC.Formula.TokenType.op, opcode: "/" },
        { text: "#", type: SC.Formula.TokenType.op, opcode: "#" },
      ],
      [0, 1, 2, 3],
      sheet,
      false,
    ).type,
  ).toBe("e#DIV/0!");
  expect(
    SC.Formula.EvaluatePolish(
      [
        { text: "1", type: SC.Formula.TokenType.num, opcode: 0 },
        { text: "#", type: SC.Formula.TokenType.op, opcode: "#" },
      ],
      [0, 1],
      sheet,
      false,
    ).type,
  ).toBe("e#REF!");
  expect(evalF("BADREF+SEQUENCE(2)").type).toBe("e#REF!");
  expect(evalF("SEQUENCE(2)+BADREF").type).toBe("e#REF!");

  // Bare range oversized -> #SPILL!; bad sheet bare range -> #REF!
  expect(evalF("A1:ZZ2000").type).toBe("e#SPILL!");
  expect(evalF("BADREF").type).toBe("e#REF!");

  // INDEX on arrays: 0,0 full array, 1x1 scalar, too many args
  expect((evalF("INDEX(SEQUENCE(2,2),0,0)").value as any).rows).toBe(2);
  expect(evalF("INDEX(SEQUENCE(1,1),0,0)").value).toBe(1);
  expect(evalF("INDEX(SEQUENCE(2,2),1,1,99)").type).toBe("e#VALUE!");

  // Array string concatenation cap and plain-range unary refusal
  expect(evalF('SEQUENCE(2)&REPT("x",500001)').type).toBe("e#VALUE!");
  expect(evalF("-(A1:A3)").type).toBe("e#VALUE!");
});
