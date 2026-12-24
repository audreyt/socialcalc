// Generated from core/formula-ref/kernel.bend (proved by LAWS.bend and PROOF.bend) — do not edit.
// Regenerate with: node scripts/core.mjs build
// Runtime helpers emitted by Bend 2.0.41 (https://github.com/bendlang/bend): Copyright 2026 HigherOrderCO, Apache-2.0 (see LICENSE.txt and LEGAL.txt).
/** @type {FormulaRefKernelApi} */
const FormulaRefKernel = (function () {
"use strict";
function word_to_u32(w) {
  let x = 0;
  for (let i = 0; w.$ === "WCon"; i++) {
    x |= Number(w.head) << i;
    w = w.tail;
  }
  return x >>> 0;
}

function u32_to_word(x) {
  let w = {$: "WNil"};
  for (let i = 31; i >= 0; i--) {
    w = {$: "WCon", head: ((x >>> i) & 1) === 1, tail: w};
  }
  return w;
}

function cmp_new(a, b) {
  return {$: a < b ? "LT" : a === b ? "EQ" : "GT"};
}

function tup_new(a, b) {
  return {$: "Tuple", fst: a, snd: b};
}

function nat_divmod(a, b) {
  return tup_new(b && Math.trunc(a / b), b ? a % b : a);
}

function nat_chk(n) {
  if (n > 281474976710655) {
    throw "bend: a Nat past the largest immediate 2^48-1";
  }
  return n;
}

function nat_in(n) {
  if (!Number.isInteger(n) || n < 0 || n > 2 ** 53) {
    throw "bend: expected a Nat host number: an integer from 0 to 2^53";
  }
  return n;
}

function f32_show(x) {
  let s = "nan";
  for (let p = 1; x === x && p <= 9 && f32_round(s) !== x; p += 1) {
    s = String(Number(x.toExponential(p - 1)));
  }
  return (Object.is(x, -0) ? "-0" : s).replace("Infinity", "inf");
}

function f32_bits(x) {
  return new Uint32Array(new Float32Array([x]).buffer)[0];
}

function f32_from_bits(u) {
  return new Float32Array(new Uint32Array([u]).buffer)[0];
}

function f32_read(s) {
  const re = /^[\t\n\v\f\r ]*[+-]?((\d+(?:\.\d*)?|\.\d+)(e[+-]?\d+)?|inf(inity)?|nan)$/i;
  return re.test(s) ? {$: "Some", value: f32_round(
    s.replace(/inf\w*/i, "Infinity"))} : {$: "None"};
}

const f32_round = function f32_round(s) {
  const d = Number(s);
  const a = Math.abs(d);
  const f = Math.fround(a);
  const g = 2 * a - Math.min(f, 2 ** 128);
  if (g === f || Math.fround(g) !== g || g === Infinity) {
    return Math.sign(d) * f;
  }
  let k = 0;
  while (a * 2 ** k % 1 !== 0) {
    k += 1;
  }
  const [, i, r, e] = /(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i.exec(s);
  const n = Number(e ?? 0) - r.length;
  const x = BigInt(i + r) * 2n ** BigInt(k) * 10n ** BigInt(Math.max(n, 0));
  const y = BigInt(a * 2 ** k) * 10n ** BigInt(Math.max(-n, 0));
  return Math.sign(d) * (x === y || x > y !== g > f ? f : g);
};

const char_new = function char_new(c) {
  return c < 55296 ? String.fromCharCode(c) : c >= 57344 && c <= 1114111 ? String.fromCodePoint(c) : String.fromCharCode(56320, c >>> 22, c >>> 11 & 2047, c & 2047);
};

function char_len(s, at = 0) {
  const c = s.codePointAt(at);
  return c === 0xDC00 ? 4 : c > 0xFFFF ? 2 : 1;
}

function char_code(s) {
  return s.length < 4 ? s.codePointAt(0)
    : (s.charCodeAt(1) << 22 | s.charCodeAt(2) << 11 | s.charCodeAt(3)) >>> 0;
}

function string_contains(s, p) {
  // A match starts at a Char, not inside a packed U32 code.
  for (let at = 0; at <= s.length; at += char_len(s, at)) {
    if (s.startsWith(p, at)) {
      return true;
    }
  }
  return false;
}

function str_out(s) {
  return s.replace(/\uDC00[^]{3}/gu, "\uFFFD");
}

function str_in(s) {
  return s.replace(/\p{Cs}/gu, "\uFFFD");
}

// Array
// =====

function array_new(d, v, lgs) {
  if (d > 31 - lgs) {
    throw "bend: an array past the deepest block class 31 (depth + log2 words per cell)";
  }
  return Array(2 ** d).fill(v);
}

function array_node(a, b) {
  if (a.length !== b.length) {
    throw "bend: runtime fail-stop";
  }
  return a.concat(b);
}

function array_swap(a, i, v) {
  const old = a[i &= a.length - 1];
  a[i] = v;
  return tup_new(a, old);
}

// Run
// ===

function run_tail(f, x) {
  return {$: "$JMP", f: f.j?.f === f ? f.j : f, x};
}

function run_clo(j) {
  const f = (x) => run_loop(j(x));
  f.j = j;
  j.f = f;
  return f;
}

function run_loop(r) {
  while (r !== null && typeof r === "object" && r.$ === "$JMP") {
    r = r.f(r.x);
  }
  return r;
}

function run_lib(f, n) {
  return (...a) => a.length < n ? run_lib((...b) => f(...a, ...b), n - a.length)
    : run_loop(f(...a));
}

// Effect
// ======

const $0eff = Object.create(null);
const io_file_append = new Set();

function io_eff(k, run) {
  if (arguments.length > 2) {
    throw new Error("bend: " + k + " takes no need: an effect that waits parks itself");
  }
  if (k in $0eff) {
    throw new Error("bend: two effects register " + k);
  }
  $0eff[k] = run;
}
// Program
// =======

function $in_grid(_col_0, _row_0) {
  return $Bool_and($$Nat_is_le(1, _col_0), $$Bool_and($$Nat_is_le(_col_0, (702 )), $$Nat_is_le(1, _row_0)));
}

function $grid_cell_if(_ok_0, _acol_0, _col_0, _arow_0, _row_0) {
  if (_ok_0) {
    return {$: "Cell", "acol": _acol_0, "col": _col_0, "arow": _arow_0, "row": _row_0};
  } else {
    return {$: "Dead"};
  }
}

function $grid_cell(_acol_0, _col_0, _arow_0, _row_0) {
  return $grid_cell_if($$in_grid(_col_0, _row_0), _acol_0, _col_0, _arow_0, _row_0);
}

function $next_q(_t_0, _q_0) {
  if (_t_0.$ === "Bang") {
    return true;
  } else if (_t_0.$ === "Sign") {
    return false;
  } else {
    return _q_0;
  }
}

function $insert_axis_if(_front_0, _n_0, _by_0) {
  if (_front_0) {
    return _n_0;
  } else {
    return nat_chk(_by_0 + _n_0);
  }
}

function $insert_axis(_n_0, _at_0, _by_0) {
  return $insert_axis_if((_n_0 < _at_0), _n_0, _by_0);
}

function $remove_axis_past(_inside_0, _n_0, _by_0) {
  if (_inside_0) {
    return {$: "None"};
  } else {
    return {$: "Some", "value": (_n_0 < _by_0 ? 0 : _n_0 - _by_0)};
  }
}

function $remove_axis_if(_front_0, _n_0, _at_0, _by_0) {
  if (_front_0) {
    return {$: "Some", "value": _n_0};
  } else {
    const _x_0 = nat_chk(_by_0 + _at_0);
    return $remove_axis_past((_n_0 < _x_0), _n_0, _by_0);
  }
}

function $remove_axis(_n_0, _at_0, _by_0) {
  return $remove_axis_if((_n_0 < _at_0), _n_0, _at_0, _by_0);
}

function $edit_axis(_e_0, _n_0) {
  if (_e_0.$ === "Same") {
    return {$: "Some", "value": _n_0};
  } else if (_e_0.$ === "Insert") {
    const _at_0 = _e_0["at"];
    const _by_0 = _e_0["by"];
    return {$: "Some", "value": $$insert_axis(_n_0, _at_0, _by_0)};
  } else {
    const _at_1 = _e_0["at"];
    const _by_1 = _e_0["by"];
    return $remove_axis(_n_0, _at_1, _by_1);
  }
}

function $adjust_pair(_mc_0, _mr_0, _acol_0, _arow_0) {
  if (_mc_0.$ === "Some") {
    const _col_0 = _mc_0["value"];
    if (_mr_0.$ === "Some") {
      const _row_0 = _mr_0["value"];
      return $grid_cell(_acol_0, _col_0, _arow_0, _row_0);
    } else {
      return {$: "Dead"};
    }
  } else {
    return {$: "Dead"};
  }
}

function $adjust_cell(_q_0, _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0) {
  if (_q_0) {
    return $grid_cell(_acol_0, _col_0, _arow_0, _row_0);
  } else {
    return $adjust_pair($$edit_axis(_cols_0, _col_0), $$edit_axis(_rows_0, _row_0), _acol_0, _arow_0);
  }
}

function $adjust_tok(_q_0, _t_0, _cols_0, _rows_0) {
  if (_t_0.$ === "Cell") {
    const _acol_0 = _t_0["acol"];
    const _col_0 = _t_0["col"];
    const _arow_0 = _t_0["arow"];
    const _row_0 = _t_0["row"];
    return $adjust_cell(_q_0, _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0);
  } else {
    return _t_0;
  }
}

function $adjust_go($0, $1, $2, $3, $4) {
  for (;;) {
    {
      const _ts_0 = $0;
      const _q_0 = $1;
      const _cols_0 = $2;
      const _rows_0 = $3;
      const _acc_0 = $4;
      if (_ts_0.$ === "Nil") {
        return $List_reverse(_acc_0);
      } else {
        const _t_0 = _ts_0["head"];
        const _rest_0 = _ts_0["tail"];
        $0 = _rest_0;
        $1 = $$next_q(_t_0, _q_0);
        $2 = _cols_0;
        $3 = _rows_0;
        $4 = {$: "Con", "head": $$adjust_tok(_q_0, _t_0, _cols_0, _rows_0), "tail": _acc_0};
        continue;
      }
    }
  }
}

function $adjust(_ts_0, _cols_0, _rows_0) {
  return $adjust_go(_ts_0, false, _cols_0, _rows_0, {$: "Nil"});
}

function $in_band(_b_0, _col_0, _row_0) {
  const _left_0 = _b_0["left"];
  const _right_0 = _b_0["right"];
  const _top_0 = _b_0["top"];
  const _bottom_0 = _b_0["bottom"];
  return $Bool_and($$Nat_is_le(_left_0, _col_0), $$Bool_and($$Nat_is_le(_col_0, _right_0), $$Bool_and($$Nat_is_le(_top_0, _row_0), $$Nat_is_le(_row_0, _bottom_0))));
}

function $shift_nat(_s_0, _n_0) {
  if (_s_0.$ === "Up") {
    const _by_0 = _s_0["by"];
    return nat_chk(_by_0 + _n_0);
  } else {
    const _by_1 = _s_0["by"];
    return (_n_0 < _by_1 ? 0 : _n_0 - _by_1);
  }
}

function $shift_leg(_locked_0, _s_0, _n_0) {
  if (_locked_0) {
    return _n_0;
  } else {
    return $shift_nat(_s_0, _n_0);
  }
}

function $offset_active(_band_0, _q_0, _col_0, _row_0) {
  if (_band_0.$ === "None") {
    return true;
  } else {
    const _b_0 = _band_0["value"];
    if (_q_0) {
      return false;
    } else {
      return $in_band(_b_0, _col_0, _row_0);
    }
  }
}

function $offset_cell_if(_active_0, _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0) {
  if (_active_0) {
    return $grid_cell(_acol_0, $$shift_leg(_acol_0, _cols_0, _col_0), _arow_0, $$shift_leg(_arow_0, _rows_0, _row_0));
  } else {
    return $grid_cell(_acol_0, _col_0, _arow_0, _row_0);
  }
}

function $offset_tok(_q_0, _t_0, _cols_0, _rows_0, _band_0) {
  if (_t_0.$ === "Cell") {
    const _acol_0 = _t_0["acol"];
    const _col_0 = _t_0["col"];
    const _arow_0 = _t_0["arow"];
    const _row_0 = _t_0["row"];
    return $offset_cell_if($$offset_active(_band_0, _q_0, _col_0, _row_0), _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0);
  } else {
    return _t_0;
  }
}

function $offset_go($0, $1, $2, $3, $4, $5) {
  for (;;) {
    {
      const _ts_0 = $0;
      const _q_0 = $1;
      const _cols_0 = $2;
      const _rows_0 = $3;
      const _band_0 = $4;
      const _acc_0 = $5;
      if (_ts_0.$ === "Nil") {
        return $List_reverse(_acc_0);
      } else {
        const _t_0 = _ts_0["head"];
        const _rest_0 = _ts_0["tail"];
        $0 = _rest_0;
        $1 = $$next_q(_t_0, _q_0);
        $2 = _cols_0;
        $3 = _rows_0;
        $4 = _band_0;
        $5 = {$: "Con", "head": $$offset_tok(_q_0, _t_0, _cols_0, _rows_0, _band_0), "tail": _acc_0};
        continue;
      }
    }
  }
}

function $offset(_ts_0, _cols_0, _rows_0, _band_0) {
  return $offset_go(_ts_0, false, _cols_0, _rows_0, _band_0, {$: "Nil"});
}

function $replace_cell(_q_0, _acol_0, _arow_0, _to_0) {
  if (!_q_0) {
    if (_to_0.$ === "Some") {
      const _t_0 = _to_0["value"];
      const _tc_0 = _t_0["col"];
      const _tr_0 = _t_0["row"];
      return {$: "Some", "value": {$: "Cell", "acol": _acol_0, "col": _tc_0, "arow": _arow_0, "row": _tr_0}};
    } else {
      return {$: "None"};
    }
  } else {
    return {$: "None"};
  }
}

function $replace_step(_q_0, _t_0, _to_0) {
  if (_t_0.$ === "Cell") {
    const _acol_0 = _t_0["acol"];
    const _arow_0 = _t_0["arow"];
    return $replace_cell(_q_0, _acol_0, _arow_0, _to_0);
  } else {
    return {$: "None"};
  }
}

function $replace_go($0, $1, $2) {
  for (;;) {
    {
      const _rs_0 = $0;
      const _q_0 = $1;
      const _acc_0 = $2;
      if (_rs_0.$ === "Nil") {
        return $List_reverse(_acc_0);
      } else {
        const _t_0 = _rs_0["head"];
        const _t_1 = _t_0["tok"];
        const _to_0 = _t_0["to"];
        const _rest_0 = _rs_0["tail"];
        $0 = _rest_0;
        $1 = $$next_q(_t_1, _q_0);
        $2 = {$: "Con", "head": $$replace_step(_q_0, _t_1, _to_0), "tail": _acc_0};
        continue;
      }
    }
  }
}

function $replace(_rs_0) {
  return $replace_go(_rs_0, false, {$: "Nil"});
}

function $Bool_and(_a_0, _b_0) {
  if (!_a_0) {
    return false;
  } else {
    return _b_0;
  }
}

function $Nat_is_le(_a_0, _b_0) {
  return $Cmp_is_le(cmp_new(_a_0, _b_0));
}

function $List_reverse(_xs_0) {
  return $List_reverse_go(_xs_0, {$: "Nil"});
}

function $Cmp_is_le(_c_0) {
  if (_c_0.$ === "GT") {
    return false;
  } else {
    return true;
  }
}

function $List_reverse_go($0, $1) {
  for (;;) {
    {
      const _xs_0 = $0;
      const _acc_0 = $1;
      if (_xs_0.$ === "Nil") {
        return _acc_0;
      } else {
        const _h_0 = _xs_0["head"];
        const _t_0 = _xs_0["tail"];
        $0 = _t_0;
        $1 = {$: "Con", "head": _h_0, "tail": _acc_0};
        continue;
      }
    }
  }
}

const $$Nat_is_le = $Nat_is_le;
const $$Bool_and = $Bool_and;
const $$in_grid = $in_grid;
const $$insert_axis = $insert_axis;
const $$edit_axis = $edit_axis;
const $$next_q = $next_q;
const $$adjust_tok = $adjust_tok;
const $$shift_leg = $shift_leg;
const $$offset_active = $offset_active;
const $$offset_tok = $offset_tok;
const $$replace_step = $replace_step;
return {
  "in_grid": run_lib((a0,a1) => run_loop($in_grid(nat_in(a0),nat_in(a1))), 2),
  "grid_cell.if": run_lib((a0,a1,a2,a3,a4) => run_loop($grid_cell_if(a0,a1,nat_in(a2),a3,nat_in(a4))), 5),
  "grid_cell": run_lib((a0,a1,a2,a3) => run_loop($grid_cell(a0,nat_in(a1),a2,nat_in(a3))), 4),
  "next_q": run_lib((a0,a1) => run_loop($next_q(a0,a1)), 2),
  "insert_axis.if": run_lib((a0,a1,a2) => run_loop($insert_axis_if(a0,nat_in(a1),nat_in(a2))), 3),
  "insert_axis": run_lib((a0,a1,a2) => run_loop($insert_axis(nat_in(a0),nat_in(a1),nat_in(a2))), 3),
  "remove_axis.past": run_lib((a0,a1,a2) => run_loop($remove_axis_past(a0,nat_in(a1),nat_in(a2))), 3),
  "remove_axis.if": run_lib((a0,a1,a2,a3) => run_loop($remove_axis_if(a0,nat_in(a1),nat_in(a2),nat_in(a3))), 4),
  "remove_axis": run_lib((a0,a1,a2) => run_loop($remove_axis(nat_in(a0),nat_in(a1),nat_in(a2))), 3),
  "edit_axis": run_lib((a0,a1) => run_loop($edit_axis(a0,nat_in(a1))), 2),
  "adjust_pair": run_lib((a0,a1,a2,a3) => run_loop($adjust_pair(a0,a1,a2,a3)), 4),
  "adjust_cell": run_lib((a0,a1,a2,a3,a4,a5,a6) => run_loop($adjust_cell(a0,a1,nat_in(a2),a3,nat_in(a4),a5,a6)), 7),
  "adjust_tok": run_lib((a0,a1,a2,a3) => run_loop($adjust_tok(a0,a1,a2,a3)), 4),
  "adjust.go": run_lib((a0,a1,a2,a3,a4) => run_loop($adjust_go(a0,a1,a2,a3,a4)), 5),
  "adjust": run_lib((a0,a1,a2) => run_loop($adjust(a0,a1,a2)), 3),
  "in_band": run_lib((a0,a1,a2) => run_loop($in_band(a0,nat_in(a1),nat_in(a2))), 3),
  "shift_nat": run_lib((a0,a1) => run_loop($shift_nat(a0,nat_in(a1))), 2),
  "shift_leg": run_lib((a0,a1,a2) => run_loop($shift_leg(a0,a1,nat_in(a2))), 3),
  "offset_active": run_lib((a0,a1,a2,a3) => run_loop($offset_active(a0,a1,nat_in(a2),nat_in(a3))), 4),
  "offset_cell.if": run_lib((a0,a1,a2,a3,a4,a5,a6) => run_loop($offset_cell_if(a0,a1,nat_in(a2),a3,nat_in(a4),a5,a6)), 7),
  "offset_tok": run_lib((a0,a1,a2,a3,a4) => run_loop($offset_tok(a0,a1,a2,a3,a4)), 5),
  "offset.go": run_lib((a0,a1,a2,a3,a4,a5) => run_loop($offset_go(a0,a1,a2,a3,a4,a5)), 6),
  "offset": run_lib((a0,a1,a2,a3) => run_loop($offset(a0,a1,a2,a3)), 4),
  "replace_cell": run_lib((a0,a1,a2,a3) => run_loop($replace_cell(a0,a1,a2,a3)), 4),
  "replace_step": run_lib((a0,a1,a2) => run_loop($replace_step(a0,a1,a2)), 3),
  "replace.go": run_lib((a0,a1,a2) => run_loop($replace_go(a0,a1,a2)), 3),
  "replace": run_lib((a0) => run_loop($replace(a0)), 1),
};
})();
