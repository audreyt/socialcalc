import Base
import ./kernel.bend as K
import ./LAWS.bend as L

# ---- Contradiction helpers ----

def only_true(b: Bool) -> Type:
  match b:
    case True{}:
      Unit
    case False{}:
      Empty

def only_false(b: Bool) -> Type:
  match b:
    case False{}:
      Unit
    case True{}:
      Empty

def eq_trans(-A: Data, -x: A, -y: A, -z: A, e1: {x == y : A}, e2: {y == z : A}) -> {x == z : A}:
  %Equal.sym(A, x, y, e1) : {_ == z : A}
  e2

def clash_tf(e: {True{} == False{} : Bool}) -> Empty:
  %e : only_true(_)
  Unit{}

def clash_ft(e: {False{} == True{} : Bool}) -> Empty:
  %e : only_false(_)
  Unit{}

# ---- Nat / Cmp helpers ----

law nat_cmp_eq:
  for +n: Nat
  {Nat.cmp(n, n) == EQ{} : Cmp}
def nat_cmp_eq(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      nat_cmp_eq(p)

law nat_cmp_lt_true:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_lt(a, b) == True{} : Bool}
  {Nat.cmp(a, b) == LT{} : Cmp}
def nat_cmp_lt_true(a, b, h):
  match a b:
    case 0n 0n:
      Empty.absurd({Nat.cmp(0n, 0n) == LT{} : Cmp}, clash_ft(h))
    case 0n 1n+_:
      {==}
    case 1n+_ 0n:
      Empty.absurd({Nat.cmp(1n, 0n) == LT{} : Cmp}, clash_ft(h))
    case 1n+ap 1n+bp:
      nat_cmp_lt_true(ap, bp, h)

law nat_cmp_gt_true:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_gt(a, b) == True{} : Bool}
  {Nat.cmp(a, b) == GT{} : Cmp}
def nat_cmp_gt_true(a, b, h):
  match a b:
    case 0n 0n:
      Empty.absurd({Nat.cmp(0n, 0n) == GT{} : Cmp}, clash_ft(h))
    case 0n 1n+_:
      Empty.absurd({Nat.cmp(0n, 1n) == GT{} : Cmp}, clash_ft(h))
    case 1n+_ 0n:
      {==}
    case 1n+ap 1n+bp:
      nat_cmp_gt_true(ap, bp, h)

law flip_cmp_eq:
  for +a: Nat
  for +b: Nat
  {L.spec_flip_tie(K.tie_from_cmp(Nat.cmp(a, b))) == K.tie_from_cmp(Nat.cmp(b, a)) : K.TieBreak}
def flip_cmp_eq(a, b):
  match a b:
    case 0n 0n:
      {==}
    case 0n 1n+_:
      {==}
    case 1n+_ 0n:
      {==}
    case 1n+ap 1n+bp:
      flip_cmp_eq(ap, bp)

law zero_le_true:
  for +n: Nat
  {Nat.is_le(0n, n) == True{} : Bool}
def zero_le_true(n):
  match n:
    case 0n:
      {==}
    case 1n+_:
      {==}

law is_le_one_eq_is_gt_zero:
  for +n: Nat
  {Nat.is_le(1n, n) == Nat.is_gt(n, 0n) : Bool}
def is_le_one_eq_is_gt_zero(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      zero_le_true(p)

law ge_zero_true:
  for +n: Nat
  {Nat.is_ge(n, 0n) == True{} : Bool}
def ge_zero_true(n):
  match n:
    case 0n:
      {==}
    case 1n+_:
      {==}

law is_le_one_eq_is_ge_one:
  for +n: Nat
  {Nat.is_le(1n, n) == Nat.is_ge(n, 1n) : Bool}
def is_le_one_eq_is_ge_one(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      eq_trans(Bool, Nat.is_le(0n, p), True{}, Nat.is_ge(p, 0n), zero_le_true(p), Equal.sym(Bool, Nat.is_ge(p, 0n), True{}, ge_zero_true(p)))

# ---- 1. Rectangle planning proofs ----

law rect_shape_bridge:
  for +rows: Nat
  for +cols: Nat
  {K.rect_valid_shape(rows, cols) == L.spec_shape_ok(rows, cols) : Bool}
def rect_shape_bridge(rows, cols):
  %Equal.sym(Bool, Nat.is_le(1n, rows), Nat.is_gt(rows, 0n), is_le_one_eq_is_gt_zero(rows)) : {Bool.and(_, Nat.is_le(1n, cols)) == Bool.and(Nat.is_gt(rows, 0n), Nat.is_gt(cols, 0n)) : Bool}
  %Equal.sym(Bool, Nat.is_le(1n, cols), Nat.is_gt(cols, 0n), is_le_one_eq_is_gt_zero(cols)) : {Bool.and(Nat.is_gt(rows, 0n), _) == Bool.and(Nat.is_gt(rows, 0n), Nat.is_gt(cols, 0n)) : Bool}
  {==}

law rect_bounds_bridge:
  for +ac: Nat
  for +ar: Nat
  for +rows: Nat
  for +cols: Nat
  for +mc: Nat
  for +mr: Nat
  {K.rect_within_bounds(ac, ar, rows, cols, mc, mr) == L.spec_bounds_ok(ac, ar, rows, cols, mc, mr) : Bool}
def rect_bounds_bridge(ac, ar, rows, cols, mc, mr):
  %Equal.sym(Bool, Nat.is_le(1n, ac), Nat.is_ge(ac, 1n), is_le_one_eq_is_ge_one(ac)) : {Bool.and(_, Bool.and(Nat.is_le(1n, ar), Bool.and(Nat.is_le(Nat.sub(Nat.add(ac, cols), 1n), mc), Nat.is_le(Nat.sub(Nat.add(ar, rows), 1n), mr)))) == L.spec_bounds_ok(ac, ar, rows, cols, mc, mr) : Bool}
  %Equal.sym(Bool, Nat.is_le(1n, ar), Nat.is_ge(ar, 1n), is_le_one_eq_is_ge_one(ar)) : {Bool.and(Nat.is_ge(ac, 1n), Bool.and(_, Bool.and(Nat.is_le(Nat.sub(Nat.add(ac, cols), 1n), mc), Nat.is_le(Nat.sub(Nat.add(ar, rows), 1n), mr)))) == L.spec_bounds_ok(ac, ar, rows, cols, mc, mr) : Bool}
  {==}

def L.rect_zero_rows_invalid(ac, ar, cols, mc, mr, cap):
  {==}

law bool_and_false_r:
  for +b: Bool
  {Bool.and(b, False{}) == False{} : Bool}
def bool_and_false_r(b):
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def L.rect_zero_cols_invalid(ac, ar, rows, mc, mr, cap):
  match rows:
    case 0n:
      {==}
    case 1n+p:
      %Equal.sym(Bool, Bool.and(Nat.is_le(0n, p), False{}), False{}, bool_and_false_r(Nat.is_le(0n, p))) : {K.plan_rect_status.shape(_, ac, ar, 1n+p, 0n, mc, mr, cap) == K.RectInvalidShape{} : K.RectStatus}
      {==}

def plan_rect_shape_true(
  sok: Bool, +ac: Nat, +ar: Nat, +rows: Nat, +cols: Nat,
  +mc: Nat, +mr: Nat, +cap: Nat, hs: {sok == True{} : Bool}
) -> {K.plan_rect_status.shape(sok, ac, ar, rows, cols, mc, mr, cap) == K.plan_rect_status.bounds(K.rect_within_bounds(ac, ar, rows, cols, mc, mr), rows, cols, cap) : K.RectStatus}:
  match sok:
    case True{}:
      {==}
    case False{}:
      Empty.absurd(
        {K.plan_rect_status.shape(False{}, ac, ar, rows, cols, mc, mr, cap) == K.plan_rect_status.bounds(K.rect_within_bounds(ac, ar, rows, cols, mc, mr), rows, cols, cap) : K.RectStatus},
        clash_ft(hs))

def plan_rect_bounds_false(
  bok: Bool, +rows: Nat, +cols: Nat, +cap: Nat, hb: {bok == False{} : Bool}
) -> {K.plan_rect_status.bounds(bok, rows, cols, cap) == K.RectBoundsOverflow{} : K.RectStatus}:
  match bok:
    case False{}:
      {==}
    case True{}:
      Empty.absurd({K.plan_rect_status.bounds(True{}, rows, cols, cap) == K.RectBoundsOverflow{} : K.RectStatus}, clash_tf(hb))

def plan_rect_bounds_true(
  bok: Bool, +rows: Nat, +cols: Nat, +cap: Nat, hb: {bok == True{} : Bool}
) -> {K.plan_rect_status.bounds(bok, rows, cols, cap) == K.plan_rect_status.budget(K.rect_within_budget(rows, cols, cap)) : K.RectStatus}:
  match bok:
    case True{}:
      {==}
    case False{}:
      Empty.absurd(
        {K.plan_rect_status.bounds(False{}, rows, cols, cap) == K.plan_rect_status.budget(K.rect_within_budget(rows, cols, cap)) : K.RectStatus},
        clash_ft(hb))

def plan_rect_budget_false(
  cok: Bool, hc: {cok == False{} : Bool}
) -> {K.plan_rect_status.budget(cok) == K.RectResourceLimit{} : K.RectStatus}:
  match cok:
    case False{}:
      {==}
    case True{}:
      Empty.absurd({K.plan_rect_status.budget(True{}) == K.RectResourceLimit{} : K.RectStatus}, clash_tf(hc))

def plan_rect_budget_true(
  cok: Bool, hc: {cok == True{} : Bool}
) -> {K.plan_rect_status.budget(cok) == K.RectOk{} : K.RectStatus}:
  match cok:
    case True{}:
      {==}
    case False{}:
      Empty.absurd({K.plan_rect_status.budget(False{}) == K.RectOk{} : K.RectStatus}, clash_ft(hc))

def L.rect_bounds_before_budget(ac, ar, rows, cols, mc, mr, cap, hs, hb):
  eq_trans(
    K.RectStatus,
    K.plan_rect_status(ac, ar, rows, cols, mc, mr, cap),
    K.plan_rect_status.bounds(K.rect_within_bounds(ac, ar, rows, cols, mc, mr), rows, cols, cap),
    K.RectBoundsOverflow{},
    plan_rect_shape_true(
      K.rect_valid_shape(rows, cols), ac, ar, rows, cols, mc, mr, cap,
      eq_trans(Bool, K.rect_valid_shape(rows, cols), L.spec_shape_ok(rows, cols), True{}, rect_shape_bridge(rows, cols), hs)),
    plan_rect_bounds_false(
      K.rect_within_bounds(ac, ar, rows, cols, mc, mr), rows, cols, cap,
      eq_trans(Bool, K.rect_within_bounds(ac, ar, rows, cols, mc, mr), L.spec_bounds_ok(ac, ar, rows, cols, mc, mr), False{}, rect_bounds_bridge(ac, ar, rows, cols, mc, mr), hb)))

def L.rect_zero_anchor_col_overflows(ar, rows, cols, mc, mr, cap, hs):
  L.rect_bounds_before_budget(0n, ar, rows, cols, mc, mr, cap, hs, {==})

def L.rect_zero_anchor_row_overflows(ac, rows, cols, mc, mr, cap, hs):
  match ac:
    case 0n:
      L.rect_bounds_before_budget(0n, 0n, rows, cols, mc, mr, cap, hs, {==})
    case 1n+ap:
      L.rect_bounds_before_budget(1n+ap, 0n, rows, cols, mc, mr, cap, hs, bool_and_false_r(Nat.is_ge(ap, 0n)))

def L.rect_exact_edge_fits():
  {==}

def L.rect_right_edge_overflows():
  {==}

def L.rect_bottom_edge_overflows():
  {==}

def L.rect_over_budget_fails(ac, ar, rows, cols, mc, mr, cap, hs, hb, hcap):
  eq_trans(
    K.RectStatus,
    K.plan_rect_status(ac, ar, rows, cols, mc, mr, cap),
    K.plan_rect_status.budget(K.rect_within_budget(rows, cols, cap)),
    K.RectResourceLimit{},
    eq_trans(
      K.RectStatus,
      K.plan_rect_status(ac, ar, rows, cols, mc, mr, cap),
      K.plan_rect_status.bounds(K.rect_within_bounds(ac, ar, rows, cols, mc, mr), rows, cols, cap),
      K.plan_rect_status.budget(K.rect_within_budget(rows, cols, cap)),
      plan_rect_shape_true(
        K.rect_valid_shape(rows, cols), ac, ar, rows, cols, mc, mr, cap,
        eq_trans(Bool, K.rect_valid_shape(rows, cols), L.spec_shape_ok(rows, cols), True{}, rect_shape_bridge(rows, cols), hs)),
      plan_rect_bounds_true(
        K.rect_within_bounds(ac, ar, rows, cols, mc, mr), rows, cols, cap,
        eq_trans(Bool, K.rect_within_bounds(ac, ar, rows, cols, mc, mr), L.spec_bounds_ok(ac, ar, rows, cols, mc, mr), True{}, rect_bounds_bridge(ac, ar, rows, cols, mc, mr), hb))),
    plan_rect_budget_false(K.rect_within_budget(rows, cols, cap), hcap))

def L.rect_budget_exact_boundary():
  {==}

def L.rect_valid_ok(ac, ar, rows, cols, mc, mr, cap, hs, hb, hcap):
  eq_trans(
    K.RectStatus,
    K.plan_rect_status(ac, ar, rows, cols, mc, mr, cap),
    K.plan_rect_status.budget(K.rect_within_budget(rows, cols, cap)),
    K.RectOk{},
    eq_trans(
      K.RectStatus,
      K.plan_rect_status(ac, ar, rows, cols, mc, mr, cap),
      K.plan_rect_status.bounds(K.rect_within_bounds(ac, ar, rows, cols, mc, mr), rows, cols, cap),
      K.plan_rect_status.budget(K.rect_within_budget(rows, cols, cap)),
      plan_rect_shape_true(
        K.rect_valid_shape(rows, cols), ac, ar, rows, cols, mc, mr, cap,
        eq_trans(Bool, K.rect_valid_shape(rows, cols), L.spec_shape_ok(rows, cols), True{}, rect_shape_bridge(rows, cols), hs)),
      plan_rect_bounds_true(
        K.rect_within_bounds(ac, ar, rows, cols, mc, mr), rows, cols, cap,
        eq_trans(Bool, K.rect_within_bounds(ac, ar, rows, cols, mc, mr), L.spec_bounds_ok(ac, ar, rows, cols, mc, mr), True{}, rect_bounds_bridge(ac, ar, rows, cols, mc, mr), hb))),
    plan_rect_budget_true(K.rect_within_budget(rows, cols, cap), hcap))

# ---- 2. Claim classification proofs ----

def L.claim_anchor_always_allowed(b, s, f, u, m):
  {==}

def or_true_r(x: Bool) -> {Bool.or(x, True{}) == True{} : Bool}:
  match x:
    case True{}:
      {==}
    case False{}:
      {==}

def or_true_l(x: Bool) -> {Bool.or(True{}, x) == True{} : Bool}:
  {==}

def L.claim_foreign_always_collides(b, s, u, m):
  {==}

def L.claim_user_content_always_collides(b, s, f, m):
  match f:
    case True{}:
      {==}
    case False{}:
      {==}

def L.claim_merged_always_collides(b, s, f, u):
  match f u:
    case True{} _:
      {==}
    case False{} True{}:
      {==}
    case False{} False{}:
      {==}

def L.claim_blank_reclaimable(s):
  {==}

def L.claim_same_owner_reclaimable(b):
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def L.claim_unclassified_denies():
  {==}

# ---- 3. Resize membership proofs ----

def L.resize_retained():
  {==}

def L.resize_grown():
  {==}

def L.resize_stale():
  {==}

def L.resize_outside():
  {==}

# ---- 4. UNIQUE keep proofs ----

def L.unique_first_only(idx, first, cnt):
  {==}

def L.unique_exactly_once(idx, first, cnt):
  {==}

# ---- 5. Stable tie-break proofs ----

def L.stable_tie_nonzero_wins(ia, ib):
  {==}

def L.stable_tie_refl(i):
  %Equal.sym(Cmp, Nat.cmp(i, i), EQ{}, nat_cmp_eq(i)) : {K.tie_from_cmp(_) == K.TieEq{} : K.TieBreak}
  {==}

def L.stable_tie_lt(a, b, h):
  %Equal.sym(Cmp, Nat.cmp(a, b), LT{}, nat_cmp_lt_true(a, b, h)) : {K.tie_from_cmp(_) == K.TieLt{} : K.TieBreak}
  {==}

def L.stable_tie_gt(a, b, h):
  %Equal.sym(Cmp, Nat.cmp(a, b), GT{}, nat_cmp_gt_true(a, b, h)) : {K.tie_from_cmp(_) == K.TieGt{} : K.TieBreak}
  {==}

def L.stable_tie_antisymm(s, a, b):
  match s:
    case True{}:
      {==}
    case False{}:
      flip_cmp_eq(a, b)

# ---- 6. FILTER mask & result proofs ----

def L.filter_mask_error_propagates(t):
  {==}

def L.filter_mask_keep():
  {==}

def L.filter_mask_drop():
  {==}

def L.filter_result_kept_wins(n, has_fb):
  {==}

def L.filter_result_if_empty():
  {==}

def L.filter_result_calc_error():
  {==}

# ---- 7. Pivot type rank & group-key proofs ----

def L.type_rank_num():
  {==}

def L.type_rank_txt():
  {==}

def L.type_rank_err():
  {==}

def L.type_rank_blank():
  {==}

def L.group_key_rank_lt(ra, rb, snz, ia, ib, h):
  %Equal.sym(Cmp, Nat.cmp(ra, rb), LT{}, nat_cmp_lt_true(ra, rb, h)) : {K.compare_group_key.same(_, snz, ia, ib) == K.TieLt{} : K.TieBreak}
  {==}

def L.group_key_rank_gt(ra, rb, snz, ia, ib, h):
  %Equal.sym(Cmp, Nat.cmp(ra, rb), GT{}, nat_cmp_gt_true(ra, rb, h)) : {K.compare_group_key.same(_, snz, ia, ib) == K.TieGt{} : K.TieBreak}
  {==}

def L.group_key_same_rank_cmp(r, ia, ib):
  %Equal.sym(Cmp, Nat.cmp(r, r), EQ{}, nat_cmp_eq(r)) : {K.compare_group_key.same(_, True{}, ia, ib) == K.TieUseCmp{} : K.TieBreak}
  {==}

def L.group_key_same_rank_tie(r, ia, ib):
  %Equal.sym(Cmp, Nat.cmp(r, r), EQ{}, nat_cmp_eq(r)) : {K.compare_group_key.same(_, False{}, ia, ib) == K.stable_tie(False{}, ia, ib) : K.TieBreak}
  {==}

def L.group_key_antisymm(ra, rb, snz, ia, ib):
  match ra rb:
    case 0n 0n:
      L.stable_tie_antisymm(snz, ia, ib)
    case 0n 1n+_:
      {==}
    case 1n+_ 0n:
      {==}
    case 1n+ap 1n+bp:
      L.group_key_antisymm(ap, bp, snz, ia, ib)

# ---- 8. Pivot aggregate proofs ----

def L.agg_counta_non_blank():
  {==}

def L.agg_counta_txt():
  {==}

def L.agg_counta_err():
  {==}

def L.agg_counta_blank():
  {==}

def kind_num_eq(k: K.ValKind) -> {K.is_kind_num(k) == Nat.is_eq(K.type_rank(k), 0n) : Bool}:
  match k:
    case K.ValNum{}:
      {==}
    case K.ValTxt{}:
      {==}
    case K.ValErr{}:
      {==}
    case K.ValBlank{}:
      {==}

def L.agg_sum_num_only(k):
  kind_num_eq(k)

def L.agg_count_num_only(k):
  kind_num_eq(k)

def L.agg_average_num_only(k):
  kind_num_eq(k)

def L.agg_min_num_only(k):
  kind_num_eq(k)

def L.agg_max_num_only(k):
  kind_num_eq(k)

def L.agg_average_zero_div0():
  {==}

def L.agg_average_nonzero_ok(n):
  {==}

def L.agg_sum_always_ok(n):
  {==}

def L.agg_count_always_ok(n):
  {==}

def L.agg_counta_always_ok(n):
  {==}

def L.agg_min_always_ok(n):
  {==}

def L.agg_max_always_ok(n):
  {==}

# ---- 9. Batch claim collision scan proofs ----

def claim_one_bool(+a: Bool, +b: Bool, +s: Bool, +f: Bool, +u: Bool, +m: Bool) -> Bool:
  K.is_claim_collision(K.classify_claim(a, b, s, f, u, m))

law claim_one_bridge:
  for +a: Bool
  for +b: Bool
  for +s: Bool
  for +f: Bool
  for +u: Bool
  for +m: Bool
  {K.is_claim_collision(K.classify_claim(a, b, s, f, u, m))
    == L.spec_claim_is_blocked(K.ClaimInput{a, b, s, f, u, m}) : Bool}
def claim_one_bridge(a, b, s, f, u, m):
  match a b s f u m:
    case True{} _ _ _ _ _:
      {==}
    case False{} _ _ True{} _ _:
      {==}
    case False{} _ _ False{} True{} _:
      {==}
    case False{} _ _ False{} False{} True{}:
      {==}
    case False{} True{} _ False{} False{} False{}:
      {==}
    case False{} False{} True{} False{} False{} False{}:
      {==}
    case False{} False{} False{} False{} False{} False{}:
      {==}

law claim_go_eq:
  for +cs: List<&2, K.ClaimInput>
  for +found: Bool
  {K.has_claim_collision.go(cs, found) == Bool.or(found, L.spec_any_blocked(cs)) : Bool}
def claim_go_eq(cs, found):
  match cs found:
    case Nil{} True{}:
      {==}
    case Nil{} False{}:
      {==}
    case Con{_, _} True{}:
      {==}
    case Con{K.ClaimInput{a, b, s, f, u, m}, rest} False{}:
      %claim_one_bridge(a, b, s, f, u, m) : {K.has_claim_collision.go(rest, K.is_claim_collision(K.classify_claim(a, b, s, f, u, m))) == Bool.or(_, L.spec_any_blocked(rest)) : Bool}
      claim_go_eq(rest, K.is_claim_collision(K.classify_claim(a, b, s, f, u, m)))

def L.claim_scan_matches_spec(cs):
  claim_go_eq(cs, False{})

law bool_or_assoc:
  for +a: Bool
  for +b: Bool
  for +c: Bool
  {Bool.or(Bool.or(a, b), c) == Bool.or(a, Bool.or(b, c)) : Bool}
def bool_or_assoc(a, b, c):
  match a:
    case True{}:
      {==}
    case False{}:
      {==}

law spec_any_blocked_append:
  for +xs: List<&2, K.ClaimInput>
  for +ys: List<&2, K.ClaimInput>
  {L.spec_any_blocked(List.append(&2, K.ClaimInput, xs, ys))
    == Bool.or(L.spec_any_blocked(xs), L.spec_any_blocked(ys)) : Bool}
def spec_any_blocked_append(xs, ys):
  match xs:
    case Nil{}:
      {==}
    case Con{x, rest}:
      %Equal.sym(Bool, L.spec_any_blocked(List.append(&2, K.ClaimInput, rest, ys)), Bool.or(L.spec_any_blocked(rest), L.spec_any_blocked(ys)), spec_any_blocked_append(rest, ys)) : {Bool.or(L.spec_claim_is_blocked(x), _) == Bool.or(Bool.or(L.spec_claim_is_blocked(x), L.spec_any_blocked(rest)), L.spec_any_blocked(ys)) : Bool}
      Equal.sym(
        Bool,
        Bool.or(Bool.or(L.spec_claim_is_blocked(x), L.spec_any_blocked(rest)), L.spec_any_blocked(ys)),
        Bool.or(L.spec_claim_is_blocked(x), Bool.or(L.spec_any_blocked(rest), L.spec_any_blocked(ys))),
        bool_or_assoc(L.spec_claim_is_blocked(x), L.spec_any_blocked(rest), L.spec_any_blocked(ys)))

def L.claim_scan_append(xs, ys):
  %Equal.sym(Bool, K.has_claim_collision(xs), L.spec_any_blocked(xs), L.claim_scan_matches_spec(xs)) : {K.has_claim_collision(List.append(&2, K.ClaimInput, xs, ys)) == Bool.or(_, K.has_claim_collision(ys)) : Bool}
  %Equal.sym(Bool, K.has_claim_collision(ys), L.spec_any_blocked(ys), L.claim_scan_matches_spec(ys)) : {K.has_claim_collision(List.append(&2, K.ClaimInput, xs, ys)) == Bool.or(L.spec_any_blocked(xs), _) : Bool}
  eq_trans(
    Bool,
    K.has_claim_collision(List.append(&2, K.ClaimInput, xs, ys)),
    L.spec_any_blocked(List.append(&2, K.ClaimInput, xs, ys)),
    Bool.or(L.spec_any_blocked(xs), L.spec_any_blocked(ys)),
    L.claim_scan_matches_spec(List.append(&2, K.ClaimInput, xs, ys)),
    spec_any_blocked_append(xs, ys))

# ---- 10. PrepareSpillMutation scan proofs ----

law mut_owners_bridge:
  for +so: Bool
  for +po: Bool
  for +sa: Bool
  for +pa: Bool
  for +block: Bool
  {K.mut_owners_decision(so, po, sa, pa, block) == L.spec_mut_one(K.MutationFlag{so, po, sa, pa}, block) : K.MutationDecision}
def mut_owners_bridge(so, po, sa, pa, block):
  match so po sa pa block:
    case True{} _ _ _ _:
      {==}
    case False{} True{} _ _ _:
      {==}
    case False{} False{} True{} _ True{}:
      {==}
    case False{} False{} True{} True{} False{}:
      {==}
    case False{} False{} True{} False{} False{}:
      {==}
    case False{} False{} False{} True{} True{}:
      {==}
    case False{} False{} False{} True{} False{}:
      {==}
    case False{} False{} False{} False{} True{}:
      {==}
    case False{} False{} False{} False{} False{}:
      {==}

law mut_flag_bridge:
  for +f: K.MutationFlag
  for +block: Bool
  {K.mut_flag_decision(f, block) == L.spec_mut_one(f, block) : K.MutationDecision}
def mut_flag_bridge(f, block):
  match f:
    case K.MutationFlag{so, po, sa, pa}:
      mut_owners_bridge(so, po, sa, pa, block)

law mut_go_eq:
  for +fs: List<&2, K.MutationFlag>
  for +block: Bool
  for +found: K.MutationDecision
  {K.scan_mutation_decision.go(fs, block, found) == L.spec_mut_combine(found, L.spec_mut_scan(fs, block)) : K.MutationDecision}
def mut_go_eq(fs, block, found):
  match fs found:
    case _ K.MutSpillErr{}:
      {==}
    case _ K.MutPivotErr{}:
      {==}
    case Nil{} K.MutAllow{}:
      {==}
    case Con{f, rest} K.MutAllow{}:
      %mut_flag_bridge(f, block) : {K.scan_mutation_decision.go(rest, block, K.mut_flag_decision(f, block)) == L.spec_mut_combine(_, L.spec_mut_scan(rest, block)) : K.MutationDecision}
      mut_go_eq(rest, block, K.mut_flag_decision(f, block))

def L.mutation_scan_matches_spec(fs, block):
  mut_go_eq(fs, block, K.MutAllow{})

def only_mut_allow_prop(d: K.MutationDecision) -> Type:
  match d:
    case K.MutAllow{}:
      Unit
    case K.MutSpillErr{}:
      Empty
    case K.MutPivotErr{}:
      Empty

def only_mut_allow_ne_spill(e: {K.MutSpillErr{} == K.MutAllow{} : K.MutationDecision}) -> Empty:
  %Equal.sym(K.MutationDecision, K.MutSpillErr{}, K.MutAllow{}, e) : only_mut_allow_prop(_)
  Unit{}

def only_mut_allow_ne_pivot(e: {K.MutPivotErr{} == K.MutAllow{} : K.MutationDecision}) -> Empty:
  %Equal.sym(K.MutationDecision, K.MutPivotErr{}, K.MutAllow{}, e) : only_mut_allow_prop(_)
  Unit{}

def spec_mut_head_is_allow(
  d: K.MutationDecision, +rest_d: K.MutationDecision,
  hclean: {L.spec_mut_combine(d, rest_d) == K.MutAllow{} : K.MutationDecision}
) -> {d == K.MutAllow{} : K.MutationDecision}:
  match d:
    case K.MutAllow{}:
      {==}
    case K.MutSpillErr{}:
      Empty.absurd({K.MutSpillErr{} == K.MutAllow{} : K.MutationDecision}, only_mut_allow_ne_spill(hclean))
    case K.MutPivotErr{}:
      Empty.absurd({K.MutPivotErr{} == K.MutAllow{} : K.MutationDecision}, only_mut_allow_ne_pivot(hclean))

def spec_mut_rest_is_allow(
  +d: K.MutationDecision, +rest_d: K.MutationDecision,
  +hclean: {L.spec_mut_combine(d, rest_d) == K.MutAllow{} : K.MutationDecision}
) -> {rest_d == K.MutAllow{} : K.MutationDecision}:
  eq_trans(
    K.MutationDecision,
    rest_d,
    L.spec_mut_combine(d, rest_d),
    K.MutAllow{},
    Equal.cong(
      K.MutationDecision, K.MutationDecision,
      x => L.spec_mut_combine(x, rest_d),
      K.MutAllow{}, d,
      Equal.sym(K.MutationDecision, d, K.MutAllow{}, spec_mut_head_is_allow(d, rest_d, hclean))),
    hclean)

law spec_mut_scan_first:
  for +before: List<&2, K.MutationFlag>
  for +tail: List<&2, K.MutationFlag>
  for +block: Bool
  for +hclean: {L.spec_mut_scan(before, block) == K.MutAllow{} : K.MutationDecision}
  {L.spec_mut_scan(List.append(&2, K.MutationFlag, before, tail), block) == L.spec_mut_scan(tail, block) : K.MutationDecision}
def spec_mut_scan_first(before, tail, block, hclean):
  match before:
    case Nil{}:
      {==}
    case Con{b, rest}:
      %Equal.sym(K.MutationDecision, L.spec_mut_one(b, block), K.MutAllow{}, spec_mut_head_is_allow(L.spec_mut_one(b, block), L.spec_mut_scan(rest, block), hclean)) : {L.spec_mut_combine(_, L.spec_mut_scan(List.append(&2, K.MutationFlag, rest, tail), block)) == L.spec_mut_scan(tail, block) : K.MutationDecision}
      spec_mut_scan_first(rest, tail, block, spec_mut_rest_is_allow(L.spec_mut_one(b, block), L.spec_mut_scan(rest, block), hclean))

def L.mutation_scan_first_blocker_wins(before, f, after, block, hclean):
  eq_trans(
    K.MutationDecision,
    K.scan_mutation_decision(List.append(&2, K.MutationFlag, before, f <> after), block),
    L.spec_mut_scan(f <> after, block),
    K.scan_mutation_decision(f <> after, block),
    eq_trans(
      K.MutationDecision,
      K.scan_mutation_decision(List.append(&2, K.MutationFlag, before, f <> after), block),
      L.spec_mut_scan(List.append(&2, K.MutationFlag, before, f <> after), block),
      L.spec_mut_scan(f <> after, block),
      L.mutation_scan_matches_spec(List.append(&2, K.MutationFlag, before, f <> after), block),
      spec_mut_scan_first(before, f <> after, block, hclean)),
    Equal.sym(K.MutationDecision, K.scan_mutation_decision(f <> after, block), L.spec_mut_scan(f <> after, block), L.mutation_scan_matches_spec(f <> after, block)))

def L.cell_edit_matches_spec(sp, ro, ul, meta):
  match sp ro ul meta:
    case _ _ _ True{}:
      {==}
    case _ True{} _ False{}:
      {==}
    case True{} False{} False{} False{}:
      {==}
    case True{} False{} True{} False{}:
      {==}
    case False{} False{} False{} False{}:
      {==}
    case False{} False{} True{} False{}:
      {==}

def L.cell_edit_meta_always_allowed(sp, ro, ul):
  match sp ro ul:
    case False{} False{} False{}:
      {==}
    case False{} False{} True{}:
      {==}
    case False{} True{} False{}:
      {==}
    case False{} True{} True{}:
      {==}
    case True{} False{} False{}:
      {==}
    case True{} False{} True{}:
      {==}
    case True{} True{} False{}:
      {==}
    case True{} True{} True{}:
      {==}

def L.cell_edit_readonly_blocks(sp, ul):
  match sp ul:
    case False{} False{}:
      {==}
    case False{} True{}:
      {==}
    case True{} False{}:
      {==}
    case True{} True{}:
      {==}

def L.cell_edit_protected_locked_blocks():
  {==}

def L.cell_edit_protected_unlocked_allows():
  {==}

def L.cell_edit_unprotected_writable_allows(ul):
  match ul:
    case True{}:
      {==}
    case False{}:
      {==}
