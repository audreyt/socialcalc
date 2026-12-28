import Base
import ./kernel.bend as K

# Independent specification helpers (Base and K data types only; never K functions,
# and every helper is prefixed with spec_ to avoid colliding with kernel.bend names).

def spec_min(+a: Nat, +b: Nat) -> Nat:
  Bool.pick(Nat, Nat.is_le(a, b), a, b)

def spec_max(+a: Nat, +b: Nat) -> Nat:
  Bool.pick(Nat, Nat.is_ge(a, b), a, b)

def spec_add_sat(+acc: Nat, delta: Nat, limit: Nat) -> Nat:
  Bool.pick(Nat, Nat.is_gt(acc, limit), acc, Nat.add(acc, delta))

def spec_ceil_rem(rem: Nat, q: Nat) -> Nat:
  match rem:
    case 0n:
      q
    case _:
      Nat.add(1n, q)

def spec_ceil_div(+a: Nat, +b: Nat) -> Nat:
  match b:
    case 0n:
      0n
    case _:
      spec_ceil_rem(Nat.mod(a, b), Nat.div(a, b))

def spec_plan_rect(+rows: Nat, +cols: Nat, max_col: Nat, max_row: Nat, max_cells: Nat) -> K.DimOut:
  Bool.pick(
    K.DimOut,
    Bool.and(Nat.is_ge(rows, 1n), Nat.is_ge(cols, 1n)),
    Bool.pick(
      K.DimOut,
      Bool.and(Nat.is_le(cols, max_col), Nat.is_le(rows, max_row)),
      Bool.pick(K.DimOut, Nat.is_le(Nat.mul(rows, cols), max_cells), K.DimOk{rows, cols}, K.DimNum{}),
      K.DimNum{}
    ),
    K.DimValue{}
  )

def spec_choose_dir(dir: K.Dir, extent: Nat, mag: Nat) -> Maybe<&2, Nat>:
  match dir:
    case K.Fwd{}:
      Some{Nat.sub(mag, 1n)}
    case K.Rev{}:
      Some{Nat.sub(extent, mag)}

def spec_choose_one(+extent: Nat, s: K.Signed) -> Maybe<&2, Nat>:
  match s:
    case K.Signed{dir, +mag}:
      Bool.pick(
        Maybe<&2, Nat>,
        Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, extent)),
        spec_choose_dir(dir, extent, mag),
        None{}
      )

def spec_cons_maybe(head: Maybe<&2, Nat>, tail: Maybe<&2, List<&2, Nat>>) -> Maybe<&2, List<&2, Nat>>:
  match head tail:
    case Some{i} Some{xs}:
      Some{i <> xs}
    case _ _:
      None{}

def spec_choose_list(+extent: Nat, idxs: List<&2, K.Signed>) -> Maybe<&2, List<&2, Nat>>:
  match idxs:
    case Nil{}:
      Some{Nil{}}
    case Con{s, rest}:
      spec_cons_maybe(spec_choose_one(extent, s), spec_choose_list(extent, rest))

def spec_choose_indices(extent: Nat, idxs: List<&2, K.Signed>) -> Maybe<&2, List<&2, Nat>>:
  match idxs:
    case Nil{}:
      None{}
    case Con{s, rest}:
      spec_choose_list(extent, Con{s, rest})

def spec_all_lt(+extent: Nat, xs: List<&2, Nat>) -> Bool:
  match xs:
    case Nil{}:
      True{}
    case Con{x, rest}:
      Bool.and(Nat.is_lt(x, extent), spec_all_lt(extent, rest))

def spec_keep_kind(ignore: Nat, kind: K.CellKind) -> Bool:
  match ignore kind:
    case 0n _:
      True{}
    case 1n K.Blank{}:
      False{}
    case 1n _:
      True{}
    case 2n K.Err{}:
      False{}
    case 2n _:
      True{}
    case 3n K.Val{}:
      True{}
    case _ _:
      False{}

def spec_tocol_cons(keep: Bool, pos: Nat, tail: List<&2, Nat>) -> List<&2, Nat>:
  match keep:
    case True{}:
      pos <> tail
    case False{}:
      tail

def spec_tocol_list(+ignore: Nat, kinds: List<&2, K.CellKind>, +pos: Nat) -> List<&2, Nat>:
  match kinds:
    case Nil{}:
      Nil{}
    case Con{k, rest}:
      spec_tocol_cons(spec_keep_kind(ignore, k), pos, spec_tocol_list(ignore, rest, Nat.add(pos, 1n)))

def spec_tocol_filter(+ignore: Nat, kinds: List<&2, K.CellKind>) -> Maybe<&2, List<&2, Nat>>:
  Bool.pick(Maybe<&2, List<&2, Nat>>, Nat.is_le(ignore, 3n), Some{spec_tocol_list(ignore, kinds, 0n)}, None{})

def spec_stack_fold(is_h: Bool, shapes: List<&2, K.Dims>, rows: Nat, cols: Nat, +max_col: Nat, +max_row: Nat, max_cells: Nat) -> K.DimOut:
  match is_h shapes:
    case _ Nil{}:
      spec_plan_rect(rows, cols, max_col, max_row, max_cells)
    case True{} Con{K.Dims{r, c}, rest}:
      spec_stack_fold(True{}, rest, spec_max(rows, r), spec_add_sat(cols, c, max_col), max_col, max_row, max_cells)
    case False{} Con{K.Dims{r, c}, rest}:
      spec_stack_fold(False{}, rest, spec_add_sat(rows, r, max_row), spec_max(cols, c), max_col, max_row, max_cells)

def spec_plan_stack(is_h: Bool, shapes: List<&2, K.Dims>, max_col: Nat, max_row: Nat, max_cells: Nat) -> K.DimOut:
  match shapes:
    case Nil{}:
      K.DimValue{}
    case Con{K.Dims{r, c}, rest}:
      spec_stack_fold(is_h, rest, r, c, max_col, max_row, max_cells)

def spec_swap_dims(d: K.Dims) -> K.Dims:
  match d:
    case K.Dims{r, c}:
      K.Dims{c, r}

def spec_swap_coord(p: K.Coord) -> K.Coord:
  match p:
    case K.Coord{r, c}:
      K.Coord{c, r}

def spec_span_in_bounds(extent: Nat, out: K.SpanOut) -> Bool:
  match out:
    case K.SpanOk{s, n}:
      Nat.is_le(Nat.add(s, n), extent)
    case K.SpanCalc{}:
      True{}

# ---- 1. plan_rect (SEQUENCE & shared spill budget) ----

law plan_rect_matches_spec:
  for +rows: Nat
  for +cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  {K.plan_rect(rows, cols, max_col, max_row, max_cells) == spec_plan_rect(rows, cols, max_col, max_row, max_cells) : K.DimOut}

law plan_rect_zero_rows:
  for +cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  {K.plan_rect(0n, cols, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

law plan_rect_zero_cols:
  for +rows: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  {K.plan_rect(rows, 0n, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

law plan_rect_col_over_num:
  for +rows: Nat
  for +cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for rpos: {Nat.is_ge(rows, 1n) == True{} : Bool}
  for cover: {Nat.is_gt(cols, max_col) == True{} : Bool}
  {K.plan_rect(rows, cols, max_col, max_row, max_cells) == K.DimNum{} : K.DimOut}

law plan_rect_row_over_num:
  for +rows: Nat
  for +cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for cpos: {Nat.is_ge(cols, 1n) == True{} : Bool}
  for rover: {Nat.is_gt(rows, max_row) == True{} : Bool}
  {K.plan_rect(rows, cols, max_col, max_row, max_cells) == K.DimNum{} : K.DimOut}

law plan_rect_max_col_ok:
  {K.plan_rect(1n, 702n, 702n, 65536n, 100000n) == K.DimOk{1n, 702n} : K.DimOut}

law plan_rect_max_col_over:
  {K.plan_rect(1n, 703n, 702n, 65536n, 100000n) == K.DimNum{} : K.DimOut}

law plan_rect_max_row_ok:
  {K.plan_rect(65536n, 1n, 702n, 65536n, 100000n) == K.DimOk{65536n, 1n} : K.DimOut}

law plan_rect_max_row_over:
  {K.plan_rect(65537n, 1n, 702n, 65536n, 100000n) == K.DimNum{} : K.DimOut}

law plan_rect_max_cells_ok:
  {K.plan_rect(200n, 500n, 702n, 65536n, 100000n) == K.DimOk{200n, 500n} : K.DimOut}

law plan_rect_max_cells_over:
  for +rows: Nat
  for +cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for rpos: {Nat.is_ge(rows, 1n) == True{} : Bool}
  for cpos: {Nat.is_ge(cols, 1n) == True{} : Bool}
  for over: {Nat.is_gt(Nat.mul(rows, cols), max_cells) == True{} : Bool}
  {K.plan_rect(rows, cols, max_col, max_row, max_cells) == K.DimNum{} : K.DimOut}

law plan_rect_zero_beats_bounds_r:
  for +cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for over: {Nat.is_gt(cols, max_col) == True{} : Bool}
  {K.plan_rect(0n, cols, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

law plan_rect_zero_beats_bounds_c:
  for +rows: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for over: {Nat.is_gt(rows, max_row) == True{} : Bool}
  {K.plan_rect(rows, 0n, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

# ---- 2. TRANSPOSE involution ----

law transpose_dims_swap:
  for +r: Nat
  for +c: Nat
  {K.transpose_dims(r, c) == K.Dims{c, r} : K.Dims}

law transpose_dims_involution:
  for +r: Nat
  for +c: Nat
  {spec_swap_dims(K.transpose_dims(r, c)) == K.Dims{r, c} : K.Dims}

law transpose_pos_swap:
  for +r: Nat
  for +c: Nat
  {K.transpose_pos(r, c) == K.Coord{c, r} : K.Coord}

law transpose_pos_involution:
  for +r: Nat
  for +c: Nat
  {spec_swap_coord(K.transpose_pos(r, c)) == K.Coord{r, c} : K.Coord}

# ---- 3. CHOOSECOLS / CHOOSEROWS ----

law choose_matches_spec:
  for +extent: Nat
  for +idxs: List<&2, K.Signed>
  {K.choose_indices(extent, idxs) == spec_choose_indices(extent, idxs) : Maybe<&2, List<&2, Nat>>}

law choose_empty_none:
  for +extent: Nat
  {K.choose_indices(extent, Nil{}) == None{} : Maybe<&2, List<&2, Nat>>}

law choose_single_zero_none:
  for +extent: Nat
  for +dir: K.Dir
  {K.choose_indices(extent, Con{K.Signed{dir, 0n}, Nil{}}) == None{} : Maybe<&2, List<&2, Nat>>}

law choose_single_pos:
  for +extent: Nat
  for +mag: Nat
  for ok: {Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, extent)) == True{} : Bool}
  {K.choose_indices(extent, Con{K.Signed{K.Fwd{}, mag}, Nil{}}) == Some{Con{Nat.sub(mag, 1n), Nil{}}} : Maybe<&2, List<&2, Nat>>}

law choose_single_neg:
  for +extent: Nat
  for +mag: Nat
  for ok: {Bool.and(Nat.is_ge(mag, 1n), Nat.is_le(mag, extent)) == True{} : Bool}
  {K.choose_indices(extent, Con{K.Signed{K.Rev{}, mag}, Nil{}}) == Some{Con{Nat.sub(extent, mag), Nil{}}} : Maybe<&2, List<&2, Nat>>}

law choose_single_oob_none:
  for +extent: Nat
  for +dir: K.Dir
  for +mag: Nat
  for oob: {Nat.is_gt(mag, extent) == True{} : Bool}
  {K.choose_indices(extent, Con{K.Signed{dir, mag}, Nil{}}) == None{} : Maybe<&2, List<&2, Nat>>}

law choose_preserves_length:
  for +extent: Nat
  for +idxs: List<&2, K.Signed>
  for +out: List<&2, Nat>
  for h: {K.choose_indices(extent, idxs) == Some{out} : Maybe<&2, List<&2, Nat>>}
  {List.length(&2, Nat, out) == List.length(&2, K.Signed, idxs) : Nat}

law choose_all_in_bounds:
  for +extent: Nat
  for +idxs: List<&2, K.Signed>
  for +out: List<&2, Nat>
  for h: {K.choose_indices(extent, idxs) == Some{out} : Maybe<&2, List<&2, Nat>>}
  {spec_all_lt(extent, out) == True{} : Bool}

law choose_concrete_ok:
  {K.choose_indices(3n, Con{K.Signed{K.Fwd{}, 1n}, Con{K.Signed{K.Rev{}, 1n}, Con{K.Signed{K.Fwd{}, 3n}, Con{K.Signed{K.Rev{}, 3n}, Nil{}}}}}) == Some{Con{0n, Con{2n, Con{2n, Con{0n, Nil{}}}}}} : Maybe<&2, List<&2, Nat>>}

law choose_concrete_oob_pos:
  {K.choose_indices(3n, Con{K.Signed{K.Fwd{}, 4n}, Nil{}}) == None{} : Maybe<&2, List<&2, Nat>>}

law choose_concrete_oob_neg:
  {K.choose_indices(3n, Con{K.Signed{K.Rev{}, 4n}, Nil{}}) == None{} : Maybe<&2, List<&2, Nat>>}

law choose_concrete_mid_zero:
  {K.choose_indices(3n, Con{K.Signed{K.Fwd{}, 1n}, Con{K.Signed{K.Fwd{}, 0n}, Nil{}}}) == None{} : Maybe<&2, List<&2, Nat>>}

law choose_concrete_mid_oob:
  {K.choose_indices(3n, Con{K.Signed{K.Fwd{}, 1n}, Con{K.Signed{K.Rev{}, 4n}, Nil{}}}) == None{} : Maybe<&2, List<&2, Nat>>}

# ---- 4. TAKE / DROP ----

law take_zero_calc:
  for +extent: Nat
  for +dir: K.Dir
  {K.select_extent(extent, K.Signed{dir, 0n}, True{}) == K.SpanCalc{} : K.SpanOut}

law take_pos_clamps:
  for +extent: Nat
  for +mag: Nat
  for pos: {Nat.is_ge(mag, 1n) == True{} : Bool}
  {K.select_extent(extent, K.Signed{K.Fwd{}, mag}, True{}) == K.SpanOk{0n, spec_min(mag, extent)} : K.SpanOut}

law take_neg_clamps:
  for +extent: Nat
  for +mag: Nat
  for pos: {Nat.is_ge(mag, 1n) == True{} : Bool}
  {K.select_extent(extent, K.Signed{K.Rev{}, mag}, True{}) == K.SpanOk{Nat.sub(extent, spec_min(mag, extent)), spec_min(mag, extent)} : K.SpanOut}

law drop_zero_keeps_all:
  for +extent: Nat
  for +dir: K.Dir
  for pos: {Nat.is_ge(extent, 1n) == True{} : Bool}
  {K.select_extent(extent, K.Signed{dir, 0n}, False{}) == K.SpanOk{0n, extent} : K.SpanOut}

law drop_all_or_more_calc:
  for +extent: Nat
  for +dir: K.Dir
  for +mag: Nat
  for all: {Nat.is_ge(mag, extent) == True{} : Bool}
  {K.select_extent(extent, K.Signed{dir, mag}, False{}) == K.SpanCalc{} : K.SpanOut}

law drop_pos_valid:
  for +extent: Nat
  for +mag: Nat
  for lt: {Nat.is_lt(mag, extent) == True{} : Bool}
  {K.select_extent(extent, K.Signed{K.Fwd{}, mag}, False{}) == K.SpanOk{mag, Nat.sub(extent, mag)} : K.SpanOut}

law drop_neg_valid:
  for +extent: Nat
  for +mag: Nat
  for lt: {Nat.is_lt(mag, extent) == True{} : Bool}
  {K.select_extent(extent, K.Signed{K.Rev{}, mag}, False{}) == K.SpanOk{0n, Nat.sub(extent, mag)} : K.SpanOut}

law select_extent_in_bounds:
  for +extent: Nat
  for +count: K.Signed
  for +is_take: Bool
  {spec_span_in_bounds(extent, K.select_extent(extent, count, is_take)) == True{} : Bool}

law take_concrete_pos:
  {K.select_extent(3n, K.Signed{K.Fwd{}, 2n}, True{}) == K.SpanOk{0n, 2n} : K.SpanOut}

law take_concrete_neg:
  {K.select_extent(3n, K.Signed{K.Rev{}, 1n}, True{}) == K.SpanOk{2n, 1n} : K.SpanOut}

law take_concrete_clamp_pos:
  {K.select_extent(3n, K.Signed{K.Fwd{}, 100n}, True{}) == K.SpanOk{0n, 3n} : K.SpanOut}

law take_concrete_clamp_neg:
  {K.select_extent(3n, K.Signed{K.Rev{}, 100n}, True{}) == K.SpanOk{0n, 3n} : K.SpanOut}

law take_concrete_zero:
  {K.select_extent(3n, K.Signed{K.Fwd{}, 0n}, True{}) == K.SpanCalc{} : K.SpanOut}

law drop_concrete_zero:
  {K.select_extent(3n, K.Signed{K.Fwd{}, 0n}, False{}) == K.SpanOk{0n, 3n} : K.SpanOut}

law drop_concrete_pos:
  {K.select_extent(3n, K.Signed{K.Fwd{}, 1n}, False{}) == K.SpanOk{1n, 2n} : K.SpanOut}

law drop_concrete_neg:
  {K.select_extent(3n, K.Signed{K.Rev{}, 1n}, False{}) == K.SpanOk{0n, 2n} : K.SpanOut}

law drop_concrete_exact:
  {K.select_extent(3n, K.Signed{K.Fwd{}, 3n}, False{}) == K.SpanCalc{} : K.SpanOut}

law drop_concrete_over:
  {K.select_extent(3n, K.Signed{K.Rev{}, 10n}, False{}) == K.SpanCalc{} : K.SpanOut}

# ---- 5. TOCOL / TOROW ----

law tocol_invalid_ignore_none:
  for +ignore: Nat
  for +kinds: List<&2, K.CellKind>
  for bad: {Nat.is_gt(ignore, 3n) == True{} : Bool}
  {K.tocol_filter(ignore, kinds) == None{} : Maybe<&2, List<&2, Nat>>}

law tocol_matches_spec:
  for +ignore: Nat
  for +kinds: List<&2, K.CellKind>
  {K.tocol_filter(ignore, kinds) == spec_tocol_filter(ignore, kinds) : Maybe<&2, List<&2, Nat>>}

law tocol_mode_0:
  {K.tocol_filter(0n, Con{K.Val{}, Con{K.Blank{}, Con{K.Err{}, Nil{}}}}) == Some{Con{0n, Con{1n, Con{2n, Nil{}}}}} : Maybe<&2, List<&2, Nat>>}

law tocol_mode_1:
  {K.tocol_filter(1n, Con{K.Val{}, Con{K.Blank{}, Con{K.Err{}, Nil{}}}}) == Some{Con{0n, Con{2n, Nil{}}}} : Maybe<&2, List<&2, Nat>>}

law tocol_mode_2:
  {K.tocol_filter(2n, Con{K.Val{}, Con{K.Blank{}, Con{K.Err{}, Nil{}}}}) == Some{Con{0n, Con{1n, Nil{}}}} : Maybe<&2, List<&2, Nat>>}

law tocol_mode_3:
  {K.tocol_filter(3n, Con{K.Val{}, Con{K.Blank{}, Con{K.Err{}, Nil{}}}}) == Some{Con{0n, Nil{}}} : Maybe<&2, List<&2, Nat>>}

law tocol_mode_4:
  for +k: Nat
  for +kinds: List<&2, K.CellKind>
  {K.tocol_filter(Nat.add(4n, k), kinds) == None{} : Maybe<&2, List<&2, Nat>>}

# ---- 6. WRAPROWS / WRAPCOLS ----

law plan_wrap_non_vector_value:
  for +by_rows: Bool
  for +src_rows: Nat
  for +src_cols: Nat
  for +wrap_count: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for nr: {Nat.is_eq(src_rows, 1n) == False{} : Bool}
  for nc: {Nat.is_eq(src_cols, 1n) == False{} : Bool}
  {K.plan_wrap(by_rows, src_rows, src_cols, wrap_count, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

law plan_wrap_zero_count_value:
  for +by_rows: Bool
  for +src_rows: Nat
  for +src_cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  {K.plan_wrap(by_rows, src_rows, src_cols, 0n, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

def spec_plan_wrap(+by_rows: Bool, +src_rows: Nat, +src_cols: Nat, +wrap_count: Nat, +max_col: Nat, +max_row: Nat, +max_cells: Nat) -> K.DimOut:
  Bool.pick(K.DimOut, Bool.and(Bool.or(Nat.is_eq(src_rows, 1n), Nat.is_eq(src_cols, 1n)), Nat.is_ge(wrap_count, 1n)), Bool.pick(K.DimOut, Nat.is_eq(src_rows, 1n), Bool.pick(K.DimOut, by_rows, spec_plan_rect(spec_ceil_div(src_cols, wrap_count), wrap_count, max_col, max_row, max_cells), spec_plan_rect(wrap_count, spec_ceil_div(src_cols, wrap_count), max_col, max_row, max_cells)), Bool.pick(K.DimOut, by_rows, spec_plan_rect(spec_ceil_div(src_rows, wrap_count), wrap_count, max_col, max_row, max_cells), spec_plan_rect(wrap_count, spec_ceil_div(src_rows, wrap_count), max_col, max_row, max_cells))), K.DimValue{})

def spec_wrap_slot(+vec_len: Nat, +wrap_count: Nat, by_rows: Bool, +r: Nat, +c: Nat) -> K.Slot:
  Bool.pick(K.Slot, by_rows, Bool.pick(K.Slot, Nat.is_lt(Nat.add(Nat.mul(r, wrap_count), c), vec_len), K.From{Nat.add(Nat.mul(r, wrap_count), c)}, K.Pad{}), Bool.pick(K.Slot, Nat.is_lt(Nat.add(Nat.mul(c, wrap_count), r), vec_len), K.From{Nat.add(Nat.mul(c, wrap_count), r)}, K.Pad{}))

law plan_wrap_row_matches_spec:
  for +by_rows: Bool
  for +src_cols: Nat
  for +wrap_count: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for pos: {Nat.is_ge(wrap_count, 1n) == True{} : Bool}
  {K.plan_wrap(by_rows, 1n, src_cols, wrap_count, max_col, max_row, max_cells) == spec_plan_wrap(by_rows, 1n, src_cols, wrap_count, max_col, max_row, max_cells) : K.DimOut}

law plan_wrap_col_matches_spec:
  for +by_rows: Bool
  for +src_rows: Nat
  for +wrap_count: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for pos: {Nat.is_ge(wrap_count, 1n) == True{} : Bool}
  {K.plan_wrap(by_rows, src_rows, 1n, wrap_count, max_col, max_row, max_cells) == spec_plan_wrap(by_rows, src_rows, 1n, wrap_count, max_col, max_row, max_cells) : K.DimOut}

law wrap_slot_by_rows:
  for +vec_len: Nat
  for +wrap_count: Nat
  for +r: Nat
  for +c: Nat
  {K.wrap_slot(vec_len, wrap_count, True{}, r, c) == spec_wrap_slot(vec_len, wrap_count, True{}, r, c) : K.Slot}

law wrap_slot_by_cols:
  for +vec_len: Nat
  for +wrap_count: Nat
  for +r: Nat
  for +c: Nat
  {K.wrap_slot(vec_len, wrap_count, False{}, r, c) == spec_wrap_slot(vec_len, wrap_count, False{}, r, c) : K.Slot}

law wrap_concrete_rows:
  {K.plan_wrap(True{}, 1n, 9n, 2n, 702n, 65536n, 100000n) == K.DimOk{5n, 2n} : K.DimOut}

law wrap_concrete_cols:
  {K.plan_wrap(False{}, 1n, 9n, 2n, 702n, 65536n, 100000n) == K.DimOk{2n, 5n} : K.DimOut}

law wrap_concrete_colvec:
  {K.plan_wrap(True{}, 3n, 1n, 2n, 702n, 65536n, 100000n) == K.DimOk{2n, 2n} : K.DimOut}

law wrap_concrete_matrix_err:
  {K.plan_wrap(True{}, 2n, 2n, 2n, 702n, 65536n, 100000n) == K.DimValue{} : K.DimOut}

law wrap_concrete_zero_err:
  {K.plan_wrap(True{}, 1n, 4n, 0n, 702n, 65536n, 100000n) == K.DimValue{} : K.DimOut}

law wrap_concrete_budget_err:
  {K.plan_wrap(True{}, 1n, 11n, 1n, 5n, 10n, 10n) == K.DimNum{} : K.DimOut}

law wrap_concrete_budget_ok:
  {K.plan_wrap(True{}, 1n, 10n, 1n, 5n, 10n, 10n) == K.DimOk{10n, 1n} : K.DimOut}

law wrap_slot_row_last:
  {K.wrap_slot(9n, 2n, True{}, 4n, 0n) == K.From{8n} : K.Slot}

law wrap_slot_row_pad:
  {K.wrap_slot(9n, 2n, True{}, 4n, 1n) == K.Pad{} : K.Slot}

law wrap_slot_col_last:
  {K.wrap_slot(9n, 2n, False{}, 1n, 3n) == K.From{7n} : K.Slot}

law wrap_slot_col_pad:
  {K.wrap_slot(9n, 2n, False{}, 1n, 4n) == K.Pad{} : K.Slot}

# ---- 7. EXPAND ----

law plan_expand_shrink_rows_value:
  for +src_rows: Nat
  for +src_cols: Nat
  for +req_rows: Nat
  for +req_cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for sr: {Nat.is_lt(req_rows, src_rows) == True{} : Bool}
  {K.plan_expand(src_rows, src_cols, req_rows, req_cols, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

law plan_expand_shrink_cols_value:
  for +src_rows: Nat
  for +src_cols: Nat
  for +req_rows: Nat
  for +req_cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for sc: {Nat.is_lt(req_cols, src_cols) == True{} : Bool}
  {K.plan_expand(src_rows, src_cols, req_rows, req_cols, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

law plan_expand_valid_matches_rect:
  for +src_rows: Nat
  for +src_cols: Nat
  for +req_rows: Nat
  for +req_cols: Nat
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  for gr: {Nat.is_ge(req_rows, src_rows) == True{} : Bool}
  for gc: {Nat.is_ge(req_cols, src_cols) == True{} : Bool}
  {K.plan_expand(src_rows, src_cols, req_rows, req_cols, max_col, max_row, max_cells) ==
    spec_plan_rect(req_rows, req_cols, max_col, max_row, max_cells) : K.DimOut}

law expand_is_src_matches_spec:
  for +src_rows: Nat
  for +src_cols: Nat
  for +r: Nat
  for +c: Nat
  {K.expand_is_src(src_rows, src_cols, r, c) == Bool.and(Nat.is_lt(r, src_rows), Nat.is_lt(c, src_cols)) : Bool}

law expand_concrete_shrink_r:
  {K.plan_expand(2n, 2n, 1n, 1000n, 702n, 65536n, 100000n) == K.DimValue{} : K.DimOut}

law expand_concrete_shrink_c:
  {K.plan_expand(2n, 2n, 1000n, 1n, 702n, 65536n, 100000n) == K.DimValue{} : K.DimOut}

law expand_concrete_same:
  {K.plan_expand(2n, 2n, 2n, 2n, 702n, 65536n, 100000n) == K.DimOk{2n, 2n} : K.DimOut}

law expand_concrete_grow:
  {K.plan_expand(2n, 2n, 3n, 4n, 702n, 65536n, 100000n) == K.DimOk{3n, 4n} : K.DimOut}

law expand_concrete_budget:
  {K.plan_expand(2n, 2n, 1000n, 1000n, 702n, 65536n, 100000n) == K.DimNum{} : K.DimOut}

law expand_src_inside:
  {K.expand_is_src(2n, 3n, 1n, 2n) == True{} : Bool}

law expand_src_row_pad:
  {K.expand_is_src(2n, 3n, 2n, 2n) == False{} : Bool}

law expand_src_col_pad:
  {K.expand_is_src(2n, 3n, 1n, 3n) == False{} : Bool}

# ---- 8. HSTACK / VSTACK ----

law plan_stack_empty_value:
  for +is_h: Bool
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  {K.plan_stack(is_h, Nil{}, max_col, max_row, max_cells) == K.DimValue{} : K.DimOut}

law plan_stack_matches_spec:
  for +is_h: Bool
  for +shapes: List<&2, K.Dims>
  for +max_col: Nat
  for +max_row: Nat
  for +max_cells: Nat
  {K.plan_stack(is_h, shapes, max_col, max_row, max_cells) ==
    spec_plan_stack(is_h, shapes, max_col, max_row, max_cells) : K.DimOut}

law stack_is_src_matches_spec:
  for +extent: Nat
  for +pos: Nat
  {K.stack_is_src(extent, pos) == Nat.is_lt(pos, extent) : Bool}

law stack_concrete_h:
  {K.plan_stack(True{}, Con{K.Dims{3n, 1n}, Con{K.Dims{2n, 1n}, Nil{}}}, 702n, 65536n, 100000n) == K.DimOk{3n, 2n} : K.DimOut}

law stack_concrete_v:
  {K.plan_stack(False{}, Con{K.Dims{1n, 2n}, Con{K.Dims{2n, 3n}, Nil{}}}, 702n, 65536n, 100000n) == K.DimOk{3n, 3n} : K.DimOut}

law stack_concrete_h_ok:
  {K.plan_stack(True{}, Con{K.Dims{1n, 700n}, Con{K.Dims{1n, 2n}, Nil{}}}, 702n, 65536n, 100000n) == K.DimOk{1n, 702n} : K.DimOut}

law stack_concrete_h_over:
  {K.plan_stack(True{}, Con{K.Dims{1n, 700n}, Con{K.Dims{1n, 3n}, Nil{}}}, 702n, 65536n, 100000n) == K.DimNum{} : K.DimOut}

law stack_concrete_v_budget:
  {K.plan_stack(False{}, Con{K.Dims{50001n, 1n}, Con{K.Dims{50001n, 1n}, Nil{}}}, 702n, 65536n, 100000n) == K.DimNum{} : K.DimOut}

law stack_src_inside:
  {K.stack_is_src(2n, 1n) == True{} : Bool}

law stack_src_outside:
  {K.stack_is_src(2n, 2n) == False{} : Bool}

# ---- Scalar coercion & variadic flattening (both directions) ----

law coerce_scalar_rejects_array:
  for +t: K.CoerceTarget
  {K.coerce_scalar(t, K.SOpArray{}) == K.ActRejectValue{} : K.CoerceAction}

law coerce_scalar_rejects_lambda:
  for +t: K.CoerceTarget
  {K.coerce_scalar(t, K.SOpLambda{}) == K.ActRejectValue{} : K.CoerceAction}

law coerce_scalar_rejects_other:
  for +t: K.CoerceTarget
  {K.coerce_scalar(t, K.SOpOther{}) == K.ActRejectValue{} : K.CoerceAction}

law coerce_scalar_preserves_err:
  for +t: K.CoerceTarget
  {K.coerce_scalar(t, K.SOpErr{}) == K.ActErr{} : K.CoerceAction}

law coerce_scalar_preserves_blank:
  for +t: K.CoerceTarget
  {K.coerce_scalar(t, K.SOpBlank{}) == K.ActBlank{} : K.CoerceAction}

law coerce_text_keeps_text:
  {K.coerce_scalar(K.CoerceText{}, K.SOpText{}) == K.ActKeep{} : K.CoerceAction}

law coerce_text_formats_num:
  {K.coerce_scalar(K.CoerceText{}, K.SOpNum{}) == K.ActFormatOrParse{} : K.CoerceAction}

law coerce_num_keeps_num:
  {K.coerce_scalar(K.CoerceNum{}, K.SOpNum{}) == K.ActKeep{} : K.CoerceAction}

law coerce_num_parses_text:
  {K.coerce_scalar(K.CoerceNum{}, K.SOpText{}) == K.ActFormatOrParse{} : K.CoerceAction}

law coerce_textfmt_keeps_text:
  {K.coerce_scalar(K.CoerceTextFormat{}, K.SOpText{}) == K.ActKeep{} : K.CoerceAction}

law coerce_textfmt_formats_num:
  {K.coerce_scalar(K.CoerceTextFormat{}, K.SOpNum{}) == K.ActFormatOrParse{} : K.CoerceAction}

law variadic_flattens_array:
  {K.variadic_item_action(K.SOpArray{}) == K.VarFlatten{} : K.VariadicAction}

law variadic_rejects_lambda:
  {K.variadic_item_action(K.SOpLambda{}) == K.VarRejectValue{} : K.VariadicAction}

law variadic_rejects_other:
  {K.variadic_item_action(K.SOpOther{}) == K.VarRejectValue{} : K.VariadicAction}

law variadic_passes_text:
  {K.variadic_item_action(K.SOpText{}) == K.VarScalar{} : K.VariadicAction}

law variadic_passes_num:
  {K.variadic_item_action(K.SOpNum{}) == K.VarScalar{} : K.VariadicAction}

law variadic_passes_blank:
  {K.variadic_item_action(K.SOpBlank{}) == K.VarScalar{} : K.VariadicAction}

law variadic_passes_err:
  {K.variadic_item_action(K.SOpErr{}) == K.VarScalar{} : K.VariadicAction}
