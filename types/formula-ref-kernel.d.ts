// Ambient declarations for the Bend-emitted FormulaRefKernel global script
// (js/formula-ref-kernel.generated.js). Lives under types/ so internal
// TypeScript sources see it without publishing it in package.json "files".

declare namespace FormulaRefKernelTypes {
  export type List<T> = { $: "Nil" } | { $: "Con"; head: T; tail: List<T> };

  export type Maybe<T> = { $: "None" } | { $: "Some"; value: T };

  export type Tok =
    | { $: "Cell"; acol: boolean; col: number; arow: boolean; row: number }
    | { $: "Bang" }
    | { $: "Colon" }
    | { $: "Sign" }
    | { $: "Other" }
    | { $: "Dead" };

  export type Edit =
    | { $: "Same" }
    | { $: "Insert"; at: number; by: number }
    | { $: "Remove"; at: number; by: number };

  export type Shift = { $: "Up"; by: number } | { $: "Down"; by: number };

  export type Band = { $: "Band"; left: number; right: number; top: number; bottom: number };

  export type Spot = { $: "Spot"; col: number; row: number };

  export type Ref = { $: "Ref"; tok: Tok; to: Maybe<Spot> };
}

interface FormulaRefKernelApi {
  readonly adjust: (
    ts: FormulaRefKernelTypes.List<FormulaRefKernelTypes.Tok>,
    cols: FormulaRefKernelTypes.Edit,
    rows: FormulaRefKernelTypes.Edit,
  ) => FormulaRefKernelTypes.List<FormulaRefKernelTypes.Tok>;
  readonly offset: (
    ts: FormulaRefKernelTypes.List<FormulaRefKernelTypes.Tok>,
    cols: FormulaRefKernelTypes.Shift,
    rows: FormulaRefKernelTypes.Shift,
    band: FormulaRefKernelTypes.Maybe<FormulaRefKernelTypes.Band>,
  ) => FormulaRefKernelTypes.List<FormulaRefKernelTypes.Tok>;
  readonly replace: (
    rs: FormulaRefKernelTypes.List<FormulaRefKernelTypes.Ref>,
  ) => FormulaRefKernelTypes.List<FormulaRefKernelTypes.Maybe<FormulaRefKernelTypes.Tok>>;
}

declare const FormulaRefKernel: FormulaRefKernelApi;
