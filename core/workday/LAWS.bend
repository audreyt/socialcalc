import Base
import ./kernel.bend as K

# Specification helpers (Base and K's data types only; never K's internal functions).
# All helper names are prefixed with spec_ so LAWS.bend has zero collisions with kernel.bend.

def spec_pow2(d: Nat) -> Nat:
  match d:
    case 0n:
      1n
    case 1n:
      2n
    case 2n:
      4n
    case 3n:
      8n
    case 4n:
      16n
    case 5n:
      32n
    case _:
      64n

def spec_mask_bit(mask: Nat, dow: Nat) -> Bool:
  Nat.is_eq(Nat.mod(Nat.div(mask, spec_pow2(dow)), 2n), 1n)

# SocialCalc serial day 0=Sat, 1=Sun, 2=Mon..6=Fri mapped to Mon=0..Sun=6.
def spec_serial_dow(serial: Nat) -> Nat:
  Nat.mod(Nat.add(serial, 5n), 7n)

def spec_mem(+d: Nat, hs: List<&2, Nat>) -> Bool:
  match hs:
    case Nil{}:
      False{}
    case Con{h, rest}:
      Bool.or(Nat.is_eq(d, h), spec_mem(d, rest))

def spec_working(+serial: Nat, mask: Nat, hs: List<&2, Nat>) -> Bool:
  Bool.and(Bool.not(spec_mask_bit(mask, spec_serial_dow(serial))), Bool.not(spec_mem(serial, hs)))

def spec_has_open_day(+mask: Nat) -> Bool:
  Bool.or(Bool.not(spec_mask_bit(mask, 0n)),
    Bool.or(Bool.not(spec_mask_bit(mask, 1n)),
      Bool.or(Bool.not(spec_mask_bit(mask, 2n)),
        Bool.or(Bool.not(spec_mask_bit(mask, 3n)),
          Bool.or(Bool.not(spec_mask_bit(mask, 4n)),
            Bool.or(Bool.not(spec_mask_bit(mask, 5n)),
              Bool.not(spec_mask_bit(mask, 6n))))))))

# Independent formula for .INTL numeric weekend codes (1..7 pair, 11..17 single).
def spec_decode_code(+code: Nat) -> Maybe<&2, Nat>:
  Bool.pick(Maybe<&2, Nat>,
    Bool.and(Nat.is_le(1n, code), Nat.is_le(code, 7n)),
    Some{Nat.add(spec_pow2(Nat.mod(Nat.add(code, 4n), 7n)), spec_pow2(Nat.mod(Nat.add(code, 5n), 7n)))},
    Bool.pick(Maybe<&2, Nat>,
      Bool.and(Nat.is_le(11n, code), Nat.is_le(code, 17n)),
      Some{spec_pow2(Nat.mod(Nat.add(code, 2n), 7n))},
      None{}))

# Independent count of working days in inclusive [start, start + len - 1].
def spec_count_working(len: Nat, +start: Nat, +mask: Nat, +hs: List<&2, Nat>) -> Nat:
  match len:
    case 0n:
      0n
    case 1n+p:
      Nat.add(
        Bool.pick(Nat, spec_working(start, mask, hs), 1n, 0n),
        spec_count_working(p, Nat.add(start, 1n), mask, hs))

def spec_abs_diff(+a: Nat, +b: Nat) -> Nat:
  Bool.pick(Nat, Nat.is_le(a, b), Nat.sub(b, a), Nat.sub(a, b))

def spec_netdays_dir(+a: Nat, +b: Nat) -> Bool:
  Nat.is_lt(b, a)

# ---- 1. Weekend code decoding & legality ----

law decode_weekend_code_spec:
  for +code: Nat
  {K.decode_weekend_code(code) == spec_decode_code(code) : Maybe<&2, Nat>}

law decode_code_1:
  {K.decode_weekend_code(1n) == Some{96n} : Maybe<&2, Nat>}

law decode_code_2:
  {K.decode_weekend_code(2n) == Some{65n} : Maybe<&2, Nat>}

law decode_code_3:
  {K.decode_weekend_code(3n) == Some{3n} : Maybe<&2, Nat>}

law decode_code_4:
  {K.decode_weekend_code(4n) == Some{6n} : Maybe<&2, Nat>}

law decode_code_5:
  {K.decode_weekend_code(5n) == Some{12n} : Maybe<&2, Nat>}

law decode_code_6:
  {K.decode_weekend_code(6n) == Some{24n} : Maybe<&2, Nat>}

law decode_code_7:
  {K.decode_weekend_code(7n) == Some{48n} : Maybe<&2, Nat>}

law decode_code_11:
  {K.decode_weekend_code(11n) == Some{64n} : Maybe<&2, Nat>}

law decode_code_12:
  {K.decode_weekend_code(12n) == Some{1n} : Maybe<&2, Nat>}

law decode_code_13:
  {K.decode_weekend_code(13n) == Some{2n} : Maybe<&2, Nat>}

law decode_code_14:
  {K.decode_weekend_code(14n) == Some{4n} : Maybe<&2, Nat>}

law decode_code_15:
  {K.decode_weekend_code(15n) == Some{8n} : Maybe<&2, Nat>}

law decode_code_16:
  {K.decode_weekend_code(16n) == Some{16n} : Maybe<&2, Nat>}

law decode_code_17:
  {K.decode_weekend_code(17n) == Some{32n} : Maybe<&2, Nat>}

law decode_code_invalid_0:
  {K.decode_weekend_code(0n) == None{} : Maybe<&2, Nat>}

law decode_code_invalid_8:
  {K.decode_weekend_code(8n) == None{} : Maybe<&2, Nat>}

law decode_code_invalid_9:
  {K.decode_weekend_code(9n) == None{} : Maybe<&2, Nat>}

law decode_code_invalid_10:
  {K.decode_weekend_code(10n) == None{} : Maybe<&2, Nat>}

law decode_code_invalid_18:
  for +k: Nat
  {K.decode_weekend_code(Nat.add(18n, k)) == None{} : Maybe<&2, Nat>}

law decoded_code_is_legal:
  for +code: Nat
  for +m: Nat
  for h: {K.decode_weekend_code(code) == Some{m} : Maybe<&2, Nat>}
  {K.is_legal_mask(m) == True{} : Bool}

# ---- 2. Mask legality ----

law legal_mask_spec:
  for +mask: Nat
  {K.is_legal_mask(mask) == Nat.is_lt(mask, 127n) : Bool}

law legal_mask_0:
  {K.is_legal_mask(0n) == True{} : Bool}

law legal_mask_96:
  {K.is_legal_mask(96n) == True{} : Bool}

law legal_mask_126:
  {K.is_legal_mask(126n) == True{} : Bool}

law legal_mask_rejects_127:
  {K.is_legal_mask(127n) == False{} : Bool}

law legal_mask_rejects_128:
  for +k: Nat
  {K.is_legal_mask(Nat.add(127n, k)) == False{} : Bool}

law legal_mask_has_open_day:
  for +mask: Nat
  for ok: {K.is_legal_mask(mask) == True{} : Bool}
  {spec_has_open_day(mask) == True{} : Bool}

# ---- 3. Working day check ----

law working_day_spec:
  for +serial: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  {K.is_working_day(serial, mask, hs) == spec_working(serial, mask, hs) : Bool}

law working_day_sat_sun_cycle:
  {Bool.and(Bool.not(K.is_working_day(0n, 96n, Nil{})),
    Bool.and(Bool.not(K.is_working_day(1n, 96n, Nil{})),
      Bool.and(K.is_working_day(2n, 96n, Nil{}),
        Bool.and(K.is_working_day(3n, 96n, Nil{}),
          Bool.and(K.is_working_day(4n, 96n, Nil{}),
            Bool.and(K.is_working_day(5n, 96n, Nil{}),
              K.is_working_day(6n, 96n, Nil{}))))))) == True{} : Bool}

law working_day_holiday_blocks:
  for +serial: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  {K.is_working_day(serial, mask, serial <> hs) == False{} : Bool}

law working_day_all_off_mask:
  for +serial: Nat
  for +hs: List<&2, Nat>
  {K.is_working_day(serial, 127n, hs) == False{} : Bool}

law working_day_dup_holiday:
  for +serial: Nat
  for +mask: Nat
  for +h: Nat
  for +hs: List<&2, Nat>
  {K.is_working_day(serial, mask, h <> h <> hs) == K.is_working_day(serial, mask, h <> hs) : Bool}

law working_day_period_7:
  for +serial: Nat
  for +mask: Nat
  {K.is_working_day(Nat.add(serial, 7n), mask, Nil{}) == K.is_working_day(serial, mask, Nil{}) : Bool}

# ---- 4. workday_step laws ----

law workday_illegal_mask_none:
  for +start: Nat
  for +count: Nat
  for +dir: K.Dir
  for +mask: Nat
  for +hs: List<&2, Nat>
  for bad: {Nat.is_le(127n, mask) == True{} : Bool}
  {K.workday_step(start, count, dir, mask, hs) == None{} : Maybe<&2, Nat>}

law workday_zero_identity:
  for +start: Nat
  for +dir: K.Dir
  for +mask: Nat
  for +hs: List<&2, Nat>
  for ok: {Nat.is_lt(mask, 127n) == True{} : Bool}
  {K.workday_step(start, 0n, dir, mask, hs) == Some{start} : Maybe<&2, Nat>}

law workday_result_is_working:
  for +start: Nat
  for +c: Nat
  for +dir: K.Dir
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for h: {K.workday_step(start, 1n+c, dir, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {spec_working(res, mask, hs) == True{} : Bool}

law workday_forward_distance:
  for +start: Nat
  for +c: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for h: {K.workday_step(start, 1n+c, K.Forward{}, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {Nat.is_le(Nat.add(start, 1n+c), res) == True{} : Bool}

law workday_backward_distance:
  for +start: Nat
  for +c: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for h: {K.workday_step(start, 1n+c, K.Backward{}, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {Nat.is_le(Nat.add(res, 1n+c), start) == True{} : Bool}

law workday_forward_exact:
  for +start: Nat
  for +c: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for h: {K.workday_step(start, 1n+c, K.Forward{}, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {spec_count_working(Nat.sub(res, start), Nat.add(start, 1n), mask, hs) == 1n+c : Nat}

law workday_backward_exact:
  for +start: Nat
  for +c: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +res: Nat
  for h: {K.workday_step(start, 1n+c, K.Backward{}, mask, hs) == Some{res} : Maybe<&2, Nat>}
  {spec_count_working(Nat.sub(start, res), res, mask, hs) == 1n+c : Nat}

law workday_forward_skips_weekend:
  {K.workday_step(6n, 1n, K.Forward{}, 96n, Nil{}) == Some{9n} : Maybe<&2, Nat>}

law workday_backward_skips_weekend:
  {K.workday_step(9n, 1n, K.Backward{}, 96n, Nil{}) == Some{6n} : Maybe<&2, Nat>}

law workday_forward_skips_holiday:
  {K.workday_step(2n, 1n, K.Forward{}, 96n, 3n <> Nil{}) == Some{4n} : Maybe<&2, Nat>}

law workday_forward_skips_holiday_full_week:
  {K.workday_step(2n, 1n, K.Forward{}, 126n, 9n <> Nil{}) == Some{16n} : Maybe<&2, Nat>}

law workday_backward_underflow_sat:
  {K.workday_step(0n, 1n, K.Backward{}, 96n, Nil{}) == None{} : Maybe<&2, Nat>}

law workday_backward_underflow_mon:
  {K.workday_step(2n, 1n, K.Backward{}, 96n, Nil{}) == None{} : Maybe<&2, Nat>}

law workday_forward_from_weekend:
  {K.workday_step(0n, 1n, K.Forward{}, 96n, Nil{}) == Some{2n} : Maybe<&2, Nat>}

# ---- 5. networkdays_count laws ----

law networkdays_illegal_mask_none:
  for +a: Nat
  for +b: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for bad: {Nat.is_le(127n, mask) == True{} : Bool}
  {K.networkdays_count(a, b, mask, hs) == None{} : Maybe<&2, K.NetDays>}

law networkdays_forward_spec:
  for +a: Nat
  for +b: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for ok: {Nat.is_lt(mask, 127n) == True{} : Bool}
  for le: {Nat.is_le(a, b) == True{} : Bool}
  {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{False{}, spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs)}} : Maybe<&2, K.NetDays>}

law networkdays_backward_spec:
  for +a: Nat
  for +b: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for ok: {Nat.is_lt(mask, 127n) == True{} : Bool}
  for gt: {Nat.is_lt(b, a) == True{} : Bool}
  {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{True{}, spec_count_working(Nat.add(Nat.sub(a, b), 1n), b, mask, hs)}} : Maybe<&2, K.NetDays>}

law networkdays_symmetry:
  for +a: Nat
  for +b: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +c: Nat
  for lt: {Nat.is_lt(a, b) == True{} : Bool}
  for h: {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{False{}, c}} : Maybe<&2, K.NetDays>}
  {K.networkdays_count(b, a, mask, hs) == Some{K.NetDays{True{}, c}} : Maybe<&2, K.NetDays>}

law networkdays_bound:
  for +a: Nat
  for +b: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +neg: Bool
  for +c: Nat
  for h: {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{neg, c}} : Maybe<&2, K.NetDays>}
  {Nat.is_le(c, Nat.add(spec_abs_diff(a, b), 1n)) == True{} : Bool}

law networkdays_same_day:
  for +a: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for ok: {Nat.is_lt(mask, 127n) == True{} : Bool}
  {K.networkdays_count(a, a, mask, hs) == Some{K.NetDays{False{}, Bool.pick(Nat, spec_working(a, mask, hs), 1n, 0n)}} : Maybe<&2, K.NetDays>}

law networkdays_dir_flag:
  for +a: Nat
  for +b: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for +neg: Bool
  for +c: Nat
  for h: {K.networkdays_count(a, b, mask, hs) == Some{K.NetDays{neg, c}} : Maybe<&2, K.NetDays>}
  {neg == spec_netdays_dir(a, b) : Bool}

law networkdays_add_right:
  for +a: Nat
  for +b: Nat
  for +mask: Nat
  for +hs: List<&2, Nat>
  for ok: {Nat.is_lt(mask, 127n) == True{} : Bool}
  for +le: {Nat.is_le(a, b) == True{} : Bool}
  {K.networkdays_count(a, Nat.add(b, 1n), mask, hs) == Some{K.NetDays{False{}, Nat.add(spec_count_working(Nat.add(Nat.sub(b, a), 1n), a, mask, hs), Bool.pick(Nat, spec_working(Nat.add(b, 1n), mask, hs), 1n, 0n))}} : Maybe<&2, K.NetDays>}

law networkdays_week_sat_sun:
  {K.networkdays_count(0n, 6n, 96n, Nil{}) == Some{K.NetDays{False{}, 5n}} : Maybe<&2, K.NetDays>}

law networkdays_reversed_week:
  {K.networkdays_count(6n, 0n, 96n, Nil{}) == Some{K.NetDays{True{}, 5n}} : Maybe<&2, K.NetDays>}

law networkdays_with_holiday:
  {K.networkdays_count(2n, 4n, 96n, 3n <> Nil{}) == Some{K.NetDays{False{}, 2n}} : Maybe<&2, K.NetDays>}

law networkdays_same_day_weekend:
  {K.networkdays_count(0n, 0n, 96n, Nil{}) == Some{K.NetDays{False{}, 0n}} : Maybe<&2, K.NetDays>}

law networkdays_same_day_working:
  {K.networkdays_count(2n, 2n, 96n, Nil{}) == Some{K.NetDays{False{}, 1n}} : Maybe<&2, K.NetDays>}
