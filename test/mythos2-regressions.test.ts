import { describe, expect, test } from "vite-plus/test";

import { loadSocialCalc, recalcSheet, scheduleCommands } from "./helpers/socialcalc";

describe("Finding F: scalar text/number coercions and variadic array flattening", () => {
  test("scalar text functions reject array and lambda operands with #VALUE! (never [object Object] or 15)", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await scheduleCommands(SC, sheet, [
      "set A1 value n 10",
      "set A2 value n 20",
      "set A3 value n 30",
      "set C1 text t x",
      "set C2 text t y",
      "set C3 text t z",
      'set E1 formula SUM(LEN(C1:C3&"ab"))',
      'set E2 formula LOWER(C1:C3&"A")',
      'set E3 formula TRIM(C1:C3&" ")',
      'set E4 formula REPT(C1:C3&"",2)',
      'set E5 formula TEXT(A1:A3*1,"0")',
      'set E6 formula SPLIT(C1:C3&",a",",")',
      'set E7 formula TEXTSPLIT(C1:C3&",a",",")',
      'set E8 formula HYPERLINK(C1:C3&"")',
      'set E9 formula IMAGE(C1:C3&"")',
      'set E10 formula BUTTON(C1:C3&"")',
      'set E11 formula TEXTJOIN(C1:C3&"",TRUE,"a")',
      'set E12 formula TEXT(LAMBDA(x,x),"0")',
      "set E13 formula ABS(A1:A3*1)",
      "set E14 formula EMAILAT(A1:A3*1)",
    ]);
    await recalcSheet(SC, sheet);

    for (let i = 1; i <= 14; i++) {
      expect(sheet.cells[`E${i}`].valuetype).toBe("e#VALUE!");
      expect(String(sheet.cells[`E${i}`].datavalue)).not.toContain("[object");
    }
  });

  test("variadic text joiners flatten arrays cleanly and reject lambda/unknown operand kinds", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await scheduleCommands(SC, sheet, [
      "set A1 value n 10",
      "set A2 value n 20",
      "set A3 value n 30",
      "set C1 text t x",
      "set C2 text t y",
      "set C3 text t z",
      "set E1 formula CONCAT(A1:A3*1)",
      "set E2 formula CONCATENATE(A1:A3*1)",
      'set E3 formula TEXTJOIN(",",TRUE,C1:C3&"a")',
      'set E4 formula JOIN("-",A1:A3*1)',
      "set E5 formula CONCAT(LAMBDA(x,x))",
      "set E6 formula CONCATENATE(LAMBDA(x,x))",
      "set E7 formula SUM(LAMBDA(x,x))",
      "set E8 formula SUM(1/0,LAMBDA(x,x))",
      'set E9 formula TEXTJOIN(",",TRUE,LAMBDA(x,x))',
    ]);
    await recalcSheet(SC, sheet);

    expect(sheet.cells.E1.datavalue).toBe("102030");
    expect(sheet.cells.E2.datavalue).toBe("102030");
    expect(sheet.cells.E3.datavalue).toBe("xa,ya,za");
    expect(sheet.cells.E4.datavalue).toBe("10-20-30");
    expect(sheet.cells.E5.valuetype).toBe("e#VALUE!");
    expect(sheet.cells.E6.valuetype).toBe("e#VALUE!");
    expect(sheet.cells.E7.valuetype).toBe("e#VALUE!");
    expect(sheet.cells.E8.valuetype).toBe("e#DIV/0!");
    expect(sheet.cells.E9.valuetype).toBe("e#VALUE!");

    const unknownText = SC.Formula.OperandAsText(sheet, [{ type: "weird", value: {} }]);
    expect(unknownText.type).toBe("e#VALUE!");
    expect(unknownText.value).toBe("");
    const unknownNum = SC.Formula.OperandAsNumber(sheet, [{ type: "weird", value: {} }]);
    expect(unknownNum.type).toBe("e#VALUE!");
    expect(unknownNum.value).toBe(0);
  });
});

describe("Finding E: set and erase on locked cells return refusal errors", () => {
  test("set and erase refuse locked cells on protected sheets and allow unlocked cells", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await scheduleCommands(SC, sheet, [
      "set A1 value n 1",
      "set B1 value n 2",
      "set B1 unlocked y",
      "protectsheet",
    ]);

    const errSet = SC.ExecuteSheetCommand(sheet, new SC.Parse("set A1 value n 99"), true);
    expect(errSet).toMatch(/Unable to modify cell A1.*locked/);
    expect(sheet.cells.A1.datavalue).toBe(1);

    const errErase = SC.ExecuteSheetCommand(sheet, new SC.Parse("erase A1 all"), true);
    expect(errErase).toMatch(/Unable to erase cell A1.*locked/);
    expect(sheet.cells.A1.datavalue).toBe(1);

    const errBlankSet = SC.ExecuteSheetCommand(sheet, new SC.Parse("set Z9 value n 3"), true);
    expect(errBlankSet).toMatch(/Unable to modify cell Z9.*locked/);
    expect(sheet.cells.Z9).toBeUndefined();

    const errBlankErase = SC.ExecuteSheetCommand(sheet, new SC.Parse("erase Z9 all"), true);
    expect(errBlankErase).toMatch(/Unable to erase cell Z9.*locked/);
    expect(sheet.cells.Z9).toBeUndefined();

    const okSet = SC.ExecuteSheetCommand(sheet, new SC.Parse("set B1 value n 5"), true);
    expect(okSet).toBe("");
    expect(sheet.cells.B1.datavalue).toBe(5);

    const okErase = SC.ExecuteSheetCommand(sheet, new SC.Parse("erase B1 all"), true);
    expect(okErase).toBe("");
    expect(sheet.cells.B1).toBeUndefined();

    await scheduleCommands(SC, sheet, ["unprotectsheet", "set A1 readonly yes"]);
    expect(SC.ExecuteSheetCommand(sheet, new SC.Parse("set A1 value n 8"), true)).toMatch(/locked/);
    expect(SC.ExecuteSheetCommand(sheet, new SC.Parse("erase A1 all"), true)).toMatch(/locked/);
    expect(SC.ExecuteSheetCommand(sheet, new SC.Parse("set A1 readonly no"), true)).toBe("");
  });

  test("CanonicalizeSheet preserves blank cells with metadata (unlocked, readonly, comment, validation, mod, cssc, csss) across save/reload", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await scheduleCommands(SC, sheet, [
      "set A1 value n 1",
      "set B1 unlocked y",
      "set C1 readonly yes",
      "set D1 comment note",
      'set E1 validation {"kind"\\c"number","op"\\c"between","value1"\\c"1","value2"\\c"9","mode"\\c"reject"}',
      "set F1 mod y",
      "set G1 cssc cls",
      "set H1 csss color:red;",
      "protectsheet",
    ]);
    const save = sheet.CreateSheetSave();
    expect(save).toContain("cell:B1:unlocked:y");
    expect(save).toContain("cell:C1:ro:yes");
    expect(save).toContain("cell:D1:comment:note");
    expect(save).toContain("cell:E1:validation:");
    expect(save).toContain("cell:F1:mod:y");
    expect(save).toContain("cell:G1:cssc:cls");
    expect(save).toContain("cell:H1:csss:color\\cred;");

    const reloaded = new SC.Sheet();
    reloaded.ParseSheetSave(save);
    expect(SC.ExecuteSheetCommand(reloaded, new SC.Parse("set B1 value n 5"), true)).toBe("");
    expect(reloaded.cells.B1.datavalue).toBe(5);
    expect(SC.ExecuteSheetCommand(reloaded, new SC.Parse("set A1 value n 99"), true)).toMatch(
      /locked/,
    );
  });
});

describe("Finding L: copying a spilled list preserves tab/csv text AND re-spills on paste", () => {
  test("copy A1:A3 exports all spilled values to tab/csv and pastes cleanly without #SPILL!", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await scheduleCommands(SC, sheet, [
      "set B1 value n 30",
      "set B2 value n 10",
      "set B3 value n 20",
      "set A1 formula SORT($B$1:$B$3)",
    ]);
    await recalcSheet(SC, sheet);

    await scheduleCommands(SC, sheet, "copy A1:A3 all");
    expect(SC.ConvertSaveToOtherFormat(SC.Clipboard.clipboard, "tab")).toBe("10\n20\n30\n");
    expect(SC.ConvertSaveToOtherFormat(SC.Clipboard.clipboard, "csv")).toBe("10\n20\n30\n");

    await scheduleCommands(SC, sheet, "copy A1:B3 all");
    expect(SC.ConvertSaveToOtherFormat(SC.Clipboard.clipboard, "tab")).toBe(
      "10\t30\n20\t10\n30\t20\n",
    );

    await scheduleCommands(SC, sheet, "copy A2:A3 all");
    expect(SC.ConvertSaveToOtherFormat(SC.Clipboard.clipboard, "tab")).toBe("20\n30\n");

    await scheduleCommands(SC, sheet, ["copy A1:A3 all", "paste D1 all"]);
    await recalcSheet(SC, sheet);
    expect(sheet.cells.D1.datavalue).toBe(10);
    expect(sheet.cells.D2.datavalue).toBe(20);
    expect(sheet.cells.D3.datavalue).toBe(30);
    expect(sheet.cells.D2.spillowner).toBe("D1");
  });
});
