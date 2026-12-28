// Ambient declarations for the Bend-emitted ArrayShapeKernel global script
// (js/array-shape-kernel.generated.js). Lives under types/ so internal
// TypeScript sources see it without publishing it in package.json "files".
// Numeric fields are unchecked Bend Nats (negatives/fractions silently misbehave; only additions/multiplications throw past 2^48-1): pass integers in 0..ARRAY_SHAPE_NAT_LIMIT via clampArrayShapeNat.

declare namespace ArrayShapeKernelTypes {
  export type List<T> = { $: "Nil" } | { $: "Con"; head: T; tail: List<T> };

  export type Maybe<T> = { $: "None" } | { $: "Some"; value: T };

  export type Dir = { $: "Fwd" } | { $: "Rev" };

  export type Signed = { $: "Signed"; dir: Dir; mag: number };

  export type Dims = { $: "Dims"; rows: number; cols: number };

  export type Coord = { $: "Coord"; row: number; col: number };

  export type CellKind = { $: "Val" } | { $: "Blank" } | { $: "Err" };

  export type Slot = { $: "From"; idx: number } | { $: "Pad" };

  export type SpanOut = { $: "SpanOk"; start: number; count: number } | { $: "SpanCalc" };

  export type DimOut =
    | { $: "DimOk"; rows: number; cols: number }
    | { $: "DimValue" }
    | { $: "DimNum" };

  export type ScalarOpKind =
    | { $: "SOpText" }
    | { $: "SOpNum" }
    | { $: "SOpBlank" }
    | { $: "SOpErr" }
    | { $: "SOpArray" }
    | { $: "SOpLambda" }
    | { $: "SOpOther" };

  export type CoerceTarget = { $: "CoerceText" } | { $: "CoerceNum" } | { $: "CoerceTextFormat" };

  export type CoerceAction =
    | { $: "ActKeep" }
    | { $: "ActFormatOrParse" }
    | { $: "ActBlank" }
    | { $: "ActErr" }
    | { $: "ActRejectValue" };

  export type VariadicAction = { $: "VarFlatten" } | { $: "VarRejectValue" } | { $: "VarScalar" };
}

interface ArrayShapeKernelApi {
  readonly plan_rect: (
    rows: number,
    cols: number,
    max_col: number,
    max_row: number,
    max_cells: number,
  ) => ArrayShapeKernelTypes.DimOut;
  readonly transpose_dims: (rows: number, cols: number) => ArrayShapeKernelTypes.Dims;
  readonly transpose_pos: (row: number, col: number) => ArrayShapeKernelTypes.Coord;
  readonly choose_indices: (
    extent: number,
    idxs: ArrayShapeKernelTypes.List<ArrayShapeKernelTypes.Signed>,
  ) => ArrayShapeKernelTypes.Maybe<ArrayShapeKernelTypes.List<number>>;
  readonly select_extent: (
    extent: number,
    count: ArrayShapeKernelTypes.Signed,
    is_take: boolean,
  ) => ArrayShapeKernelTypes.SpanOut;
  readonly tocol_filter: (
    ignore: number,
    kinds: ArrayShapeKernelTypes.List<ArrayShapeKernelTypes.CellKind>,
  ) => ArrayShapeKernelTypes.Maybe<ArrayShapeKernelTypes.List<number>>;
  readonly plan_wrap: (
    by_rows: boolean,
    src_rows: number,
    src_cols: number,
    wrap_count: number,
    max_col: number,
    max_row: number,
    max_cells: number,
  ) => ArrayShapeKernelTypes.DimOut;
  readonly wrap_slot: (
    vec_len: number,
    wrap_count: number,
    by_rows: boolean,
    r: number,
    c: number,
  ) => ArrayShapeKernelTypes.Slot;
  readonly plan_expand: (
    src_rows: number,
    src_cols: number,
    req_rows: number,
    req_cols: number,
    max_col: number,
    max_row: number,
    max_cells: number,
  ) => ArrayShapeKernelTypes.DimOut;
  readonly expand_is_src: (src_rows: number, src_cols: number, r: number, c: number) => boolean;
  readonly plan_stack: (
    is_h: boolean,
    shapes: ArrayShapeKernelTypes.List<ArrayShapeKernelTypes.Dims>,
    max_col: number,
    max_row: number,
    max_cells: number,
  ) => ArrayShapeKernelTypes.DimOut;
  readonly stack_is_src: (extent: number, pos: number) => boolean;
  readonly coerce_scalar: (
    target: ArrayShapeKernelTypes.CoerceTarget,
    kind: ArrayShapeKernelTypes.ScalarOpKind,
  ) => ArrayShapeKernelTypes.CoerceAction;
  readonly variadic_item_action: (
    kind: ArrayShapeKernelTypes.ScalarOpKind,
  ) => ArrayShapeKernelTypes.VariadicAction;
}

declare const ArrayShapeKernel: ArrayShapeKernelApi;
