import { describe, expect, test } from "vite-plus/test";
import { loadSocialCalc, recalcSheet, scheduleCommands } from "./helpers/socialcalc";

async function run(SC: any, sheet: any, cmds: string | string[]) {
  await scheduleCommands(SC, sheet, cmds);
  await recalcSheet(SC, sheet);
}

describe("spills reclaim blank cells and preserve formatting (#4)", () => {
  test("emptied, formatted, and inserted blank cells do not block a spill", async () => {
    const SC = await loadSocialCalc();
    const cases: Array<[string, string[]]> = [
      ["emptied via Delete key", ["set A2 value n 5", "erase A2 formulas"]],
      ["empty cell with bgcolor", ["set A2 bgcolor rgb(255,255,0)"]],
      ["empty cell with border", ["set A2 bt 1px solid rgb(0,0,0)"]],
      ["row inserted at 2", ["set A9 value n 1", "insertrow A2"]],
    ];

    for (const [, pre] of cases) {
      const sheet = new SC.Sheet();
      await run(SC, sheet, [...pre, "set A1 formula SEQUENCE(3)"]);
      expect(sheet.cells.A1.datavalue).toBe(1);
      expect(sheet.cells.A2.datavalue).toBe(2);
      expect(sheet.cells.A3.datavalue).toBe(3);
      expect(sheet.cells.A2.spillowner).toBe("A1");
    }
  });

  test("user formatting on a blank cell survives spill reclaim and subsequent release", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await run(SC, sheet, ["set A2 bgcolor rgb(255,255,0)", "set A1 formula SEQUENCE(3)"]);
    expect(sheet.cells.A2.datavalue).toBe(2);
    expect(sheet.cells.A2.bgcolor).toBeDefined();

    await run(SC, sheet, "set A1 formula SEQUENCE(1)");
    expect(sheet.cells.A2).toBeDefined();
    expect(sheet.cells.A2.datavalue).toBe("");
    expect(sheet.cells.A2.valuetype).toBe("b");
    expect(sheet.cells.A2.spillowner).toBeUndefined();
    expect(sheet.cells.A2.bgcolor).toBeDefined();
  });

  test("non-empty cell and merged blank cell still block a spill with #SPILL!", async () => {
    const SC = await loadSocialCalc();
    const occupied = new SC.Sheet();
    await run(SC, occupied, ["set A2 value n 5", "set A1 formula SEQUENCE(3)"]);
    expect(occupied.cells.A1.datavalue).toBe("#SPILL!");
    expect(occupied.cells.A2.datavalue).toBe(5);

    const merged = new SC.Sheet();
    await run(SC, merged, ["merge A2:B2", "set A1 formula SEQUENCE(3)"]);
    expect(merged.cells.A1.datavalue).toBe("#SPILL!");
  });

  test("pivot table reclaims formatted blank cell and preserves formatting on clear", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    const def = {
      source: "A1:B3",
      rowFields: ["Cat"],
      colFields: [],
      valueFields: [{ field: "Val", agg: "sum" }],
    };
    await run(SC, sheet, [
      "set A1 text t Cat",
      "set B1 text t Val",
      "set A2 text t X",
      "set B2 value n 10",
      "set A3 text t Y",
      "set B3 value n 20",
      "set D2 bgcolor rgb(200,255,200)",
      `definepivot D1 ${SC.encodeForSave(JSON.stringify(def))}`,
    ]);
    expect(sheet.cells.D1.pivotrows).toBeGreaterThan(1);
    expect(sheet.cells.D2.pivotowner).toBe("D1");
    expect(sheet.cells.D2.bgcolor).toBeDefined();

    await run(SC, sheet, "deletepivot D1");
    expect(sheet.cells.D2).toBeDefined();
    expect(sheet.cells.D2.pivotowner).toBeUndefined();
    expect(sheet.cells.D2.bgcolor).toBeDefined();
  });
});

describe("structural edits and copy/paste across spills (#5)", () => {
  test("insertrow and insertcol inside a spill heal cleanly on recalc", async () => {
    const SC = await loadSocialCalc();
    const s1 = new SC.Sheet();
    await run(SC, s1, ["set A1 formula SEQUENCE(4)", "set B1 formula SUM(A1:A4)", "insertrow A3"]);
    expect(s1.cells.A1.datavalue).toBe(1);
    expect(s1.cells.A2.datavalue).toBe(2);
    expect(s1.cells.A3.datavalue).toBe(3);
    expect(s1.cells.A4.datavalue).toBe(4);
    expect(s1.cells.B1.datavalue).toBe(10);

    const s2 = new SC.Sheet();
    await run(SC, s2, ["set B2 formula SEQUENCE(2,3)", "insertcol C"]);
    expect(s2.cells.B2.datavalue).toBe(1);
    expect(s2.cells.C2.datavalue).toBe(2);
    expect(s2.cells.D2.datavalue).toBe(3);
    expect(s2.cells.B3.datavalue).toBe(4);
    expect(s2.cells.C3.datavalue).toBe(5);
    expect(s2.cells.D3.datavalue).toBe(6);
  });

  test("insertrow in a SORT source range next to its spill re-spills cleanly", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await run(SC, sheet, [
      "set A1 value n 3",
      "set A2 value n 1",
      "set A3 value n 2",
      "set C1 formula SORT(A1:A3)",
      "insertrow A2",
    ]);
    expect(sheet.cells.C1.formula).toBe("SORT(A1:A4)");
    expect(sheet.cells.C1.valuetype.charAt(0)).not.toBe("e");
    expect(sheet.cells.C1.spillrows).toBe(4);
  });

  test("copying anchor + children and pasting re-spills; copying children only pastes plain values", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await run(SC, sheet, ["set A1 formula SEQUENCE(3)"]);
    expect(sheet.cells.A2.spillowner).toBe("A1");
    await run(SC, sheet, ["copy A1:A3 all", "paste F1 all"]);
    expect(sheet.cells.F1.formula).toBe("SEQUENCE(3)");
    expect(sheet.cells.F1.datavalue).toBe(1);
    expect(sheet.cells.F2.datavalue).toBe(2);
    expect(sheet.cells.F3.datavalue).toBe(3);
    expect(sheet.cells.F2.spillowner).toBe("F1");

    await run(SC, sheet, ["copy A2:A3 all", "paste H1 all"]);
    expect(sheet.cells.H1.datavalue).toBe(2);
    expect(sheet.cells.H2.datavalue).toBe(3);
    expect(sheet.cells.H1.spillowner).toBeUndefined();
    expect(sheet.cells.H2.spillowner).toBeUndefined();

    const rangeExport = SC.CreateSheetSave(sheet, "A1:A3");
    expect(rangeExport).toContain("cell:A2:v:2");
    expect(rangeExport).toContain("cell:A3:v:3");
  });

  test("reshaping spill across axes hits Outside membership and releasing spilled cell preserves comment metadata", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await run(SC, sheet, [
      "set Z1 value n 1",
      "set B1 comment keep-me",
      "set A1 formula IF(Z1=1,SEQUENCE(1,3),SEQUENCE(3,1))",
    ]);
    expect(sheet.cells.B1.datavalue).toBe(2);
    expect(sheet.cells.B1.spillowner).toBe("A1");

    await run(SC, sheet, ["set Z1 value n 2"]);
    expect(sheet.cells.B1.comment).toBe("keep-me");
    expect(sheet.cells.B1.spillowner).toBeUndefined();
    expect(sheet.cells.B1.valuetype).toBe("b");
    expect(sheet.cells.A3.datavalue).toBe(3);
  });
});
