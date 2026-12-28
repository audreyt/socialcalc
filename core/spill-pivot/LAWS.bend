import Base
import ./kernel.bend as K

# Independent specification helpers (Base and K's data types only; never K's
# internal functions and never reusing any kernel.bend function name).

def spec_shape_ok(+rows: Nat, +cols: Nat) -> Bool:
  Bool.and(Nat.is_gt(rows, 0n), Nat.is_gt(cols, 0n))

def spec_bounds_ok(
  +ac: Nat, +ar: Nat, +rows: Nat, +cols: Nat, +mc: Nat, +mr: Nat
) -> Bool:
  Bool.and(
    Nat.is_ge(ac, 1n),
    Bool.and(
      Nat.is_ge(ar, 1n),
      Bool.and(
        Nat.is_le(Nat.sub(Nat.add(ac, cols), 1n), mc),
        Nat.is_le(Nat.sub(Nat.add(ar, rows), 1n), mr))))

def spec_budget_ok(+rows: Nat, +cols: Nat, +cap: Nat) -> Bool:
  Nat.is_le(Nat.mul(rows, cols), cap)

def spec_claim_is_blocked(c: K.ClaimInput) -> Bool:
  match c:
    case K.ClaimInput{a, b, s, f, u, m}:
      Bool.pick(
        Bool, a, False{},
        Bool.pick(
          Bool, Bool.or(f, Bool.or(u, m)), True{},
          Bool.not(Bool.or(b, s))))

def spec_any_blocked(cs: List<&2, K.ClaimInput>) -> Bool:
  match cs:
    case Nil{}:
      False{}
    case Con{c, rest}:
      Bool.or(spec_claim_is_blocked(c), spec_any_blocked(rest))

def spec_cell_edit(
  +sp: Bool, +ro: Bool, +ul: Bool, +meta: Bool
) -> K.CellEditDecision:
  Bool.pick(
    K.CellEditDecision, meta, K.CellEditAllow{},
    Bool.pick(
      K.CellEditDecision, ro, K.CellEditLocked{},
      Bool.pick(
        K.CellEditDecision, Bool.and(sp, Bool.not(ul)), K.CellEditLocked{},
        K.CellEditAllow{})))

def spec_flip_tie(t: K.TieBreak) -> K.TieBreak:
  match t:
    case K.TieUseCmp{}:
      K.TieUseCmp{}
    case K.TieLt{}:
      K.TieGt{}
    case K.TieEq{}:
      K.TieEq{}
    case K.TieGt{}:
      K.TieLt{}

def spec_mut_one(f: K.MutationFlag, +block: Bool) -> K.MutationDecision:
  match f:
    case K.MutationFlag{so, po, sa, pa}:
      Bool.pick(
        K.MutationDecision, so, K.MutSpillErr{},
        Bool.pick(
          K.MutationDecision, po, K.MutPivotErr{},
          Bool.pick(
            K.MutationDecision, Bool.and(sa, block), K.MutSpillErr{},
            Bool.pick(
              K.MutationDecision, Bool.and(pa, block), K.MutPivotErr{},
              K.MutAllow{}))))

def spec_mut_combine(first: K.MutationDecision, rest_result: K.MutationDecision) -> K.MutationDecision:
  match first:
    case K.MutAllow{}:
      rest_result
    case K.MutSpillErr{}:
      K.MutSpillErr{}
    case K.MutPivotErr{}:
      K.MutPivotErr{}

def spec_mut_scan(fs: List<&2, K.MutationFlag>, +block: Bool) -> K.MutationDecision:
  match fs:
    case Nil{}:
      K.MutAllow{}
    case Con{f, rest}:
      spec_mut_combine(spec_mut_one(f, block), spec_mut_scan(rest, block))

# ---- 1. Rectangle planning precedence ----

# Zero rows always fails with RectInvalidShape regardless of bounds or budget.
law rect_zero_rows_invalid:
  for +ac: Nat
  for +ar: Nat
  for +cols: Nat
  for +mc: Nat
  for +mr: Nat
  for +cap: Nat
  {K.plan_rect_status(ac, ar, 0n, cols, mc, mr, cap) == K.RectInvalidShape{} : K.RectStatus}

# Zero cols always fails with RectInvalidShape regardless of bounds or budget.
law rect_zero_cols_invalid:
  for +ac: Nat
  for +ar: Nat
  for +rows: Nat
  for +mc: Nat
  for +mr: Nat
  for +cap: Nat
  {K.plan_rect_status(ac, ar, rows, 0n, mc, mr, cap) == K.RectInvalidShape{} : K.RectStatus}

# Valid shape with out-of-bounds anchor or extent fails with RectBoundsOverflow before budget.
law rect_bounds_before_budget:
  for +ac: Nat
  for +ar: Nat
  for +rows: Nat
  for +cols: Nat
  for +mc: Nat
  for +mr: Nat
  for +cap: Nat
  for hs: {spec_shape_ok(rows, cols) == True{} : Bool}
  for hb: {spec_bounds_ok(ac, ar, rows, cols, mc, mr) == False{} : Bool}
  {K.plan_rect_status(ac, ar, rows, cols, mc, mr, cap) == K.RectBoundsOverflow{} : K.RectStatus}

# Anchor column 0 fails with RectBoundsOverflow when shape is valid.
law rect_zero_anchor_col_overflows:
  for +ar: Nat
  for +rows: Nat
  for +cols: Nat
  for +mc: Nat
  for +mr: Nat
  for +cap: Nat
  for hs: {spec_shape_ok(rows, cols) == True{} : Bool}
  {K.plan_rect_status(0n, ar, rows, cols, mc, mr, cap) == K.RectBoundsOverflow{} : K.RectStatus}

# Anchor row 0 fails with RectBoundsOverflow when shape is valid.
law rect_zero_anchor_row_overflows:
  for +ac: Nat
  for +rows: Nat
  for +cols: Nat
  for +mc: Nat
  for +mr: Nat
  for +cap: Nat
  for hs: {spec_shape_ok(rows, cols) == True{} : Bool}
  {K.plan_rect_status(ac, 0n, rows, cols, mc, mr, cap) == K.RectBoundsOverflow{} : K.RectStatus}

# Concrete right/bottom edge fits (end == max) and one-past-edge overflows (end == max + 1).
law rect_exact_edge_fits:
  {K.plan_rect_status(3n, 2n, 3n, 2n, 4n, 4n, 6n) == K.RectOk{} : K.RectStatus}

law rect_right_edge_overflows:
  {K.plan_rect_status(3n, 2n, 3n, 3n, 4n, 4n, 100n) == K.RectBoundsOverflow{} : K.RectStatus}

law rect_bottom_edge_overflows:
  {K.plan_rect_status(3n, 2n, 4n, 2n, 4n, 4n, 100n) == K.RectBoundsOverflow{} : K.RectStatus}

# Valid shape and in-bounds with rows*cols > cap fails with RectResourceLimit.
law rect_over_budget_fails:
  for +ac: Nat
  for +ar: Nat
  for +rows: Nat
  for +cols: Nat
  for +mc: Nat
  for +mr: Nat
  for +cap: Nat
  for hs: {spec_shape_ok(rows, cols) == True{} : Bool}
  for hb: {spec_bounds_ok(ac, ar, rows, cols, mc, mr) == True{} : Bool}
  for hcap: {spec_budget_ok(rows, cols, cap) == False{} : Bool}
  {K.plan_rect_status(ac, ar, rows, cols, mc, mr, cap) == K.RectResourceLimit{} : K.RectStatus}

# Concrete exact budget boundary: 2x3 with cap=6 succeeds, cap=5 hits RectResourceLimit.
law rect_budget_exact_boundary:
  {K.plan_rect_status(1n, 1n, 2n, 3n, 10n, 10n, 5n) == K.RectResourceLimit{} : K.RectStatus}

# Valid shape, in-bounds, and within budget always succeeds.
law rect_valid_ok:
  for +ac: Nat
  for +ar: Nat
  for +rows: Nat
  for +cols: Nat
  for +mc: Nat
  for +mr: Nat
  for +cap: Nat
  for hs: {spec_shape_ok(rows, cols) == True{} : Bool}
  for hb: {spec_bounds_ok(ac, ar, rows, cols, mc, mr) == True{} : Bool}
  for hcap: {spec_budget_ok(rows, cols, cap) == True{} : Bool}
  {K.plan_rect_status(ac, ar, rows, cols, mc, mr, cap) == K.RectOk{} : K.RectStatus}

# ---- 2. Transactional claim classification ----

# Anchor cell is always allowed regardless of every other flag.
law claim_anchor_always_allowed:
  for +b: Bool
  for +s: Bool
  for +f: Bool
  for +u: Bool
  for +m: Bool
  {K.classify_claim(True{}, b, s, f, u, m) == K.ClaimAllowed{} : K.ClaimStatus}

# Non-anchor foreign ownership always collides even when blank or self-owned.
law claim_foreign_always_collides:
  for +b: Bool
  for +s: Bool
  for +u: Bool
  for +m: Bool
  {K.classify_claim(False{}, b, s, True{}, u, m) == K.ClaimCollision{} : K.ClaimStatus}

# Non-anchor user content always collides even when blank or self-owned.
law claim_user_content_always_collides:
  for +b: Bool
  for +s: Bool
  for +f: Bool
  for +m: Bool
  {K.classify_claim(False{}, b, s, f, True{}, m) == K.ClaimCollision{} : K.ClaimStatus}

# Non-anchor merged cell always collides even when blank or self-owned.
law claim_merged_always_collides:
  for +b: Bool
  for +s: Bool
  for +f: Bool
  for +u: Bool
  {K.classify_claim(False{}, b, s, f, u, True{}) == K.ClaimCollision{} : K.ClaimStatus}

# Non-anchor blank or self-owned cell with no blockers is reclaimable.
law claim_blank_reclaimable:
  for +s: Bool
  {K.classify_claim(False{}, True{}, s, False{}, False{}, False{}) == K.ClaimReclaimable{} : K.ClaimStatus}

law claim_same_owner_reclaimable:
  for +b: Bool
  {K.classify_claim(False{}, b, True{}, False{}, False{}, False{}) == K.ClaimReclaimable{} : K.ClaimStatus}

# Unclassified non-anchor non-blank cell is denied by default (collision).
law claim_unclassified_denies:
  {K.classify_claim(False{}, False{}, False{}, False{}, False{}, False{}) == K.ClaimCollision{} : K.ClaimStatus}

# ---- 3. Resize membership partition ----

law resize_retained:
  {K.classify_resize(True{}, True{}) == K.ResizeRetained{} : K.ResizeStatus}

law resize_grown:
  {K.classify_resize(False{}, True{}) == K.ResizeGrown{} : K.ResizeStatus}

law resize_stale:
  {K.classify_resize(True{}, False{}) == K.ResizeStale{} : K.ResizeStatus}

law resize_outside:
  {K.classify_resize(False{}, False{}) == K.ResizeOutside{} : K.ResizeStatus}

# ---- 4. Stable UNIQUE keep policy ----

# When exactly_once is False, keep iff index equals first_index.
law unique_first_only:
  for +idx: Nat
  for +first: Nat
  for +cnt: Nat
  {K.keep_unique(idx, first, cnt, False{}) == Nat.is_eq(idx, first) : Bool}

# When exactly_once is True, keep iff count equals 1.
law unique_exactly_once:
  for +idx: Nat
  for +first: Nat
  for +cnt: Nat
  {K.keep_unique(idx, first, cnt, True{}) == Nat.is_eq(cnt, 1n) : Bool}

# ---- 5. Stable SORT tie-break policy ----

# Any nonzero external comparator wins immediately.
law stable_tie_nonzero_wins:
  for +ia: Nat
  for +ib: Nat
  {K.stable_tie(True{}, ia, ib) == K.TieUseCmp{} : K.TieBreak}

# Ties are reflexive, antisymmetric, and respect index order.
law stable_tie_refl:
  for +i: Nat
  {K.stable_tie(False{}, i, i) == K.TieEq{} : K.TieBreak}

law stable_tie_lt:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_lt(a, b) == True{} : Bool}
  {K.stable_tie(False{}, a, b) == K.TieLt{} : K.TieBreak}

law stable_tie_gt:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_gt(a, b) == True{} : Bool}
  {K.stable_tie(False{}, a, b) == K.TieGt{} : K.TieBreak}

law stable_tie_antisymm:
  for +s: Bool
  for +a: Nat
  for +b: Nat
  {spec_flip_tie(K.stable_tie(s, a, b)) == K.stable_tie(s, b, a) : K.TieBreak}

# ---- 6. FILTER mask and result precedence ----

law filter_mask_error_propagates:
  for +t: Bool
  {K.classify_filter_mask(True{}, t) == K.FilterErr{} : K.FilterMask}

law filter_mask_keep:
  {K.classify_filter_mask(False{}, True{}) == K.FilterKeep{} : K.FilterMask}

law filter_mask_drop:
  {K.classify_filter_mask(False{}, False{}) == K.FilterDrop{} : K.FilterMask}

law filter_result_kept_wins:
  for +n: Nat
  for +has_fb: Bool
  {K.classify_filter_result(1n+n, has_fb) == K.FilterKept{} : K.FilterResult}

law filter_result_if_empty:
  {K.classify_filter_result(0n, True{}) == K.FilterIfEmpty{} : K.FilterResult}

law filter_result_calc_error:
  {K.classify_filter_result(0n, False{}) == K.FilterCalcErr{} : K.FilterResult}

# ---- 7. Pivot type rank and stable group-key comparator ----

law type_rank_num:
  {K.type_rank(K.ValNum{}) == 0n : Nat}

law type_rank_txt:
  {K.type_rank(K.ValTxt{}) == 1n : Nat}

law type_rank_err:
  {K.type_rank(K.ValErr{}) == 2n : Nat}

law type_rank_blank:
  {K.type_rank(K.ValBlank{}) == 3n : Nat}

# Rank difference beats same-type comparison and original indices.
law group_key_rank_lt:
  for +ra: Nat
  for +rb: Nat
  for +snz: Bool
  for +ia: Nat
  for +ib: Nat
  for h: {Nat.is_lt(ra, rb) == True{} : Bool}
  {K.compare_group_key(ra, rb, snz, ia, ib) == K.TieLt{} : K.TieBreak}

law group_key_rank_gt:
  for +ra: Nat
  for +rb: Nat
  for +snz: Bool
  for +ia: Nat
  for +ib: Nat
  for h: {Nat.is_gt(ra, rb) == True{} : Bool}
  {K.compare_group_key(ra, rb, snz, ia, ib) == K.TieGt{} : K.TieBreak}

# Tied ranks defer to nonzero same-type comparator, then stable index order.
law group_key_same_rank_cmp:
  for +r: Nat
  for +ia: Nat
  for +ib: Nat
  {K.compare_group_key(r, r, True{}, ia, ib) == K.TieUseCmp{} : K.TieBreak}

law group_key_same_rank_tie:
  for +r: Nat
  for +ia: Nat
  for +ib: Nat
  {K.compare_group_key(r, r, False{}, ia, ib) == K.stable_tie(False{}, ia, ib) : K.TieBreak}

law group_key_antisymm:
  for +ra: Nat
  for +rb: Nat
  for +snz: Bool
  for +ia: Nat
  for +ib: Nat
  {spec_flip_tie(K.compare_group_key(ra, rb, snz, ia, ib)) == K.compare_group_key(rb, ra, snz, ib, ia) : K.TieBreak}

# ---- 8. Pivot aggregate contribution and error status ----

law agg_counta_non_blank:
  {K.agg_contributes(K.AggCountA{}, K.ValNum{}) == True{} : Bool}

law agg_counta_txt:
  {K.agg_contributes(K.AggCountA{}, K.ValTxt{}) == True{} : Bool}

law agg_counta_err:
  {K.agg_contributes(K.AggCountA{}, K.ValErr{}) == True{} : Bool}

law agg_counta_blank:
  {K.agg_contributes(K.AggCountA{}, K.ValBlank{}) == False{} : Bool}

law agg_sum_num_only:
  for +k: K.ValKind
  {K.agg_contributes(K.AggSum{}, k) == Nat.is_eq(K.type_rank(k), 0n) : Bool}

law agg_count_num_only:
  for +k: K.ValKind
  {K.agg_contributes(K.AggCount{}, k) == Nat.is_eq(K.type_rank(k), 0n) : Bool}

law agg_average_num_only:
  for +k: K.ValKind
  {K.agg_contributes(K.AggAverage{}, k) == Nat.is_eq(K.type_rank(k), 0n) : Bool}

law agg_min_num_only:
  for +k: K.ValKind
  {K.agg_contributes(K.AggMin{}, k) == Nat.is_eq(K.type_rank(k), 0n) : Bool}

law agg_max_num_only:
  for +k: K.ValKind
  {K.agg_contributes(K.AggMax{}, k) == Nat.is_eq(K.type_rank(k), 0n) : Bool}

law agg_average_zero_div0:
  {K.agg_status(K.AggAverage{}, 0n) == K.AggDiv0{} : K.AggStatus}

law agg_average_nonzero_ok:
  for +n: Nat
  {K.agg_status(K.AggAverage{}, 1n+n) == K.AggOk{} : K.AggStatus}

law agg_sum_always_ok:
  for +n: Nat
  {K.agg_status(K.AggSum{}, n) == K.AggOk{} : K.AggStatus}

law agg_count_always_ok:
  for +n: Nat
  {K.agg_status(K.AggCount{}, n) == K.AggOk{} : K.AggStatus}

law agg_counta_always_ok:
  for +n: Nat
  {K.agg_status(K.AggCountA{}, n) == K.AggOk{} : K.AggStatus}

law agg_min_always_ok:
  for +n: Nat
  {K.agg_status(K.AggMin{}, n) == K.AggOk{} : K.AggStatus}

law agg_max_always_ok:
  for +n: Nat
  {K.agg_status(K.AggMax{}, n) == K.AggOk{} : K.AggStatus}

# ---- 9. Tail-recursive batch claim collision scan ----

law claim_scan_matches_spec:
  for +cs: List<&2, K.ClaimInput>
  {K.has_claim_collision(cs) == spec_any_blocked(cs) : Bool}

law claim_scan_append:
  for +xs: List<&2, K.ClaimInput>
  for +ys: List<&2, K.ClaimInput>
  {K.has_claim_collision(List.append(&2, K.ClaimInput, xs, ys))
    == Bool.or(K.has_claim_collision(xs), K.has_claim_collision(ys)) : Bool}

# ---- 10. Tail-recursive PrepareSpillMutation blocking scan ----

law mutation_scan_matches_spec:
  for +fs: List<&2, K.MutationFlag>
  for +block: Bool
  {K.scan_mutation_decision(fs, block) == spec_mut_scan(fs, block) : K.MutationDecision}

law mutation_scan_first_blocker_wins:
  for +before: List<&2, K.MutationFlag>
  for +f: K.MutationFlag
  for +after: List<&2, K.MutationFlag>
  for +block: Bool
  for hclean: {spec_mut_scan(before, block) == K.MutAllow{} : K.MutationDecision}
  {K.scan_mutation_decision(List.append(&2, K.MutationFlag, before, f <> after), block)
    == K.scan_mutation_decision(f <> after, block) : K.MutationDecision}

# ---- 11. Protected-sheet / readonly cell-edit decision (both directions) ----

law cell_edit_matches_spec:
  for +sp: Bool
  for +ro: Bool
  for +ul: Bool
  for +meta: Bool
  {K.classify_cell_edit(sp, ro, ul, meta) == spec_cell_edit(sp, ro, ul, meta) : K.CellEditDecision}

law cell_edit_meta_always_allowed:
  for +sp: Bool
  for +ro: Bool
  for +ul: Bool
  {K.classify_cell_edit(sp, ro, ul, True{}) == K.CellEditAllow{} : K.CellEditDecision}

law cell_edit_readonly_blocks:
  for +sp: Bool
  for +ul: Bool
  {K.classify_cell_edit(sp, True{}, ul, False{}) == K.CellEditLocked{} : K.CellEditDecision}

law cell_edit_protected_locked_blocks:
  {K.classify_cell_edit(True{}, False{}, False{}, False{}) == K.CellEditLocked{} : K.CellEditDecision}

law cell_edit_protected_unlocked_allows:
  {K.classify_cell_edit(True{}, False{}, True{}, False{}) == K.CellEditAllow{} : K.CellEditDecision}

law cell_edit_unprotected_writable_allows:
  for +ul: Bool
  {K.classify_cell_edit(False{}, False{}, ul, False{}) == K.CellEditAllow{} : K.CellEditDecision}
