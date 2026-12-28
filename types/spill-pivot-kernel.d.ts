// Ambient declarations for the Bend-emitted SpillPivotKernel global script
// (js/spill-pivot-kernel.generated.js). Lives under types/ so internal
// TypeScript sources see it without publishing it in package.json "files".
// Numeric fields are unchecked Bend Nats (negatives/fractions silently misbehave;
// additions and multiplications throw past 2^48-1): pass non-negative integers
// bounded to <= 2^23-1 for rectangle dimensions (so dim*dim < 2^46) and
// <= 2^47-1 for counts/indices/budgets.

declare namespace SpillPivotKernelTypes {
  export type List<T> = { $: "Nil" } | { $: "Con"; head: T; tail: List<T> };

  export type RectStatus =
    | { $: "RectOk" }
    | { $: "RectInvalidShape" }
    | { $: "RectBoundsOverflow" }
    | { $: "RectResourceLimit" };

  export type ClaimStatus =
    | { $: "ClaimAllowed" }
    | { $: "ClaimReclaimable" }
    | { $: "ClaimCollision" };

  export type ResizeStatus =
    | { $: "ResizeRetained" }
    | { $: "ResizeGrown" }
    | { $: "ResizeStale" }
    | { $: "ResizeOutside" };

  export type TieBreak = { $: "TieUseCmp" } | { $: "TieLt" } | { $: "TieEq" } | { $: "TieGt" };

  export type FilterMask = { $: "FilterKeep" } | { $: "FilterDrop" } | { $: "FilterErr" };

  export type FilterResult = { $: "FilterKept" } | { $: "FilterIfEmpty" } | { $: "FilterCalcErr" };

  export type ValKind = { $: "ValNum" } | { $: "ValTxt" } | { $: "ValErr" } | { $: "ValBlank" };

  export type AggFn =
    | { $: "AggSum" }
    | { $: "AggCount" }
    | { $: "AggCountA" }
    | { $: "AggAverage" }
    | { $: "AggMin" }
    | { $: "AggMax" };

  export type AggStatus = { $: "AggOk" } | { $: "AggDiv0" };

  export type ClaimInput = {
    $: "ClaimInput";
    is_anchor: boolean;
    is_blank: boolean;
    is_same_owner: boolean;
    is_foreign_owner: boolean;
    has_user_content: boolean;
    is_merged: boolean;
  };

  export type MutationFlag = {
    $: "MutationFlag";
    has_spill_owner: boolean;
    has_pivot_owner: boolean;
    has_spill_anchor: boolean;
    has_pivot_anchor: boolean;
  };

  export type MutationDecision = { $: "MutAllow" } | { $: "MutSpillErr" } | { $: "MutPivotErr" };

  export type CellEditDecision = { $: "CellEditAllow" } | { $: "CellEditLocked" };
}

interface SpillPivotKernelApi {
  readonly plan_rect_status: (
    anchor_col: number,
    anchor_row: number,
    rows: number,
    cols: number,
    max_col: number,
    max_row: number,
    max_cells: number,
  ) => SpillPivotKernelTypes.RectStatus;
  readonly classify_claim: (
    is_anchor: boolean,
    is_blank: boolean,
    is_same_owner: boolean,
    is_foreign_owner: boolean,
    has_user_content: boolean,
    is_merged: boolean,
  ) => SpillPivotKernelTypes.ClaimStatus;
  readonly classify_resize: (
    in_old: boolean,
    in_new: boolean,
  ) => SpillPivotKernelTypes.ResizeStatus;
  readonly keep_unique: (
    index: number,
    first_index: number,
    count: number,
    exactly_once: boolean,
  ) => boolean;
  readonly stable_tie: (
    cmp_nonzero: boolean,
    index_a: number,
    index_b: number,
  ) => SpillPivotKernelTypes.TieBreak;
  readonly classify_filter_mask: (
    is_error: boolean,
    is_truthy: boolean,
  ) => SpillPivotKernelTypes.FilterMask;
  readonly classify_filter_result: (
    kept_count: number,
    has_if_empty: boolean,
  ) => SpillPivotKernelTypes.FilterResult;
  readonly type_rank: (kind: SpillPivotKernelTypes.ValKind) => number;
  readonly compare_group_key: (
    rank_a: number,
    rank_b: number,
    same_nonzero: boolean,
    index_a: number,
    index_b: number,
  ) => SpillPivotKernelTypes.TieBreak;
  readonly agg_contributes: (
    agg: SpillPivotKernelTypes.AggFn,
    kind: SpillPivotKernelTypes.ValKind,
  ) => boolean;
  readonly agg_status: (
    agg: SpillPivotKernelTypes.AggFn,
    numeric_count: number,
  ) => SpillPivotKernelTypes.AggStatus;
  readonly has_claim_collision: (
    claims: SpillPivotKernelTypes.List<SpillPivotKernelTypes.ClaimInput>,
  ) => boolean;
  readonly scan_mutation_decision: (
    flags: SpillPivotKernelTypes.List<SpillPivotKernelTypes.MutationFlag>,
    block_anchors: boolean,
  ) => SpillPivotKernelTypes.MutationDecision;
  readonly classify_cell_edit: (
    sheet_protected: boolean,
    cell_readonly: boolean,
    cell_unlocked: boolean,
    is_lock_meta_attr: boolean,
  ) => SpillPivotKernelTypes.CellEditDecision;
}

declare const SpillPivotKernel: SpillPivotKernelApi;
