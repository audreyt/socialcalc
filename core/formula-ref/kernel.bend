import Base

# SocialCalc formula reference rewriting kernel.
# Decides what happens to each token on insert/delete (adjust), copy/fill/sort
# (offset), and cell move (replace). All list loops are tail recursive.

type Tok is Data:
  Cell{acol: Bool, col: Nat, arow: Bool, row: Nat}
  Bang{}
  Colon{}
  Sign{}
  Other{}
  Dead{}

type Edit is Data:
  Same{}
  Insert{at: Nat, by: Nat}
  Remove{at: Nat, by: Nat}

type Shift is Data:
  Up{by: Nat}
  Down{by: Nat}

type Band is Data:
  Band{left: Nat, right: Nat, top: Nat, bottom: Nat}

type Spot is Data:
  Spot{col: Nat, row: Nat}

type Ref is Data:
  Ref{tok: Tok, to: Maybe<&2, Spot>}

# Grid bounds: columns 1..702 (A..ZZ), rows 1 and up.
def in_grid(+col: Nat, row: Nat) -> Bool:
  Bool.and(Nat.is_le(1n, col), Bool.and(Nat.is_le(col, 702n), Nat.is_le(1n, row)))

def grid_cell.if(ok: Bool, acol: Bool, col: Nat, arow: Bool, row: Nat) -> Tok:
  match ok:
    case True{}:
      Cell{acol, col, arow, row}
    case False{}:
      Dead{}

def grid_cell(acol: Bool, +col: Nat, arow: Bool, +row: Nat) -> Tok:
  grid_cell.if(in_grid(col, row), acol, col, arow, row)

# "!" starts sheet qualification, ":" keeps it, any other operator ends it.
def next_q(t: Tok, q: Bool) -> Bool:
  match t:
    case Bang{}:
      True{}
    case Sign{}:
      False{}
    case _:
      q

# ---- adjust (insert / delete) ----

def insert_axis.if(front: Bool, n: Nat, by: Nat) -> Nat:
  match front:
    case True{}:
      n
    case False{}:
      Nat.add(by, n)

def insert_axis(+n: Nat, at: Nat, by: Nat) -> Nat:
  insert_axis.if(Nat.is_lt(n, at), n, by)

def remove_axis.past(inside: Bool, n: Nat, by: Nat) -> Maybe<&2, Nat>:
  match inside:
    case True{}:
      None{}
    case False{}:
      Some{Nat.sub(n, by)}

def remove_axis.if(front: Bool, +n: Nat, at: Nat, +by: Nat) -> Maybe<&2, Nat>:
  match front:
    case True{}:
      Some{n}
    case False{}:
      remove_axis.past(Nat.is_lt(n, Nat.add(by, at)), n, by)

def remove_axis(+n: Nat, +at: Nat, +by: Nat) -> Maybe<&2, Nat>:
  remove_axis.if(Nat.is_lt(n, at), n, at, by)

def edit_axis(e: Edit, n: Nat) -> Maybe<&2, Nat>:
  match e:
    case Same{}:
      Some{n}
    case Insert{at, by}:
      Some{insert_axis(n, at, by)}
    case Remove{at, by}:
      remove_axis(n, at, by)

def adjust_pair(mc: Maybe<&2, Nat>, mr: Maybe<&2, Nat>, acol: Bool, arow: Bool) -> Tok:
  match mc mr:
    case Some{col} Some{row}:
      grid_cell(acol, col, arow, row)
    case _ _:
      Dead{}

def adjust_cell(q: Bool, acol: Bool, col: Nat, arow: Bool, row: Nat, cols: Edit, rows: Edit) -> Tok:
  match q:
    case True{}:
      grid_cell(acol, col, arow, row)
    case False{}:
      adjust_pair(edit_axis(cols, col), edit_axis(rows, row), acol, arow)

def adjust_tok(q: Bool, t: Tok, cols: Edit, rows: Edit) -> Tok:
  match t:
    case Cell{acol, col, arow, row}:
      adjust_cell(q, acol, col, arow, row, cols, rows)
    case other:
      other

def adjust.go(ts: List<&2, Tok>, +q: Bool, +cols: Edit, +rows: Edit, acc: List<&2, Tok>) -> List<&2, Tok>:
  match ts:
    case Nil{}:
      List.reverse(&2, Tok, acc)
    case Con{+t, rest}:
      adjust.go(rest, next_q(t, q), cols, rows, adjust_tok(q, t, cols, rows) <> acc)

def adjust(ts: List<&2, Tok>, +cols: Edit, +rows: Edit) -> List<&2, Tok>:
  adjust.go(ts, False{}, cols, rows, Nil{})

# ---- offset (copy / fill / sort) ----

def in_band(b: Band, +col: Nat, +row: Nat) -> Bool:
  match b:
    case Band{left, right, top, bottom}:
      Bool.and(Nat.is_le(left, col),
        Bool.and(Nat.is_le(col, right),
          Bool.and(Nat.is_le(top, row), Nat.is_le(row, bottom))))

def shift_nat(s: Shift, n: Nat) -> Nat:
  match s:
    case Up{by}:
      Nat.add(by, n)
    case Down{by}:
      Nat.sub(n, by)

def shift_leg(locked: Bool, s: Shift, n: Nat) -> Nat:
  match locked:
    case True{}:
      n
    case False{}:
      shift_nat(s, n)

def offset_active(band: Maybe<&2, Band>, q: Bool, col: Nat, row: Nat) -> Bool:
  match band q:
    case None{} _:
      True{}
    case Some{b} True{}:
      False{}
    case Some{b} False{}:
      in_band(b, col, row)

def offset_cell.if(
  active: Bool, +acol: Bool, col: Nat, +arow: Bool, row: Nat,
  cols: Shift, rows: Shift
) -> Tok:
  match active:
    case True{}:
      grid_cell(acol, shift_leg(acol, cols, col), arow, shift_leg(arow, rows, row))
    case False{}:
      grid_cell(acol, col, arow, row)

def offset_tok(q: Bool, t: Tok, cols: Shift, rows: Shift, band: Maybe<&2, Band>) -> Tok:
  match t:
    case Cell{acol, +col, arow, +row}:
      offset_cell.if(offset_active(band, q, col, row), acol, col, arow, row, cols, rows)
    case other:
      other

def offset.go(
  ts: List<&2, Tok>, +q: Bool, +cols: Shift, +rows: Shift, +band: Maybe<&2, Band>,
  acc: List<&2, Tok>
) -> List<&2, Tok>:
  match ts:
    case Nil{}:
      List.reverse(&2, Tok, acc)
    case Con{+t, rest}:
      offset.go(rest, next_q(t, q), cols, rows, band, offset_tok(q, t, cols, rows, band) <> acc)

def offset(ts: List<&2, Tok>, +cols: Shift, +rows: Shift, +band: Maybe<&2, Band>) -> List<&2, Tok>:
  offset.go(ts, False{}, cols, rows, band, Nil{})

# ---- replace (move) ----

def replace_cell(q: Bool, acol: Bool, arow: Bool, to: Maybe<&2, Spot>) -> Maybe<&2, Tok>:
  match q to:
    case False{} Some{Spot{tc, tr}}:
      Some{Cell{acol, tc, arow, tr}}
    case _ _:
      None{}

def replace_step(q: Bool, t: Tok, to: Maybe<&2, Spot>) -> Maybe<&2, Tok>:
  match t:
    case Cell{acol, col, arow, row}:
      replace_cell(q, acol, arow, to)
    case _:
      None{}

def replace.go(rs: List<&2, Ref>, +q: Bool, acc: List<&2, Maybe<&2, Tok>>) -> List<&2, Maybe<&2, Tok>>:
  match rs:
    case Nil{}:
      List.reverse(&2, Maybe<&2, Tok>, acc)
    case Con{Ref{+t, to}, rest}:
      replace.go(rest, next_q(t, q), replace_step(q, t, to) <> acc)

def replace(rs: List<&2, Ref>) -> List<&2, Maybe<&2, Tok>>:
  replace.go(rs, False{}, Nil{})
