// Generated from core/formula-ref/kernel.bend (proved by LAWS.bend and PROOF.bend) — do not edit.
// Regenerate with: node scripts/core.mjs build
// Runtime helpers emitted by Bend 2.0.41 (https://github.com/bendlang/bend): Copyright 2026 HigherOrderCO, Apache-2.0 (see LICENSE.txt and LEGAL.txt).
/** @type {FormulaRefKernelApi} */
const FormulaRefKernel = (function() {
	"use strict";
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
	function $grid_cell(_acol_0, _col_0, _arow_0, _row_0) {
		return function(_ok_0, _acol_0, _col_0, _arow_0, _row_0) {
			if (_ok_0) return {
				$: "Cell",
				acol: _acol_0,
				col: _col_0,
				arow: _arow_0,
				row: _row_0
			};
			else return { $: "Dead" };
		}($$in_grid(_col_0, _row_0), _acol_0, _col_0, _arow_0, _row_0);
	}
	function $remove_axis_if(_front_0, _n_0, _at_0, _by_0) {
		if (_front_0) return {
			$: "Some",
			value: _n_0
		};
		else return function(_inside_0, _n_0, _by_0) {
			if (_inside_0) return { $: "None" };
			else return {
				$: "Some",
				value: _n_0 < _by_0 ? 0 : _n_0 - _by_0
			};
		}(_n_0 < nat_chk(_by_0 + _at_0), _n_0, _by_0);
	}
	function $adjust_pair(_mc_0, _mr_0, _acol_0, _arow_0) {
		if (_mc_0.$ === "Some") {
			let _col_0 = _mc_0.value;
			if (_mr_0.$ === "Some") return $grid_cell(_acol_0, _col_0, _arow_0, _mr_0.value);
			else return { $: "Dead" };
		} else return { $: "Dead" };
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
			}
		}
	}
	function $in_band(_b_0, _col_0, _row_0) {
		let _left_0 = _b_0.left;
		let _right_0 = _b_0.right;
		let _top_0 = _b_0.top;
		let _bottom_0 = _b_0.bottom;
		return $Bool_and($$Nat_is_le(_left_0, _col_0), $$Bool_and($$Nat_is_le(_col_0, _right_0), $$Bool_and($$Nat_is_le(_top_0, _row_0), $$Nat_is_le(_row_0, _bottom_0))));
	}
	function $shift_nat(_s_0, _n_0) {
		if (_s_0.$ === "Up") return nat_chk(_s_0.by + _n_0);
		else {
			let _by_1 = _s_0.by;
			return _n_0 < _by_1 ? 0 : _n_0 - _by_1;
		}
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
			}
		}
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
			}
		}
	}
	function $Bool_and(_a_0, _b_0) {
		if (_a_0) return _b_0;
		else return !1;
	}
	function $List_reverse(_xs_0) {
		return $List_reverse_go(_xs_0, { $: "Nil" });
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
			}
		}
	}
	let $$Nat_is_le = function(_a_0, _b_0) {
		return function(_c_0) {
			if (_c_0.$ === "GT") return !1;
			else return !0;
		}(function(a, b) {
			return { $: a < b ? "LT" : a === b ? "EQ" : "GT" };
		}(_a_0, _b_0));
	};
	let $$Bool_and = $Bool_and;
	let $$in_grid = function(_col_0, _row_0) {
		return $Bool_and($$Nat_is_le(1, _col_0), $$Bool_and($$Nat_is_le(_col_0, 702), $$Nat_is_le(1, _row_0)));
	};
	let $$insert_axis = function(_n_0, _at_0, _by_0) {
		return function(_front_0, _n_0, _by_0) {
			if (_front_0) return _n_0;
			else return nat_chk(_by_0 + _n_0);
		}(_n_0 < _at_0, _n_0, _by_0);
	};
	let $$edit_axis = function(_e_0, _n_0) {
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
		} else return function(_n_0, _at_0, _by_0) {
			return $remove_axis_if(_n_0 < _at_0, _n_0, _at_0, _by_0);
		}(_n_0, _e_0.at, _e_0.by);
	};
	let $$next_q = function(_t_0, _q_0) {
		if (_t_0.$ === "Bang") return !0;
		else if (_t_0.$ === "Sign") return !1;
		else return _q_0;
	};
	let $$adjust_tok = function(_q_0, _t_0, _cols_0, _rows_0) {
		if (_t_0.$ === "Cell") return function(_q_0, _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0) {
			if (_q_0) return $grid_cell(_acol_0, _col_0, _arow_0, _row_0);
			else return $adjust_pair($$edit_axis(_cols_0, _col_0), $$edit_axis(_rows_0, _row_0), _acol_0, _arow_0);
		}(_q_0, _t_0.acol, _t_0.col, _t_0.arow, _t_0.row, _cols_0, _rows_0);
		else return _t_0;
	};
	let $$shift_leg = function(_locked_0, _s_0, _n_0) {
		if (_locked_0) return _n_0;
		else return $shift_nat(_s_0, _n_0);
	};
	let $$offset_active = function(_band_0, _q_0, _col_0, _row_0) {
		if (_band_0.$ === "None") return !0;
		else {
			let _b_0 = _band_0.value;
			if (_q_0) return !1;
			else return $in_band(_b_0, _col_0, _row_0);
		}
	};
	let $$offset_tok = function(_q_0, _t_0, _cols_0, _rows_0, _band_0) {
		if (_t_0.$ === "Cell") {
			let _acol_0 = _t_0.acol;
			let _col_0 = _t_0.col;
			let _arow_0 = _t_0.arow;
			let _row_0 = _t_0.row;
			return function(_active_0, _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0) {
				if (_active_0) return $grid_cell(_acol_0, $$shift_leg(_acol_0, _cols_0, _col_0), _arow_0, $$shift_leg(_arow_0, _rows_0, _row_0));
				else return $grid_cell(_acol_0, _col_0, _arow_0, _row_0);
			}($$offset_active(_band_0, _q_0, _col_0, _row_0), _acol_0, _col_0, _arow_0, _row_0, _cols_0, _rows_0);
		} else return _t_0;
	};
	let $$replace_step = function(_q_0, _t_0, _to_0) {
		if (_t_0.$ === "Cell") return $replace_cell(_q_0, _t_0.acol, _t_0.arow, _to_0);
		else return { $: "None" };
	};
	return {
		adjust: run_lib((a0, a1, a2) => run_loop(function(_ts_0, _cols_0, _rows_0) {
			return $adjust_go(_ts_0, !1, _cols_0, _rows_0, { $: "Nil" });
		}(a0, a1, a2)), 3),
		offset: run_lib((a0, a1, a2, a3) => run_loop(function(_ts_0, _cols_0, _rows_0, _band_0) {
			return $offset_go(_ts_0, !1, _cols_0, _rows_0, _band_0, { $: "Nil" });
		}(a0, a1, a2, a3)), 4),
		replace: run_lib((a0) => run_loop(function(_rs_0) {
			return $replace_go(_rs_0, !1, { $: "Nil" });
		}(a0)), 1)
	};
})();
