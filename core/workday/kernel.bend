import Base

# SocialCalc WORKDAY / WORKDAY.INTL / NETWORKDAYS / NETWORKDAYS.INTL kernel.
# Pure integer-serial, 7-bit Mon..Sun weekend-mask, and holiday-list stepping.
# All list and day-stepping loops are direct self-tail-recursive.

type Dir is Data:
  Forward{}
  Backward{}

type NetDays is Data:
  NetDays{neg: Bool, count: Nat}

# Decode a numeric weekend code (1..7 two-day pairs, 11..17 single day) into a
# 7-bit Mon(bit 0)..Sun(bit 6) mask where bit 1 marks a non-working day.
def decode_weekend_code(code: Nat) -> Maybe<&2, Nat>:
  match code:
    case 1n:
      Some{96n}
    case 2n:
      Some{65n}
    case 3n:
      Some{3n}
    case 4n:
      Some{6n}
    case 5n:
      Some{12n}
    case 6n:
      Some{24n}
    case 7n:
      Some{48n}
    case 11n:
      Some{64n}
    case 12n:
      Some{1n}
    case 13n:
      Some{2n}
    case 14n:
      Some{4n}
    case 15n:
      Some{8n}
    case 16n:
      Some{16n}
    case 17n:
      Some{32n}
    case _:
      None{}

# Legal 7-bit mask: 0..126 (rejects 127 = all days non-working and >= 128).
def is_legal_mask(mask: Nat) -> Bool:
  Nat.is_lt(mask, 127n)

# Power of two for weekday index 0..6 (Mon..Sun).
def pow2_dow(dow: Nat) -> Nat:
  match dow:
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

# SocialCalc serial day-of-week: 0=Sat, 1=Sun, 2=Mon, ..., 6=Fri
# mapped to Mon=0..Sun=6: (serial + 5) mod 7.
def iso_dow(serial: Nat) -> Nat:
  Nat.mod(Nat.add(serial, 5n), 7n)

# Bit test on a 7-bit Mon..Sun mask without bitwise operators.
def mask_day_off(mask: Nat, dow: Nat) -> Bool:
  Nat.is_eq(Nat.mod(Nat.div(mask, pow2_dow(dow)), 2n), 1n)

# Tail-recursive holiday list membership (unsorted, duplicates allowed).
def is_holiday_go(hs: List<&2, Nat>, +d: Nat, found: Bool) -> Bool:
  match hs:
    case Nil{}:
      found
    case Con{h, rest}:
      is_holiday_go(rest, d, Bool.or(found, Nat.is_eq(d, h)))

def is_working_day_if(off: Bool, serial: Nat, holidays: List<&2, Nat>) -> Bool:
  match off:
    case True{}:
      False{}
    case False{}:
      Bool.not(is_holiday_go(holidays, serial, False{}))

# True iff serial is neither masked off as a weekend nor listed in holidays.
def is_working_day(+serial: Nat, mask: Nat, holidays: List<&2, Nat>) -> Bool:
  is_working_day_if(mask_day_off(mask, iso_dow(serial)), serial, holidays)

# Tail-recursive list length.
def list_len_go(hs: List<&2, Nat>, acc: Nat) -> Nat:
  match hs:
    case Nil{}:
      acc
    case Con{_, rest}:
      list_len_go(rest, Nat.add(acc, 1n))

def dec_if_working(working: Bool, +rem_prev: Nat) -> Nat:
  match working:
    case True{}:
      rem_prev
    case False{}:
      Nat.add(rem_prev, 1n)

def inc_if_working(working: Bool, acc: Nat) -> Nat:
  match working:
    case True{}:
      Nat.add(acc, 1n)
    case False{}:
      acc

# Tail-recursive workday stepping loop with explicit structurally decreasing fuel.
def workday_step_go(
  fuel: Nat, remaining: Nat, dir: Dir, +cur: Nat, +mask: Nat, +holidays: List<&2, Nat>
) -> Maybe<&2, Nat>:
  match fuel:
    case 0n:
      match remaining:
        case 0n:
          Some{cur}
        case _:
          None{}
    case 1n+fuel_prev:
      match remaining:
        case 0n:
          Some{cur}
        case 1n+rem_prev:
          match dir:
            case Forward{}:
              workday_step_go(
                fuel_prev,
                dec_if_working(is_working_day(Nat.add(cur, 1n), mask, holidays), rem_prev),
                Forward{},
                Nat.add(cur, 1n),
                mask,
                holidays,
              )
            case Backward{}:
              match cur:
                case 0n:
                  None{}
                case 1n+cur_prev:
                  workday_step_go(
                    fuel_prev,
                    dec_if_working(is_working_day(cur_prev, mask, holidays), rem_prev),
                    Backward{},
                    cur_prev,
                    mask,
                    holidays,
                  )

def workday_step_if(
  legal: Bool, start_serial: Nat, +count: Nat, dir: Dir, mask: Nat, +holidays: List<&2, Nat>
) -> Maybe<&2, Nat>:
  match legal:
    case False{}:
      None{}
    case True{}:
      workday_step_go(Nat.mul(7n, Nat.add(count, list_len_go(holidays, 0n))), count, dir, start_serial, mask, holidays)

# Step `count` working days from `start_serial` in direction `dir`.
# Rejects illegal masks (>= 127) and backward underflow below serial 0 with None.
# For legal masks, every 7 calendar days contain at least 1 non-weekend day, so
# fuel = 7 * (count + len(holidays)) always suffices to step forward.
def workday_step(
  start_serial: Nat, count: Nat, dir: Dir, +mask: Nat, holidays: List<&2, Nat>
) -> Maybe<&2, Nat>:
  workday_step_if(is_legal_mask(mask), start_serial, count, dir, mask, holidays)

# Tail-recursive working-day counter over inclusive range [cur, cur + rem - 1].
def networkdays_go(
  rem: Nat, +cur: Nat, +mask: Nat, +holidays: List<&2, Nat>, acc: Nat
) -> Nat:
  match rem:
    case 0n:
      acc
    case 1n+rem_prev:
      networkdays_go(
        rem_prev,
        Nat.add(cur, 1n),
        mask,
        holidays,
        inc_if_working(is_working_day(cur, mask, holidays), acc),
      )

def networkdays_dir(
  forward: Bool, +start_serial: Nat, +end_serial: Nat, mask: Nat, holidays: List<&2, Nat>
) -> Maybe<&2, NetDays>:
  match forward:
    case True{}:
      Some{NetDays{False{}, networkdays_go(Nat.add(Nat.sub(end_serial, start_serial), 1n), start_serial, mask, holidays, 0n)}}
    case False{}:
      Some{NetDays{True{}, networkdays_go(Nat.add(Nat.sub(start_serial, end_serial), 1n), end_serial, mask, holidays, 0n)}}

def networkdays_if(
  legal: Bool, +start_serial: Nat, +end_serial: Nat, mask: Nat, holidays: List<&2, Nat>
) -> Maybe<&2, NetDays>:
  match legal:
    case False{}:
      None{}
    case True{}:
      networkdays_dir(Nat.is_le(start_serial, end_serial), start_serial, end_serial, mask, holidays)

# Signed count of working days in inclusive [start_serial, end_serial].
# Rejects illegal masks (>= 127) with None.
def networkdays_count(
  start_serial: Nat, end_serial: Nat, +mask: Nat, holidays: List<&2, Nat>
) -> Maybe<&2, NetDays>:
  networkdays_if(is_legal_mask(mask), start_serial, end_serial, mask, holidays)
