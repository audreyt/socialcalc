import Base
import ./kernel.bend as K

# Specification helpers (Base and K's data types only; never K's internal functions).

# Grid bounds: columns 1..702 (A..ZZ), rows 1 and up.
def spec_in_grid(+col: Nat, row: Nat) -> Bool:
  Bool.and(Nat.is_le(1n, col), Bool.and(Nat.is_le(col, 702n), Nat.is_le(1n, row)))

# Inclusive sort rectangle: left <= col <= right and top <= row <= bottom.
def spec_in_band(b: K.Band, +col: Nat, +row: Nat) -> Bool:
  match b:
    case K.Band{left, right, top, bottom}:
      Bool.and(Nat.is_le(left, col),
        Bool.and(Nat.is_le(col, right),
          Bool.and(Nat.is_le(top, row), Nat.is_le(row, bottom))))

# "!" starts sheet qualification; ":" keeps it; any other operator (Sign) ends it;
# non-operators leave the qualification state unchanged.
def qual_step(t: K.Tok, q: Bool) -> Bool:
  match t:
    case K.Bang{}:
      True{}
    case K.Sign{}:
      False{}
    case _:
      q

def qual_after(ts: List<&2, K.Tok>, q: Bool) -> Bool:
  match ts:
    case Nil{}:
      q
    case Con{t, rest}:
      qual_after(rest, qual_step(t, q))

def ref_qual_after(rs: List<&2, K.Ref>, q: Bool) -> Bool:
  match rs:
    case Nil{}:
      q
    case Con{K.Ref{t, _}, rest}:
      ref_qual_after(rest, qual_step(t, q))

def is_cell(t: K.Tok) -> Bool:
  match t:
    case K.Cell{_, _, _, _}:
      True{}
    case _:
      False{}

def tok_in_grid(t: K.Tok) -> Bool:
  match t:
    case K.Cell{_, col, _, row}:
      spec_in_grid(col, row)
    case _:
      True{}

# True when every cell token in the formula sits in columns 1..702 and row >= 1.
def all_in_grid(ts: List<&2, K.Tok>) -> Bool:
  match ts:
    case Nil{}:
      True{}
    case Con{t, rest}:
      Bool.and(tok_in_grid(t), all_in_grid(rest))

# True when no cell token in `before` turned into Dead (#REF!) in `after`.
def none_left_grid(before: List<&2, K.Tok>, after: List<&2, K.Tok>) -> Bool:
  match before after:
    case Nil{} Nil{}:
      True{}
    case Con{K.Cell{_, _, _, _}, br} Con{K.Dead{}, ar}:
      False{}
    case Con{_, br} Con{_, ar}:
      none_left_grid(br, ar)
    case _ _:
      False{}

def markers_kept(before: List<&2, K.Tok>, after: List<&2, K.Tok>) -> Bool:
  match before after:
    case Nil{} Nil{}:
      True{}
    case Con{K.Cell{ac1, _, ar1, _}, br} Con{K.Cell{ac2, _, ar2, _}, ar}:
      Bool.and(Cmp.is_eq(Bool.cmp(ac1, ac2)),
        Bool.and(Cmp.is_eq(Bool.cmp(ar1, ar2)), markers_kept(br, ar)))
    case Con{_, br} Con{_, ar}:
      markers_kept(br, ar)
    case _ _:
      False{}

def replace_markers_kept(before: List<&2, K.Ref>, after: List<&2, Maybe<&2, K.Tok>>) -> Bool:
  match before after:
    case Nil{} Nil{}:
      True{}
    case Con{K.Ref{K.Cell{ac1, _, ar1, _}, _}, br} Con{Some{K.Cell{ac2, _, ar2, _}}, ar}:
      Bool.and(Cmp.is_eq(Bool.cmp(ac1, ac2)),
        Bool.and(Cmp.is_eq(Bool.cmp(ar1, ar2)), replace_markers_kept(br, ar)))
    case Con{_, br} Con{_, ar}:
      replace_markers_kept(br, ar)
    case _ _:
      False{}

def locked_axes_stay(before: List<&2, K.Tok>, after: List<&2, K.Tok>) -> Bool:
  match before after:
    case Nil{} Nil{}:
      True{}
    case Con{K.Cell{ac1, c1, ar1, r1}, br} Con{K.Cell{_, c2, _, r2}, ar}:
      Bool.and(Bool.or(Bool.not(ac1), Nat.is_eq(c1, c2)),
        Bool.and(Bool.or(Bool.not(ar1), Nat.is_eq(r1, r2)), locked_axes_stay(br, ar)))
    case Con{_, br} Con{_, ar}:
      locked_axes_stay(br, ar)
    case _ _:
      False{}

def is_zero_shift(s: K.Shift) -> Bool:
  match s:
    case K.Up{0n}:
      True{}
    case K.Down{0n}:
      True{}
    case _:
      False{}

# Cell if (col, row) lies in col 1..702 and row >= 1, else Dead (#REF!).
def expect_cell(ac: Bool, +c: Nat, ar: Bool, +r: Nat) -> K.Tok:
  Bool.pick(K.Tok, spec_in_grid(c, r), K.Cell{ac, c, ar, r}, K.Dead{})

# Single-axis coordinate after a shift: "$" locks the axis, else Up adds and Down subtracts.
def shifted(locked: Bool, s: K.Shift, n: Nat) -> Nat:
  match locked:
    case True{}:
      n
    case False{}:
      match s:
        case K.Up{by}:
          Nat.add(by, n)
        case K.Down{by}:
          Nat.sub(n, by)

# Single-axis edit: front stays, insert at/behind adds `by`, removed band is None, behind subtracts `by`.
def edited(e: K.Edit, +n: Nat) -> Maybe<&2, Nat>:
  match e:
    case K.Same{}:
      Some{n}
    case K.Insert{at, by}:
      Bool.pick(Maybe<&2, Nat>, Nat.is_lt(n, at), Some{n}, Some{Nat.add(by, n)})
    case K.Remove{+at, +by}:
      Bool.pick(Maybe<&2, Nat>, Nat.is_lt(n, at), Some{n},
        Bool.pick(Maybe<&2, Nat>, Nat.is_lt(n, Nat.add(by, at)), None{}, Some{Nat.sub(n, by)}))

def expect_pair(mc: Maybe<&2, Nat>, mr: Maybe<&2, Nat>, ac: Bool, ar: Bool) -> K.Tok:
  match mc mr:
    case Some{c} Some{r}:
      expect_cell(ac, c, ar, r)
    case _ _:
      K.Dead{}

def expect_adjust(q: Bool, cols: K.Edit, rows: K.Edit, ac: Bool, c: Nat, ar: Bool, r: Nat) -> K.Tok:
  match q:
    case True{}:
      expect_cell(ac, c, ar, r)
    case False{}:
      expect_pair(edited(cols, c), edited(rows, r), ac, ar)

def offset_moves(band: Maybe<&2, K.Band>, q: Bool, col: Nat, row: Nat) -> Bool:
  match band q:
    case None{} _:
      True{}
    case Some{b} True{}:
      False{}
    case Some{b} False{}:
      spec_in_band(b, col, row)

def expect_offset(
  band: Maybe<&2, K.Band>, q: Bool, cols: K.Shift, rows: K.Shift,
  +ac: Bool, +c: Nat, +ar: Bool, +r: Nat
) -> K.Tok:
  Bool.pick(K.Tok, offset_moves(band, q, c, r),
    expect_cell(ac, shifted(ac, cols, c), ar, shifted(ar, rows, r)),
    expect_cell(ac, c, ar, r))

def expect_replaced(q: Bool, ac: Bool, ar: Bool, to: Maybe<&2, K.Spot>) -> Maybe<&2, K.Tok>:
  match q to:
    case False{} Some{K.Spot{tc, tr}}:
      Some{K.Cell{ac, tc, ar, tr}}
    case _ _:
      None{}

# ---- 1. One output entry per input token ----

# Inserting or deleting rows or columns produces exactly one output entry per token.
law adjust_preserves_length:
  for +ts: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  {List.length(&2, K.Tok, K.adjust(ts, cols, rows)) == List.length(&2, K.Tok, ts) : Nat}

# Copying, filling or sorting produces exactly one output entry per token.
law offset_preserves_length:
  for +ts: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {List.length(&2, K.Tok, K.offset(ts, cols, rows, band)) == List.length(&2, K.Tok, ts) : Nat}

# Moving referenced cells produces exactly one output entry per token.
law replace_preserves_length:
  for +rs: List<&2, K.Ref>
  {List.length(&2, Maybe<&2, K.Tok>, K.replace(rs)) == List.length(&2, K.Ref, rs) : Nat}

# ---- 2. Non-cell tokens are left untouched ----

# Operators, numbers, names, strings and #REF! come back unchanged after inserting or deleting lines.
law adjust_keeps_non_cells:
  for +ts: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  for +i: Nat
  for +t: K.Tok
  for at: {List.get(&2, K.Tok, ts, i) == Some{t} : Maybe<&2, K.Tok>}
  for nc: {is_cell(t) == False{} : Bool}
  {List.get(&2, K.Tok, K.adjust(ts, cols, rows), i) == Some{t} : Maybe<&2, K.Tok>}

# Operators, numbers, names, strings and #REF! come back unchanged after shifting a formula.
law offset_keeps_non_cells:
  for +ts: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  for +i: Nat
  for +t: K.Tok
  for at: {List.get(&2, K.Tok, ts, i) == Some{t} : Maybe<&2, K.Tok>}
  for nc: {is_cell(t) == False{} : Bool}
  {List.get(&2, K.Tok, K.offset(ts, cols, rows, band), i) == Some{t} : Maybe<&2, K.Tok>}

# Moving cells answers None for every non-cell token so the host keeps its original text verbatim.
law replace_skips_non_cells:
  for +rs: List<&2, K.Ref>
  for +i: Nat
  for +t: K.Tok
  for +to: Maybe<&2, K.Spot>
  for at: {List.get(&2, K.Ref, rs, i) == Some{K.Ref{t, to}} : Maybe<&2, K.Ref>}
  for nc: {is_cell(t) == False{} : Bool}
  {List.get(&2, Maybe<&2, K.Tok>, K.replace(rs), i) == Some{None{}} : Maybe<&2, Maybe<&2, K.Tok>>}

# ---- 3. Round-trip inverse laws ----

# Inserting rows and columns and deleting the same lines restores any in-grid formula
# whenever no cell reference left the grid in between.
law insert_then_remove_restores:
  for +ts: List<&2, K.Tok>
  for +at_c: Nat
  for +by_c: Nat
  for +at_r: Nat
  for +by_r: Nat
  for +ok: {all_in_grid(ts) == True{} : Bool}
  for +kept: {none_left_grid(ts, K.adjust(ts, K.Insert{at_c, by_c}, K.Insert{at_r, by_r})) == True{} : Bool}
  {K.adjust(K.adjust(ts, K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), K.Remove{at_c, by_c}, K.Remove{at_r, by_r}) == ts : List<&2, K.Tok>}

# Inserting rows and deleting the same rows always restores any in-grid formula (rows have no upper limit).
law insert_rows_then_remove_restores:
  for +ts: List<&2, K.Tok>
  for +at: Nat
  for +by: Nat
  for +ok: {all_in_grid(ts) == True{} : Bool}
  {K.adjust(K.adjust(ts, K.Same{}, K.Insert{at, by}), K.Same{}, K.Remove{at, by}) == ts : List<&2, K.Tok>}

# Without a band, shifting up and then down by the same amounts restores every in-grid formula
# whenever no cell reference left the grid in between.
law offset_up_then_down_restores:
  for +ts: List<&2, K.Tok>
  for +dc: Nat
  for +dr: Nat
  for +ok: {all_in_grid(ts) == True{} : Bool}
  for +kept: {none_left_grid(ts, K.offset(ts, K.Up{dc}, K.Up{dr}, None{})) == True{} : Bool}
  {K.offset(K.offset(ts, K.Up{dc}, K.Up{dr}, None{}), K.Down{dc}, K.Down{dr}, None{}) == ts : List<&2, K.Tok>}

# ---- 4. A sheet-qualified range stays as it is ----

# Both endpoints of another sheet's in-grid range (Sheet!A1:B2) stay untouched under insert and delete, whatever surrounds them.
law adjust_keeps_qualified_range:
  for +before: List<&2, K.Tok>
  for +ac1: Bool
  for +c1: Nat
  for +ar1: Bool
  for +r1: Nat
  for +ac2: Bool
  for +c2: Nat
  for +ar2: Bool
  for +r2: Nat
  for +rest: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  for ok1: {spec_in_grid(c1, r1) == True{} : Bool}
  for ok2: {spec_in_grid(c2, r2) == True{} : Bool}
  {List.take(&2, K.Tok, List.drop(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Bang{} <> K.Cell{ac1, c1, ar1, r1} <> K.Colon{} <> K.Cell{ac2, c2, ar2, r2} <> rest), cols, rows), List.length(&2, K.Tok, before)), 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}

# Both endpoints of another sheet's in-grid range stay untouched when sorting a band, whatever surrounds them.
law offset_band_keeps_qualified_range:
  for +before: List<&2, K.Tok>
  for +ac1: Bool
  for +c1: Nat
  for +ar1: Bool
  for +r1: Nat
  for +ac2: Bool
  for +c2: Nat
  for +ar2: Bool
  for +r2: Nat
  for +rest: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: K.Band
  for ok1: {spec_in_grid(c1, r1) == True{} : Bool}
  for ok2: {spec_in_grid(c2, r2) == True{} : Bool}
  {List.take(&2, K.Tok, List.drop(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Bang{} <> K.Cell{ac1, c1, ar1, r1} <> K.Colon{} <> K.Cell{ac2, c2, ar2, r2} <> rest), cols, rows, Some{band}), List.length(&2, K.Tok, before)), 4n) == [K.Bang{}, K.Cell{ac1, c1, ar1, r1}, K.Colon{}, K.Cell{ac2, c2, ar2, r2}] : List<&2, K.Tok>}

# Moving cells on this sheet never rewrites either endpoint of another sheet's range, whatever surrounds it.
law replace_keeps_qualified_range:
  for +before: List<&2, K.Ref>
  for +to0: Maybe<&2, K.Spot>
  for +ac1: Bool
  for +c1: Nat
  for +ar1: Bool
  for +r1: Nat
  for +to1: Maybe<&2, K.Spot>
  for +to2: Maybe<&2, K.Spot>
  for +ac2: Bool
  for +c2: Nat
  for +ar2: Bool
  for +r2: Nat
  for +to3: Maybe<&2, K.Spot>
  for +rest: List<&2, K.Ref>
  {List.take(&2, Maybe<&2, K.Tok>, List.drop(&2, Maybe<&2, K.Tok>, K.replace(List.append(&2, K.Ref, before, K.Ref{K.Bang{}, to0} <> K.Ref{K.Cell{ac1, c1, ar1, r1}, to1} <> K.Ref{K.Colon{}, to2} <> K.Ref{K.Cell{ac2, c2, ar2, r2}, to3} <> rest)), List.length(&2, K.Ref, before)), 4n) == [None{}, None{}, None{}, None{}] : List<&2, Maybe<&2, K.Tok>>}

# ---- 5. Any operator other than "!" and ":" ends sheet qualification ----

# After any operator other than "!" and ":" (Sign), the rest of the formula adjusts just like a local formula.
law sign_ends_qualification_adjust:
  for +before: List<&2, K.Tok>
  for +rest: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  {List.drop(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Sign{} <> rest), cols, rows), Nat.add(List.length(&2, K.Tok, before), 1n)) == K.adjust(rest, cols, rows) : List<&2, K.Tok>}

# After any operator other than "!" and ":" (Sign), the rest of the formula shifts just like a local formula.
law sign_ends_qualification_offset:
  for +before: List<&2, K.Tok>
  for +rest: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {List.drop(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Sign{} <> rest), cols, rows, band), Nat.add(List.length(&2, K.Tok, before), 1n)) == K.offset(rest, cols, rows, band) : List<&2, K.Tok>}

# After any operator other than "!" and ":" (Sign), the rest of the formula is replaced just like a local formula.
law sign_ends_qualification_replace:
  for +before: List<&2, K.Ref>
  for +to: Maybe<&2, K.Spot>
  for +rest: List<&2, K.Ref>
  {List.drop(&2, Maybe<&2, K.Tok>, K.replace(List.append(&2, K.Ref, before, K.Ref{K.Sign{}, to} <> rest)), Nat.add(List.length(&2, K.Ref, before), 1n)) == K.replace(rest) : List<&2, Maybe<&2, K.Tok>>}

# ---- 6. Exact cell behavior under adjust (general spec + independent direct laws) ----

# Under insert/delete, qualified cells keep their coordinates; unqualified cells keep any axis before
# the edit, advance by `by` at or behind an insert, move back by `by` behind a delete, and answer Dead
# iff either axis was deleted or the final coordinates fall outside col 1..702 or row >= 1.
law adjust_cell:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), cols, rows), List.length(&2, K.Tok, before)) == Some{expect_adjust(qual_after(before, False{}), cols, rows, ac, c, ar, r)} : Maybe<&2, K.Tok>}

# An unqualified cell sitting right on the inserted column and row advances by the insertion amounts,
# or becomes Dead if that leaves the grid.
law adjust_insert_at_line_moves:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +at_c: Nat
  for +by_c: Nat
  for +ar: Bool
  for +at_r: Nat
  for +by_r: Nat
  for +after: List<&2, K.Tok>
  for unq: {qual_after(before, False{}) == False{} : Bool}
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, at_c, ar, at_r} <> after), K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), List.length(&2, K.Tok, before)) == Some{expect_cell(ac, Nat.add(by_c, at_c), ar, Nat.add(by_r, at_r))} : Maybe<&2, K.Tok>}

# An in-grid cell strictly in front of an inserted column and row keeps its coordinates.
law adjust_front_insert_stays:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +at_c: Nat
  for +by_c: Nat
  for +at_r: Nat
  for +by_r: Nat
  for fc: {Nat.is_lt(c, at_c) == True{} : Bool}
  for fr: {Nat.is_lt(r, at_r) == True{} : Bool}
  for ok: {spec_in_grid(c, r) == True{} : Bool}
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), K.Insert{at_c, by_c}, K.Insert{at_r, by_r}), List.length(&2, K.Tok, before)) == Some{K.Cell{ac, c, ar, r}} : Maybe<&2, K.Tok>}

# An in-grid cell strictly in front of a removed column and row band keeps its coordinates.
law adjust_front_remove_stays:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +at_c: Nat
  for +by_c: Nat
  for +at_r: Nat
  for +by_r: Nat
  for fc: {Nat.is_lt(c, at_c) == True{} : Bool}
  for fr: {Nat.is_lt(r, at_r) == True{} : Bool}
  for ok: {spec_in_grid(c, r) == True{} : Bool}
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), K.Remove{at_c, by_c}, K.Remove{at_r, by_r}), List.length(&2, K.Tok, before)) == Some{K.Cell{ac, c, ar, r}} : Maybe<&2, K.Tok>}

# An unqualified cell at column k+at (with k < by) becomes Dead after Remove{at, by} on columns.
law col_in_removed_band_dies:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +at: Nat
  for +k: Nat
  for +by: Nat
  for +ar: Bool
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +rows: K.Edit
  for unq: {qual_after(before, False{}) == False{} : Bool}
  for hk: {Nat.is_lt(k, by) == True{} : Bool}
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, Nat.add(k, at), ar, r} <> after), K.Remove{at, by}, rows), List.length(&2, K.Tok, before)) == Some{K.Dead{}} : Maybe<&2, K.Tok>}

# An unqualified cell at row k+at (with k < by) becomes Dead after Remove{at, by} on rows.
law row_in_removed_band_dies:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +at: Nat
  for +k: Nat
  for +by: Nat
  for +after: List<&2, K.Tok>
  for +cols: K.Edit
  for unq: {qual_after(before, False{}) == False{} : Bool}
  for hk: {Nat.is_lt(k, by) == True{} : Bool}
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, Nat.add(k, at)} <> after), cols, K.Remove{at, by}), List.length(&2, K.Tok, before)) == Some{K.Dead{}} : Maybe<&2, K.Tok>}

# An unqualified cell at column by+n (with n >= at) moves back to n after Remove{at, by} on columns, if that stays in the grid.
law col_behind_removed_band_moves_back:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +n: Nat
  for +ar: Bool
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +at: Nat
  for +by: Nat
  for unq: {qual_after(before, False{}) == False{} : Bool}
  for +behind: {Nat.is_lt(n, at) == False{} : Bool}
  for ok: {spec_in_grid(n, r) == True{} : Bool}
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, Nat.add(by, n), ar, r} <> after), K.Remove{at, by}, K.Same{}), List.length(&2, K.Tok, before)) == Some{K.Cell{ac, n, ar, r}} : Maybe<&2, K.Tok>}

# An unqualified cell at row by+n (with n >= at) moves back to n after Remove{at, by} on rows, if that stays in the grid.
law row_behind_removed_band_moves_back:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +n: Nat
  for +after: List<&2, K.Tok>
  for +at: Nat
  for +by: Nat
  for unq: {qual_after(before, False{}) == False{} : Bool}
  for +behind: {Nat.is_lt(n, at) == False{} : Bool}
  for ok: {spec_in_grid(c, n) == True{} : Bool}
  {List.get(&2, K.Tok, K.adjust(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, Nat.add(by, n)} <> after), K.Same{}, K.Remove{at, by}), List.length(&2, K.Tok, before)) == Some{K.Cell{ac, c, ar, n}} : Maybe<&2, K.Tok>}

# ---- 7. Answers never contain a cell outside the grid ----

# Inserting or removing lines never produces a cell outside columns 1..702 or row 1 and up.
law adjust_stays_in_grid:
  for +ts: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  {all_in_grid(K.adjust(ts, cols, rows)) == True{} : Bool}

# Shifting references never produces a cell outside columns 1..702 or row 1 and up.
law offset_stays_in_grid:
  for +ts: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {all_in_grid(K.offset(ts, cols, rows, band)) == True{} : Bool}

# ---- 8. Surviving cells keep their "$" markers ----

# Every cell that survives an insert or delete keeps the exact "$" markers it had before.
law adjust_keeps_markers:
  for +ts: List<&2, K.Tok>
  for +cols: K.Edit
  for +rows: K.Edit
  {markers_kept(ts, K.adjust(ts, cols, rows)) == True{} : Bool}

# Every cell that survives a shift keeps the exact "$" markers it had before.
law offset_keeps_markers:
  for +ts: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {markers_kept(ts, K.offset(ts, cols, rows, band)) == True{} : Bool}

# Every cell rewritten by a move keeps the exact "$" markers it had before.
law replace_keeps_markers:
  for +rs: List<&2, K.Ref>
  {replace_markers_kept(rs, K.replace(rs)) == True{} : Bool}

# ---- 9. "$" locks axes under offset, and zero offset restores in-grid formulas ----

# For every cell that survives a shift, any column or row locked with "$" keeps its coordinate.
law offset_keeps_locked_axes:
  for +ts: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {locked_axes_stay(ts, K.offset(ts, cols, rows, band)) == True{} : Bool}

# Shifting by zero in both directions (up or down, with or without a band) restores every in-grid formula.
law offset_zero_restores:
  for +ts: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  for +zc: {is_zero_shift(cols) == True{} : Bool}
  for +zr: {is_zero_shift(rows) == True{} : Bool}
  for +ok: {all_in_grid(ts) == True{} : Bool}
  {K.offset(ts, cols, rows, band) == ts : List<&2, K.Tok>}

# ---- 10. Two upward shifts add up ----

# Without a band, shifting upwards by (dc1, dr1) and then by (dc2, dr2) equals one shift by (dc1+dc2, dr1+dr2),
# provided no reference left the grid after the first shift.
law offset_up_adds:
  for +ts: List<&2, K.Tok>
  for +dc1: Nat
  for +dr1: Nat
  for +dc2: Nat
  for +dr2: Nat
  for kept: {none_left_grid(ts, K.offset(ts, K.Up{dc1}, K.Up{dr1}, None{})) == True{} : Bool}
  {K.offset(K.offset(ts, K.Up{dc1}, K.Up{dr1}, None{}), K.Up{dc2}, K.Up{dr2}, None{}) == K.offset(ts, K.Up{Nat.add(dc1, dc2)}, K.Up{Nat.add(dr1, dr2)}, None{}) : List<&2, K.Tok>}

# ---- 11. Exact cell behavior under offset (general spec + independent band/edge/shift laws) ----

# Without a band (copy/fill/paste), every cell—including sheet-qualified ones, which fill and paste
# shift on purpose—moves each non-"$" axis by the exact shift (up or down). With a band, only
# unqualified cells inside the inclusive rectangle move; others stay. Out-of-grid results become Dead.
law offset_cell:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +band: Maybe<&2, K.Band>
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), cols, rows, band), List.length(&2, K.Tok, before)) == Some{expect_offset(band, qual_after(before, False{}), cols, rows, ac, c, ar, r)} : Maybe<&2, K.Tok>}

# Without a band (copy/fill/paste), any cell without "$" — qualified or not — shifts up by (dc, dr)
# when the shifted coordinates remain in the grid.
law offset_no_band_moves_up:
  for +before: List<&2, K.Tok>
  for +c: Nat
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +dc: Nat
  for +dr: Nat
  for ok: {spec_in_grid(Nat.add(dc, c), Nat.add(dr, r)) == True{} : Bool}
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{False{}, c, False{}, r} <> after), K.Up{dc}, K.Up{dr}, None{}), List.length(&2, K.Tok, before)) == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}

# With a sort band, any in-grid cell before left, past right, above top or below bottom stays as it is.
law offset_outside_band_stays:
  for +before: List<&2, K.Tok>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +after: List<&2, K.Tok>
  for +cols: K.Shift
  for +rows: K.Shift
  for +left: Nat
  for +right: Nat
  for +top: Nat
  for +bottom: Nat
  for out: {Bool.or(Nat.is_lt(c, left), Bool.or(Nat.is_lt(right, c), Bool.or(Nat.is_lt(r, top), Nat.is_lt(bottom, r)))) == True{} : Bool}
  for ok: {spec_in_grid(c, r) == True{} : Bool}
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{ac, c, ar, r} <> after), cols, rows, Some{K.Band{left, right, top, bottom}}), List.length(&2, K.Tok, before)) == Some{K.Cell{ac, c, ar, r}} : Maybe<&2, K.Tok>}

# An unqualified cell without "$" on the left edge of a band (for any row from top to bottom) shifts up if that stays in the grid.
law offset_band_left_edge:
  for +before: List<&2, K.Tok>
  for +left: Nat
  for +right: Nat
  for +top: Nat
  for +r: Nat
  for +bottom: Nat
  for +after: List<&2, K.Tok>
  for +dc: Nat
  for +dr: Nat
  for unq: {qual_after(before, False{}) == False{} : Bool}
  for lr: {Nat.is_le(left, right) == True{} : Bool}
  for tr: {Nat.is_le(top, r) == True{} : Bool}
  for rb: {Nat.is_le(r, bottom) == True{} : Bool}
  for ok: {spec_in_grid(Nat.add(dc, left), Nat.add(dr, r)) == True{} : Bool}
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{False{}, left, False{}, r} <> after), K.Up{dc}, K.Up{dr}, Some{K.Band{left, right, top, bottom}}), List.length(&2, K.Tok, before)) == Some{K.Cell{False{}, Nat.add(dc, left), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}

# An unqualified cell without "$" on the right edge of a band (for any row from top to bottom) shifts up if that stays in the grid.
law offset_band_right_edge:
  for +before: List<&2, K.Tok>
  for +left: Nat
  for +right: Nat
  for +top: Nat
  for +r: Nat
  for +bottom: Nat
  for +after: List<&2, K.Tok>
  for +dc: Nat
  for +dr: Nat
  for unq: {qual_after(before, False{}) == False{} : Bool}
  for lr: {Nat.is_le(left, right) == True{} : Bool}
  for tr: {Nat.is_le(top, r) == True{} : Bool}
  for rb: {Nat.is_le(r, bottom) == True{} : Bool}
  for ok: {spec_in_grid(Nat.add(dc, right), Nat.add(dr, r)) == True{} : Bool}
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{False{}, right, False{}, r} <> after), K.Up{dc}, K.Up{dr}, Some{K.Band{left, right, top, bottom}}), List.length(&2, K.Tok, before)) == Some{K.Cell{False{}, Nat.add(dc, right), False{}, Nat.add(dr, r)}} : Maybe<&2, K.Tok>}

# An unqualified cell without "$" on the top edge of a band (for any column from left to right) shifts up if that stays in the grid.
law offset_band_top_edge:
  for +before: List<&2, K.Tok>
  for +left: Nat
  for +c: Nat
  for +right: Nat
  for +top: Nat
  for +bottom: Nat
  for +after: List<&2, K.Tok>
  for +dc: Nat
  for +dr: Nat
  for unq: {qual_after(before, False{}) == False{} : Bool}
  for lc: {Nat.is_le(left, c) == True{} : Bool}
  for cr: {Nat.is_le(c, right) == True{} : Bool}
  for tb: {Nat.is_le(top, bottom) == True{} : Bool}
  for ok: {spec_in_grid(Nat.add(dc, c), Nat.add(dr, top)) == True{} : Bool}
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{False{}, c, False{}, top} <> after), K.Up{dc}, K.Up{dr}, Some{K.Band{left, right, top, bottom}}), List.length(&2, K.Tok, before)) == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, top)}} : Maybe<&2, K.Tok>}

# An unqualified cell without "$" on the bottom edge of a band (for any column from left to right) shifts up if that stays in the grid.
law offset_band_bottom_edge:
  for +before: List<&2, K.Tok>
  for +left: Nat
  for +c: Nat
  for +right: Nat
  for +top: Nat
  for +bottom: Nat
  for +after: List<&2, K.Tok>
  for +dc: Nat
  for +dr: Nat
  for unq: {qual_after(before, False{}) == False{} : Bool}
  for lc: {Nat.is_le(left, c) == True{} : Bool}
  for cr: {Nat.is_le(c, right) == True{} : Bool}
  for tb: {Nat.is_le(top, bottom) == True{} : Bool}
  for ok: {spec_in_grid(Nat.add(dc, c), Nat.add(dr, bottom)) == True{} : Bool}
  {List.get(&2, K.Tok, K.offset(List.append(&2, K.Tok, before, K.Cell{False{}, c, False{}, bottom} <> after), K.Up{dc}, K.Up{dr}, Some{K.Band{left, right, top, bottom}}), List.length(&2, K.Tok, before)) == Some{K.Cell{False{}, Nat.add(dc, c), False{}, Nat.add(dr, bottom)}} : Maybe<&2, K.Tok>}

# ---- 12. Exact cell behavior under replace (general spec + independent direct laws) ----

# An unqualified cell with a target takes the target's exact column and row (keeping its "$" markers);
# an unqualified cell without a target, or any qualified cell, answers None.
law replace_cell:
  for +before: List<&2, K.Ref>
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +to: Maybe<&2, K.Spot>
  for +after: List<&2, K.Ref>
  {List.get(&2, Maybe<&2, K.Tok>, K.replace(List.append(&2, K.Ref, before, K.Ref{K.Cell{ac, c, ar, r}, to} <> after)), List.length(&2, K.Ref, before)) == Some{expect_replaced(ref_qual_after(before, False{}), ac, ar, to)} : Maybe<&2, Maybe<&2, K.Tok>>}

# Moving a referenced cell rewrites an unqualified reference directly to the target's column and row, keeping its "$" markers.
law replace_single_moved_cell:
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  for +tc: Nat
  for +tr: Nat
  {K.replace([K.Ref{K.Cell{ac, c, ar, r}, Some{K.Spot{tc, tr}}}]) == [Some{K.Cell{ac, tc, ar, tr}}] : List<&2, Maybe<&2, K.Tok>>}

# An unqualified cell with no move target answers None so the host leaves it alone.
law replace_single_unmoved_cell:
  for +ac: Bool
  for +c: Nat
  for +ar: Bool
  for +r: Nat
  {K.replace([K.Ref{K.Cell{ac, c, ar, r}, None{}}]) == [None{}] : List<&2, Maybe<&2, K.Tok>>}
