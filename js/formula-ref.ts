// In-place TypeScript module: A1 coordinate algebra and host for the Bend
// formula-reference kernel. Concatenated after formula1.js (for
// SocialCalc.Formula.ParseFormulaIntoTokens) and formula-ref-kernel.generated.js
// (for FormulaRefKernel).
//
// OffsetFormulaCoords, AdjustFormulaCoords, and ReplaceFormulaCoords delegate
// all reference-rewriting decisions to FormulaRefKernel (compiled from
// core/formula-ref/kernel.bend and governed by core/formula-ref/LAWS.bend).
// This file owns tokenization, Nat-range marshaling for large rows and edit
// arguments, and printing the kernel's decisions back to formula text; A1
// coordinate algebra and RewriteSheetNameInFormula remain in TypeScript here.
// Fully typechecked — no @ts-nocheck.
// Ambient API surface remains in socialcalc-3.d.ts for consumers.
//
/*
// SocialCalc Formula Reference Rewrite Helpers
//
// Part of the SocialCalc package.
// Extracted from socialcalc-3 for typechecked pure-core work and LemmaScript.
//
// (c) Copyright 2008 Socialtext, Inc.
// All Rights Reserved.
//
// The contents of this file are subject to the Artistic License 2.0; you may not
// use this file except in compliance with the License. You may obtain a copy of
// the License at http://socialcalc.org/licenses/al-20/.
//
*/

// Runtime root is created by module-wrapper-top.js. Ambient declare namespace is
// types-only; progressive assignment of these members uses a named mutable view
// so we never redeclare `var SocialCalc` (which collapses the namespace in tsc).
type CoordCache = { [coord: string]: number };
type CrParts = { row: number; col: number };
type CrPartsWithCoord = CrParts & { coord: string };
type MovedToMap = { [coord: string]: string };

type FormulaRefMutableRoot = {
  letters: string[];
  coordToCol: CoordCache;
  coordToRow: CoordCache;
  rcColname: (c: number) => string;
  crToCoord: (c: number, r: number) => string;
  coordToCr: (cr: string) => CrParts;
  ParseRange: (range: string) => { cr1: CrPartsWithCoord; cr2: CrPartsWithCoord };
  OffsetRectangle: (
    anchorCol: number,
    anchorRow: number,
    refRows: number,
    refCols: number,
    rowoffset: number,
    coloffset: number,
    height?: number,
    width?: number,
  ) => { ok: boolean; col1: number; row1: number; col2: number; row2: number };
  OffsetFormulaCoords: (
    formula: string,
    coloffset: number,
    rowoffset: number,
    band?: { startCol?: number; endCol?: number; startRow?: number; endRow?: number },
  ) => string;
  AdjustFormulaCoords: (
    formula: string,
    col: number,
    coloffset: number,
    row: number,
    rowoffset: number,
  ) => string;
  ReplaceFormulaCoords: (formula: string, movedto: MovedToMap) => string;
  RewriteSheetNameInFormula: (
    formula: string,
    oldSheetName: string,
    newSheetName: string | null,
    normalize: (name: string) => string,
  ) => string;
};

// One boundary cast: ambient namespace value is progressively filled by concat order.
const FormulaRefRoot = SocialCalc as unknown as FormulaRefMutableRoot;

// *************************************
// A1 coordinate algebra (pure)
// *************************************

// LemmaScript: column index 1..702 maps to A..ZZ; out-of-range clamps.
FormulaRefRoot.rcColname = function (c: number): string {
  if (c > 702) c = 702; // maximum number of columns - ZZ
  if (c < 1) c = 1;
  const collow = ((c - 1) % 26) + 65;
  const colhigh = Math.floor((c - 1) / 26);
  if (colhigh) {
    return String.fromCharCode(colhigh + 64) + String.fromCharCode(collow);
  }
  return String.fromCharCode(collow);
};

FormulaRefRoot.letters = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
  "Y",
  "Z",
];

// LemmaScript: (col,row) → A1 string; col clamped to 1..702, row to >=1.
FormulaRefRoot.crToCoord = function (c: number, r: number): string {
  if (c < 1) c = 1;
  if (c > 702) c = 702; // maximum number of columns - ZZ
  if (r < 1) r = 1;
  const collow = (c - 1) % 26;
  const colhigh = Math.floor((c - 1) / 26);
  if (colhigh) {
    return FormulaRefRoot.letters[colhigh - 1]! + FormulaRefRoot.letters[collow]! + r;
  }
  return FormulaRefRoot.letters[collow]! + r;
};

FormulaRefRoot.coordToCol = {};
FormulaRefRoot.coordToRow = {};

// LemmaScript: parse A1 / $A$1 into 1-based col/row; caches results.
// Column letters are A..ZZ only (1..702). Longer letter runs (INVALID, AAA, …)
// must fail closed to col=0 so range walkers never iterate multi-billion spans.
FormulaRefRoot.coordToCr = function (cr: string): CrParts {
  const cachedRow = FormulaRefRoot.coordToRow[cr];
  if (cachedRow) {
    return { row: cachedRow, col: FormulaRefRoot.coordToCol[cr]! };
  }
  let c = 0;
  let r = 0;
  for (let i = 0; i < cr.length; i++) {
    // faster than regexes; assumes well-formed
    const ch = cr.charCodeAt(i);
    if (ch === 36) {
      /* skip $'s */
    } else if (ch <= 57) {
      r = 10 * r + ch - 48;
    } else if (ch >= 97) {
      c = 26 * c + ch - 96;
    } else if (ch >= 65) {
      c = 26 * c + ch - 64;
    }
  }
  if (c > 702) c = 0; // invalid letter string — not a SocialCalc column
  FormulaRefRoot.coordToCol[cr] = c;
  FormulaRefRoot.coordToRow[cr] = r;
  return { row: r, col: c };
};

FormulaRefRoot.ParseRange = function (range: string): {
  cr1: CrPartsWithCoord;
  cr2: CrPartsWithCoord;
} {
  if (!range) range = "A1:A1"; // error return, hopefully benign
  range = range.toUpperCase();
  const pos = range.indexOf(":");
  if (pos >= 0) {
    const crA = range.substring(0, pos);
    const a = FormulaRefRoot.coordToCr(crA);
    const crB = range.substring(pos + 1);
    const b = FormulaRefRoot.coordToCr(crB);
    return {
      cr1: { row: a.row, col: a.col, coord: crA },
      cr2: { row: b.row, col: b.col, coord: crB },
    };
  }
  const p0 = FormulaRefRoot.coordToCr(range);
  return {
    cr1: { row: p0.row, col: p0.col, coord: range },
    cr2: { row: p0.row, col: p0.col, coord: range },
  };
};

// LemmaScript: pure OFFSET target-rectangle planner.
// anchorCol/anchorRow is the top-left of `reference`; rowoffset/coloffset
// shift it (may be negative); height/width (>=1, defaulting to the
// reference's own extent) size the resulting rectangle. Any edge landing
// outside col 1..702 (A..ZZ) or row 1..65536 is a #REF! overflow: ok=false.
// OFFSET_ZERO_IDENTITY: rowoffset=0, coloffset=0, height=refRows,
// width=refCols reproduces the original reference rectangle exactly.
FormulaRefRoot.OffsetRectangle = function (
  anchorCol: number,
  anchorRow: number,
  refRows: number,
  refCols: number,
  rowoffset: number,
  coloffset: number,
  height?: number,
  width?: number,
): { ok: boolean; col1: number; row1: number; col2: number; row2: number } {
  const h = height == null ? refRows : height;
  const w = width == null ? refCols : width;
  const col1 = anchorCol + coloffset;
  const row1 = anchorRow + rowoffset;
  if (h < 1 || w < 1 || col1 < 1 || row1 < 1 || col1 > 702 || row1 > 65536) {
    return { ok: false, col1: 0, row1: 0, col2: 0, row2: 0 };
  }
  const col2 = col1 + w - 1;
  const row2 = row1 + h - 1;
  if (col2 > 702 || row2 > 65536) {
    return { ok: false, col1: 0, row1: 0, col2: 0, row2: 0 };
  }
  return { ok: true, col1: col1, row1: row1, col2: col2, row2: row2 };
};

// *************************************
// Formula reference rewrites (hosted over FormulaRefKernel)
// *************************************

// Re-emit a formula string/sheet-name token so the result re-parses.
// The lexer treats ' and " as the same quote class and does not remember the
// opener, so both characters must be doubled inside the payload. Outer form:
// apostrophe-bearing payloads use single quotes (Excel-style sheet names);
// everything else keeps the historical double-quote emission.
function quoteFormulaString(text: string): string {
  const escaped = text.replace(/'/g, "''").replace(/"/g, '""');
  if (text.indexOf("'") >= 0) {
    return "'" + escaped + "'";
  }
  return '"' + escaped + '"';
}

// Bend Nats are integers in 0..2^48-1 and emitted additions throw above that.
// Clamping every Nat passed to the kernel to ROW_LIMIT (2^47-1) keeps all
// kernel sums within range; rows above ROW_LIMIT (or calls whose row offset
// exceeds ROW_LIMIT) hand the kernel a clamped stand-in and reconstruct the
// real row with JS double arithmetic when the kernel moves it. When both a
// reference's row and the edit position or band edge exceed ROW_LIMIT, both
// clamp to ROW_LIMIT and compare equal inside the kernel.
const ROW_LIMIT = 140737488355327; // 2^47 - 1

const TOK_BANG: FormulaRefKernelTypes.Tok = { $: "Bang" };
const TOK_COLON: FormulaRefKernelTypes.Tok = { $: "Colon" };
const TOK_SIGN: FormulaRefKernelTypes.Tok = { $: "Sign" };
const TOK_OTHER: FormulaRefKernelTypes.Tok = { $: "Other" };
const KERNEL_NIL: FormulaRefKernelTypes.List<never> = { $: "Nil" };
const KERNEL_NONE: FormulaRefKernelTypes.Maybe<never> = { $: "None" };
const KERNEL_SAME: FormulaRefKernelTypes.Edit = { $: "Same" };

function clampNat(n: number): number {
  if (!(n > 0)) return 0;
  if (n > ROW_LIMIT) return ROW_LIMIT;
  return Math.trunc(n);
}

function makeEdit(at: number, offset: number): FormulaRefKernelTypes.Edit {
  if (offset > 0) return { $: "Insert", at: clampNat(at), by: clampNat(offset) };
  if (offset < 0) return { $: "Remove", at: clampNat(at), by: clampNat(-offset) };
  return KERNEL_SAME;
}

function makeShift(offset: number): FormulaRefKernelTypes.Shift {
  if (offset < 0) return { $: "Down", by: clampNat(-offset) };
  return { $: "Up", by: clampNat(offset) };
}

type OrigRowMap = { [index: number]: number };

function toKernelList(
  parseinfo: SocialCalc.FormulaParseToken[],
  bigDelta: boolean,
  movedto?: MovedToMap,
) {
  const tokentype = SocialCalc.Formula.TokenType;
  const token_op = tokentype.op;
  const token_coord = tokentype.coord;
  let tokList: FormulaRefKernelTypes.List<FormulaRefKernelTypes.Tok> = KERNEL_NIL;
  let refList: FormulaRefKernelTypes.List<FormulaRefKernelTypes.Ref> = KERNEL_NIL;
  let origRows: OrigRowMap | null = null;

  for (let i = parseinfo.length - 1; i >= 0; i--) {
    const token = parseinfo[i]!;
    const ttype = token.type;
    const ttext = token.text;
    let tok: FormulaRefKernelTypes.Tok;
    let to: FormulaRefKernelTypes.Maybe<FormulaRefKernelTypes.Spot> = KERNEL_NONE;

    if (ttype === token_coord) {
      const cr = FormulaRefRoot.coordToCr(ttext);
      const origRow = cr.row;
      const inRow = origRow > ROW_LIMIT ? ROW_LIMIT : origRow;
      let trackRow: number | undefined;
      if (movedto !== undefined) {
        const moved = movedto[FormulaRefRoot.crToCoord(cr.col, origRow)];
        if (moved) {
          const target = FormulaRefRoot.coordToCr(moved);
          const targetRow = target.row;
          const inTargetRow = clampNat(targetRow);
          if (targetRow !== inTargetRow) trackRow = targetRow;
          to = { $: "Some", value: { $: "Spot", col: target.col, row: inTargetRow } };
        }
      } else if (origRow > ROW_LIMIT || bigDelta) {
        trackRow = origRow;
      }
      if (trackRow !== undefined) {
        if (origRows === null) origRows = {};
        origRows[i] = trackRow;
      }
      tok = {
        $: "Cell",
        acol: ttext.charCodeAt(0) === 36,
        col: cr.col,
        arow: ttext.indexOf("$", 1) !== -1,
        row: inRow,
      };
    } else if (ttype === token_op) {
      tok = ttext === "!" ? TOK_BANG : ttext === ":" ? TOK_COLON : TOK_SIGN;
    } else {
      tok = TOK_OTHER;
    }

    if (movedto !== undefined) {
      refList = { $: "Con", head: { $: "Ref", tok, to }, tail: refList };
    } else {
      tokList = { $: "Con", head: tok, tail: tokList };
    }
  }

  return { tokList, refList, origRows };
}

function printKernelResult(
  parseinfo: SocialCalc.FormulaParseToken[],
  results: FormulaRefKernelTypes.List<
    FormulaRefKernelTypes.Tok | FormulaRefKernelTypes.Maybe<FormulaRefKernelTypes.Tok>
  >,
  origRows: OrigRowMap | null,
  rowDelta: number,
): string {
  const scf = SocialCalc.Formula;
  const tokentype = scf.TokenType;
  const token_op = tokentype.op;
  const token_string = tokentype.string;
  const tokenOpExpansion = scf.TokenOpExpansion;
  const letters = FormulaRefRoot.letters;

  let out = "";
  let cur = results;
  for (let i = 0; cur.$ === "Con"; i++, cur = cur.tail) {
    const item = cur.head;
    const tok = item.$ === "Some" ? item.value : item;
    if (tok.$ === "Cell") {
      let outRow = tok.row;
      if (origRows !== null) {
        const origRow = origRows[i];
        if (origRow !== undefined) {
          const inRow = clampNat(origRow);
          outRow = tok.row === inRow ? origRow : origRow + rowDelta;
        }
      }
      if (tok.acol) out += "$";
      // Fast-path A..Z via letters[] avoids rcColname's String.fromCharCode
      // overhead per cell, keeping OffsetFormulaCoords (band) under 1.5x.
      out += letters[tok.col - 1] || FormulaRefRoot.rcColname(tok.col);
      if (tok.arow) out += "$";
      out += outRow;
    } else if (tok.$ === "Dead") {
      out += "#REF!";
    } else {
      const orig = parseinfo[i]!;
      const ttype = orig.type;
      const ttext = orig.text;
      if (ttype === token_string) {
        out += quoteFormulaString(ttext);
      } else if (ttype === token_op) {
        out += tokenOpExpansion[ttext] || ttext;
      } else {
        out += ttext;
      }
    }
  }

  return out;
}

FormulaRefRoot.OffsetFormulaCoords = function (
  formula: string,
  coloffset: number,
  rowoffset: number,
  band?: { startCol?: number; endCol?: number; startRow?: number; endRow?: number },
): string {
  const parseinfo = SocialCalc.Formula.ParseFormulaIntoTokens(formula);
  const { tokList, origRows } = toKernelList(parseinfo, Math.abs(rowoffset) > ROW_LIMIT);
  let kBand: FormulaRefKernelTypes.Maybe<FormulaRefKernelTypes.Band> = KERNEL_NONE;
  if (band) {
    const hasCol = band.startCol != null && band.endCol != null;
    const hasRow = band.startRow != null && band.endRow != null;
    kBand = {
      $: "Some",
      value: {
        $: "Band",
        left: hasCol ? clampNat(band.startCol!) : 0,
        right: hasCol ? clampNat(band.endCol!) : ROW_LIMIT,
        top: hasRow ? clampNat(band.startRow!) : 0,
        bottom: hasRow ? clampNat(band.endRow!) : ROW_LIMIT,
      },
    };
  }
  const result = FormulaRefKernel.offset(
    tokList,
    makeShift(coloffset),
    makeShift(rowoffset),
    kBand,
  );
  return printKernelResult(parseinfo, result, origRows, rowoffset);
};

FormulaRefRoot.AdjustFormulaCoords = function (
  formula: string,
  col: number,
  coloffset: number,
  row: number,
  rowoffset: number,
): string {
  const parseinfo = SocialCalc.Formula.ParseFormulaIntoTokens(formula);
  const { tokList, origRows } = toKernelList(parseinfo, Math.abs(rowoffset) > ROW_LIMIT);
  const result = FormulaRefKernel.adjust(
    tokList,
    makeEdit(col, coloffset),
    makeEdit(row, rowoffset),
  );
  return printKernelResult(parseinfo, result, origRows, rowoffset);
};

FormulaRefRoot.ReplaceFormulaCoords = function (formula: string, movedto: MovedToMap): string {
  const parseinfo = SocialCalc.Formula.ParseFormulaIntoTokens(formula);
  const { refList, origRows } = toKernelList(parseinfo, false, movedto);
  const result = FormulaRefKernel.replace(refList);
  return printKernelResult(parseinfo, result, origRows, 0);
};

// LemmaScript invariants (workbook rename/delete rewrite):
// - SHEETNAME_MATCH: only a NAME/STRING token immediately followed by the
//   `!` operator is treated as a sheet-name reference; bare names/strings
//   elsewhere in the formula (function args, string literals) are untouched.
// - RENAME_PRESERVES_REF: matching sheet-name token is replaced by the new
//   name (quoted only when it is not a valid bare identifier); the `!` and
//   the coord/range that follows are left completely alone.
// - DELETE_TO_REF: on delete (newSheetName === null) the whole qualified
//   reference — sheet-name token, `!`, first coord, and (if the sheet
//   qualifier is sticky through `:`) the second coord of a range — collapses
//   to a single `#REF!` token, matching AdjustFormulaCoords' delete-band
//   #REF! policy.
// - Comparison uses the caller-supplied `normalize` (matches
//   SocialCalc.Formula.NormalizeSheetName, which may be host-overridden via
//   SocialCalc.Callbacks.NormalizeSheetName) so rewrite matching stays in
//   sync with SheetCache lookups.
// Sheet names that would be ambiguous as bare NAME tokens must be quoted
// rather than emitted verbatim:
// - coord-shaped ($A1, B$2, ...): would re-parse as a cell reference.
// - bare 1-2 letter alpha-only (B, ab, ...): Formula.LookupName's
//   `/^[a-zA-Z][a-zA-Z]?$/` fallback (formula1.ts) treats an UNRESOLVED
//   bare name of that shape as a whole-column reference, not text, so
//   `OperandAsSheetName` would never see it as a sheet name at all.
function isBareIdentifierSheetName(name: string): boolean {
  return (
    /^[A-Za-z_][A-Za-z0-9_.]*$/.test(name) &&
    !/^\$?[A-Za-z]{1,2}\$?[1-9]\d*$/i.test(name) &&
    !/^[A-Za-z]{1,2}$/.test(name)
  );
}

FormulaRefRoot.RewriteSheetNameInFormula = function (
  formula: string,
  oldSheetName: string,
  newSheetName: string | null,
  normalize: (name: string) => string,
): string {
  const scf = SocialCalc.Formula;
  const tokentype = scf.TokenType;
  const token_op = tokentype.op;
  const token_string = tokentype.string;
  const token_name = tokentype.name;
  const tokenOpExpansion = scf.TokenOpExpansion;

  const parseinfo = scf.ParseFormulaIntoTokens(formula);
  const normalizedOld = normalize(oldSheetName);
  let updatedformula = "";
  let matched = false;
  let i = 0;

  while (i < parseinfo.length) {
    const ttype = parseinfo[i]!.type;
    const ttext = parseinfo[i]!.text;
    const isNameLike = ttype === token_name || ttype === token_string;
    const next = parseinfo[i + 1];
    const followedByBang = next != null && next.type === token_op && next.text === "!";

    if (isNameLike && followedByBang && normalize(ttext) === normalizedOld) {
      matched = true;
      if (newSheetName === null) {
        // Delete: collapse sheet-name!coord(:coord) into a single #REF!.
        let j = i + 2; // skip name token + "!"
        if (parseinfo[j] && parseinfo[j]!.type === tokentype.coord) {
          j += 1;
          if (
            parseinfo[j] &&
            parseinfo[j]!.type === token_op &&
            parseinfo[j]!.text === ":" &&
            parseinfo[j + 1] &&
            parseinfo[j + 1]!.type === tokentype.coord
          ) {
            j += 2;
          }
        }
        updatedformula += "#REF!";
        i = j;
        continue;
      }
      updatedformula += isBareIdentifierSheetName(newSheetName)
        ? newSheetName
        : quoteFormulaString(newSheetName);
      i += 1;
      continue;
    }

    if (ttype === token_string) {
      updatedformula += quoteFormulaString(ttext);
    } else if (ttype === token_op) {
      updatedformula += tokenOpExpansion[ttext] || ttext;
    } else {
      updatedformula += ttext;
    }
    i += 1;
  }

  // No sheet-qualified reference to oldSheetName was found: return the
  // ORIGINAL string verbatim rather than a token-reconstructed formula.
  // Token reconstruction re-serializes every NAME/STRING token (the
  // tokenizer already uppercases bare identifiers at parse time — see
  // formula-parse.ts's `str.toUpperCase()` name-token push), so applying
  // it unconditionally would silently reformat formulas that never
  // referenced the affected sheet (e.g. "=A1+Beta" -> "=A1+BETA" merely
  // because a DIFFERENT sheet in the workbook was renamed/deleted).
  return matched ? updatedformula : formula;
};
