import { expect, test } from "vite-plus/test";
import { loadSocialCalc } from "./helpers/socialcalc";

test("PreparePrintArea rejects CSS injection in printmargins and clamps printscale", async () => {
  const SC = await loadSocialCalc({ browser: true });
  const sheet = new SC.Sheet();
  sheet.ParseSheetSave(
    "version:1.5\ncell:A1:t:hello\nsheet:c:1:r:1:printmargins:0in } body { background\\c url(https\\c//evil.example/leak); } @page { margin\\c 0in:printscale:999999\n",
  );
  const fullgrid = document.createElement("div");
  SC.PreparePrintArea({ sheet, editor: { fullgrid } });
  const styleEl = document.getElementById("sc-print-page-style");
  expect(styleEl?.textContent).toBe(
    "@page { size: portrait; margin: 0.75in; } .sc-print-area { zoom: 4; }",
  );

  sheet.attribs.printmargins = "0.5in 1cm";
  sheet.attribs.printscale = 5;
  sheet.attribs.printorientation = "landscape";
  SC.PreparePrintArea({ sheet, editor: { fullgrid } });
  expect(styleEl?.textContent).toBe(
    "@page { size: landscape; margin: 0.5in 1cm; } .sc-print-area { zoom: 0.1; }",
  );
});

test("RenderCell splits valid cssc tokens without throwing and drops cssc when untrustedContent is true", async () => {
  const SC = await loadSocialCalc({ browser: true });
  const sheet = new SC.Sheet();
  sheet.ParseSheetSave("version:1.5\ncell:A1:t:hi:cssc:safe-a bad!token safe_b\nsheet:c:1:r:1\n");
  const origUntrusted = SC.Callbacks.untrustedContent;
  const origCreate = document.createElement.bind(document);
  const seenClasses: string[] = [];
  (document as any).createElement = (tag: string) => {
    const el: any = origCreate(tag);
    el.classList = {
      add(tok: string) {
        if (!tok || /\s/.test(tok)) throw new Error("InvalidCharacterError");
        el.className = (el.className ? el.className + " " : "") + tok;
        if (tag === "td") seenClasses.push(tok);
      },
    };
    return el;
  };
  try {
    SC.Callbacks.untrustedContent = false;
    const ctx = new SC.RenderContext(sheet);
    ctx.RenderSheet(null, { type: "html" });
    expect(seenClasses).toEqual(["safe-a", "safe_b"]);

    seenClasses.length = 0;
    sheet.cells.A1.cssc = "bad!token  @nope";
    ctx.RenderSheet(null, { type: "html" });
    expect(seenClasses).toEqual([]);

    seenClasses.length = 0;
    SC.Callbacks.untrustedContent = true;
    sheet.cells.A1.cssc = "safe-a";
    const ctxUntrusted = new SC.RenderContext(sheet);
    ctxUntrusted.RenderSheet(null, { type: "html" });
    expect(seenClasses).toEqual([]);
  } finally {
    SC.Callbacks.untrustedContent = origUntrusted;
    (document as any).createElement = origCreate;
  }
});

test("Chart.ExtractSourceData and RenderChartSVG cap oversized ranges without generating huge SVG", async () => {
  const SC = await loadSocialCalc();
  const sheet = new SC.Sheet();
  sheet.ParseSheetSave(
    "version:1.5\ncell:A1:v:1\nchart:c1:0:A1:480:320:0:1:Attack:1:right:X:Y:A1\\cZ2000\nsheet:c:26:r:2000\n",
  );
  const data = SC.Chart.ExtractSourceData(sheet, sheet.charts.c1);
  expect(data.series).toEqual([]);
  const svg = SC.Chart.RenderChartSVG(sheet, sheet.charts.c1);
  expect(svg.length).toBeLessThan(2000);

  const wideSheet = new SC.Sheet();
  const lines = ["version:1.5"];
  for (let c = 1; c <= 68; c++) {
    const col = SC.crToCoord(c, 1).replace(/\d+$/, "");
    lines.push(`cell:${col}1:t:S${c}`);
    lines.push(`cell:${col}2:v:${c}`);
  }
  lines.push("chart:c2:0:A1:480:320:0:1:Wide:1:right:X:Y:A1\\cBP2");
  lines.push("sheet:c:68:r:2");
  wideSheet.ParseSheetSave(lines.join("\n"));
  const wideData = SC.Chart.ExtractSourceData(wideSheet, wideSheet.charts.c2);
  expect(wideData.series.length).toBe(SC.Chart.MAX_SERIES);
});

test("EditorSheetStatusCallback handles commandrejected without alert and surfaces reason in statusline", async () => {
  const SC = await loadSocialCalc({ browser: true });
  const sheet = new SC.Sheet();
  const editor = new SC.TableEditor(new SC.RenderContext(sheet));
  const status = SC.EditorGetStatuslineString(
    editor,
    "commandrejected",
    "Cannot change part of a spilled array.",
    {},
  );
  expect(status).toContain("Cannot change part of a spilled array.");
  const fallbackStatus = SC.EditorGetStatuslineString(editor, "commandrejected", "", {});
  expect(fallbackStatus).toContain("commandrejected");
});
