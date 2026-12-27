// Behavioral and public-contract checks for SocialCalc's module-level tables
// and default state objects in js/socialcalc-3.ts. Every expected value is
// pinned independently here (never read from the live object under test) so a
// mutation to any default security scheme, property mapping, save-format field
// name, input constant, dropdown initial state, or RecalcData initial field
// fails immediately.
//
// All module-init assertions run in the first test (before any other test
// calls loadSocialCalc()) so Stryker attributes and kills them on test #1 in
// both perTest mode (isolated run) and static mode (full matrix).

import { afterEach, expect, test } from "vite-plus/test";

import { loadSocialCalc, scheduleCommands } from "./helpers/socialcalc";

let savedClipboard: string | null = null;
let clipboardCaptured = false;

afterEach(async () => {
  if (clipboardCaptured) {
    const SC = await loadSocialCalc();
    SC.Clipboard.clipboard = savedClipboard;
    clipboardCaptured = false;
  }
});

test("module-level tables and initial defaults preserve public contracts", async () => {
  const SC = await loadSocialCalc();

  // Default security policy (must be inspected before any test mutates it).
  expect(SC.Callbacks.securityPolicy).toEqual({
    sanitizeHtml: null,
    allowedUrlSchemes: ["http:", "https:", "mailto:"],
    allowedDataMimeTypes: [],
  });
  expect(SC.SafeUrlForRender("http://example.com/a")).toBe("http://example.com/a");
  expect(SC.SafeUrlForRender("https://example.com/b")).toBe("https://example.com/b");
  expect(SC.SafeUrlForRender("mailto:user@example.com")).toBe("mailto:user@example.com");
  expect(SC.SafeUrlForRender("javascript:alert(1)")).toBeNull();
  expect(SC.SafeUrlForRender("data:text/html,<script>alert(1)</script>")).toBeNull();

  // Initial closed dropdown state.
  expect(SC.AutoFilterDropdownState).toEqual({
    popupele: null,
    sheet: null,
    filterId: "",
    colOffset: 0,
    checked: {},
  });

  // CellPropertiesTable mapping.
  expect(SC.CellPropertiesTable).toEqual({
    bt: "borderstyle",
    br: "borderstyle",
    bb: "borderstyle",
    bl: "borderstyle",
    layout: "layout",
    font: "font",
    color: "color",
    bgcolor: "color",
    cellformat: "cellformat",
    nontextvalueformat: "valueformat",
    textvalueformat: "valueformat",
  });

  // Sheet save-format field tables in canonical order.
  expect(SC.sheetfields).toEqual([
    "defaultrowheight",
    "defaultcolwidth",
    "circularreferencecell",
    "recalc",
    "needsrecalc",
    "protected",
    "usermaxcol",
    "usermaxrow",
    "printarea",
    "printrepeatcols",
    "printrepeatrows",
    "printorientation",
    "printscale",
    "printmargins",
  ]);
  expect(SC.sheetfieldsshort).toEqual([
    "h",
    "w",
    "circularreferencecell",
    "recalc",
    "needsrecalc",
    "protected",
    "usermaxcol",
    "usermaxrow",
    "printarea",
    "printrepeatcols",
    "printrepeatrows",
    "printorientation",
    "printscale",
    "printmargins",
  ]);
  expect(SC.sheetfieldsxlat).toEqual([
    "defaulttextformat",
    "defaultnontextformat",
    "defaulttextvalueformat",
    "defaultnontextvalueformat",
    "defaultcolor",
    "defaultbgcolor",
    "defaultfont",
    "defaultlayout",
  ]);
  expect(SC.sheetfieldsxlatshort).toEqual([
    "tf",
    "ntf",
    "tvf",
    "ntvf",
    "color",
    "bgcolor",
    "font",
    "layout",
  ]);
  expect(SC.sheetfieldsxlatxlt).toEqual([
    "cellformat",
    "cellformat",
    "valueformat",
    "valueformat",
    "color",
    "color",
    "font",
    "layout",
  ]);

  // InputConstants exact mapping and behavioral decoding via DetermineValueType.
  expect(SC.InputConstants).toEqual({
    TRUE: "1,nl",
    FALSE: "0,nl",
    "#N/A": "0,e#N/A",
    "#NULL!": "0,e#NULL!",
    "#NUM!": "0,e#NUM!",
    "#DIV/0!": "0,e#DIV/0!",
    "#VALUE!": "0,e#VALUE!",
    "#REF!": "0,e#REF!",
    "#NAME?": "0,e#NAME?",
  });
  expect(SC.DetermineValueType("TRUE")).toEqual({ value: 1, type: "nl" });
  expect(SC.DetermineValueType("FALSE")).toEqual({ value: 0, type: "nl" });
  expect(SC.DetermineValueType("#N/A")).toEqual({ value: 0, type: "e#N/A" });
  expect(SC.DetermineValueType("#NULL!")).toEqual({ value: 0, type: "e#NULL!" });
  expect(SC.DetermineValueType("#NUM!")).toEqual({ value: 0, type: "e#NUM!" });
  expect(SC.DetermineValueType("#DIV/0!")).toEqual({ value: 0, type: "e#DIV/0!" });
  expect(SC.DetermineValueType("#VALUE!")).toEqual({ value: 0, type: "e#VALUE!" });
  expect(SC.DetermineValueType("#REF!")).toEqual({ value: 0, type: "e#REF!" });
  expect(SC.DetermineValueType("#NAME?")).toEqual({ value: 0, type: "e#NAME?" });

  // RecalcData initial fields.
  const rd = new SC.RecalcData();
  expect(rd.inrecalc).toBe(true);
  expect(rd.celllist).toEqual([]);
  expect(rd.celllistitem).toBe(0);
  expect(rd.calclist).toBeNull();
  expect(rd.calclistlength).toBe(0);
  expect(rd.firstcalc).toBeNull();
  expect(rd.lastcalc).toBeNull();
  expect(rd.nextcalc).toBeNull();
  expect(rd.count).toBe(0);
  expect(rd.checkinfo).toEqual({});
});

test("cross-sheet paste formats re-indexes every mapped style property through CellPropertiesTable", async () => {
  const SC = await loadSocialCalc();
  savedClipboard = SC.Clipboard.clipboard;
  clipboardCaptured = true;

  const src = new SC.Sheet();
  const srcCell = src.GetAssuredCell("A1");
  srcCell.bt = src.GetStyleNum("borderstyle", "1px solid #111111");
  srcCell.br = src.GetStyleNum("borderstyle", "2px solid #222222");
  srcCell.bb = src.GetStyleNum("borderstyle", "3px solid #333333");
  srcCell.bl = src.GetStyleNum("borderstyle", "4px solid #444444");
  srcCell.layout = src.GetStyleNum("layout", "padding:2px 3px 2px 3px;vertical-align:bottom;");
  srcCell.font = src.GetStyleNum("font", "italic bold 14pt sans-serif");
  srcCell.color = src.GetStyleNum("color", "#aa0000");
  srcCell.bgcolor = src.GetStyleNum("color", "#00bb00");
  srcCell.cellformat = src.GetStyleNum("cellformat", "center");
  srcCell.nontextvalueformat = src.GetStyleNum("valueformat", "0.000");
  srcCell.textvalueformat = src.GetStyleNum("valueformat", "text-plain");

  // Seed dst with different entries first so matching style strings land at different indices.
  const dst = new SC.Sheet();
  dst.GetStyleNum("borderstyle", "9px dashed #999999");
  dst.GetStyleNum("layout", "padding:9px;vertical-align:top;");
  dst.GetStyleNum("font", "normal normal 9pt serif");
  dst.GetStyleNum("color", "#123456");
  dst.GetStyleNum("cellformat", "right");
  dst.GetStyleNum("valueformat", "#,##0");

  SC.Clipboard.clipboard = src.CreateSheetSave("A1:A1");
  await scheduleCommands(SC, dst, "paste A1 formats");

  const pasted = dst.GetAssuredCell("A1");
  expect(dst.GetStyleString("borderstyle", pasted.bt)).toBe("1px solid #111111");
  expect(dst.GetStyleString("borderstyle", pasted.br)).toBe("2px solid #222222");
  expect(dst.GetStyleString("borderstyle", pasted.bb)).toBe("3px solid #333333");
  expect(dst.GetStyleString("borderstyle", pasted.bl)).toBe("4px solid #444444");
  expect(dst.GetStyleString("layout", pasted.layout)).toBe(
    "padding:2px 3px 2px 3px;vertical-align:bottom;",
  );
  expect(dst.GetStyleString("font", pasted.font)).toBe("italic bold 14pt sans-serif");
  expect(dst.GetStyleString("color", pasted.color)).toBe("#aa0000");
  expect(dst.GetStyleString("color", pasted.bgcolor)).toBe("#00bb00");
  expect(dst.GetStyleString("cellformat", pasted.cellformat)).toBe("center");
  expect(dst.GetStyleString("valueformat", pasted.nontextvalueformat)).toBe("0.000");
  expect(dst.GetStyleString("valueformat", pasted.textvalueformat)).toBe("text-plain");
});

test("CreateSheetSave and ParseSheetSave round-trip all sheetfields and translated default style fields", async () => {
  const SC = await loadSocialCalc();
  const src = new SC.Sheet();
  Object.assign(src.attribs, {
    defaultrowheight: 22,
    defaultcolwidth: "96",
    circularreferencecell: "C3",
    recalc: "off",
    needsrecalc: "yes",
    protected: "yes",
    usermaxcol: 12,
    usermaxrow: 34,
    printarea: "A1:D10",
    printrepeatcols: "A:A",
    printrepeatrows: "1:2",
    printorientation: "landscape",
    printscale: 85,
    printmargins: "0.5,0.5,0.5,0.5",
    defaulttextformat: src.GetStyleNum("cellformat", "left"),
    defaultnontextformat: src.GetStyleNum("cellformat", "right"),
    defaulttextvalueformat: src.GetStyleNum("valueformat", "text-plain"),
    defaultnontextvalueformat: src.GetStyleNum("valueformat", "0.00"),
    defaultcolor: src.GetStyleNum("color", "#112233"),
    defaultbgcolor: src.GetStyleNum("color", "#ddeeff"),
    defaultfont: src.GetStyleNum("font", "normal normal 11pt sans-serif"),
    defaultlayout: src.GetStyleNum("layout", "padding:1px 2px 1px 2px;vertical-align:middle;"),
  });

  const saved = src.CreateSheetSave();
  const dst = new SC.Sheet();
  dst.ParseSheetSave(saved);

  expect(dst.attribs.defaultrowheight).toBe(22);
  expect(dst.attribs.defaultcolwidth).toBe("96");
  expect(dst.attribs.circularreferencecell).toBe("C3");
  expect(dst.attribs.recalc).toBe("off");
  expect(dst.attribs.needsrecalc).toBe("yes");
  expect(dst.attribs.protected).toBe("yes");
  expect(dst.attribs.usermaxcol).toBe(12);
  expect(dst.attribs.usermaxrow).toBe(34);
  expect(dst.attribs.printarea).toBe("A1:D10");
  expect(dst.attribs.printrepeatcols).toBe("A:A");
  expect(dst.attribs.printrepeatrows).toBe("1:2");
  expect(dst.attribs.printorientation).toBe("landscape");
  expect(dst.attribs.printscale).toBe(85);
  expect(dst.attribs.printmargins).toBe("0.5,0.5,0.5,0.5");

  expect(dst.GetStyleString("cellformat", dst.attribs.defaulttextformat)).toBe("left");
  expect(dst.GetStyleString("cellformat", dst.attribs.defaultnontextformat)).toBe("right");
  expect(dst.GetStyleString("valueformat", dst.attribs.defaulttextvalueformat)).toBe("text-plain");
  expect(dst.GetStyleString("valueformat", dst.attribs.defaultnontextvalueformat)).toBe("0.00");
  expect(dst.GetStyleString("color", dst.attribs.defaultcolor)).toBe("#112233");
  expect(dst.GetStyleString("color", dst.attribs.defaultbgcolor)).toBe("#ddeeff");
  expect(dst.GetStyleString("font", dst.attribs.defaultfont)).toBe("normal normal 11pt sans-serif");
  expect(dst.GetStyleString("layout", dst.attribs.defaultlayout)).toBe(
    "padding:1px 2px 1px 2px;vertical-align:middle;",
  );
});
