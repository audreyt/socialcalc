// Behavioral boundary and fail-closed regression tests for
// js/socialcalcdatavalidation.ts. Added while onboarding the module into the
// Stryker release matrix so comparison-boundary off-by-one bugs (including
// notBetween `<` vs `<=` and `>` vs `>=`) and `ne`+NaN fail-open bugs cannot
// slip past the gate.

import { describe, expect, test } from "vite-plus/test";

import { loadSocialCalc, scheduleCommands } from "./helpers/socialcalc";

describe("DV.CompareOk boundary precision", () => {
  test("between is inclusive on both lower and upper endpoints", async () => {
    const SC = await loadSocialCalc();
    const { CompareOk } = SC.DataValidation;
    expect(CompareOk("between", 1, 1, 10)).toBe(true);
    expect(CompareOk("between", 10, 1, 10)).toBe(true);
    expect(CompareOk("between", 0, 1, 10)).toBe(false);
    expect(CompareOk("between", 11, 1, 10)).toBe(false);
  });

  test("notBetween is strictly outside both endpoints (rejects exact bounds)", async () => {
    const SC = await loadSocialCalc();
    const { CompareOk } = SC.DataValidation;
    expect(CompareOk("notBetween", 1, 1, 10)).toBe(false);
    expect(CompareOk("notBetween", 10, 1, 10)).toBe(false);
    expect(CompareOk("notBetween", 0, 1, 10)).toBe(true);
    expect(CompareOk("notBetween", 11, 1, 10)).toBe(true);
  });

  test("gt and lt are strict at the exact bound", async () => {
    const SC = await loadSocialCalc();
    const { CompareOk } = SC.DataValidation;
    expect(CompareOk("gt", 5, 5, 0)).toBe(false);
    expect(CompareOk("gt", 6, 5, 0)).toBe(true);
    expect(CompareOk("lt", 5, 5, 0)).toBe(false);
    expect(CompareOk("lt", 4, 5, 0)).toBe(true);
  });
});

describe("DV.DecodeRule, DV.IsBlank, and DV.ComputeOutcome fail-closed edges", () => {
  test("DecodeRule returns exact null for empty, null, undefined, malformed JSON, and missing kind", async () => {
    const SC = await loadSocialCalc();
    const { DecodeRule } = SC.DataValidation;
    expect(DecodeRule("")).toBeNull();
    expect(DecodeRule(null)).toBeNull();
    expect(DecodeRule(undefined)).toBeNull();
    expect(DecodeRule("{not-valid-json")).toBeNull();
    expect(DecodeRule(JSON.stringify({ op: "eq", bound1: 1 }))).toBeNull();
  });

  test("IsBlank matches only the exact empty string", async () => {
    const SC = await loadSocialCalc();
    const { IsBlank } = SC.DataValidation;
    expect(IsBlank("")).toBe(true);
    expect(IsBlank(" ")).toBe(false);
    expect(IsBlank("0")).toBe(false);
    expect(IsBlank("abc")).toBe(false);
  });

  test("ComputeOutcome rejects blank when allowBlank is false and check failed", async () => {
    const SC = await loadSocialCalc();
    const { ComputeOutcome } = SC.DataValidation;
    expect(ComputeOutcome(false, true, false, "reject")).toBe("reject");
    expect(ComputeOutcome(false, true, false, "warn")).toBe("warn");
    expect(ComputeOutcome(true, true, false, "reject")).toBe("pass");
  });
});

describe("DV.ResolveBound and DV.ResolveListValues edges", () => {
  test("ResolveBound rejects undefined, null, and NaN while accepting 0 and ISO date strings", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    const { ResolveBound } = SC.DataValidation;

    expect(ResolveBound(sheet, undefined)).toEqual({ value: 0, valid: false });
    expect(ResolveBound(sheet, null as unknown as undefined)).toEqual({ value: 0, valid: false });

    const nanBound = ResolveBound(sheet, Number.NaN);
    expect(nanBound.valid).toBe(false);
    expect(Number.isNaN(nanBound.value)).toBe(true);

    expect(ResolveBound(sheet, 0)).toEqual({ value: 0, valid: true });

    // DetermineValueType parses ISO dates into numeric Excel serials even
    // though Number("2024-01-01") is NaN.
    const dateBound = ResolveBound(sheet, "2024-01-01");
    expect(dateBound.valid).toBe(true);
    expect(Number.isFinite(dateBound.value)).toBe(true);
    expect(dateBound.value).toBeGreaterThan(45000);
  });

  test("ResolveListValues falls through to sourceRange when values is empty and keeps numeric 0", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await scheduleCommands(SC, sheet, ["set B1 value n 0", "set B2 text t ", "set B3 text t keep"]);
    const rule = {
      kind: "list",
      values: [],
      sourceRange: "B1:B4",
      allowBlank: false,
      mode: "reject",
    };
    expect(SC.DataValidation.ResolveListValues(sheet, rule)).toEqual(["0", "keep"]);
  });

  test("ResolveListValues handles a defined name whose definition lacks a leading '='", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    await scheduleCommands(SC, sheet, ["set C1 text t one", "set C2 text t two"]);
    sheet.names["BARERANGE"] = { name: "BARERANGE", definition: "C1:C2", desc: "" };
    const rule = { kind: "list", sourceRange: "BARERANGE", allowBlank: false, mode: "reject" };
    expect(SC.DataValidation.ResolveListValues(sheet, rule)).toEqual(["one", "two"]);
  });
});

describe("DV.RuleCheckPassed fails closed for op='ne' when bounds or inputs are invalid", () => {
  test("textLength 'ne' rejects when bound1 cannot be resolved (NaN !== bound must not pass)", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    const rule = {
      kind: "textLength",
      op: "ne",
      bound1: "not-a-number",
      allowBlank: false,
      mode: "reject",
    };
    expect(SC.DataValidation.RuleCheckPassed(sheet, rule, "hello")).toBe(false);
  });

  test("number 'ne' rejects non-numeric input, NaN numeric values, and invalid bound1", async () => {
    const SC = await loadSocialCalc();
    const sheet = new SC.Sheet();
    const rule = { kind: "number", op: "ne", bound1: 5, allowBlank: false, mode: "reject" };
    expect(SC.DataValidation.RuleCheckPassed(sheet, rule, "not-a-number")).toBe(false);

    const invalidBoundRule = {
      kind: "number",
      op: "ne",
      bound1: "not-a-number",
      allowBlank: false,
      mode: "reject",
    };
    expect(SC.DataValidation.RuleCheckPassed(sheet, invalidBoundRule, "10")).toBe(false);

    const original = SC.DetermineValueType;
    SC.DetermineValueType = () => ({ type: "n", value: "still-not-a-number" });
    try {
      expect(SC.DataValidation.RuleCheckPassed(sheet, rule, "whatever")).toBe(false);
    } finally {
      SC.DetermineValueType = original;
    }
  });
});

describe("validation messages and rule names", () => {
  test("rule kinds and modes keep the names stored in saved sheets", async () => {
    const SC = await loadSocialCalc();
    const DV = SC.DataValidation;
    expect([
      DV.RULE_LIST,
      DV.RULE_NUMBER,
      DV.RULE_DATE,
      DV.RULE_TEXT_LENGTH,
      DV.RULE_CUSTOM,
      DV.MODE_REJECT,
      DV.MODE_WARN,
    ]).toEqual(["list", "number", "date", "textLength", "custom", "reject", "warn"]);
  });

  test("control characters become single spaces", async () => {
    const SC = await loadSocialCalc();
    const bound = SC.DataValidation.BoundErrorMessage;
    expect(bound("a\u0001b\u001fc\u007fd\n\te")).toEqual({ text: "a b c d e", truncated: false });
    expect(bound("\u0000\u007f ")).toEqual({ text: "", truncated: false });
    expect(bound("a!~b")).toEqual({ text: "a!~b", truncated: false });
  });

  test("a message may have 200 characters, and a longer one ends in dots", async () => {
    const SC = await loadSocialCalc();
    const bound = SC.DataValidation.BoundErrorMessage;
    expect(bound("x".repeat(200))).toEqual({ text: "x".repeat(200), truncated: false });
    expect(bound("x".repeat(201))).toEqual({ text: "x".repeat(197) + "...", truncated: true });
  });

  test("a notice says whether its text comes from the sheet's author", async () => {
    const SC = await loadSocialCalc();
    const DV = SC.DataValidation;
    const rule = (errorMessage?: string) => ({
      kind: "number",
      allowBlank: true,
      mode: "reject",
      errorMessage,
    });
    expect(DV.FormatValidationNotice(rule("Use 1 to 9"))).toEqual({
      text: SC.Constants.s_dvAuthorMessagePrefix + "Use 1 to 9",
      authorText: "Use 1 to 9",
      isAuthorMessage: true,
      truncated: false,
    });
    for (const empty of [undefined, "", "\u0001\n"]) {
      expect(DV.FormatValidationNotice(rule(empty))).toEqual({
        text: SC.Constants.s_dvDefaultError,
        authorText: "",
        isAuthorMessage: false,
        truncated: false,
      });
      expect(DV.DefaultErrorMessage(rule(empty))).toBe(SC.Constants.s_dvDefaultError);
    }
    expect(DV.DefaultErrorMessage(rule("Use\n1 to 9"))).toBe("Use 1 to 9");
  });
});
