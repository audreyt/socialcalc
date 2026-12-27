import Base

# None represents nat_chk's throw. Keep the width symbolic: 2^48 is not
# a Bend 2.0.41 Nat literal. Instantiate m = 2^47 - 1 outside the checker.
def check(ok: Bool, n: Nat) -> Maybe<&2, Nat>:
  match ok:
    case True{}: Some{n}
    case False{}: None{}

def checked(limit: Nat, +n: Nat) -> Maybe<&2, Nat>:
  check(Nat.is_le(n, limit), n)

def reject_true(b: Bool) -> Type:
  match b:
    case True{}: Empty
    case False{}: Unit

def absurd(h: {False{} == True{} : Bool}) -> Empty:
  %h : reject_true(_)
  Unit{}

def eliminate(-P: Type, e: Empty) -> P:
  match e:

def grow(a: Nat, b: Nat, h: {Nat.is_le(a, b) == True{} : Bool}) ->
    {Nat.is_le(a, 1n+b) == True{} : Bool}:
  match a b:
    case 0n _: {==}
    case 1n+p 0n: eliminate({Nat.is_le(1n+p, 1n) == True{} : Bool}, absurd(h))
    case 1n+p 1n+q: grow(p, q, h)

def prefix(+n: Nat, +b: Nat, +d: Nat, h: {Nat.is_le(b, d) == True{} : Bool}) ->
    {Nat.is_le(b, Nat.add(n, d)) == True{} : Bool}:
  match n:
    case 0n: h
    case 1n+p: grow(b, Nat.add(p, d), prefix(p, b, d, h))

def mono(a: Nat, c: Nat, b: Nat, d: Nat,
         ac: {Nat.is_le(a, c) == True{} : Bool}, bd: {Nat.is_le(b, d) == True{} : Bool}) ->
    {Nat.is_le(Nat.add(a, b), Nat.add(c, d)) == True{} : Bool}:
  match a c:
    case 0n n: prefix(n, b, d, bd)
    case 1n+p 0n:
      eliminate({Nat.is_le(Nat.add(1n+p, b), d) == True{} : Bool}, absurd(ac))
    case 1n+p 1n+q: mono(p, q, b, d, ac, bd)

law checked_sum:
  for +m: Nat
  for +x: Nat
  for +y: Nat
  for hx: {Nat.is_le(x, m) == True{} : Bool}
  for hy: {Nat.is_le(y, m) == True{} : Bool}
  {checked(1n+Nat.add(m, m), Nat.add(x, y)) == Some{Nat.add(x, y)} : Maybe<&2, Nat>}
def checked_sum(m, x, y, hx, hy):
  ok = grow(Nat.add(x, y), Nat.add(m, m), mono(x, m, y, m, hx, hy))
  %ok : {checked(1n+Nat.add(m, m), Nat.add(x, y)) == check(_, Nat.add(x, y)) : Maybe<&2, Nat>}
  {==}

law throws:
  for limit: Nat
  for n: Nat
  for over: {Nat.is_le(n, limit) == False{} : Bool}
  {checked(limit, n) == None{} : Maybe<&2, Nat>}
def throws(limit, n, over):
  %over : {checked(limit, n) == check(_, n) : Maybe<&2, Nat>}
  {==}
