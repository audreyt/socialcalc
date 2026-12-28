import Base
import ./kernel.bend as K
import ./LAWS.bend as L

# ---- Contradiction and basic helpers ----

def only_true(b: Bool) -> Type:
  match b:
    case True{}:
      Unit
    case False{}:
      Empty

def clash_tf(e: {True{} == False{} : Bool}) -> Empty:
  %e : only_true(_)
  Unit{}

def only_false(b: Bool) -> Type:
  match b:
    case False{}:
      Unit
    case True{}:
      Empty

def clash_ft(e: {False{} == True{} : Bool}) -> Empty:
  %e : only_false(_)
  Unit{}

def unwrap_maybe(-A: Data, m: Maybe<&2, A>, fallback: A) -> A:
  match m:
    case None{}:
      fallback
    case Some{x}:
      x

law some_inj:
  for -A: Data
  for +x: A
  for +y: A
  for e: {Some{x} == Some{y} : Maybe<&2, A>}
  {x == y : A}
def some_inj(A, x, y, e):
  Equal.cong(Maybe<&2, A>, A, m => unwrap_maybe(A, m, x), Some{x}, Some{y}, e)

law none_ne_some:
  for -A: Data
  for +x: A
  for e: {None{} == Some{x} : Maybe<&2, A>}
  Empty
def none_ne_some(A, x, e):
  clash_ft(Equal.cong(Maybe<&2, A>, Bool, m => Maybe.is_some(&2, A, m), None{}, Some{x}, e))

# ---- Booleans ----

law or_true_r:
  for +a: Bool
  {Bool.or(a, True{}) == True{} : Bool}
def or_true_r(a):
  match a:
    case True{}:
      {==}
    case False{}:
      {==}

law and_true_r:
  for +a: Bool
  {Bool.and(a, True{}) == a : Bool}
def and_true_r(a):
  match a:
    case True{}:
      {==}
    case False{}:
      {==}

law and_false_r:
  for +a: Bool
  {Bool.and(a, False{}) == False{} : Bool}
def and_false_r(a):
  match a:
    case True{}:
      {==}
    case False{}:
      {==}

law and_true:
  for +a: Bool
  for +b: Bool
  for ha: {a == True{} : Bool}
  for hb: {b == True{} : Bool}
  {Bool.and(a, b) == True{} : Bool}
def and_true(a, b, ha, hb):
  match a:
    case True{}:
      hb
    case False{}:
      Empty.absurd({False{} == True{} : Bool}, clash_ft(ha))

law and_left:
  for +a: Bool
  for +b: Bool
  for h: {Bool.and(a, b) == True{} : Bool}
  {a == True{} : Bool}
def and_left(a, b, h):
  match a:
    case True{}:
      {==}
    case False{}:
      h

law and_right:
  for +a: Bool
  for +b: Bool
  for h: {Bool.and(a, b) == True{} : Bool}
  {b == True{} : Bool}
def and_right(a, b, h):
  match a:
    case True{}:
      h
    case False{}:
      Empty.absurd({b == True{} : Bool}, clash_ft(h))

# ---- Natural numbers ----

law ge_zero:
  for +n: Nat
  {Nat.is_ge(n, 0n) == True{} : Bool}
def ge_zero(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      {==}

law ge_refl:
  for +n: Nat
  {Nat.is_ge(n, n) == True{} : Bool}
def ge_refl(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      ge_refl(p)

law le_refl:
  for +n: Nat
  {Nat.is_le(n, n) == True{} : Bool}
def le_refl(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      le_refl(p)

law gt_not_le:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_gt(a, b) == True{} : Bool}
  {Nat.is_le(a, b) == False{} : Bool}
def gt_not_le(a, b, h):
  match a b:
    case 0n 0n:
      Empty.absurd({Nat.is_le(0n, 0n) == False{} : Bool}, clash_ft(h))
    case 0n 1n+bp:
      Empty.absurd({Nat.is_le(0n, 1n+bp) == False{} : Bool}, clash_ft(h))
    case 1n+ap 0n:
      {==}
    case 1n+ap 1n+bp:
      gt_not_le(ap, bp, h)

law lt_not_ge:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_lt(a, b) == True{} : Bool}
  {Nat.is_ge(a, b) == False{} : Bool}
def lt_not_ge(a, b, h):
  match a b:
    case 0n 0n:
      Empty.absurd({Nat.is_ge(0n, 0n) == False{} : Bool}, clash_ft(h))
    case 0n 1n+bp:
      {==}
    case 1n+ap 0n:
      Empty.absurd({Nat.is_ge(1n+ap, 0n) == False{} : Bool}, clash_ft(h))
    case 1n+ap 1n+bp:
      lt_not_ge(ap, bp, h)

law ge_implies_le_false_lt:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_ge(a, b) == True{} : Bool}
  {Nat.is_lt(a, b) == False{} : Bool}
def ge_implies_le_false_lt(a, b, h):
  match a b:
    case 0n 0n:
      {==}
    case 0n 1n+bp:
      Empty.absurd({Nat.is_lt(0n, 1n+bp) == False{} : Bool}, clash_ft(h))
    case 1n+ap 0n:
      {==}
    case 1n+ap 1n+bp:
      ge_implies_le_false_lt(ap, bp, h)

law le_of_lt:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_lt(a, b) == True{} : Bool}
  {Nat.is_le(a, b) == True{} : Bool}
def le_of_lt(a, b, h):
  match a b:
    case 0n 0n:
      Empty.absurd({Nat.is_le(0n, 0n) == True{} : Bool}, clash_ft(h))
    case 0n 1n+bp:
      {==}
    case 1n+ap 0n:
      Empty.absurd({Nat.is_le(1n+ap, 0n) == True{} : Bool}, clash_ft(h))
    case 1n+ap 1n+bp:
      le_of_lt(ap, bp, h)

law ge_of_gt:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_gt(a, b) == True{} : Bool}
  {Nat.is_ge(a, b) == True{} : Bool}
def ge_of_gt(a, b, h):
  match a b:
    case 0n 0n:
      Empty.absurd({Nat.is_ge(0n, 0n) == True{} : Bool}, clash_ft(h))
    case 0n 1n+bp:
      Empty.absurd({Nat.is_ge(0n, 1n+bp) == True{} : Bool}, clash_ft(h))
    case 1n+ap 0n:
      {==}
    case 1n+ap 1n+bp:
      ge_of_gt(ap, bp, h)

law sub_zero:
  for +n: Nat
  {Nat.sub(n, 0n) == n : Nat}
def sub_zero(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      {==}

law add_zero:
  for +a: Nat
  {Nat.add(a, 0n) == a : Nat}
def add_zero(a):
  match a:
    case 0n:
      {==}
    case 1n+p:
      %add_zero(p) : {1n+Nat.add(p, 0n) == 1n+_ : Nat}
      {==}

law add_succ:
  for +a: Nat
  for +b: Nat
  {Nat.add(a, 1n+b) == 1n+Nat.add(a, b) : Nat}
def add_succ(a, b):
  match a:
    case 0n:
      {==}
    case 1n+p:
      %add_succ(p, b) : {1n+Nat.add(p, 1n+b) == 1n+_ : Nat}
      {==}

law add_comm:
  for +a: Nat
  for +b: Nat
  {Nat.add(a, b) == Nat.add(b, a) : Nat}
def add_comm(a, b):
  match a:
    case 0n:
      Equal.sym(Nat, Nat.add(b, 0n), b, add_zero(b))
    case 1n+p:
      %Equal.sym(Nat, Nat.add(b, 1n+p), 1n+Nat.add(b, p), add_succ(b, p)) : {1n+Nat.add(p, b) == _ : Nat}
      %add_comm(p, b) : {1n+Nat.add(p, b) == 1n+_ : Nat}
      {==}

law sub_add_le:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(b, a) == True{} : Bool}
  {Nat.add(Nat.sub(a, b), b) == a : Nat}
def sub_add_le(a, b, h):
  match a b:
    case 0n 0n:
      {==}
    case 0n 1n+bp:
      Empty.absurd({Nat.add(Nat.sub(0n, 1n+bp), 1n+bp) == 0n : Nat}, clash_ft(h))
    case 1n+ap 0n:
      add_zero(1n+ap)
    case 1n+ap 1n+bp:
      %Equal.sym(Nat, Nat.add(Nat.sub(ap, bp), 1n+bp), 1n+Nat.add(Nat.sub(ap, bp), bp), add_succ(Nat.sub(ap, bp), bp)) : {_ == 1n+ap : Nat}
      %sub_add_le(ap, bp, h) : {1n+Nat.add(Nat.sub(ap, bp), bp) == 1n+_ : Nat}
      {==}

law lt_self_succ:
  for +n: Nat
  {Nat.is_lt(n, 1n+n) == True{} : Bool}
def lt_self_succ(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      lt_self_succ(p)

law lt_succ_of_le:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.is_lt(a, 1n+b) == True{} : Bool}
def lt_succ_of_le(a, b, h):
  match a b:
    case 0n _:
      {==}
    case 1n+ap 0n:
      Empty.absurd({Nat.is_lt(1n+ap, 1n) == True{} : Bool}, clash_ft(h))
    case 1n+ap 1n+bp:
      lt_succ_of_le(ap, bp, h)

law sub_one_lt:
  for +m: Nat
  for +ext: Nat
  for h1: {Nat.is_ge(m, 1n) == True{} : Bool}
  for h2: {Nat.is_le(m, ext) == True{} : Bool}
  {Nat.is_lt(Nat.sub(m, 1n), ext) == True{} : Bool}
def sub_one_lt(m, ext, h1, h2):
  match m ext:
    case 0n _:
      Empty.absurd({Nat.is_lt(Nat.sub(0n, 1n), ext) == True{} : Bool}, clash_ft(h1))
    case 1n+mp 0n:
      Empty.absurd({Nat.is_lt(Nat.sub(1n+mp, 1n), 0n) == True{} : Bool}, clash_ft(h2))
    case 1n+mp 1n+ep:
      %Equal.sym(Nat, Nat.sub(mp, 0n), mp, sub_zero(mp)) : {Nat.is_lt(_, 1n+ep) == True{} : Bool}
      lt_succ_of_le(mp, ep, h2)

law sub_le_self:
  for +a: Nat
  for +b: Nat
  {Nat.is_le(Nat.sub(a, b), a) == True{} : Bool}
def sub_le_self(a, b):
  match a b:
    case 0n _:
      {==}
    case 1n+ap 0n:
      le_refl(1n+ap)
    case 1n+ap 1n+bp:
      le_of_lt(Nat.sub(ap, bp), 1n+ap, lt_succ_of_le(Nat.sub(ap, bp), ap, sub_le_self(ap, bp)))

def sub_lt_of_pos_step(+ep: Nat, +mp: Nat, +h2: {Nat.is_le(mp, ep) == True{} : Bool}) -> {Nat.is_lt(Nat.sub(ep, mp), 1n+ep) == True{} : Bool}:
  match ep mp:
    case _ 0n:
      %Equal.sym(Nat, Nat.sub(ep, 0n), ep, sub_zero(ep)) : {Nat.is_lt(_, 1n+ep) == True{} : Bool}
      lt_self_succ(ep)
    case 0n 1n+mpp:
      Empty.absurd({Nat.is_lt(Nat.sub(0n, 1n+mpp), 1n) == True{} : Bool}, clash_ft(h2))
    case 1n+epp 1n+mpp:
      lt_succ_of_le(Nat.sub(epp, mpp), 1n+epp, le_of_lt(Nat.sub(epp, mpp), 1n+epp, lt_succ_of_le(Nat.sub(epp, mpp), epp, sub_le_self(epp, mpp))))

law sub_lt_of_pos:
  for +ext: Nat
  for +m: Nat
  for h1: {Nat.is_ge(m, 1n) == True{} : Bool}
  for h2: {Nat.is_le(m, ext) == True{} : Bool}
  {Nat.is_lt(Nat.sub(ext, m), ext) == True{} : Bool}
def sub_lt_of_pos(ext, m, h1, h2):
  match ext m:
    case _ 0n:
      Empty.absurd({Nat.is_lt(Nat.sub(ext, 0n), ext) == True{} : Bool}, clash_ft(h1))
    case 0n 1n+mp:
      Empty.absurd({Nat.is_lt(Nat.sub(0n, 1n+mp), 0n) == True{} : Bool}, clash_ft(h2))
    case 1n+ep 1n+mp:
      sub_lt_of_pos_step(ep, mp, h2)

# ---- Helper lemmas for kernel primitives ----

def min_if_eq(le: Bool, +a: Nat, +b: Nat) -> {K.min_nat.if(le, a, b) == Bool.pick(Nat, le, a, b) : Nat}:
  match le:
    case True{}:
      {==}
    case False{}:
      {==}

law min_nat_eq_spec:
  for +a: Nat
  for +b: Nat
  {K.min_nat(a, b) == L.spec_min(a, b) : Nat}
def min_nat_eq_spec(a, b):
  min_if_eq(Nat.is_le(a, b), a, b)

def min_nat_le_r_go(+le: Bool, +a: Nat, +b: Nat, +h: {le == Nat.is_le(a, b) : Bool}) -> {Nat.is_le(Bool.pick(Nat, le, a, b), b) == True{} : Bool}:
  match le:
    case True{}:
      Equal.sym(Bool, True{}, Nat.is_le(a, b), h)
    case False{}:
      le_refl(b)

law min_nat_le_r:
  for +a: Nat
  for +b: Nat
  {Nat.is_le(K.min_nat(a, b), b) == True{} : Bool}
def min_nat_le_r(a, b):
  %Equal.sym(Nat, K.min_nat(a, b), L.spec_min(a, b), min_nat_eq_spec(a, b)) : {Nat.is_le(_, b) == True{} : Bool}
  min_nat_le_r_go(Nat.is_le(a, b), a, b, {==})

def max_if_eq(ge: Bool, +a: Nat, +b: Nat) -> {K.max_nat.if(ge, a, b) == Bool.pick(Nat, ge, a, b) : Nat}:
  match ge:
    case True{}:
      {==}
    case False{}:
      {==}

law max_nat_eq_spec:
  for +a: Nat
  for +b: Nat
  {K.max_nat(a, b) == L.spec_max(a, b) : Nat}
def max_nat_eq_spec(a, b):
  max_if_eq(Nat.is_ge(a, b), a, b)

def add_sat_if_eq(over: Bool, +acc: Nat, +delta: Nat) -> {K.add_sat.if(over, acc, delta) == Bool.pick(Nat, over, acc, Nat.add(acc, delta)) : Nat}:
  match over:
    case True{}:
      {==}
    case False{}:
      {==}

law add_sat_eq_spec:
  for +acc: Nat
  for +delta: Nat
  for +limit: Nat
  {K.add_sat(acc, delta, limit) == L.spec_add_sat(acc, delta, limit) : Nat}
def add_sat_eq_spec(acc, delta, limit):
  add_sat_if_eq(Nat.is_gt(acc, limit), acc, delta)

def ceil_rem_eq(rem: Nat, +q: Nat) -> {K.ceil_div.rem(rem, q) == L.spec_ceil_rem(rem, q) : Nat}:
  match rem:
    case 0n:
      {==}
    case 1n+rp:
      {==}

law ceil_div_eq_spec:
  for +a: Nat
  for +b: Nat
  {K.ceil_div(a, b) == L.spec_ceil_div(a, b) : Nat}
def ceil_div_eq_spec(a, b):
  match b:
    case 0n:
      {==}
    case 1n+bp:
      ceil_rem_eq(Nat.mod(a, 1n+bp), Nat.div(a, 1n+bp))

# ---- List helpers ----

law append_nil:
  for -A: Data
  for +xs: List<&2, A>
  {List.append(&2, A, xs, Nil{}) == xs : List<&2, A>}
def append_nil(A, xs):
  match xs:
    case Nil{}:
      {==}
    case Con{x, rest}:
      %append_nil(A, rest) : {Con{x, List.append(&2, A, rest, Nil{})} == Con{x, _} : List<&2, A>}
      {==}

law append_assoc:
  for -A: Data
  for +xs: List<&2, A>
  for +ys: List<&2, A>
  for +zs: List<&2, A>
  {List.append(&2, A, List.append(&2, A, xs, ys), zs) == List.append(&2, A, xs, List.append(&2, A, ys, zs)) : List<&2, A>}
def append_assoc(A, xs, ys, zs):
  match xs:
    case Nil{}:
      {==}
    case Con{x, rest}:
      %append_assoc(A, rest, ys, zs) : {Con{x, List.append(&2, A, List.append(&2, A, rest, ys), zs)} == Con{x, _} : List<&2, A>}
      {==}

law rev_go_spec:
  for -A: Data
  for +xs: List<&2, A>
  for +acc: List<&2, A>
  {List.reverse.go(&2, A, xs, acc) == List.append(&2, A, List.reverse(&2, A, xs), acc) : List<&2, A>}
def rev_go_spec(A, xs, acc):
  match xs:
    case Nil{}:
      {==}
    case Con{x, rest}:
      %Equal.sym(List<&2, A>, List.reverse.go(&2, A, rest, Con{x, acc}), List.append(&2, A, List.reverse(&2, A, rest), Con{x, acc}), rev_go_spec(A, rest, Con{x, acc})) : {_ == List.append(&2, A, List.reverse.go(&2, A, rest, Con{x, Nil{}}), acc) : List<&2, A>}
      %Equal.sym(List<&2, A>, List.reverse.go(&2, A, rest, Con{x, Nil{}}), List.append(&2, A, List.reverse(&2, A, rest), Con{x, Nil{}}), rev_go_spec(A, rest, Con{x, Nil{}})) : {List.append(&2, A, List.reverse(&2, A, rest), Con{x, acc}) == List.append(&2, A, _, acc) : List<&2, A>}
      Equal.sym(List<&2, A>, List.append(&2, A, List.append(&2, A, List.reverse(&2, A, rest), Con{x, Nil{}}), acc), List.append(&2, A, List.reverse(&2, A, rest), Con{x, acc}), append_assoc(A, List.reverse(&2, A, rest), Con{x, Nil{}}, acc))

law rev_cons:
  for -A: Data
  for +x: A
  for +xs: List<&2, A>
  {List.reverse(&2, A, Con{x, xs}) == List.append(&2, A, List.reverse(&2, A, xs), Con{x, Nil{}}) : List<&2, A>}
def rev_cons(A, x, xs):
  rev_go_spec(A, xs, Con{x, Nil{}})

# ---- 1. plan_rect ----

def plan_rect_cells_eq(ok: Bool, +r: Nat, +c: Nat) -> {K.plan_rect.cells(ok, r, c) == Bool.pick(K.DimOut, ok, K.DimOk{r, c}, K.DimNum{}) : K.DimOut}:
  match ok:
    case True{}:
      {==}
    case False{}:
      {==}

def plan_rect_bounds_eq(ib: Bool, +r: Nat, +c: Nat, +mx: Nat) -> {K.plan_rect.bounds(ib, r, c, mx) == Bool.pick(K.DimOut, ib, Bool.pick(K.DimOut, Nat.is_le(Nat.mul(r, c), mx), K.DimOk{r, c}, K.DimNum{}), K.DimNum{}) : K.DimOut}:
  match ib:
    case True{}:
      plan_rect_cells_eq(Nat.is_le(Nat.mul(r, c), mx), r, c)
    case False{}:
      {==}

def plan_rect_pos_eq(pos: Bool, +r: Nat, +c: Nat, +mc: Nat, +mr: Nat, +mx: Nat) -> {K.plan_rect.positive(pos, r, c, mc, mr, mx) == Bool.pick(K.DimOut, pos, Bool.pick(K.DimOut, Bool.and(Nat.is_le(c, mc), Nat.is_le(r, mr)), Bool.pick(K.DimOut, Nat.is_le(Nat.mul(r, c), mx), K.DimOk{r, c}, K.DimNum{}), K.DimNum{}), K.DimValue{}) : K.DimOut}:
  match pos:
    case True{}:
      plan_rect_bounds_eq(Bool.and(Nat.is_le(c, mc), Nat.is_le(r, mr)), r, c, mx)
    case False{}:
      {==}

def L.plan_rect_matches_spec(rows, cols, max_col, max_row, max_cells):
  plan_rect_pos_eq(Bool.and(Nat.is_ge(rows, 1n), Nat.is_ge(cols, 1n)), rows, cols, max_col, max_row, max_cells)

def L.plan_rect_zero_rows(cols, max_col, max_row, max_cells):
  {==}

def L.plan_rect_zero_cols(rows, max_col, max_row, max_cells):
  match rows:
    case 0n:
      {==}
    case 1n+rp:
      %Equal.sym(Bool, Bool.and(Nat.is_ge(1n+rp, 1n), False{}), False{}, and_false_r(Nat.is_ge(1n+rp, 1n))) : {K.plan_rect.positive(_, 1n+rp, 0n, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}
      {==}

def L.plan_rect_col_over_num(rows, cols, max_col, max_row, max_cells, rpos, cover):
  match cols max_col:
    case 0n 0n:
      Empty.absurd({K.plan_rect(rows, 0n, 0n, max_row, max_cells) == K.DimNum{} : K.DimOut}, clash_ft(cover))
    case 0n 1n+mc:
      Empty.absurd({K.plan_rect(rows, 0n, 1n+mc, max_row, max_cells) == K.DimNum{} : K.DimOut}, clash_ft(cover))
    case 1n+cp mc:
      %Equal.sym(K.DimOut, K.plan_rect(rows, 1n+cp, mc, max_row, max_cells), L.spec_plan_rect(rows, 1n+cp, mc, max_row, max_cells), L.plan_rect_matches_spec(rows, 1n+cp, mc, max_row, max_cells)) : {_ == K.DimNum{} : K.DimOut}
      %Equal.sym(Bool, Nat.is_ge(cp, 0n), True{}, ge_zero(cp)) : {Bool.pick(K.DimOut, Bool.and(Nat.is_ge(rows, 1n), _), Bool.pick(K.DimOut, Bool.and(Nat.is_le(1n+cp, mc), Nat.is_le(rows, max_row)), Bool.pick(K.DimOut, Nat.is_le(Nat.mul(rows, 1n+cp), max_cells), K.DimOk{rows, 1n+cp}, K.DimNum{}), K.DimNum{}), K.DimValue{}) == K.DimNum{} : K.DimOut}
      %Equal.sym(Bool, Nat.is_le(1n+cp, mc), False{}, gt_not_le(1n+cp, mc, cover)) : {Bool.pick(K.DimOut, Bool.and(Nat.is_ge(rows, 1n), True{}), Bool.pick(K.DimOut, Bool.and(_, Nat.is_le(rows, max_row)), Bool.pick(K.DimOut, Nat.is_le(Nat.mul(rows, 1n+cp), max_cells), K.DimOk{rows, 1n+cp}, K.DimNum{}), K.DimNum{}), K.DimValue{}) == K.DimNum{} : K.DimOut}
      %Equal.sym(Bool, Nat.is_ge(rows, 1n), True{}, rpos) : {Bool.pick(K.DimOut, Bool.and(_, True{}), K.DimNum{}, K.DimValue{}) == K.DimNum{} : K.DimOut}
      {==}

def L.plan_rect_row_over_num(rows, cols, max_col, max_row, max_cells, cpos, rover):
  match rows max_row:
    case 0n 0n:
      Empty.absurd({K.plan_rect(0n, cols, max_col, 0n, max_cells) == K.DimNum{} : K.DimOut}, clash_ft(rover))
    case 0n 1n+mr:
      Empty.absurd({K.plan_rect(0n, cols, max_col, 1n+mr, max_cells) == K.DimNum{} : K.DimOut}, clash_ft(rover))
    case 1n+rp mr:
      %Equal.sym(K.DimOut, K.plan_rect(1n+rp, cols, max_col, mr, max_cells), L.spec_plan_rect(1n+rp, cols, max_col, mr, max_cells), L.plan_rect_matches_spec(1n+rp, cols, max_col, mr, max_cells)) : {_ == K.DimNum{} : K.DimOut}
      %Equal.sym(Bool, Nat.is_ge(rp, 0n), True{}, ge_zero(rp)) : {Bool.pick(K.DimOut, Bool.and(_, Nat.is_ge(cols, 1n)), Bool.pick(K.DimOut, Bool.and(Nat.is_le(cols, max_col), Nat.is_le(1n+rp, mr)), Bool.pick(K.DimOut, Nat.is_le(Nat.mul(1n+rp, cols), max_cells), K.DimOk{1n+rp, cols}, K.DimNum{}), K.DimNum{}), K.DimValue{}) == K.DimNum{} : K.DimOut}
      %Equal.sym(Bool, Nat.is_le(1n+rp, mr), False{}, gt_not_le(1n+rp, mr, rover)) : {Bool.pick(K.DimOut, Bool.and(True{}, Nat.is_ge(cols, 1n)), Bool.pick(K.DimOut, Bool.and(Nat.is_le(cols, max_col), _), Bool.pick(K.DimOut, Nat.is_le(Nat.mul(1n+rp, cols), max_cells), K.DimOk{1n+rp, cols}, K.DimNum{}), K.DimNum{}), K.DimValue{}) == K.DimNum{} : K.DimOut}
      %Equal.sym(Bool, Bool.and(Nat.is_le(cols, max_col), False{}), False{}, and_false_r(Nat.is_le(cols, max_col))) : {Bool.pick(K.DimOut, Bool.and(True{}, Nat.is_ge(cols, 1n)), Bool.pick(K.DimOut, _, Bool.pick(K.DimOut, Nat.is_le(Nat.mul(1n+rp, cols), max_cells), K.DimOk{1n+rp, cols}, K.DimNum{}), K.DimNum{}), K.DimValue{}) == K.DimNum{} : K.DimOut}
      %Equal.sym(Bool, Nat.is_ge(cols, 1n), True{}, cpos) : {Bool.pick(K.DimOut, Bool.and(True{}, _), K.DimNum{}, K.DimValue{}) == K.DimNum{} : K.DimOut}
      {==}

def L.plan_rect_max_col_ok():
  {==}

def L.plan_rect_max_col_over():
  {==}

def L.plan_rect_max_row_ok():
  {==}

def L.plan_rect_max_row_over():
  {==}

def L.plan_rect_max_cells_ok():
  {==}

def pick_dim_num(b: Bool) -> {Bool.pick(K.DimOut, b, K.DimNum{}, K.DimNum{}) == K.DimNum{} : K.DimOut}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def L.plan_rect_max_cells_over(rows, cols, max_col, max_row, max_cells, rpos, cpos, over):
  %Equal.sym(K.DimOut, K.plan_rect(rows, cols, max_col, max_row, max_cells), L.spec_plan_rect(rows, cols, max_col, max_row, max_cells), L.plan_rect_matches_spec(rows, cols, max_col, max_row, max_cells)) : {_ == K.DimNum{} : K.DimOut}
  %Equal.sym(Bool, Nat.is_ge(rows, 1n), True{}, rpos) : {Bool.pick(K.DimOut, Bool.and(_, Nat.is_ge(cols, 1n)), Bool.pick(K.DimOut, Bool.and(Nat.is_le(cols, max_col), Nat.is_le(rows, max_row)), Bool.pick(K.DimOut, Nat.is_le(Nat.mul(rows, cols), max_cells), K.DimOk{rows, cols}, K.DimNum{}), K.DimNum{}), K.DimValue{}) == K.DimNum{} : K.DimOut}
  %Equal.sym(Bool, Nat.is_ge(cols, 1n), True{}, cpos) : {Bool.pick(K.DimOut, Bool.and(True{}, _), Bool.pick(K.DimOut, Bool.and(Nat.is_le(cols, max_col), Nat.is_le(rows, max_row)), Bool.pick(K.DimOut, Nat.is_le(Nat.mul(rows, cols), max_cells), K.DimOk{rows, cols}, K.DimNum{}), K.DimNum{}), K.DimValue{}) == K.DimNum{} : K.DimOut}
  %Equal.sym(Bool, Nat.is_le(Nat.mul(rows, cols), max_cells), False{}, gt_not_le(Nat.mul(rows, cols), max_cells, over)) : {Bool.pick(K.DimOut, Bool.and(Nat.is_le(cols, max_col), Nat.is_le(rows, max_row)), Bool.pick(K.DimOut, _, K.DimOk{rows, cols}, K.DimNum{}), K.DimNum{}) == K.DimNum{} : K.DimOut}
  pick_dim_num(Bool.and(Nat.is_le(cols, max_col), Nat.is_le(rows, max_row)))

def L.plan_rect_zero_beats_bounds_r(cols, max_col, max_row, max_cells, over):
  {==}

def L.plan_rect_zero_beats_bounds_c(rows, max_col, max_row, max_cells, over):
  L.plan_rect_zero_cols(rows, max_col, max_row, max_cells)

# ---- 2. TRANSPOSE ----

def L.transpose_dims_swap(r, c):
  {==}

def L.transpose_dims_involution(r, c):
  {==}

def L.transpose_pos_swap(r, c):
  {==}

def L.transpose_pos_involution(r, c):
  {==}

# ---- 3. CHOOSECOLS / CHOOSEROWS ----

def choose_one_ok_eq(ok: Bool, dir: K.Dir, +ext: Nat, +mag: Nat) -> {K.choose_one.ok(ok, dir, ext, mag) == Bool.pick(Maybe<&2, Nat>, ok, L.spec_choose_dir(dir, ext, mag), None{}) : Maybe<&2, Nat>}:
  match ok:
    case False{}:
      {==}
    case True{}:
      match dir:
        case K.Fwd{}:
          {==}
        case K.Rev{}:
          {==}

law choose_one_eq_spec:
  for +ext: Nat
  for +s: K.Signed
  {K.choose_one(ext, s) == L.spec_choose_one(ext, s) : Maybe<&2, Nat>}
def choose_one_eq_spec(ext, s):
  match s:
    case K.Signed{dir, mag}:
      choose_one_ok_eq(Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext)), dir, ext, mag)

def append_maybe_rev(acc: List<&2, Nat>, tail: Maybe<&2, List<&2, Nat>>) -> Maybe<&2, List<&2, Nat>>:
  match tail:
    case None{}:
      None{}
    case Some{xs}:
      Some{List.append(&2, Nat, List.reverse(&2, Nat, acc), xs)}

law choose_go_none:
  for +ext: Nat
  for +idxs: List<&2, K.Signed>
  {K.choose_indices.go(ext, idxs, None{}) == None{} : Maybe<&2, List<&2, Nat>>}
def choose_go_none(ext, idxs):
  match idxs:
    case Nil{}:
      {==}
    case Con{s, rest}:
      {==}

law choose_acc_none:
  for +xs: List<&2, Nat>
  {K.choose_indices.acc(None{}, Some{xs}) == None{} : Maybe<&2, List<&2, Nat>>}
def choose_acc_none(xs):
  {==}

law choose_go_spec:
  for +ext: Nat
  for +idxs: List<&2, K.Signed>
  for +acc: List<&2, Nat>
  {K.choose_indices.go(ext, idxs, Some{acc}) == append_maybe_rev(acc, L.spec_choose_list(ext, idxs)) : Maybe<&2, List<&2, Nat>>}
def choose_go_step_tl(+ext: Nat, +rest: List<&2, K.Signed>, +acc: List<&2, Nat>, +idx: Nat, +tl: Maybe<&2, List<&2, Nat>>) -> {append_maybe_rev(Con{idx, acc}, tl) == append_maybe_rev(acc, L.spec_cons_maybe(Some{idx}, tl)) : Maybe<&2, List<&2, Nat>>}:
  match tl:
    case None{}:
      {==}
    case Some{xs}:
      %Equal.sym(List<&2, Nat>, List.reverse(&2, Nat, Con{idx, acc}), List.append(&2, Nat, List.reverse(&2, Nat, acc), Con{idx, Nil{}}), rev_cons(Nat, idx, acc)) : {Some{List.append(&2, Nat, _, xs)} == Some{List.append(&2, Nat, List.reverse(&2, Nat, acc), Con{idx, xs})} : Maybe<&2, List<&2, Nat>>}
      Equal.cong(List<&2, Nat>, Maybe<&2, List<&2, Nat>>, l => Some{l}, List.append(&2, Nat, List.append(&2, Nat, List.reverse(&2, Nat, acc), Con{idx, Nil{}}), xs), List.append(&2, Nat, List.reverse(&2, Nat, acc), Con{idx, xs}), append_assoc(Nat, List.reverse(&2, Nat, acc), Con{idx, Nil{}}, xs))

def choose_go_step(+ext: Nat, +s: K.Signed, +rest: List<&2, K.Signed>, +acc: List<&2, Nat>, +p: Maybe<&2, Nat>, +tl: Maybe<&2, List<&2, Nat>>, +ih: {K.choose_indices.go(ext, rest, Some{Con{unwrap_maybe(Nat, p, 0n), acc}}) == append_maybe_rev(Con{unwrap_maybe(Nat, p, 0n), acc}, tl) : Maybe<&2, List<&2, Nat>>}) -> {K.choose_indices.go(ext, rest, K.choose_indices.acc(p, Some{acc})) == append_maybe_rev(acc, L.spec_cons_maybe(p, tl)) : Maybe<&2, List<&2, Nat>>}:
  match p:
    case None{}:
      choose_go_none(ext, rest)
    case Some{idx}:
      %Equal.sym(Maybe<&2, List<&2, Nat>>, K.choose_indices.go(ext, rest, Some{Con{idx, acc}}), append_maybe_rev(Con{idx, acc}, tl), ih) : {_ == append_maybe_rev(acc, L.spec_cons_maybe(Some{idx}, tl)) : Maybe<&2, List<&2, Nat>>}
      choose_go_step_tl(ext, rest, acc, idx, tl)

def choose_go_spec(ext, idxs, acc):
  match idxs:
    case Nil{}:
      Equal.cong(List<&2, Nat>, Maybe<&2, List<&2, Nat>>, l => Some{l}, List.reverse(&2, Nat, acc), List.append(&2, Nat, List.reverse(&2, Nat, acc), Nil{}), Equal.sym(List<&2, Nat>, List.append(&2, Nat, List.reverse(&2, Nat, acc), Nil{}), List.reverse(&2, Nat, acc), append_nil(Nat, List.reverse(&2, Nat, acc))))
    case Con{s, rest}:
      %Equal.sym(Maybe<&2, Nat>, K.choose_one(ext, s), L.spec_choose_one(ext, s), choose_one_eq_spec(ext, s)) : {K.choose_indices.go(ext, rest, K.choose_indices.acc(_, Some{acc})) == append_maybe_rev(acc, L.spec_cons_maybe(L.spec_choose_one(ext, s), L.spec_choose_list(ext, rest))) : Maybe<&2, List<&2, Nat>>}
      choose_go_step(ext, s, rest, acc, L.spec_choose_one(ext, s), L.spec_choose_list(ext, rest), choose_go_spec(ext, rest, Con{unwrap_maybe(Nat, L.spec_choose_one(ext, s), 0n), acc}))

def append_maybe_rev_nil(+m: Maybe<&2, List<&2, Nat>>) -> {append_maybe_rev(Nil{}, m) == m : Maybe<&2, List<&2, Nat>>}:
  match m:
    case None{}:
      {==}
    case Some{xs}:
      {==}

def L.choose_matches_spec(extent, idxs):
  match idxs:
    case Nil{}:
      {==}
    case Con{s, rest}:
      Equal.trans(Maybe<&2, List<&2, Nat>>, K.choose_indices.go(extent, Con{s, rest}, Some{Nil{}}), append_maybe_rev(Nil{}, L.spec_choose_list(extent, Con{s, rest})), L.spec_choose_list(extent, Con{s, rest}), choose_go_spec(extent, Con{s, rest}, Nil{}), append_maybe_rev_nil(L.spec_choose_list(extent, Con{s, rest})))

def L.choose_empty_none(extent):
  {==}

def L.choose_single_zero_none(extent, dir):
  %Equal.sym(Maybe<&2, List<&2, Nat>>, K.choose_indices(extent, Con{K.Signed{dir, 0n}, Nil{}}), L.spec_choose_indices(extent, Con{K.Signed{dir, 0n}, Nil{}}), L.choose_matches_spec(extent, Con{K.Signed{dir, 0n}, Nil{}})) : {_ == None{} : Maybe<&2, List<&2, Nat>>}
  {==}

def L.choose_single_pos(extent, mag, ok):
  %Equal.sym(Maybe<&2, List<&2, Nat>>, K.choose_indices(extent, Con{K.Signed{K.Fwd{}, mag}, Nil{}}), L.spec_choose_indices(extent, Con{K.Signed{K.Fwd{}, mag}, Nil{}}), L.choose_matches_spec(extent, Con{K.Signed{K.Fwd{}, mag}, Nil{}})) : {_ == Some{Con{Nat.sub(mag, 1n), Nil{}}} : Maybe<&2, List<&2, Nat>>}
  %Equal.sym(Bool, Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, extent)), True{}, ok) : {L.spec_cons_maybe(Bool.pick(Maybe<&2, Nat>, _, Some{Nat.sub(mag, 1n)}, None{}), Some{Nil{}}) == Some{Con{Nat.sub(mag, 1n), Nil{}}} : Maybe<&2, List<&2, Nat>>}
  {==}

def L.choose_single_neg(extent, mag, ok):
  %Equal.sym(Maybe<&2, List<&2, Nat>>, K.choose_indices(extent, Con{K.Signed{K.Rev{}, mag}, Nil{}}), L.spec_choose_indices(extent, Con{K.Signed{K.Rev{}, mag}, Nil{}}), L.choose_matches_spec(extent, Con{K.Signed{K.Rev{}, mag}, Nil{}})) : {_ == Some{Con{Nat.sub(extent, mag), Nil{}}} : Maybe<&2, List<&2, Nat>>}
  %Equal.sym(Bool, Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, extent)), True{}, ok) : {L.spec_cons_maybe(Bool.pick(Maybe<&2, Nat>, _, Some{Nat.sub(extent, mag)}, None{}), Some{Nil{}}) == Some{Con{Nat.sub(extent, mag), Nil{}}} : Maybe<&2, List<&2, Nat>>}
  {==}

def L.choose_single_oob_none(extent, dir, mag, oob):
  %Equal.sym(Maybe<&2, List<&2, Nat>>, K.choose_indices(extent, Con{K.Signed{dir, mag}, Nil{}}), L.spec_choose_indices(extent, Con{K.Signed{dir, mag}, Nil{}}), L.choose_matches_spec(extent, Con{K.Signed{dir, mag}, Nil{}})) : {_ == None{} : Maybe<&2, List<&2, Nat>>}
  %Equal.sym(Bool, Nat.is_le(mag, extent), False{}, gt_not_le(mag, extent, oob)) : {L.spec_cons_maybe(Bool.pick(Maybe<&2, Nat>, Bool.and(Nat.is_ge(mag, 1n), _), L.spec_choose_dir(dir, extent, mag), None{}), Some{Nil{}}) == None{} : Maybe<&2, List<&2, Nat>>}
  %Equal.sym(Bool, Bool.and(Nat.is_ge(mag, 1n), False{}), False{}, and_false_r(Nat.is_ge(mag, 1n))) : {L.spec_cons_maybe(Bool.pick(Maybe<&2, Nat>, _, L.spec_choose_dir(dir, extent, mag), None{}), Some{Nil{}}) == None{} : Maybe<&2, List<&2, Nat>>}
  {==}

def maybe_len_ok(m: Maybe<&2, List<&2, Nat>>, n: Nat) -> Bool:
  match m:
    case None{}:
      True{}
    case Some{xs}:
      Nat.is_eq(List.length(&2, Nat, xs), n)

law nat_eq_refl:
  for +n: Nat
  {Nat.is_eq(n, n) == True{} : Bool}
def nat_eq_refl(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      nat_eq_refl(p)

law eq_of_nat_is_eq:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_eq(a, b) == True{} : Bool}
  {a == b : Nat}
def eq_of_nat_is_eq(a, b, h):
  match a b:
    case 0n 0n:
      {==}
    case 0n 1n+bp:
      Empty.absurd({0n == 1n+bp : Nat}, clash_ft(h))
    case 1n+ap 0n:
      Empty.absurd({1n+ap == 0n : Nat}, clash_ft(h))
    case 1n+ap 1n+bp:
      Equal.cong(Nat, Nat, n => 1n+n, ap, bp, eq_of_nat_is_eq(ap, bp, h))

def spec_choose_len_m_step(+p: Maybe<&2, Nat>, +tl: Maybe<&2, List<&2, Nat>>, +n: Nat, +ih: {maybe_len_ok(tl, n) == True{} : Bool}) -> {maybe_len_ok(L.spec_cons_maybe(p, tl), 1n+n) == True{} : Bool}:
  match p tl:
    case None{} _:
      {==}
    case Some{i} None{}:
      {==}
    case Some{i} Some{xs}:
      ih

law spec_choose_len_m:
  for +ext: Nat
  for +idxs: List<&2, K.Signed>
  {maybe_len_ok(L.spec_choose_list(ext, idxs), List.length(&2, K.Signed, idxs)) == True{} : Bool}
def spec_choose_len_m(ext, idxs):
  match idxs:
    case Nil{}:
      {==}
    case Con{s, rest}:
      spec_choose_len_m_step(L.spec_choose_one(ext, s), L.spec_choose_list(ext, rest), List.length(&2, K.Signed, rest), spec_choose_len_m(ext, rest))

def L.choose_preserves_length(extent, idxs, out, h):
  match idxs:
    case Nil{}:
      Empty.absurd({List.length(&2, Nat, out) == 0n : Nat}, none_ne_some(List<&2, Nat>, out, h))
    case Con{s, rest}:
      eq_of_nat_is_eq(List.length(&2, Nat, out), List.length(&2, K.Signed, Con{s, rest}), Equal.trans(Bool, Nat.is_eq(List.length(&2, Nat, out), List.length(&2, K.Signed, Con{s, rest})), maybe_len_ok(L.spec_choose_list(extent, Con{s, rest}), List.length(&2, K.Signed, Con{s, rest})), True{}, Equal.cong(Maybe<&2, List<&2, Nat>>, Bool, m => maybe_len_ok(m, List.length(&2, K.Signed, Con{s, rest})), Some{out}, L.spec_choose_list(extent, Con{s, rest}), Equal.sym(Maybe<&2, List<&2, Nat>>, L.spec_choose_list(extent, Con{s, rest}), Some{out}, Equal.trans(Maybe<&2, List<&2, Nat>>, L.spec_choose_list(extent, Con{s, rest}), K.choose_indices(extent, Con{s, rest}), Some{out}, Equal.sym(Maybe<&2, List<&2, Nat>>, K.choose_indices(extent, Con{s, rest}), L.spec_choose_list(extent, Con{s, rest}), L.choose_matches_spec(extent, Con{s, rest})), h))), spec_choose_len_m(extent, Con{s, rest})))

def maybe_all_lt(ext: Nat, m: Maybe<&2, List<&2, Nat>>) -> Bool:
  match m:
    case None{}:
      True{}
    case Some{xs}:
      L.spec_all_lt(ext, xs)

def maybe_lt(+ext: Nat, m: Maybe<&2, Nat>) -> Bool:
  match m:
    case None{}:
      True{}
    case Some{i}:
      Nat.is_lt(i, ext)

def spec_choose_one_lt_m_ok(+ext: Nat, +dir: K.Dir, +mag: Nat, +ok: Bool, +hok: {ok == Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext)) : Bool}) -> {maybe_lt(ext, Bool.pick(Maybe<&2, Nat>, ok, L.spec_choose_dir(dir, ext, mag), None{})) == True{} : Bool}:
  match dir ok:
    case _ False{}:
      {==}
    case K.Fwd{} True{}:
      sub_one_lt(mag, ext, and_left(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext), Equal.sym(Bool, True{}, Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext)), hok)), and_right(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext), Equal.sym(Bool, True{}, Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext)), hok)))
    case K.Rev{} True{}:
      sub_lt_of_pos(ext, mag, and_left(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext), Equal.sym(Bool, True{}, Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext)), hok)), and_right(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext), Equal.sym(Bool, True{}, Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext)), hok)))

law spec_choose_one_lt_m:
  for +ext: Nat
  for +s: K.Signed
  {maybe_lt(ext, L.spec_choose_one(ext, s)) == True{} : Bool}
def spec_choose_one_lt_m(ext, s):
  match s:
    case K.Signed{dir, mag}:
      spec_choose_one_lt_m_ok(ext, dir, mag, Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, ext)), {==})

def spec_choose_lt_m_step(+ext: Nat, +p: Maybe<&2, Nat>, +tl: Maybe<&2, List<&2, Nat>>, +hp: {maybe_lt(ext, p) == True{} : Bool}, +htl: {maybe_all_lt(ext, tl) == True{} : Bool}) -> {maybe_all_lt(ext, L.spec_cons_maybe(p, tl)) == True{} : Bool}:
  match p tl:
    case None{} _:
      {==}
    case Some{i} None{}:
      {==}
    case Some{i} Some{xs}:
      and_true(Nat.is_lt(i, ext), L.spec_all_lt(ext, xs), hp, htl)

law spec_choose_lt_m:
  for +ext: Nat
  for +idxs: List<&2, K.Signed>
  {maybe_all_lt(ext, L.spec_choose_list(ext, idxs)) == True{} : Bool}
def spec_choose_lt_m(ext, idxs):
  match idxs:
    case Nil{}:
      {==}
    case Con{s, rest}:
      spec_choose_lt_m_step(ext, L.spec_choose_one(ext, s), L.spec_choose_list(ext, rest), spec_choose_one_lt_m(ext, s), spec_choose_lt_m(ext, rest))

def L.choose_all_in_bounds(extent, idxs, out, h):
  match idxs:
    case Nil{}:
      Empty.absurd({L.spec_all_lt(extent, out) == True{} : Bool}, none_ne_some(List<&2, Nat>, out, h))
    case Con{s, rest}:
      Equal.trans(Bool, L.spec_all_lt(extent, out), maybe_all_lt(extent, L.spec_choose_list(extent, Con{s, rest})), True{}, Equal.cong(Maybe<&2, List<&2, Nat>>, Bool, m => maybe_all_lt(extent, m), Some{out}, L.spec_choose_list(extent, Con{s, rest}), Equal.sym(Maybe<&2, List<&2, Nat>>, L.spec_choose_list(extent, Con{s, rest}), Some{out}, Equal.trans(Maybe<&2, List<&2, Nat>>, L.spec_choose_list(extent, Con{s, rest}), K.choose_indices(extent, Con{s, rest}), Some{out}, Equal.sym(Maybe<&2, List<&2, Nat>>, K.choose_indices(extent, Con{s, rest}), L.spec_choose_list(extent, Con{s, rest}), L.choose_matches_spec(extent, Con{s, rest})), h))), spec_choose_lt_m(extent, Con{s, rest}))

def L.choose_concrete_ok():
  {==}

def L.choose_concrete_oob_pos():
  {==}

def L.choose_concrete_oob_neg():
  {==}

def L.choose_concrete_mid_zero():
  {==}

def L.choose_concrete_mid_oob():
  {==}

# ---- 4. TAKE / DROP ----

def L.take_zero_calc(extent, dir):
  {==}

def L.take_pos_clamps(extent, mag, pos):
  match mag:
    case 0n:
      Empty.absurd({K.select_extent(extent, K.Signed{K.Fwd{}, 0n}, True{}) == K.SpanOk{0n, L.spec_min(0n, extent)} : K.SpanOut}, clash_ft(pos))
    case 1n+mp:
      Equal.cong(Nat, K.SpanOut, n => K.SpanOk{0n, n}, K.min_nat(1n+mp, extent), L.spec_min(1n+mp, extent), min_nat_eq_spec(1n+mp, extent))

def L.take_neg_clamps(extent, mag, pos):
  match mag:
    case 0n:
      Empty.absurd({K.select_extent(extent, K.Signed{K.Rev{}, 0n}, True{}) == K.SpanOk{Nat.sub(extent, L.spec_min(0n, extent)), L.spec_min(0n, extent)} : K.SpanOut}, clash_ft(pos))
    case 1n+mp:
      Equal.cong(Nat, K.SpanOut, n => K.SpanOk{Nat.sub(extent, n), n}, K.min_nat(1n+mp, extent), L.spec_min(1n+mp, extent), min_nat_eq_spec(1n+mp, extent))

def L.drop_zero_keeps_all(extent, dir, pos):
  match extent:
    case 0n:
      Empty.absurd({K.select_extent(0n, K.Signed{dir, 0n}, False{}) == K.SpanOk{0n, 0n} : K.SpanOut}, clash_ft(pos))
    case 1n+ep:
      match dir:
        case K.Fwd{}:
          {==}
        case K.Rev{}:
          {==}

def drop_all_go(+le: Bool, +extent: Nat, +dir: K.Dir, +mag: Nat, +hle: {le == Nat.is_le(mag, extent) : Bool}, +all: {Nat.is_ge(mag, extent) == True{} : Bool}) -> {K.drop_span.if(Nat.is_ge(Bool.pick(Nat, le, mag, extent), extent), dir, extent, Bool.pick(Nat, le, mag, extent)) == K.SpanCalc{} : K.SpanOut}:
  match le:
    case False{}:
      %Equal.sym(Bool, Nat.is_ge(extent, extent), True{}, ge_refl(extent)) : {K.drop_span.if(_, dir, extent, extent) == K.SpanCalc{} : K.SpanOut}
      {==}
    case True{}:
      %Equal.sym(Bool, Nat.is_ge(mag, extent), True{}, all) : {K.drop_span.if(_, dir, extent, mag) == K.SpanCalc{} : K.SpanOut}
      {==}

def L.drop_all_or_more_calc(extent, dir, mag, all):
  %Equal.sym(Nat, K.min_nat(mag, extent), L.spec_min(mag, extent), min_nat_eq_spec(mag, extent)) : {K.drop_span.if(Nat.is_ge(_, extent), dir, extent, _) == K.SpanCalc{} : K.SpanOut}
  drop_all_go(Nat.is_le(mag, extent), extent, dir, mag, {==}, all)

def drop_lt_eq(+dir: K.Dir, +extent: Nat, +mag: Nat, +lt: {Nat.is_lt(mag, extent) == True{} : Bool}) -> {K.drop_span(extent, dir, mag) == K.drop_span.dir(dir, mag, Nat.sub(extent, mag)) : K.SpanOut}:
  %Equal.sym(Nat, K.min_nat(mag, extent), L.spec_min(mag, extent), min_nat_eq_spec(mag, extent)) : {K.drop_span.if(Nat.is_ge(_, extent), dir, extent, _) == K.drop_span.dir(dir, mag, Nat.sub(extent, mag)) : K.SpanOut}
  %Equal.sym(Bool, Nat.is_le(mag, extent), True{}, le_of_lt(mag, extent, lt)) : {K.drop_span.if(Nat.is_ge(Bool.pick(Nat, _, mag, extent), extent), dir, extent, Bool.pick(Nat, _, mag, extent)) == K.drop_span.dir(dir, mag, Nat.sub(extent, mag)) : K.SpanOut}
  %Equal.sym(Bool, Nat.is_ge(mag, extent), False{}, lt_not_ge(mag, extent, lt)) : {K.drop_span.if(_, dir, extent, mag) == K.drop_span.dir(dir, mag, Nat.sub(extent, mag)) : K.SpanOut}
  {==}

def L.drop_pos_valid(extent, mag, lt):
  drop_lt_eq(K.Fwd{}, extent, mag, lt)

def L.drop_neg_valid(extent, mag, lt):
  drop_lt_eq(K.Rev{}, extent, mag, lt)

def take_in_bounds(+ext: Nat, +dir: K.Dir, +n: Nat, +hle: {Nat.is_le(n, ext) == True{} : Bool}) -> {L.spec_span_in_bounds(ext, K.take_span.dir(dir, ext, n)) == True{} : Bool}:
  match dir:
    case K.Fwd{}:
      hle
    case K.Rev{}:
      %Equal.sym(Nat, Nat.add(Nat.sub(ext, n), n), ext, sub_add_le(ext, n, hle)) : {Nat.is_le(_, ext) == True{} : Bool}
      le_refl(ext)

def drop_in_bounds_if(+empty: Bool, +ext: Nat, +dir: K.Dir, +drop: Nat, +hle: {Nat.is_le(drop, ext) == True{} : Bool}) -> {L.spec_span_in_bounds(ext, K.drop_span.if(empty, dir, ext, drop)) == True{} : Bool}:
  match empty dir:
    case True{} _:
      {==}
    case False{} K.Fwd{}:
      %Equal.sym(Nat, Nat.add(drop, Nat.sub(ext, drop)), Nat.add(Nat.sub(ext, drop), drop), add_comm(drop, Nat.sub(ext, drop))) : {Nat.is_le(_, ext) == True{} : Bool}
      %Equal.sym(Nat, Nat.add(Nat.sub(ext, drop), drop), ext, sub_add_le(ext, drop, hle)) : {Nat.is_le(_, ext) == True{} : Bool}
      le_refl(ext)
    case False{} K.Rev{}:
      sub_le_self(ext, drop)

def L.select_extent_in_bounds(extent, count, is_take):
  match count is_take:
    case K.Signed{dir, 0n} True{}:
      {==}
    case K.Signed{dir, 1n+mp} True{}:
      take_in_bounds(extent, dir, K.min_nat(1n+mp, extent), min_nat_le_r(1n+mp, extent))
    case K.Signed{dir, mag} False{}:
      drop_in_bounds_if(Nat.is_ge(K.min_nat(mag, extent), extent), extent, dir, K.min_nat(mag, extent), min_nat_le_r(mag, extent))

def L.take_concrete_pos():
  {==}

def L.take_concrete_neg():
  {==}

def L.take_concrete_clamp_pos():
  {==}

def L.take_concrete_clamp_neg():
  {==}

def L.take_concrete_zero():
  {==}

def L.drop_concrete_zero():
  {==}

def L.drop_concrete_pos():
  {==}

def L.drop_concrete_neg():
  {==}

def L.drop_concrete_exact():
  {==}

def L.drop_concrete_over():
  {==}

# ---- 5. TOCOL / TOROW ----

def L.tocol_invalid_ignore_none(ignore, kinds, bad):
  %Equal.sym(Bool, Nat.is_le(ignore, 3n), False{}, gt_not_le(ignore, 3n, bad)) : {K.tocol_filter.valid(_, ignore, kinds) == None{} : Maybe<&2, List<&2, Nat>>}
  {==}

def keep_kind_eq_spec(+ignore: Nat, +k: K.CellKind, +le3: {Nat.is_le(ignore, 3n) == True{} : Bool}) -> {K.keep_kind(ignore, k) == L.spec_keep_kind(ignore, k) : Bool}:
  match ignore k:
    case 0n K.Val{}:
      {==}
    case 0n K.Blank{}:
      {==}
    case 0n K.Err{}:
      {==}
    case 1n K.Val{}:
      {==}
    case 1n K.Blank{}:
      {==}
    case 1n K.Err{}:
      {==}
    case 2n K.Val{}:
      {==}
    case 2n K.Blank{}:
      {==}
    case 2n K.Err{}:
      {==}
    case 3n K.Val{}:
      {==}
    case 3n K.Blank{}:
      {==}
    case 3n K.Err{}:
      {==}
    case 4n+p _:
      Empty.absurd({K.keep_kind(4n+p, k) == L.spec_keep_kind(4n+p, k) : Bool}, clash_ft(le3))

law tocol_go_spec:
  for +ignore: Nat
  for +kinds: List<&2, K.CellKind>
  for +pos: Nat
  for +acc: List<&2, Nat>
  for +le3: {Nat.is_le(ignore, 3n) == True{} : Bool}
  {K.tocol_filter.go(ignore, kinds, pos, acc) == List.append(&2, Nat, List.reverse(&2, Nat, acc), L.spec_tocol_list(ignore, kinds, pos)) : List<&2, Nat>}
def tocol_go_step(+ignore: Nat, +rest: List<&2, K.CellKind>, +pos: Nat, +acc: List<&2, Nat>, +keep: Bool, +ih_skip: {K.tocol_filter.go(ignore, rest, Nat.add(pos, 1n), acc) == List.append(&2, Nat, List.reverse(&2, Nat, acc), L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n))) : List<&2, Nat>}, +ih_keep: {K.tocol_filter.go(ignore, rest, Nat.add(pos, 1n), Con{pos, acc}) == List.append(&2, Nat, List.reverse(&2, Nat, Con{pos, acc}), L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n))) : List<&2, Nat>}) -> {K.tocol_filter.go(ignore, rest, Nat.add(pos, 1n), K.tocol_filter.step(keep, pos, acc)) == List.append(&2, Nat, List.reverse(&2, Nat, acc), L.spec_tocol_cons(keep, pos, L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n)))) : List<&2, Nat>}:
  match keep:
    case False{}:
      ih_skip
    case True{}:
      %Equal.sym(List<&2, Nat>, K.tocol_filter.go(ignore, rest, Nat.add(pos, 1n), Con{pos, acc}), List.append(&2, Nat, List.reverse(&2, Nat, Con{pos, acc}), L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n))), ih_keep) : {_ == List.append(&2, Nat, List.reverse(&2, Nat, acc), Con{pos, L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n))}) : List<&2, Nat>}
      %Equal.sym(List<&2, Nat>, List.reverse(&2, Nat, Con{pos, acc}), List.append(&2, Nat, List.reverse(&2, Nat, acc), Con{pos, Nil{}}), rev_cons(Nat, pos, acc)) : {List.append(&2, Nat, _, L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n))) == List.append(&2, Nat, List.reverse(&2, Nat, acc), Con{pos, L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n))}) : List<&2, Nat>}
      append_assoc(Nat, List.reverse(&2, Nat, acc), Con{pos, Nil{}}, L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n)))

def tocol_go_spec(ignore, kinds, pos, acc, le3):
  match kinds:
    case Nil{}:
      Equal.sym(List<&2, Nat>, List.append(&2, Nat, List.reverse(&2, Nat, acc), Nil{}), List.reverse(&2, Nat, acc), append_nil(Nat, List.reverse(&2, Nat, acc)))
    case Con{k, rest}:
      %Equal.sym(Bool, K.keep_kind(ignore, k), L.spec_keep_kind(ignore, k), keep_kind_eq_spec(ignore, k, le3)) : {K.tocol_filter.go(ignore, rest, Nat.add(pos, 1n), K.tocol_filter.step(_, pos, acc)) == List.append(&2, Nat, List.reverse(&2, Nat, acc), L.spec_tocol_cons(L.spec_keep_kind(ignore, k), pos, L.spec_tocol_list(ignore, rest, Nat.add(pos, 1n)))) : List<&2, Nat>}
      tocol_go_step(ignore, rest, pos, acc, L.spec_keep_kind(ignore, k), tocol_go_spec(ignore, rest, Nat.add(pos, 1n), acc, le3), tocol_go_spec(ignore, rest, Nat.add(pos, 1n), Con{pos, acc}, le3))

def tocol_valid_eq(+ok: Bool, +ignore: Nat, +kinds: List<&2, K.CellKind>, +h: {ok == Nat.is_le(ignore, 3n) : Bool}) -> {K.tocol_filter.valid(ok, ignore, kinds) == Bool.pick(Maybe<&2, List<&2, Nat>>, ok, Some{L.spec_tocol_list(ignore, kinds, 0n)}, None{}) : Maybe<&2, List<&2, Nat>>}:
  match ok:
    case False{}:
      {==}
    case True{}:
      Equal.cong(List<&2, Nat>, Maybe<&2, List<&2, Nat>>, l => Some{l}, K.tocol_filter.go(ignore, kinds, 0n, Nil{}), L.spec_tocol_list(ignore, kinds, 0n), tocol_go_spec(ignore, kinds, 0n, Nil{}, Equal.sym(Bool, True{}, Nat.is_le(ignore, 3n), h)))

def L.tocol_matches_spec(ignore, kinds):
  tocol_valid_eq(Nat.is_le(ignore, 3n), ignore, kinds, {==})

def L.tocol_mode_0():
  {==}

def L.tocol_mode_1():
  {==}

def L.tocol_mode_2():
  {==}

def L.tocol_mode_3():
  {==}

def L.tocol_mode_4(k, kinds):
  {==}

# ---- 6. WRAPROWS / WRAPCOLS ----

def L.plan_wrap_non_vector_value(by_rows, src_rows, src_cols, wrap_count, max_col, max_row, max_cells, nr, nc):
  %Equal.sym(Bool, Nat.is_eq(src_rows, 1n), False{}, nr) : {K.plan_wrap.valid(Bool.and(Bool.or(_, Nat.is_eq(src_cols, 1n)), Nat.is_ge(wrap_count, 1n)), by_rows, src_rows, src_cols, wrap_count, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}
  %Equal.sym(Bool, Nat.is_eq(src_cols, 1n), False{}, nc) : {K.plan_wrap.valid(Bool.and(Bool.or(False{}, _), Nat.is_ge(wrap_count, 1n)), by_rows, src_rows, src_cols, wrap_count, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}
  {==}

def L.plan_wrap_zero_count_value(by_rows, src_rows, src_cols, max_col, max_row, max_cells):
  %Equal.sym(Bool, Bool.and(Bool.or(Nat.is_eq(src_rows, 1n), Nat.is_eq(src_cols, 1n)), False{}), False{}, and_false_r(Bool.or(Nat.is_eq(src_rows, 1n), Nat.is_eq(src_cols, 1n)))) : {K.plan_wrap.valid(_, by_rows, src_rows, src_cols, 0n, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}
  {==}

def plan_wrap_dims_eq(by_rows: Bool, +p: Nat, +wc: Nat, +mc: Nat, +mr: Nat, +mx: Nat) -> {K.plan_wrap.dims(by_rows, p, wc, mc, mr, mx) == Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(p, wc, mc, mr, mx), L.spec_plan_rect(wc, p, mc, mr, mx)) : K.DimOut}:
  match by_rows:
    case True{}:
      L.plan_rect_matches_spec(p, wc, mc, mr, mx)
    case False{}:
      L.plan_rect_matches_spec(wc, p, mc, mr, mx)

def L.plan_wrap_row_matches_spec(by_rows, src_cols, wrap_count, max_col, max_row, max_cells, pos):
  %Equal.sym(Bool, Nat.is_ge(wrap_count, 1n), True{}, pos) : {K.plan_wrap.valid(Bool.and(True{}, _), by_rows, 1n, src_cols, wrap_count, max_col, max_row, max_cells) == Bool.pick(K.DimOut, _, Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(src_cols, wrap_count), wrap_count, max_col, max_row, max_cells), L.spec_plan_rect(wrap_count, L.spec_ceil_div(src_cols, wrap_count), max_col, max_row, max_cells)), K.DimValue{}) : K.DimOut}
  %Equal.sym(Nat, K.ceil_div(src_cols, wrap_count), L.spec_ceil_div(src_cols, wrap_count), ceil_div_eq_spec(src_cols, wrap_count)) : {K.plan_wrap.dims(by_rows, _, wrap_count, max_col, max_row, max_cells) == Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(src_cols, wrap_count), wrap_count, max_col, max_row, max_cells), L.spec_plan_rect(wrap_count, L.spec_ceil_div(src_cols, wrap_count), max_col, max_row, max_cells)) : K.DimOut}
  plan_wrap_dims_eq(by_rows, L.spec_ceil_div(src_cols, wrap_count), wrap_count, max_col, max_row, max_cells)

def plan_wrap_col_vec(by_rows: Bool, +src_rows: Nat, +wc: Nat, +mc: Nat, +mr: Nat, +mx: Nat, +is1: Bool, +his1: {is1 == Nat.is_eq(src_rows, 1n) : Bool}) -> {K.plan_wrap.vec(by_rows, is1, src_rows, 1n, wc, mc, mr, mx) == Bool.pick(K.DimOut, is1, Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(1n, wc), wc, mc, mr, mx), L.spec_plan_rect(wc, L.spec_ceil_div(1n, wc), mc, mr, mx)), Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(src_rows, wc), wc, mc, mr, mx), L.spec_plan_rect(wc, L.spec_ceil_div(src_rows, wc), mc, mr, mx))) : K.DimOut}:
  match is1:
    case True{}:
      %Equal.sym(Nat, K.ceil_div(1n, wc), L.spec_ceil_div(1n, wc), ceil_div_eq_spec(1n, wc)) : {K.plan_wrap.dims(by_rows, _, wc, mc, mr, mx) == Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(1n, wc), wc, mc, mr, mx), L.spec_plan_rect(wc, L.spec_ceil_div(1n, wc), mc, mr, mx)) : K.DimOut}
      plan_wrap_dims_eq(by_rows, L.spec_ceil_div(1n, wc), wc, mc, mr, mx)
    case False{}:
      %Equal.sym(Nat, K.ceil_div(src_rows, wc), L.spec_ceil_div(src_rows, wc), ceil_div_eq_spec(src_rows, wc)) : {K.plan_wrap.dims(by_rows, _, wc, mc, mr, mx) == Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(src_rows, wc), wc, mc, mr, mx), L.spec_plan_rect(wc, L.spec_ceil_div(src_rows, wc), mc, mr, mx)) : K.DimOut}
      plan_wrap_dims_eq(by_rows, L.spec_ceil_div(src_rows, wc), wc, mc, mr, mx)

def L.plan_wrap_col_matches_spec(by_rows, src_rows, wrap_count, max_col, max_row, max_cells, pos):
  %Equal.sym(Bool, Nat.is_ge(wrap_count, 1n), True{}, pos) : {K.plan_wrap.valid(Bool.and(Bool.or(Nat.is_eq(src_rows, 1n), True{}), _), by_rows, src_rows, 1n, wrap_count, max_col, max_row, max_cells) == Bool.pick(K.DimOut, Bool.and(Bool.or(Nat.is_eq(src_rows, 1n), True{}), _), Bool.pick(K.DimOut, Nat.is_eq(src_rows, 1n), Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(1n, wrap_count), wrap_count, max_col, max_row, max_cells), L.spec_plan_rect(wrap_count, L.spec_ceil_div(1n, wrap_count), max_col, max_row, max_cells)), Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(src_rows, wrap_count), wrap_count, max_col, max_row, max_cells), L.spec_plan_rect(wrap_count, L.spec_ceil_div(src_rows, wrap_count), max_col, max_row, max_cells))), K.DimValue{}) : K.DimOut}
  %Equal.sym(Bool, Bool.and(Bool.or(Nat.is_eq(src_rows, 1n), True{}), True{}), Bool.or(Nat.is_eq(src_rows, 1n), True{}), and_true_r(Bool.or(Nat.is_eq(src_rows, 1n), True{}))) : {K.plan_wrap.valid(_, by_rows, src_rows, 1n, wrap_count, max_col, max_row, max_cells) == Bool.pick(K.DimOut, _, Bool.pick(K.DimOut, Nat.is_eq(src_rows, 1n), Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(1n, wrap_count), wrap_count, max_col, max_row, max_cells), L.spec_plan_rect(wrap_count, L.spec_ceil_div(1n, wrap_count), max_col, max_row, max_cells)), Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(src_rows, wrap_count), wrap_count, max_col, max_row, max_cells), L.spec_plan_rect(wrap_count, L.spec_ceil_div(src_rows, wrap_count), max_col, max_row, max_cells))), K.DimValue{}) : K.DimOut}
  %Equal.sym(Bool, Bool.or(Nat.is_eq(src_rows, 1n), True{}), True{}, or_true_r(Nat.is_eq(src_rows, 1n))) : {K.plan_wrap.valid(_, by_rows, src_rows, 1n, wrap_count, max_col, max_row, max_cells) == Bool.pick(K.DimOut, _, Bool.pick(K.DimOut, Nat.is_eq(src_rows, 1n), Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(1n, wrap_count), wrap_count, max_col, max_row, max_cells), L.spec_plan_rect(wrap_count, L.spec_ceil_div(1n, wrap_count), max_col, max_row, max_cells)), Bool.pick(K.DimOut, by_rows, L.spec_plan_rect(L.spec_ceil_div(src_rows, wrap_count), wrap_count, max_col, max_row, max_cells), L.spec_plan_rect(wrap_count, L.spec_ceil_div(src_rows, wrap_count), max_col, max_row, max_cells))), K.DimValue{}) : K.DimOut}
  plan_wrap_col_vec(by_rows, src_rows, wrap_count, max_col, max_row, max_cells, Nat.is_eq(src_rows, 1n), {==})

def wrap_slot_pick_eq(in_range: Bool, +idx: Nat) -> {K.wrap_slot.pick(in_range, idx) == Bool.pick(K.Slot, in_range, K.From{idx}, K.Pad{}) : K.Slot}:
  match in_range:
    case True{}:
      {==}
    case False{}:
      {==}

def L.wrap_slot_by_rows(vec_len, wrap_count, r, c):
  wrap_slot_pick_eq(Nat.is_lt(Nat.add(Nat.mul(r, wrap_count), c), vec_len), Nat.add(Nat.mul(r, wrap_count), c))

def L.wrap_slot_by_cols(vec_len, wrap_count, r, c):
  wrap_slot_pick_eq(Nat.is_lt(Nat.add(Nat.mul(c, wrap_count), r), vec_len), Nat.add(Nat.mul(c, wrap_count), r))

def L.wrap_concrete_rows():
  {==}

def L.wrap_concrete_cols():
  {==}

def L.wrap_concrete_colvec():
  {==}

def L.wrap_concrete_matrix_err():
  {==}

def L.wrap_concrete_zero_err():
  {==}

def L.wrap_concrete_budget_err():
  {==}

def L.wrap_concrete_budget_ok():
  {==}

def L.wrap_slot_row_last():
  {==}

def L.wrap_slot_row_pad():
  {==}

def L.wrap_slot_col_last():
  {==}

def L.wrap_slot_col_pad():
  {==}

# ---- 7. EXPAND ----

def L.plan_expand_shrink_rows_value(src_rows, src_cols, req_rows, req_cols, max_col, max_row, max_cells, sr):
  %Equal.sym(Bool, Nat.is_ge(req_rows, src_rows), False{}, lt_not_ge(req_rows, src_rows, sr)) : {K.plan_expand.valid(Bool.and(_, Nat.is_ge(req_cols, src_cols)), req_rows, req_cols, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}
  {==}

def L.plan_expand_shrink_cols_value(src_rows, src_cols, req_rows, req_cols, max_col, max_row, max_cells, sc):
  %Equal.sym(Bool, Nat.is_ge(req_cols, src_cols), False{}, lt_not_ge(req_cols, src_cols, sc)) : {K.plan_expand.valid(Bool.and(Nat.is_ge(req_rows, src_rows), _), req_rows, req_cols, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}
  %Equal.sym(Bool, Bool.and(Nat.is_ge(req_rows, src_rows), False{}), False{}, and_false_r(Nat.is_ge(req_rows, src_rows))) : {K.plan_expand.valid(_, req_rows, req_cols, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}
  {==}

def L.plan_expand_valid_matches_rect(src_rows, src_cols, req_rows, req_cols, max_col, max_row, max_cells, gr, gc):
  %Equal.sym(Bool, Bool.and(Nat.is_ge(req_rows, src_rows), Nat.is_ge(req_cols, src_cols)), True{}, and_true(Nat.is_ge(req_rows, src_rows), Nat.is_ge(req_cols, src_cols), gr, gc)) : {K.plan_expand.valid(_, req_rows, req_cols, max_col, max_row, max_cells) == L.spec_plan_rect(req_rows, req_cols, max_col, max_row, max_cells) : K.DimOut}
  L.plan_rect_matches_spec(req_rows, req_cols, max_col, max_row, max_cells)

def L.expand_is_src_matches_spec(src_rows, src_cols, r, c):
  {==}

def L.expand_concrete_shrink_r():
  {==}

def L.expand_concrete_shrink_c():
  {==}

def L.expand_concrete_same():
  {==}

def L.expand_concrete_grow():
  {==}

def L.expand_concrete_budget():
  {==}

def L.expand_src_inside():
  {==}

def L.expand_src_row_pad():
  {==}

def L.expand_src_col_pad():
  {==}

# ---- 8. HSTACK / VSTACK ----

def L.plan_stack_empty_value(is_h, max_col, max_row, max_cells):
  {==}

law plan_stack_go_spec:
  for +is_h: Bool
  for +shapes: List<&2, K.Dims>
  for +rows: Nat
  for +cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  {K.plan_stack.go(is_h, shapes, rows, cols, max_col, max_row, max_cells) == L.spec_stack_fold(is_h, shapes, rows, cols, max_col, max_row, max_cells) : K.DimOut}
def plan_stack_go_spec(is_h, shapes, rows, cols, max_col, max_row, max_cells):
  match is_h shapes:
    case _ Nil{}:
      L.plan_rect_matches_spec(rows, cols, max_col, max_row, max_cells)
    case True{} Con{K.Dims{r, c}, rest}:
      %Equal.sym(Nat, K.max_nat(rows, r), L.spec_max(rows, r), max_nat_eq_spec(rows, r)) : {K.plan_stack.go(True{}, rest, _, K.add_sat(cols, c, max_col), max_col, max_row, max_cells) == L.spec_stack_fold(True{}, rest, L.spec_max(rows, r), L.spec_add_sat(cols, c, max_col), max_col, max_row, max_cells) : K.DimOut}
      %Equal.sym(Nat, K.add_sat(cols, c, max_col), L.spec_add_sat(cols, c, max_col), add_sat_eq_spec(cols, c, max_col)) : {K.plan_stack.go(True{}, rest, L.spec_max(rows, r), _, max_col, max_row, max_cells) == L.spec_stack_fold(True{}, rest, L.spec_max(rows, r), L.spec_add_sat(cols, c, max_col), max_col, max_row, max_cells) : K.DimOut}
      plan_stack_go_spec(True{}, rest, L.spec_max(rows, r), L.spec_add_sat(cols, c, max_col), max_col, max_row, max_cells)
    case False{} Con{K.Dims{r, c}, rest}:
      %Equal.sym(Nat, K.add_sat(rows, r, max_row), L.spec_add_sat(rows, r, max_row), add_sat_eq_spec(rows, r, max_row)) : {K.plan_stack.go(False{}, rest, _, K.max_nat(cols, c), max_col, max_row, max_cells) == L.spec_stack_fold(False{}, rest, L.spec_add_sat(rows, r, max_row), L.spec_max(cols, c), max_col, max_row, max_cells) : K.DimOut}
      %Equal.sym(Nat, K.max_nat(cols, c), L.spec_max(cols, c), max_nat_eq_spec(cols, c)) : {K.plan_stack.go(False{}, rest, L.spec_add_sat(rows, r, max_row), _, max_col, max_row, max_cells) == L.spec_stack_fold(False{}, rest, L.spec_add_sat(rows, r, max_row), L.spec_max(cols, c), max_col, max_row, max_cells) : K.DimOut}
      plan_stack_go_spec(False{}, rest, L.spec_add_sat(rows, r, max_row), L.spec_max(cols, c), max_col, max_row, max_cells)

def L.plan_stack_matches_spec(is_h, shapes, max_col, max_row, max_cells):
  match shapes:
    case Nil{}:
      {==}
    case Con{K.Dims{r, c}, rest}:
      plan_stack_go_spec(is_h, rest, r, c, max_col, max_row, max_cells)

def L.stack_is_src_matches_spec(extent, pos):
  {==}

def L.stack_concrete_h():
  {==}

def L.stack_concrete_v():
  {==}

def L.stack_concrete_h_ok():
  {==}

def L.stack_concrete_h_over():
  {==}

def L.stack_concrete_v_budget():
  {==}

def L.stack_src_inside():
  {==}

def L.stack_src_outside():
  {==}

def L.coerce_scalar_rejects_array(t):
  match t:
    case K.CoerceText{}:
      {==}
    case K.CoerceNum{}:
      {==}
    case K.CoerceTextFormat{}:
      {==}

def L.coerce_scalar_rejects_lambda(t):
  match t:
    case K.CoerceText{}:
      {==}
    case K.CoerceNum{}:
      {==}
    case K.CoerceTextFormat{}:
      {==}

def L.coerce_scalar_rejects_other(t):
  match t:
    case K.CoerceText{}:
      {==}
    case K.CoerceNum{}:
      {==}
    case K.CoerceTextFormat{}:
      {==}

def L.coerce_scalar_preserves_err(t):
  match t:
    case K.CoerceText{}:
      {==}
    case K.CoerceNum{}:
      {==}
    case K.CoerceTextFormat{}:
      {==}

def L.coerce_scalar_preserves_blank(t):
  match t:
    case K.CoerceText{}:
      {==}
    case K.CoerceNum{}:
      {==}
    case K.CoerceTextFormat{}:
      {==}

def L.coerce_text_keeps_text():
  {==}

def L.coerce_text_formats_num():
  {==}

def L.coerce_num_keeps_num():
  {==}

def L.coerce_num_parses_text():
  {==}

def L.coerce_textfmt_keeps_text():
  {==}

def L.coerce_textfmt_formats_num():
  {==}

def L.variadic_flattens_array():
  {==}

def L.variadic_rejects_lambda():
  {==}

def L.variadic_rejects_other():
  {==}

def L.variadic_passes_text():
  {==}

def L.variadic_passes_num():
  {==}

def L.variadic_passes_blank():
  {==}

def L.variadic_passes_err():
  {==}
