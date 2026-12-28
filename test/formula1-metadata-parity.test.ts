// Pins SocialCalc.Formula's top-level tables, scalar constants, initial state,
// and FunctionList metadata entries (all 247 functions) so mutations to static
// module-init literals fail immediately instead of surviving across the suite.
//
// Follows test/socialcalcconstants-oracle-parity.test.ts:
// - The 140 legacy FunctionList entries and legacy top-level tables are
//   compared byte-for-byte against the independent, immutable, checked-in
//   socialcalc@3.0.8 oracle bundle loaded in its own vm context
//   (test/helpers/oracle.ts).
// - Post-3.0.8 additions (107 FunctionList entries, TokenType.special,
//   SpecialConstants #SPILL!/#CALC!, ArgList.SEARCH, SubtotalFunctionCodes,
//   and spill/lambda/weekend constants) are carved out as closed, named sets
//   and pinned directly to independently listed literal values.
// - Never reads expected values from SC.Formula itself.
//
// Initial-state checks and FunctionList metadata parity run BEFORE any
// behavioral call in this file, because FillFunctionInfo lazily populates
// FunctionList[fname][3] / FunctionClasses / FunctionArgDefs and recalc mutates
// SheetCache / FreshnessInfo.
import { expect, test } from "vite-plus/test";

import { loadOracleSocialCalc } from "./helpers/oracle";
import { loadSocialCalc, recalcSheet, scheduleCommands } from "./helpers/socialcalc";

const POST_ORACLE_FUNCTION_METADATA: Record<string, readonly unknown[]> = {
  ADDRESS: [-2, "address", "", "lookup"],
  AVERAGEIF: [-2, "range, criteria, [average_range]", "", "stat"],
  AVERAGEIFS: [
    -3,
    "average_range, criteria_range1, criteria1, [criteria_range2, criteria2, ... criteria_range_n, criteria_n]",
    "",
    "stat",
  ],
  BYCOL: [2, "bycol", null, "lookup"],
  BYROW: [2, "byrow", null, "lookup"],
  CHOOSECOLS: [-2, "choosecols", null, "lookup"],
  CHOOSEROWS: [-2, "chooserows", null, "lookup"],
  COLUMN: [100, "refopt", "", "lookup"],
  CORREL: [2, "pairedrange", "", "stat"],
  COUNTIFS: [
    -2,
    "criteria_range1, criteria1, [criteria_range2, criteria2, ... criteria_range_n, criteria_n]",
    "",
    "stat",
  ],
  "COVARIANCE.P": [2, "pairedrange", "", "stat"],
  "COVARIANCE.S": [2, "pairedrange", "", "stat"],
  DATEDIF: [3, "datedif", "", "datetime"],
  DROP: [-2, "drop", null, "lookup"],
  EDATE: [2, "edate", "", "datetime"],
  EOMONTH: [2, "edate", "", "datetime"],
  "ERROR.TYPE": [1, "v", "", "test"],
  EXPAND: [-2, "expand", null, "lookup"],
  FILTER: [-2, "filter", null, "lookup"],
  FORECAST: [3, "forecast", "", "stat"],
  "FORECAST.LINEAR": [3, "forecast", "", "stat"],
  GCD: [-1, "vn", "", "math"],
  GROWTH: [-1, "trendgrowth", "", "stat"],
  HSTACK: [-1, "hstack", null, "lookup"],
  HYPERLINK: [-1, "hyperlink", "", "lookup"],
  IFERROR: [2, "iferror", "", "test"],
  IFNA: [2, "ifna", "", "test"],
  IFS: [-2, "ifs", "", "test"],
  IMAGE: [-1, "image", "", "lookup"],
  INDIRECT: [-1, "indirect", "", "lookup"],
  INTERCEPT: [2, "pairedrange", "", "stat"],
  IPMT: [-4, "ppmt", "", "financial"],
  ISFORMULA: [1, "v", "", "test"],
  ISOWEEKNUM: [1, "v", "", "datetime"],
  ISREF: [1, "v", "", "test"],
  JOIN: [-2, "join", "", "text"],
  LCM: [-1, "vn", "", "math"],
  MAKEARRAY: [3, "makearray", null, "lookup"],
  MAP: [-2, "map", null, "lookup"],
  MAXIFS: [
    -3,
    "max_range, criteria_range1, criteria1, [criteria_range2, criteria2, ... criteria_range_n, criteria_n]",
    "",
    "stat",
  ],
  MEDIAN: [-1, "vn", null, "stat"],
  MINIFS: [
    -3,
    "min_range, criteria_range1, criteria1, [criteria_range2, criteria2, ... criteria_range_n, criteria_n]",
    "",
    "stat",
  ],
  MIRR: [3, "mirr", "", "financial"],
  MROUND: [2, "", "", "math"],
  NETWORKDAYS: [-2, "workday", "", "datetime"],
  "NETWORKDAYS.INTL": [-2, "workdayintl", "", "datetime"],
  OFFSET: [-3, "offset", "", "lookup"],
  PERCENTILE: [2, "percentile", "", "stat"],
  "PERCENTILE.EXC": [2, "percentile", "", "stat"],
  "PERCENTILE.INC": [2, "percentile", "", "stat"],
  PERCENTRANK: [-2, "percentrank", "", "stat"],
  "PERCENTRANK.EXC": [-2, "percentrank", "", "stat"],
  "PERCENTRANK.INC": [-2, "percentrank", "", "stat"],
  PPMT: [-4, "ppmt", "", "financial"],
  QUARTILE: [2, "quartile", "", "stat"],
  "QUARTILE.EXC": [2, "quartile", "", "stat"],
  "QUARTILE.INC": [2, "quartile", "", "stat"],
  QUOTIENT: [2, "", "", "math"],
  RANK: [-2, "rank", "", "stat"],
  "RANK.AVG": [-2, "rank", "", "stat"],
  "RANK.EQ": [-2, "rank", "", "stat"],
  REDUCE: [3, "reduce", null, "lookup"],
  REGEXEXTRACT: [2, "regexextract", "", "text"],
  REGEXMATCH: [2, "regexmatch", "", "text"],
  REGEXREPLACE: [3, "regexreplace", "", "text"],
  ROUNDDOWN: [-1, "vp", "", "math"],
  ROUNDUP: [-1, "vp", "", "math"],
  ROW: [100, "refopt", "", "lookup"],
  RSQ: [2, "pairedrange", "", "stat"],
  SCAN: [3, "scan", null, "lookup"],
  SEARCH: [-2, "find", "", "text"],
  SEQUENCE: [-1, "sequence", null, "math"],
  SIGN: [1, "v", "", "math"],
  SLOPE: [2, "pairedrange", "", "stat"],
  SORT: [-1, "sort", null, "lookup"],
  SORTBY: [-2, "sortby", null, "lookup"],
  SPLIT: [-2, "split", "", "text"],
  "STDEV.P": [-1, "vn", null, "stat"],
  "STDEV.S": [-1, "vn", null, "stat"],
  SUBTOTAL: [-2, "function_code, ref1, [ref2, ...]", "", "math"],
  SUMSQ: [-1, "vn", null, "stat"],
  SWITCH: [-3, "switch", "", "test"],
  TAKE: [-2, "take", null, "lookup"],
  TEXT: [2, "text", "", "text"],
  TEXTAFTER: [-2, "textbeforeafter", "", "text"],
  TEXTBEFORE: [-2, "textbeforeafter", "", "text"],
  TEXTJOIN: [-3, "textjoin", "", "text"],
  TEXTSPLIT: [-2, "textsplit", "", "text"],
  TOCOL: [-1, "tocol", null, "lookup"],
  TOROW: [-1, "torow", null, "lookup"],
  TRANSPOSE: [1, "range", null, "lookup"],
  TREND: [-1, "trendgrowth", "", "stat"],
  TYPE: [1, "v", "", "test"],
  UNIQUE: [-1, "unique", null, "lookup"],
  "VAR.P": [-1, "vn", null, "stat"],
  "VAR.S": [-1, "vn", null, "stat"],
  VSTACK: [-1, "vstack", null, "lookup"],
  WEEKNUM: [-1, "weeknum", "", "datetime"],
  WORKDAY: [-2, "workday", "", "datetime"],
  "WORKDAY.INTL": [-2, "workdayintl", "", "datetime"],
  WRAPCOLS: [-2, "wrapcols", null, "lookup"],
  WRAPROWS: [-2, "wraprows", null, "lookup"],
  XIRR: [-2, "xirr", "", "financial"],
  XLOOKUP: [-3, "xlookup", "", "lookup"],
  XMATCH: [-2, "xmatch", "", "lookup"],
  XNPV: [3, "xnpv", "", "financial"],
  YEARFRAC: [-2, "yearfrac", "", "datetime"],
};

const EXPECTED_SUBTOTAL_FUNCTION_CODES: Record<number, readonly [string, boolean]> = {
  1: ["AVERAGE", false],
  2: ["COUNT", false],
  3: ["COUNTA", false],
  4: ["MAX", false],
  5: ["MIN", false],
  6: ["PRODUCT", false],
  7: ["STDEV", false],
  8: ["STDEVP", false],
  9: ["SUM", false],
  10: ["VAR", false],
  11: ["VARP", false],
  101: ["AVERAGE", true],
  102: ["COUNT", true],
  103: ["COUNTA", true],
  104: ["MAX", true],
  105: ["MIN", true],
  106: ["PRODUCT", true],
  107: ["STDEV", true],
  108: ["STDEVP", true],
  109: ["SUM", true],
  110: ["VAR", true],
  111: ["VARP", true],
};

function metadataByFunction(
  functionList: Record<string, unknown[]>,
  names: string[],
): Record<string, unknown[]> {
  const result: Record<string, unknown[]> = {};
  for (const name of names) {
    result[name] = functionList[name].slice(1);
  }
  return result;
}

test("Formula top-level tables, initializers, constants, and all 247 FunctionList entries match baseline", async () => {
  const SC = await loadSocialCalc();
  const Oracle = loadOracleSocialCalc();

  // Check initializers and FunctionList metadata BEFORE any formula eval in
  // this test, because FillFunctionInfo lazily fills FunctionList[fname][3] /
  // FunctionClasses / FunctionArgDefs and recalc mutates SheetCache /
  // FreshnessInfo. Keeping all module-init assertions in test #1 ensures
  // Stryker's perTest coverage attributes top-level init lines directly to
  // the test that asserts them (loadSocialCalc() caches SC across later tests).
  const exactTables = [
    "ParseState",
    "CharClass",
    "CharClassTable",
    "UpperCaseTable",
    "TokenOpExpansion",
    "TypeLookupTable",
    "FunctionClasses",
    "FunctionArgDefs",
    "SheetCache",
    "RemoteFunctionInfo",
    "FreshnessInfo",
  ] as const;

  for (const name of exactTables) {
    expect(SC.Formula[name], `Formula.${name}`).toEqual(Oracle.Formula[name]);
  }
  expect(SC.debug_log).toEqual([]);

  const tokenPrecedence = { ...(SC.Formula.TokenPrecedence as Record<string, unknown>) };
  expect(tokenPrecedence["#"]).toBe(1);
  delete tokenPrecedence["#"];
  expect(tokenPrecedence).toEqual(Oracle.Formula.TokenPrecedence);

  const tokenType = { ...(SC.Formula.TokenType as Record<string, unknown>) };
  expect(tokenType.special).toBe(8);
  delete tokenType.special;
  expect(tokenType).toEqual(Oracle.Formula.TokenType);

  const specialConstants = { ...(SC.Formula.SpecialConstants as Record<string, unknown>) };
  expect(specialConstants["#SPILL!"]).toBe("0,e#SPILL!");
  expect(specialConstants["#CALC!"]).toBe("0,e#CALC!");
  delete specialConstants["#SPILL!"];
  delete specialConstants["#CALC!"];
  expect(specialConstants).toEqual(Oracle.Formula.SpecialConstants);

  const argList = { ...(SC.Formula.ArgList as Record<string, unknown>) };
  expect(argList.SEARCH).toEqual([1, 1, 0]);
  delete argList.SEARCH;
  expect(argList).toEqual(Oracle.Formula.ArgList);

  expect(SC.Formula.SPILL_MAX_COL).toBe(702);
  expect(SC.Formula.SPILL_MAX_ROW).toBe(65536);
  expect(SC.Formula.SPILL_MAX_CELLS).toBe(100000);
  expect(SC.Formula.LAMBDA_MAX_DEPTH).toBe(200);
  expect(SC.Formula.DEFAULT_WEEKEND_MASK).toBe(96);
  expect(SC.Formula.SubtotalFunctionCodes).toEqual(EXPECTED_SUBTOTAL_FUNCTION_CODES);

  const candidate = SC.Formula.FunctionList as Record<string, unknown[]>;
  const oracle = Oracle.Formula.FunctionList as Record<string, unknown[]>;
  const oracleNames = Object.keys(oracle).sort();

  expect(oracleNames.length).toBe(140);
  expect(Object.keys(candidate).length).toBe(247);

  for (const name of oracleNames) {
    expect(candidate[name], `FunctionList[${name}] missing`).toBeDefined();
    expect(typeof candidate[name][0], `FunctionList[${name}][0] handler`).toBe("function");
  }
  expect(metadataByFunction(candidate, oracleNames)).toEqual(
    metadataByFunction(oracle, oracleNames),
  );

  const candOnlyNames = Object.keys(candidate)
    .filter((name) => !(name in oracle))
    .sort();
  const expectedNames = Object.keys(POST_ORACLE_FUNCTION_METADATA).sort();

  expect(expectedNames.length).toBe(107);
  expect(candOnlyNames).toEqual(expectedNames);

  for (const name of candOnlyNames) {
    expect(typeof candidate[name][0], `FunctionList[${name}][0] handler`).toBe("function");
  }
  expect(metadataByFunction(candidate, candOnlyNames)).toEqual(POST_ORACLE_FUNCTION_METADATA);

  // Exercise module-private DEFAULT_PAD_CELL and post-3.0.8 error constants
  // after all pristine-state checks above have passed.
  const sheet = new SC.Sheet();
  await scheduleCommands(SC, sheet, ["set A1 value n 1"], true, 4000);
  await recalcSheet(SC, sheet);
  const evalFormula = (formula: string) =>
    SC.Formula.evaluate_parsed_formula(SC.Formula.ParseFormulaIntoTokens(formula), sheet, true);

  expect(evalFormula("#SPILL!").type).toBe("e#SPILL!");
  expect(evalFormula("#CALC!").type).toBe("e#CALC!");

  const expanded: any = evalFormula("EXPAND(A1,1,2)");
  expect(expanded.type).toBe("array");
  expect(expanded.value.cells).toEqual([
    [
      { type: "n", value: 1 },
      { type: "e#N/A", value: 0 },
    ],
  ]);
});

test("LookupResultType resolves TypeLookupTable entries for unary, binary, and error propagation rules", async () => {
  const SC = await loadSocialCalc();
  const lookup = SC.Formula.LookupResultType;
  const tables = SC.Formula.TypeLookupTable;

  expect(lookup("n", "n", tables.unaryminus)).toBe("n");
  expect(lookup("e#DIV/0!", "e#DIV/0!", tables.unaryminus)).toBe("e#DIV/0!");
  expect(lookup("t", "t", tables.unaryminus)).toBe("e#VALUE!");
  expect(lookup("b", "b", tables.unaryminus)).toBe("n");

  expect(lookup("n$", "n$", tables.unaryplus)).toBe("n$");
  expect(lookup("e#REF!", "e#REF!", tables.unaryplus)).toBe("e#REF!");
  expect(lookup("tw", "tw", tables.unaryplus)).toBe("e#VALUE!");
  expect(lookup("b", "b", tables.unaryplus)).toBe("n");

  expect(lookup("n", "n", tables.unarypercent)).toBe("n%");
  expect(lookup("n$", "n$", tables.unarypercent)).toBe("n");
  expect(lookup("e#N/A", "e#N/A", tables.unarypercent)).toBe("e#N/A");
  expect(lookup("t", "t", tables.unarypercent)).toBe("e#VALUE!");
  expect(lookup("b", "b", tables.unarypercent)).toBe("n");

  expect(lookup("n%", "n%", tables.plus)).toBe("n%");
  expect(lookup("nd", "nt", tables.plus)).toBe("ndt");
  expect(lookup("nt", "n", tables.plus)).toBe("nt");
  expect(lookup("ndt", "n%", tables.plus)).toBe("n");
  expect(lookup("n$", "n", tables.plus)).toBe("n$");
  expect(lookup("nl", "nl", tables.plus)).toBe("n");
  expect(lookup("b", "n$", tables.plus)).toBe("n$");
  expect(lookup("t", "ni", tables.plus)).toBe("t");
  expect(lookup("t", "n", tables.plus)).toBe("e#VALUE!");
  expect(lookup("e#NAME?", "n", tables.plus)).toBe("e#NAME?");

  expect(lookup("t", "th", tables.concat)).toBe("th");
  expect(lookup("th", "tw", tables.concat)).toBe("t");
  expect(lookup("tw", "tl", tables.concat)).toBe("tw");
  expect(lookup("tl", "tr", tables.concat)).toBe("tr");
  expect(lookup("t", "e#N/A", tables.concat)).toBe("e#N/A");

  expect(lookup("nd", "nd", tables.oneargnumeric)).toBe("n");
  expect(lookup("t", "t", tables.oneargnumeric)).toBe("e#VALUE!");
  expect(lookup("b", "b", tables.oneargnumeric)).toBe("n");

  expect(lookup("n", "t", tables.twoargnumeric)).toBe("e#VALUE!");
  expect(lookup("e#NUM!", "n", tables.twoargnumeric)).toBe("e#NUM!");
  expect(lookup("t", "n", tables.twoargnumeric)).toBe("e#VALUE!");

  expect(lookup("n", "e#DIV/0!", tables.propagateerror)).toBe("e#DIV/0!");
  expect(lookup("n", "n", tables.propagateerror)).toBe("n");
  expect(lookup("t", "t", tables.propagateerror)).toBe("t");
  expect(lookup("t", "b", tables.propagateerror)).toBe("e#VALUE!");
  expect(lookup("b", "e#REF!", tables.propagateerror)).toBe("e#REF!");
});
