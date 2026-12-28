#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundlePath = `${root}dist/SocialCalc.js`;
const bundleSource = readFileSync(bundlePath, "utf8");

function loadBundle(source) {
  const mod = { exports: {} };
  const timerQueue = [];
  const ctx = vm.createContext({
    module: mod,
    exports: mod.exports,
    console,
    setTimeout(fn) {
      timerQueue.push(fn);
      return timerQueue.length;
    },
    clearTimeout() {},
  });
  vm.runInContext(source, ctx, { filename: "dist/SocialCalc.js" });
  const SC = mod.exports;
  SC.__drainTimers = () => {
    let guard = 0;
    while (timerQueue.length && guard++ < 100_000) {
      timerQueue.shift()();
    }
  };
  return SC;
}

function makeSheet(SC) {
  const sheet = new SC.Sheet();
  const run = (cmds) => {
    const list = Array.isArray(cmds) ? cmds : cmds.split("\n");
    let err = "";
    for (const line of list) {
      if (!line) continue;
      const e = SC.ExecuteSheetCommand(sheet, new SC.Parse(line), true);
      if (e) err += `${e};`;
    }
    sheet.attribs.needsrecalc = "yes";
    SC.RecalcSheet(sheet);
    SC.__drainTimers();
    return err;
  };
  const val = (coord) => {
    const c = sheet.cells[coord];
    if (!c) return null;
    return c.valuetype && c.valuetype.charAt(0) === "e" ? c.valuetype : c.datavalue;
  };
  return { sheet, run, val };
}

function parseCoreLaws(coreName) {
  const src = readFileSync(`${root}core/${coreName}/LAWS.bend`, "utf8");
  const blocks = src.split(/(?=^law )/m).filter((b) => b.startsWith("law "));
  return blocks.map((block) => {
    const name = block.match(/^law\s+(\w+):/)?.[1] ?? "";
    const kfuncs = [...new Set([...block.matchAll(/K\.([a-z_][a-z0-9_]*)/g)].map((m) => m[1]))];
    return { core: coreName, name, kfuncs };
  });
}

const PROBES = {
  spillReclaimBlank(SC) {
    const s = makeSheet(SC);
    s.run(["set A2 bgcolor rgb(255,255,0)", "set A1 formula SEQUENCE(3)"]);
    assert.equal(s.val("A1"), 1);
    assert.equal(s.val("A2"), 2);
    assert.equal(s.val("A3"), 3);
  },
  spillBlocksUserContent(SC) {
    const s = makeSheet(SC);
    s.run(["set A2 value n 99", "set A1 formula SEQUENCE(3)"]);
    assert.equal(s.sheet.cells.A1.datavalue, "#SPILL!");
    assert.equal(s.val("A2"), 99);
  },
  spillBlocksForeignOwner(SC) {
    const s = makeSheet(SC);
    s.run([
      "set E1 value n 1",
      "set E3 value n 3",
      "set B1 formula EXPAND(E1:E3,3,1)",
      "set A2 formula SEQUENCE(1,3)",
    ]);
    assert.equal(s.sheet.cells.B2.valuetype, "b");
    assert.equal(s.sheet.cells.B2.spillowner, "B1");
    assert.equal(s.sheet.cells.A2.datavalue, "#SPILL!");
  },
  spillBlocksMerged(SC) {
    const s = makeSheet(SC);
    s.run(["merge A2:B2", "set A1 formula SEQUENCE(3)"]);
    assert.equal(s.sheet.cells.A1.datavalue, "#SPILL!");
  },
  mutationBlocksSpillChild(SC) {
    const s = makeSheet(SC);
    s.run(["set A1 formula SEQUENCE(3)"]);
    const err = s.run("set A2 value n 5");
    assert.equal(err, `${SC.SpillCommandError};`);
  },
  mutationBlocksPivotChild(SC) {
    const s = makeSheet(SC);
    const def = {
      source: "A1:B3",
      rowFields: ["Cat"],
      colFields: [],
      valueFields: [{ field: "Val", agg: "sum" }],
    };
    s.run([
      "set A1 text t Cat",
      "set B1 text t Val",
      "set A2 text t X",
      "set B2 value n 10",
      "set A3 text t Y",
      "set B3 value n 20",
      `definepivot D1 ${SC.encodeForSave(JSON.stringify(def))}`,
    ]);
    const err = s.run("set D2 value n 5");
    assert.equal(err, `${SC.Pivot.CommandError};`);
  },
  mutationClearsSpillAnchor(SC) {
    const s = makeSheet(SC);
    s.run(["set A1 formula SEQUENCE(3)"]);
    assert.equal(s.sheet.cells.A2?.spillowner, "A1");
    s.run("set A1 value n 7");
    assert.equal(s.sheet.cells.A2, undefined);
  },
  mutationClearsPivotAnchor(SC) {
    const s = makeSheet(SC);
    const def = {
      source: "A1:B3",
      rowFields: ["Cat"],
      colFields: [],
      valueFields: [{ field: "Val", agg: "sum" }],
    };
    s.run([
      "set A1 text t Cat",
      "set B1 text t Val",
      "set A2 text t X",
      "set B2 value n 10",
      "set A3 text t Y",
      "set B3 value n 20",
      `definepivot D1 ${SC.encodeForSave(JSON.stringify(def))}`,
    ]);
    s.run("set D1 value n 1");
    assert.equal(s.sheet.cells.D2, undefined);
  },
  mutationBlocksAnchorOnSort(SC) {
    const s = makeSheet(SC);
    s.run(["set A1 formula SEQUENCE(3)"]);
    const err = s.run("sort A1:A1 A up");
    assert.equal(err, `${SC.SpillCommandError};`);
  },
  spillShrinkReleasesStale(SC) {
    const s = makeSheet(SC);
    s.run(["set B1 value n 3", "set A1 formula SEQUENCE(B1)"]);
    assert.equal(s.val("A3"), 3);
    s.run(["set B1 value n 1"]);
    assert.equal(s.sheet.cells.A2, undefined);
    assert.equal(s.sheet.cells.A3, undefined);
  },
  uniqueExactlyOnce(SC) {
    const s = makeSheet(SC);
    s.run([
      "set A1 value n 1",
      "set A2 value n 2",
      "set A3 value n 1",
      "set C1 formula UNIQUE(A1:A3,FALSE,TRUE)",
    ]);
    assert.equal(s.val("C1"), 2);
    assert.equal(s.sheet.cells.C2, undefined);
  },
  sortStableTie(SC) {
    const s = makeSheet(SC);
    s.run([
      "set A1 text t a",
      "set B1 value n 1",
      "set A2 text t a",
      "set B2 value n 2",
      "set D1 formula SORT(A1:B2,1,1)",
    ]);
    assert.equal(s.val("E1"), 1);
    assert.equal(s.val("E2"), 2);
    assert.equal(SC.Formula.StableTieCompare(0, 1, 0), 1);
    assert.equal(SC.Formula.StableTieCompare(0, 0, 1), -1);
  },
  filterMaskAndEmpty(SC) {
    const s = makeSheet(SC);
    s.run([
      "set A1 value n 10",
      "set A2 value n 20",
      "set B1 value n 1",
      "set B2 value n 0",
      "set C1 formula FILTER(A1:A2,B1:B2)",
      "set B3 value n 0",
      "set B4 value n 0",
      'set D1 formula FILTER(A1:A2,B3:B4,"none")',
      "set E1 formula 1/0",
      "set F1 formula FILTER(A1:A1,E1:E1)",
    ]);
    assert.equal(s.val("C1"), 10);
    assert.equal(s.sheet.cells.C2, undefined);
    assert.equal(s.val("D1"), "none");
    assert.equal(s.sheet.cells.F1.valuetype, "e#DIV/0!");
  },
  pivotTypesAggsAndStatus(SC) {
    const s = makeSheet(SC);
    const def = {
      source: "A1:B4",
      rowFields: ["Cat"],
      colFields: [],
      valueFields: [{ field: "Val", agg: "average" }],
    };
    s.run([
      "set A1 text t Cat",
      "set B1 text t Val",
      "set A2 text t TextOnly",
      "set B2 text t hello",
      "set A3 value n 10",
      "set B3 value n 4",
      "set A4 value n 10",
      "set B4 value n 8",
      `definepivot D1 ${SC.encodeForSave(JSON.stringify(def))}`,
    ]);
    assert.equal(s.val("D2"), 10);
    assert.equal(s.val("E2"), 6);
    assert.equal(s.val("D3"), "TextOnly");
    assert.equal(s.sheet.cells.E3.datavalue, "#DIV/0!");
    assert.equal(SC.Pivot.AggregateContributes(SC.Pivot.AGG_COUNTA, "t"), true);
    assert.equal(SC.Pivot.AggregateContributes(SC.Pivot.AGG_SUM, "t"), false);
  },
  planRectOverflow(SC) {
    const s = makeSheet(SC);
    s.run(["set ZZ1 formula SEQUENCE(1,5)"]);
    assert.equal(s.sheet.cells.ZZ1.datavalue, "#SPILL!");
  },
  scalarCoerceAndVariadic(SC) {
    const s = makeSheet(SC);
    s.run([
      "set A1 value n 10",
      "set A2 value n 20",
      "set A3 value n 30",
      "set C1 text t x",
      "set C2 text t y",
      "set C3 text t z",
      'set E1 formula LEN(C1:C3&"ab")',
      'set E2 formula TEXT(A1:A3*1,"0")',
      "set E3 formula CONCAT(A1:A3*1)",
      'set E4 formula TEXTJOIN(",",TRUE,C1:C3&"a")',
      "set E5 formula CONCAT(LAMBDA(x,x))",
      "set E6 formula ABS(A1:A3*1)",
    ]);
    assert.equal(s.val("E1"), "e#VALUE!");
    assert.equal(s.val("E2"), "e#VALUE!");
    assert.equal(s.val("E3"), "102030");
    assert.equal(s.val("E4"), "xa,ya,za");
    assert.equal(s.val("E5"), "e#VALUE!");
    assert.equal(s.val("E6"), "e#VALUE!");
  },
  protectedCellEditRefusal(SC) {
    const s = makeSheet(SC);
    s.run(["set A1 value n 1", "set B1 unlocked y", "protectsheet"]);
    assert.equal(SC.IsCellEditable(s.sheet, "A1"), false);
    assert.equal(SC.IsCellEditable(s.sheet, "B1"), true);
    const e1 = s.run("set A1 value n 99");
    assert.match(e1, /locked/);
    assert.equal(s.val("A1"), 1);
    const e2 = s.run("erase A1 all");
    assert.match(e2, /locked/);
    assert.equal(s.val("A1"), 1);
    const e3 = s.run("set B1 value n 5");
    assert.equal(e3, "");
    assert.equal(s.val("B1"), 5);
  },
  formulaRefAll(SC) {
    assert.equal(SC.OffsetFormulaCoords("$A1+A$1", 2, 3), "$A4+C$1");
    assert.equal(SC.AdjustFormulaCoords("Sheet2!A1:B2+A1", 1, 1, 0, 0), "SHEET2!A1:B2+B1");
    assert.equal(SC.OffsetFormulaCoords("A1", -1, 0), "#REF!");
    assert.equal(
      SC.OffsetFormulaCoords("A1+D4", 1, 0, { startCol: 1, endCol: 2, startRow: 1, endRow: 2 }),
      "B1+D4",
    );
    assert.equal(SC.AdjustFormulaCoords("A1:C3", 2, -1, 0, 0), "A1:B3");
    assert.equal(SC.AdjustFormulaCoords("B2", 2, -1, 0, 0), "#REF!");
    assert.equal(SC.ReplaceFormulaCoords("A1+B1", { A1: "D4" }), "D4+B1");
  },
  workdayAll(SC) {
    const s = makeSheet(SC);
    s.run([
      "set A1 formula WORKDAY.INTL(DATE(2026,1,2),1,2)",
      'set A2 formula WORKDAY.INTL(DATE(2026,1,2),1,"1111111")',
      "set A3 formula WORKDAY(DATE(2026,1,5),-1)",
      "set H1 formula DATE(2026,1,5)",
      "set A4 formula WORKDAY(DATE(2026,1,2),1,H1)",
      "set A5 formula NETWORKDAYS(DATE(2026,1,2),DATE(2026,1,6),H1)",
      "set A6 formula NETWORKDAYS.INTL(DATE(2026,1,2),DATE(2026,1,5),1)",
    ]);
    assert.equal(s.val("A1"), s.run("set T1 formula DATE(2026,1,3)") === "" && s.val("T1"));
    assert.equal(s.sheet.cells.A2.valuetype, "e#VALUE!");
    assert.equal(s.val("A3"), s.run("set T2 formula DATE(2026,1,2)") === "" && s.val("T2"));
    assert.equal(s.val("A4"), s.run("set T3 formula DATE(2026,1,6)") === "" && s.val("T3"));
    assert.equal(s.val("A5"), 2);
    assert.equal(s.val("A6"), 2);
  },
  arrayShapeAll(SC) {
    const s = makeSheet(SC);
    s.run([
      "set A1 value n 1",
      "set B1 value n 2",
      "set A2 value n 3",
      "set B2 value n 4",
      "set D1 formula SEQUENCE(2,2)",
      "set G1 formula TRANSPOSE(A1:B2)",
      "set J1 formula CHOOSEROWS(A1:B2,-1)",
      "set J4 formula DROP(A1:B2,1)",
      "set M1 value n 10",
      "set M3 value n 30",
      "set N1 formula TOCOL(M1:M3,1)",
      "set P1 formula SEQUENCE(5)",
      "set S1 formula WRAPCOLS(P1:P5,2,99)",
      "set V1 formula EXPAND(A1:B2,3,2,77)",
      "set Y1 formula VSTACK(A1:B1,M1:M1)",
      "set AA1 formula HSTACK(A1:A2,M1:M1)",
    ]);
    assert.equal(s.val("D1"), 1);
    assert.equal(s.val("E2"), 4);
    assert.equal(s.val("G2"), 2);
    assert.equal(s.val("H1"), 3);
    assert.equal(s.val("J1"), 3);
    assert.equal(s.val("J4"), 3);
    assert.equal(s.val("N2"), 30);
    assert.equal(s.val("S1"), 1);
    assert.equal(s.val("S2"), 2);
    assert.equal(s.val("T1"), 3);
    assert.equal(s.val("U1"), 5);
    assert.equal(s.val("U2"), 99);
    assert.equal(s.sheet.cells.S3, undefined);
    assert.equal(s.val("V3"), 77);
    assert.equal(s.sheet.cells.Z2.valuetype, "e#N/A");
    assert.equal(s.sheet.cells.AB2.valuetype, "e#N/A");
  },
};

const MUTANTS = [
  {
    id: "spill-pivot/claim-is-blank-false",
    core: "spill-pivot",
    kfuncs: ["classify_claim", "has_claim_collision"],
    find: "is_blank: isBlank,",
    replace: "is_blank: false,",
    probe: "spillReclaimBlank",
  },
  {
    id: "spill-pivot/claim-user-content-as-blank",
    core: "spill-pivot",
    kfuncs: ["classify_claim", "has_claim_collision"],
    find: "var isBlank = !isForeign && pivotIsBlankCell(cell);",
    replace: "var isBlank = !isForeign;",
    probe: "spillBlocksUserContent",
  },
  {
    id: "spill-pivot/claim-foreign-flag-false",
    core: "spill-pivot",
    kfuncs: ["classify_claim", "has_claim_collision"],
    find: "var isForeign = Boolean(cell.spillowner || cell.pivotowner || cell.pivotrows);",
    replace: "var isForeign = false;",
    probe: "spillBlocksForeignOwner",
  },
  {
    id: "spill-pivot/claim-merged-false",
    core: "spill-pivot",
    kfuncs: ["classify_claim", "has_claim_collision"],
    find: "is_merged: intersects,",
    replace: "is_merged: false,",
    probe: "spillBlocksMerged",
  },
  {
    id: "spill-pivot/mutation-spill-owner-false",
    core: "spill-pivot",
    kfuncs: ["scan_mutation_decision"],
    find: "has_spill_owner: Boolean(fc.spillowner),",
    replace: "has_spill_owner: false,",
    probe: "mutationBlocksSpillChild",
  },
  {
    id: "spill-pivot/mutation-pivot-owner-false",
    core: "spill-pivot",
    kfuncs: ["scan_mutation_decision"],
    find: "has_pivot_owner: Boolean(fc.pivotowner),",
    replace: "has_pivot_owner: false,",
    probe: "mutationBlocksPivotChild",
  },
  {
    id: "spill-pivot/mutation-spill-anchor-false",
    core: "spill-pivot",
    kfuncs: ["scan_mutation_decision"],
    find: "has_spill_anchor: Boolean(fc.spillrows || fc.spillcols),",
    replace: "has_spill_anchor: false,",
    probe: "mutationBlocksAnchorOnSort",
  },
  {
    id: "spill-pivot/mutation-block-anchors-false",
    core: "spill-pivot",
    kfuncs: ["scan_mutation_decision"],
    find: "SpillPivotKernel.scan_mutation_decision(flags, Boolean(blockAnchors))",
    replace: "SpillPivotKernel.scan_mutation_decision(flags, false)",
    probe: "mutationBlocksAnchorOnSort",
  },
  {
    id: "spill-pivot/resize-old-false",
    core: "spill-pivot",
    kfuncs: ["classify_resize"],
    find: "r < oldrows && c < oldcols,",
    replace: "false,",
    probe: "spillShrinkReleasesStale",
  },
  {
    id: "spill-pivot/keep-unique-exactly-once-false",
    core: "spill-pivot",
    kfuncs: ["keep_unique"],
    find: "Boolean(exactlyOnce),",
    replace: "false,",
    probe: "uniqueExactlyOnce",
  },
  {
    id: "spill-pivot/stable-tie-nonzero-true",
    core: "spill-pivot",
    kfuncs: ["stable_tie"],
    find: "SpillPivotKernel.stable_tie(result !== 0, idx[0], idx[1])",
    replace: "SpillPivotKernel.stable_tie(true, idx[0], idx[1])",
    probe: "sortStableTie",
  },
  {
    id: "spill-pivot/filter-mask-err-false",
    core: "spill-pivot",
    kfuncs: ["classify_filter_mask"],
    find: "SpillPivotKernel.classify_filter_mask(Boolean(isError), Boolean(isTruthy))",
    replace: "SpillPivotKernel.classify_filter_mask(false, Boolean(isTruthy))",
    probe: "filterMaskAndEmpty",
  },
  {
    id: "spill-pivot/filter-mask-truthy-true",
    core: "spill-pivot",
    kfuncs: ["classify_filter_mask"],
    find: "SpillPivotKernel.classify_filter_mask(Boolean(isError), Boolean(isTruthy))",
    replace: "SpillPivotKernel.classify_filter_mask(Boolean(isError), true)",
    probe: "filterMaskAndEmpty",
  },
  {
    id: "spill-pivot/filter-result-if-empty-false",
    core: "spill-pivot",
    kfuncs: ["classify_filter_result"],
    find: "SpillPivotKernel.classify_filter_result(pivotCountNat(keptCount), Boolean(hasIfEmpty))",
    replace: "SpillPivotKernel.classify_filter_result(pivotCountNat(keptCount), false)",
    probe: "filterMaskAndEmpty",
  },
  {
    id: "spill-pivot/type-rank-num-as-txt",
    core: "spill-pivot",
    kfuncs: ["type_rank", "compare_group_key"],
    find: "if (typeChar === 'n') return { $: 'ValNum' };",
    replace: "if (typeChar === 'n') return { $: 'ValTxt' };",
    probe: "pivotTypesAggsAndStatus",
  },
  {
    id: "spill-pivot/agg-fn-constant-sum",
    core: "spill-pivot",
    kfuncs: ["agg_contributes"],
    find: "return PIVOT_KERNEL_AGGS[aggFn] || { $: 'AggSum' };",
    replace: "return { $: 'AggSum' };",
    probe: "pivotTypesAggsAndStatus",
  },
  {
    id: "spill-pivot/agg-status-count-1",
    core: "spill-pivot",
    kfuncs: ["agg_status"],
    find: "SpillPivotKernel.agg_status(pivotAggFn(aggFn), pivotCountNat(numericCount))",
    replace: "SpillPivotKernel.agg_status(pivotAggFn(aggFn), 1)",
    probe: "pivotTypesAggsAndStatus",
  },
  {
    id: "spill-pivot/plan-rect-status-1x1",
    core: "spill-pivot",
    kfuncs: ["plan_rect_status"],
    find: "SpillPivotKernel.plan_rect_status(a[0], a[1], a[2], a[3], a[4], a[5], a[6])",
    replace: "SpillPivotKernel.plan_rect_status(a[0], a[1], 1, 1, a[4], a[5], a[6])",
    probe: "planRectOverflow",
  },
  {
    id: "formula-ref/abs-col-false",
    core: "formula-ref",
    kfuncs: ["offset", "adjust"],
    find: "acol: ttext.charCodeAt(0) === 36,",
    replace: "acol: false,",
    probe: "formulaRefAll",
  },
  {
    id: "formula-ref/abs-row-false",
    core: "formula-ref",
    kfuncs: ["offset", "adjust"],
    find: "arow: ttext.indexOf('$', 1) !== -1,",
    replace: "arow: false,",
    probe: "formulaRefAll",
  },
  {
    id: "formula-ref/bang-as-other",
    core: "formula-ref",
    kfuncs: ["offset", "adjust"],
    find: "const TOK_BANG = { $: 'Bang' };",
    replace: "const TOK_BANG = { $: 'Other' };",
    probe: "formulaRefAll",
  },
  {
    id: "formula-ref/colon-as-sign",
    core: "formula-ref",
    kfuncs: ["offset", "adjust"],
    find: "const TOK_COLON = { $: 'Colon' };",
    replace: "const TOK_COLON = { $: 'Sign' };",
    probe: "formulaRefAll",
  },
  {
    id: "formula-ref/sign-as-other",
    core: "formula-ref",
    kfuncs: ["offset", "adjust"],
    find: "const TOK_SIGN = { $: 'Sign' };",
    replace: "const TOK_SIGN = { $: 'Other' };",
    probe: "formulaRefAll",
  },
  {
    id: "formula-ref/shift-down-as-up",
    core: "formula-ref",
    kfuncs: ["offset"],
    find: "if (offset < 0)\n      return {\n        $: 'Down',",
    replace: "if (offset < 0)\n      return {\n        $: 'Up',",
    probe: "formulaRefAll",
  },
  {
    id: "formula-ref/edit-remove-as-same",
    core: "formula-ref",
    kfuncs: ["adjust"],
    find: "if (offset < 0)\n      return {\n        $: 'Remove',",
    replace:
      "if (offset < 0)\n      return KERNEL_SAME;\n    if (false)\n      return {\n        $: 'Remove',",
    probe: "formulaRefAll",
  },
  {
    id: "formula-ref/band-none",
    core: "formula-ref",
    kfuncs: ["offset"],
    find: "FormulaRefKernel.offset(\n      tokList,\n      makeShift(coloffset),\n      makeShift(rowoffset),\n      kBand,\n    )",
    replace:
      "FormulaRefKernel.offset(\n      tokList,\n      makeShift(coloffset),\n      makeShift(rowoffset),\n      KERNEL_NONE,\n    )",
    probe: "formulaRefAll",
  },
  {
    id: "formula-ref/replace-no-target",
    core: "formula-ref",
    kfuncs: ["replace"],
    find: "FormulaRefKernel.replace(refList)",
    replace: "FormulaRefKernel.replace(KERNEL_NIL)",
    probe: "formulaRefAll",
  },
  {
    id: "workday/decode-code-constant-1",
    core: "workday",
    kfuncs: ["decode_weekend_code"],
    find: "WorkdayKernel.decode_weekend_code(code)",
    replace: "WorkdayKernel.decode_weekend_code(1)",
    probe: "workdayAll",
  },
  {
    id: "workday/legal-mask-bypass",
    core: "workday",
    kfuncs: ["is_legal_mask"],
    find: "if (!WorkdayKernel.is_legal_mask(strmask))",
    replace: "if (false)",
    probe: "workdayAll",
  },
  {
    id: "workday/step-backward-as-forward",
    core: "workday",
    kfuncs: ["workday_step", "is_working_day"],
    find: "isBack ? { $: 'Backward' } : { $: 'Forward' },",
    replace: "{ $: 'Forward' },",
    probe: "workdayAll",
  },
  {
    id: "workday/step-drop-holidays",
    core: "workday",
    kfuncs: ["workday_step", "is_working_day"],
    find: "toHolidayList(lo, hi, shift),",
    replace: "{ $: 'Nil' },",
    probe: "workdayAll",
  },
  {
    id: "workday/networkdays-drop-holidays",
    core: "workday",
    kfuncs: ["networkdays_count", "is_working_day"],
    find: "toHolidayList(netLo, netHi, netShift),",
    replace: "{ $: 'Nil' },",
    probe: "workdayAll",
  },
  {
    id: "workday/networkdays-zero-mask",
    core: "workday",
    kfuncs: ["networkdays_count", "is_working_day"],
    find: "WorkdayKernel.networkdays_count(\n      startS + netShift,\n      secondS + netShift,\n      mask,",
    replace:
      "WorkdayKernel.networkdays_count(\n      startS + netShift,\n      secondS + netShift,\n      0,",
    probe: "workdayAll",
  },
  {
    id: "array-shape/plan-rect-1x1",
    core: "array-shape",
    kfuncs: ["plan_rect"],
    find: "K.plan_rect(asNat(rows), asNat(cols), maxC, maxR, maxCells)",
    replace: "K.plan_rect(1, 1, maxC, maxR, maxCells)",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/transpose-pos-identity",
    core: "array-shape",
    kfuncs: ["transpose_dims", "transpose_pos"],
    find: "K.transpose_pos(tr, tc)",
    replace: "K.transpose_pos(tc, tr)",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/signed-rev-as-fwd",
    core: "array-shape",
    kfuncs: ["choose_indices", "select_extent"],
    find: "if (n < 0)\n      return {\n        $: 'Signed',\n        dir: AS_REV,",
    replace: "if (n < 0)\n      return {\n        $: 'Signed',\n        dir: AS_FWD,",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/select-extent-drop-as-take",
    core: "array-shape",
    kfuncs: ["select_extent"],
    find: "K.select_extent(asNat(array.rows), asSigned(takeRows), isTake)",
    replace: "K.select_extent(asNat(array.rows), asSigned(takeRows), true)",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/tocol-ignore-mode-0",
    core: "array-shape",
    kfuncs: ["tocol_filter"],
    find: "K.tocol_filter(asNat(ignoreMode), asList(kinds))",
    replace: "K.tocol_filter(0, asList(kinds))",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/plan-wrap-always-rows",
    core: "array-shape",
    kfuncs: ["plan_wrap"],
    find: "var wrapPlan = K.plan_wrap(\n        wrapByRows,",
    replace: "var wrapPlan = K.plan_wrap(\n        true,",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/wrap-slot-always-rows",
    core: "array-shape",
    kfuncs: ["wrap_slot"],
    find: "K.wrap_slot(wrapFlat.length, wrapCount, wrapByRows, wr, wc)",
    replace: "K.wrap_slot(wrapFlat.length, wrapCount, true, wr, wc)",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/plan-expand-ignore-target",
    core: "array-shape",
    kfuncs: ["plan_expand"],
    find: "var expPlan = K.plan_expand(\n        asNat(array.rows),\n        asNat(array.cols),\n        asNat(expRows),\n        asNat(expCols),",
    replace:
      "var expPlan = K.plan_expand(\n        asNat(array.rows),\n        asNat(array.cols),\n        asNat(array.rows),\n        asNat(array.cols),",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/expand-is-src-always-true",
    core: "array-shape",
    kfuncs: ["expand_is_src"],
    find: "K.expand_is_src(array.rows, array.cols, er, ec)",
    replace: "true",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/plan-stack-always-h",
    core: "array-shape",
    kfuncs: ["plan_stack"],
    find: "var stackPlan = K.plan_stack(\n        isH,",
    replace: "var stackPlan = K.plan_stack(\n        true,",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/stack-is-src-always-true",
    core: "array-shape",
    kfuncs: ["stack_is_src"],
    find: "K.stack_is_src(ha.rows, hr)",
    replace: "true",
    probe: "arrayShapeAll",
  },
  {
    id: "array-shape/coerce-scalar-text-bypass",
    core: "array-shape",
    kfuncs: ["coerce_scalar"],
    find: "var action = ArrayShapeKernel.coerce_scalar(\n      AS_COERCE_TEXT,\n      classifyScalarOpKind(operandinfo.type),\n    );",
    replace: "var action = { $: 'ActKeep' };",
    probe: "scalarCoerceAndVariadic",
  },
  {
    id: "array-shape/coerce-scalar-num-bypass",
    core: "array-shape",
    kfuncs: ["coerce_scalar"],
    find: "var action = ArrayShapeKernel.coerce_scalar(\n      AS_COERCE_NUM,\n      classifyScalarOpKind(operandinfo.type),\n    );",
    replace: "var action = { $: 'ActKeep' };",
    probe: "scalarCoerceAndVariadic",
  },
  {
    id: "array-shape/coerce-scalar-textfmt-bypass",
    core: "array-shape",
    kfuncs: ["coerce_scalar"],
    find: "var valAction = ArrayShapeKernel.coerce_scalar(\n      AS_COERCE_TEXT_FORMAT,\n      classifyScalarOpKind(value.type),\n    );",
    replace: "var valAction = { $: 'ActKeep' };",
    probe: "scalarCoerceAndVariadic",
  },
  {
    id: "array-shape/variadic-series-bypass",
    core: "array-shape",
    kfuncs: ["variadic_item_action"],
    find: "var seriesAction = ArrayShapeKernel.variadic_item_action(classifyScalarOpKind(value1.type));",
    replace: "var seriesAction = { $: 'VarScalar' };",
    probe: "scalarCoerceAndVariadic",
  },
  {
    id: "array-shape/variadic-textjoin-bypass",
    core: "array-shape",
    kfuncs: ["variadic_item_action"],
    find: "if (ArrayShapeKernel.variadic_item_action(classifyScalarOpKind(raw.type)).$ == 'VarFlatten') {",
    replace: "if (false) {",
    probe: "scalarCoerceAndVariadic",
  },
  {
    id: "spill-pivot/classify-cell-edit-iseditable-bypass",
    core: "spill-pivot",
    kfuncs: ["classify_cell_edit"],
    find: "SpillPivotKernel.classify_cell_edit(\n        SocialCalc.IsSheetProtected(sheet),\n        !!(cell && cell.readonly),\n        !!(cell && cell.unlocked),\n        false,\n      ).$ === 'CellEditAllow'",
    replace: "true",
    probe: "protectedCellEditRefusal",
  },
  {
    id: "spill-pivot/classify-cell-edit-set-bypass",
    core: "spill-pivot",
    kfuncs: ["classify_cell_edit"],
    find: "SpillPivotKernel.classify_cell_edit(\n                  SocialCalc.IsSheetProtected(sheet),\n                  !!(existingSetCell && existingSetCell.readonly),\n                  !!(existingSetCell && existingSetCell.unlocked),\n                  isLockMeta,\n                ).$ === 'CellEditLocked'",
    replace: "false",
    probe: "protectedCellEditRefusal",
  },
  {
    id: "spill-pivot/classify-cell-edit-erase-bypass",
    core: "spill-pivot",
    kfuncs: ["classify_cell_edit"],
    find: "SpillPivotKernel.classify_cell_edit(\n                SocialCalc.IsSheetProtected(sheet),\n                !!(existingEraseCell && existingEraseCell.readonly),\n                !!(existingEraseCell && existingEraseCell.unlocked),\n                false,\n              ).$ === 'CellEditLocked'",
    replace: "false",
    probe: "protectedCellEditRefusal",
  },
];

const cores = ["array-shape", "formula-ref", "spill-pivot", "workday"];
const coveredByCore = new Map(cores.map((c) => [c, new Set()]));
for (const m of MUTANTS) {
  const set = coveredByCore.get(m.core);
  if (!set) throw new Error(`Unknown core in mutant ${m.id}: ${m.core}`);
  for (const fn of m.kfuncs) set.add(fn);
}

const unmappedLaws = [];
let totalLaws = 0;
for (const c of cores) {
  const laws = parseCoreLaws(c);
  const covered = coveredByCore.get(c);
  for (const law of laws) {
    totalLaws += 1;
    if (law.kfuncs.length === 0) continue;
    const hit = law.kfuncs.some((fn) => covered.has(fn));
    if (!hit) unmappedLaws.push(`${c}:${law.name} (${law.kfuncs.join(", ")})`);
  }
}
if (unmappedLaws.length > 0) {
  console.error("UNMAPPED BEND LAWS (no adapter mutant covers their kernel function):");
  for (const item of unmappedLaws) console.error(`  - ${item}`);
  process.exit(1);
}

const baselineSC = loadBundle(bundleSource);
for (const [name, fn] of Object.entries(PROBES)) {
  try {
    fn(baselineSC);
  } catch (err) {
    console.error(`BASELINE PROBE FAILED: ${name}: ${err.message}`);
    process.exit(1);
  }
}

const survivors = [];
const missingSites = [];
for (const m of MUTANTS) {
  const parts = bundleSource.split(m.find);
  if (parts.length !== 2) {
    missingSites.push(`${m.id} (matched ${parts.length - 1} times)`);
    continue;
  }
  const mutatedSource = parts[0] + m.replace + parts[1];
  const mutatedSC = loadBundle(mutatedSource);
  let killed = false;
  try {
    PROBES[m.probe](mutatedSC);
  } catch {
    killed = true;
  }
  if (!killed) {
    survivors.push(m.id);
  }
}

if (missingSites.length > 0) {
  console.error("ADAPTER MUTANT SITE DRIFT (expected exactly 1 match in dist/SocialCalc.js):");
  for (const s of missingSites) console.error(`  - ${s}`);
  process.exit(1);
}
if (survivors.length > 0) {
  console.error("ADAPTER MUTANTS SURVIVED:");
  for (const s of survivors) console.error(`  - ${s}`);
  process.exit(1);
}

console.log(
  `PASS: ${MUTANTS.length}/${MUTANTS.length} adapter mutants killed across ${cores.length} Bend cores covering ${totalLaws}/${totalLaws} laws (0 unmapped, 0 survived).`,
);
