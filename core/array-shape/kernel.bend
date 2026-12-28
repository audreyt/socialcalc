import Base

# SocialCalc pure array-shape planning kernel.
# Owns rectangle bounds/budget validation, TRANSPOSE coordinate swaps,
# CHOOSECOLS/CHOOSEROWS signed index resolution, TAKE/DROP extent slicing,
# TOCOL/TOROW ignore-mode filtering, WRAPROWS/WRAPCOLS vector validation and
# packing, EXPAND growth validation, and HSTACK/VSTACK union bounds.
# All list loops are tail recursive.

type Dir is Data:
  Fwd{}
  Rev{}

type Signed is Data:
  Signed{dir: Dir, mag: Nat}

type Dims is Data:
  Dims{rows: Nat, cols: Nat}

type Coord is Data:
  Coord{row: Nat, col: Nat}

type CellKind is Data:
  Val{}
  Blank{}
  Err{}

type Slot is Data:
  From{idx: Nat}
  Pad{}

type SpanOut is Data:
  SpanOk{start: Nat, count: Nat}
  SpanCalc{}

type DimOut is Data:
  DimOk{rows: Nat, cols: Nat}
  DimValue{}
  DimNum{}

type ScalarOpKind is Data:
  SOpText{}
  SOpNum{}
  SOpBlank{}
  SOpErr{}
  SOpArray{}
  SOpLambda{}
  SOpOther{}

type CoerceTarget is Data:
  CoerceText{}
  CoerceNum{}
  CoerceTextFormat{}

type CoerceAction is Data:
  ActKeep{}
  ActFormatOrParse{}
  ActBlank{}
  ActErr{}
  ActRejectValue{}

type VariadicAction is Data:
  VarFlatten{}
  VarRejectValue{}
  VarScalar{}

def min_nat.if(le: Bool, a: Nat, b: Nat) -> Nat:
  match le:
    case True{}:
      a
    case False{}:
      b

def min_nat(+a: Nat, +b: Nat) -> Nat:
  min_nat.if(Nat.is_le(a, b), a, b)

def max_nat.if(ge: Bool, a: Nat, b: Nat) -> Nat:
  match ge:
    case True{}:
      a
    case False{}:
      b

def max_nat(+a: Nat, +b: Nat) -> Nat:
  max_nat.if(Nat.is_ge(a, b), a, b)

def add_sat.if(over: Bool, acc: Nat, delta: Nat) -> Nat:
  match over:
    case True{}:
      acc
    case False{}:
      Nat.add(acc, delta)

def add_sat(+acc: Nat, delta: Nat, limit: Nat) -> Nat:
  add_sat.if(Nat.is_gt(acc, limit), acc, delta)

def ceil_div.rem(rem: Nat, q: Nat) -> Nat:
  match rem:
    case 0n:
      q
    case _:
      Nat.add(1n, q)

def ceil_div(+a: Nat, +b: Nat) -> Nat:
  match b:
    case 0n:
      0n
    case _:
      ceil_div.rem(Nat.mod(a, b), Nat.div(a, b))

# ---- Rectangle shape & spill budget (SEQUENCE, shared by shape planners) ----

def plan_rect.cells(ok: Bool, rows: Nat, cols: Nat) -> DimOut:
  match ok:
    case True{}:
      DimOk{rows, cols}
    case False{}:
      DimNum{}

# Guard Nat.mul behind the axis bounds check so huge rows/cols cannot overflow 2^48-1.
def plan_rect.bounds(in_bounds: Bool, +rows: Nat, +cols: Nat, max_cells: Nat) -> DimOut:
  match in_bounds:
    case True{}:
      plan_rect.cells(Nat.is_le(Nat.mul(rows, cols), max_cells), rows, cols)
    case False{}:
      DimNum{}

def plan_rect.positive(pos: Bool, +rows: Nat, +cols: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  match pos:
    case True{}:
      plan_rect.bounds(Bool.and(Nat.is_le(cols, max_col), Nat.is_le(rows, max_row)), rows, cols, max_cells)
    case False{}:
      DimValue{}

def plan_rect(+rows: Nat, +cols: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  plan_rect.positive(Bool.and(Nat.is_ge(rows, 1n), Nat.is_ge(cols, 1n)), rows, cols, max_col, max_row, max_cells)

# ---- TRANSPOSE ----

def transpose_dims(rows: Nat, cols: Nat) -> Dims:
  Dims{cols, rows}

def transpose_pos(row: Nat, col: Nat) -> Coord:
  Coord{col, row}

# ---- CHOOSECOLS / CHOOSEROWS ----

def choose_one.dir(dir: Dir, extent: Nat, mag: Nat) -> Maybe<&2, Nat>:
  match dir:
    case Fwd{}:
      Some{Nat.sub(mag, 1n)}
    case Rev{}:
      Some{Nat.sub(extent, mag)}

def choose_one.ok(ok: Bool, dir: Dir, extent: Nat, mag: Nat) -> Maybe<&2, Nat>:
  match ok:
    case True{}:
      choose_one.dir(dir, extent, mag)
    case False{}:
      None{}

def choose_one(+extent: Nat, s: Signed) -> Maybe<&2, Nat>:
  match s:
    case Signed{dir, +mag}:
      choose_one.ok(Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, extent)), dir, extent, mag)

def choose_indices.acc(picked: Maybe<&2, Nat>, acc: Maybe<&2, List<&2, Nat>>) -> Maybe<&2, List<&2, Nat>>:
  match picked acc:
    case Some{idx} Some{xs}:
      Some{idx <> xs}
    case _ _:
      None{}

def choose_indices.go(+extent: Nat, idxs: List<&2, Signed>, acc: Maybe<&2, List<&2, Nat>>) -> Maybe<&2, List<&2, Nat>>:
  match idxs acc:
    case Nil{} Some{xs}:
      Some{List.reverse(&2, Nat, xs)}
    case _ None{}:
      None{}
    case Con{s, rest} Some{xs}:
      choose_indices.go(extent, rest, choose_indices.acc(choose_one(extent, s), Some{xs}))

def choose_indices(extent: Nat, idxs: List<&2, Signed>) -> Maybe<&2, List<&2, Nat>>:
  match idxs:
    case Nil{}:
      None{}
    case Con{s, rest}:
      choose_indices.go(extent, Con{s, rest}, Some{Nil{}})

# ---- TAKE / DROP ----

def take_span.dir(dir: Dir, extent: Nat, +n: Nat) -> SpanOut:
  match dir:
    case Fwd{}:
      SpanOk{0n, n}
    case Rev{}:
      SpanOk{Nat.sub(extent, n), n}

def take_span(+extent: Nat, dir: Dir, +mag: Nat) -> SpanOut:
  match mag:
    case 0n:
      SpanCalc{}
    case _:
      take_span.dir(dir, extent, min_nat(mag, extent))

def drop_span.dir(dir: Dir, drop: Nat, remaining: Nat) -> SpanOut:
  match dir:
    case Fwd{}:
      SpanOk{drop, remaining}
    case Rev{}:
      SpanOk{0n, remaining}

def drop_span.if(empty: Bool, dir: Dir, extent: Nat, +drop: Nat) -> SpanOut:
  match empty:
    case True{}:
      SpanCalc{}
    case False{}:
      drop_span.dir(dir, drop, Nat.sub(extent, drop))

def drop_span.min(+extent: Nat, dir: Dir, +drop: Nat) -> SpanOut:
  drop_span.if(Nat.is_ge(drop, extent), dir, extent, drop)

def drop_span(+extent: Nat, dir: Dir, mag: Nat) -> SpanOut:
  drop_span.min(extent, dir, min_nat(mag, extent))

def select_extent(extent: Nat, count: Signed, is_take: Bool) -> SpanOut:
  match count is_take:
    case Signed{dir, mag} True{}:
      take_span(extent, dir, mag)
    case Signed{dir, mag} False{}:
      drop_span(extent, dir, mag)

# ---- TOCOL / TOROW ----

def keep_kind(ignore: Nat, kind: CellKind) -> Bool:
  match ignore kind:
    case 0n _:
      True{}
    case 1n Blank{}:
      False{}
    case 1n _:
      True{}
    case 2n Err{}:
      False{}
    case 2n _:
      True{}
    case _ Val{}:
      True{}
    case _ _:
      False{}

def tocol_filter.step(keep: Bool, pos: Nat, acc: List<&2, Nat>) -> List<&2, Nat>:
  match keep:
    case True{}:
      pos <> acc
    case False{}:
      acc

def tocol_filter.go(+ignore: Nat, kinds: List<&2, CellKind>, +pos: Nat, acc: List<&2, Nat>) -> List<&2, Nat>:
  match kinds:
    case Nil{}:
      List.reverse(&2, Nat, acc)
    case Con{k, rest}:
      tocol_filter.go(ignore, rest, Nat.add(pos, 1n), tocol_filter.step(keep_kind(ignore, k), pos, acc))

def tocol_filter.valid(ok: Bool, ignore: Nat, kinds: List<&2, CellKind>) -> Maybe<&2, List<&2, Nat>>:
  match ok:
    case True{}:
      Some{tocol_filter.go(ignore, kinds, 0n, Nil{})}
    case False{}:
      None{}

def tocol_filter(+ignore: Nat, kinds: List<&2, CellKind>) -> Maybe<&2, List<&2, Nat>>:
  tocol_filter.valid(Nat.is_le(ignore, 3n), ignore, kinds)

# ---- WRAPROWS / WRAPCOLS ----

def plan_wrap.dims(by_rows: Bool, primary: Nat, wrap_count: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  match by_rows:
    case True{}:
      plan_rect(primary, wrap_count, max_col, max_row, max_cells)
    case False{}:
      plan_rect(wrap_count, primary, max_col, max_row, max_cells)

def plan_wrap.vec(by_rows: Bool, is_row: Bool, src_rows: Nat, src_cols: Nat, +wrap_count: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  match is_row:
    case True{}:
      plan_wrap.dims(by_rows, ceil_div(src_cols, wrap_count), wrap_count, max_col, max_row, max_cells)
    case False{}:
      plan_wrap.dims(by_rows, ceil_div(src_rows, wrap_count), wrap_count, max_col, max_row, max_cells)

def plan_wrap.valid(ok: Bool, by_rows: Bool, +src_rows: Nat, src_cols: Nat, wrap_count: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  match ok:
    case True{}:
      plan_wrap.vec(by_rows, Nat.is_eq(src_rows, 1n), src_rows, src_cols, wrap_count, max_col, max_row, max_cells)
    case False{}:
      DimValue{}

def plan_wrap(by_rows: Bool, +src_rows: Nat, +src_cols: Nat, +wrap_count: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  plan_wrap.valid(
    Bool.and(Bool.or(Nat.is_eq(src_rows, 1n), Nat.is_eq(src_cols, 1n)), Nat.is_ge(wrap_count, 1n)),
    by_rows, src_rows, src_cols, wrap_count, max_col, max_row, max_cells
  )

def wrap_slot.pick(in_range: Bool, idx: Nat) -> Slot:
  match in_range:
    case True{}:
      From{idx}
    case False{}:
      Pad{}

def wrap_slot.at(vec_len: Nat, +idx: Nat) -> Slot:
  wrap_slot.pick(Nat.is_lt(idx, vec_len), idx)

def wrap_slot(vec_len: Nat, wrap_count: Nat, by_rows: Bool, r: Nat, c: Nat) -> Slot:
  match by_rows:
    case True{}:
      wrap_slot.at(vec_len, Nat.add(Nat.mul(r, wrap_count), c))
    case False{}:
      wrap_slot.at(vec_len, Nat.add(Nat.mul(c, wrap_count), r))

# ---- EXPAND ----

def plan_expand.valid(ok: Bool, req_rows: Nat, req_cols: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  match ok:
    case True{}:
      plan_rect(req_rows, req_cols, max_col, max_row, max_cells)
    case False{}:
      DimValue{}

def plan_expand(src_rows: Nat, src_cols: Nat, +req_rows: Nat, +req_cols: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  plan_expand.valid(
    Bool.and(Nat.is_ge(req_rows, src_rows), Nat.is_ge(req_cols, src_cols)),
    req_rows, req_cols, max_col, max_row, max_cells
  )

def expand_is_src(src_rows: Nat, src_cols: Nat, r: Nat, c: Nat) -> Bool:
  Bool.and(Nat.is_lt(r, src_rows), Nat.is_lt(c, src_cols))

# ---- HSTACK / VSTACK ----

def plan_stack.go(is_h: Bool, shapes: List<&2, Dims>, rows: Nat, cols: Nat, +max_col: Nat, +max_row: Nat, max_cells: Nat) -> DimOut:
  match is_h shapes:
    case _ Nil{}:
      plan_rect(rows, cols, max_col, max_row, max_cells)
    case True{} Con{Dims{r, c}, rest}:
      plan_stack.go(True{}, rest, max_nat(rows, r), add_sat(cols, c, max_col), max_col, max_row, max_cells)
    case False{} Con{Dims{r, c}, rest}:
      plan_stack.go(False{}, rest, add_sat(rows, r, max_row), max_nat(cols, c), max_col, max_row, max_cells)

def plan_stack(is_h: Bool, shapes: List<&2, Dims>, max_col: Nat, max_row: Nat, max_cells: Nat) -> DimOut:
  match shapes:
    case Nil{}:
      DimValue{}
    case Con{Dims{r, c}, rest}:
      plan_stack.go(is_h, rest, r, c, max_col, max_row, max_cells)

def stack_is_src(extent: Nat, pos: Nat) -> Bool:
  Nat.is_lt(pos, extent)

# ---- Scalar coercion & variadic flattening ----

def coerce_scalar(+target: CoerceTarget, +kind: ScalarOpKind) -> CoerceAction:
  match target kind:
    case _ SOpArray{}:
      ActRejectValue{}
    case _ SOpLambda{}:
      ActRejectValue{}
    case _ SOpOther{}:
      ActRejectValue{}
    case _ SOpErr{}:
      ActErr{}
    case _ SOpBlank{}:
      ActBlank{}
    case CoerceText{} SOpText{}:
      ActKeep{}
    case CoerceText{} SOpNum{}:
      ActFormatOrParse{}
    case CoerceNum{} SOpNum{}:
      ActKeep{}
    case CoerceNum{} SOpText{}:
      ActFormatOrParse{}
    case CoerceTextFormat{} SOpText{}:
      ActKeep{}
    case CoerceTextFormat{} SOpNum{}:
      ActFormatOrParse{}

def variadic_item_action(+kind: ScalarOpKind) -> VariadicAction:
  match kind:
    case SOpArray{}:
      VarFlatten{}
    case SOpLambda{}:
      VarRejectValue{}
    case SOpOther{}:
      VarRejectValue{}
    case SOpText{}:
      VarScalar{}
    case SOpNum{}:
      VarScalar{}
    case SOpBlank{}:
      VarScalar{}
    case SOpErr{}:
      VarScalar{}
