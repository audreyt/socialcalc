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

def nd_neg(nd: K.NetDays) -> Bool:
  match nd:
    case K.NetDays{d, _}:
      d

def nd_count(nd: K.NetDays) -> Nat:
  match nd:
    case K.NetDays{_, c}:
      c

# ---- Booleans ----

law not_false_is_true:
  for +b: Bool
  for h: {Bool.not(b) == False{} : Bool}
  {b == True{} : Bool}
def not_false_is_true(b, h):
  match b:
    case True{}:
      {==}
    case False{}:
      Empty.absurd({False{} == True{} : Bool}, clash_tf(h))

law or_false_r:
  for +a: Bool
  {Bool.or(a, False{}) == a : Bool}
def or_false_r(a):
  match a:
    case True{}:
      {==}
    case False{}:
      {==}

law or_fst_false:
  for +a: Bool
  for +b: Bool
  for h: {Bool.or(a, b) == False{} : Bool}
  {a == False{} : Bool}
def or_fst_false(a, b, h):
  match a:
    case True{}:
      Empty.absurd({True{} == False{} : Bool}, clash_tf(h))
    case False{}:
      {==}

law or_snd_false:
  for +a: Bool
  for +b: Bool
  for h: {Bool.or(a, b) == False{} : Bool}
  {b == False{} : Bool}
def or_snd_false(a, b, h):
  match a:
    case True{}:
      Empty.absurd({b == False{} : Bool}, clash_tf(h))
    case False{}:
      h

law or_idem:
  for +a: Bool
  for +b: Bool
  {Bool.or(a, Bool.or(a, b)) == Bool.or(a, b) : Bool}
def or_idem(a, b):
  match a:
    case True{}:
      {==}
    case False{}:
      {==}

law or_assoc:
  for +a: Bool
  for +b: Bool
  for +c: Bool
  {Bool.or(Bool.or(a, b), c) == Bool.or(a, Bool.or(b, c)) : Bool}
def or_assoc(a, b, c):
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

law add_one_succ:
  for +a: Nat
  {Nat.add(a, 1n) == 1n+a : Nat}
def add_one_succ(a):
  add_comm(a, 1n)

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

law sub_self:
  for +n: Nat
  {Nat.sub(n, n) == 0n : Nat}
def sub_self(n):
  match n:
    case 0n:
      {==}
    case 1n+p:
      sub_self(p)

law le_to_add:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.add(a, Nat.sub(b, a)) == b : Nat}
def le_to_add(a, b, h):
  match a b:
    case 0n _:
      sub_zero(b)
    case 1n+ap 0n:
      Empty.absurd({1n+Nat.add(ap, 0n) == 0n : Nat}, clash_ft(h))
    case 1n+ap 1n+bp:
      %le_to_add(ap, bp, h) : {1n+Nat.add(ap, Nat.sub(bp, ap)) == 1n+_ : Nat}
      {==}

law le_sub_succ_left:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.sub(Nat.add(b, 1n), a) == 1n+Nat.sub(b, a) : Nat}
def le_sub_succ_left(a, b, h):
  match a b:
    case 0n _:
      %Equal.sym(Nat, Nat.sub(Nat.add(b, 1n), 0n), Nat.add(b, 1n), sub_zero(Nat.add(b, 1n))) : {_ == 1n+Nat.sub(b, 0n) : Nat}
      %Equal.sym(Nat, Nat.sub(b, 0n), b, sub_zero(b)) : {Nat.add(b, 1n) == 1n+_ : Nat}
      add_one_succ(b)
    case 1n+ap 0n:
      Empty.absurd({Nat.sub(1n, 1n+ap) == 1n+Nat.sub(0n, 1n+ap) : Nat}, clash_ft(h))
    case 1n+ap 1n+bp:
      le_sub_succ_left(ap, bp, h)

law lt_to_sub_succ:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_lt(a, b) == True{} : Bool}
  {Nat.sub(b, a) == 1n+Nat.sub(b, 1n+a) : Nat}
def lt_to_sub_succ(a, b, h):
  match a b:
    case _ 0n:
      Empty.absurd({Nat.sub(0n, a) == 1n+Nat.sub(0n, 1n+a) : Nat}, clash_ft(h))
    case 0n 1n+bp:
      Equal.cong(Nat, Nat, x => 1n+x, bp, Nat.sub(bp, 0n), Equal.sym(Nat, Nat.sub(bp, 0n), bp, sub_zero(bp)))
    case 1n+ap 1n+bp:
      lt_to_sub_succ(ap, bp, h)

law le_zero:
  for +b: Nat
  {Nat.is_le(0n, b) == True{} : Bool}
def le_zero(b):
  match b:
    case 0n: {==}
    case 1n+_: {==}

law lt_zero_false:
  for +b: Nat
  {Nat.is_lt(b, 0n) == False{} : Bool}
def lt_zero_false(b):
  match b:
    case 0n: {==}
    case 1n+_: {==}

law le_add_r:
  for +a: Nat
  for +b: Nat
  {Nat.is_le(a, Nat.add(a, b)) == True{} : Bool}
def le_add_r(a, b):
  match a:
    case 0n:
      le_zero(b)
    case 1n+p:
      le_add_r(p, b)

law le_mono_add_l:
  for +c: Nat
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.is_le(Nat.add(c, a), Nat.add(c, b)) == True{} : Bool}
def le_mono_add_l(c, a, b, h):
  match c:
    case 0n:
      h
    case 1n+cp:
      le_mono_add_l(cp, a, b, h)

law le_step_r:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.is_le(a, 1n+b) == True{} : Bool}
def le_step_r(a, b, h):
  match a b:
    case 0n _:
      le_zero(1n+b)
    case 1n+ap 0n:
      Empty.absurd({Nat.is_le(1n+ap, 1n) == True{} : Bool}, clash_ft(h))
    case 1n+ap 1n+bp:
      le_step_r(ap, bp, h)

law le_add_succ_r:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.is_le(a, Nat.add(b, 1n)) == True{} : Bool}
def le_add_succ_r(a, b, h):
  %Equal.sym(Nat, Nat.add(b, 1n), 1n+b, add_one_succ(b)) : {Nat.is_le(a, _) == True{} : Bool}
  le_step_r(a, b, h)

law le_trans:
  for +a: Nat
  for +b: Nat
  for +c: Nat
  for h1: {Nat.is_le(a, b) == True{} : Bool}
  for h2: {Nat.is_le(b, c) == True{} : Bool}
  {Nat.is_le(a, c) == True{} : Bool}
def le_trans(a, b, c, h1, h2):
  match a b c:
    case 0n _ _:
      le_zero(c)
    case 1n+ap 0n _:
      Empty.absurd({Nat.is_le(1n+ap, c) == True{} : Bool}, clash_ft(h1))
    case 1n+ap 1n+bp 0n:
      Empty.absurd({Nat.is_le(1n+ap, 0n) == True{} : Bool}, clash_ft(h2))
    case 1n+ap 1n+bp 1n+cp:
      le_trans(ap, bp, cp, h1, h2)

law le_not_lt:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == True{} : Bool}
  {Nat.is_lt(b, a) == False{} : Bool}
def le_not_lt(a, b, h):
  match a b:
    case 0n _:
      lt_zero_false(b)
    case 1n+ap 0n:
      Empty.absurd({Nat.is_lt(0n, 1n+ap) == False{} : Bool}, clash_ft(h))
    case 1n+ap 1n+bp:
      le_not_lt(ap, bp, h)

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

def le_false_to_lt.clash(
  +b: Nat,
  h: {Nat.is_le(0n, b) == False{} : Bool}
) -> {True{} == False{} : Bool}:
  %le_zero(b) : {_ == False{} : Bool}
  h

law le_false_to_lt:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(a, b) == False{} : Bool}
  {Nat.is_lt(b, a) == True{} : Bool}
def le_false_to_lt(a, b, h):
  match a b:
    case 0n _:
      Empty.absurd({Nat.is_lt(b, 0n) == True{} : Bool}, clash_tf(le_false_to_lt.clash(b, h)))
    case 1n+ap 0n:
      {==}
    case 1n+ap 1n+bp:
      le_false_to_lt(ap, bp, h)

law lt_to_le_succ:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_lt(a, b) == True{} : Bool}
  {Nat.is_le(1n+a, b) == True{} : Bool}
def lt_to_le_succ(a, b, h):
  match a b:
    case _ 0n:
      Empty.absurd({Nat.is_le(1n+a, 0n) == True{} : Bool}, clash_ft(h))
    case 0n 1n+bp:
      le_zero(bp)
    case 1n+ap 1n+bp:
      lt_to_le_succ(ap, bp, h)

law lt_to_le:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_lt(a, b) == True{} : Bool}
  {Nat.is_le(a, b) == True{} : Bool}
def lt_to_le(a, b, h):
  match a b:
    case _ 0n:
      Empty.absurd({Nat.is_le(a, 0n) == True{} : Bool}, clash_ft(h))
    case 0n 1n+bp:
      {==}
    case 1n+ap 1n+bp:
      lt_to_le(ap, bp, h)

law succ_le_to_lt:
  for +a: Nat
  for +b: Nat
  for h: {Nat.is_le(1n+a, b) == True{} : Bool}
  {Nat.is_lt(a, b) == True{} : Bool}
def succ_le_to_lt(a, b, h):
  match a b:
    case _ 0n:
      Empty.absurd({Nat.is_lt(a, 0n) == True{} : Bool}, clash_ft(h))
    case 0n 1n+bp:
      {==}
    case 1n+ap 1n+bp:
      succ_le_to_lt(ap, bp, h)

def le_add_succ_lt.rw(
  +cur: Nat, +rp: Nat, +res: Nat,
  h: {Nat.is_le(Nat.add(cur, 1n+rp), res) == True{} : Bool}
) -> {Nat.is_le(1n+Nat.add(cur, rp), res) == True{} : Bool}:
  %add_succ(cur, rp) : {Nat.is_le(_, res) == True{} : Bool}
  h

law le_add_succ_lt:
  for +cur: Nat
  for +rp: Nat
  for +res: Nat
  for h: {Nat.is_le(Nat.add(cur, 1n+rp), res) == True{} : Bool}
  {Nat.is_lt(cur, res) == True{} : Bool}
def le_add_succ_lt(cur, rp, res, h):
  succ_le_to_lt(cur, res, le_trans(1n+cur, 1n+Nat.add(cur, rp), res, le_add_r(1n+cur, rp), le_add_succ_lt.rw(cur, rp, res, h)))

def le_bwd_step_le.rw(
  +res: Nat, +rp: Nat, +cp: Nat,
  h: {Nat.is_le(Nat.add(res, 1n+rp), 1n+cp) == True{} : Bool}
) -> {Nat.is_le(Nat.add(res, rp), cp) == True{} : Bool}:
  %add_succ(res, rp) : {Nat.is_le(_, 1n+cp) == True{} : Bool}
  h

law le_bwd_step_le:
  for +res: Nat
  for +rp: Nat
  for +cp: Nat
  for h: {Nat.is_le(Nat.add(res, 1n+rp), 1n+cp) == True{} : Bool}
  {Nat.is_le(res, cp) == True{} : Bool}
def le_bwd_step_le(res, rp, cp, h):
  le_trans(res, Nat.add(res, rp), cp, le_add_r(res, rp), le_bwd_step_le.rw(res, rp, cp, h))

def le_step_r_inv.rw(
  +res: Nat, +rp: Nat, +cp: Nat,
  h: {Nat.is_le(Nat.add(res, 1n+rp), cp) == True{} : Bool}
) -> {Nat.is_le(1n+Nat.add(res, rp), cp) == True{} : Bool}:
  %add_succ(res, rp) : {Nat.is_le(_, cp) == True{} : Bool}
  h

law le_step_r_inv:
  for +res: Nat
  for +rp: Nat
  for +cp: Nat
  for h: {Nat.is_le(Nat.add(res, 1n+rp), cp) == True{} : Bool}
  {Nat.is_le(Nat.add(res, rp), cp) == True{} : Bool}
def le_step_r_inv(res, rp, cp, h):
  le_trans(Nat.add(res, rp), 1n+Nat.add(res, rp), cp, le_step_r(Nat.add(res, rp), Nat.add(res, rp), le_refl(Nat.add(res, rp))), le_step_r_inv.rw(res, rp, cp, h))

# ---- divmod helpers ----

law divmod_snd_d:
  for n: Nat
  for m: Nat
  for d: Nat
  for r: Nat
  {Nat.mod.go(Nat.divmod.go(n, m, 1n+d, r)) == Nat.mod.go(Nat.divmod.go(n, m, d, r)) : Nat}
def divmod_snd_d(n, m, d, r):
  match n:
    case 0n:
      {==}
    case 1n+np:
      match m:
        case 0n:
          divmod_snd_d(np, r, 1n+d, 0n)
        case 1n+mp:
          divmod_snd_d(np, mp, d, 1n+r)

law divmod_fst_d:
  for n: Nat
  for m: Nat
  for d: Nat
  for r: Nat
  {Nat.div.go(Nat.divmod.go(n, m, 1n+d, r)) == 1n+Nat.div.go(Nat.divmod.go(n, m, d, r)) : Nat}
def divmod_fst_d(n, m, d, r):
  match n:
    case 0n:
      {==}
    case 1n+np:
      match m:
        case 0n:
          divmod_fst_d(np, r, 1n+d, 0n)
        case 1n+mp:
          divmod_fst_d(np, mp, d, 1n+r)

law divmod_lt_fst:
  for +n: Nat
  for +m: Nat
  for +d: Nat
  for +r: Nat
  for h: {Nat.is_le(n, m) == True{} : Bool}
  {Nat.div.go(Nat.divmod.go(n, m, d, r)) == d : Nat}
def divmod_lt_fst(n, m, d, r, h):
  match n m:
    case 0n _:
      {==}
    case 1n+np 0n:
      Empty.absurd({Nat.div.go(Nat.divmod.go(1n+np, 0n, d, r)) == d : Nat}, clash_ft(h))
    case 1n+np 1n+mp:
      divmod_lt_fst(np, mp, d, 1n+r, h)

law divmod_countdown_fst:
  for +k: Nat
  for +n: Nat
  for +d: Nat
  for +r: Nat
  {Nat.div.go(Nat.divmod.go(Nat.add(1n+k, n), k, d, r)) == Nat.div.go(Nat.divmod.go(n, Nat.add(k, r), 1n+d, 0n)) : Nat}
def divmod_countdown_fst(k, n, d, r):
  match k:
    case 0n:
      {==}
    case 1n+kp:
      %add_succ(kp, r) : {Nat.div.go(Nat.divmod.go(Nat.add(1n+kp, n), kp, d, 1n+r)) == Nat.div.go(Nat.divmod.go(n, _, 1n+d, 0n)) : Nat}
      divmod_countdown_fst(kp, n, d, 1n+r)

law div_add_period:
  for +p: Nat
  for +n: Nat
  {Nat.div(Nat.add(1n+p, n), 1n+p) == 1n+Nat.div(n, 1n+p) : Nat}
def div_add_period(p, n):
  %Equal.sym(Nat, Nat.div.go(Nat.divmod.go(Nat.add(1n+p, n), p, 0n, 0n)), Nat.div.go(Nat.divmod.go(n, Nat.add(p, 0n), 1n, 0n)), divmod_countdown_fst(p, n, 0n, 0n)) : {_ == 1n+Nat.div(n, 1n+p) : Nat}
  %Equal.sym(Nat, Nat.add(p, 0n), p, add_zero(p)) : {Nat.div.go(Nat.divmod.go(n, _, 1n, 0n)) == 1n+Nat.div(n, 1n+p) : Nat}
  divmod_fst_d(n, p, 0n, 0n)

law div_add_double_period:
  for +p: Nat
  for +n: Nat
  {Nat.div(Nat.add(Nat.add(1n+p, 1n+p), n), 1n+p) == 1n+1n+Nat.div(n, 1n+p) : Nat}
def div_add_double_period(p, n):
  %Equal.sym(Nat, Nat.add(Nat.add(1n+p, 1n+p), n), Nat.add(1n+p, Nat.add(1n+p, n)), add_assoc(1n+p, 1n+p, n)) : {Nat.div(_, 1n+p) == 1n+1n+Nat.div(n, 1n+p) : Nat}
  %Equal.sym(Nat, Nat.div(Nat.add(1n+p, Nat.add(1n+p, n)), 1n+p), 1n+Nat.div(Nat.add(1n+p, n), 1n+p), div_add_period(p, Nat.add(1n+p, n))) : {_ == 1n+1n+Nat.div(n, 1n+p) : Nat}
  %Equal.sym(Nat, Nat.div(Nat.add(1n+p, n), 1n+p), 1n+Nat.div(n, 1n+p), div_add_period(p, n)) : {1n+_ == 1n+1n+Nat.div(n, 1n+p) : Nat}
  {==}

law mod_add_2:
  for +n: Nat
  {Nat.mod(Nat.add(2n, n), 2n) == Nat.mod(n, 2n) : Nat}
def mod_add_2(n):
  divmod_snd_d(n, 1n, 0n, 0n)

law mod_add_7:
  for +n: Nat
  {Nat.mod(Nat.add(n, 7n), 7n) == Nat.mod(n, 7n) : Nat}
def mod_add_7(n):
  %Equal.sym(Nat, Nat.add(n, 7n), Nat.add(7n, n), add_comm(n, 7n)) : {Nat.mod(_, 7n) == Nat.mod(n, 7n) : Nat}
  divmod_snd_d(n, 6n, 0n, 0n)

def bit_set_ge_period.reduce(
  +p: Nat, +n: Nat,
  hz: {Nat.div(n, 1n+p) == 0n : Nat},
  h: {Nat.is_eq(Nat.mod(Nat.div(n, 1n+p), 2n), 1n) == True{} : Bool}
) -> {False{} == True{} : Bool}:
  %hz : {Nat.is_eq(Nat.mod(_, 2n), 1n) == True{} : Bool}
  h

def bit_set_ge_period.clash(
  +p: Nat, +n: Nat,
  hz: {Nat.div(n, 1n+p) == 0n : Nat},
  h: {Nat.is_eq(Nat.mod(Nat.div(n, 1n+p), 2n), 1n) == True{} : Bool}
) -> {Nat.is_le(1n+p, n) == True{} : Bool}:
  Empty.absurd({Nat.is_le(1n+p, n) == True{} : Bool}, clash_ft(bit_set_ge_period.reduce(p, n, hz, h)))

def bit_set_ge_period.case(
  le: Bool, +p: Nat, +n: Nat,
  e: {Nat.is_le(1n+p, n) == le : Bool},
  h: {Nat.is_eq(Nat.mod(Nat.div(n, 1n+p), 2n), 1n) == True{} : Bool}
) -> {Nat.is_le(1n+p, n) == True{} : Bool}:
  match le:
    case True{}:
      e
    case False{}:
      bit_set_ge_period.clash(p, n, divmod_lt_fst(n, p, 0n, 0n, lt_to_le_succ(n, 1n+p, le_false_to_lt(1n+p, n, e))), h)

law bit_set_ge_period:
  for +p: Nat
  for +n: Nat
  for h: {Nat.is_eq(Nat.mod(Nat.div(n, 1n+p), 2n), 1n) == True{} : Bool}
  {Nat.is_le(1n+p, n) == True{} : Bool}
def bit_set_ge_period(p, n, h):
  bit_set_ge_period.case(Nat.is_le(1n+p, n), p, n, {==}, h)

def bit_set_add_mul_2p.step(
  +kp: Nat, +p: Nat, +r: Nat,
  hb: {Nat.is_eq(Nat.mod(Nat.div(Nat.add(Nat.add(Nat.add(1n+p, 1n+p), Nat.mul(kp, Nat.add(1n+p, 1n+p))), r), 1n+p), 2n), 1n) == True{} : Bool}
) -> {Nat.is_eq(Nat.mod(Nat.div(Nat.add(Nat.mul(kp, Nat.add(1n+p, 1n+p)), r), 1n+p), 2n), 1n) == True{} : Bool}:
  %mod_add_2(Nat.div(Nat.add(Nat.mul(kp, Nat.add(1n+p, 1n+p)), r), 1n+p)) : {Nat.is_eq(_, 1n) == True{} : Bool}
  %div_add_double_period(p, Nat.add(Nat.mul(kp, Nat.add(1n+p, 1n+p)), r)) : {Nat.is_eq(Nat.mod(_, 2n), 1n) == True{} : Bool}
  %add_assoc(Nat.add(1n+p, 1n+p), Nat.mul(kp, Nat.add(1n+p, 1n+p)), r) : {Nat.is_eq(Nat.mod(Nat.div(_, 1n+p), 2n), 1n) == True{} : Bool}
  hb

law bit_set_add_mul_2p:
  for +k: Nat
  for +p: Nat
  for +r: Nat
  for hb: {Nat.is_eq(Nat.mod(Nat.div(Nat.add(Nat.mul(k, Nat.add(1n+p, 1n+p)), r), 1n+p), 2n), 1n) == True{} : Bool}
  {Nat.is_eq(Nat.mod(Nat.div(r, 1n+p), 2n), 1n) == True{} : Bool}
def bit_set_add_mul_2p(k, p, r, hb):
  match k:
    case 0n:
      hb
    case 1n+kp:
      bit_set_add_mul_2p(kp, p, r, bit_set_add_mul_2p.step(kp, p, r, hb))

law bit_set_drop_2p_iter:
  for +k: Nat
  for +p: Nat
  for +n: Nat
  for hge: {Nat.is_le(Nat.mul(k, Nat.add(1n+p, 1n+p)), n) == True{} : Bool}
  for hb: {Nat.is_eq(Nat.mod(Nat.div(n, 1n+p), 2n), 1n) == True{} : Bool}
  {Nat.is_eq(Nat.mod(Nat.div(Nat.sub(n, Nat.mul(k, Nat.add(1n+p, 1n+p))), 1n+p), 2n), 1n) == True{} : Bool}
def bit_set_drop_2p_iter.aux(
  +k: Nat, +p: Nat, +n: Nat, +r: Nat,
  hadd: {Nat.add(Nat.mul(k, Nat.add(1n+p, 1n+p)), r) == n : Nat},
  hb: {Nat.is_eq(Nat.mod(Nat.div(n, 1n+p), 2n), 1n) == True{} : Bool}
) -> {Nat.is_eq(Nat.mod(Nat.div(r, 1n+p), 2n), 1n) == True{} : Bool}:
  bit_set_add_mul_2p(k, p, r,
    %Equal.sym(Nat, Nat.add(Nat.mul(k, Nat.add(1n+p, 1n+p)), r), n, hadd) : {Nat.is_eq(Nat.mod(Nat.div(_, 1n+p), 2n), 1n) == True{} : Bool}
    hb)

def bit_set_drop_2p_iter(k, p, n, hge, hb):
  bit_set_drop_2p_iter.aux(k, p, n, Nat.sub(n, Nat.mul(k, Nat.add(1n+p, 1n+p))),
    le_to_add(Nat.mul(k, Nat.add(1n+p, 1n+p)), n, hge), hb)

law bit_step_down:
  for +acc: Nat
  for +k: Nat
  for +p: Nat
  for +m: Nat
  for +hacc: {Nat.is_le(acc, m) == True{} : Bool}
  for +heq: {acc == Nat.mul(k, Nat.add(1n+p, 1n+p)) : Nat}
  for hb: {Nat.is_eq(Nat.mod(Nat.div(m, 1n+p), 2n), 1n) == True{} : Bool}
  {Nat.is_le(Nat.add(acc, 1n+p), m) == True{} : Bool}
def bit_step_down.ge(
  +acc: Nat, +k: Nat, +p: Nat, +m: Nat,
  hacc: {Nat.is_le(acc, m) == True{} : Bool},
  heq: {acc == Nat.mul(k, Nat.add(1n+p, 1n+p)) : Nat}
) -> {Nat.is_le(Nat.mul(k, Nat.add(1n+p, 1n+p)), m) == True{} : Bool}:
  %heq : {Nat.is_le(_, m) == True{} : Bool}
  hacc

def bit_step_down.rb(
  +acc: Nat, +k: Nat, +p: Nat, +m: Nat,
  hge_mul: {Nat.is_le(Nat.mul(k, Nat.add(1n+p, 1n+p)), m) == True{} : Bool},
  heq: {acc == Nat.mul(k, Nat.add(1n+p, 1n+p)) : Nat},
  hb: {Nat.is_eq(Nat.mod(Nat.div(m, 1n+p), 2n), 1n) == True{} : Bool}
) -> {Nat.is_eq(Nat.mod(Nat.div(Nat.sub(m, acc), 1n+p), 2n), 1n) == True{} : Bool}:
  %Equal.sym(Nat, acc, Nat.mul(k, Nat.add(1n+p, 1n+p)), heq) : {Nat.is_eq(Nat.mod(Nat.div(Nat.sub(m, _), 1n+p), 2n), 1n) == True{} : Bool}
  bit_set_drop_2p_iter(k, p, m, hge_mul, hb)

def bit_step_down(acc, k, p, m, hacc, heq, hb):
  %le_to_add(acc, m, hacc) : {Nat.is_le(Nat.add(acc, 1n+p), _) == True{} : Bool}
  le_mono_add_l(acc, 1n+p, Nat.sub(m, acc),
    bit_set_ge_period(p, Nat.sub(m, acc),
      bit_step_down.rb(acc, k, p, m, bit_step_down.ge(acc, k, p, m, hacc, heq), heq, hb)))

# ---- Spec helper alignments ----

law spec_pow2_eq:
  for +d: Nat
  {K.pow2_dow(d) == L.spec_pow2(d) : Nat}
def spec_pow2_eq(d):
  match d:
    case 0n: {==}
    case 1n: {==}
    case 2n: {==}
    case 3n: {==}
    case 4n: {==}
    case 5n: {==}
    case 6n: {==}
    case 1n+1n+1n+1n+1n+1n+1n+_: {==}

law mask_day_off_eq:
  for +m: Nat
  for +d: Nat
  {K.mask_day_off(m, d) == L.spec_mask_bit(m, d) : Bool}
def mask_day_off_eq(m, d):
  %Equal.sym(Nat, K.pow2_dow(d), L.spec_pow2(d), spec_pow2_eq(d)) : {Nat.is_eq(Nat.mod(Nat.div(m, _), 2n), 1n) == L.spec_mask_bit(m, d) : Bool}
  {==}

law is_holiday_go_eq:
  for +hs: List<&2, Nat>
  for +d: Nat
  for +found: Bool
  {K.is_holiday_go(hs, d, found) == Bool.or(found, L.spec_mem(d, hs)) : Bool}
def is_holiday_go_eq(hs, d, found):
  match hs:
    case Nil{}:
      Equal.sym(Bool, Bool.or(found, False{}), found, or_false_r(found))
    case Con{h, rest}:
      %Equal.sym(Bool, K.is_holiday_go(rest, d, Bool.or(found, Nat.is_eq(d, h))), Bool.or(Bool.or(found, Nat.is_eq(d, h)), L.spec_mem(d, rest)), is_holiday_go_eq(rest, d, Bool.or(found, Nat.is_eq(d, h)))) : {_ == Bool.or(found, Bool.or(Nat.is_eq(d, h), L.spec_mem(d, rest))) : Bool}
      or_assoc(found, Nat.is_eq(d, h), L.spec_mem(d, rest))

law is_working_day_if_eq:
  for +off: Bool
  for +s: Nat
  for +hs: List<&2, Nat>
  {K.is_working_day_if(off, s, hs) == Bool.and(Bool.not(off), Bool.not(L.spec_mem(s, hs))) : Bool}
def is_working_day_if_eq(off, s, hs):
  match off:
    case True{}:
      {==}
    case False{}:
      Equal.cong(Bool, Bool, b => Bool.not(b), K.is_holiday_go(hs, s, False{}), L.spec_mem(s, hs), is_holiday_go_eq(hs, s, False{}))

# ---- 1. Weekend code decoding & legality ----

def L.decode_weekend_code_spec(code):
  match code:
    case 0n: {==}
    case 1n: {==}
    case 2n: {==}
    case 3n: {==}
    case 4n: {==}
    case 5n: {==}
    case 6n: {==}
    case 7n: {==}
    case 8n: {==}
    case 9n: {==}
    case 10n: {==}
    case 11n: {==}
    case 12n: {==}
    case 13n: {==}
    case 14n: {==}
    case 15n: {==}
    case 16n: {==}
    case 17n: {==}
    case 18n: {==}
    case 1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+_: {==}

def L.decode_code_1(): {==}
def L.decode_code_2(): {==}
def L.decode_code_3(): {==}
def L.decode_code_4(): {==}
def L.decode_code_5(): {==}
def L.decode_code_6(): {==}
def L.decode_code_7(): {==}
def L.decode_code_11(): {==}
def L.decode_code_12(): {==}
def L.decode_code_13(): {==}
def L.decode_code_14(): {==}
def L.decode_code_15(): {==}
def L.decode_code_16(): {==}
def L.decode_code_17(): {==}
def L.decode_code_invalid_0(): {==}
def L.decode_code_invalid_8(): {==}
def L.decode_code_invalid_9(): {==}
def L.decode_code_invalid_10(): {==}
def L.decode_code_invalid_18(k): {==}

law code_some_legal:
  for +m: Nat
  for +exp: Nat
  for h: {Some{exp} == Some{m} : Maybe<&2, Nat>}
  for ok: {K.is_legal_mask(exp) == True{} : Bool}
  {K.is_legal_mask(m) == True{} : Bool}
def code_some_legal(m, exp, h, ok):
  %some_inj(Nat, exp, m, h) : {K.is_legal_mask(_) == True{} : Bool}
  ok

def L.decoded_code_is_legal(code, m, h):
  match code:
    case 0n: Empty.absurd({K.is_legal_mask(m) == True{} : Bool}, none_ne_some(Nat, m, h))
    case 1n: code_some_legal(m, 96n, h, {==})
    case 2n: code_some_legal(m, 65n, h, {==})
    case 3n: code_some_legal(m, 3n, h, {==})
    case 4n: code_some_legal(m, 6n, h, {==})
    case 5n: code_some_legal(m, 12n, h, {==})
    case 6n: code_some_legal(m, 24n, h, {==})
    case 7n: code_some_legal(m, 48n, h, {==})
    case 8n: Empty.absurd({K.is_legal_mask(m) == True{} : Bool}, none_ne_some(Nat, m, h))
    case 9n: Empty.absurd({K.is_legal_mask(m) == True{} : Bool}, none_ne_some(Nat, m, h))
    case 10n: Empty.absurd({K.is_legal_mask(m) == True{} : Bool}, none_ne_some(Nat, m, h))
    case 11n: code_some_legal(m, 64n, h, {==})
    case 12n: code_some_legal(m, 1n, h, {==})
    case 13n: code_some_legal(m, 2n, h, {==})
    case 14n: code_some_legal(m, 4n, h, {==})
    case 15n: code_some_legal(m, 8n, h, {==})
    case 16n: code_some_legal(m, 16n, h, {==})
    case 17n: code_some_legal(m, 32n, h, {==})
    case 18n: Empty.absurd({K.is_legal_mask(m) == True{} : Bool}, none_ne_some(Nat, m, h))
    case 1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+1n+_:
      Empty.absurd({K.is_legal_mask(m) == True{} : Bool}, none_ne_some(Nat, m, h))

# ---- 2. Mask legality ----

def L.legal_mask_spec(mask): {==}
def L.legal_mask_0(): {==}
def L.legal_mask_96(): {==}
def L.legal_mask_126(): {==}
def L.legal_mask_rejects_127(): {==}
def L.legal_mask_rejects_128(k):
  match k:
    case 0n:
      {==}
    case 1n+_:
      {==}

def mask_tail_1(+m: Nat) -> Bool:
  Bool.or(Bool.not(L.spec_mask_bit(m, 1n)),
    Bool.or(Bool.not(L.spec_mask_bit(m, 2n)),
      Bool.or(Bool.not(L.spec_mask_bit(m, 3n)),
        Bool.or(Bool.not(L.spec_mask_bit(m, 4n)),
          Bool.or(Bool.not(L.spec_mask_bit(m, 5n)),
            Bool.not(L.spec_mask_bit(m, 6n)))))))

def mask_tail_2(+m: Nat) -> Bool:
  Bool.or(Bool.not(L.spec_mask_bit(m, 2n)),
    Bool.or(Bool.not(L.spec_mask_bit(m, 3n)),
      Bool.or(Bool.not(L.spec_mask_bit(m, 4n)),
        Bool.or(Bool.not(L.spec_mask_bit(m, 5n)),
          Bool.not(L.spec_mask_bit(m, 6n))))))

def mask_tail_3(+m: Nat) -> Bool:
  Bool.or(Bool.not(L.spec_mask_bit(m, 3n)),
    Bool.or(Bool.not(L.spec_mask_bit(m, 4n)),
      Bool.or(Bool.not(L.spec_mask_bit(m, 5n)),
        Bool.not(L.spec_mask_bit(m, 6n)))))

def mask_tail_4(+m: Nat) -> Bool:
  Bool.or(Bool.not(L.spec_mask_bit(m, 4n)),
    Bool.or(Bool.not(L.spec_mask_bit(m, 5n)),
      Bool.not(L.spec_mask_bit(m, 6n))))

def mask_tail_5(+m: Nat) -> Bool:
  Bool.or(Bool.not(L.spec_mask_bit(m, 5n)),
    Bool.not(L.spec_mask_bit(m, 6n)))

def legal_mask_has_open_day.ge127(
  +mask: Nat,
  +f0: {L.spec_mask_bit(mask, 0n) == True{} : Bool},
  +f1: {L.spec_mask_bit(mask, 1n) == True{} : Bool},
  +f2: {L.spec_mask_bit(mask, 2n) == True{} : Bool},
  +f3: {L.spec_mask_bit(mask, 3n) == True{} : Bool},
  +f4: {L.spec_mask_bit(mask, 4n) == True{} : Bool},
  +f5: {L.spec_mask_bit(mask, 5n) == True{} : Bool},
  +f6: {L.spec_mask_bit(mask, 6n) == True{} : Bool}
) -> {Nat.is_le(127n, mask) == True{} : Bool}:
  bit_step_down(126n, 63n, 0n, mask,
    bit_step_down(124n, 31n, 1n, mask,
      bit_step_down(120n, 15n, 3n, mask,
        bit_step_down(112n, 7n, 7n, mask,
          bit_step_down(96n, 3n, 15n, mask,
            bit_step_down(64n, 1n, 31n, mask,
              bit_step_down(0n, 0n, 63n, mask, le_zero(mask), {==}, f6),
              {==}, f5),
            {==}, f4),
          {==}, f3),
        {==}, f2),
      {==}, f1),
    {==}, f0)

def legal_mask_has_open_day.ft(
  +mask: Nat,
  hfalse: {Nat.is_lt(mask, 127n) == False{} : Bool},
  ok: {K.is_legal_mask(mask) == True{} : Bool}
) -> {False{} == True{} : Bool}:
  %hfalse : {_ == True{} : Bool}
  ok

def legal_mask_has_open_day.clash_steps(
  +mask: Nat,
  ok: {K.is_legal_mask(mask) == True{} : Bool},
  +open: {L.spec_has_open_day(mask) == False{} : Bool},
  +r1: {mask_tail_1(mask) == False{} : Bool},
  +r2: {mask_tail_2(mask) == False{} : Bool},
  +r3: {mask_tail_3(mask) == False{} : Bool},
  +r4: {mask_tail_4(mask) == False{} : Bool},
  +r5: {mask_tail_5(mask) == False{} : Bool}
) -> {L.spec_has_open_day(mask) == True{} : Bool}:
  Empty.absurd({L.spec_has_open_day(mask) == True{} : Bool},
    clash_ft(legal_mask_has_open_day.ft(mask,
      le_not_lt(127n, mask,
        legal_mask_has_open_day.ge127(mask,
          not_false_is_true(L.spec_mask_bit(mask, 0n), or_fst_false(Bool.not(L.spec_mask_bit(mask, 0n)), mask_tail_1(mask), open)),
          not_false_is_true(L.spec_mask_bit(mask, 1n), or_fst_false(Bool.not(L.spec_mask_bit(mask, 1n)), mask_tail_2(mask), r1)),
          not_false_is_true(L.spec_mask_bit(mask, 2n), or_fst_false(Bool.not(L.spec_mask_bit(mask, 2n)), mask_tail_3(mask), r2)),
          not_false_is_true(L.spec_mask_bit(mask, 3n), or_fst_false(Bool.not(L.spec_mask_bit(mask, 3n)), mask_tail_4(mask), r3)),
          not_false_is_true(L.spec_mask_bit(mask, 4n), or_fst_false(Bool.not(L.spec_mask_bit(mask, 4n)), mask_tail_5(mask), r4)),
          not_false_is_true(L.spec_mask_bit(mask, 5n), or_fst_false(Bool.not(L.spec_mask_bit(mask, 5n)), Bool.not(L.spec_mask_bit(mask, 6n)), r5)),
          not_false_is_true(L.spec_mask_bit(mask, 6n), or_snd_false(Bool.not(L.spec_mask_bit(mask, 5n)), Bool.not(L.spec_mask_bit(mask, 6n)), r5)))),
      ok)))

def legal_mask_has_open_day.clash_r4(
  +mask: Nat,
  ok: {K.is_legal_mask(mask) == True{} : Bool},
  +open: {L.spec_has_open_day(mask) == False{} : Bool},
  +r1: {mask_tail_1(mask) == False{} : Bool},
  +r2: {mask_tail_2(mask) == False{} : Bool},
  +r3: {mask_tail_3(mask) == False{} : Bool},
  +r4: {mask_tail_4(mask) == False{} : Bool}
) -> {L.spec_has_open_day(mask) == True{} : Bool}:
  legal_mask_has_open_day.clash_steps(mask, ok, open, r1, r2, r3, r4, or_snd_false(Bool.not(L.spec_mask_bit(mask, 4n)), mask_tail_5(mask), r4))

def legal_mask_has_open_day.clash_r3(
  +mask: Nat,
  ok: {K.is_legal_mask(mask) == True{} : Bool},
  +open: {L.spec_has_open_day(mask) == False{} : Bool},
  +r1: {mask_tail_1(mask) == False{} : Bool},
  +r2: {mask_tail_2(mask) == False{} : Bool},
  +r3: {mask_tail_3(mask) == False{} : Bool}
) -> {L.spec_has_open_day(mask) == True{} : Bool}:
  legal_mask_has_open_day.clash_r4(mask, ok, open, r1, r2, r3, or_snd_false(Bool.not(L.spec_mask_bit(mask, 3n)), mask_tail_4(mask), r3))

def legal_mask_has_open_day.clash_r2(
  +mask: Nat,
  ok: {K.is_legal_mask(mask) == True{} : Bool},
  +open: {L.spec_has_open_day(mask) == False{} : Bool},
  +r1: {mask_tail_1(mask) == False{} : Bool},
  +r2: {mask_tail_2(mask) == False{} : Bool}
) -> {L.spec_has_open_day(mask) == True{} : Bool}:
  legal_mask_has_open_day.clash_r3(mask, ok, open, r1, r2, or_snd_false(Bool.not(L.spec_mask_bit(mask, 2n)), mask_tail_3(mask), r2))

def legal_mask_has_open_day.clash_r1(
  +mask: Nat,
  ok: {K.is_legal_mask(mask) == True{} : Bool},
  +open: {L.spec_has_open_day(mask) == False{} : Bool},
  +r1: {mask_tail_1(mask) == False{} : Bool}
) -> {L.spec_has_open_day(mask) == True{} : Bool}:
  legal_mask_has_open_day.clash_r2(mask, ok, open, r1, or_snd_false(Bool.not(L.spec_mask_bit(mask, 1n)), mask_tail_2(mask), r1))

def legal_mask_has_open_day.clash(
  +mask: Nat,
  ok: {K.is_legal_mask(mask) == True{} : Bool},
  +open: {L.spec_has_open_day(mask) == False{} : Bool}
) -> {L.spec_has_open_day(mask) == True{} : Bool}:
  legal_mask_has_open_day.clash_r1(mask, ok, open, or_snd_false(Bool.not(L.spec_mask_bit(mask, 0n)), mask_tail_1(mask), open))

def legal_mask_has_open_day.case(
  open: Bool, +mask: Nat,
  e: {L.spec_has_open_day(mask) == open : Bool},
  ok: {K.is_legal_mask(mask) == True{} : Bool}
) -> {L.spec_has_open_day(mask) == True{} : Bool}:
  match open:
    case True{}:
      e
    case False{}:
      legal_mask_has_open_day.clash(mask, ok, e)

def L.legal_mask_has_open_day(mask, ok):
  legal_mask_has_open_day.case(L.spec_has_open_day(mask), mask, {==}, ok)

# ---- 3. Working day check ----

def L.working_day_spec(serial, mask, hs):
  %Equal.sym(Bool, K.mask_day_off(mask, K.iso_dow(serial)), L.spec_mask_bit(mask, K.iso_dow(serial)), mask_day_off_eq(mask, K.iso_dow(serial))) : {K.is_working_day_if(_, serial, hs) == L.spec_working(serial, mask, hs) : Bool}
  is_working_day_if_eq(L.spec_mask_bit(mask, L.spec_serial_dow(serial)), serial, hs)

def L.working_day_sat_sun_cycle(): {==}

def L.working_day_holiday_blocks(serial, mask, hs):
  %Equal.sym(Bool, K.is_working_day(serial, mask, serial <> hs), L.spec_working(serial, mask, serial <> hs), L.working_day_spec(serial, mask, serial <> hs)) : {_ == False{} : Bool}
  %Equal.sym(Bool, Nat.is_eq(serial, serial), True{}, nat_eq_refl(serial)) : {Bool.and(Bool.not(L.spec_mask_bit(mask, L.spec_serial_dow(serial))), Bool.not(Bool.or(_, L.spec_mem(serial, hs)))) == False{} : Bool}
  and_false_r(Bool.not(L.spec_mask_bit(mask, L.spec_serial_dow(serial))))

law all_off_mask_bit_helper:
  for +dow: Nat
  for +serial: Nat
  for +hs: List<&2, Nat>
  {Bool.and(Bool.not(L.spec_mask_bit(127n, dow)), Bool.not(L.spec_mem(serial, hs))) == False{} : Bool}
def all_off_mask_bit_helper(dow, serial, hs):
  match dow:
    case 0n: {==}
    case 1n: {==}
    case 2n: {==}
    case 3n: {==}
    case 4n: {==}
    case 5n: {==}
    case 6n: {==}
    case 1n+1n+1n+1n+1n+1n+1n+_: {==}

def L.working_day_all_off_mask(serial, hs):
  %Equal.sym(Bool, K.is_working_day(serial, 127n, hs), L.spec_working(serial, 127n, hs), L.working_day_spec(serial, 127n, hs)) : {_ == False{} : Bool}
  all_off_mask_bit_helper(L.spec_serial_dow(serial), serial, hs)

def L.working_day_dup_holiday(serial, mask, h, hs):
  %Equal.sym(Bool, K.is_working_day(serial, mask, h <> h <> hs), L.spec_working(serial, mask, h <> h <> hs), L.working_day_spec(serial, mask, h <> h <> hs)) : {_ == K.is_working_day(serial, mask, h <> hs) : Bool}
  %Equal.sym(Bool, K.is_working_day(serial, mask, h <> hs), L.spec_working(serial, mask, h <> hs), L.working_day_spec(serial, mask, h <> hs)) : {L.spec_working(serial, mask, h <> h <> hs) == _ : Bool}
  %Equal.sym(Bool, Bool.or(Nat.is_eq(serial, h), Bool.or(Nat.is_eq(serial, h), L.spec_mem(serial, hs))), Bool.or(Nat.is_eq(serial, h), L.spec_mem(serial, hs)), or_idem(Nat.is_eq(serial, h), L.spec_mem(serial, hs))) : {Bool.and(Bool.not(L.spec_mask_bit(mask, L.spec_serial_dow(serial))), Bool.not(_)) == L.spec_working(serial, mask, h <> hs) : Bool}
  {==}

def L.working_day_period_7(serial, mask):
  %Equal.sym(Bool, K.is_working_day(Nat.add(serial, 7n), mask, Nil{}), L.spec_working(Nat.add(serial, 7n), mask, Nil{}), L.working_day_spec(Nat.add(serial, 7n), mask, Nil{})) : {_ == K.is_working_day(serial, mask, Nil{}) : Bool}
  %Equal.sym(Bool, K.is_working_day(serial, mask, Nil{}), L.spec_working(serial, mask, Nil{}), L.working_day_spec(serial, mask, Nil{})) : {L.spec_working(Nat.add(serial, 7n), mask, Nil{}) == _ : Bool}
  %Equal.sym(Nat, Nat.add(Nat.add(serial, 7n), 5n), Nat.add(serial, Nat.add(7n, 5n)), add_assoc(serial, 7n, 5n)) : {Bool.and(Bool.not(L.spec_mask_bit(mask, Nat.mod(_, 7n))), True{}) == L.spec_working(serial, mask, Nil{}) : Bool}
  %Equal.sym(Nat, Nat.add(7n, 5n), Nat.add(5n, 7n), add_comm(7n, 5n)) : {Bool.and(Bool.not(L.spec_mask_bit(mask, Nat.mod(Nat.add(serial, _), 7n))), True{}) == L.spec_working(serial, mask, Nil{}) : Bool}
  %add_assoc(serial, 5n, 7n) : {Bool.and(Bool.not(L.spec_mask_bit(mask, Nat.mod(_, 7n))), True{}) == L.spec_working(serial, mask, Nil{}) : Bool}
  %Equal.sym(Nat, Nat.mod(Nat.add(Nat.add(serial, 5n), 7n), 7n), Nat.mod(Nat.add(serial, 5n), 7n), mod_add_7(Nat.add(serial, 5n))) : {Bool.and(Bool.not(L.spec_mask_bit(mask, _)), True{}) == L.spec_working(serial, mask, Nil{}) : Bool}
  {==}

# ---- 4. workday_step laws ----

def L.workday_illegal_mask_none(start, count, dir, mask, hs, bad):
  %Equal.sym(Bool, K.is_legal_mask(mask), False{}, le_not_lt(127n, mask, bad)) : {K.workday_step_if(_, start, count, dir, mask, hs) == None{} : Maybe<&2, Nat>}
  {==}

def workday_zero_identity.case(
  +fuel: Nat, +start: Nat, +dir: K.Dir, +mask: Nat, +hs: List<&2, Nat>
) -> {K.workday_step_go(fuel, 0n, dir, start, mask, hs) == Some{start} : Maybe<&2, Nat>}:
  match fuel:
    case 0n: {==}
    case 1n+_: {==}

def L.workday_zero_identity(start, dir, mask, hs, ok):
  %Equal.sym(Bool, K.is_legal_mask(mask), True{}, ok) : {K.workday_step_if(_, start, 0n, dir, mask, hs) == Some{start} : Maybe<&2, Nat>}
  workday_zero_identity.case(Nat.mul(7n, Nat.add(0n, K.list_len_go(hs, 0n))), start, dir, mask, hs)

law or_true_r_local:
  for +a: Bool
  {Bool.or(a, True{}) == True{} : Bool}
def or_true_r_local(a):
  match a:
    case True{}: {==}
    case False{}: {==}

def workday_go_step_hrem(
  w: Bool, +rp: Nat, +nxt: Nat, +mask: Nat, +hs: List<&2, Nat>,
  ew: {K.is_working_day(nxt, mask, hs) == w : Bool}
) -> {Bool.or(Nat.is_le(1n, K.dec_if_working(w, rp)), L.spec_working(nxt, mask, hs)) == True{} : Bool}:
  match w:
    case True{}:
      %L.working_day_spec(nxt, mask, hs) : {Bool.or(Nat.is_le(1n, rp), _) == True{} : Bool}
      %Equal.sym(Bool, K.is_working_day(nxt, mask, hs), True{}, ew) : {Bool.or(Nat.is_le(1n, rp), _) == True{} : Bool}
      or_true_r_local(Nat.is_le(1n, rp))
    case False{}:
      %Equal.sym(Nat, Nat.add(rp, 1n), 1n+rp, add_one_succ(rp)) : {Bool.or(Nat.is_le(1n, _), L.spec_working(nxt, mask, hs)) == True{} : Bool}
      %Equal.sym(Bool, Nat.is_le(0n, rp), True{}, le_zero(rp)) : {Bool.or(_, L.spec_working(nxt, mask, hs)) == True{} : Bool}
      {==}

law workday_go_result_working:
  for +fuel: Nat
  for +remaining: Nat
  for +dir: K.Dir
  for +cur: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for hrem: {Bool.or(Nat.is_le(1n, remaining), L.spec_working(cur, mask, hs)) == True{} : Bool}
  for h: {K.workday_step_go(fuel, remaining, dir, cur, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {L.spec_working(res, mask, hs) == True{} : Bool}
def workday_go_result_working(fuel, remaining, dir, cur, mask, hs, res, hrem, h):
  match fuel:
    case 0n:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {L.spec_working(_, mask, hs) == True{} : Bool}
          hrem
        case 1n+_:
          Empty.absurd({L.spec_working(res, mask, hs) == True{} : Bool}, none_ne_some(Nat, res, h))
    case 1n+fp:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {L.spec_working(_, mask, hs) == True{} : Bool}
          hrem
        case 1n+rp:
          match dir:
            case K.Forward{}:
              workday_go_result_working(
                fp,
                K.dec_if_working(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp),
                K.Forward{},
                Nat.add(cur, 1n),
                mask,
                hs,
                res,
                workday_go_step_hrem(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp, Nat.add(cur, 1n), mask, hs, {==}),
                h)
            case K.Backward{}:
              match cur:
                case 0n:
                  Empty.absurd({L.spec_working(res, mask, hs) == True{} : Bool}, none_ne_some(Nat, res, h))
                case 1n+cp:
                  workday_go_result_working(
                    fp,
                    K.dec_if_working(K.is_working_day(cp, mask, hs), rp),
                    K.Backward{},
                    cp,
                    mask,
                    hs,
                    res,
                    workday_go_step_hrem(K.is_working_day(cp, mask, hs), rp, cp, mask, hs, {==}),
                    h)

def workday_result_is_working.case(
  leg: Bool, +start: Nat, +c: Nat, +dir: K.Dir, +mask: Nat, +hs: List<&2, Nat>, +res: Nat,
  h: {K.workday_step_if(leg, start, 1n+c, dir, mask, hs) == Some{res} : Maybe<&2, Nat>}
) -> {L.spec_working(res, mask, hs) == True{} : Bool}:
  match leg:
    case False{}:
      Empty.absurd({L.spec_working(res, mask, hs) == True{} : Bool}, none_ne_some(Nat, res, h))
    case True{}:
      workday_go_result_working(Nat.mul(7n, Nat.add(1n+c, K.list_len_go(hs, 0n))), 1n+c, dir, start, mask, hs, res,
        Equal.cong(Bool, Bool, b => Bool.or(b, L.spec_working(start, mask, hs)), Nat.is_le(0n, c), True{}, le_zero(c)), h)

def L.workday_result_is_working(start, c, dir, mask, hs, res, h):
  workday_result_is_working.case(K.is_legal_mask(mask), start, c, dir, mask, hs, res, h)

law dec_if_working_ge:
  for +w: Bool
  for +cur: Nat
  for +rp: Nat
  {Nat.is_le(Nat.add(cur, 1n+rp), Nat.add(Nat.add(cur, 1n), K.dec_if_working(w, rp))) == True{} : Bool}
def dec_if_working_ge(w, cur, rp):
  match w:
    case True{}:
      %Equal.sym(Nat, Nat.add(cur, 1n), 1n+cur, add_one_succ(cur)) : {Nat.is_le(Nat.add(cur, 1n+rp), Nat.add(_, rp)) == True{} : Bool}
      %Equal.sym(Nat, Nat.add(cur, 1n+rp), 1n+Nat.add(cur, rp), add_succ(cur, rp)) : {Nat.is_le(_, 1n+Nat.add(cur, rp)) == True{} : Bool}
      le_refl(1n+Nat.add(cur, rp))
    case False{}:
      %Equal.sym(Nat, Nat.add(cur, 1n), 1n+cur, add_one_succ(cur)) : {Nat.is_le(Nat.add(cur, 1n+rp), Nat.add(_, Nat.add(rp, 1n))) == True{} : Bool}
      %Equal.sym(Nat, Nat.add(cur, 1n+rp), 1n+Nat.add(cur, rp), add_succ(cur, rp)) : {Nat.is_le(_, 1n+Nat.add(cur, Nat.add(rp, 1n))) == True{} : Bool}
      %Equal.sym(Nat, Nat.add(rp, 1n), 1n+rp, add_one_succ(rp)) : {Nat.is_le(1n+Nat.add(cur, rp), 1n+Nat.add(cur, _)) == True{} : Bool}
      %Equal.sym(Nat, Nat.add(cur, 1n+rp), 1n+Nat.add(cur, rp), add_succ(cur, rp)) : {Nat.is_le(1n+Nat.add(cur, rp), 1n+_) == True{} : Bool}
      le_step_r(1n+Nat.add(cur, rp), 1n+Nat.add(cur, rp), le_refl(1n+Nat.add(cur, rp)))

law workday_go_fwd_distance:
  for +fuel: Nat
  for +remaining: Nat
  for +cur: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for +h: {K.workday_step_go(fuel, remaining, K.Forward{}, cur, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {Nat.is_le(Nat.add(cur, remaining), res) == True{} : Bool}
def workday_go_fwd_distance(fuel, remaining, cur, mask, hs, res, h):
  match fuel:
    case 0n:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {Nat.is_le(Nat.add(cur, 0n), _) == True{} : Bool}
          %Equal.sym(Nat, Nat.add(cur, 0n), cur, add_zero(cur)) : {Nat.is_le(_, cur) == True{} : Bool}
          le_refl(cur)
        case 1n+_:
          Empty.absurd({Nat.is_le(Nat.add(cur, remaining), res) == True{} : Bool}, none_ne_some(Nat, res, h))
    case 1n+fp:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {Nat.is_le(Nat.add(cur, 0n), _) == True{} : Bool}
          %Equal.sym(Nat, Nat.add(cur, 0n), cur, add_zero(cur)) : {Nat.is_le(_, cur) == True{} : Bool}
          le_refl(cur)
        case 1n+rp:
          le_trans(
            Nat.add(cur, 1n+rp),
            Nat.add(Nat.add(cur, 1n), K.dec_if_working(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp)),
            res,
            dec_if_working_ge(K.is_working_day(Nat.add(cur, 1n), mask, hs), cur, rp),
            workday_go_fwd_distance(fp, K.dec_if_working(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp), Nat.add(cur, 1n), mask, hs, res, h))

def workday_forward_distance.case(
  leg: Bool, +start: Nat, +c: Nat, +mask: Nat, +hs: List<&2, Nat>, +res: Nat,
  h: {K.workday_step_if(leg, start, 1n+c, K.Forward{}, mask, hs) == Some{res} : Maybe<&2, Nat>}
) -> {Nat.is_le(Nat.add(start, 1n+c), res) == True{} : Bool}:
  match leg:
    case False{}:
      Empty.absurd({Nat.is_le(Nat.add(start, 1n+c), res) == True{} : Bool}, none_ne_some(Nat, res, h))
    case True{}:
      workday_go_fwd_distance(Nat.mul(7n, Nat.add(1n+c, K.list_len_go(hs, 0n))), 1n+c, start, mask, hs, res, h)

def L.workday_forward_distance(start, c, mask, hs, res, h):
  workday_forward_distance.case(K.is_legal_mask(mask), start, c, mask, hs, res, h)

def workday_go_bwd_step_dist.rw(
  +res: Nat, +rp: Nat, +cp: Nat,
  ih: {Nat.is_le(Nat.add(res, Nat.add(rp, 1n)), cp) == True{} : Bool}
) -> {Nat.is_le(Nat.add(res, 1n+rp), cp) == True{} : Bool}:
  %add_one_succ(rp) : {Nat.is_le(Nat.add(res, _), cp) == True{} : Bool}
  ih

def workday_go_bwd_step_dist.case(
  w: Bool, +fp: Nat, +rp: Nat, +cp: Nat, +mask: Nat, +hs: List<&2, Nat>, +res: Nat,
  ih: {Nat.is_le(Nat.add(res, K.dec_if_working(w, rp)), cp) == True{} : Bool}
) -> {Nat.is_le(Nat.add(res, 1n+rp), 1n+cp) == True{} : Bool}:
  match w:
    case True{}:
      %Equal.sym(Nat, Nat.add(res, 1n+rp), 1n+Nat.add(res, rp), add_succ(res, rp)) : {Nat.is_le(_, 1n+cp) == True{} : Bool}
      ih
    case False{}:
      %Equal.sym(Nat, Nat.add(res, 1n+rp), 1n+Nat.add(res, rp), add_succ(res, rp)) : {Nat.is_le(_, 1n+cp) == True{} : Bool}
      le_step_r_inv(res, rp, cp, workday_go_bwd_step_dist.rw(res, rp, cp, ih))

law workday_go_bwd_distance:
  for +fuel: Nat
  for +remaining: Nat
  for +cur: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for +h: {K.workday_step_go(fuel, remaining, K.Backward{}, cur, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {Nat.is_le(Nat.add(res, remaining), cur) == True{} : Bool}
def workday_go_bwd_distance(fuel, remaining, cur, mask, hs, res, h):
  match fuel:
    case 0n:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {Nat.is_le(Nat.add(_, 0n), cur) == True{} : Bool}
          %Equal.sym(Nat, Nat.add(cur, 0n), cur, add_zero(cur)) : {Nat.is_le(_, cur) == True{} : Bool}
          le_refl(cur)
        case 1n+_:
          Empty.absurd({Nat.is_le(Nat.add(res, remaining), cur) == True{} : Bool}, none_ne_some(Nat, res, h))
    case 1n+fp:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {Nat.is_le(Nat.add(_, 0n), cur) == True{} : Bool}
          %Equal.sym(Nat, Nat.add(cur, 0n), cur, add_zero(cur)) : {Nat.is_le(_, cur) == True{} : Bool}
          le_refl(cur)
        case 1n+rp:
          match cur:
            case 0n:
              Empty.absurd({Nat.is_le(Nat.add(res, 1n+rp), 0n) == True{} : Bool}, none_ne_some(Nat, res, h))
            case 1n+cp:
              workday_go_bwd_step_dist.case(K.is_working_day(cp, mask, hs), fp, rp, cp, mask, hs, res,
                workday_go_bwd_distance(fp, K.dec_if_working(K.is_working_day(cp, mask, hs), rp), cp, mask, hs, res, h))

def workday_backward_distance.case(
  leg: Bool, +start: Nat, +c: Nat, +mask: Nat, +hs: List<&2, Nat>, +res: Nat,
  h: {K.workday_step_if(leg, start, 1n+c, K.Backward{}, mask, hs) == Some{res} : Maybe<&2, Nat>}
) -> {Nat.is_le(Nat.add(res, 1n+c), start) == True{} : Bool}:
  match leg:
    case False{}:
      Empty.absurd({Nat.is_le(Nat.add(res, 1n+c), start) == True{} : Bool}, none_ne_some(Nat, res, h))
    case True{}:
      workday_go_bwd_distance(Nat.mul(7n, Nat.add(1n+c, K.list_len_go(hs, 0n))), 1n+c, start, mask, hs, res, h)

def L.workday_backward_distance(start, c, mask, hs, res, h):
  workday_backward_distance.case(K.is_legal_mask(mask), start, c, mask, hs, res, h)

law add_pick_dec_eq:
  for +w: Bool
  for +rp: Nat
  {Nat.add(Bool.pick(Nat, w, 1n, 0n), K.dec_if_working(w, rp)) == 1n+rp : Nat}
def add_pick_dec_eq(w, rp):
  match w:
    case True{}: {==}
    case False{}: add_one_succ(rp)

def workday_go_fwd_exact.step(
  +cur: Nat, +rp: Nat, +mask: Nat, +hs: List<&2, Nat>, +res: Nat,
  hsub: {Nat.sub(res, cur) == 1n+Nat.sub(res, 1n+cur) : Nat},
  ih: {L.spec_count_working(Nat.sub(res, Nat.add(cur, 1n)), Nat.add(Nat.add(cur, 1n), 1n), mask, hs) == K.dec_if_working(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp) : Nat}
) -> {L.spec_count_working(Nat.sub(res, cur), Nat.add(cur, 1n), mask, hs) == 1n+rp : Nat}:
  %Equal.sym(Nat, Nat.sub(res, cur), 1n+Nat.sub(res, 1n+cur), hsub) : {L.spec_count_working(_, Nat.add(cur, 1n), mask, hs) == 1n+rp : Nat}
  %add_one_succ(cur) : {Nat.add(Bool.pick(Nat, L.spec_working(Nat.add(cur, 1n), mask, hs), 1n, 0n), L.spec_count_working(Nat.sub(res, _), Nat.add(Nat.add(cur, 1n), 1n), mask, hs)) == 1n+rp : Nat}
  %Equal.sym(Nat, L.spec_count_working(Nat.sub(res, Nat.add(cur, 1n)), Nat.add(Nat.add(cur, 1n), 1n), mask, hs), K.dec_if_working(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp), ih) : {Nat.add(Bool.pick(Nat, L.spec_working(Nat.add(cur, 1n), mask, hs), 1n, 0n), _) == 1n+rp : Nat}
  %L.working_day_spec(Nat.add(cur, 1n), mask, hs) : {Nat.add(Bool.pick(Nat, _, 1n, 0n), K.dec_if_working(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp)) == 1n+rp : Nat}
  add_pick_dec_eq(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp)

law workday_go_fwd_exact:
  for +fuel: Nat
  for +remaining: Nat
  for +cur: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for +h: {K.workday_step_go(fuel, remaining, K.Forward{}, cur, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {L.spec_count_working(Nat.sub(res, cur), Nat.add(cur, 1n), mask, hs) == remaining : Nat}
def workday_go_fwd_exact(fuel, remaining, cur, mask, hs, res, h):
  match fuel:
    case 0n:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {L.spec_count_working(Nat.sub(_, cur), Nat.add(cur, 1n), mask, hs) == 0n : Nat}
          %Equal.sym(Nat, Nat.sub(cur, cur), 0n, sub_self(cur)) : {L.spec_count_working(_, Nat.add(cur, 1n), mask, hs) == 0n : Nat}
          {==}
        case 1n+_:
          Empty.absurd({L.spec_count_working(Nat.sub(res, cur), Nat.add(cur, 1n), mask, hs) == remaining : Nat}, none_ne_some(Nat, res, h))
    case 1n+fp:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {L.spec_count_working(Nat.sub(_, cur), Nat.add(cur, 1n), mask, hs) == 0n : Nat}
          %Equal.sym(Nat, Nat.sub(cur, cur), 0n, sub_self(cur)) : {L.spec_count_working(_, Nat.add(cur, 1n), mask, hs) == 0n : Nat}
          {==}
        case 1n+rp:
          workday_go_fwd_exact.step(cur, rp, mask, hs, res,
            lt_to_sub_succ(cur, res, le_add_succ_lt(cur, rp, res, workday_go_fwd_distance(1n+fp, 1n+rp, cur, mask, hs, res, h))),
            workday_go_fwd_exact(fp, K.dec_if_working(K.is_working_day(Nat.add(cur, 1n), mask, hs), rp), Nat.add(cur, 1n), mask, hs, res, h))

def workday_forward_exact.case(
  leg: Bool, +start: Nat, +c: Nat, +mask: Nat, +hs: List<&2, Nat>, +res: Nat,
  h: {K.workday_step_if(leg, start, 1n+c, K.Forward{}, mask, hs) == Some{res} : Maybe<&2, Nat>}
) -> {L.spec_count_working(Nat.sub(res, start), Nat.add(start, 1n), mask, hs) == 1n+c : Nat}:
  match leg:
    case False{}:
      Empty.absurd({L.spec_count_working(Nat.sub(res, start), Nat.add(start, 1n), mask, hs) == 1n+c : Nat}, none_ne_some(Nat, res, h))
    case True{}:
      workday_go_fwd_exact(Nat.mul(7n, Nat.add(1n+c, K.list_len_go(hs, 0n))), 1n+c, start, mask, hs, res, h)

def L.workday_forward_exact(start, c, mask, hs, res, h):
  workday_forward_exact.case(K.is_legal_mask(mask), start, c, mask, hs, res, h)

law spec_count_shift_index:
  for +start: Nat
  for +lp: Nat
  {Nat.add(Nat.add(start, 1n), lp) == Nat.add(start, 1n+lp) : Nat}
def spec_count_shift_index(start, lp):
  %Equal.sym(Nat, Nat.add(start, 1n), 1n+start, add_one_succ(start)) : {Nat.add(_, lp) == Nat.add(start, 1n+lp) : Nat}
  Equal.sym(Nat, Nat.add(start, 1n+lp), 1n+Nat.add(start, lp), add_succ(start, lp))

law spec_count_add_right:
  for +len: Nat
  for +start: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  {L.spec_count_working(Nat.add(len, 1n), start, mask, hs) == Nat.add(L.spec_count_working(len, start, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(start, len), mask, hs), 1n, 0n)) : Nat}
def spec_count_add_right(len, start, mask, hs):
  match len:
    case 0n:
      %Equal.sym(Nat, Nat.add(start, 0n), start, add_zero(start)) : {Nat.add(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n), 0n) == Bool.pick(Nat, L.spec_working(_, mask, hs), 1n, 0n) : Nat}
      add_zero(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n))
    case 1n+lp:
      %Equal.sym(Nat, L.spec_count_working(Nat.add(lp, 1n), Nat.add(start, 1n), mask, hs), Nat.add(L.spec_count_working(lp, Nat.add(start, 1n), mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(Nat.add(start, 1n), lp), mask, hs), 1n, 0n)), spec_count_add_right(lp, Nat.add(start, 1n), mask, hs)) : {Nat.add(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n), _) == Nat.add(Nat.add(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n), L.spec_count_working(lp, Nat.add(start, 1n), mask, hs)), Bool.pick(Nat, L.spec_working(Nat.add(start, 1n+lp), mask, hs), 1n, 0n)) : Nat}
      %Equal.sym(Nat, Nat.add(Nat.add(start, 1n), lp), Nat.add(start, 1n+lp), spec_count_shift_index(start, lp)) : {Nat.add(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n), Nat.add(L.spec_count_working(lp, Nat.add(start, 1n), mask, hs), Bool.pick(Nat, L.spec_working(_, mask, hs), 1n, 0n))) == Nat.add(Nat.add(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n), L.spec_count_working(lp, Nat.add(start, 1n), mask, hs)), Bool.pick(Nat, L.spec_working(Nat.add(start, 1n+lp), mask, hs), 1n, 0n)) : Nat}
      Equal.sym(Nat,
        Nat.add(Nat.add(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n), L.spec_count_working(lp, Nat.add(start, 1n), mask, hs)), Bool.pick(Nat, L.spec_working(Nat.add(start, 1n+lp), mask, hs), 1n, 0n)),
        Nat.add(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n), Nat.add(L.spec_count_working(lp, Nat.add(start, 1n), mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(start, 1n+lp), mask, hs), 1n, 0n))),
        add_assoc(Bool.pick(Nat, L.spec_working(start, mask, hs), 1n, 0n), L.spec_count_working(lp, Nat.add(start, 1n), mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(start, 1n+lp), mask, hs), 1n, 0n)))

def workday_go_bwd_exact.step(
  +cp: Nat, +rp: Nat, +mask: Nat, +hs: List<&2, Nat>, +res: Nat,
  +hle: {Nat.is_le(res, cp) == True{} : Bool},
  ih: {L.spec_count_working(Nat.sub(cp, res), res, mask, hs) == K.dec_if_working(K.is_working_day(cp, mask, hs), rp) : Nat}
) -> {L.spec_count_working(Nat.sub(1n+cp, res), res, mask, hs) == 1n+rp : Nat}:
  %add_one_succ(cp) : {L.spec_count_working(Nat.sub(_, res), res, mask, hs) == 1n+rp : Nat}
  %Equal.sym(Nat, Nat.sub(Nat.add(cp, 1n), res), 1n+Nat.sub(cp, res), le_sub_succ_left(res, cp, hle)) : {L.spec_count_working(_, res, mask, hs) == 1n+rp : Nat}
  %add_one_succ(Nat.sub(cp, res)) : {L.spec_count_working(_, res, mask, hs) == 1n+rp : Nat}
  %Equal.sym(Nat, L.spec_count_working(Nat.add(Nat.sub(cp, res), 1n), res, mask, hs), Nat.add(L.spec_count_working(Nat.sub(cp, res), res, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(res, Nat.sub(cp, res)), mask, hs), 1n, 0n)), spec_count_add_right(Nat.sub(cp, res), res, mask, hs)) : {_ == 1n+rp : Nat}
  %Equal.sym(Nat, Nat.add(res, Nat.sub(cp, res)), cp, le_to_add(res, cp, hle)) : {Nat.add(L.spec_count_working(Nat.sub(cp, res), res, mask, hs), Bool.pick(Nat, L.spec_working(_, mask, hs), 1n, 0n)) == 1n+rp : Nat}
  %Equal.sym(Nat, L.spec_count_working(Nat.sub(cp, res), res, mask, hs), K.dec_if_working(K.is_working_day(cp, mask, hs), rp), ih) : {Nat.add(_, Bool.pick(Nat, L.spec_working(cp, mask, hs), 1n, 0n)) == 1n+rp : Nat}
  %L.working_day_spec(cp, mask, hs) : {Nat.add(K.dec_if_working(K.is_working_day(cp, mask, hs), rp), Bool.pick(Nat, _, 1n, 0n)) == 1n+rp : Nat}
  %Equal.sym(Nat, Nat.add(K.dec_if_working(K.is_working_day(cp, mask, hs), rp), Bool.pick(Nat, K.is_working_day(cp, mask, hs), 1n, 0n)), Nat.add(Bool.pick(Nat, K.is_working_day(cp, mask, hs), 1n, 0n), K.dec_if_working(K.is_working_day(cp, mask, hs), rp)), add_comm(K.dec_if_working(K.is_working_day(cp, mask, hs), rp), Bool.pick(Nat, K.is_working_day(cp, mask, hs), 1n, 0n))) : {_ == 1n+rp : Nat}
  add_pick_dec_eq(K.is_working_day(cp, mask, hs), rp)

law workday_go_bwd_exact:
  for +fuel: Nat
  for +remaining: Nat
  for +cur: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for +h: {K.workday_step_go(fuel, remaining, K.Backward{}, cur, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {L.spec_count_working(Nat.sub(cur, res), res, mask, hs) == remaining : Nat}
def workday_go_bwd_exact(fuel, remaining, cur, mask, hs, res, h):
  match fuel:
    case 0n:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {L.spec_count_working(Nat.sub(cur, _), _, mask, hs) == 0n : Nat}
          %Equal.sym(Nat, Nat.sub(cur, cur), 0n, sub_self(cur)) : {L.spec_count_working(_, cur, mask, hs) == 0n : Nat}
          {==}
        case 1n+_:
          Empty.absurd({L.spec_count_working(Nat.sub(cur, res), res, mask, hs) == remaining : Nat}, none_ne_some(Nat, res, h))
    case 1n+fp:
      match remaining:
        case 0n:
          %some_inj(Nat, cur, res, h) : {L.spec_count_working(Nat.sub(cur, _), _, mask, hs) == 0n : Nat}
          %Equal.sym(Nat, Nat.sub(cur, cur), 0n, sub_self(cur)) : {L.spec_count_working(_, cur, mask, hs) == 0n : Nat}
          {==}
        case 1n+rp:
          match cur:
            case 0n:
              Empty.absurd({L.spec_count_working(Nat.sub(0n, res), res, mask, hs) == 1n+rp : Nat}, none_ne_some(Nat, res, h))
            case 1n+cp:
              workday_go_bwd_exact.step(cp, rp, mask, hs, res,
                le_bwd_step_le(res, rp, cp, workday_go_bwd_distance(1n+fp, 1n+rp, 1n+cp, mask, hs, res, h)),
                workday_go_bwd_exact(fp, K.dec_if_working(K.is_working_day(cp, mask, hs), rp), cp, mask, hs, res, h))

def workday_backward_exact.case(
  leg: Bool, +start: Nat, +c: Nat, +mask: Nat, +hs: List<&2, Nat>, +res: Nat,
  h: {K.workday_step_if(leg, start, 1n+c, K.Backward{}, mask, hs) == Some{res} : Maybe<&2, Nat>}
) -> {L.spec_count_working(Nat.sub(start, res), res, mask, hs) == 1n+c : Nat}:
  match leg:
    case False{}:
      Empty.absurd({L.spec_count_working(Nat.sub(start, res), res, mask, hs) == 1n+c : Nat}, none_ne_some(Nat, res, h))
    case True{}:
      workday_go_bwd_exact(Nat.mul(7n, Nat.add(1n+c, K.list_len_go(hs, 0n))), 1n+c, start, mask, hs, res, h)

def L.workday_backward_exact(start, c, mask, hs, res, h):
  workday_backward_exact.case(K.is_legal_mask(mask), start, c, mask, hs, res, h)

def L.workday_forward_skips_weekend(): {==}
def L.workday_backward_skips_weekend(): {==}
def L.workday_forward_skips_holiday(): {==}
def L.workday_forward_skips_holiday_full_week(): {==}
def L.workday_backward_underflow_sat(): {==}
def L.workday_backward_underflow_mon(): {==}
def L.workday_forward_from_weekend(): {==}

# ---- 5. networkdays_count laws ----

law inc_if_working_add:
  for +w: Bool
  for +acc: Nat
  {K.inc_if_working(w, acc) == Nat.add(acc, Bool.pick(Nat, w, 1n, 0n)) : Nat}
def inc_if_working_add(w, acc):
  match w:
    case True{}:
      {==}
    case False{}:
      Equal.sym(Nat, Nat.add(acc, 0n), acc, add_zero(acc))

law networkdays_go_eq:
  for +rem: Nat
  for +cur: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +acc: Nat
  {K.networkdays_go(rem, cur, mask, hs, acc) == Nat.add(acc, L.spec_count_working(rem, cur, mask, hs)) : Nat}
def networkdays_go_eq(rem, cur, mask, hs, acc):
  match rem:
    case 0n:
      Equal.sym(Nat, Nat.add(acc, 0n), acc, add_zero(acc))
    case 1n+rp:
      %Equal.sym(Nat, K.networkdays_go(rp, Nat.add(cur, 1n), mask, hs, K.inc_if_working(K.is_working_day(cur, mask, hs), acc)), Nat.add(K.inc_if_working(K.is_working_day(cur, mask, hs), acc), L.spec_count_working(rp, Nat.add(cur, 1n), mask, hs)), networkdays_go_eq(rp, Nat.add(cur, 1n), mask, hs, K.inc_if_working(K.is_working_day(cur, mask, hs), acc))) : {_ == Nat.add(acc, Nat.add(Bool.pick(Nat, L.spec_working(cur, mask, hs), 1n, 0n), L.spec_count_working(rp, Nat.add(cur, 1n), mask, hs))) : Nat}
      %Equal.sym(Nat, K.inc_if_working(K.is_working_day(cur, mask, hs), acc), K.inc_if_working(L.spec_working(cur, mask, hs), acc), Equal.cong(Bool, Nat, w => K.inc_if_working(w, acc), K.is_working_day(cur, mask, hs), L.spec_working(cur, mask, hs), L.working_day_spec(cur, mask, hs))) : {Nat.add(_, L.spec_count_working(rp, Nat.add(cur, 1n), mask, hs)) == Nat.add(acc, Nat.add(Bool.pick(Nat, L.spec_working(cur, mask, hs), 1n, 0n), L.spec_count_working(rp, Nat.add(cur, 1n), mask, hs))) : Nat}
      %Equal.sym(Nat, K.inc_if_working(L.spec_working(cur, mask, hs), acc), Nat.add(acc, Bool.pick(Nat, L.spec_working(cur, mask, hs), 1n, 0n)), inc_if_working_add(L.spec_working(cur, mask, hs), acc)) : {Nat.add(_, L.spec_count_working(rp, Nat.add(cur, 1n), mask, hs)) == Nat.add(acc, Nat.add(Bool.pick(Nat, L.spec_working(cur, mask, hs), 1n, 0n), L.spec_count_working(rp, Nat.add(cur, 1n), mask, hs))) : Nat}
      add_assoc(acc, Bool.pick(Nat, L.spec_working(cur, mask, hs), 1n, 0n), L.spec_count_working(rp, Nat.add(cur, 1n), mask, hs))

def L.networkdays_illegal_mask_none(a, b, mask, hs, bad):
  %Equal.sym(Bool, K.is_legal_mask(mask), False{}, le_not_lt(127n, mask, bad)) : {K.networkdays_if(_, a, b, mask, hs) == None{} : Maybe<&2, K.NetDays>}
  {==}

def L.networkdays_forward_spec(a, b, mask, hs, ok, le):
  %Equal.sym(Bool, K.is_legal_mask(mask), True{}, ok) : {K.networkdays_if(_, a, b, mask, hs) == Some{K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)}} : Maybe<&2, K.NetDays>}
  %Equal.sym(Bool, Nat.is_le(a, b), True{}, le) : {K.networkdays_dir(_, a, b, mask, hs) == Some{K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)}} : Maybe<&2, K.NetDays>}
  Equal.cong(Nat, Maybe<&2, K.NetDays>, c => Some{K.NetDays{False{}, c}},
    K.networkdays_go(Nat.add(Nat.sub(b, a), 1n), a, mask, hs, 0n),
    L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs),
    networkdays_go_eq(Nat.add(Nat.sub(b, a), 1n), a, mask, hs, 0n))

def L.networkdays_backward_spec(a, b, mask, hs, ok, gt):
  %Equal.sym(Bool, K.is_legal_mask(mask), True{}, ok) : {K.networkdays_if(_, a, b, mask, hs) == Some{K.NetDays{True{}, L.spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs)}} : Maybe<&2, K.NetDays>}
  %Equal.sym(Bool, Nat.is_le(a, b), False{}, lt_not_le(b, a, gt)) : {K.networkdays_dir(_, a, b, mask, hs) == Some{K.NetDays{True{}, L.spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs)}} : Maybe<&2, K.NetDays>}
  Equal.cong(Nat, Maybe<&2, K.NetDays>, c => Some{K.NetDays{True{}, c}},
    K.networkdays_go(Nat.add(Nat.sub(a, b), 1n), b, mask, hs, 0n),
    L.spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs),
    networkdays_go_eq(Nat.add(Nat.sub(a, b), 1n), b, mask, hs, 0n))

def networkdays_extract_eq.rw(
  +lhs: Maybe<&2, K.NetDays>, +x: K.NetDays, +y: K.NetDays,
  hf: {lhs == Some{x} : Maybe<&2, K.NetDays>},
  h: {lhs == Some{y} : Maybe<&2, K.NetDays>}
) -> {Some{x} == Some{y} : Maybe<&2, K.NetDays>}:
  %hf : {_ == Some{y} : Maybe<&2, K.NetDays>}
  h

def networkdays_extract_eq(
  +lhs: Maybe<&2, K.NetDays>, +x: K.NetDays, +y: K.NetDays,
  hf: {lhs == Some{x} : Maybe<&2, K.NetDays>},
  h: {lhs == Some{y} : Maybe<&2, K.NetDays>}
) -> {x == y : K.NetDays}:
  some_inj(K.NetDays, x, y, networkdays_extract_eq.rw(lhs, x, y, hf, h))

def networkdays_none_clash(
  +a: Nat, +b: Nat, +mask: Nat, +hs: List<&2, Nat>, +x: K.NetDays,
  eleg: {K.is_legal_mask(mask) == False{} : Bool},
  h: {K.networkdays_count(a, b, mask, hs) == Some{x} : Maybe<&2, K.NetDays>}
) -> {None{} == Some{x} : Maybe<&2, K.NetDays>}:
  %eleg : {K.networkdays_if(_, a, b, mask, hs) == Some{x} : Maybe<&2, K.NetDays>}
  h

def networkdays_symmetry.case(
  leg: Bool, +a: Nat, +b: Nat, +mask: Nat, +hs: List<&2, Nat>, +c: Nat,
  +eleg: {K.is_legal_mask(mask) == leg : Bool},
  +lt: {Nat.is_lt(a, b) == True{} : Bool},
  h: {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{False{}, c}} : Maybe<&2, K.NetDays>}
) -> {K.networkdays_count(b, a, mask, hs) == Some{K.NetDays{True{}, c}} : Maybe<&2, K.NetDays>}:
  match leg:
    case False{}:
      Empty.absurd({K.networkdays_count(b, a, mask, hs) == Some{K.NetDays{True{}, c}} : Maybe<&2, K.NetDays>},
        none_ne_some(K.NetDays, K.NetDays{False{}, c}, networkdays_none_clash(a, b, mask, hs, K.NetDays{False{}, c}, eleg, h)))
    case True{}:
      %Equal.cong(K.NetDays, Nat, nd_count,
        K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)},
        K.NetDays{False{}, c},
        networkdays_extract_eq(
          K.networkdays_count(a, b, mask, hs),
          K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)},
          K.NetDays{False{}, c},
          L.networkdays_forward_spec(a, b, mask, hs, eleg, lt_to_le(a, b, lt)),
          h))
      : {K.networkdays_count(b, a, mask, hs) == Some{K.NetDays{True{}, _}} : Maybe<&2, K.NetDays>}
      L.networkdays_backward_spec(b, a, mask, hs, eleg, lt)

def L.networkdays_symmetry(a, b, mask, hs, c, lt, h):
  networkdays_symmetry.case(K.is_legal_mask(mask), a, b, mask, hs, c, {==}, lt, h)

def spec_count_le_len.case(
  w: Bool, +lp: Nat, +start: Nat, +mask: Nat, +hs: List<&2, Nat>,
  ih: {Nat.is_le(L.spec_count_working(lp, Nat.add(start, 1n), mask, hs), lp) == True{} : Bool}
) -> {Nat.is_le(Nat.add(Bool.pick(Nat, w, 1n, 0n), L.spec_count_working(lp, Nat.add(start, 1n), mask, hs)), 1n+lp) == True{} : Bool}:
  match w:
    case True{}:
      ih
    case False{}:
      le_step_r(L.spec_count_working(lp, Nat.add(start, 1n), mask, hs), lp, ih)

law spec_count_le_len:
  for +len: Nat
  for +start: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  {Nat.is_le(L.spec_count_working(len, start, mask, hs), len) == True{} : Bool}
def spec_count_le_len(len, start, mask, hs):
  match len:
    case 0n:
      {==}
    case 1n+lp:
      spec_count_le_len.case(L.spec_working(start, mask, hs), lp, start, mask, hs, spec_count_le_len(lp, Nat.add(start, 1n), mask, hs))

def networkdays_bound.dir(
  le: Bool, +a: Nat, +b: Nat, +mask: Nat, +hs: List<&2, Nat>, +neg: Bool, +c: Nat,
  +eleg: {K.is_legal_mask(mask) == True{} : Bool},
  +ele: {Nat.is_le(a, b) == le : Bool},
  h: {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{neg, c}} : Maybe<&2, K.NetDays>}
) -> {Nat.is_le(c, Nat.add(L.spec_abs_diff(a, b), 1n)) == True{} : Bool}:
  match le:
    case True{}:
      %Equal.cong(K.NetDays, Nat, nd_count,
        K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)},
        K.NetDays{neg, c},
        networkdays_extract_eq(
          K.networkdays_count(a, b, mask, hs),
          K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)},
          K.NetDays{neg, c},
          L.networkdays_forward_spec(a, b, mask, hs, eleg, ele),
          h))
      : {Nat.is_le(_, Nat.add(L.spec_abs_diff(a, b), 1n)) == True{} : Bool}
      %Equal.sym(Bool, Nat.is_le(a, b), True{}, ele) : {Nat.is_le(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Nat.add(Bool.pick(Nat, _, Nat.sub(b, a), Nat.sub(a, b)), 1n)) == True{} : Bool}
      spec_count_le_len(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)
    case False{}:
      %Equal.cong(K.NetDays, Nat, nd_count,
        K.NetDays{True{}, L.spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs)},
        K.NetDays{neg, c},
        networkdays_extract_eq(
          K.networkdays_count(a, b, mask, hs),
          K.NetDays{True{}, L.spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs)},
          K.NetDays{neg, c},
          L.networkdays_backward_spec(a, b, mask, hs, eleg, le_false_to_lt(a, b, ele)),
          h))
      : {Nat.is_le(_, Nat.add(L.spec_abs_diff(a, b), 1n)) == True{} : Bool}
      %Equal.sym(Bool, Nat.is_le(a, b), False{}, ele) : {Nat.is_le(L.spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs), Nat.add(Bool.pick(Nat, _, Nat.sub(b, a), Nat.sub(a, b)), 1n)) == True{} : Bool}
      spec_count_le_len(Nat.add(Nat.sub(a, b), 1n), b, mask, hs)

def networkdays_bound.case(
  leg: Bool, +a: Nat, +b: Nat, +mask: Nat, +hs: List<&2, Nat>, +neg: Bool, +c: Nat,
  +eleg: {K.is_legal_mask(mask) == leg : Bool},
  h: {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{neg, c}} : Maybe<&2, K.NetDays>}
) -> {Nat.is_le(c, Nat.add(L.spec_abs_diff(a, b), 1n)) == True{} : Bool}:
  match leg:
    case False{}:
      Empty.absurd({Nat.is_le(c, Nat.add(L.spec_abs_diff(a, b), 1n)) == True{} : Bool},
        none_ne_some(K.NetDays, K.NetDays{neg, c}, networkdays_none_clash(a, b, mask, hs, K.NetDays{neg, c}, eleg, h)))
    case True{}:
      networkdays_bound.dir(Nat.is_le(a, b), a, b, mask, hs, neg, c, eleg, {==}, h)

def L.networkdays_bound(a, b, mask, hs, neg, c, h):
  networkdays_bound.case(K.is_legal_mask(mask), a, b, mask, hs, neg, c, {==}, h)

def L.networkdays_same_day(a, mask, hs, ok):
  %Equal.sym(Maybe<&2, K.NetDays>, K.networkdays_count(a, a, mask, hs), Some{K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(a, a), 1n), a, mask, hs)}}, L.networkdays_forward_spec(a, a, mask, hs, ok, le_refl(a))) : {_ == Some{K.NetDays{False{}, Bool.pick(Nat, L.spec_working(a, mask, hs), 1n, 0n)}} : Maybe<&2, K.NetDays>}
  %Equal.sym(Nat, Nat.sub(a, a), 0n, sub_self(a)) : {Some{K.NetDays{False{}, L.spec_count_working(Nat.add(_, 1n), a, mask, hs)}} == Some{K.NetDays{False{}, Bool.pick(Nat, L.spec_working(a, mask, hs), 1n, 0n)}} : Maybe<&2, K.NetDays>}
  Equal.cong(Nat, Maybe<&2, K.NetDays>, c => Some{K.NetDays{False{}, c}},
    Nat.add(Bool.pick(Nat, L.spec_working(a, mask, hs), 1n, 0n), 0n),
    Bool.pick(Nat, L.spec_working(a, mask, hs), 1n, 0n),
    add_zero(Bool.pick(Nat, L.spec_working(a, mask, hs), 1n, 0n)))

def networkdays_dir_flag.dir(
  le: Bool, +a: Nat, +b: Nat, +mask: Nat, +hs: List<&2, Nat>, +neg: Bool, +c: Nat,
  +eleg: {K.is_legal_mask(mask) == True{} : Bool},
  +ele: {Nat.is_le(a, b) == le : Bool},
  h: {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{neg, c}} : Maybe<&2, K.NetDays>}
) -> {neg == L.spec_netdays_dir(a, b) : Bool}:
  match le:
    case True{}:
      %Equal.cong(K.NetDays, Bool, nd_neg,
        K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)},
        K.NetDays{neg, c},
        networkdays_extract_eq(
          K.networkdays_count(a, b, mask, hs),
          K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)},
          K.NetDays{neg, c},
          L.networkdays_forward_spec(a, b, mask, hs, eleg, ele),
          h))
      : {_ == L.spec_netdays_dir(a, b) : Bool}
      Equal.sym(Bool, Nat.is_lt(b, a), False{}, le_not_lt(a, b, ele))
    case False{}:
      %Equal.cong(K.NetDays, Bool, nd_neg,
        K.NetDays{True{}, L.spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs)},
        K.NetDays{neg, c},
        networkdays_extract_eq(
          K.networkdays_count(a, b, mask, hs),
          K.NetDays{True{}, L.spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs)},
          K.NetDays{neg, c},
          L.networkdays_backward_spec(a, b, mask, hs, eleg, le_false_to_lt(a, b, ele)),
          h))
      : {_ == L.spec_netdays_dir(a, b) : Bool}
      Equal.sym(Bool, Nat.is_lt(b, a), True{}, le_false_to_lt(a, b, ele))

def networkdays_dir_flag.case(
  leg: Bool, +a: Nat, +b: Nat, +mask: Nat, +hs: List<&2, Nat>, +neg: Bool, +c: Nat,
  +eleg: {K.is_legal_mask(mask) == leg : Bool},
  h: {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{neg, c}} : Maybe<&2, K.NetDays>}
) -> {neg == L.spec_netdays_dir(a, b) : Bool}:
  match leg:
    case False{}:
      Empty.absurd({neg == L.spec_netdays_dir(a, b) : Bool},
        none_ne_some(K.NetDays, K.NetDays{neg, c}, networkdays_none_clash(a, b, mask, hs, K.NetDays{neg, c}, eleg, h)))
    case True{}:
      networkdays_dir_flag.dir(Nat.is_le(a, b), a, b, mask, hs, neg, c, eleg, {==}, h)

def L.networkdays_dir_flag(a, b, mask, hs, neg, c, h):
  networkdays_dir_flag.case(K.is_legal_mask(mask), a, b, mask, hs, neg, c, {==}, h)

def L.networkdays_add_right(a, b, mask, hs, ok, le):
  %Equal.sym(Maybe<&2, K.NetDays>, K.networkdays_count(a, Nat.add(b, 1n), mask, hs), Some{K.NetDays{False{}, L.spec_count_working(Nat.add(Nat.sub(Nat.add(b, 1n), a), 1n), a, mask, hs)}}, L.networkdays_forward_spec(a, Nat.add(b, 1n), mask, hs, ok, le_add_succ_r(a, b, le)))
  : {_ == Some{K.NetDays{False{}, Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(b, 1n), mask, hs), 1n, 0n))}} : Maybe<&2, K.NetDays>}
  %Equal.sym(Nat, Nat.sub(Nat.add(b, 1n), a), 1n+Nat.sub(b, a), le_sub_succ_left(a, b, le))
  : {Some{K.NetDays{False{}, L.spec_count_working(Nat.add(_, 1n), a, mask, hs)}} == Some{K.NetDays{False{}, Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(b, 1n), mask, hs), 1n, 0n))}} : Maybe<&2, K.NetDays>}
  %add_one_succ(Nat.sub(b, a))
  : {Some{K.NetDays{False{}, L.spec_count_working(Nat.add(_, 1n), a, mask, hs)}} == Some{K.NetDays{False{}, Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(b, 1n), mask, hs), 1n, 0n))}} : Maybe<&2, K.NetDays>}
  %Equal.sym(Nat, L.spec_count_working(Nat.add(Nat.add(Nat.sub(b, a), 1n), 1n), a, mask, hs), Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(a, Nat.add(Nat.sub(b, a), 1n)), mask, hs), 1n, 0n)), spec_count_add_right(Nat.add(Nat.sub(b, a), 1n), a, mask, hs))
  : {Some{K.NetDays{False{}, _}} == Some{K.NetDays{False{}, Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(b, 1n), mask, hs), 1n, 0n))}} : Maybe<&2, K.NetDays>}
  %add_assoc(a, Nat.sub(b, a), 1n)
  : {Some{K.NetDays{False{}, Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(_, mask, hs), 1n, 0n))}} == Some{K.NetDays{False{}, Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(b, 1n), mask, hs), 1n, 0n))}} : Maybe<&2, K.NetDays>}
  %Equal.sym(Nat, Nat.add(a, Nat.sub(b, a)), b, le_to_add(a, b, le))
  : {Some{K.NetDays{False{}, Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(_, 1n), mask, hs), 1n, 0n))}} == Some{K.NetDays{False{}, Nat.add(L.spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, L.spec_working(Nat.add(b, 1n), mask, hs), 1n, 0n))}} : Maybe<&2, K.NetDays>}
  {==}

def L.networkdays_week_sat_sun(): {==}
def L.networkdays_reversed_week(): {==}
def L.networkdays_with_holiday(): {==}
def L.networkdays_same_day_weekend(): {==}
def L.networkdays_same_day_working(): {==}
