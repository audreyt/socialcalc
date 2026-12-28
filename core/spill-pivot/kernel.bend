import Base

# SocialCalc spill & pivot pure policy kernel.
# Owns rectangle planning, transactional claim/ownership classification,
# resize membership partitioning, UNIQUE keep policy, stable SORT/pivot
# tie-breaking, FILTER mask/result precedence, pivot type ranking and
# aggregate contribution/status, and tail-recursive batch claim/mutation scans.

type RectStatus is Data:
  RectOk{}
  RectInvalidShape{}
  RectBoundsOverflow{}
  RectResourceLimit{}

type ClaimStatus is Data:
  ClaimAllowed{}
  ClaimReclaimable{}
  ClaimCollision{}

type ResizeStatus is Data:
  ResizeRetained{}
  ResizeGrown{}
  ResizeStale{}
  ResizeOutside{}

type TieBreak is Data:
  TieUseCmp{}
  TieLt{}
  TieEq{}
  TieGt{}

type FilterMask is Data:
  FilterKeep{}
  FilterDrop{}
  FilterErr{}

type FilterResult is Data:
  FilterKept{}
  FilterIfEmpty{}
  FilterCalcErr{}

type ValKind is Data:
  ValNum{}
  ValTxt{}
  ValErr{}
  ValBlank{}

type AggFn is Data:
  AggSum{}
  AggCount{}
  AggCountA{}
  AggAverage{}
  AggMin{}
  AggMax{}

type AggStatus is Data:
  AggOk{}
  AggDiv0{}

type ClaimInput is Data:
  ClaimInput{
    is_anchor: Bool,
    is_blank: Bool,
    is_same_owner: Bool,
    is_foreign_owner: Bool,
    has_user_content: Bool,
    is_merged: Bool
  }

type MutationFlag is Data:
  MutationFlag{
    has_spill_owner: Bool,
    has_pivot_owner: Bool,
    has_spill_anchor: Bool,
    has_pivot_anchor: Bool
  }

type MutationDecision is Data:
  MutAllow{}
  MutSpillErr{}
  MutPivotErr{}

type CellEditDecision is Data:
  CellEditAllow{}
  CellEditLocked{}

# ---- 1. Spill / pivot rectangle planning ----

def rect_valid_shape(+rows: Nat, +cols: Nat) -> Bool:
  Bool.and(Nat.is_le(1n, rows), Nat.is_le(1n, cols))

def rect_within_bounds(
  +anchor_col: Nat, +anchor_row: Nat, +rows: Nat, +cols: Nat,
  +max_col: Nat, +max_row: Nat
) -> Bool:
  Bool.and(
    Nat.is_le(1n, anchor_col),
    Bool.and(
      Nat.is_le(1n, anchor_row),
      Bool.and(
        Nat.is_le(Nat.sub(Nat.add(anchor_col, cols), 1n), max_col),
        Nat.is_le(Nat.sub(Nat.add(anchor_row, rows), 1n), max_row))))

def rect_within_budget(+rows: Nat, +cols: Nat, +max_cells: Nat) -> Bool:
  Nat.is_le(Nat.mul(rows, cols), max_cells)

def plan_rect_status.budget(ok: Bool) -> RectStatus:
  match ok:
    case True{}:
      RectOk{}
    case False{}:
      RectResourceLimit{}

def plan_rect_status.bounds(ok: Bool, +rows: Nat, +cols: Nat, +max_cells: Nat) -> RectStatus:
  match ok:
    case True{}:
      plan_rect_status.budget(rect_within_budget(rows, cols, max_cells))
    case False{}:
      RectBoundsOverflow{}

def plan_rect_status.shape(
  ok: Bool, +anchor_col: Nat, +anchor_row: Nat, +rows: Nat, +cols: Nat,
  +max_col: Nat, +max_row: Nat, +max_cells: Nat
) -> RectStatus:
  match ok:
    case True{}:
      plan_rect_status.bounds(
        rect_within_bounds(anchor_col, anchor_row, rows, cols, max_col, max_row),
        rows, cols, max_cells)
    case False{}:
      RectInvalidShape{}

def plan_rect_status(
  +anchor_col: Nat, +anchor_row: Nat, +rows: Nat, +cols: Nat,
  +max_col: Nat, +max_row: Nat, +max_cells: Nat
) -> RectStatus:
  plan_rect_status.shape(
    rect_valid_shape(rows, cols),
    anchor_col, anchor_row, rows, cols, max_col, max_row, max_cells)

# ---- 2. Transactional claim classification ----

def claim_reclaim.if(ok: Bool) -> ClaimStatus:
  match ok:
    case True{}:
      ClaimReclaimable{}
    case False{}:
      ClaimCollision{}

def claim_blocked.if(blocked: Bool, +is_blank: Bool, +is_same_owner: Bool) -> ClaimStatus:
  match blocked:
    case True{}:
      ClaimCollision{}
    case False{}:
      claim_reclaim.if(Bool.or(is_blank, is_same_owner))

def classify_claim(
  +is_anchor: Bool, +is_blank: Bool, +is_same_owner: Bool,
  +is_foreign_owner: Bool, +has_user_content: Bool, +is_merged: Bool
) -> ClaimStatus:
  match is_anchor:
    case True{}:
      ClaimAllowed{}
    case False{}:
      claim_blocked.if(
        Bool.or(is_foreign_owner, Bool.or(has_user_content, is_merged)),
        is_blank, is_same_owner)

# ---- 3. Resize membership classification ----

def classify_resize(+in_old: Bool, +in_new: Bool) -> ResizeStatus:
  match in_old in_new:
    case True{} True{}:
      ResizeRetained{}
    case False{} True{}:
      ResizeGrown{}
    case True{} False{}:
      ResizeStale{}
    case False{} False{}:
      ResizeOutside{}

# ---- 4. Stable UNIQUE keep policy ----

def keep_unique(+index: Nat, +first_index: Nat, +count: Nat, +exactly_once: Bool) -> Bool:
  match exactly_once:
    case True{}:
      Nat.is_eq(count, 1n)
    case False{}:
      Nat.is_eq(index, first_index)

# ---- 5. Stable SORT tie-break policy ----

def tie_from_cmp(c: Cmp) -> TieBreak:
  match c:
    case LT{}:
      TieLt{}
    case EQ{}:
      TieEq{}
    case GT{}:
      TieGt{}

def stable_tie(+cmp_nonzero: Bool, +index_a: Nat, +index_b: Nat) -> TieBreak:
  match cmp_nonzero:
    case True{}:
      TieUseCmp{}
    case False{}:
      tie_from_cmp(Nat.cmp(index_a, index_b))

# ---- 6. FILTER mask and result precedence ----

def filter_mask_truthy(is_truthy: Bool) -> FilterMask:
  match is_truthy:
    case True{}:
      FilterKeep{}
    case False{}:
      FilterDrop{}

def classify_filter_mask(+is_error: Bool, +is_truthy: Bool) -> FilterMask:
  match is_error:
    case True{}:
      FilterErr{}
    case False{}:
      filter_mask_truthy(is_truthy)

def filter_result_empty(has_if_empty: Bool) -> FilterResult:
  match has_if_empty:
    case True{}:
      FilterIfEmpty{}
    case False{}:
      FilterCalcErr{}

def classify_filter_result(+kept_count: Nat, +has_if_empty: Bool) -> FilterResult:
  match kept_count:
    case 0n:
      filter_result_empty(has_if_empty)
    case 1n+_:
      FilterKept{}

# ---- 7. Pivot type rank and stable group-key comparator ----

def type_rank(+kind: ValKind) -> Nat:
  match kind:
    case ValNum{}:
      0n
    case ValTxt{}:
      1n
    case ValErr{}:
      2n
    case ValBlank{}:
      3n

def compare_group_key.same(
  c: Cmp, +same_nonzero: Bool, +index_a: Nat, +index_b: Nat
) -> TieBreak:
  match c:
    case LT{}:
      TieLt{}
    case GT{}:
      TieGt{}
    case EQ{}:
      stable_tie(same_nonzero, index_a, index_b)

def compare_group_key(
  +rank_a: Nat, +rank_b: Nat, +same_nonzero: Bool, +index_a: Nat, +index_b: Nat
) -> TieBreak:
  compare_group_key.same(Nat.cmp(rank_a, rank_b), same_nonzero, index_a, index_b)

# ---- 8. Pivot aggregate contribution and error status ----

def is_kind_num(kind: ValKind) -> Bool:
  match kind:
    case ValNum{}:
      True{}
    case _:
      False{}

def is_kind_not_blank(kind: ValKind) -> Bool:
  match kind:
    case ValBlank{}:
      False{}
    case _:
      True{}

def agg_contributes(+agg: AggFn, +kind: ValKind) -> Bool:
  match agg:
    case AggCountA{}:
      is_kind_not_blank(kind)
    case _:
      is_kind_num(kind)

def agg_status(+agg: AggFn, +numeric_count: Nat) -> AggStatus:
  match agg numeric_count:
    case AggAverage{} 0n:
      AggDiv0{}
    case _ _:
      AggOk{}

# ---- 9. Tail-recursive batch claim collision scan ----

def is_claim_collision(s: ClaimStatus) -> Bool:
  match s:
    case ClaimCollision{}:
      True{}
    case _:
      False{}

def has_claim_collision.go(claims: List<&2, ClaimInput>, +found: Bool) -> Bool:
  match claims found:
    case _ True{}:
      True{}
    case Nil{} False{}:
      False{}
    case Con{ClaimInput{a, b, s, f, u, m}, rest} False{}:
      has_claim_collision.go(rest, is_claim_collision(classify_claim(a, b, s, f, u, m)))

def has_claim_collision(claims: List<&2, ClaimInput>) -> Bool:
  has_claim_collision.go(claims, False{})

# ---- 10. Tail-recursive PrepareSpillMutation blocking scan ----

def mut_anchor_decision(has_spill_anchor: Bool, has_pivot_anchor: Bool, block_anchors: Bool) -> MutationDecision:
  match has_spill_anchor has_pivot_anchor block_anchors:
    case _ _ False{}:
      MutAllow{}
    case True{} _ True{}:
      MutSpillErr{}
    case False{} True{} True{}:
      MutPivotErr{}
    case False{} False{} True{}:
      MutAllow{}

def mut_owners_decision(
  so: Bool, po: Bool, sa: Bool, pa: Bool, block_anchors: Bool
) -> MutationDecision:
  match so po:
    case True{} _:
      MutSpillErr{}
    case False{} True{}:
      MutPivotErr{}
    case False{} False{}:
      mut_anchor_decision(sa, pa, block_anchors)

def mut_flag_decision(flag: MutationFlag, block_anchors: Bool) -> MutationDecision:
  match flag:
    case MutationFlag{so, po, sa, pa}:
      mut_owners_decision(so, po, sa, pa, block_anchors)

def scan_mutation_decision.go(
  flags: List<&2, MutationFlag>, +block_anchors: Bool, +found: MutationDecision
) -> MutationDecision:
  match flags found:
    case _ MutSpillErr{}:
      MutSpillErr{}
    case _ MutPivotErr{}:
      MutPivotErr{}
    case Nil{} MutAllow{}:
      MutAllow{}
    case Con{flag, rest} MutAllow{}:
      scan_mutation_decision.go(rest, block_anchors, mut_flag_decision(flag, block_anchors))

def scan_mutation_decision(
  flags: List<&2, MutationFlag>, +block_anchors: Bool
) -> MutationDecision:
  scan_mutation_decision.go(flags, block_anchors, MutAllow{})

# ---- 11. Protected-sheet / readonly cell-edit decision ----

def classify_cell_edit(
  +sheet_protected: Bool, +cell_readonly: Bool, +cell_unlocked: Bool, +is_lock_meta_attr: Bool
) -> CellEditDecision:
  match sheet_protected cell_readonly cell_unlocked is_lock_meta_attr:
    case _ _ _ True{}:
      CellEditAllow{}
    case _ True{} _ False{}:
      CellEditLocked{}
    case True{} False{} False{} False{}:
      CellEditLocked{}
    case True{} False{} True{} False{}:
      CellEditAllow{}
    case False{} False{} _ False{}:
      CellEditAllow{}
