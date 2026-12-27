import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { describe, expect, test } from "vite-plus/test";

import { loadSocialCalc, recalcSheet, scheduleCommands } from "./helpers/socialcalc";

const root = fileURLToPath(new URL("..", import.meta.url));

function loadKernel(): WorkdayKernelApi {
  const src = readFileSync(join(root, "js/workday-kernel.generated.js"), "utf8");
  return vm.runInNewContext(`${src}\nWorkdayKernel;`) as WorkdayKernelApi;
}

function toList(values: number[]): WorkdayKernelTypes.List<number> {
  let list: WorkdayKernelTypes.List<number> = { $: "Nil" };
  for (let i = values.length - 1; i >= 0; i--) {
    list = { $: "Con", head: values[i]!, tail: list };
  }
  return list;
}

function refIsoDow(serial: number): number {
  const sundayDow = (((Math.floor(serial) + 6) % 7) + 7) % 7;
  return (sundayDow + 6) % 7;
}

function refIsWorking(serial: number, mask: number, holidaySet: Set<number>): boolean {
  const dow = refIsoDow(serial);
  if (((mask >> dow) & 1) === 1) return false;
  return !holidaySet.has(serial);
}

function refWorkday(start: number, days: number, mask: number, holidaySet: Set<number>): number {
  if (days === 0) return start;
  const dir = days > 0 ? 1 : -1;
  let remaining = Math.abs(days);
  let cur = start;
  while (remaining > 0) {
    cur += dir;
    if (refIsWorking(cur, mask, holidaySet)) remaining--;
  }
  return cur;
}

function refNetworkdays(start: number, end: number, mask: number, holidaySet: Set<number>): number {
  const dir = start <= end ? 1 : -1;
  const lo = Math.min(start, end);
  const hi = Math.max(start, end);
  let count = 0;
  for (let d = lo; d <= hi; d++) {
    if (refIsWorking(d, mask, holidaySet)) count++;
  }
  return dir * count;
}

// Deterministic xorshift32 PRNG for reproducible differential runs.
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 0x100000000;
  };
}

function evalDirect(
  SC: any,
  fname: string,
  args: Array<{ type: string; value: number | string }>,
): { type: string; value: number } {
  const sheet = new SC.Sheet();
  const operand: Array<{ type: string; value: number }> = [];
  // foperand is a LIFO stack: push arguments in reverse order so first arg pops first.
  const foperand = args.slice().reverse();
  SC.Formula.WorkdayNetworkdaysFunctions(fname, operand, foperand, sheet);
  return operand[0]!;
}

describe("WorkdayKernel direct contract", () => {
  test("exposes exactly the declared public exports and handles codes/masks/working days", () => {
    const K = loadKernel();
    expect(Object.keys(K).sort()).toEqual([
      "decode_weekend_code",
      "is_legal_mask",
      "is_working_day",
      "networkdays_count",
      "workday_step",
    ]);

    const expectedCodes: Array<[number, number]> = [
      [1, 96],
      [2, 65],
      [3, 3],
      [4, 6],
      [5, 12],
      [6, 24],
      [7, 48],
      [11, 64],
      [12, 1],
      [13, 2],
      [14, 4],
      [15, 8],
      [16, 16],
      [17, 32],
    ];
    for (const [code, mask] of expectedCodes) {
      expect(K.decode_weekend_code(code)).toEqual({ $: "Some", value: mask });
    }
    for (const bad of [0, 8, 9, 10, 18, 999]) {
      expect(K.decode_weekend_code(bad)).toEqual({ $: "None" });
    }

    expect(K.is_legal_mask(0)).toBe(true);
    expect(K.is_legal_mask(96)).toBe(true);
    expect(K.is_legal_mask(126)).toBe(true);
    expect(K.is_legal_mask(127)).toBe(false);
    expect(K.is_legal_mask(128)).toBe(false);
    expect(K.is_legal_mask(999)).toBe(false);

    // 0=Sat, 1=Sun, 2=Mon..6=Fri under default Sat/Sun mask 96.
    expect(K.is_working_day(0, 96, toList([]))).toBe(false);
    expect(K.is_working_day(1, 96, toList([]))).toBe(false);
    expect(K.is_working_day(2, 96, toList([]))).toBe(true);
    expect(K.is_working_day(6, 96, toList([]))).toBe(true);
    expect(K.is_working_day(3, 96, toList([5, 3, 3]))).toBe(false);
    expect(K.is_working_day(4, 96, toList([5, 3, 3]))).toBe(true);
    expect(K.is_working_day(2, 127, toList([]))).toBe(false);

    // Illegal masks and backward underflow return None.
    expect(K.workday_step(10, 1, { $: "Forward" }, 127, toList([]))).toEqual({ $: "None" });
    expect(K.workday_step(0, 1, { $: "Backward" }, 96, toList([]))).toEqual({ $: "None" });
    expect(K.workday_step(2, 1, { $: "Backward" }, 96, toList([]))).toEqual({ $: "None" });
    expect(K.networkdays_count(1, 10, 127, toList([]))).toEqual({ $: "None" });

    // count=0 returns start unchanged even on a weekend.
    expect(K.workday_step(0, 0, { $: "Forward" }, 96, toList([]))).toEqual({ $: "Some", value: 0 });
    expect(K.workday_step(0, 0, { $: "Backward" }, 96, toList([]))).toEqual({
      $: "Some",
      value: 0,
    });

    // mask=126 (only Monday working): holiday on next Monday forces a full extra week.
    expect(K.workday_step(2, 1, { $: "Forward" }, 126, toList([9]))).toEqual({
      $: "Some",
      value: 16,
    });
  });

  test("5,000 randomized differential cases match independent reference stepping", () => {
    const K = loadKernel();
    const rand = makeRng(0x20261227);
    const legalCodes = [1, 2, 3, 4, 5, 6, 7, 11, 12, 13, 14, 15, 16, 17];

    for (let i = 0; i < 5000; i++) {
      const mask =
        i % 3 === 0
          ? (
              K.decode_weekend_code(legalCodes[Math.floor(rand() * legalCodes.length)]!) as {
                $: "Some";
                value: number;
              }
            ).value
          : Math.floor(rand() * 127);
      const start = 500 + Math.floor(rand() * 2000);
      const span = Math.floor(rand() * 80) - 40;
      const holidayCount = Math.floor(rand() * 12);
      const rawHolidays: number[] = [];
      for (let h = 0; h < holidayCount; h++) {
        rawHolidays.push(start + Math.floor(rand() * 120) - 60);
      }
      const holidaySet = new Set(rawHolidays);
      const holidayList = toList(rawHolidays);

      expect(K.is_working_day(start, mask, holidayList)).toBe(
        refIsWorking(start, mask, holidaySet),
      );

      const dir: WorkdayKernelTypes.Dir = span < 0 ? { $: "Backward" } : { $: "Forward" };
      const stepped = K.workday_step(start, Math.abs(span), dir, mask, holidayList);
      expect(stepped).toEqual({
        $: "Some",
        value: refWorkday(start, span, mask, holidaySet),
      });

      const end = start + Math.floor(rand() * 120) - 60;
      const counted = K.networkdays_count(start, end, mask, holidayList);
      const refCount = refNetworkdays(start, end, mask, holidaySet);
      expect(counted).toEqual({
        $: "Some",
        value: {
          $: "NetDays",
          neg: start > end,
          count: Math.abs(refCount),
        },
      });
    }
  });

  test("50,000-day spans and 50,000-holiday list run without stack overflow", () => {
    const K = loadKernel();
    const bigHolidays = Array.from({ length: 50000 }, (_, i) => 200000 + i);
    expect(K.is_working_day(249999, 0, toList(bigHolidays))).toBe(false);
    expect(K.is_working_day(250000, 0, toList(bigHolidays))).toBe(true);

    // 50,000 working days under Sat/Sun mask 96 = 10,000 full 7-day weeks = 70,000 calendar days.
    expect(K.workday_step(2, 50000, { $: "Forward" }, 96, toList([]))).toEqual({
      $: "Some",
      value: 70002,
    });
    expect(K.workday_step(70002, 50000, { $: "Backward" }, 96, toList([]))).toEqual({
      $: "Some",
      value: 2,
    });

    // 50,000-day calendar span forward and reversed: 7142 weeks (35,710) + 7 days (5) = 35,715.
    expect(K.networkdays_count(2, 50002, 96, toList([]))).toEqual({
      $: "Some",
      value: { $: "NetDays", neg: false, count: 35715 },
    });
    expect(K.networkdays_count(50002, 2, 96, toList([]))).toEqual({
      $: "Some",
      value: { $: "NetDays", neg: true, count: 35715 },
    });
  });
});

describe("js/formula1.ts WorkdayKernel host guards and negative-serial shifting", () => {
  test("DecodeWeekendArgument rejects out-of-range, negative, NaN, Infinity, and illegal codes", async () => {
    const SC = await loadSocialCalc();
    const decode = SC.Formula.DecodeWeekendArgument;

    expect(decode(-1, "n")).toEqual({ mask: 0, errortype: "e#NUM!" });
    expect(decode(18, "n")).toEqual({ mask: 0, errortype: "e#NUM!" });
    expect(decode(Number.NaN, "n")).toEqual({ mask: 0, errortype: "e#NUM!" });
    expect(decode(Number.POSITIVE_INFINITY, "n")).toEqual({ mask: 0, errortype: "e#NUM!" });
    expect(decode(0, "n")).toEqual({ mask: 0, errortype: "e#NUM!" });
    expect(decode(9, "n")).toEqual({ mask: 0, errortype: "e#NUM!" });
    expect(decode(1, "n")).toEqual({ mask: 96, errortype: "" });
    expect(decode(11.9, "n")).toEqual({ mask: 64, errortype: "" });
    expect(decode("0000000", "t")).toEqual({ mask: 0, errortype: "" });
    expect(decode("1111111", "t")).toEqual({ mask: 0, errortype: "e#VALUE!" });
  });

  test("negative serials, cross-zero spans, zero days, and holiday filtering match reference", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await scheduleCommands(
      SC,
      sheet,
      [
        "set H1 value n -99",
        "set H2 value n 100",
        "set H3 value n -50",
        "set H4 value n 5000",
        "set W1 formula WORKDAY(0,-1)",
        "set W2 formula WORKDAY(1,-5)",
        "set W3 formula WORKDAY(-100,1,H1:H2)",
        "set W4 formula WORKDAY(-100,0,H1:H2)",
        "set W5 formula WORKDAY(10,-5,H1:H4)",
        "set N1 formula NETWORKDAYS(-5,5,H1:H4)",
        "set N2 formula NETWORKDAYS(5,-5,H1:H4)",
        "set N3 formula NETWORKDAYS(-5,5)",
        "set N4 formula NETWORKDAYS(10,20,H1:H4)",
      ],
      true,
      4000,
    );
    await recalcSheet(SC, sheet, 4000);
    const getDV = (coord: string) =>
      (sheet.GetAssuredCell(coord) as { datavalue: number }).datavalue;
    const hSet = new Set([-99, 100, -50, 5000]);

    expect(getDV("W1")).toBe(refWorkday(0, -1, 96, new Set()));
    expect(getDV("W2")).toBe(refWorkday(1, -5, 96, new Set()));
    expect(getDV("W3")).toBe(refWorkday(-100, 1, 96, new Set([-99, 100])));
    expect(getDV("W4")).toBe(-100);
    expect(getDV("W5")).toBe(refWorkday(10, -5, 96, hSet));
    expect(getDV("N1")).toBe(refNetworkdays(-5, 5, 96, hSet));
    expect(getDV("N2")).toBe(refNetworkdays(5, -5, 96, hSet));
    expect(getDV("N3")).toBe(refNetworkdays(-5, 5, 96, new Set()));
    expect(getDV("N4")).toBe(refNetworkdays(10, 20, 96, hSet));
  });

  test("non-finite operands and Nat-limit overflows return #NUM!", async () => {
    const SC = await loadSocialCalc();
    const natLimit = 140737488355327; // 2^47 - 1

    expect(
      evalDirect(SC, "WORKDAY", [
        { type: "n", value: Number.NaN },
        { type: "n", value: 1 },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "WORKDAY", [
        { type: "n", value: 10 },
        { type: "n", value: Number.POSITIVE_INFINITY },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "WORKDAY", [
        { type: "n", value: natLimit },
        { type: "n", value: 10 },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "WORKDAY", [
        { type: "n", value: -1e17 },
        { type: "n", value: -1 },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "WORKDAY", [
        { type: "n", value: -9007199254740992 },
        { type: "n", value: 1 },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "WORKDAY", [
        { type: "n", value: -1e16 },
        { type: "n", value: 1 },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "NETWORKDAYS", [
        { type: "n", value: 0 },
        { type: "n", value: natLimit + 1 },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "NETWORKDAYS", [
        { type: "n", value: -1e17 },
        { type: "n", value: -1e17 },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "NETWORKDAYS", [
        { type: "n", value: -1e16 },
        { type: "n", value: 0 },
      ]).type,
    ).toBe("e#NUM!");
    expect(
      evalDirect(SC, "WORKDAY", [
        { type: "n", value: 100 },
        { type: "n", value: 50000 },
      ]),
    ).toEqual({
      type: "nd",
      value: refWorkday(100, 50000, 96, new Set()),
    });
  });
});
