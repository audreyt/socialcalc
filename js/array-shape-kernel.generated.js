// Generated from core/array-shape/kernel.bend (proved by LAWS.bend and PROOF.bend) — do not edit.
// Regenerate with: node scripts/core.mjs build
// Runtime helpers emitted by Bend 2.0.41 (https://github.com/bendlang/bend): Copyright 2026 HigherOrderCO, Apache-2.0 (see LICENSE.txt and LEGAL.txt).
/** @type {ArrayShapeKernelApi} */
const ArrayShapeKernel = (function() {
	"use strict";
	function cmp_new(a, b) {
		return { $: a < b ? "LT" : a === b ? "EQ" : "GT" };
	}
	function nat_divmod(a, b) {
		return function(a, b) {
			return {
				$: "Tuple",
				fst: a,
				snd: b
			};
		}(b && Math.trunc(a / b), b ? a % b : a);
	}
	function nat_chk(n) {
		if (n > 0xffffffffffff) throw "bend: a Nat past the largest immediate 2^48-1";
		return n;
	}
	function nat_in(n) {
		if (!Number.isInteger(n) || n < 0 || n > 2 ** 53) throw "bend: expected a Nat host number: an integer from 0 to 2^53";
		return n;
	}
	function run_loop(r) {
		for (; typeof r == "object" && r && r.$ === "$JMP";) r = r.f(r.x);
		return r;
	}
	function run_lib(f, n) {
		return (...a) => a.length < n ? run_lib((...b) => f(...a, ...b), n - a.length) : run_loop(f(...a));
	}
	function $plan_rect_bounds(_in_bounds_0, _rows_0, _cols_0, _max_cells_0) {
		if (_in_bounds_0) return function(_ok_0, _rows_0, _cols_0) {
			if (_ok_0) return {
				$: "DimOk",
				rows: _rows_0,
				cols: _cols_0
			};
			else return { $: "DimNum" };
		}($$Nat_is_le(nat_chk(_rows_0 * _cols_0), _max_cells_0), _rows_0, _cols_0);
		else return { $: "DimNum" };
	}
	function $plan_rect(_rows_0, _cols_0, _max_col_0, _max_row_0, _max_cells_0) {
		return function(_pos_0, _rows_0, _cols_0, _max_col_0, _max_row_0, _max_cells_0) {
			if (_pos_0) return $plan_rect_bounds($$Bool_and($$Nat_is_le(_cols_0, _max_col_0), $$Nat_is_le(_rows_0, _max_row_0)), _rows_0, _cols_0, _max_cells_0);
			else return { $: "DimValue" };
		}($$Bool_and($$Nat_is_ge(_rows_0, 1), $$Nat_is_ge(_cols_0, 1)), _rows_0, _cols_0, _max_col_0, _max_row_0, _max_cells_0);
	}
	function $choose_one_ok(_ok_0, _dir_0, _extent_0, _mag_0) {
		if (_ok_0) return function(_dir_0, _extent_0, _mag_0) {
			if (_dir_0.$ === "Fwd") return {
				$: "Some",
				value: _mag_0 < 1 ? 0 : _mag_0 - 1
			};
			else return {
				$: "Some",
				value: _extent_0 < _mag_0 ? 0 : _extent_0 - _mag_0
			};
		}(_dir_0, _extent_0, _mag_0);
		else return { $: "None" };
	}
	function $choose_indices_go($0, $1, $2) {
		for (;;) {
			let _extent_0 = $0;
			let _idxs_0 = $1;
			let _acc_0 = $2;
			if (_idxs_0.$ === "Nil") {
				if (_acc_0.$ === "Some") {
					let _xs_0 = _acc_0.value;
					return {
						$: "Some",
						value: $$List_reverse(_xs_0)
					};
				} else return { $: "None" };
			} else {
				let _s_0 = _idxs_0.head;
				let _rest_0 = _idxs_0.tail;
				if (_acc_0.$ === "None") return { $: "None" };
				else {
					let _xs_1 = _acc_0.value;
					$0 = _extent_0;
					$1 = _rest_0;
					$2 = $$choose_indices_acc($$choose_one(_extent_0, _s_0), {
						$: "Some",
						value: _xs_1
					});
				}
			}
		}
	}
	function $take_span(_extent_0, _dir_0, _mag_0) {
		if (_mag_0 == 0) return { $: "SpanCalc" };
		else {
			let _mag_1 = +_mag_0;
			return function(_dir_0, _extent_0, _n_0) {
				if (_dir_0.$ === "Fwd") return {
					$: "SpanOk",
					start: 0,
					count: _n_0
				};
				else return {
					$: "SpanOk",
					start: _extent_0 < _n_0 ? 0 : _extent_0 - _n_0,
					count: _n_0
				};
			}(_dir_0, _extent_0, $$min_nat(_mag_1, _extent_0));
		}
	}
	function $drop_span_if(_empty_0, _dir_0, _extent_0, _drop_0) {
		if (_empty_0) return { $: "SpanCalc" };
		else return function(_dir_0, _drop_0, _remaining_0) {
			if (_dir_0.$ === "Fwd") return {
				$: "SpanOk",
				start: _drop_0,
				count: _remaining_0
			};
			else return {
				$: "SpanOk",
				start: 0,
				count: _remaining_0
			};
		}(_dir_0, _drop_0, _extent_0 < _drop_0 ? 0 : _extent_0 - _drop_0);
	}
	function $select_extent(_extent_0, _count_0, _is_take_0) {
		let _dir_0 = _count_0.dir;
		let _mag_0 = _count_0.mag;
		if (_is_take_0) return $take_span(_extent_0, _dir_0, _mag_0);
		else return function(_extent_0, _dir_0, _mag_0) {
			return function(_extent_0, _dir_0, _drop_0) {
				return $drop_span_if($$Nat_is_ge(_drop_0, _extent_0), _dir_0, _extent_0, _drop_0);
			}(_extent_0, _dir_0, $$min_nat(_mag_0, _extent_0));
		}(_extent_0, _dir_0, _mag_0);
	}
	function $tocol_filter(_ignore_0, _kinds_0) {
		return function(_ok_0, _ignore_0, _kinds_0) {
			if (_ok_0) return {
				$: "Some",
				value: $$tocol_filter_go(_ignore_0, _kinds_0, 0, { $: "Nil" })
			};
			else return { $: "None" };
		}($$Nat_is_le(_ignore_0, 3), _ignore_0, _kinds_0);
	}
	function $plan_wrap_dims(_by_rows_0, _primary_0, _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0) {
		if (_by_rows_0) return $plan_rect(_primary_0, _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0);
		else return $plan_rect(_wrap_count_0, _primary_0, _max_col_0, _max_row_0, _max_cells_0);
	}
	function $plan_wrap_valid(_ok_0, _by_rows_0, _src_rows_0, _src_cols_0, _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0) {
		if (_ok_0) return function(_by_rows_0, _is_row_0, _src_rows_0, _src_cols_0, _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0) {
			if (_is_row_0) return $plan_wrap_dims(_by_rows_0, $$ceil_div(_src_cols_0, _wrap_count_0), _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0);
			else return $plan_wrap_dims(_by_rows_0, $$ceil_div(_src_rows_0, _wrap_count_0), _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0);
		}(_by_rows_0, $$Nat_is_eq(_src_rows_0, 1), _src_rows_0, _src_cols_0, _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0);
		else return { $: "DimValue" };
	}
	function $wrap_slot_at(_vec_len_0, _idx_0) {
		return function(_in_range_0, _idx_0) {
			if (_in_range_0) return {
				$: "From",
				idx: _idx_0
			};
			else return { $: "Pad" };
		}(_idx_0 < _vec_len_0, _idx_0);
	}
	function $plan_expand(_src_rows_0, _src_cols_0, _req_rows_0, _req_cols_0, _max_col_0, _max_row_0, _max_cells_0) {
		return function(_ok_0, _req_rows_0, _req_cols_0, _max_col_0, _max_row_0, _max_cells_0) {
			if (_ok_0) return $plan_rect(_req_rows_0, _req_cols_0, _max_col_0, _max_row_0, _max_cells_0);
			else return { $: "DimValue" };
		}($$Bool_and($$Nat_is_ge(_req_rows_0, _src_rows_0), $$Nat_is_ge(_req_cols_0, _src_cols_0)), _req_rows_0, _req_cols_0, _max_col_0, _max_row_0, _max_cells_0);
	}
	function $plan_stack_go($0, $1, $2, $3, $4, $5, $6) {
		for (;;) {
			let _is_h_0 = $0;
			let _shapes_0 = $1;
			let _rows_0 = $2;
			let _cols_0 = $3;
			let _max_col_0 = $4;
			let _max_row_0 = $5;
			let _max_cells_0 = $6;
			if (_is_h_0) {
				if (_shapes_0.$ === "Nil") return $plan_rect(_rows_0, _cols_0, _max_col_0, _max_row_0, _max_cells_0);
				else {
					let _t_0 = _shapes_0.head;
					let _r_0 = _t_0.rows;
					let _c_0 = _t_0.cols;
					let _rest_0 = _shapes_0.tail;
					$0 = !0;
					$1 = _rest_0;
					$2 = $$max_nat(_rows_0, _r_0);
					$3 = $$add_sat(_cols_0, _c_0, _max_col_0);
					$4 = _max_col_0;
					$5 = _max_row_0;
					$6 = _max_cells_0;
				}
			} else if (_shapes_0.$ === "Nil") return $plan_rect(_rows_0, _cols_0, _max_col_0, _max_row_0, _max_cells_0);
			else {
				let _t_1 = _shapes_0.head;
				let _r_1 = _t_1.rows;
				let _c_1 = _t_1.cols;
				let _rest_1 = _shapes_0.tail;
				$0 = !1;
				$1 = _rest_1;
				$2 = $$add_sat(_rows_0, _r_1, _max_row_0);
				$3 = $$max_nat(_cols_0, _c_1);
				$4 = _max_col_0;
				$5 = _max_row_0;
				$6 = _max_cells_0;
			}
		}
	}
	function $plan_stack(_is_h_0, _shapes_0, _max_col_0, _max_row_0, _max_cells_0) {
		if (_shapes_0.$ === "Nil") return { $: "DimValue" };
		else {
			let _t_0 = _shapes_0.head;
			let _r_0 = _t_0.rows;
			let _c_0 = _t_0.cols;
			return $plan_stack_go(_is_h_0, _shapes_0.tail, _r_0, _c_0, _max_col_0, _max_row_0, _max_cells_0);
		}
	}
	function $coerce_scalar(_target_0, _kind_0) {
		if (_target_0.$ === "CoerceText") {
			if (_kind_0.$ === "SOpArray") return { $: "ActRejectValue" };
			else if (_kind_0.$ === "SOpLambda") return { $: "ActRejectValue" };
			else if (_kind_0.$ === "SOpOther") return { $: "ActRejectValue" };
			else if (_kind_0.$ === "SOpErr") return { $: "ActErr" };
			else if (_kind_0.$ === "SOpBlank") return { $: "ActBlank" };
			else if (_kind_0.$ === "SOpText") return { $: "ActKeep" };
			else return { $: "ActFormatOrParse" };
		} else if (_target_0.$ === "CoerceNum") {
			if (_kind_0.$ === "SOpArray") return { $: "ActRejectValue" };
			else if (_kind_0.$ === "SOpLambda") return { $: "ActRejectValue" };
			else if (_kind_0.$ === "SOpOther") return { $: "ActRejectValue" };
			else if (_kind_0.$ === "SOpErr") return { $: "ActErr" };
			else if (_kind_0.$ === "SOpBlank") return { $: "ActBlank" };
			else if (_kind_0.$ === "SOpNum") return { $: "ActKeep" };
			else return { $: "ActFormatOrParse" };
		} else if (_kind_0.$ === "SOpArray") return { $: "ActRejectValue" };
		else if (_kind_0.$ === "SOpLambda") return { $: "ActRejectValue" };
		else if (_kind_0.$ === "SOpOther") return { $: "ActRejectValue" };
		else if (_kind_0.$ === "SOpErr") return { $: "ActErr" };
		else if (_kind_0.$ === "SOpBlank") return { $: "ActBlank" };
		else if (_kind_0.$ === "SOpText") return { $: "ActKeep" };
		else return { $: "ActFormatOrParse" };
	}
	function $variadic_item_action(_kind_0) {
		if (_kind_0.$ === "SOpArray") return { $: "VarFlatten" };
		else if (_kind_0.$ === "SOpLambda") return { $: "VarRejectValue" };
		else if (_kind_0.$ === "SOpOther") return { $: "VarRejectValue" };
		else if (_kind_0.$ === "SOpText") return { $: "VarScalar" };
		else if (_kind_0.$ === "SOpNum") return { $: "VarScalar" };
		else if (_kind_0.$ === "SOpBlank") return { $: "VarScalar" };
		else return { $: "VarScalar" };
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
		}(cmp_new(_a_0, _b_0));
	};
	let $$Nat_is_ge = function(_a_0, _b_0) {
		return function(_c_0) {
			if (_c_0.$ === "LT") return !1;
			else return !0;
		}(cmp_new(_a_0, _b_0));
	};
	let $$Nat_is_gt = function(_a_0, _b_0) {
		return function(_c_0) {
			if (_c_0.$ === "GT") return !0;
			else return !1;
		}(cmp_new(_a_0, _b_0));
	};
	let $$Nat_mod = function(_a_0, _b_0) {
		return nat_divmod(_a_0, _b_0).snd;
	};
	let $$Nat_div = function(_a_0, _b_0) {
		return nat_divmod(_a_0, _b_0).fst;
	};
	let $$Bool_and = $Bool_and;
	let $$List_reverse = $List_reverse;
	let $$choose_one = function(_extent_0, _s_0) {
		let _dir_0 = _s_0.dir;
		let _mag_0 = _s_0.mag;
		return $choose_one_ok($$Bool_and($$Nat_is_ge(_mag_0, 1), $$Nat_is_le(_mag_0, _extent_0)), _dir_0, _extent_0, _mag_0);
	};
	let $$choose_indices_acc = function(_picked_0, _acc_0) {
		if (_picked_0.$ === "Some") {
			let _idx_0 = _picked_0.value;
			if (_acc_0.$ === "Some") return {
				$: "Some",
				value: {
					$: "Con",
					head: _idx_0,
					tail: _acc_0.value
				}
			};
			else return { $: "None" };
		} else return { $: "None" };
	};
	let $$min_nat = function(_a_0, _b_0) {
		return function(_le_0, _a_0, _b_0) {
			if (_le_0) return _a_0;
			else return _b_0;
		}($$Nat_is_le(_a_0, _b_0), _a_0, _b_0);
	};
	let $$keep_kind = function(_ignore_0, _kind_0) {
		if (_ignore_0 == 0) {
			if (_kind_0.$ === "Val") return !0;
			else return !0;
		} else if (_ignore_0 == 1) {
			if (_kind_0.$ === "Blank") return !1;
			else if (_kind_0.$ === "Val") return !0;
			else return !0;
		} else if (_ignore_0 == 2) {
			if (_kind_0.$ === "Err") return !1;
			else if (_kind_0.$ === "Val") return !0;
			else return !0;
		} else if (_kind_0.$ === "Val") return !0;
		else return !1;
	};
	let $$tocol_filter_step = function(_keep_0, _pos_0, _acc_0) {
		if (_keep_0) return {
			$: "Con",
			head: _pos_0,
			tail: _acc_0
		};
		else return _acc_0;
	};
	let $$tocol_filter_go = function($0, $1, $2, $3) {
		for (;;) {
			let _ignore_0 = $0;
			let _kinds_0 = $1;
			let _pos_0 = $2;
			let _acc_0 = $3;
			if (_kinds_0.$ === "Nil") return $List_reverse(_acc_0);
			else {
				let _k_0 = _kinds_0.head;
				let _rest_0 = _kinds_0.tail;
				$0 = _ignore_0;
				$1 = _rest_0;
				$2 = nat_chk(_pos_0 + 1);
				$3 = $$tocol_filter_step($$keep_kind(_ignore_0, _k_0), _pos_0, _acc_0);
			}
		}
	};
	let $$ceil_div = function(_a_0, _b_0) {
		if (_b_0 == 0) return 0;
		else {
			let _b_1 = +_b_0;
			return function(_rem_0, _q_0) {
				if (_rem_0 == 0) return _q_0;
				else return nat_chk(1 + _q_0);
			}($$Nat_mod(_a_0, _b_1), $$Nat_div(_a_0, _b_1));
		}
	};
	let $$Nat_is_eq = function(_a_0, _b_0) {
		return function(_c_0) {
			if (_c_0.$ === "EQ") return !0;
			else return !1;
		}(cmp_new(_a_0, _b_0));
	};
	let $$max_nat = function(_a_0, _b_0) {
		return function(_ge_0, _a_0, _b_0) {
			if (_ge_0) return _a_0;
			else return _b_0;
		}($$Nat_is_ge(_a_0, _b_0), _a_0, _b_0);
	};
	let $$add_sat = function(_acc_0, _delta_0, _limit_0) {
		return function(_over_0, _acc_0, _delta_0) {
			if (_over_0) return _acc_0;
			else return nat_chk(_acc_0 + _delta_0);
		}($$Nat_is_gt(_acc_0, _limit_0), _acc_0, _delta_0);
	};
	return {
		plan_rect: run_lib((a0, a1, a2, a3, a4) => run_loop($plan_rect(nat_in(a0), nat_in(a1), nat_in(a2), nat_in(a3), nat_in(a4))), 5),
		transpose_dims: run_lib((a0, a1) => run_loop(function(_rows_0, _cols_0) {
			return {
				$: "Dims",
				rows: _cols_0,
				cols: _rows_0
			};
		}(nat_in(a0), nat_in(a1))), 2),
		transpose_pos: run_lib((a0, a1) => run_loop(function(_row_0, _col_0) {
			return {
				$: "Coord",
				row: _col_0,
				col: _row_0
			};
		}(nat_in(a0), nat_in(a1))), 2),
		choose_indices: run_lib((a0, a1) => run_loop(function(_extent_0, _idxs_0) {
			if (_idxs_0.$ === "Nil") return { $: "None" };
			else return $choose_indices_go(_extent_0, {
				$: "Con",
				head: _idxs_0.head,
				tail: _idxs_0.tail
			}, {
				$: "Some",
				value: { $: "Nil" }
			});
		}(nat_in(a0), a1)), 2),
		select_extent: run_lib((a0, a1, a2) => run_loop($select_extent(nat_in(a0), a1, a2)), 3),
		tocol_filter: run_lib((a0, a1) => run_loop($tocol_filter(nat_in(a0), a1)), 2),
		plan_wrap: run_lib((a0, a1, a2, a3, a4, a5, a6) => run_loop(function(_by_rows_0, _src_rows_0, _src_cols_0, _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0) {
			let _x_0 = $$Nat_is_eq(_src_rows_0, 1);
			let _x_1 = $$Nat_is_eq(_src_cols_0, 1);
			return $plan_wrap_valid($$Bool_and(_x_0 || _x_1, $$Nat_is_ge(_wrap_count_0, 1)), _by_rows_0, _src_rows_0, _src_cols_0, _wrap_count_0, _max_col_0, _max_row_0, _max_cells_0);
		}(a0, nat_in(a1), nat_in(a2), nat_in(a3), nat_in(a4), nat_in(a5), nat_in(a6))), 7),
		wrap_slot: run_lib((a0, a1, a2, a3, a4) => run_loop(function(_vec_len_0, _wrap_count_0, _by_rows_0, _r_0, _c_0) {
			if (_by_rows_0) return $wrap_slot_at(_vec_len_0, nat_chk(nat_chk(_r_0 * _wrap_count_0) + _c_0));
			else return $wrap_slot_at(_vec_len_0, nat_chk(nat_chk(_c_0 * _wrap_count_0) + _r_0));
		}(nat_in(a0), nat_in(a1), a2, nat_in(a3), nat_in(a4))), 5),
		plan_expand: run_lib((a0, a1, a2, a3, a4, a5, a6) => run_loop($plan_expand(nat_in(a0), nat_in(a1), nat_in(a2), nat_in(a3), nat_in(a4), nat_in(a5), nat_in(a6))), 7),
		expand_is_src: run_lib((a0, a1, a2, a3) => run_loop(function(_src_rows_0, _src_cols_0, _r_0, _c_0) {
			return $Bool_and(_r_0 < _src_rows_0, _c_0 < _src_cols_0);
		}(nat_in(a0), nat_in(a1), nat_in(a2), nat_in(a3))), 4),
		plan_stack: run_lib((a0, a1, a2, a3, a4) => run_loop($plan_stack(a0, a1, nat_in(a2), nat_in(a3), nat_in(a4))), 5),
		stack_is_src: run_lib((a0, a1) => run_loop(function(_extent_0, _pos_0) {
			return _pos_0 < _extent_0;
		}(nat_in(a0), nat_in(a1))), 2),
		coerce_scalar: run_lib((a0, a1) => run_loop($coerce_scalar(a0, a1)), 2),
		variadic_item_action: run_lib((a0) => run_loop($variadic_item_action(a0)), 1)
	};
})();
