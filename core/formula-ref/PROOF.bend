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

law bool_cmp_eq_refl:
  for +b: Bool
  {Cmp.is_eq(Bool.cmp(b, b)) == True{} : Bool}
def bool_cmp_eq_refl(b):
  match b:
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

law and_false_r:
  for +a: Bool
  {Bool.and(a, False{}) == False{} : Bool}
def and_false_r(a):
  match a:
    case True{}:
      {==}
    case False{}:
      {==}

# ---- Natural numbers ----

law nat_eq_refl:
  for +n: Nat
  {Nat.is_eq(n, n) == True{} : Bool}
def nat_eq_refl(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      nat_eq_refl(p)

law le_refl:
  for +n: Nat
  {Nat.is_le(n, n) == True{} : Bool}
def le_refl(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      le_refl(p)

law lt_irrefl:
  for +n: Nat
  {Nat.is_lt(n, n) == False{} : Bool}
def lt_irrefl(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      lt_irrefl(p)

law lt_not_le:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_lt(a, b) == True{} : Bool}
  {Nat.is_le(b, a) == False{} : Bool}
def lt_not_le(a, b, h):
  match a b:
    case 0n 0n:
      Empty.absurd({Nat.is_le(0n, 0n) == False{} : Bool}, clash_ft(h))
    case 0n 1n+bp:
      {==}
    case 1n+ap 0n:
      Empty.absurd({Nat.is_le(0n, 1n+ap) == False{} : Bool}, clash_ft(h))
    case 1n+ap 1n+bp:
      lt_not_le(ap, bp, h)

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

law add_assoc:
  for +a: Nat
  for +b: Nat
  for +c: Nat
  {Nat.add(Nat.add(a, b), c) == Nat.add(a, Nat.add(b, c)) : Nat}
def add_assoc(a, b, c):
  match a:
    case 0n:
      {==}
    case 1n+p:
      %add_assoc(p, b, c) : {1n+Nat.add(Nat.add(p, b), c) == 1n+_ : Nat}
      {==}

law sub_zero:
  for +n: Nat
  {Nat.sub(n, 0n) == n : Nat}
def sub_zero(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      {==}

law add_sub:
  for +by: Nat
  for +n: Nat
  {Nat.sub(Nat.add(by, n), by) == n : Nat}
def add_sub(by, n):
  match by:
    case 0n:
      sub_zero(n)
    case 1n+b:
      add_sub(b, n)

law lt_succ:
  for +n: Nat
  for +at: Nat
  for behind: {Nat.is_lt(n, at) == False{} : Bool}
  {Nat.is_lt(1n+n, at) == False{} : Bool}
def lt_succ(n, at, behind):
  match n at:
    case _ 0n:
      {==}
    case 0n 1n+a:
      Empty.absurd({Nat.is_lt(1n, 1n+a) == False{} : Bool}, clash_tf(behind))
    case 1n+p 1n+a:
      lt_succ(p, a, behind)

law lt_add:
  for +by: Nat
  for +n: Nat
  for +at: Nat
  for behind: {Nat.is_lt(n, at) == False{} : Bool}
  {Nat.is_lt(Nat.add(by, n), at) == False{} : Bool}
def lt_add(by, n, at, behind):
  match by:
    case 0n:
      behind
    case 1n+b:
      lt_succ(Nat.add(b, n), at, lt_add(b, n, at, behind))

law lt_both:
  for +by: Nat
  for +n: Nat
  for +at: Nat
  {Nat.is_lt(Nat.add(by, n), Nat.add(by, at)) == Nat.is_lt(n, at) : Bool}
def lt_both(by, n, at):
  match by:
    case 0n:
      {==}
    case 1n+b:
      lt_both(b, n, at)

law lt_succ_add:
  for +b: Nat
  for +at: Nat
  {Nat.is_lt(at, 1n+Nat.add(b, at)) == True{} : Bool}
def lt_succ_add(b, at):
  match at:
    case 0n:
      {==}
    case 1n+ap:
      %Equal.sym(Nat, Nat.add(b, 1n+ap), 1n+Nat.add(b, ap), add_succ(b, ap)) : {Nat.is_lt(1n+ap, 1n+_) == True{} : Bool}
      lt_succ_add(b, ap)

law lt_add_right:
  for +at: Nat
  for +k: Nat
  for +by: Nat
  for hk: {Nat.is_lt(k, by) == True{} : Bool}
  {Nat.is_lt(Nat.add(k, at), Nat.add(by, at)) == True{} : Bool}
def lt_add_right(at, k, by, hk):
  match k by:
    case 0n 0n:
      Empty.absurd({Nat.is_lt(at, at) == True{} : Bool}, clash_ft(hk))
    case 0n 1n+bp:
      lt_succ_add(bp, at)
    case 1n+kp 0n:
      Empty.absurd({Nat.is_lt(1n+Nat.add(kp, at), at) == True{} : Bool}, clash_ft(hk))
    case 1n+kp 1n+bp:
      lt_add_right(at, kp, bp, hk)

law le_succ_right:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.is_le(a, 1n+b) == True{} : Bool}
def le_succ_right(a, b, h):
  match a b:
    case 0n b:
      {==}
    case 1n+ap 0n:
      Empty.absurd({Nat.is_le(1n+ap, 1n) == True{} : Bool}, clash_ft(h))
    case 1n+ap 1n+bp:
      le_succ_right(ap, bp, h)

law le_add_right:
  for +by: Nat
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.is_le(a, Nat.add(by, b)) == True{} : Bool}
def le_add_right(by, a, b, h):
  match by:
    case 0n:
      h
    case 1n+p:
      le_succ_right(a, Nat.add(p, b), le_add_right(p, a, b, h))

# ---- List helpers ----

law list_drop_append:
  for -A: Data
  for +xs: List<&2, A>
  for +ys: List<&2, A>
  {List.drop(&2, A, List.append(&2, A, xs, ys), List.length(&2, A, xs)) == ys : List<&2, A>}
def list_drop_append(A, xs, ys):
  match xs:
    case Nil{}:
      match ys:
        case Nil{}:
          {==}
        case Con{h, t}:
          {==}
    case Con{h, t}:
      list_drop_append(A, t, ys)

law list_drop_append_plus:
  for -A: Data
  for +xs: List<&2, A>
  for +ys: List<&2, A>
  for +k: Nat
  {List.drop(&2, A, List.append(&2, A, xs, ys), Nat.add(List.length(&2, A, xs), k))
    == List.drop(&2, A, ys, k) : List<&2, A>}
def list_drop_append_plus(A, xs, ys, k):
  match xs:
    case Nil{}:
      {==}
    case Con{h, t}:
      list_drop_append_plus(A, t, ys, k)

law list_take_zero:
  for -A: Data
  for xs: List<&2, A>
  {List.take(&2, A, xs, 0n) == Nil{} : List<&2, A>}
def list_take_zero(A, xs):
  match xs:
    case Nil{}:
      {==}
    case Con{h, t}:
      {==}

law list_get_append:
  for -A: Data
  for +xs: List<&2, A>
  for +y: A
  for +ys: List<&2, A>
  {List.get(&2, A, List.append(&2, A, xs, y <> ys), List.length(&2, A, xs))
    == Some{y} : Maybe<&2, A>}
def list_get_append(A, xs, y, ys):
  match xs:
    case Nil{}:
      {==}
    case Con{h, t}:
      list_get_append(A, t, y, ys)

# ---- Bridges from K's internal helpers to LAWS's independent definitions ----

law qual_step_eq:
  for +t: K.Tok
  for +q: Bool
  {K.next_q(t, q) == L.qual_step(t, q) : Bool}
def qual_step_eq(t, q):
  match t:
    case K.Cell{_, _, _, _}:
      {==}
    case K.Bang{}:
      {==}
    case K.Colon{}:
      {==}
    case K.Sign{}:
      {==}
    case K.Other{}:
      {==}
    case K.Dead{}:
      {==}

law grid_cell_if_eq:
  for ok: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  {K.grid_cell.if(ok, ac, c, ar, r) == Bool.pick(K.Tok, ok, K.Cell{ac, c, ar, r}, K.Dead{}) : K.Tok}
def grid_cell_if_eq(ok, ac, c, ar, r):
  match ok:
    case True{}:
      {==}
    case False{}:
      {==}

law grid_cell_eq:
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  {K.grid_cell(ac, c, ar, r) == L.expect_cell(ac, c, ar, r) : K.Tok}
def grid_cell_eq(ac, c, ar, r):
  grid_cell_if_eq(K.in_grid(c, r), ac, c, ar, r)

law in_band_eq:
  for +b: K.Band
  for +c: Nat
  for +r: Nat
  {K.in_band(b, c, r) == L.spec_in_band(b, c, r) : Bool}
def in_band_eq(b, c, r):
  match b:
    case K.Band{left, right, top, bottom}:
      {==}

law shift_leg_eq:
  for +locked: Bool
  for +s: K.Shift
  for +n: Nat
  {K.shift_leg(locked, s, n) == L.shifted(locked, s, n) : Nat}
def shift_leg_eq(locked, s, n):
  match locked:
    case True{}:
      {==}
    case False{}:
      match s:
        case K.Up{by}:
          {==}
        case K.Down{by}:
          {==}

law offset_active_eq:
  for +band: Maybe<&2, K.Band>
  for +q: Bool
  for +c: Nat
  for +r: Nat
  {K.offset_active(band, q, c, r) == L.offset_moves(band, q, c, r) : Bool}
def offset_active_eq(band, q, c, r):
  match band q:
    case None{} _:
      {==}
    case Some{b} True{}:
      {==}
    case Some{b} False{}:
      in_band_eq(b, c, r)

law insert_axis_if_eq:
  for front: Bool
  for +n: Nat
  for +by: Nat
  {Some{K.insert_axis.if(front, n, by)} == Bool.pick(Maybe<&2, Nat>, front, Some{n}, Some{Nat.add(by, n)}) : Maybe<&2, Nat>}
def insert_axis_if_eq(front, n, by):
  match front:
    case True{}:
      {==}
    case False{}:
      {==}

law remove_axis_past_eq:
  for inside: Bool
  for +n: Nat
  for +by: Nat
  {K.remove_axis.past(inside, n, by) == Bool.pick(Maybe<&2, Nat>, inside, None{}, Some{Nat.sub(n, by)}) : Maybe<&2, Nat>}
def remove_axis_past_eq(inside, n, by):
  match inside:
    case True{}:
      {==}
    case False{}:
      {==}

law remove_axis_if_eq:
  for front: Bool
  for +n: Nat
  for +at: Nat
  for +by: Nat
  {K.remove_axis.if(front, n, at, by) == Bool.pick(Maybe<&2, Nat>, front, Some{n}, Bool.pick(Maybe<&2, Nat>, Nat.is_lt(n, Nat.add(by, at)), None{}, Some{Nat.sub(n, by)})) : Maybe<&2, Nat>}
def remove_axis_if_eq(front, n, at, by):
  match front:
    case True{}:
      {==}
    case False{}:
      remove_axis_past_eq(Nat.is_lt(n, Nat.add(by, at)), n, by)

law edit_axis_eq:
  for +e: K.Edit
  for +n: Nat
  {K.edit_axis(e, n) == L.edited(e, n) : Maybe<&2, Nat>}
def edit_axis_eq(e, n):
  match e:
    case K.Same{}:
      {==}
    case K.Insert{at, by}:
      insert_axis_if_eq(Nat.is_lt(n, at), n, by)
    case K.Remove{at, by}:
      remove_axis_if_eq(Nat.is_lt(n, at), n, at, by)

law adjust_pair_eq:
  for mc: Maybe<&2, Nat>
  for mr: Maybe<&2, Nat>
  for +ac: Bool
  for +ar: Bool
  {K.adjust_pair(mc, mr, ac, ar) == L.expect_pair(mc, mr, ac, ar) : K.Tok}
def adjust_pair_eq(mc, mr, ac, ar):
  match mc mr:
    case Some{c} Some{r}:
      grid_cell_eq(ac, c, ar, r)
    case None{} _:
      {==}
    case Some{_} None{}:
      {==}

law adjust_cell_eq:
  for +q: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +cols: K.Edit
  for +rows: K.Edit
  {K.adjust_cell(q, ac, c, ar, r, cols, rows) == L.expect_adjust(q, cols, rows, ac, c, ar, r) : K.Tok}
def adjust_cell_eq(q, ac, c, ar, r, cols, rows):
  match q:
    case True{}:
      grid_cell_eq(ac, c, ar, r)
    case False{}:
      %Equal.sym(Maybe<&2, Nat>, K.edit_axis(cols, c), L.edited(cols, c), edit_axis_eq(cols, c)) : {K.adjust_pair(_, K.edit_axis(rows, r), ac, ar) == L.expect_pair(L.edited(cols, c), L.edited(rows, r), ac, ar) : K.Tok}
      %Equal.sym(Maybe<&2, Nat>, K.edit_axis(rows, r), L.edited(rows, r), edit_axis_eq(rows, r)) : {K.adjust_pair(L.edited(cols, c), _, ac, ar) == L.expect_pair(L.edited(cols, c), L.edited(rows, r), ac, ar) : K.Tok}
      adjust_pair_eq(L.edited(cols, c), L.edited(rows, r), ac, ar)

law offset_cell_if_eq:
  for active: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +cols: K.Shift
  for +rows: K.Shift
  {K.offset_cell.if(active, ac, c, ar, r, cols, rows) == Bool.pick(K.Tok, active, L.expect_cell(ac, L.shifted(ac, cols, c), ar, L.shifted(ar, rows, r)), L.expect_cell(ac, c, ar, r)) : K.Tok}
def offset_cell_if_eq(active, ac, c, ar, r, cols, rows):
  match active:
    case True{}:
      %Equal.sym(Nat, K.shift_leg(ac, cols, c), L.shifted(ac, cols, c), shift_leg_eq(ac, cols, c)) : {K.grid_cell(ac, _, ar, K.shift_leg(ar, rows, r)) == L.expect_cell(ac, L.shifted(ac, cols, c), ar, L.shifted(ar, rows, r)) : K.Tok}
      %Equal.sym(Nat, K.shift_leg(ar, rows, r), L.shifted(ar, rows, r), shift_leg_eq(ar, rows, r)) : {K.grid_cell(ac, L.shifted(ac, cols, c), ar, _) == L.expect_cell(ac, L.shifted(ac, cols, c), ar, L.shifted(ar, rows, r)) : K.Tok}
      grid_cell_eq(ac, L.shifted(ac, cols, c), ar, L.shifted(ar, rows, r))
    case False{}:
      grid_cell_eq(ac, c, ar, r)

law offset_cell_eq:
  for +q: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {K.offset_tok(q, K.Cell{ac, c, ar, r}, cols, rows, band) == L.expect_offset(band, q, cols, rows, ac, c, ar, r) : K.Tok}
def offset_cell_eq(q, ac, c, ar, r, cols, rows, band):
  %Equal.sym(Bool, K.offset_active(band, q, c, r), L.offset_moves(band, q, c, r), offset_active_eq(band, q, c, r)) : {K.offset_cell.if(_, ac, c, ar, r, cols, rows) == L.expect_offset(band, q, cols, rows, ac, c, ar, r) : K.Tok}
  offset_cell_if_eq(L.offset_moves(band, q, c, r), ac, c, ar, r, cols, rows)

law replace_cell_eq:
  for +q: Bool
  for +ac: Bool
  for +ar: Bool
  for +to: Maybe<&2, K.Spot>
  {K.replace_cell(q, ac, ar, to) == L.expect_replaced(q, ac, ar, to) : Maybe<&2, K.Tok>}
def replace_cell_eq(q, ac, ar, to):
  match q to:
    case False{} Some{K.Spot{tc, tr}}:
      {==}
    case False{} None{}:
      {==}
    case True{} _:
      {==}

# ---- Simple recursive specifications and tail-recursion equivalence ----

def adjust_from(ts: List<&2, K.Tok>, +q: Bool, +cols: K.Edit, +rows: K.Edit) -> List<&2, K.Tok>:
  match ts:
    case Nil{}:
      Nil{}
    case Con{+t, rest}:
      K.adjust_tok(q, t, cols, rows) <> adjust_from(rest, K.next_q(t, q), cols, rows)

law adjust_go_eq:
  for ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Edit
  for +rows: K.Edit
  for acc: List<&2, K.Tok>
  {K.adjust.go(ts, q, cols, rows, acc)
    == List.reverse.go(&2, K.Tok, acc, adjust_from(ts, q, cols, rows)) : List<&2, K.Tok>}
def adjust_go_eq(ts, q, cols, rows, acc):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, rest}:
      adjust_go_eq(rest, K.next_q(t, q), cols, rows, K.adjust_tok(q, t, cols, rows) <> acc)

law adjust_eq:
  for ts: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  {K.adjust(ts, cols, rows) == adjust_from(ts, False{}, cols, rows) : List<&2, K.Tok>}
def adjust_eq(ts, cols, rows):
  adjust_go_eq(ts, False{}, cols, rows, Nil{})

def offset_from(
  ts: List<&2, K.Tok>, +q: Bool, +cols: K.Shift, +rows: K.Shift, +band: Maybe<&2, K.Band>
) -> List<&2, K.Tok>:
  match ts:
    case Nil{}:
      Nil{}
    case Con{+t, rest}:
      K.offset_tok(q, t, cols, rows, band) <> offset_from(rest, K.next_q(t, q), cols, rows, band)

law offset_go_eq:
  for ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  for acc: List<&2, K.Tok>
  {K.offset.go(ts, q, cols, rows, band, acc)
    == List.reverse.go(&2, K.Tok, acc, offset_from(ts, q, cols, rows, band)) : List<&2, K.Tok>}
def offset_go_eq(ts, q, cols, rows, band, acc):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, rest}:
      offset_go_eq(rest, K.next_q(t, q), cols, rows, band, K.offset_tok(q, t, cols, rows, band) <> acc)

law offset_eq:
  for ts: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {K.offset(ts, cols, rows, band) == offset_from(ts, False{}, cols, rows, band) : List<&2, K.Tok>}
def offset_eq(ts, cols, rows, band):
  offset_go_eq(ts, False{}, cols, rows, band, Nil{})

def replace_from(rs: List<&2, K.Ref>, +q: Bool) -> List<&2, Maybe<&2, K.Tok>>:
  match rs:
    case Nil{}:
      Nil{}
    case Con{K.Ref{+t, to}, rest}:
      K.replace_step(q, t, to) <> replace_from(rest, K.next_q(t, q))

law replace_go_eq:
  for rs: List<&2, K.Ref>
  for +q: Bool
  for acc: List<&2, Maybe<&2, K.Tok>>
  {K.replace.go(rs, q, acc)
    == List.reverse.go(&2, Maybe<&2, K.Tok>, acc, replace_from(rs, q)) : List<&2, Maybe<&2, K.Tok>>}
def replace_go_eq(rs, q, acc):
  match rs:
    case Nil{}:
      {==}
    case Con{K.Ref{+t, to}, rest}:
      replace_go_eq(rest, K.next_q(t, q), K.replace_step(q, t, to) <> acc)

law replace_eq:
  for rs: List<&2, K.Ref>
  {K.replace(rs) == replace_from(rs, False{}) : List<&2, Maybe<&2, K.Tok>>}
def replace_eq(rs):
  replace_go_eq(rs, False{}, Nil{})

# ---- Append splitting for the simple specs (bridging K.next_q to L.qual_step) ----

law adjust_from_append:
  for +xs: List<&2, K.Tok>
  for +ys: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Edit
  for +rows: K.Edit
  {adjust_from(List.append(&2, K.Tok, xs, ys), q, cols, rows)
    == List.append(&2, K.Tok, adjust_from(xs, q, cols, rows),
         adjust_from(ys, L.qual_after(xs, q), cols, rows)) : List<&2, K.Tok>}
def adjust_from_append(xs, ys, q, cols, rows):
  match xs:
    case Nil{}:
      {==}
    case Con{+h, t}:
      %Equal.sym(Bool, K.next_q(h, q), L.qual_step(h, q), qual_step_eq(h, q)) : {K.adjust_tok(q, h, cols, rows) <> adjust_from(List.append(&2, K.Tok, t, ys), _, cols, rows) == K.adjust_tok(q, h, cols, rows) <> List.append(&2, K.Tok, adjust_from(t, K.next_q(h, q), cols, rows), adjust_from(ys, L.qual_after(t, L.qual_step(h, q)), cols, rows)) : List<&2, K.Tok>}
      %Equal.sym(Bool, K.next_q(h, q), L.qual_step(h, q), qual_step_eq(h, q)) : {K.adjust_tok(q, h, cols, rows) <> adjust_from(List.append(&2, K.Tok, t, ys), L.qual_step(h, q), cols, rows) == K.adjust_tok(q, h, cols, rows) <> List.append(&2, K.Tok, adjust_from(t, _, cols, rows), adjust_from(ys, L.qual_after(t, L.qual_step(h, q)), cols, rows)) : List<&2, K.Tok>}
      %adjust_from_append(t, ys, L.qual_step(h, q), cols, rows) : {K.adjust_tok(q, h, cols, rows) <> adjust_from(List.append(&2, K.Tok, t, ys), L.qual_step(h, q), cols, rows) == K.adjust_tok(q, h, cols, rows) <> _ : List<&2, K.Tok>}
      {==}

law offset_from_append:
  for +xs: List<&2, K.Tok>
  for +ys: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {offset_from(List.append(&2, K.Tok, xs, ys), q, cols, rows, band)
    == List.append(&2, K.Tok, offset_from(xs, q, cols, rows, band),
         offset_from(ys, L.qual_after(xs, q), cols, rows, band)) : List<&2, K.Tok>}
def offset_from_append(xs, ys, q, cols, rows, band):
  match xs:
    case Nil{}:
      {==}
    case Con{+h, t}:
      %Equal.sym(Bool, K.next_q(h, q), L.qual_step(h, q), qual_step_eq(h, q)) : {K.offset_tok(q, h, cols, rows, band) <> offset_from(List.append(&2, K.Tok, t, ys), _, cols, rows, band) == K.offset_tok(q, h, cols, rows, band) <> List.append(&2, K.Tok, offset_from(t, K.next_q(h, q), cols, rows, band), offset_from(ys, L.qual_after(t, L.qual_step(h, q)), cols, rows, band)) : List<&2, K.Tok>}
      %Equal.sym(Bool, K.next_q(h, q), L.qual_step(h, q), qual_step_eq(h, q)) : {K.offset_tok(q, h, cols, rows, band) <> offset_from(List.append(&2, K.Tok, t, ys), L.qual_step(h, q), cols, rows, band) == K.offset_tok(q, h, cols, rows, band) <> List.append(&2, K.Tok, offset_from(t, _, cols, rows, band), offset_from(ys, L.qual_after(t, L.qual_step(h, q)), cols, rows, band)) : List<&2, K.Tok>}
      %offset_from_append(t, ys, L.qual_step(h, q), cols, rows, band) : {K.offset_tok(q, h, cols, rows, band) <> offset_from(List.append(&2, K.Tok, t, ys), L.qual_step(h, q), cols, rows, band) == K.offset_tok(q, h, cols, rows, band) <> _ : List<&2, K.Tok>}
      {==}

law replace_from_append:
  for +xs: List<&2, K.Ref>
  for +ys: List<&2, K.Ref>
  for +q: Bool
  {replace_from(List.append(&2, K.Ref, xs, ys), q)
    == List.append(&2, Maybe<&2, K.Tok>, replace_from(xs, q),
         replace_from(ys, L.ref_qual_after(xs, q))) : List<&2, Maybe<&2, K.Tok>>}
def replace_from_append(xs, ys, q):
  match xs:
    case Nil{}:
      {==}
    case Con{K.Ref{+h, to}, t}:
      %Equal.sym(Bool, K.next_q(h, q), L.qual_step(h, q), qual_step_eq(h, q)) : {K.replace_step(q, h, to) <> replace_from(List.append(&2, K.Ref, t, ys), _) == K.replace_step(q, h, to) <> List.append(&2, Maybe<&2, K.Tok>, replace_from(t, K.next_q(h, q)), replace_from(ys, L.ref_qual_after(t, L.qual_step(h, q)))) : List<&2, Maybe<&2, K.Tok>>}
      %Equal.sym(Bool, K.next_q(h, q), L.qual_step(h, q), qual_step_eq(h, q)) : {K.replace_step(q, h, to) <> replace_from(List.append(&2, K.Ref, t, ys), L.qual_step(h, q)) == K.replace_step(q, h, to) <> List.append(&2, Maybe<&2, K.Tok>, replace_from(t, _), replace_from(ys, L.ref_qual_after(t, L.qual_step(h, q)))) : List<&2, Maybe<&2, K.Tok>>}
      %replace_from_append(t, ys, L.qual_step(h, q)) : {K.replace_step(q, h, to) <> replace_from(List.append(&2, K.Ref, t, ys), L.qual_step(h, q)) == K.replace_step(q, h, to) <> _ : List<&2, Maybe<&2, K.Tok>>}
      {==}

# ---- 1. Length preservation ----

law adjust_from_length:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Edit
  for +rows: K.Edit
  {List.length(&2, K.Tok, adjust_from(ts, q, cols, rows)) == List.length(&2, K.Tok, ts) : Nat}
def adjust_from_length(ts, q, cols, rows):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, rest}:
      %adjust_from_length(rest, K.next_q(t, q), cols, rows) : {1n+List.length(&2, K.Tok, adjust_from(rest, K.next_q(t, q), cols, rows)) == 1n+_ : Nat}
      {==}

def L.adjust_preserves_length(ts, cols, rows):
  %Equal.sym(List<&2, K.Tok>, K.adjust(ts, cols, rows), adjust_from(ts, False{}, cols, rows), adjust_eq(ts, cols, rows)) : {List.length(&2, K.Tok, _) == List.length(&2, K.Tok, ts) : Nat}
  adjust_from_length(ts, False{}, cols, rows)

law offset_from_length:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {List.length(&2, K.Tok, offset_from(ts, q, cols, rows, band)) == List.length(&2, K.Tok, ts) : Nat}
def offset_from_length(ts, q, cols, rows, band):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, rest}:
      %offset_from_length(rest, K.next_q(t, q), cols, rows, band) : {1n+List.length(&2, K.Tok, offset_from(rest, K.next_q(t, q), cols, rows, band)) == 1n+_ : Nat}
      {==}

def L.offset_preserves_length(ts, cols, rows, band):
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, cols, rows, band), offset_from(ts, False{}, cols, rows, band), offset_eq(ts, cols, rows, band)) : {List.length(&2, K.Tok, _) == List.length(&2, K.Tok, ts) : Nat}
  offset_from_length(ts, False{}, cols, rows, band)

law replace_from_length:
  for +rs: List<&2, K.Ref>
  for +q: Bool
  {List.length(&2, Maybe<&2, K.Tok>, replace_from(rs, q)) == List.length(&2, K.Ref, rs) : Nat}
def replace_from_length(rs, q):
  match rs:
    case Nil{}:
      {==}
    case Con{K.Ref{+t, to}, rest}:
      %replace_from_length(rest, K.next_q(t, q)) : {1n+List.length(&2, Maybe<&2, K.Tok>, replace_from(rest, K.next_q(t, q))) == 1n+_ : Nat}
      {==}

def L.replace_preserves_length(rs):
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, K.replace(rs), replace_from(rs, False{}), replace_eq(rs)) : {List.length(&2, Maybe<&2, K.Tok>, _) == List.length(&2, K.Ref, rs) : Nat}
  replace_from_length(rs, False{})

# ---- 2. Non-cell tokens are unchanged / None ----

law adjust_tok_non_cell:
  for +q: Bool
  for +t: K.Tok
  for +cols: K.Edit
  for +rows: K.Edit
  for nc: {L.is_cell(t) == False{} : Bool}
  {K.adjust_tok(q, t, cols, rows) == t : K.Tok}
def adjust_tok_non_cell(q, t, cols, rows, nc):
  match t:
    case K.Cell{ac, c, ar, r}:
      Empty.absurd({K.adjust_cell(q, ac, c, ar, r, cols, rows) == K.Cell{ac, c, ar, r} : K.Tok}, clash_tf(nc))
    case K.Bang{}:
      {==}
    case K.Colon{}:
      {==}
    case K.Sign{}:
      {==}
    case K.Other{}:
      {==}
    case K.Dead{}:
      {==}

law adjust_from_keeps_non_cells:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Edit
  for +rows: K.Edit
  for +i: Nat
  for +t: K.Tok
  for at: {List.get(&2, K.Tok, ts, i) == Some{t} : Maybe<&2, K.Tok>}
  for nc: {L.is_cell(t) == False{} : Bool}
  {List.get(&2, K.Tok, adjust_from(ts, q, cols, rows), i) == Some{t} : Maybe<&2, K.Tok>}
def adjust_from_keeps_non_cells(ts, q, cols, rows, i, t, at, nc):
  match ts i:
    case Nil{} _:
      Empty.absurd({None{} == Some{t} : Maybe<&2, K.Tok>}, none_ne_some(K.Tok, t, at))
    case Con{+h, rest} 0n:
      %Equal.sym(K.Tok, h, t, some_inj(K.Tok, h, t, at)) : {Some{K.adjust_tok(q, _, cols, rows)} == Some{t} : Maybe<&2, K.Tok>}
      %Equal.sym(K.Tok, K.adjust_tok(q, t, cols, rows), t, adjust_tok_non_cell(q, t, cols, rows, nc)) : {Some{_} == Some{t} : Maybe<&2, K.Tok>}
      {==}
    case Con{+h, rest} 1n+p:
      adjust_from_keeps_non_cells(rest, K.next_q(h, q), cols, rows, p, t, at, nc)

def L.adjust_keeps_non_cells(ts, cols, rows, i, t, at, nc):
  %Equal.sym(List<&2, K.Tok>, K.adjust(ts, cols, rows), adjust_from(ts, False{}, cols, rows), adjust_eq(ts, cols, rows)) : {List.get(&2, K.Tok, _, i) == Some{t} : Maybe<&2, K.Tok>}
  adjust_from_keeps_non_cells(ts, False{}, cols, rows, i, t, at, nc)

law offset_tok_non_cell:
  for +q: Bool
  for +t: K.Tok
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  for nc: {L.is_cell(t) == False{} : Bool}
  {K.offset_tok(q, t, cols, rows, band) == t : K.Tok}
def offset_tok_non_cell(q, t, cols, rows, band, nc):
  match t:
    case K.Cell{ac, c, ar, r}:
      Empty.absurd({K.offset_tok(q, K.Cell{ac, c, ar, r}, cols, rows, band) == K.Cell{ac, c, ar, r} : K.Tok}, clash_tf(nc))
    case K.Bang{}:
      {==}
    case K.Colon{}:
      {==}
    case K.Sign{}:
      {==}
    case K.Other{}:
      {==}
    case K.Dead{}:
      {==}

law offset_from_keeps_non_cells:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  for +i: Nat
  for +t: K.Tok
  for at: {List.get(&2, K.Tok, ts, i) == Some{t} : Maybe<&2, K.Tok>}
  for nc: {L.is_cell(t) == False{} : Bool}
  {List.get(&2, K.Tok, offset_from(ts, q, cols, rows, band), i) == Some{t} : Maybe<&2, K.Tok>}
def offset_from_keeps_non_cells(ts, q, cols, rows, band, i, t, at, nc):
  match ts i:
    case Nil{} _:
      Empty.absurd({None{} == Some{t} : Maybe<&2, K.Tok>}, none_ne_some(K.Tok, t, at))
    case Con{+h, rest} 0n:
      %Equal.sym(K.Tok, h, t, some_inj(K.Tok, h, t, at)) : {Some{K.offset_tok(q, _, cols, rows, band)} == Some{t} : Maybe<&2, K.Tok>}
      %Equal.sym(K.Tok, K.offset_tok(q, t, cols, rows, band), t, offset_tok_non_cell(q, t, cols, rows, band, nc)) : {Some{_} == Some{t} : Maybe<&2, K.Tok>}
      {==}
    case Con{+h, rest} 1n+p:
      offset_from_keeps_non_cells(rest, K.next_q(h, q), cols, rows, band, p, t, at, nc)

def L.offset_keeps_non_cells(ts, cols, rows, band, i, t, at, nc):
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, cols, rows, band), offset_from(ts, False{}, cols, rows, band), offset_eq(ts, cols, rows, band)) : {List.get(&2, K.Tok, _, i) == Some{t} : Maybe<&2, K.Tok>}
  offset_from_keeps_non_cells(ts, False{}, cols, rows, band, i, t, at, nc)

law replace_step_non_cell:
  for +q: Bool
  for +t: K.Tok
  for +to: Maybe<&2, K.Spot>
  for nc: {L.is_cell(t) == False{} : Bool}
  {K.replace_step(q, t, to) == None{} : Maybe<&2, K.Tok>}
def replace_step_non_cell(q, t, to, nc):
  match t:
    case K.Cell{ac, c, ar, r}:
      Empty.absurd({K.replace_cell(q, ac, ar, to) == None{} : Maybe<&2, K.Tok>}, clash_tf(nc))
    case K.Bang{}:
      {==}
    case K.Colon{}:
      {==}
    case K.Sign{}:
      {==}
    case K.Other{}:
      {==}
    case K.Dead{}:
      {==}

def ref_tok(r: K.Ref) -> K.Tok:
  match r:
    case K.Ref{t, _}:
      t

law replace_from_skips_non_cells:
  for +rs: List<&2, K.Ref>
  for +q: Bool
  for +i: Nat
  for +t: K.Tok
  for +to: Maybe<&2, K.Spot>
  for at: {List.get(&2, K.Ref, rs, i) == Some{K.Ref{t, to}} : Maybe<&2, K.Ref>}
  for nc: {L.is_cell(t) == False{} : Bool}
  {List.get(&2, Maybe<&2, K.Tok>, replace_from(rs, q), i) == Some{None{}} : Maybe<&2, Maybe<&2, K.Tok>>}
def replace_from_skips_non_cells(rs, q, i, t, to, at, nc):
  match rs i:
    case Nil{} _:
      Empty.absurd({None{} == Some{None{}} : Maybe<&2, Maybe<&2, K.Tok>>}, none_ne_some(K.Ref, K.Ref{t, to}, at))
    case Con{K.Ref{+ht, +hto}, rest} 0n:
      %Equal.sym(K.Tok, ht, t, Equal.cong(K.Ref, K.Tok, ref_tok, K.Ref{ht, hto}, K.Ref{t, to}, some_inj(K.Ref, K.Ref{ht, hto}, K.Ref{t, to}, at))) : {Some{K.replace_step(q, _, hto)} == Some{None{}} : Maybe<&2, Maybe<&2, K.Tok>>}
      %Equal.sym(Maybe<&2, K.Tok>, K.replace_step(q, t, hto), None{}, replace_step_non_cell(q, t, hto, nc)) : {Some{_} == Some{None{}} : Maybe<&2, Maybe<&2, K.Tok>>}
      {==}
    case Con{K.Ref{+ht, hto}, rest} 1n+p:
      replace_from_skips_non_cells(rest, K.next_q(ht, q), p, t, to, at, nc)

def L.replace_skips_non_cells(rs, i, t, to, at, nc):
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, K.replace(rs), replace_from(rs, False{}), replace_eq(rs)) : {List.get(&2, Maybe<&2, K.Tok>, _, i) == Some{None{}} : Maybe<&2, Maybe<&2, K.Tok>>}
  replace_from_skips_non_cells(rs, False{}, i, t, to, at, nc)

# ---- 3. Round-trip inverse laws ----

law axis_front:
  for +n: Nat
  for +at: Nat
  for +by: Nat
  for front: {Nat.is_lt(n, at) == True{} : Bool}
  {K.remove_axis(n, at, by) == Some{n} : Maybe<&2, Nat>}
def axis_front(n, at, by, front):
  %Equal.sym(Bool, Nat.is_lt(n, at), True{}, front) : {K.remove_axis.if(_, n, at, by) == Some{n} : Maybe<&2, Nat>}
  {==}

law axis_behind:
  for +n: Nat
  for +at: Nat
  for +by: Nat
  for +behind: {Nat.is_lt(n, at) == False{} : Bool}
  {K.remove_axis(Nat.add(by, n), at, by) == Some{n} : Maybe<&2, Nat>}
def axis_behind(n, at, by, behind):
  %Equal.sym(Bool, Nat.is_lt(Nat.add(by, n), at), False{}, lt_add(by, n, at, behind)) : {K.remove_axis.if(_, Nat.add(by, n), at, by) == Some{n} : Maybe<&2, Nat>}
  %Equal.sym(Bool, Nat.is_lt(Nat.add(by, n), Nat.add(by, at)), False{}, Equal.trans(Bool, Nat.is_lt(Nat.add(by, n), Nat.add(by, at)), Nat.is_lt(n, at), False{}, lt_both(by, n, at), behind)) : {K.remove_axis.past(_, Nat.add(by, n), by) == Some{n} : Maybe<&2, Nat>}
  %Equal.sym(Nat, Nat.sub(Nat.add(by, n), by), n, add_sub(by, n)) : {Some{_} == Some{n} : Maybe<&2, Nat>}
  {==}

law axis_case:
  for b: Bool
  for +n: Nat
  for +at: Nat
  for +by: Nat
  for same: {Nat.is_lt(n, at) == b : Bool}
  {K.remove_axis(K.insert_axis.if(b, n, by), at, by) == Some{n} : Maybe<&2, Nat>}
def axis_case(b, n, at, by, same):
  match b:
    case True{}:
      axis_front(n, at, by, same)
    case False{}:
      axis_behind(n, at, by, same)

law remove_insert_axis:
  for +n: Nat
  for +at: Nat
  for +by: Nat
  {K.remove_axis(K.insert_axis(n, at, by), at, by) == Some{n} : Maybe<&2, Nat>}
def remove_insert_axis(n, at, by):
  axis_case(Nat.is_lt(n, at), n, at, by, {==})

law roundtrip_cell_step:
  for ok_mid: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +c1: Nat
  for +r1: Nat
  for +rest: List<&2, K.Tok>
  for +mid_rest: List<&2, K.Tok>
  for +c_rem: K.Edit
  for +r_rem: K.Edit
  for ok0: {K.in_grid(c, r) == True{} : Bool}
  for hc: {K.edit_axis(c_rem, c1) == Some{c} : Maybe<&2, Nat>}
  for hr: {K.edit_axis(r_rem, r1) == Some{r} : Maybe<&2, Nat>}
  for kept: {L.none_left_grid(K.Cell{ac, c, ar, r} <> rest, K.grid_cell.if(ok_mid, ac, c1, ar, r1) <> mid_rest) == True{} : Bool}
  for ih: {L.none_left_grid(rest, mid_rest) == True{} : Bool} -> {adjust_from(mid_rest, False{}, c_rem, r_rem) == rest : List<&2, K.Tok>}
  {adjust_from(K.grid_cell.if(ok_mid, ac, c1, ar, r1) <> mid_rest, False{}, c_rem, r_rem) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
def roundtrip_cell_step(ok_mid, ac, c, ar, r, c1, r1, rest, mid_rest, c_rem, r_rem, ok0, hc, hr, kept, ih):
  match ok_mid:
    case False{}:
      Empty.absurd({adjust_from(K.Dead{} <> mid_rest, False{}, c_rem, r_rem) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}, clash_ft(kept))
    case True{}:
      %Equal.sym(Maybe<&2, Nat>, K.edit_axis(c_rem, c1), Some{c}, hc) : {K.adjust_pair(_, K.edit_axis(r_rem, r1), ac, ar) <> adjust_from(mid_rest, False{}, c_rem, r_rem) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
      %Equal.sym(Maybe<&2, Nat>, K.edit_axis(r_rem, r1), Some{r}, hr) : {K.adjust_pair(Some{c}, _, ac, ar) <> adjust_from(mid_rest, False{}, c_rem, r_rem) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok0) : {K.grid_cell.if(_, ac, c, ar, r) <> adjust_from(mid_rest, False{}, c_rem, r_rem) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
      %Equal.sym(List<&2, K.Tok>, adjust_from(mid_rest, False{}, c_rem, r_rem), rest, ih(kept)) : {K.Cell{ac, c, ar, r} <> _ == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
      {==}

law roundtrip_both:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +at_c: Nat
  for +by_c: Nat
  for +at_r: Nat
  for +by_r: Nat
  for +ok: {L.all_in_grid(ts) == True{} : Bool}
  for +kept: {L.none_left_grid(ts, adjust_from(ts, q, K.Insert{at_c, by_c}, K.Insert{at_r, by_r})) == True{} : Bool}
  {adjust_from(adjust_from(ts, q, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), q, K.Remove{at_c, by_c}, K.Remove{at_r, by_r})
    == ts : List<&2, K.Tok>}
def roundtrip_both(ts, q, at_c, by_c, at_r, by_r, ok, kept):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, +rest}:
      match t q:
        case K.Cell{+ac, +c, +ar, +r} True{}:
          %Equal.sym(Bool, K.in_grid(c, r), True{}, and_left(K.in_grid(c, r), L.all_in_grid(rest), ok)) : {adjust_from(K.grid_cell.if(_, ac, c, ar, r) <> adjust_from(rest, True{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), True{}, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          %Equal.sym(Bool, K.in_grid(c, r), True{}, and_left(K.in_grid(c, r), L.all_in_grid(rest), ok)) : {K.grid_cell.if(_, ac, c, ar, r) <> adjust_from(adjust_from(rest, True{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), True{}, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, True{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), True{}, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), rest, roundtrip_both(rest, True{}, at_c, by_c, at_r, by_r, and_right(K.in_grid(c, r), L.all_in_grid(rest), ok), (%and_left(K.in_grid(c, r), L.all_in_grid(rest), ok) : {L.none_left_grid(K.Cell{ac, c, ar, r} <> rest, K.grid_cell.if(_, ac, c, ar, r) <> adjust_from(rest, True{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r})) == True{} : Bool}; kept))) : {K.Cell{ac, c, ar, r} <> _ == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          {==}
        case K.Cell{+ac, +c, +ar, +r} False{}:
          roundtrip_cell_step(
            K.in_grid(K.insert_axis(c, at_c, by_c), K.insert_axis(r, at_r, by_r)),
            ac, c, ar, r, K.insert_axis(c, at_c, by_c), K.insert_axis(r, at_r, by_r),
            rest, adjust_from(rest, False{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}),
            K.Remove{at_c, by_c}, K.Remove{at_r, by_r},
            and_left(K.in_grid(c, r), L.all_in_grid(rest), ok),
            remove_insert_axis(c, at_c, by_c),
            remove_insert_axis(r, at_r, by_r),
            kept,
            k_rest => roundtrip_both(rest, False{}, at_c, by_c, at_r, by_r, and_right(K.in_grid(c, r), L.all_in_grid(rest), ok), k_rest))
        case K.Bang{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, True{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), True{}, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), rest, roundtrip_both(rest, True{}, at_c, by_c, at_r, by_r, ok, kept)) : {K.Bang{} <> _ == K.Bang{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Colon{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, q, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), q, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), rest, roundtrip_both(rest, q, at_c, by_c, at_r, by_r, ok, kept)) : {K.Colon{} <> _ == K.Colon{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Sign{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, False{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), False{}, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), rest, roundtrip_both(rest, False{}, at_c, by_c, at_r, by_r, ok, kept)) : {K.Sign{} <> _ == K.Sign{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Other{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, q, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), q, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), rest, roundtrip_both(rest, q, at_c, by_c, at_r, by_r, ok, kept)) : {K.Other{} <> _ == K.Other{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Dead{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, q, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), q, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), rest, roundtrip_both(rest, q, at_c, by_c, at_r, by_r, ok, kept)) : {K.Dead{} <> _ == K.Dead{} <> rest : List<&2, K.Tok>}
          {==}

def L.insert_then_remove_restores(ts, at_c, by_c, at_r, by_r, ok, kept):
  %Equal.sym(List<&2, K.Tok>, K.adjust(ts, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), adjust_from(ts, False{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), adjust_eq(ts, K.Insert{at_c, by_c}, K.Insert{at_r, by_r})) : {K.adjust(_, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}) == ts : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.adjust(adjust_from(ts, False{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), adjust_from(adjust_from(ts, False{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), False{}, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), adjust_eq(adjust_from(ts, False{}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), K.Remove{at_c, by_c}, K.Remove{at_r, by_r})) : {_ == ts : List<&2, K.Tok>}
  roundtrip_both(ts, False{}, at_c, by_c, at_r, by_r, ok,
    (%adjust_eq(ts, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}) : {L.none_left_grid(ts, _) == True{} : Bool}; kept))

law insert_row_in_grid.case:
  for front: Bool
  for +c: Nat
  for +r: Nat
  for +by: Nat
  for +ok: {L.spec_in_grid(c, r) == True{} : Bool}
  {K.in_grid(c, K.insert_axis.if(front, r, by)) == True{} : Bool}
def insert_row_in_grid.case(front, c, r, by, ok):
  match front:
    case True{}:
      ok
    case False{}:
      and_true(
        Nat.is_le(1n, c),
        Bool.and(Nat.is_le(c, 702n), Nat.is_le(1n, Nat.add(by, r))),
        and_left(Nat.is_le(1n, c), Bool.and(Nat.is_le(c, 702n), Nat.is_le(1n, r)), ok),
        and_true(
          Nat.is_le(c, 702n),
          Nat.is_le(1n, Nat.add(by, r)),
          and_left(Nat.is_le(c, 702n), Nat.is_le(1n, r), and_right(Nat.is_le(1n, c), Bool.and(Nat.is_le(c, 702n), Nat.is_le(1n, r)), ok)),
          le_add_right(by, 1n, r, and_right(Nat.is_le(c, 702n), Nat.is_le(1n, r), and_right(Nat.is_le(1n, c), Bool.and(Nat.is_le(c, 702n), Nat.is_le(1n, r)), ok)))))

law insert_row_in_grid:
  for +c: Nat
  for +r: Nat
  for +at: Nat
  for +by: Nat
  for +ok: {L.spec_in_grid(c, r) == True{} : Bool}
  {K.in_grid(c, K.insert_axis(r, at, by)) == True{} : Bool}
def insert_row_in_grid(c, r, at, by, ok):
  insert_row_in_grid.case(Nat.is_lt(r, at), c, r, by, ok)

law roundtrip_rows:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +at: Nat
  for +by: Nat
  for +ok: {L.all_in_grid(ts) == True{} : Bool}
  {adjust_from(adjust_from(ts, q, K.Same{}, K.Insert{at, by}), q, K.Same{}, K.Remove{at, by})
    == ts : List<&2, K.Tok>}
def roundtrip_rows(ts, q, at, by, ok):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, +rest}:
      match t q:
        case K.Cell{+ac, +c, +ar, +r} True{}:
          %Equal.sym(Bool, K.in_grid(c, r), True{}, and_left(K.in_grid(c, r), L.all_in_grid(rest), ok)) : {adjust_from(K.grid_cell.if(_, ac, c, ar, r) <> adjust_from(rest, True{}, K.Same{}, K.Insert{at, by}), True{}, K.Same{}, K.Remove{at, by}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          %Equal.sym(Bool, K.in_grid(c, r), True{}, and_left(K.in_grid(c, r), L.all_in_grid(rest), ok)) : {K.grid_cell.if(_, ac, c, ar, r) <> adjust_from(adjust_from(rest, True{}, K.Same{}, K.Insert{at, by}), True{}, K.Same{}, K.Remove{at, by}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, True{}, K.Same{}, K.Insert{at, by}), True{}, K.Same{}, K.Remove{at, by}), rest, roundtrip_rows(rest, True{}, at, by, and_right(K.in_grid(c, r), L.all_in_grid(rest), ok))) : {K.Cell{ac, c, ar, r} <> _ == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          {==}
        case K.Cell{+ac, +c, +ar, +r} False{}:
          %Equal.sym(Bool, K.in_grid(c, K.insert_axis(r, at, by)), True{}, insert_row_in_grid(c, r, at, by, and_left(L.spec_in_grid(c, r), L.all_in_grid(rest), ok))) : {adjust_from(K.grid_cell.if(_, ac, c, ar, K.insert_axis(r, at, by)) <> adjust_from(rest, False{}, K.Same{}, K.Insert{at, by}), False{}, K.Same{}, K.Remove{at, by}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          %Equal.sym(Maybe<&2, Nat>, K.remove_axis(K.insert_axis(r, at, by), at, by), Some{r}, remove_insert_axis(r, at, by)) : {K.adjust_pair(Some{c}, _, ac, ar) <> adjust_from(adjust_from(rest, False{}, K.Same{}, K.Insert{at, by}), False{}, K.Same{}, K.Remove{at, by}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          %Equal.sym(Bool, K.in_grid(c, r), True{}, and_left(K.in_grid(c, r), L.all_in_grid(rest), ok)) : {K.grid_cell.if(_, ac, c, ar, r) <> adjust_from(adjust_from(rest, False{}, K.Same{}, K.Insert{at, by}), False{}, K.Same{}, K.Remove{at, by}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, False{}, K.Same{}, K.Insert{at, by}), False{}, K.Same{}, K.Remove{at, by}), rest, roundtrip_rows(rest, False{}, at, by, and_right(K.in_grid(c, r), L.all_in_grid(rest), ok))) : {K.Cell{ac, c, ar, r} <> _ == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          {==}
        case K.Bang{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, True{}, K.Same{}, K.Insert{at, by}), True{}, K.Same{}, K.Remove{at, by}), rest, roundtrip_rows(rest, True{}, at, by, ok)) : {K.Bang{} <> _ == K.Bang{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Colon{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, q, K.Same{}, K.Insert{at, by}), q, K.Same{}, K.Remove{at, by}), rest, roundtrip_rows(rest, q, at, by, ok)) : {K.Colon{} <> _ == K.Colon{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Sign{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, False{}, K.Same{}, K.Insert{at, by}), False{}, K.Same{}, K.Remove{at, by}), rest, roundtrip_rows(rest, False{}, at, by, ok)) : {K.Sign{} <> _ == K.Sign{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Other{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, q, K.Same{}, K.Insert{at, by}), q, K.Same{}, K.Remove{at, by}), rest, roundtrip_rows(rest, q, at, by, ok)) : {K.Other{} <> _ == K.Other{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Dead{} _:
          %Equal.sym(List<&2, K.Tok>, adjust_from(adjust_from(rest, q, K.Same{}, K.Insert{at, by}), q, K.Same{}, K.Remove{at, by}), rest, roundtrip_rows(rest, q, at, by, ok)) : {K.Dead{} <> _ == K.Dead{} <> rest : List<&2, K.Tok>}
          {==}

def L.insert_rows_then_remove_restores(ts, at, by, ok):
  %Equal.sym(List<&2, K.Tok>, K.adjust(ts, K.Same{}, K.Insert{at, by}), adjust_from(ts, False{}, K.Same{}, K.Insert{at, by}), adjust_eq(ts, K.Same{}, K.Insert{at, by})) : {K.adjust(_, K.Same{}, K.Remove{at, by}) == ts : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.adjust(adjust_from(ts, False{}, K.Same{}, K.Insert{at, by}), K.Same{}, K.Remove{at, by}), adjust_from(adjust_from(ts, False{}, K.Same{}, K.Insert{at, by}), False{}, K.Same{}, K.Remove{at, by}), adjust_eq(adjust_from(ts, False{}, K.Same{}, K.Insert{at, by}), K.Same{}, K.Remove{at, by})) : {_ == ts : List<&2, K.Tok>}
  roundtrip_rows(ts, False{}, at, by, ok)

law shift_leg_up_down:
  for +locked: Bool
  for +d: Nat
  for +n: Nat
  {K.shift_leg(locked, K.Down{d}, K.shift_leg(locked, K.Up{d}, n)) == n : Nat}
def shift_leg_up_down(locked, d, n):
  match locked:
    case True{}:
      {==}
    case False{}:
      add_sub(d, n)

law offset_up_down_cell_step:
  for ok_mid: Bool
  for +q: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +dc: Nat
  for +dr: Nat
  for +rest: List<&2, K.Tok>
  for +mid_rest: List<&2, K.Tok>
  for ok0: {K.in_grid(c, r) == True{} : Bool}
  for kept: {L.none_left_grid(K.Cell{ac, c, ar, r} <> rest, K.grid_cell.if(ok_mid, ac, K.shift_leg(ac, K.Up{dc}, c), ar, K.shift_leg(ar, K.Up{dr}, r)) <> mid_rest) == True{} : Bool}
  for ih: {L.none_left_grid(rest, mid_rest) == True{} : Bool} -> {offset_from(mid_rest, q, K.Down{dc}, K.Down{dr}, None{}) == rest : List<&2, K.Tok>}
  {offset_from(K.grid_cell.if(ok_mid, ac, K.shift_leg(ac, K.Up{dc}, c), ar, K.shift_leg(ar, K.Up{dr}, r)) <> mid_rest, q, K.Down{dc}, K.Down{dr}, None{})
    == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
def offset_up_down_cell_step(ok_mid, q, ac, c, ar, r, dc, dr, rest, mid_rest, ok0, kept, ih):
  match ok_mid:
    case False{}:
      Empty.absurd({offset_from(K.Dead{} <> mid_rest, q, K.Down{dc}, K.Down{dr}, None{}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}, clash_ft(kept))
    case True{}:
      %Equal.sym(Nat, K.shift_leg(ac, K.Down{dc}, K.shift_leg(ac, K.Up{dc}, c)), c, shift_leg_up_down(ac, dc, c)) : {K.grid_cell(ac, _, ar, K.shift_leg(ar, K.Down{dr}, K.shift_leg(ar, K.Up{dr}, r))) <> offset_from(mid_rest, q, K.Down{dc}, K.Down{dr}, None{}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
      %Equal.sym(Nat, K.shift_leg(ar, K.Down{dr}, K.shift_leg(ar, K.Up{dr}, r)), r, shift_leg_up_down(ar, dr, r)) : {K.grid_cell(ac, c, ar, _) <> offset_from(mid_rest, q, K.Down{dc}, K.Down{dr}, None{}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok0) : {K.grid_cell.if(_, ac, c, ar, r) <> offset_from(mid_rest, q, K.Down{dc}, K.Down{dr}, None{}) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
      %Equal.sym(List<&2, K.Tok>, offset_from(mid_rest, q, K.Down{dc}, K.Down{dr}, None{}), rest, ih(kept)) : {K.Cell{ac, c, ar, r} <> _ == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
      {==}

law offset_from_up_then_down:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +dc: Nat
  for +dr: Nat
  for +ok: {L.all_in_grid(ts) == True{} : Bool}
  for +kept: {L.none_left_grid(ts, offset_from(ts, q, K.Up{dc}, K.Up{dr}, None{})) == True{} : Bool}
  {offset_from(offset_from(ts, q, K.Up{dc}, K.Up{dr}, None{}), q, K.Down{dc}, K.Down{dr}, None{})
    == ts : List<&2, K.Tok>}
def offset_from_up_then_down(ts, q, dc, dr, ok, kept):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, +rest}:
      match t:
        case K.Cell{+ac, +c, +ar, +r}:
          offset_up_down_cell_step(
            K.in_grid(K.shift_leg(ac, K.Up{dc}, c), K.shift_leg(ar, K.Up{dr}, r)),
            q, ac, c, ar, r, dc, dr, rest,
            offset_from(rest, q, K.Up{dc}, K.Up{dr}, None{}),
            and_left(K.in_grid(c, r), L.all_in_grid(rest), ok),
            kept,
            k_rest => offset_from_up_then_down(rest, q, dc, dr, and_right(K.in_grid(c, r), L.all_in_grid(rest), ok), k_rest))
        case K.Bang{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, True{}, K.Up{dc}, K.Up{dr}, None{}), True{}, K.Down{dc}, K.Down{dr}, None{}), rest, offset_from_up_then_down(rest, True{}, dc, dr, ok, kept)) : {K.Bang{} <> _ == K.Bang{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Colon{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, q, K.Up{dc}, K.Up{dr}, None{}), q, K.Down{dc}, K.Down{dr}, None{}), rest, offset_from_up_then_down(rest, q, dc, dr, ok, kept)) : {K.Colon{} <> _ == K.Colon{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Sign{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, False{}, K.Up{dc}, K.Up{dr}, None{}), False{}, K.Down{dc}, K.Down{dr}, None{}), rest, offset_from_up_then_down(rest, False{}, dc, dr, ok, kept)) : {K.Sign{} <> _ == K.Sign{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Other{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, q, K.Up{dc}, K.Up{dr}, None{}), q, K.Down{dc}, K.Down{dr}, None{}), rest, offset_from_up_then_down(rest, q, dc, dr, ok, kept)) : {K.Other{} <> _ == K.Other{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Dead{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, q, K.Up{dc}, K.Up{dr}, None{}), q, K.Down{dc}, K.Down{dr}, None{}), rest, offset_from_up_then_down(rest, q, dc, dr, ok, kept)) : {K.Dead{} <> _ == K.Dead{} <> rest : List<&2, K.Tok>}
          {==}

def L.offset_up_then_down_restores(ts, dc, dr, ok, kept):
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, K.Up{dc}, K.Up{dr}, None{}), offset_from(ts, False{}, K.Up{dc}, K.Up{dr}, None{}), offset_eq(ts, K.Up{dc}, K.Up{dr}, None{})) : {K.offset(_, K.Down{dc}, K.Down{dr}, None{}) == ts : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.offset(offset_from(ts, False{}, K.Up{dc}, K.Up{dr}, None{}), K.Down{dc}, K.Down{dr}, None{}), offset_from(offset_from(ts, False{}, K.Up{dc}, K.Up{dr}, None{}), False{}, K.Down{dc}, K.Down{dr}, None{}), offset_eq(offset_from(ts, False{}, K.Up{dc}, K.Up{dr}, None{}), K.Down{dc}, K.Down{dr}, None{})) : {_ == ts : List<&2, K.Tok>}
  offset_from_up_then_down(ts, False{}, dc, dr, ok,
    (%offset_eq(ts, K.Up{dc}, K.Up{dr}, None{}) : {L.none_left_grid(ts, _) == True{} : Bool}; kept))

# ---- 4. Qualified range stays as it is ----

def L.adjust_keeps_qualified_range(before, ac1, c1, ar1, r1, ac2, c2, ar2, r2, rest, cols, rows, ok1, ok2):
  +tail = {K.Bang{} <> K.Cell{ac1, c1, ar1, r1} <> K.Colon{} <> K.Cell{ac2, c2, ar2, r2} <> rest : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.adjust(List.append(&2, K.Tok, before, tail), cols, rows), adjust_from(List.append(&2, K.Tok, before, tail), False{}, cols, rows), adjust_eq(List.append(&2, K.Tok, before, tail), cols, rows)) : {List.take(&2, K.Tok, List.drop(&2, K.Tok, _, List.length(&2, K.Tok, before)), 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, adjust_from(List.append(&2, K.Tok, before, tail), False{}, cols, rows), List.append(&2, K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(tail, L.qual_after(before, False{}), cols, rows)), adjust_from_append(before, tail, False{}, cols, rows)) : {List.take(&2, K.Tok, List.drop(&2, K.Tok, _, List.length(&2, K.Tok, before)), 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %adjust_from_length(before, False{}, cols, rows) : {List.take(&2, K.Tok, List.drop(&2, K.Tok, List.append(&2, K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(tail, L.qual_after(before, False{}), cols, rows)), _), 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, List.drop(&2, K.Tok, List.append(&2, K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(tail, L.qual_after(before, False{}), cols, rows)), List.length(&2, K.Tok, adjust_from(before, False{}, cols, rows))), adjust_from(tail, L.qual_after(before, False{}), cols, rows), list_drop_append(K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(tail, L.qual_after(before, False{}), cols, rows))) : {List.take(&2, K.Tok, _, 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, List.take(&2, K.Tok, adjust_from(rest, True{}, cols, rows), 0n), Nil{}, list_take_zero(K.Tok, adjust_from(rest, True{}, cols, rows))) : {K.Bang{} <> K.grid_cell(ac1, c1, ar1, r1) <> K.Colon{} <> K.grid_cell(ac2, c2, ar2, r2) <> _ == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(Bool, K.in_grid(c1, r1), True{}, ok1) : {[K.Bang{}, K.grid_cell.if(_, ac1, c1, ar1, r1), K.Colon{}, K.grid_cell(ac2, c2, ar2, r2)] == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(Bool, K.in_grid(c2, r2), True{}, ok2) : {[K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.grid_cell.if(_, ac2, c2, ar2, r2)] == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  {==}

def L.offset_band_keeps_qualified_range(before, ac1, c1, ar1, r1, ac2, c2, ar2, r2, rest, cols, rows, band, ok1, ok2):
  +tail = {K.Bang{} <> K.Cell{ac1, c1, ar1, r1} <> K.Colon{} <> K.Cell{ac2, c2, ar2, r2} <> rest : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.offset(List.append(&2, K.Tok, before, tail), cols, rows, Some{band}), offset_from(List.append(&2, K.Tok, before, tail), False{}, cols, rows, Some{band}), offset_eq(List.append(&2, K.Tok, before, tail), cols, rows, Some{band})) : {List.take(&2, K.Tok, List.drop(&2, K.Tok, _, List.length(&2, K.Tok, before)), 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, offset_from(List.append(&2, K.Tok, before, tail), False{}, cols, rows, Some{band}), List.append(&2, K.Tok, offset_from(before, False{}, cols, rows, Some{band}), offset_from(tail, L.qual_after(before, False{}), cols, rows, Some{band})), offset_from_append(before, tail, False{}, cols, rows, Some{band})) : {List.take(&2, K.Tok, List.drop(&2, K.Tok, _, List.length(&2, K.Tok, before)), 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %offset_from_length(before, False{}, cols, rows, Some{band}) : {List.take(&2, K.Tok, List.drop(&2, K.Tok, List.append(&2, K.Tok, offset_from(before, False{}, cols, rows, Some{band}), offset_from(tail, L.qual_after(before, False{}), cols, rows, Some{band})), _), 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, List.drop(&2, K.Tok, List.append(&2, K.Tok, offset_from(before, False{}, cols, rows, Some{band}), offset_from(tail, L.qual_after(before, False{}), cols, rows, Some{band})), List.length(&2, K.Tok, offset_from(before, False{}, cols, rows, Some{band}))), offset_from(tail, L.qual_after(before, False{}), cols, rows, Some{band}), list_drop_append(K.Tok, offset_from(before, False{}, cols, rows, Some{band}), offset_from(tail, L.qual_after(before, False{}), cols, rows, Some{band}))) : {List.take(&2, K.Tok, _, 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, List.take(&2, K.Tok, offset_from(rest, True{}, cols, rows, Some{band}), 0n), Nil{}, list_take_zero(K.Tok, offset_from(rest, True{}, cols, rows, Some{band}))) : {K.Bang{} <> K.grid_cell(ac1, c1, ar1, r1) <> K.Colon{} <> K.grid_cell(ac2, c2, ar2, r2) <> _ == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(Bool, K.in_grid(c1, r1), True{}, ok1) : {[K.Bang{}, K.grid_cell.if(_, ac1, c1, ar1, r1), K.Colon{}, K.grid_cell(ac2, c2, ar2, r2)] == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  %Equal.sym(Bool, K.in_grid(c2, r2), True{}, ok2) : {[K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.grid_cell.if(_, ac2, c2, ar2, r2)] == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}
  {==}

def L.replace_keeps_qualified_range(before, to0, ac1, c1, ar1, r1, to1, to2, ac2, c2, ar2, r2, to3, rest):
  +tail = {K.Ref{K.Bang{}, to0} <> K.Ref{K.Cell{ac1, c1, ar1, r1}, to1} <> K.Ref{K.Colon{}, to2} <> K.Ref{K.Cell{ac2, c2, ar2, r2}, to3} <> rest : List<&2, K.Ref>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, K.replace(List.append(&2, K.Ref, before, tail)), replace_from(List.append(&2, K.Ref, before, tail), False{}), replace_eq(List.append(&2, K.Ref, before, tail))) : {List.take(&2, Maybe<&2, K.Tok>, List.drop(&2, Maybe<&2, K.Tok>, _, List.length(&2, K.Ref, before)), 4n) == [None{}, None{}, None{}, None{}] : List<&2, Maybe<&2, K.Tok>>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, replace_from(List.append(&2, K.Ref, before, tail), False{}), List.append(&2, Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(tail, L.ref_qual_after(before, False{}))), replace_from_append(before, tail, False{})) : {List.take(&2, Maybe<&2, K.Tok>, List.drop(&2, Maybe<&2, K.Tok>, _, List.length(&2, K.Ref, before)), 4n) == [None{}, None{}, None{}, None{}] : List<&2, Maybe<&2, K.Tok>>}
  %replace_from_length(before, False{}) : {List.take(&2, Maybe<&2, K.Tok>, List.drop(&2, Maybe<&2, K.Tok>, List.append(&2, Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(tail, L.ref_qual_after(before, False{}))), _), 4n) == [None{}, None{}, None{}, None{}] : List<&2, Maybe<&2, K.Tok>>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, List.drop(&2, Maybe<&2, K.Tok>, List.append(&2, Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(tail, L.ref_qual_after(before, False{}))), List.length(&2, Maybe<&2, K.Tok>, replace_from(before, False{}))), replace_from(tail, L.ref_qual_after(before, False{})), list_drop_append(Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(tail, L.ref_qual_after(before, False{})))) : {List.take(&2, Maybe<&2, K.Tok>, _, 4n) == [None{}, None{}, None{}, None{}] : List<&2, Maybe<&2, K.Tok>>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, List.take(&2, Maybe<&2, K.Tok>, replace_from(rest, True{}), 0n), Nil{}, list_take_zero(Maybe<&2, K.Tok>, replace_from(rest, True{}))) : {None{} <> None{} <> None{} <> None{} <> _ == [None{}, None{}, None{}, None{}] : List<&2, Maybe<&2, K.Tok>>}
  {==}

# ---- 5. Any operator other than "!" and ":" ends qualification ----

def L.sign_ends_qualification_adjust(before, rest, cols, rows):
  +tail = {K.Sign{} <> rest : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.adjust(List.append(&2, K.Tok, before, tail), cols, rows), adjust_from(List.append(&2, K.Tok, before, tail), False{}, cols, rows), adjust_eq(List.append(&2, K.Tok, before, tail), cols, rows)) : {List.drop(&2, K.Tok, _, Nat.add(List.length(&2, K.Tok, before), 1n)) == K.adjust(rest, cols, rows) : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, adjust_from(List.append(&2, K.Tok, before, tail), False{}, cols, rows), List.append(&2, K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(tail, L.qual_after(before, False{}), cols, rows)), adjust_from_append(before, tail, False{}, cols, rows)) : {List.drop(&2, K.Tok, _, Nat.add(List.length(&2, K.Tok, before), 1n)) == K.adjust(rest, cols, rows) : List<&2, K.Tok>}
  %adjust_from_length(before, False{}, cols, rows) : {List.drop(&2, K.Tok, List.append(&2, K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(tail, L.qual_after(before, False{}), cols, rows)), Nat.add(_, 1n)) == K.adjust(rest, cols, rows) : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, List.drop(&2, K.Tok, List.append(&2, K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(tail, L.qual_after(before, False{}), cols, rows)), Nat.add(List.length(&2, K.Tok, adjust_from(before, False{}, cols, rows)), 1n)), List.drop(&2, K.Tok, adjust_from(tail, L.qual_after(before, False{}), cols, rows), 1n), list_drop_append_plus(K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(tail, L.qual_after(before, False{}), cols, rows), 1n)) : {_ == K.adjust(rest, cols, rows) : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.adjust(rest, cols, rows), adjust_from(rest, False{}, cols, rows), adjust_eq(rest, cols, rows)) : {List.drop(&2, K.Tok, adjust_from(rest, False{}, cols, rows), 0n) == _ : List<&2, K.Tok>}
  list_drop_append(K.Tok, Nil{}, adjust_from(rest, False{}, cols, rows))

def L.sign_ends_qualification_offset(before, rest, cols, rows, band):
  +tail = {K.Sign{} <> rest : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.offset(List.append(&2, K.Tok, before, tail), cols, rows, band), offset_from(List.append(&2, K.Tok, before, tail), False{}, cols, rows, band), offset_eq(List.append(&2, K.Tok, before, tail), cols, rows, band)) : {List.drop(&2, K.Tok, _, Nat.add(List.length(&2, K.Tok, before), 1n)) == K.offset(rest, cols, rows, band) : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, offset_from(List.append(&2, K.Tok, before, tail), False{}, cols, rows, band), List.append(&2, K.Tok, offset_from(before, False{}, cols, rows, band), offset_from(tail, L.qual_after(before, False{}), cols, rows, band)), offset_from_append(before, tail, False{}, cols, rows, band)) : {List.drop(&2, K.Tok, _, Nat.add(List.length(&2, K.Tok, before), 1n)) == K.offset(rest, cols, rows, band) : List<&2, K.Tok>}
  %offset_from_length(before, False{}, cols, rows, band) : {List.drop(&2, K.Tok, List.append(&2, K.Tok, offset_from(before, False{}, cols, rows, band), offset_from(tail, L.qual_after(before, False{}), cols, rows, band)), Nat.add(_, 1n)) == K.offset(rest, cols, rows, band) : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, List.drop(&2, K.Tok, List.append(&2, K.Tok, offset_from(before, False{}, cols, rows, band), offset_from(tail, L.qual_after(before, False{}), cols, rows, band)), Nat.add(List.length(&2, K.Tok, offset_from(before, False{}, cols, rows, band)), 1n)), List.drop(&2, K.Tok, offset_from(tail, L.qual_after(before, False{}), cols, rows, band), 1n), list_drop_append_plus(K.Tok, offset_from(before, False{}, cols, rows, band), offset_from(tail, L.qual_after(before, False{}), cols, rows, band), 1n)) : {_ == K.offset(rest, cols, rows, band) : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.offset(rest, cols, rows, band), offset_from(rest, False{}, cols, rows, band), offset_eq(rest, cols, rows, band)) : {List.drop(&2, K.Tok, offset_from(rest, False{}, cols, rows, band), 0n) == _ : List<&2, K.Tok>}
  list_drop_append(K.Tok, Nil{}, offset_from(rest, False{}, cols, rows, band))

def L.sign_ends_qualification_replace(before, to, rest):
  +tail = {K.Ref{K.Sign{}, to} <> rest : List<&2, K.Ref>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, K.replace(List.append(&2, K.Ref, before, tail)), replace_from(List.append(&2, K.Ref, before, tail), False{}), replace_eq(List.append(&2, K.Ref, before, tail))) : {List.drop(&2, Maybe<&2, K.Tok>, _, Nat.add(List.length(&2, K.Ref, before), 1n)) == K.replace(rest) : List<&2, Maybe<&2, K.Tok>>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, replace_from(List.append(&2, K.Ref, before, tail), False{}), List.append(&2, Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(tail, L.ref_qual_after(before, False{}))), replace_from_append(before, tail, False{})) : {List.drop(&2, Maybe<&2, K.Tok>, _, Nat.add(List.length(&2, K.Ref, before), 1n)) == K.replace(rest) : List<&2, Maybe<&2, K.Tok>>}
  %replace_from_length(before, False{}) : {List.drop(&2, Maybe<&2, K.Tok>, List.append(&2, Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(tail, L.ref_qual_after(before, False{}))), Nat.add(_, 1n)) == K.replace(rest) : List<&2, Maybe<&2, K.Tok>>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, List.drop(&2, Maybe<&2, K.Tok>, List.append(&2, Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(tail, L.ref_qual_after(before, False{}))), Nat.add(List.length(&2, Maybe<&2, K.Tok>, replace_from(before, False{})), 1n)), List.drop(&2, Maybe<&2, K.Tok>, replace_from(tail, L.ref_qual_after(before, False{})), 1n), list_drop_append_plus(Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(tail, L.ref_qual_after(before, False{})), 1n)) : {_ == K.replace(rest) : List<&2, Maybe<&2, K.Tok>>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, K.replace(rest), replace_from(rest, False{}), replace_eq(rest)) : {List.drop(&2, Maybe<&2, K.Tok>, replace_from(rest, False{}), 0n) == _ : List<&2, Maybe<&2, K.Tok>>}
  list_drop_append(Maybe<&2, K.Tok>, Nil{}, replace_from(rest, False{}))

# ---- 6. Exact cell behavior under adjust (general spec + independent direct laws) ----

law adjust_at_split:
  for +before: List<&2, K.Tok>
  for +t: K.Tok
  for +after: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, t <> after), cols, rows), List.length(&2, K.Tok, before))
    == Some{K.adjust_tok(L.qual_after(before, False{}), t, cols, rows)} : Maybe<&2, K.Tok>}
def adjust_at_split(before, t, after, cols, rows):
  %Equal.sym(List<&2, K.Tok>, K.adjust(List.append(&2, K.Tok, before, t <> after), cols, rows), adjust_from(List.append(&2, K.Tok, before, t <> after), False{}, cols, rows), adjust_eq(List.append(&2, K.Tok, before, t <> after), cols, rows)) : {List.get(&2, K.Tok, _, List.length(&2, K.Tok, before)) == Some{K.adjust_tok(L.qual_after(before, False{}), t, cols, rows)} : Maybe<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, adjust_from(List.append(&2, K.Tok, before, t <> after), False{}, cols, rows), List.append(&2, K.Tok, adjust_from(before, False{}, cols, rows), adjust_from(t <> after, L.qual_after(before, False{}), cols, rows)), adjust_from_append(before, t <> after, False{}, cols, rows)) : {List.get(&2, K.Tok, _, List.length(&2, K.Tok, before)) == Some{K.adjust_tok(L.qual_after(before, False{}), t, cols, rows)} : Maybe<&2, K.Tok>}
  %adjust_from_length(before, False{}, cols, rows) : {List.get(&2, K.Tok, List.append(&2, K.Tok, adjust_from(before, False{}, cols, rows), K.adjust_tok(L.qual_after(before, False{}), t, cols, rows) <> adjust_from(after, K.next_q(t, L.qual_after(before, False{})), cols, rows)), _) == Some{K.adjust_tok(L.qual_after(before, False{}), t, cols, rows)} : Maybe<&2, K.Tok>}
  list_get_append(K.Tok, adjust_from(before, False{}, cols, rows), K.adjust_tok(L.qual_after(before, False{}), t, cols, rows), adjust_from(after, K.next_q(t, L.qual_after(before, False{})), cols, rows))

def L.adjust_cell(before, ac, c, ar, r, after, cols, rows):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), cols, rows), List.length(&2, K.Tok, before)), Some{K.adjust_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, r}, cols, rows)}, adjust_at_split(before, K.Cell{ac, c, ar, r}, after, cols, rows)) : {_ == Some{L.expect_adjust(L.qual_after(before, False{}), cols, rows, ac, c, ar, r)} : Maybe<&2, K.Tok>}
  Equal.cong(K.Tok, Maybe<&2, K.Tok>, x => Some{x},
    K.adjust_cell(L.qual_after(before, False{}), ac, c, ar, r, cols, rows),
    L.expect_adjust(L.qual_after(before, False{}), cols, rows, ac, c, ar, r),
    adjust_cell_eq(L.qual_after(before, False{}), ac, c, ar, r, cols, rows))

def L.adjust_insert_at_line_moves(before, ac, at_c, by_c, ar, at_r, by_r, after, unq):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, at_c, ar, at_r} <> after), K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), List.length(&2, K.Tok, before)), Some{L.expect_adjust(L.qual_after(before, False{}), K.Insert{at_c, by_c}, K.Insert{at_r, by_r}, ac, at_c, ar, at_r)}, L.adjust_cell(before, ac, at_c, ar, at_r, after, K.Insert{at_c, by_c}, K.Insert{at_r, by_r})) : {_ == Some{L.expect_cell(ac, Nat.add(by_c, at_c), ar, Nat.add(by_r, at_r))} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, L.qual_after(before, False{}), False{}, unq) : {Some{L.expect_adjust(_, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}, ac, at_c, ar, at_r)} == Some{L.expect_cell(ac, Nat.add(by_c, at_c), ar, Nat.add(by_r, at_r))} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, Nat.is_lt(at_c, at_c), False{}, lt_irrefl(at_c)) : {Some{L.expect_pair(Bool.pick(Maybe<&2, Nat>, _, Some{at_c}, Some{Nat.add(by_c, at_c)}), L.edited(K.Insert{at_r, by_r}, at_r), ac, ar)} == Some{L.expect_cell(ac, Nat.add(by_c, at_c), ar, Nat.add(by_r, at_r))} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, Nat.is_lt(at_r, at_r), False{}, lt_irrefl(at_r)) : {Some{L.expect_pair(Some{Nat.add(by_c, at_c)}, Bool.pick(Maybe<&2, Nat>, _, Some{at_r}, Some{Nat.add(by_r, at_r)}), ac, ar)} == Some{L.expect_cell(ac, Nat.add(by_c, at_c), ar, Nat.add(by_r, at_r))} : Maybe<&2, K.Tok>}
  {==}

law adjust_front_insert_cell:
  for q: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +at_c: Nat
  for +by_c: Nat
  for +at_r: Nat
  for +by_r: Nat
  for fc: {Nat.is_lt(c, at_c) == True{} : Bool}
  for fr: {Nat.is_lt(r, at_r) == True{} : Bool}
  for ok: {L.spec_in_grid(c, r) == True{} : Bool}
  {K.adjust_cell(q, ac, c, ar, r, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}) == K.Cell{ac, c, ar, r} : K.Tok}
def adjust_front_insert_cell(q, ac, c, ar, r, at_c, by_c, at_r, by_r, fc, fr, ok):
  match q:
    case True{}:
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok) : {K.grid_cell.if(_, ac, c, ar, r) == K.Cell{ac, c, ar, r} : K.Tok}
      {==}
    case False{}:
      %Equal.sym(Bool, Nat.is_lt(c, at_c), True{}, fc) : {K.grid_cell(ac, K.insert_axis.if(_, c, by_c), ar, K.insert_axis(r, at_r, by_r)) == K.Cell{ac, c, ar, r} : K.Tok}
      %Equal.sym(Bool, Nat.is_lt(r, at_r), True{}, fr) : {K.grid_cell(ac, c, ar, K.insert_axis.if(_, r, by_r)) == K.Cell{ac, c, ar, r} : K.Tok}
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok) : {K.grid_cell.if(_, ac, c, ar, r) == K.Cell{ac, c, ar, r} : K.Tok}
      {==}

def L.adjust_front_insert_stays(before, ac, c, ar, r, after, at_c, by_c, at_r, by_r, fc, fr, ok):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), List.length(&2, K.Tok, before)), Some{K.adjust_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, r}, K.Insert{at_c, by_c}, K.Insert{at_r, by_r})}, adjust_at_split(before, K.Cell{ac, c, ar, r}, after, K.Insert{at_c, by_c}, K.Insert{at_r, by_r})) : {_ == Some{K.Cell{ac, c, ar, r}} : Maybe<&2, K.Tok>}
  Equal.cong(K.Tok, Maybe<&2, K.Tok>, x => Some{x},
    K.adjust_cell(L.qual_after(before, False{}), ac, c, ar, r, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}),
    K.Cell{ac, c, ar, r},
    adjust_front_insert_cell(L.qual_after(before, False{}), ac, c, ar, r, at_c, by_c, at_r, by_r, fc, fr, ok))

law adjust_front_remove_cell:
  for q: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +at_c: Nat
  for +by_c: Nat
  for +at_r: Nat
  for +by_r: Nat
  for fc: {Nat.is_lt(c, at_c) == True{} : Bool}
  for fr: {Nat.is_lt(r, at_r) == True{} : Bool}
  for ok: {L.spec_in_grid(c, r) == True{} : Bool}
  {K.adjust_cell(q, ac, c, ar, r, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}) == K.Cell{ac, c, ar, r} : K.Tok}
def adjust_front_remove_cell(q, ac, c, ar, r, at_c, by_c, at_r, by_r, fc, fr, ok):
  match q:
    case True{}:
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok) : {K.grid_cell.if(_, ac, c, ar, r) == K.Cell{ac, c, ar, r} : K.Tok}
      {==}
    case False{}:
      %Equal.sym(Bool, Nat.is_lt(c, at_c), True{}, fc) : {K.adjust_pair(K.remove_axis.if(_, c, at_c, by_c), K.remove_axis(r, at_r, by_r), ac, ar) == K.Cell{ac, c, ar, r} : K.Tok}
      %Equal.sym(Bool, Nat.is_lt(r, at_r), True{}, fr) : {K.adjust_pair(Some{c}, K.remove_axis.if(_, r, at_r, by_r), ac, ar) == K.Cell{ac, c, ar, r} : K.Tok}
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok) : {K.grid_cell.if(_, ac, c, ar, r) == K.Cell{ac, c, ar, r} : K.Tok}
      {==}

def L.adjust_front_remove_stays(before, ac, c, ar, r, after, at_c, by_c, at_r, by_r, fc, fr, ok):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), List.length(&2, K.Tok, before)), Some{K.adjust_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, r}, K.Remove{at_c, by_c}, K.Remove{at_r, by_r})}, adjust_at_split(before, K.Cell{ac, c, ar, r}, after, K.Remove{at_c, by_c}, K.Remove{at_r, by_r})) : {_ == Some{K.Cell{ac, c, ar, r}} : Maybe<&2, K.Tok>}
  Equal.cong(K.Tok, Maybe<&2, K.Tok>, x => Some{x},
    K.adjust_cell(L.qual_after(before, False{}), ac, c, ar, r, K.Remove{at_c, by_c}, K.Remove{at_r, by_r}),
    K.Cell{ac, c, ar, r},
    adjust_front_remove_cell(L.qual_after(before, False{}), ac, c, ar, r, at_c, by_c, at_r, by_r, fc, fr, ok))

def L.col_in_removed_band_dies(before, ac, at, k, by, ar, r, after, rows, unq, hk):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, Nat.add(k, at), ar, r} <> after), K.Remove{at, by}, rows), List.length(&2, K.Tok, before)), Some{K.adjust_tok(L.qual_after(before, False{}), K.Cell{ac, Nat.add(k, at), ar, r}, K.Remove{at, by}, rows)}, adjust_at_split(before, K.Cell{ac, Nat.add(k, at), ar, r}, after, K.Remove{at, by}, rows)) : {_ == Some{K.Dead{}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, L.qual_after(before, False{}), False{}, unq) : {Some{K.adjust_cell(_, ac, Nat.add(k, at), ar, r, K.Remove{at, by}, rows)} == Some{K.Dead{}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, Nat.is_lt(Nat.add(k, at), at), False{}, lt_add(k, at, at, lt_irrefl(at))) : {Some{K.adjust_pair(K.remove_axis.if(_, Nat.add(k, at), at, by), K.edit_axis(rows, r), ac, ar)} == Some{K.Dead{}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, Nat.is_lt(Nat.add(k, at), Nat.add(by, at)), True{}, lt_add_right(at, k, by, hk)) : {Some{K.adjust_pair(K.remove_axis.past(_, Nat.add(k, at), by), K.edit_axis(rows, r), ac, ar)} == Some{K.Dead{}} : Maybe<&2, K.Tok>}
  {==}

law adjust_pair_none_r:
  for mc: Maybe<&2, Nat>
  for ac: Bool
  for ar: Bool
  {K.adjust_pair(mc, None{}, ac, ar) == K.Dead{} : K.Tok}
def adjust_pair_none_r(mc, ac, ar):
  match mc:
    case None{}:
      {==}
    case Some{c}:
      {==}

def L.row_in_removed_band_dies(before, ac, c, ar, at, k, by, after, cols, unq, hk):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, Nat.add(k, at)} <> after), cols, K.Remove{at, by}), List.length(&2, K.Tok, before)), Some{K.adjust_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, Nat.add(k, at)}, cols, K.Remove{at, by})}, adjust_at_split(before, K.Cell{ac, c, ar, Nat.add(k, at)}, after, cols, K.Remove{at, by})) : {_ == Some{K.Dead{}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, L.qual_after(before, False{}), False{}, unq) : {Some{K.adjust_cell(_, ac, c, ar, Nat.add(k, at), cols, K.Remove{at, by})} == Some{K.Dead{}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, Nat.is_lt(Nat.add(k, at), at), False{}, lt_add(k, at, at, lt_irrefl(at))) : {Some{K.adjust_pair(K.edit_axis(cols, c), K.remove_axis.if(_, Nat.add(k, at), at, by), ac, ar)} == Some{K.Dead{}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, Nat.is_lt(Nat.add(k, at), Nat.add(by, at)), True{}, lt_add_right(at, k, by, hk)) : {Some{K.adjust_pair(K.edit_axis(cols, c), K.remove_axis.past(_, Nat.add(k, at), by), ac, ar)} == Some{K.Dead{}} : Maybe<&2, K.Tok>}
  Equal.cong(K.Tok, Maybe<&2, K.Tok>, x => Some{x},
    K.adjust_pair(K.edit_axis(cols, c), None{}, ac, ar), K.Dead{},
    adjust_pair_none_r(K.edit_axis(cols, c), ac, ar))

def L.col_behind_removed_band_moves_back(before, ac, n, ar, r, after, at, by, unq, behind, ok):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, Nat.add(by, n), ar, r} <> after), K.Remove{at, by}, K.Same{}), List.length(&2, K.Tok, before)), Some{K.adjust_tok(L.qual_after(before, False{}), K.Cell{ac, Nat.add(by, n), ar, r}, K.Remove{at, by}, K.Same{})}, adjust_at_split(before, K.Cell{ac, Nat.add(by, n), ar, r}, after, K.Remove{at, by}, K.Same{})) : {_ == Some{K.Cell{ac, n, ar, r}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, L.qual_after(before, False{}), False{}, unq) : {Some{K.adjust_cell(_, ac, Nat.add(by, n), ar, r, K.Remove{at, by}, K.Same{})} == Some{K.Cell{ac, n, ar, r}} : Maybe<&2, K.Tok>}
  %Equal.sym(Maybe<&2, Nat>, K.remove_axis(Nat.add(by, n), at, by), Some{n}, axis_behind(n, at, by, behind)) : {Some{K.adjust_pair(_, Some{r}, ac, ar)} == Some{K.Cell{ac, n, ar, r}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, K.in_grid(n, r), True{}, ok) : {Some{K.grid_cell.if(_, ac, n, ar, r)} == Some{K.Cell{ac, n, ar, r}} : Maybe<&2, K.Tok>}
  {==}

def L.row_behind_removed_band_moves_back(before, ac, c, ar, n, after, at, by, unq, behind, ok):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, Nat.add(by, n)} <> after), K.Same{}, K.Remove{at, by}), List.length(&2, K.Tok, before)), Some{K.adjust_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, Nat.add(by, n)}, K.Same{}, K.Remove{at, by})}, adjust_at_split(before, K.Cell{ac, c, ar, Nat.add(by, n)}, after, K.Same{}, K.Remove{at, by})) : {_ == Some{K.Cell{ac, c, ar, n}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, L.qual_after(before, False{}), False{}, unq) : {Some{K.adjust_cell(_, ac, c, ar, Nat.add(by, n), K.Same{}, K.Remove{at, by})} == Some{K.Cell{ac, c, ar, n}} : Maybe<&2, K.Tok>}
  %Equal.sym(Maybe<&2, Nat>, K.remove_axis(Nat.add(by, n), at, by), Some{n}, axis_behind(n, at, by, behind)) : {Some{K.adjust_pair(Some{c}, _, ac, ar)} == Some{K.Cell{ac, c, ar, n}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, K.in_grid(c, n), True{}, ok) : {Some{K.grid_cell.if(_, ac, c, ar, n)} == Some{K.Cell{ac, c, ar, n}} : Maybe<&2, K.Tok>}
  {==}

# ---- 7. Answers never contain a cell outside the grid ----

law tok_in_grid_grid_cell.case:
  for ok: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for h: {L.spec_in_grid(c, r) == ok : Bool}
  {L.tok_in_grid(K.grid_cell.if(ok, ac, c, ar, r)) == True{} : Bool}
def tok_in_grid_grid_cell.case(ok, ac, c, ar, r, h):
  match ok:
    case True{}:
      h
    case False{}:
      {==}

law tok_in_grid_grid_cell:
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  {L.tok_in_grid(K.grid_cell(ac, c, ar, r)) == True{} : Bool}
def tok_in_grid_grid_cell(ac, c, ar, r):
  tok_in_grid_grid_cell.case(K.in_grid(c, r), ac, c, ar, r, {==})

law tok_in_grid_adjust_pair:
  for mc: Maybe<&2, Nat>
  for mr: Maybe<&2, Nat>
  for +ac: Bool
  for +ar: Bool
  {L.tok_in_grid(K.adjust_pair(mc, mr, ac, ar)) == True{} : Bool}
def tok_in_grid_adjust_pair(mc, mr, ac, ar):
  match mc mr:
    case Some{c} Some{r}:
      tok_in_grid_grid_cell(ac, c, ar, r)
    case None{} _:
      {==}
    case Some{_} None{}:
      {==}

law tok_in_grid_adjust_tok:
  for +q: Bool
  for +t: K.Tok
  for +cols: K.Edit
  for +rows: K.Edit
  {L.tok_in_grid(K.adjust_tok(q, t, cols, rows)) == True{} : Bool}
def tok_in_grid_adjust_tok(q, t, cols, rows):
  match q t:
    case True{} K.Cell{ac, c, ar, r}:
      tok_in_grid_grid_cell(ac, c, ar, r)
    case False{} K.Cell{ac, c, ar, r}:
      tok_in_grid_adjust_pair(K.edit_axis(cols, c), K.edit_axis(rows, r), ac, ar)
    case _ K.Bang{}:
      {==}
    case _ K.Colon{}:
      {==}
    case _ K.Sign{}:
      {==}
    case _ K.Other{}:
      {==}
    case _ K.Dead{}:
      {==}

law adjust_from_stays_in_grid:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Edit
  for +rows: K.Edit
  {L.all_in_grid(adjust_from(ts, q, cols, rows)) == True{} : Bool}
def adjust_from_stays_in_grid(ts, q, cols, rows):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, rest}:
      and_true(
        L.tok_in_grid(K.adjust_tok(q, t, cols, rows)),
        L.all_in_grid(adjust_from(rest, K.next_q(t, q), cols, rows)),
        tok_in_grid_adjust_tok(q, t, cols, rows),
        adjust_from_stays_in_grid(rest, K.next_q(t, q), cols, rows))

def L.adjust_stays_in_grid(ts, cols, rows):
  %Equal.sym(List<&2, K.Tok>, K.adjust(ts, cols, rows), adjust_from(ts, False{}, cols, rows), adjust_eq(ts, cols, rows)) : {L.all_in_grid(_) == True{} : Bool}
  adjust_from_stays_in_grid(ts, False{}, cols, rows)

law tok_in_grid_offset_cell:
  for active: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +cols: K.Shift
  for +rows: K.Shift
  {L.tok_in_grid(K.offset_cell.if(active, ac, c, ar, r, cols, rows)) == True{} : Bool}
def tok_in_grid_offset_cell(active, ac, c, ar, r, cols, rows):
  match active:
    case True{}:
      tok_in_grid_grid_cell(ac, K.shift_leg(ac, cols, c), ar, K.shift_leg(ar, rows, r))
    case False{}:
      tok_in_grid_grid_cell(ac, c, ar, r)

law tok_in_grid_offset_tok:
  for +q: Bool
  for +t: K.Tok
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {L.tok_in_grid(K.offset_tok(q, t, cols, rows, band)) == True{} : Bool}
def tok_in_grid_offset_tok(q, t, cols, rows, band):
  match t:
    case K.Cell{ac, +c, ar, +r}:
      tok_in_grid_offset_cell(K.offset_active(band, q, c, r), ac, c, ar, r, cols, rows)
    case K.Bang{}:
      {==}
    case K.Colon{}:
      {==}
    case K.Sign{}:
      {==}
    case K.Other{}:
      {==}
    case K.Dead{}:
      {==}

law offset_from_stays_in_grid:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {L.all_in_grid(offset_from(ts, q, cols, rows, band)) == True{} : Bool}
def offset_from_stays_in_grid(ts, q, cols, rows, band):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, rest}:
      and_true(
        L.tok_in_grid(K.offset_tok(q, t, cols, rows, band)),
        L.all_in_grid(offset_from(rest, K.next_q(t, q), cols, rows, band)),
        tok_in_grid_offset_tok(q, t, cols, rows, band),
        offset_from_stays_in_grid(rest, K.next_q(t, q), cols, rows, band))

def L.offset_stays_in_grid(ts, cols, rows, band):
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, cols, rows, band), offset_from(ts, False{}, cols, rows, band), offset_eq(ts, cols, rows, band)) : {L.all_in_grid(_) == True{} : Bool}
  offset_from_stays_in_grid(ts, False{}, cols, rows, band)

# ---- 8. Surviving cells keep their "$" markers ----

law markers_kept_grid_cell:
  for ok: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +c2: Nat
  for +r2: Nat
  for +br: List<&2, K.Tok>
  for +ar_rest: List<&2, K.Tok>
  for ih: {L.markers_kept(br, ar_rest) == True{} : Bool}
  {L.markers_kept(K.Cell{ac, c, ar, r} <> br, K.grid_cell.if(ok, ac, c2, ar, r2) <> ar_rest) == True{} : Bool}
def markers_kept_grid_cell(ok, ac, c, ar, r, c2, r2, br, ar_rest, ih):
  match ok:
    case True{}:
      and_true(Cmp.is_eq(Bool.cmp(ac, ac)), Bool.and(Cmp.is_eq(Bool.cmp(ar, ar)), L.markers_kept(br, ar_rest)),
        bool_cmp_eq_refl(ac),
        and_true(Cmp.is_eq(Bool.cmp(ar, ar)), L.markers_kept(br, ar_rest), bool_cmp_eq_refl(ar), ih))
    case False{}:
      ih

law markers_kept_adjust_pair:
  for mc: Maybe<&2, Nat>
  for mr: Maybe<&2, Nat>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +br: List<&2, K.Tok>
  for +ar_rest: List<&2, K.Tok>
  for ih: {L.markers_kept(br, ar_rest) == True{} : Bool}
  {L.markers_kept(K.Cell{ac, c, ar, r} <> br, K.adjust_pair(mc, mr, ac, ar) <> ar_rest) == True{} : Bool}
def markers_kept_adjust_pair(mc, mr, ac, c, ar, r, br, ar_rest, ih):
  match mc mr:
    case Some{+c2} Some{+r2}:
      markers_kept_grid_cell(K.in_grid(c2, r2), ac, c, ar, r, c2, r2, br, ar_rest, ih)
    case None{} _:
      ih
    case Some{_} None{}:
      ih

law adjust_from_keeps_markers:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Edit
  for +rows: K.Edit
  {L.markers_kept(ts, adjust_from(ts, q, cols, rows)) == True{} : Bool}
def adjust_from_keeps_markers(ts, q, cols, rows):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, +rest}:
      match t q:
        case K.Cell{+ac, +c, +ar, +r} True{}:
          markers_kept_grid_cell(K.in_grid(c, r), ac, c, ar, r, c, r, rest, adjust_from(rest, True{}, cols, rows),
            adjust_from_keeps_markers(rest, True{}, cols, rows))
        case K.Cell{+ac, +c, +ar, +r} False{}:
          markers_kept_adjust_pair(K.edit_axis(cols, c), K.edit_axis(rows, r), ac, c, ar, r, rest, adjust_from(rest, False{}, cols, rows),
            adjust_from_keeps_markers(rest, False{}, cols, rows))
        case K.Bang{} _:
          adjust_from_keeps_markers(rest, True{}, cols, rows)
        case K.Colon{} _:
          adjust_from_keeps_markers(rest, q, cols, rows)
        case K.Sign{} _:
          adjust_from_keeps_markers(rest, False{}, cols, rows)
        case K.Other{} _:
          adjust_from_keeps_markers(rest, q, cols, rows)
        case K.Dead{} _:
          adjust_from_keeps_markers(rest, q, cols, rows)

def L.adjust_keeps_markers(ts, cols, rows):
  %Equal.sym(List<&2, K.Tok>, K.adjust(ts, cols, rows), adjust_from(ts, False{}, cols, rows), adjust_eq(ts, cols, rows)) : {L.markers_kept(ts, _) == True{} : Bool}
  adjust_from_keeps_markers(ts, False{}, cols, rows)

law markers_kept_offset_cell:
  for active: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +cols: K.Shift
  for +rows: K.Shift
  for +br: List<&2, K.Tok>
  for +ar_rest: List<&2, K.Tok>
  for ih: {L.markers_kept(br, ar_rest) == True{} : Bool}
  {L.markers_kept(K.Cell{ac, c, ar, r} <> br, K.offset_cell.if(active, ac, c, ar, r, cols, rows) <> ar_rest) == True{} : Bool}
def markers_kept_offset_cell(active, ac, c, ar, r, cols, rows, br, ar_rest, ih):
  match active:
    case True{}:
      markers_kept_grid_cell(K.in_grid(K.shift_leg(ac, cols, c), K.shift_leg(ar, rows, r)),
        ac, c, ar, r, K.shift_leg(ac, cols, c), K.shift_leg(ar, rows, r), br, ar_rest, ih)
    case False{}:
      markers_kept_grid_cell(K.in_grid(c, r), ac, c, ar, r, c, r, br, ar_rest, ih)

law offset_from_keeps_markers:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {L.markers_kept(ts, offset_from(ts, q, cols, rows, band)) == True{} : Bool}
def offset_from_keeps_markers(ts, q, cols, rows, band):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, +rest}:
      match t:
        case K.Cell{+ac, +c, +ar, +r}:
          markers_kept_offset_cell(K.offset_active(band, q, c, r), ac, c, ar, r, cols, rows, rest,
            offset_from(rest, q, cols, rows, band),
            offset_from_keeps_markers(rest, q, cols, rows, band))
        case K.Bang{}:
          offset_from_keeps_markers(rest, True{}, cols, rows, band)
        case K.Colon{}:
          offset_from_keeps_markers(rest, q, cols, rows, band)
        case K.Sign{}:
          offset_from_keeps_markers(rest, False{}, cols, rows, band)
        case K.Other{}:
          offset_from_keeps_markers(rest, q, cols, rows, band)
        case K.Dead{}:
          offset_from_keeps_markers(rest, q, cols, rows, band)

def L.offset_keeps_markers(ts, cols, rows, band):
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, cols, rows, band), offset_from(ts, False{}, cols, rows, band), offset_eq(ts, cols, rows, band)) : {L.markers_kept(ts, _) == True{} : Bool}
  offset_from_keeps_markers(ts, False{}, cols, rows, band)

law replace_from_keeps_markers:
  for +rs: List<&2, K.Ref>
  for +q: Bool
  {L.replace_markers_kept(rs, replace_from(rs, q)) == True{} : Bool}
def replace_from_keeps_markers(rs, q):
  match rs:
    case Nil{}:
      {==}
    case Con{K.Ref{+t, +to}, +rest}:
      match t:
        case K.Cell{+ac, +c, +ar, +r}:
          match to q:
            case Some{K.Spot{tc, tr}} False{}:
              and_true(Cmp.is_eq(Bool.cmp(ac, ac)), Bool.and(Cmp.is_eq(Bool.cmp(ar, ar)), L.replace_markers_kept(rest, replace_from(rest, False{}))),
                bool_cmp_eq_refl(ac),
                and_true(Cmp.is_eq(Bool.cmp(ar, ar)), L.replace_markers_kept(rest, replace_from(rest, False{})),
                  bool_cmp_eq_refl(ar), replace_from_keeps_markers(rest, False{})))
            case None{} False{}:
              replace_from_keeps_markers(rest, False{})
            case _ True{}:
              replace_from_keeps_markers(rest, True{})
        case K.Bang{}:
          replace_from_keeps_markers(rest, True{})
        case K.Colon{}:
          replace_from_keeps_markers(rest, q)
        case K.Sign{}:
          replace_from_keeps_markers(rest, False{})
        case K.Other{}:
          replace_from_keeps_markers(rest, q)
        case K.Dead{}:
          replace_from_keeps_markers(rest, q)

def L.replace_keeps_markers(rs):
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, K.replace(rs), replace_from(rs, False{}), replace_eq(rs)) : {L.replace_markers_kept(rs, _) == True{} : Bool}
  replace_from_keeps_markers(rs, False{})

# ---- 9. "$" locks axes under offset, and zero offset restores in-grid formulas ----

law locked_leg_ok:
  for +locked: Bool
  for +s: K.Shift
  for +n: Nat
  {Bool.or(Bool.not(locked), Nat.is_eq(n, K.shift_leg(locked, s, n))) == True{} : Bool}
def locked_leg_ok(locked, s, n):
  match locked:
    case True{}:
      nat_eq_refl(n)
    case False{}:
      {==}

law locked_same_ok:
  for +locked: Bool
  for +n: Nat
  {Bool.or(Bool.not(locked), Nat.is_eq(n, n)) == True{} : Bool}
def locked_same_ok(locked, n):
  match locked:
    case True{}:
      nat_eq_refl(n)
    case False{}:
      {==}

law locked_axes_grid_cell:
  for ok: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +c2: Nat
  for +r2: Nat
  for +br: List<&2, K.Tok>
  for +ar_rest: List<&2, K.Tok>
  for hc: {Bool.or(Bool.not(ac), Nat.is_eq(c, c2)) == True{} : Bool}
  for hr: {Bool.or(Bool.not(ar), Nat.is_eq(r, r2)) == True{} : Bool}
  for ih: {L.locked_axes_stay(br, ar_rest) == True{} : Bool}
  {L.locked_axes_stay(K.Cell{ac, c, ar, r} <> br, K.grid_cell.if(ok, ac, c2, ar, r2) <> ar_rest) == True{} : Bool}
def locked_axes_grid_cell(ok, ac, c, ar, r, c2, r2, br, ar_rest, hc, hr, ih):
  match ok:
    case True{}:
      and_true(
        Bool.or(Bool.not(ac), Nat.is_eq(c, c2)),
        Bool.and(Bool.or(Bool.not(ar), Nat.is_eq(r, r2)), L.locked_axes_stay(br, ar_rest)),
        hc,
        and_true(Bool.or(Bool.not(ar), Nat.is_eq(r, r2)), L.locked_axes_stay(br, ar_rest), hr, ih))
    case False{}:
      ih

law locked_axes_offset_cell:
  for active: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +cols: K.Shift
  for +rows: K.Shift
  for +br: List<&2, K.Tok>
  for +ar_rest: List<&2, K.Tok>
  for ih: {L.locked_axes_stay(br, ar_rest) == True{} : Bool}
  {L.locked_axes_stay(K.Cell{ac, c, ar, r} <> br, K.offset_cell.if(active, ac, c, ar, r, cols, rows) <> ar_rest) == True{} : Bool}
def locked_axes_offset_cell(active, ac, c, ar, r, cols, rows, br, ar_rest, ih):
  match active:
    case True{}:
      locked_axes_grid_cell(
        K.in_grid(K.shift_leg(ac, cols, c), K.shift_leg(ar, rows, r)),
        ac, c, ar, r, K.shift_leg(ac, cols, c), K.shift_leg(ar, rows, r),
        br, ar_rest, locked_leg_ok(ac, cols, c), locked_leg_ok(ar, rows, r), ih)
    case False{}:
      locked_axes_grid_cell(
        K.in_grid(c, r), ac, c, ar, r, c, r,
        br, ar_rest, locked_same_ok(ac, c), locked_same_ok(ar, r), ih)

law offset_from_keeps_locked_axes:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {L.locked_axes_stay(ts, offset_from(ts, q, cols, rows, band)) == True{} : Bool}
def offset_from_keeps_locked_axes(ts, q, cols, rows, band):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, +rest}:
      match t:
        case K.Cell{+ac, +c, +ar, +r}:
          locked_axes_offset_cell(K.offset_active(band, q, c, r), ac, c, ar, r, cols, rows, rest,
            offset_from(rest, q, cols, rows, band),
            offset_from_keeps_locked_axes(rest, q, cols, rows, band))
        case K.Bang{}:
          offset_from_keeps_locked_axes(rest, True{}, cols, rows, band)
        case K.Colon{}:
          offset_from_keeps_locked_axes(rest, q, cols, rows, band)
        case K.Sign{}:
          offset_from_keeps_locked_axes(rest, False{}, cols, rows, band)
        case K.Other{}:
          offset_from_keeps_locked_axes(rest, q, cols, rows, band)
        case K.Dead{}:
          offset_from_keeps_locked_axes(rest, q, cols, rows, band)

def L.offset_keeps_locked_axes(ts, cols, rows, band):
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, cols, rows, band), offset_from(ts, False{}, cols, rows, band), offset_eq(ts, cols, rows, band)) : {L.locked_axes_stay(ts, _) == True{} : Bool}
  offset_from_keeps_locked_axes(ts, False{}, cols, rows, band)

law shift_nat_zero:
  for +s: K.Shift
  for +n: Nat
  for z: {L.is_zero_shift(s) == True{} : Bool}
  {K.shift_nat(s, n) == n : Nat}
def shift_nat_zero(s, n, z):
  match s:
    case K.Up{0n}:
      {==}
    case K.Up{1n+p}:
      Empty.absurd({Nat.add(1n+p, n) == n : Nat}, clash_ft(z))
    case K.Down{0n}:
      sub_zero(n)
    case K.Down{1n+p}:
      Empty.absurd({Nat.sub(n, 1n+p) == n : Nat}, clash_ft(z))

law shift_leg_zero:
  for +locked: Bool
  for +s: K.Shift
  for +n: Nat
  for z: {L.is_zero_shift(s) == True{} : Bool}
  {K.shift_leg(locked, s, n) == n : Nat}
def shift_leg_zero(locked, s, n, z):
  match locked:
    case True{}:
      {==}
    case False{}:
      shift_nat_zero(s, n, z)

law offset_cell_zero:
  for active: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +cols: K.Shift
  for +rows: K.Shift
  for zc: {L.is_zero_shift(cols) == True{} : Bool}
  for zr: {L.is_zero_shift(rows) == True{} : Bool}
  for ok: {K.in_grid(c, r) == True{} : Bool}
  {K.offset_cell.if(active, ac, c, ar, r, cols, rows) == K.Cell{ac, c, ar, r} : K.Tok}
def offset_cell_zero(active, ac, c, ar, r, cols, rows, zc, zr, ok):
  match active:
    case True{}:
      %Equal.sym(Nat, K.shift_leg(ac, cols, c), c, shift_leg_zero(ac, cols, c, zc)) : {K.grid_cell(ac, _, ar, K.shift_leg(ar, rows, r)) == K.Cell{ac, c, ar, r} : K.Tok}
      %Equal.sym(Nat, K.shift_leg(ar, rows, r), r, shift_leg_zero(ar, rows, r, zr)) : {K.grid_cell(ac, c, ar, _) == K.Cell{ac, c, ar, r} : K.Tok}
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok) : {K.grid_cell.if(_, ac, c, ar, r) == K.Cell{ac, c, ar, r} : K.Tok}
      {==}
    case False{}:
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok) : {K.grid_cell.if(_, ac, c, ar, r) == K.Cell{ac, c, ar, r} : K.Tok}
      {==}

law offset_from_zero:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  for +zc: {L.is_zero_shift(cols) == True{} : Bool}
  for +zr: {L.is_zero_shift(rows) == True{} : Bool}
  for +ok: {L.all_in_grid(ts) == True{} : Bool}
  {offset_from(ts, q, cols, rows, band) == ts : List<&2, K.Tok>}
def offset_from_zero(ts, q, cols, rows, band, zc, zr, ok):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, +rest}:
      match t:
        case K.Cell{+ac, +c, +ar, +r}:
          %Equal.sym(K.Tok, K.offset_cell.if(K.offset_active(band, q, c, r), ac, c, ar, r, cols, rows), K.Cell{ac, c, ar, r}, offset_cell_zero(K.offset_active(band, q, c, r), ac, c, ar, r, cols, rows, zc, zr, and_left(K.in_grid(c, r), L.all_in_grid(rest), ok))) : {_ <> offset_from(rest, q, cols, rows, band) == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          %Equal.sym(List<&2, K.Tok>, offset_from(rest, q, cols, rows, band), rest, offset_from_zero(rest, q, cols, rows, band, zc, zr, and_right(K.in_grid(c, r), L.all_in_grid(rest), ok))) : {K.Cell{ac, c, ar, r} <> _ == K.Cell{ac, c, ar, r} <> rest : List<&2, K.Tok>}
          {==}
        case K.Bang{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(rest, True{}, cols, rows, band), rest, offset_from_zero(rest, True{}, cols, rows, band, zc, zr, ok)) : {K.Bang{} <> _ == K.Bang{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Colon{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(rest, q, cols, rows, band), rest, offset_from_zero(rest, q, cols, rows, band, zc, zr, ok)) : {K.Colon{} <> _ == K.Colon{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Sign{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(rest, False{}, cols, rows, band), rest, offset_from_zero(rest, False{}, cols, rows, band, zc, zr, ok)) : {K.Sign{} <> _ == K.Sign{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Other{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(rest, q, cols, rows, band), rest, offset_from_zero(rest, q, cols, rows, band, zc, zr, ok)) : {K.Other{} <> _ == K.Other{} <> rest : List<&2, K.Tok>}
          {==}
        case K.Dead{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(rest, q, cols, rows, band), rest, offset_from_zero(rest, q, cols, rows, band, zc, zr, ok)) : {K.Dead{} <> _ == K.Dead{} <> rest : List<&2, K.Tok>}
          {==}

def L.offset_zero_restores(ts, cols, rows, band, zc, zr, ok):
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, cols, rows, band), offset_from(ts, False{}, cols, rows, band), offset_eq(ts, cols, rows, band)) : {_ == ts : List<&2, K.Tok>}
  offset_from_zero(ts, False{}, cols, rows, band, zc, zr, ok)

# ---- 10. Two upward shifts add up ----

law shift_leg_up_add:
  for +locked: Bool
  for +d1: Nat
  for +d2: Nat
  for +n: Nat
  {K.shift_leg(locked, K.Up{d2}, K.shift_leg(locked, K.Up{d1}, n))
    == K.shift_leg(locked, K.Up{Nat.add(d1, d2)}, n) : Nat}
def shift_leg_up_add(locked, d1, d2, n):
  match locked:
    case True{}:
      {==}
    case False{}:
      %add_assoc(d2, d1, n) : {_ == Nat.add(Nat.add(d1, d2), n) : Nat}
      %Equal.sym(Nat, Nat.add(d2, d1), Nat.add(d1, d2), add_comm(d2, d1)) : {Nat.add(_, n) == Nat.add(Nat.add(d1, d2), n) : Nat}
      {==}

law offset_up_cell_step:
  for ok_mid: Bool
  for +q: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +dc1: Nat
  for +dr1: Nat
  for +dc2: Nat
  for +dr2: Nat
  for +rest: List<&2, K.Tok>
  for +mid_rest: List<&2, K.Tok>
  for kept: {L.none_left_grid(K.Cell{ac, c, ar, r} <> rest, K.grid_cell.if(ok_mid, ac, K.shift_leg(ac, K.Up{dc1}, c), ar, K.shift_leg(ar, K.Up{dr1}, r)) <> mid_rest) == True{} : Bool}
  for ih: {L.none_left_grid(rest, mid_rest) == True{} : Bool} -> {offset_from(mid_rest, q, K.Up{dc2}, K.Up{dr2}, None{}) == offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
  {offset_from(K.grid_cell.if(ok_mid, ac, K.shift_leg(ac, K.Up{dc1}, c), ar, K.shift_leg(ar, K.Up{dr1}, r)) <> mid_rest, q, K.Up{dc2}, K.Up{dr2}, None{})
    == K.grid_cell(ac, K.shift_leg(ac, K.Up{Nat.add(dc1, dc2)}, c), ar, K.shift_leg(ar, K.Up{Nat.add(dr1, dr2)}, r)) <> offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
def offset_up_cell_step(ok_mid, q, ac, c, ar, r, dc1, dr1, dc2, dr2, rest, mid_rest, kept, ih):
  match ok_mid:
    case False{}:
      Empty.absurd({offset_from(K.Dead{} <> mid_rest, q, K.Up{dc2}, K.Up{dr2}, None{}) == K.grid_cell(ac, K.shift_leg(ac, K.Up{Nat.add(dc1, dc2)}, c), ar, K.shift_leg(ar, K.Up{Nat.add(dr1, dr2)}, r)) <> offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}, clash_ft(kept))
    case True{}:
      %Equal.sym(Nat, K.shift_leg(ac, K.Up{dc2}, K.shift_leg(ac, K.Up{dc1}, c)), K.shift_leg(ac, K.Up{Nat.add(dc1, dc2)}, c), shift_leg_up_add(ac, dc1, dc2, c)) : {K.grid_cell(ac, _, ar, K.shift_leg(ar, K.Up{dr2}, K.shift_leg(ar, K.Up{dr1}, r))) <> offset_from(mid_rest, q, K.Up{dc2}, K.Up{dr2}, None{}) == K.grid_cell(ac, K.shift_leg(ac, K.Up{Nat.add(dc1, dc2)}, c), ar, K.shift_leg(ar, K.Up{Nat.add(dr1, dr2)}, r)) <> offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
      %Equal.sym(Nat, K.shift_leg(ar, K.Up{dr2}, K.shift_leg(ar, K.Up{dr1}, r)), K.shift_leg(ar, K.Up{Nat.add(dr1, dr2)}, r), shift_leg_up_add(ar, dr1, dr2, r)) : {K.grid_cell(ac, K.shift_leg(ac, K.Up{Nat.add(dc1, dc2)}, c), ar, _) <> offset_from(mid_rest, q, K.Up{dc2}, K.Up{dr2}, None{}) == K.grid_cell(ac, K.shift_leg(ac, K.Up{Nat.add(dc1, dc2)}, c), ar, K.shift_leg(ar, K.Up{Nat.add(dr1, dr2)}, r)) <> offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
      %Equal.sym(List<&2, K.Tok>, offset_from(mid_rest, q, K.Up{dc2}, K.Up{dr2}, None{}), offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}), ih(kept)) : {K.grid_cell(ac, K.shift_leg(ac, K.Up{Nat.add(dc1, dc2)}, c), ar, K.shift_leg(ar, K.Up{Nat.add(dr1, dr2)}, r)) <> _ == K.grid_cell(ac, K.shift_leg(ac, K.Up{Nat.add(dc1, dc2)}, c), ar, K.shift_leg(ar, K.Up{Nat.add(dr1, dr2)}, r)) <> offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
      {==}

law offset_from_up_adds:
  for +ts: List<&2, K.Tok>
  for +q: Bool
  for +dc1: Nat
  for +dr1: Nat
  for +dc2: Nat
  for +dr2: Nat
  for kept: {L.none_left_grid(ts, offset_from(ts, q, K.Up{dc1}, K.Up{dr1}, None{})) == True{} : Bool}
  {offset_from(offset_from(ts, q, K.Up{dc1}, K.Up{dr1}, None{}), q, K.Up{dc2}, K.Up{dr2}, None{})
    == offset_from(ts, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
def offset_from_up_adds(ts, q, dc1, dr1, dc2, dr2, kept):
  match ts:
    case Nil{}:
      {==}
    case Con{+t, +rest}:
      match t:
        case K.Cell{+ac, +c, +ar, +r}:
          offset_up_cell_step(
            K.in_grid(K.shift_leg(ac, K.Up{dc1}, c), K.shift_leg(ar, K.Up{dr1}, r)),
            q, ac, c, ar, r, dc1, dr1, dc2, dr2, rest,
            offset_from(rest, q, K.Up{dc1}, K.Up{dr1}, None{}),
            kept,
            k_rest => offset_from_up_adds(rest, q, dc1, dr1, dc2, dr2, k_rest))
        case K.Bang{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, True{}, K.Up{dc1}, K.Up{dr1}, None{}), True{}, K.Up{dc2}, K.Up{dr2}, None{}), offset_from(rest, True{}, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}), offset_from_up_adds(rest, True{}, dc1, dr1, dc2, dr2, kept)) : {K.Bang{} <> _ == K.Bang{} <> offset_from(rest, True{}, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
          {==}
        case K.Colon{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, q, K.Up{dc1}, K.Up{dr1}, None{}), q, K.Up{dc2}, K.Up{dr2}, None{}), offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}), offset_from_up_adds(rest, q, dc1, dr1, dc2, dr2, kept)) : {K.Colon{} <> _ == K.Colon{} <> offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
          {==}
        case K.Sign{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, False{}, K.Up{dc1}, K.Up{dr1}, None{}), False{}, K.Up{dc2}, K.Up{dr2}, None{}), offset_from(rest, False{}, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}), offset_from_up_adds(rest, False{}, dc1, dr1, dc2, dr2, kept)) : {K.Sign{} <> _ == K.Sign{} <> offset_from(rest, False{}, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
          {==}
        case K.Other{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, q, K.Up{dc1}, K.Up{dr1}, None{}), q, K.Up{dc2}, K.Up{dr2}, None{}), offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}), offset_from_up_adds(rest, q, dc1, dr1, dc2, dr2, kept)) : {K.Other{} <> _ == K.Other{} <> offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
          {==}
        case K.Dead{}:
          %Equal.sym(List<&2, K.Tok>, offset_from(offset_from(rest, q, K.Up{dc1}, K.Up{dr1}, None{}), q, K.Up{dc2}, K.Up{dr2}, None{}), offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}), offset_from_up_adds(rest, q, dc1, dr1, dc2, dr2, kept)) : {K.Dead{} <> _ == K.Dead{} <> offset_from(rest, q, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
          {==}

def L.offset_up_adds(ts, dc1, dr1, dc2, dr2, kept):
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, K.Up{dc1}, K.Up{dr1}, None{}), offset_from(ts, False{}, K.Up{dc1}, K.Up{dr1}, None{}), offset_eq(ts, K.Up{dc1}, K.Up{dr1}, None{})) : {K.offset(_, K.Up{dc2}, K.Up{dr2}, None{}) == K.offset(ts, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.offset(offset_from(ts, False{}, K.Up{dc1}, K.Up{dr1}, None{}), K.Up{dc2}, K.Up{dr2}, None{}), offset_from(offset_from(ts, False{}, K.Up{dc1}, K.Up{dr1}, None{}), False{}, K.Up{dc2}, K.Up{dr2}, None{}), offset_eq(offset_from(ts, False{}, K.Up{dc1}, K.Up{dr1}, None{}), K.Up{dc2}, K.Up{dr2}, None{})) : {_ == K.offset(ts, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, K.offset(ts, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}), offset_from(ts, False{}, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}), offset_eq(ts, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{})) : {offset_from(offset_from(ts, False{}, K.Up{dc1}, K.Up{dr1}, None{}), False{}, K.Up{dc2}, K.Up{dr2}, None{}) == _ : List<&2, K.Tok>}
  offset_from_up_adds(ts, False{}, dc1, dr1, dc2, dr2,
    (%offset_eq(ts, K.Up{dc1}, K.Up{dr1}, None{}) : {L.none_left_grid(ts, _) == True{} : Bool}; kept))

# ---- 11. Exact cell behavior under offset (general spec + independent band/edge/shift laws) ----

law offset_at_split:
  for +before: List<&2, K.Tok>
  for +t: K.Tok
  for +after: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, t <> after), cols, rows, band), List.length(&2, K.Tok, before))
    == Some{K.offset_tok(L.qual_after(before, False{}), t, cols, rows, band)} : Maybe<&2, K.Tok>}
def offset_at_split(before, t, after, cols, rows, band):
  %Equal.sym(List<&2, K.Tok>, K.offset(List.append(&2, K.Tok, before, t <> after), cols, rows, band), offset_from(List.append(&2, K.Tok, before, t <> after), False{}, cols, rows, band), offset_eq(List.append(&2, K.Tok, before, t <> after), cols, rows, band)) : {List.get(&2, K.Tok, _, List.length(&2, K.Tok, before)) == Some{K.offset_tok(L.qual_after(before, False{}), t, cols, rows, band)} : Maybe<&2, K.Tok>}
  %Equal.sym(List<&2, K.Tok>, offset_from(List.append(&2, K.Tok, before, t <> after), False{}, cols, rows, band), List.append(&2, K.Tok, offset_from(before, False{}, cols, rows, band), offset_from(t <> after, L.qual_after(before, False{}), cols, rows, band)), offset_from_append(before, t <> after, False{}, cols, rows, band)) : {List.get(&2, K.Tok, _, List.length(&2, K.Tok, before)) == Some{K.offset_tok(L.qual_after(before, False{}), t, cols, rows, band)} : Maybe<&2, K.Tok>}
  %offset_from_length(before, False{}, cols, rows, band) : {List.get(&2, K.Tok, List.append(&2, K.Tok, offset_from(before, False{}, cols, rows, band), K.offset_tok(L.qual_after(before, False{}), t, cols, rows, band) <> offset_from(after, K.next_q(t, L.qual_after(before, False{})), cols, rows, band)), _) == Some{K.offset_tok(L.qual_after(before, False{}), t, cols, rows, band)} : Maybe<&2, K.Tok>}
  list_get_append(K.Tok, offset_from(before, False{}, cols, rows, band), K.offset_tok(L.qual_after(before, False{}), t, cols, rows, band), offset_from(after, K.next_q(t, L.qual_after(before, False{})), cols, rows, band))

def L.offset_cell(before, ac, c, ar, r, after, cols, rows, band):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), cols, rows, band), List.length(&2, K.Tok, before)), Some{K.offset_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, r}, cols, rows, band)}, offset_at_split(before, K.Cell{ac, c, ar, r}, after, cols, rows, band)) : {_ == Some{L.expect_offset(band, L.qual_after(before, False{}), cols, rows, ac, c, ar, r)} : Maybe<&2, K.Tok>}
  Equal.cong(K.Tok, Maybe<&2, K.Tok>, x => Some{x},
    K.offset_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, r}, cols, rows, band),
    L.expect_offset(band, L.qual_after(before, False{}), cols, rows, ac, c, ar, r),
    offset_cell_eq(L.qual_after(before, False{}), ac, c, ar, r, cols, rows, band))

def L.offset_no_band_moves_up(before, c, r, after, dc, dr, ok):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{False{}, c, False{}, r} <> after), K.Up{dc}, K.Up{dr}, None{}), List.length(&2, K.Tok, before)), Some{K.offset_tok(L.qual_after(before, False{}), K.Cell{False{}, c, False{}, r}, K.Up{dc}, K.Up{dr}, None{})}, offset_at_split(before, K.Cell{False{}, c, False{}, r}, after, K.Up{dc}, K.Up{dr}, None{})) : {_ == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, K.in_grid(Nat.add(dc, c), Nat.add(dr, r)), True{}, ok) : {Some{K.grid_cell.if(_, False{}, Nat.add(dc, c), False{}, Nat.add(dr, r))} == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}
  {==}

law in_band_false_of_out.case:
  for b1: Bool
  for b2: Bool
  for b3: Bool
  for b4: Bool
  for +left: Nat
  for +right: Nat
  for +top: Nat
  for +bottom: Nat
  for +c: Nat
  for +r: Nat
  for e1: {Nat.is_lt(c, left) == b1 : Bool}
  for e2: {Nat.is_lt(right, c) == b2 : Bool}
  for e3: {Nat.is_lt(r, top) == b3 : Bool}
  for e4: {Nat.is_lt(bottom, r) == b4 : Bool}
  for out: {Bool.or(b1, Bool.or(b2, Bool.or(b3, b4))) == True{} : Bool}
  {K.in_band(K.Band{left, right, top, bottom}, c, r) == False{} : Bool}
def in_band_false_of_out.case(b1, b2, b3, b4, left, right, top, bottom, c, r, e1, e2, e3, e4, out):
  match b1 b2 b3 b4:
    case True{} _ _ _:
      %Equal.sym(Bool, Nat.is_le(left, c), False{}, lt_not_le(c, left, e1)) : {Bool.and(_, Bool.and(Nat.is_le(c, right), Bool.and(Nat.is_le(top, r), Nat.is_le(r, bottom)))) == False{} : Bool}
      {==}
    case False{} True{} _ _:
      %Equal.sym(Bool, Nat.is_le(c, right), False{}, lt_not_le(right, c, e2)) : {Bool.and(Nat.is_le(left, c), Bool.and(_, Bool.and(Nat.is_le(top, r), Nat.is_le(r, bottom)))) == False{} : Bool}
      and_false_r(Nat.is_le(left, c))
    case False{} False{} True{} _:
      %Equal.sym(Bool, Nat.is_le(top, r), False{}, lt_not_le(r, top, e3)) : {Bool.and(Nat.is_le(left, c), Bool.and(Nat.is_le(c, right), Bool.and(_, Nat.is_le(r, bottom)))) == False{} : Bool}
      %Equal.sym(Bool, Bool.and(Nat.is_le(c, right), False{}), False{}, and_false_r(Nat.is_le(c, right))) : {Bool.and(Nat.is_le(left, c), _) == False{} : Bool}
      and_false_r(Nat.is_le(left, c))
    case False{} False{} False{} True{}:
      %Equal.sym(Bool, Nat.is_le(r, bottom), False{}, lt_not_le(bottom, r, e4)) : {Bool.and(Nat.is_le(left, c), Bool.and(Nat.is_le(c, right), Bool.and(Nat.is_le(top, r), _))) == False{} : Bool}
      %Equal.sym(Bool, Bool.and(Nat.is_le(top, r), False{}), False{}, and_false_r(Nat.is_le(top, r))) : {Bool.and(Nat.is_le(left, c), Bool.and(Nat.is_le(c, right), _)) == False{} : Bool}
      %Equal.sym(Bool, Bool.and(Nat.is_le(c, right), False{}), False{}, and_false_r(Nat.is_le(c, right))) : {Bool.and(Nat.is_le(left, c), _) == False{} : Bool}
      and_false_r(Nat.is_le(left, c))
    case False{} False{} False{} False{}:
      Empty.absurd({K.in_band(K.Band{left, right, top, bottom}, c, r) == False{} : Bool}, clash_ft(out))

law offset_outside_band_cell:
  for q: Bool
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +cols: K.Shift
  for +rows: K.Shift
  for +left: Nat
  for +right: Nat
  for +top: Nat
  for +bottom: Nat
  for out: {Bool.or(Nat.is_lt(c, left), Bool.or(Nat.is_lt(right, c), Bool.or(Nat.is_lt(r, top), Nat.is_lt(bottom, r)))) == True{} : Bool}
  for ok: {L.spec_in_grid(c, r) == True{} : Bool}
  {K.offset_tok(q, K.Cell{ac, c, ar, r}, cols, rows, Some{K.Band{left, right, top, bottom}}) == K.Cell{ac, c, ar, r} : K.Tok}
def offset_outside_band_cell(q, ac, c, ar, r, cols, rows, left, right, top, bottom, out, ok):
  match q:
    case True{}:
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok) : {K.grid_cell.if(_, ac, c, ar, r) == K.Cell{ac, c, ar, r} : K.Tok}
      {==}
    case False{}:
      %Equal.sym(Bool, K.in_band(K.Band{left, right, top, bottom}, c, r), False{}, in_band_false_of_out.case(Nat.is_lt(c, left), Nat.is_lt(right, c), Nat.is_lt(r, top), Nat.is_lt(bottom, r), left, right, top, bottom, c, r, {==}, {==}, {==}, {==}, out)) : {K.offset_cell.if(_, ac, c, ar, r, cols, rows) == K.Cell{ac, c, ar, r} : K.Tok}
      %Equal.sym(Bool, K.in_grid(c, r), True{}, ok) : {K.grid_cell.if(_, ac, c, ar, r) == K.Cell{ac, c, ar, r} : K.Tok}
      {==}

def L.offset_outside_band_stays(before, ac, c, ar, r, after, cols, rows, left, right, top, bottom, out, ok):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), cols, rows, Some{K.Band{left, right, top, bottom}}), List.length(&2, K.Tok, before)), Some{K.offset_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, r}, cols, rows, Some{K.Band{left, right, top, bottom}})}, offset_at_split(before, K.Cell{ac, c, ar, r}, after, cols, rows, Some{K.Band{left, right, top, bottom}})) : {_ == Some{K.Cell{ac, c, ar, r}} : Maybe<&2, K.Tok>}
  Equal.cong(K.Tok, Maybe<&2, K.Tok>, x => Some{x},
    K.offset_tok(L.qual_after(before, False{}), K.Cell{ac, c, ar, r}, cols, rows, Some{K.Band{left, right, top, bottom}}),
    K.Cell{ac, c, ar, r},
    offset_outside_band_cell(L.qual_after(before, False{}), ac, c, ar, r, cols, rows, left, right, top, bottom, out, ok))

law offset_band_edge_up:
  for +before: List<&2, K.Tok>
  for +c: Nat
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +dc: Nat
  for +dr: Nat
  for +b: K.Band
  for unq: {L.qual_after(before, False{}) == False{} : Bool}
  for ib: {K.in_band(b, c, r) == True{} : Bool}
  for ok: {L.spec_in_grid(Nat.add(dc, c), Nat.add(dr, r)) == True{} : Bool}
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{False{}, c, False{}, r} <> after), K.Up{dc}, K.Up{dr}, Some{b}), List.length(&2, K.Tok, before))
    == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}
def offset_band_edge_up(before, c, r, after, dc, dr, b, unq, ib, ok):
  %Equal.sym(Maybe<&2, K.Tok>, List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{False{}, c, False{}, r} <> after), K.Up{dc}, K.Up{dr}, Some{b}), List.length(&2, K.Tok, before)), Some{K.offset_tok(L.qual_after(before, False{}), K.Cell{False{}, c, False{}, r}, K.Up{dc}, K.Up{dr}, Some{b})}, offset_at_split(before, K.Cell{False{}, c, False{}, r}, after, K.Up{dc}, K.Up{dr}, Some{b})) : {_ == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, L.qual_after(before, False{}), False{}, unq) : {Some{K.offset_cell.if(K.offset_active(Some{b}, _, c, r), False{}, c, False{}, r, K.Up{dc}, K.Up{dr})} == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, K.in_band(b, c, r), True{}, ib) : {Some{K.offset_cell.if(_, False{}, c, False{}, r, K.Up{dc}, K.Up{dr})} == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}
  %Equal.sym(Bool, K.in_grid(Nat.add(dc, c), Nat.add(dr, r)), True{}, ok) : {Some{K.grid_cell.if(_, False{}, Nat.add(dc, c), False{}, Nat.add(dr, r))} == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}
  {==}

def L.offset_band_left_edge(before, left, right, top, r, bottom, after, dc, dr, unq, lr, tr, rb, ok):
  offset_band_edge_up(before, left, r, after, dc, dr, K.Band{left, right, top, bottom}, unq,
    and_true(Nat.is_le(left, left), Bool.and(Nat.is_le(left, right), Bool.and(Nat.is_le(top, r), Nat.is_le(r, bottom))),
      le_refl(left),
      and_true(Nat.is_le(left, right), Bool.and(Nat.is_le(top, r), Nat.is_le(r, bottom)),
        lr, and_true(Nat.is_le(top, r), Nat.is_le(r, bottom), tr, rb))),
    ok)

def L.offset_band_right_edge(before, left, right, top, r, bottom, after, dc, dr, unq, lr, tr, rb, ok):
  offset_band_edge_up(before, right, r, after, dc, dr, K.Band{left, right, top, bottom}, unq,
    and_true(Nat.is_le(left, right), Bool.and(Nat.is_le(right, right), Bool.and(Nat.is_le(top, r), Nat.is_le(r, bottom))),
      lr,
      and_true(Nat.is_le(right, right), Bool.and(Nat.is_le(top, r), Nat.is_le(r, bottom)),
        le_refl(right), and_true(Nat.is_le(top, r), Nat.is_le(r, bottom), tr, rb))),
    ok)

def L.offset_band_top_edge(before, left, c, right, top, bottom, after, dc, dr, unq, lc, cr, tb, ok):
  offset_band_edge_up(before, c, top, after, dc, dr, K.Band{left, right, top, bottom}, unq,
    and_true(Nat.is_le(left, c), Bool.and(Nat.is_le(c, right), Bool.and(Nat.is_le(top, top), Nat.is_le(top, bottom))),
      lc,
      and_true(Nat.is_le(c, right), Bool.and(Nat.is_le(top, top), Nat.is_le(top, bottom)),
        cr, and_true(Nat.is_le(top, top), Nat.is_le(top, bottom), le_refl(top), tb))),
    ok)

def L.offset_band_bottom_edge(before, left, c, right, top, bottom, after, dc, dr, unq, lc, cr, tb, ok):
  offset_band_edge_up(before, c, bottom, after, dc, dr, K.Band{left, right, top, bottom}, unq,
    and_true(Nat.is_le(left, c), Bool.and(Nat.is_le(c, right), Bool.and(Nat.is_le(top, bottom), Nat.is_le(bottom, bottom))),
      lc,
      and_true(Nat.is_le(c, right), Bool.and(Nat.is_le(top, bottom), Nat.is_le(bottom, bottom)),
        cr, and_true(Nat.is_le(top, bottom), Nat.is_le(bottom, bottom), tb, le_refl(bottom)))),
    ok)

# ---- 12. Exact cell behavior under replace (general spec + independent direct laws) ----

law replace_at_split:
  for +before: List<&2, K.Ref>
  for +t: K.Tok
  for +to: Maybe<&2, K.Spot>
  for +after: List<&2, K.Ref>
  {List.get(&2, Maybe<&2, K.Tok>, K.replace(List.append(&2, K.Ref, before, K.Ref{t, to} <> after)), List.length(&2, K.Ref, before))
    == Some{K.replace_step(L.ref_qual_after(before, False{}), t, to)} : Maybe<&2, Maybe<&2, K.Tok>>}
def replace_at_split(before, t, to, after):
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, K.replace(List.append(&2, K.Ref, before, K.Ref{t, to} <> after)), replace_from(List.append(&2, K.Ref, before, K.Ref{t, to} <> after), False{}), replace_eq(List.append(&2, K.Ref, before, K.Ref{t, to} <> after))) : {List.get(&2, Maybe<&2, K.Tok>, _, List.length(&2, K.Ref, before)) == Some{K.replace_step(L.ref_qual_after(before, False{}), t, to)} : Maybe<&2, Maybe<&2, K.Tok>>}
  %Equal.sym(List<&2, Maybe<&2, K.Tok>>, replace_from(List.append(&2, K.Ref, before, K.Ref{t, to} <> after), False{}), List.append(&2, Maybe<&2, K.Tok>, replace_from(before, False{}), replace_from(K.Ref{t, to} <> after, L.ref_qual_after(before, False{}))), replace_from_append(before, K.Ref{t, to} <> after, False{})) : {List.get(&2, Maybe<&2, K.Tok>, _, List.length(&2, K.Ref, before)) == Some{K.replace_step(L.ref_qual_after(before, False{}), t, to)} : Maybe<&2, Maybe<&2, K.Tok>>}
  %replace_from_length(before, False{}) : {List.get(&2, Maybe<&2, K.Tok>, List.append(&2, Maybe<&2, K.Tok>, replace_from(before, False{}), K.replace_step(L.ref_qual_after(before, False{}), t, to) <> replace_from(after, K.next_q(t, L.ref_qual_after(before, False{})))), _) == Some{K.replace_step(L.ref_qual_after(before, False{}), t, to)} : Maybe<&2, Maybe<&2, K.Tok>>}
  list_get_append(Maybe<&2, K.Tok>, replace_from(before, False{}), K.replace_step(L.ref_qual_after(before, False{}), t, to), replace_from(after, K.next_q(t, L.ref_qual_after(before, False{}))))

def L.replace_cell(before, ac, c, ar, r, to, after):
  %Equal.sym(Maybe<&2, Maybe<&2, K.Tok>>, List.get(&2, Maybe<&2, K.Tok>, K.replace(List.append(&2, K.Ref, before, K.Ref{K.Cell{ac, c, ar, r}, to} <> after)), List.length(&2, K.Ref, before)), Some{K.replace_step(L.ref_qual_after(before, False{}), K.Cell{ac, c, ar, r}, to)}, replace_at_split(before, K.Cell{ac, c, ar, r}, to, after)) : {_ == Some{L.expect_replaced(L.ref_qual_after(before, False{}), ac, ar, to)} : Maybe<&2, Maybe<&2, K.Tok>>}
  Equal.cong(Maybe<&2, K.Tok>, Maybe<&2, Maybe<&2, K.Tok>>, x => Some{x},
    K.replace_cell(L.ref_qual_after(before, False{}), ac, ar, to),
    L.expect_replaced(L.ref_qual_after(before, False{}), ac, ar, to),
    replace_cell_eq(L.ref_qual_after(before, False{}), ac, ar, to))

def L.replace_single_moved_cell(ac, c, ar, r, tc, tr):
  {==}

def L.replace_single_unmoved_cell(ac, c, ar, r):
  {==}
