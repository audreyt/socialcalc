// Seeded differential tests guarding OffsetFormulaCoords, AdjustFormulaCoords,
// and ReplaceFormulaCoords against the pinned 3.0.8 oracle, plus fixed cases
// for band-scoped offsets and rows >= 2^48 that 3.0.8 cannot judge.
import { describe, expect, test } from "vite-plus/test";

import { loadPair } from "../helpers/differential";

function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLS = ["A", "B", "C", "Y", "Z", "AA", "AB", "ZY", "ZZ"] as const;
const ROWS = [1, 2, 5, 10, 65535, 65536, 65537] as const;
const SHEETS = ["Sheet1", "S2", "'Sheet 2'", "'O''Brien'", '"Data Sheet"'] as const;
const STRINGS = ['"A1"', '"$Z$1:AA10"', '"Sheet1!B2"', '"a""b"', "'O''Brien'"] as const;
const NAMES = ["TAX", "RATE_1", "TOTAL"] as const;
const FUNCS = ["SUM", "IF", "INDEX", "CONCATENATE", "MAX"] as const;
const BIN_OPS = ["+", "-", "*", "/", "^", "&", "=", "<>", "<", "<=", ">", ">="] as const;

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)]!;
}

function genCell(rng: () => number): string {
  const cAbs = rng() < 0.5 ? "$" : "";
  const rAbs = rng() < 0.5 ? "$" : "";
  return `${cAbs}${pick(rng, COLS)}${rAbs}${pick(rng, ROWS)}`;
}

function genAtom(rng: () => number): string {
  const k = Math.floor(rng() * 10);
  if (k < 3) return genCell(rng);
  if (k === 3) return `${genCell(rng)}:${genCell(rng)}`;
  if (k === 4) return `${pick(rng, SHEETS)}!${genCell(rng)}`;
  if (k === 5) return `${pick(rng, SHEETS)}!${genCell(rng)}:${genCell(rng)}`;
  if (k === 6) return pick(rng, STRINGS);
  if (k === 7) return pick(rng, NAMES);
  if (k === 8) return String(pick(rng, ROWS));
  const fn = pick(rng, FUNCS);
  const argc = 1 + Math.floor(rng() * 3);
  const args: string[] = [];
  for (let i = 0; i < argc; i++) args.push(genTerm(rng, 1));
  return `${fn}(${args.join(",")})`;
}

function genTerm(rng: () => number, depth: number): string {
  const atom = depth > 0 && rng() < 0.25 ? `(${genTerm(rng, depth - 1)})` : genAtom(rng);
  const r = rng();
  if (r < 0.12) return `-${atom}`;
  if (r < 0.2) return `+${atom}`;
  if (r < 0.28) return `${atom}%`;
  return atom;
}

function genFormula(rng: () => number): string {
  const parts = 1 + Math.floor(rng() * 4);
  let out = genTerm(rng, 2);
  for (let i = 1; i < parts; i++) {
    out += pick(rng, BIN_OPS) + genTerm(rng, 1);
  }
  return out;
}

function failDiff(fn: string, formula: string, args: string, cand: string, orac: string): void {
  expect(
    cand,
    `${fn}(${JSON.stringify(formula)}, ${args}) mismatch\n  candidate: ${JSON.stringify(cand)}\n  oracle:    ${JSON.stringify(orac)}`,
  ).toBe(orac);
}

const CORPUS_SIZE = 1000;
const OFFSETS = [-5, -2, -1, 0, 1, 2, 5, 25] as const;
const AXES = [1, 2, 26, 27, 701, 702] as const;
const ROW_AXES = [1, 2, 5, 10, 65535, 65536] as const;

describe("seeded differential parity against oracle 3.0.8", () => {
  test("OffsetFormulaCoords (without band) matches oracle over generated corpus", async () => {
    const { candidate, oracle } = await loadPair();
    const rng = makeRng(0x50c1a1c1);
    let sawRef = 0;
    let sawMoved = 0;
    let sawUntouchedQualified = 0;

    for (let i = 0; i < CORPUS_SIZE; i++) {
      const formula = genFormula(rng);
      const colOff = pick(rng, OFFSETS);
      const rowOff = pick(rng, OFFSETS);
      const cand = candidate.OffsetFormulaCoords(formula, colOff, rowOff);
      const orac = oracle.OffsetFormulaCoords(formula, colOff, rowOff);
      if (cand !== orac)
        failDiff("OffsetFormulaCoords", formula, `${colOff}, ${rowOff}`, cand, orac);

      const base = candidate.OffsetFormulaCoords(formula, 0, 0);
      if (cand.includes("#REF!")) sawRef++;
      if (cand !== base && !cand.includes("#REF!")) sawMoved++;
      const qualAbs = base.match(/!\$[A-Z]{1,2}\$\d+/);
      if ((colOff !== 0 || rowOff !== 0) && qualAbs && cand.includes(qualAbs[0])) {
        sawUntouchedQualified++;
      }
    }

    expect(sawRef).toBeGreaterThan(0);
    expect(sawMoved).toBeGreaterThan(0);
    expect(sawUntouchedQualified).toBeGreaterThan(0);
  });

  test("AdjustFormulaCoords (one axis, both axes, insert/delete) matches oracle", async () => {
    const { candidate, oracle } = await loadPair();
    const rng = makeRng(0x50c1a1c2);
    let sawRef = 0;
    let sawMoved = 0;
    let sawUntouchedQualified = 0;

    for (let i = 0; i < CORPUS_SIZE; i++) {
      const formula = genFormula(rng);
      const mode = i % 3; // 0: col only, 1: row only, 2: both axes
      const col = pick(rng, AXES);
      const row = pick(rng, ROW_AXES);
      const colOff = mode === 1 ? 0 : pick(rng, OFFSETS);
      const rowOff = mode === 0 ? 0 : pick(rng, OFFSETS);
      const cand = candidate.AdjustFormulaCoords(formula, col, colOff, row, rowOff);
      const orac = oracle.AdjustFormulaCoords(formula, col, colOff, row, rowOff);
      if (cand !== orac) {
        failDiff(
          "AdjustFormulaCoords",
          formula,
          `${col}, ${colOff}, ${row}, ${rowOff}`,
          cand,
          orac,
        );
      }

      const base = candidate.AdjustFormulaCoords(formula, 1, 0, 1, 0);
      if (cand.includes("#REF!")) sawRef++;
      if (cand !== base && !cand.includes("#REF!")) sawMoved++;
      const qual = base.match(/!(?:\$?[A-Z]{1,2}\$?\d+)(?::\$?[A-Z]{1,2}\$?\d+)?/);
      if ((colOff !== 0 || rowOff !== 0) && qual && cand.includes(qual[0])) {
        const unqual = qual[0].slice(1);
        if (candidate.AdjustFormulaCoords(unqual, col, colOff, row, rowOff) !== unqual) {
          sawUntouchedQualified++;
        }
      }
    }

    expect(sawRef).toBeGreaterThan(0);
    expect(sawMoved).toBeGreaterThan(0);
    expect(sawUntouchedQualified).toBeGreaterThan(0);
  });

  test("ReplaceFormulaCoords matches oracle over generated corpus", async () => {
    const { candidate, oracle } = await loadPair();
    const rng = makeRng(0x50c1a1c3);
    let sawMoved = 0;
    let sawUntouchedQualified = 0;
    let sawAbsPreserved = 0;

    for (let i = 0; i < CORPUS_SIZE; i++) {
      const formula = genFormula(rng);
      const movedto: Record<string, string> = {};
      const entries = 1 + Math.floor(rng() * 5);
      for (let j = 0; j < entries; j++) {
        const from = `${pick(rng, COLS)}${pick(rng, ROWS)}`;
        const to = `${pick(rng, COLS)}${pick(rng, ROWS)}`;
        if (from !== to) movedto[from] = to;
      }
      const cand = candidate.ReplaceFormulaCoords(formula, movedto);
      const orac = oracle.ReplaceFormulaCoords(formula, movedto);
      if (cand !== orac) {
        failDiff("ReplaceFormulaCoords", formula, JSON.stringify(movedto), cand, orac);
      }

      const base = candidate.ReplaceFormulaCoords(formula, {});
      if (cand !== base) sawMoved++;
      if (cand !== base && /\$\d+/.test(cand) && /\$\d+/.test(base)) sawAbsPreserved++;
      const qual = base.match(/!(\$?[A-Z]{1,2}\$?\d+)/);
      if (qual && cand.includes(qual[0])) {
        const plain = qual[1]!.replace(/\$/g, "");
        if (movedto[plain]) sawUntouchedQualified++;
      }
    }

    expect(sawMoved).toBeGreaterThan(0);
    expect(sawUntouchedQualified).toBeGreaterThan(0);
    expect(sawAbsPreserved).toBeGreaterThan(0);
  });
});

describe("fixed cases beyond oracle 3.0.8", () => {
  test("OffsetFormulaCoords band: inside, outside on each axis, qualified, one-sided", async () => {
    const { candidate } = await loadPair();
    const box = { startCol: 2, endCol: 4, startRow: 2, endRow: 5 };

    expect(candidate.OffsetFormulaCoords("B2+$B2+B$2+$B$2", 1, 2, box)).toBe("C4+$B4+C$2+$B$2");
    expect(candidate.OffsetFormulaCoords("A3+E3+C3", 1, 2, box)).toBe("A3+E3+D5");
    expect(candidate.OffsetFormulaCoords("C1+C6+C3", 1, 2, box)).toBe("C1+C6+D5");
    expect(candidate.OffsetFormulaCoords("Sheet1!B2:C3+B2", 1, 2, box)).toBe("SHEET1!B2:C3+C4");
    expect(candidate.OffsetFormulaCoords("A1+Z3+ZZ5", 0, 2, { startRow: 2, endRow: 4 })).toBe(
      "A1+Z5+ZZ5",
    );
    expect(candidate.OffsetFormulaCoords("A1+B100+D100", 1, 1, { startCol: 2, endCol: 3 })).toBe(
      "A1+C101+D100",
    );
    expect(candidate.OffsetFormulaCoords("A1+B2", 1, 1, { startCol: 2 })).toBe("B2+C3");
    expect(candidate.OffsetFormulaCoords("Sheet1!A1+B1", 1, 1, {})).toBe("SHEET1!A1+C2");
    expect(
      candidate.OffsetFormulaCoords("A1+C1", 1, 0, {
        startCol: -2,
        endCol: 2,
        startRow: 0,
        endRow: 5,
      }),
    ).toBe("B1+C1");
    expect(candidate.OffsetFormulaCoords("A1", 1, 0, { startCol: -2, endCol: -1 })).toBe("A1");
    expect(candidate.AdjustFormulaCoords("A1+B2", 0, 1, -2, 1)).toBe("B2+C3");
    expect(candidate.AdjustFormulaCoords("A1+B2", -1, -1, 1, 0)).toBe("#REF!+A2");
  });

  test("rows at 2^48, 2^53, and 1e21 under insert, delete, offset, and replace", async () => {
    const { candidate } = await loadPair();
    const r48 = "281474976710656";
    const r53 = "9007199254740992";
    const r21 = "1000000000000000000000";

    expect(candidate.AdjustFormulaCoords(`A${r48}`, 1, 0, 1, 1)).toBe("A281474976710657");
    expect(candidate.AdjustFormulaCoords(`A${r48}`, 1, 0, 1, -1)).toBe("A281474976710655");
    expect(candidate.AdjustFormulaCoords(`A${r48}`, 1, 0, 281474976710656, -1)).toBe("#REF!");
    expect(candidate.OffsetFormulaCoords(`A${r48}`, 1, 5)).toBe("B281474976710661");
    expect(candidate.OffsetFormulaCoords(`A1+B${r48}+C$${r48}`, 1, 5)).toBe(
      "B6+C281474976710661+D$281474976710656",
    );
    expect(candidate.OffsetFormulaCoords("A10+B$10", 0, 281474976710655)).toBe(
      "A281474976710665+B$10",
    );
    expect(candidate.AdjustFormulaCoords("A10+B5", 1, 0, 8, 281474976710655)).toBe(
      "A281474976710665+B5",
    );
    expect(candidate.ReplaceFormulaCoords("$A$1+B2", { A1: `C${r48}` })).toBe(
      "$C$281474976710656+B2",
    );

    expect(candidate.AdjustFormulaCoords(`A${r53}`, 1, 0, 1, 2)).toBe("A9007199254740994");
    expect(candidate.AdjustFormulaCoords(`A${r53}`, 1, 0, 1, -1)).toBe("A9007199254740991");
    expect(candidate.AdjustFormulaCoords(`A${r53}`, 1, 0, 9007199254740992, -2)).toBe("#REF!");
    expect(candidate.OffsetFormulaCoords(`A${r53}`, 0, 2)).toBe("A9007199254740994");

    expect(candidate.AdjustFormulaCoords(`A${r21}`, 1, 0, 1, 1)).toBe("A1e+21");
    expect(candidate.AdjustFormulaCoords(`A${r21}`, 1, 0, 1, -1)).toBe("A1e+21");
    expect(candidate.AdjustFormulaCoords(`A${r21}`, 1, 0, 1e21, -1e20)).toBe("#REF!");
    expect(candidate.OffsetFormulaCoords(`A${r21}`, 1, 5)).toBe("B1e+21");
  });

  test("50,000-reference formula survives Offset, Adjust, and Replace without stack overflow", async () => {
    const { candidate } = await loadPair();
    const count = 50000;
    const refs: string[] = [];
    for (let i = 0; i < count; i++) refs.push(`A${i + 1}`);
    const formula = refs.join("+");

    const offsetParts = candidate.OffsetFormulaCoords(formula, 1, 2).split("+");
    expect(offsetParts).toHaveLength(count);
    expect(offsetParts[0]).toBe("B3");
    expect(offsetParts[count - 1]).toBe("B50002");

    const adjustParts = candidate.AdjustFormulaCoords(formula, 1, 1, 2, -1).split("+");
    expect(adjustParts).toHaveLength(count);
    expect(adjustParts[0]).toBe("B1");
    expect(adjustParts[1]).toBe("#REF!");
    expect(adjustParts[count - 1]).toBe("B49999");

    const replaceParts = candidate
      .ReplaceFormulaCoords(formula, { A1: "Z10", A50000: "AA99999" })
      .split("+");
    expect(replaceParts).toHaveLength(count);
    expect(replaceParts[0]).toBe("Z10");
    expect(replaceParts[1]).toBe("A2");
    expect(replaceParts[count - 1]).toBe("AA99999");
  });
});
