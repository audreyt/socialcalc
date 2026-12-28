// Generated from core/spill-pivot/kernel.bend (proved by LAWS.bend and PROOF.bend) — do not edit.
// Regenerate with: node scripts/core.mjs build
// Runtime helpers emitted by Bend 2.0.41 (https://github.com/bendlang/bend): Copyright 2026 HigherOrderCO, Apache-2.0 (see LICENSE.txt and LEGAL.txt).
/** @type {SpillPivotKernelApi} */
const SpillPivotKernel = (function() {
	"use strict";
	function cmp_new(a, b) {
		return { $: a < b ? "LT" : a === b ? "EQ" : "GT" };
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
	function $plan_rect_status_bounds(_ok_0, _rows_0, _cols_0, _max_cells_0) {
		if (_ok_0) return function(_ok_0) {
			if (_ok_0) return { $: "RectOk" };
			else return { $: "RectResourceLimit" };
		}($$rect_within_budget(_rows_0, _cols_0, _max_cells_0));
		else return { $: "RectBoundsOverflow" };
	}
	function $plan_rect_status(_anchor_col_0, _anchor_row_0, _rows_0, _cols_0, _max_col_0, _max_row_0, _max_cells_0) {
		return function(_ok_0, _anchor_col_0, _anchor_row_0, _rows_0, _cols_0, _max_col_0, _max_row_0, _max_cells_0) {
			if (_ok_0) return $plan_rect_status_bounds($$rect_within_bounds(_anchor_col_0, _anchor_row_0, _rows_0, _cols_0, _max_col_0, _max_row_0), _rows_0, _cols_0, _max_cells_0);
			else return { $: "RectInvalidShape" };
		}($$rect_valid_shape(_rows_0, _cols_0), _anchor_col_0, _anchor_row_0, _rows_0, _cols_0, _max_col_0, _max_row_0, _max_cells_0);
	}
	function $claim_blocked_if(_blocked_0, _is_blank_0, _is_same_owner_0) {
		if (_blocked_0) return { $: "ClaimCollision" };
		else return function(_ok_0) {
			if (_ok_0) return { $: "ClaimReclaimable" };
			else return { $: "ClaimCollision" };
		}(_is_blank_0 || _is_same_owner_0);
	}
	function $classify_claim(_is_anchor_0, _is_blank_0, _is_same_owner_0, _is_foreign_owner_0, _has_user_content_0, _is_merged_0) {
		if (_is_anchor_0) return { $: "ClaimAllowed" };
		else return $claim_blocked_if(_is_foreign_owner_0 || _has_user_content_0 || _is_merged_0, _is_blank_0, _is_same_owner_0);
	}
	function $classify_resize(_in_old_0, _in_new_0) {
		if (_in_old_0) {
			if (_in_new_0) return { $: "ResizeRetained" };
			else return { $: "ResizeStale" };
		} else if (_in_new_0) return { $: "ResizeGrown" };
		else return { $: "ResizeOutside" };
	}
	function $tie_from_cmp(_c_0) {
		if (_c_0.$ === "LT") return { $: "TieLt" };
		else if (_c_0.$ === "EQ") return { $: "TieEq" };
		else return { $: "TieGt" };
	}
	function $stable_tie(_cmp_nonzero_0, _index_a_0, _index_b_0) {
		if (_cmp_nonzero_0) return { $: "TieUseCmp" };
		else return $tie_from_cmp(cmp_new(_index_a_0, _index_b_0));
	}
	function $classify_filter_mask(_is_error_0, _is_truthy_0) {
		if (_is_error_0) return { $: "FilterErr" };
		else return function(_is_truthy_0) {
			if (_is_truthy_0) return { $: "FilterKeep" };
			else return { $: "FilterDrop" };
		}(_is_truthy_0);
	}
	function $classify_filter_result(_kept_count_0, _has_if_empty_0) {
		if (_kept_count_0 == 0) return function(_has_if_empty_0) {
			if (_has_if_empty_0) return { $: "FilterIfEmpty" };
			else return { $: "FilterCalcErr" };
		}(_has_if_empty_0);
		else return { $: "FilterKept" };
	}
	function $type_rank(_kind_0) {
		if (_kind_0.$ === "ValNum") return 0;
		else if (_kind_0.$ === "ValTxt") return 1;
		else if (_kind_0.$ === "ValErr") return 2;
		else return 3;
	}
	function $compare_group_key_same(_c_0, _same_nonzero_0, _index_a_0, _index_b_0) {
		if (_c_0.$ === "LT") return { $: "TieLt" };
		else if (_c_0.$ === "GT") return { $: "TieGt" };
		else return $stable_tie(_same_nonzero_0, _index_a_0, _index_b_0);
	}
	function $agg_contributes(_agg_0, _kind_0) {
		if (_agg_0.$ === "AggCountA") return function(_kind_0) {
			if (_kind_0.$ === "ValBlank") return !1;
			else return !0;
		}(_kind_0);
		else return function(_kind_0) {
			if (_kind_0.$ === "ValNum") return !0;
			else return !1;
		}(_kind_0);
	}
	function $agg_status(_agg_0, _numeric_count_0) {
		if (_agg_0.$ === "AggAverage") {
			if (_numeric_count_0 == 0) return { $: "AggDiv0" };
			else return { $: "AggOk" };
		} else return { $: "AggOk" };
	}
	function $has_claim_collision_go($0, $1) {
		for (;;) {
			let _claims_0 = $0;
			let _found_0 = $1;
			if (_claims_0.$ === "Nil") {
				if (_found_0) return !0;
				else return !1;
			} else {
				let _t_0 = _claims_0.head;
				let _a_0 = _t_0.is_anchor;
				let _b_0 = _t_0.is_blank;
				let _s_0 = _t_0.is_same_owner;
				let _f_0 = _t_0.is_foreign_owner;
				let _u_0 = _t_0.has_user_content;
				let _m_0 = _t_0.is_merged;
				let _rest_0 = _claims_0.tail;
				if (_found_0) return !0;
				else {
					$0 = _rest_0;
					$1 = $$is_claim_collision($$classify_claim(_a_0, _b_0, _s_0, _f_0, _u_0, _m_0));
				}
			}
		}
	}
	function $mut_anchor_decision(_has_spill_anchor_0, _has_pivot_anchor_0, _block_anchors_0) {
		if (_has_spill_anchor_0) {
			if (_block_anchors_0) return { $: "MutSpillErr" };
			else return { $: "MutAllow" };
		} else if (_has_pivot_anchor_0) {
			if (_block_anchors_0) return { $: "MutPivotErr" };
			else return { $: "MutAllow" };
		} else if (_block_anchors_0) return { $: "MutAllow" };
		else return { $: "MutAllow" };
	}
	function $mut_owners_decision(_so_0, _po_0, _sa_0, _pa_0, _block_anchors_0) {
		if (_so_0) return { $: "MutSpillErr" };
		else if (_po_0) return { $: "MutPivotErr" };
		else return $mut_anchor_decision(_sa_0, _pa_0, _block_anchors_0);
	}
	function $scan_mutation_decision_go($0, $1, $2) {
		for (;;) {
			let _flags_0 = $0;
			let _block_anchors_0 = $1;
			let _found_0 = $2;
			if (_flags_0.$ === "Nil") {
				if (_found_0.$ === "MutSpillErr") return { $: "MutSpillErr" };
				else if (_found_0.$ === "MutPivotErr") return { $: "MutPivotErr" };
				else return { $: "MutAllow" };
			} else {
				let _flag_0 = _flags_0.head;
				let _rest_0 = _flags_0.tail;
				if (_found_0.$ === "MutSpillErr") return { $: "MutSpillErr" };
				else if (_found_0.$ === "MutPivotErr") return { $: "MutPivotErr" };
				else {
					$0 = _rest_0;
					$1 = _block_anchors_0;
					$2 = $$mut_flag_decision(_flag_0, _block_anchors_0);
				}
			}
		}
	}
	function $classify_cell_edit(_sheet_protected_0, _cell_readonly_0, _cell_unlocked_0, _is_lock_meta_attr_0) {
		if (_sheet_protected_0) {
			if (_cell_readonly_0) {
				if (_is_lock_meta_attr_0) return { $: "CellEditAllow" };
				else return { $: "CellEditLocked" };
			} else if (!_cell_unlocked_0) {
				if (_is_lock_meta_attr_0) return { $: "CellEditAllow" };
				else return { $: "CellEditLocked" };
			} else if (_is_lock_meta_attr_0) return { $: "CellEditAllow" };
			else return { $: "CellEditAllow" };
		} else if (_cell_readonly_0) {
			if (_is_lock_meta_attr_0) return { $: "CellEditAllow" };
			else return { $: "CellEditLocked" };
		} else if (_is_lock_meta_attr_0) return { $: "CellEditAllow" };
		else return { $: "CellEditAllow" };
	}
	function $Bool_and(_a_0, _b_0) {
		if (_a_0) return _b_0;
		else return !1;
	}
	function $Nat_is_le(_a_0, _b_0) {
		return function(_c_0) {
			if (_c_0.$ === "GT") return !1;
			else return !0;
		}(cmp_new(_a_0, _b_0));
	}
	function $Nat_is_eq(_a_0, _b_0) {
		return function(_c_0) {
			if (_c_0.$ === "EQ") return !0;
			else return !1;
		}(cmp_new(_a_0, _b_0));
	}
	let $$Nat_is_le = $Nat_is_le;
	let $$Bool_and = $Bool_and;
	let $$rect_within_budget = function(_rows_0, _cols_0, _max_cells_0) {
		return $Nat_is_le(nat_chk(_rows_0 * _cols_0), _max_cells_0);
	};
	let $$rect_within_bounds = function(_anchor_col_0, _anchor_row_0, _rows_0, _cols_0, _max_col_0, _max_row_0) {
		let _x_0 = nat_chk(_anchor_col_0 + _cols_0);
		let _x_1 = nat_chk(_anchor_row_0 + _rows_0);
		return $Bool_and($$Nat_is_le(1, _anchor_col_0), $$Bool_and($$Nat_is_le(1, _anchor_row_0), $$Bool_and($$Nat_is_le(_x_0 < 1 ? 0 : _x_0 - 1, _max_col_0), $$Nat_is_le(_x_1 < 1 ? 0 : _x_1 - 1, _max_row_0))));
	};
	let $$rect_valid_shape = function(_rows_0, _cols_0) {
		return $Bool_and($$Nat_is_le(1, _rows_0), $$Nat_is_le(1, _cols_0));
	};
	let $$classify_claim = $classify_claim;
	let $$is_claim_collision = function(_s_0) {
		if (_s_0.$ === "ClaimCollision") return !0;
		else return !1;
	};
	let $$mut_flag_decision = function(_flag_0, _block_anchors_0) {
		return $mut_owners_decision(_flag_0.has_spill_owner, _flag_0.has_pivot_owner, _flag_0.has_spill_anchor, _flag_0.has_pivot_anchor, _block_anchors_0);
	};
	return {
		plan_rect_status: run_lib((a0, a1, a2, a3, a4, a5, a6) => run_loop($plan_rect_status(nat_in(a0), nat_in(a1), nat_in(a2), nat_in(a3), nat_in(a4), nat_in(a5), nat_in(a6))), 7),
		classify_claim: run_lib((a0, a1, a2, a3, a4, a5) => run_loop($classify_claim(a0, a1, a2, a3, a4, a5)), 6),
		classify_resize: run_lib((a0, a1) => run_loop($classify_resize(a0, a1)), 2),
		keep_unique: run_lib((a0, a1, a2, a3) => run_loop(function(_index_0, _first_index_0, _count_0, _exactly_once_0) {
			if (_exactly_once_0) return $Nat_is_eq(_count_0, 1);
			else return $Nat_is_eq(_index_0, _first_index_0);
		}(nat_in(a0), nat_in(a1), nat_in(a2), a3)), 4),
		stable_tie: run_lib((a0, a1, a2) => run_loop($stable_tie(a0, nat_in(a1), nat_in(a2))), 3),
		classify_filter_mask: run_lib((a0, a1) => run_loop($classify_filter_mask(a0, a1)), 2),
		classify_filter_result: run_lib((a0, a1) => run_loop($classify_filter_result(nat_in(a0), a1)), 2),
		type_rank: run_lib((a0) => run_loop($type_rank(a0)), 1),
		compare_group_key: run_lib((a0, a1, a2, a3, a4) => run_loop(function(_rank_a_0, _rank_b_0, _same_nonzero_0, _index_a_0, _index_b_0) {
			return $compare_group_key_same(cmp_new(_rank_a_0, _rank_b_0), _same_nonzero_0, _index_a_0, _index_b_0);
		}(nat_in(a0), nat_in(a1), a2, nat_in(a3), nat_in(a4))), 5),
		agg_contributes: run_lib((a0, a1) => run_loop($agg_contributes(a0, a1)), 2),
		agg_status: run_lib((a0, a1) => run_loop($agg_status(a0, nat_in(a1))), 2),
		has_claim_collision: run_lib((a0) => run_loop(function(_claims_0) {
			return $has_claim_collision_go(_claims_0, !1);
		}(a0)), 1),
		scan_mutation_decision: run_lib((a0, a1) => run_loop(function(_flags_0, _block_anchors_0) {
			return $scan_mutation_decision_go(_flags_0, _block_anchors_0, { $: "MutAllow" });
		}(a0, a1)), 2),
		classify_cell_edit: run_lib((a0, a1, a2, a3) => run_loop($classify_cell_edit(a0, a1, a2, a3)), 4)
	};
})();
