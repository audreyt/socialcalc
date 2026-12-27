// Generated from core/formula-ref/kernel.bend (proved by LAWS.bend and PROOF.bend) — do not edit.
// Regenerate with: node scripts/core.mjs build
// Runtime helpers emitted by Bend 2.0.41 (https://github.com/bendlang/bend): Copyright 2026 HigherOrderCO, Apache-2.0 (see LICENSE.txt and LEGAL.txt).
/** @type {FormulaRefKernelApi} */
const FormulaRefKernel = (function() {
	"use strict";
	function cmp_new(a, b) {
		return { $: a < b ? "LT" : a === b ? "EQ" : "GT" };
	}
	function nat_chk(n) {
		if (n > 0xffffffffffff) throw "bend: a Nat past the largest immediate 2^48-1";
		return n;
	}
	function run_loop(r) {
		for (; typeof r == "object" && r && r.$ === "$JMP";) r = r.f(r.x);
		return r;
	}
	function run_lib(f, n) {
		return (...a) => a.length < n ? run_lib((...b) => f(...a, ...b), n - a.length) : run_loop(f(...a));
	}
	function $in_grid(_col_0, _row_0) {
		return $Bool_and($$Nat_is_le(1, _col_0), $$Bool_and($$Nat_is_le(_col_0, 702), $$Nat_is_le(1, _row_0)));
	}
	function $grid_cell_if(_ok_0, _acol_0, _col_0, _arow_0, _row_0) {
		if (_ok_0) return {
			$: "Cell",
			acol: _acol_0,
			col: _col_0,
			arow: _arow_0,
			row: _row_0
		};
		else return { $: "Dead" };
	}
	function $grid_cell(_acol_0, _col_0, _arow_0, _row_0) {
		return $grid_cell_if($$in_grid(_col_0, _row_0), _acol_0, _col_0, _arow_0, _row_0);
	}
	function $next_q(_t_0, _q_0) {
		if (_t_0.$ === "Bang") return !0;
		else if (_t_0.$ === "Sign") return !1;
		else return _q_0;
	}
	function $insert_axis_if(_front_0, _n_0, _by_0) {
		if (_front_0) return _n_0;
		else return nat_chk(_by_0 + _n_0);
	}
	function $insert_axis(_n_0, _at_0, _by_0) {
		return $insert_axis_if(_n_0 < _at_0, _n_0, _by_0);
	}
	function $remove_axis_past(_inside_0, _n_0, _by_0) {
		if (_inside_0) return { $: "None" };
		else return {
			$: "Some",
			value: _n_0 < _by_0 ? 0 : _n_0 - _by_0
		};
	}
	function $remove_axis_if(_front_0, _n_0, _at_0, _by_0) {
		if (_front_0) return {
			$: "Some",
			value: _n_0
		};
		else return $remove_axis_past(_n_0 < nat_chk(_by_0 + _at_0), _n_0, _by_0);
	}
	function $remove_axis(_n_0, _at_0, _by_0) {
		return $remove_axis_if(_n_0 < _at_0, _n_0, _at_0, _by_0);
	}
	function $edit_axis(_e_0, _n_0) {
		if (_e_0.$ === "Same") return {
			$: "Some",
			value: _n_0
		};
		else if (_e_0.$ === "Insert") {
			let _at_0 = _e_0.at;
			let _by_0 = _e_0.by;
			return {
				$: "Some",
				value: $$insert_axis(_n_0, _at_0, _by_0)
			};
		} else {
			let _at_1 = _e_0.at;
			let _by_1 = _e_0.by;
			return $remove_axis(_n_0, _at_1, _by_1);
		}
	}
	function $adjust_pair(_mc_0, _mr_0, _acol_0, _arow_0) {
		if (_mc_0.$ === "Some") {
			let _col_0 = _mc_0.value;
			if (_mr_0.$ === "Some") {
				let _row_0 = _mr_0.value;
				return $grid_cell(_acol_0, _col_0, _arow_0, _row_0);
			} else return { $: "Dead" };
		} else return { $: "Dead" };
	}
	function $adjust_cell(_q_0, _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0) {
		if (_q_0) return $grid_cell(_acol_0, _col_0, _arow_0, _row_0);
		else return $adjust_pair($$edit_axis(_cols_0, _col_0), $$edit_axis(_rows_0, _row_0), _acol_0, _arow_0);
	}
	function $adjust_tok(_q_0, _t_0, _cols_0, _rows_0) {
		if (_t_0.$ === "Cell") {
			let _acol_0 = _t_0.acol;
			let _col_0 = _t_0.col;
			let _arow_0 = _t_0.arow;
			let _row_0 = _t_0.row;
			return $adjust_cell(_q_0, _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0);
		} else return _t_0;
	}
	function $adjust_go($0, $1, $2, $3, $4) {
		for (;;) {
			let _ts_0 = $0;
			let _q_0 = $1;
			let _cols_0 = $2;
			let _rows_0 = $3;
			let _acc_0 = $4;
			if (_ts_0.$ === "Nil") return $List_reverse(_acc_0);
			else {
				let _t_0 = _ts_0.head;
				$0 = _ts_0.tail;
				$1 = $$next_q(_t_0, _q_0);
				$2 = _cols_0;
				$3 = _rows_0;
				$4 = {
					$: "Con",
					head: $$adjust_tok(_q_0, _t_0, _cols_0, _rows_0),
					tail: _acc_0
				};
				continue;
			}
		}
	}
	function $adjust(_ts_0, _cols_0, _rows_0) {
		return $adjust_go(_ts_0, !1, _cols_0, _rows_0, { $: "Nil" });
	}
	function $in_band(_b_0, _col_0, _row_0) {
		let _left_0 = _b_0.left;
		let _right_0 = _b_0.right;
		let _top_0 = _b_0.top;
		let _bottom_0 = _b_0.bottom;
		return $Bool_and($$Nat_is_le(_left_0, _col_0), $$Bool_and($$Nat_is_le(_col_0, _right_0), $$Bool_and($$Nat_is_le(_top_0, _row_0), $$Nat_is_le(_row_0, _bottom_0))));
	}
	function $shift_nat(_s_0, _n_0) {
		if (_s_0.$ === "Up") {
			let _by_0 = _s_0.by;
			return nat_chk(_by_0 + _n_0);
		} else {
			let _by_1 = _s_0.by;
			return _n_0 < _by_1 ? 0 : _n_0 - _by_1;
		}
	}
	function $shift_leg(_locked_0, _s_0, _n_0) {
		if (_locked_0) return _n_0;
		else return $shift_nat(_s_0, _n_0);
	}
	function $offset_active(_band_0, _q_0, _col_0, _row_0) {
		if (_band_0.$ === "None") return !0;
		else {
			let _b_0 = _band_0.value;
			if (_q_0) return !1;
			else return $in_band(_b_0, _col_0, _row_0);
		}
	}
	function $offset_cell_if(_active_0, _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0) {
		if (_active_0) return $grid_cell(_acol_0, $$shift_leg(_acol_0, _cols_0, _col_0), _arow_0, $$shift_leg(_arow_0, _rows_0, _row_0));
		else return $grid_cell(_acol_0, _col_0, _arow_0, _row_0);
	}
	function $offset_tok(_q_0, _t_0, _cols_0, _rows_0, _band_0) {
		if (_t_0.$ === "Cell") {
			let _acol_0 = _t_0.acol;
			let _col_0 = _t_0.col;
			let _arow_0 = _t_0.arow;
			let _row_0 = _t_0.row;
			return $offset_cell_if($$offset_active(_band_0, _q_0, _col_0, _row_0), _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0);
		} else return _t_0;
	}
	function $offset_go($0, $1, $2, $3, $4, $5) {
		for (;;) {
			let _ts_0 = $0;
			let _q_0 = $1;
			let _cols_0 = $2;
			let _rows_0 = $3;
			let _band_0 = $4;
			let _acc_0 = $5;
			if (_ts_0.$ === "Nil") return $List_reverse(_acc_0);
			else {
				let _t_0 = _ts_0.head;
				$0 = _ts_0.tail;
				$1 = $$next_q(_t_0, _q_0);
				$2 = _cols_0;
				$3 = _rows_0;
				$4 = _band_0;
				$5 = {
					$: "Con",
					head: $$offset_tok(_q_0, _t_0, _cols_0, _rows_0, _band_0),
					tail: _acc_0
				};
				continue;
			}
		}
	}
	function $offset(_ts_0, _cols_0, _rows_0, _band_0) {
		return $offset_go(_ts_0, !1, _cols_0, _rows_0, _band_0, { $: "Nil" });
	}
	function $replace_cell(_q_0, _acol_0, _arow_0, _to_0) {
		if (_q_0) return { $: "None" };
		else if (_to_0.$ === "Some") {
			let _t_0 = _to_0.value;
			return {
				$: "Some",
				value: {
					$: "Cell",
					acol: _acol_0,
					col: _t_0.col,
					arow: _arow_0,
					row: _t_0.row
				}
			};
		} else return { $: "None" };
	}
	function $replace_step(_q_0, _t_0, _to_0) {
		if (_t_0.$ === "Cell") {
			let _acol_0 = _t_0.acol;
			let _arow_0 = _t_0.arow;
			return $replace_cell(_q_0, _acol_0, _arow_0, _to_0);
		} else return { $: "None" };
	}
	function $replace_go($0, $1, $2) {
		for (;;) {
			let _rs_0 = $0;
			let _q_0 = $1;
			let _acc_0 = $2;
			if (_rs_0.$ === "Nil") return $List_reverse(_acc_0);
			else {
				let _t_0 = _rs_0.head;
				let _t_1 = _t_0.tok;
				let _to_0 = _t_0.to;
				$0 = _rs_0.tail;
				$1 = $$next_q(_t_1, _q_0);
				$2 = {
					$: "Con",
					head: $$replace_step(_q_0, _t_1, _to_0),
					tail: _acc_0
				};
				continue;
			}
		}
	}
	function $replace(_rs_0) {
		return $replace_go(_rs_0, !1, { $: "Nil" });
	}
	function $Bool_and(_a_0, _b_0) {
		if (_a_0) return _b_0;
		else return !1;
	}
	function $Nat_is_le(_a_0, _b_0) {
		return $Cmp_is_le(cmp_new(_a_0, _b_0));
	}
	function $List_reverse(_xs_0) {
		return $List_reverse_go(_xs_0, { $: "Nil" });
	}
	function $Cmp_is_le(_c_0) {
		if (_c_0.$ === "GT") return !1;
		else return !0;
	}
	function $List_reverse_go($0, $1) {
		for (;;) {
			let _xs_0 = $0;
			let _acc_0 = $1;
			if (_xs_0.$ === "Nil") return _acc_0;
			else {
				let _h_0 = _xs_0.head;
				$0 = _xs_0.tail;
				$1 = {
					$: "Con",
					head: _h_0,
					tail: _acc_0
				};
				continue;
			}
		}
	}
	let $$Nat_is_le = $Nat_is_le;
	let $$Bool_and = $Bool_and;
	let $$in_grid = $in_grid;
	let $$insert_axis = $insert_axis;
	let $$edit_axis = $edit_axis;
	let $$next_q = $next_q;
	let $$adjust_tok = $adjust_tok;
	let $$shift_leg = $shift_leg;
	let $$offset_active = $offset_active;
	let $$offset_tok = $offset_tok;
	let $$replace_step = $replace_step;
	return {
		adjust: run_lib((a0, a1, a2) => run_loop($adjust(a0, a1, a2)), 3),
		offset: run_lib((a0, a1, a2, a3) => run_loop($offset(a0, a1, a2, a3)), 4),
		replace: run_lib((a0) => run_loop($replace(a0)), 1)
	};
})();
