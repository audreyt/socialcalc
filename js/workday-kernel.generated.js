// Generated from core/workday/kernel.bend (proved by LAWS.bend and PROOF.bend) — do not edit.
// Regenerate with: node scripts/core.mjs build
// Runtime helpers emitted by Bend 2.0.41 (https://github.com/bendlang/bend): Copyright 2026 HigherOrderCO, Apache-2.0 (see LICENSE.txt and LEGAL.txt).
/** @type {WorkdayKernelApi} */
const WorkdayKernel = (function() {
	"use strict";
	function cmp_new(a, b) {
		return { $: a < b ? "LT" : a === b ? "EQ" : "GT" };
	}
	function tup_new(a, b) {
		return {
			$: "Tuple",
			fst: a,
			snd: b
		};
	}
	function nat_divmod(a, b) {
		return tup_new(b && Math.trunc(a / b), b ? a % b : a);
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
	function $decode_weekend_code(_code_0) {
		if (_code_0 == 0) return { $: "None" };
		else if (_code_0 == 1) return {
			$: "Some",
			value: 96
		};
		else if (_code_0 == 2) return {
			$: "Some",
			value: 65
		};
		else if (_code_0 == 3) return {
			$: "Some",
			value: 3
		};
		else if (_code_0 == 4) return {
			$: "Some",
			value: 6
		};
		else if (_code_0 == 5) return {
			$: "Some",
			value: 12
		};
		else if (_code_0 == 6) return {
			$: "Some",
			value: 24
		};
		else if (_code_0 == 7) return {
			$: "Some",
			value: 48
		};
		else if (_code_0 == 8) return { $: "None" };
		else if (_code_0 == 9) return { $: "None" };
		else if (_code_0 == 10) return { $: "None" };
		else if (_code_0 == 11) return {
			$: "Some",
			value: 64
		};
		else if (_code_0 == 12) return {
			$: "Some",
			value: 1
		};
		else if (_code_0 == 13) return {
			$: "Some",
			value: 2
		};
		else if (_code_0 == 14) return {
			$: "Some",
			value: 4
		};
		else if (_code_0 == 15) return {
			$: "Some",
			value: 8
		};
		else if (_code_0 == 16) return {
			$: "Some",
			value: 16
		};
		else if (_code_0 == 17) return {
			$: "Some",
			value: 32
		};
		else return { $: "None" };
	}
	function $is_legal_mask(_mask_0) {
		return _mask_0 < 127;
	}
	function $pow2_dow(_dow_0) {
		return TAB_0[Math.min(_dow_0, 6)];
	}
	function $iso_dow(_serial_0) {
		return $Nat_mod(nat_chk(_serial_0 + 5), 7);
	}
	function $mask_day_off(_mask_0, _dow_0) {
		return $Nat_is_eq($$Nat_mod($$Nat_div(_mask_0, $$pow2_dow(_dow_0)), 2), 1);
	}
	function $is_holiday_go($0, $1, $2) {
		for (;;) {
			let _hs_0 = $0;
			let _d_0 = $1;
			let _found_0 = $2;
			if (_hs_0.$ === "Nil") return _found_0;
			else {
				let _h_0 = _hs_0.head;
				let _rest_0 = _hs_0.tail;
				let _x_0 = $$Nat_is_eq(_d_0, _h_0);
				$0 = _rest_0;
				$1 = _d_0;
				$2 = _found_0 || _x_0;
				continue;
			}
		}
	}
	function $is_working_day_if(_off_0, _serial_0, _holidays_0) {
		if (_off_0) return !1;
		else return $Bool_not($$is_holiday_go(_holidays_0, _serial_0, !1));
	}
	function $is_working_day(_serial_0, _mask_0, _holidays_0) {
		return $is_working_day_if($$mask_day_off(_mask_0, $$iso_dow(_serial_0)), _serial_0, _holidays_0);
	}
	function $list_len_go($0, $1) {
		for (;;) {
			let _hs_0 = $0;
			let _acc_0 = $1;
			if (_hs_0.$ === "Nil") return _acc_0;
			else {
				$0 = _hs_0.tail;
				$1 = nat_chk(_acc_0 + 1);
				continue;
			}
		}
	}
	function $dec_if_working(_working_0, _rem_prev_0) {
		if (_working_0) return _rem_prev_0;
		else return nat_chk(_rem_prev_0 + 1);
	}
	function $inc_if_working(_working_0, _acc_0) {
		if (_working_0) return nat_chk(_acc_0 + 1);
		else return _acc_0;
	}
	function $workday_step_go($0, $1, $2, $3, $4, $5) {
		for (;;) {
			let _fuel_0 = $0;
			let _remaining_0 = $1;
			let _dir_0 = $2;
			let _cur_0 = $3;
			let _mask_0 = $4;
			let _holidays_0 = $5;
			if (_fuel_0 == 0) {
				if (_remaining_0 == 0) return {
					$: "Some",
					value: _cur_0
				};
				else return { $: "None" };
			} else {
				let _fuel_prev_0 = _fuel_0 - 1;
				if (_remaining_0 == 0) return {
					$: "Some",
					value: _cur_0
				};
				else {
					let _rem_prev_0 = _remaining_0 - 1;
					if (_dir_0.$ === "Forward") {
						$0 = _fuel_prev_0;
						$1 = $$dec_if_working($$is_working_day(nat_chk(_cur_0 + 1), _mask_0, _holidays_0), _rem_prev_0);
						$2 = { $: "Forward" };
						$3 = nat_chk(_cur_0 + 1);
						$4 = _mask_0;
						$5 = _holidays_0;
						continue;
					} else if (_cur_0 == 0) return { $: "None" };
					else {
						let _cur_prev_0 = _cur_0 - 1;
						$0 = _fuel_prev_0;
						$1 = $$dec_if_working($$is_working_day(_cur_prev_0, _mask_0, _holidays_0), _rem_prev_0);
						$2 = { $: "Backward" };
						$3 = _cur_prev_0;
						$4 = _mask_0;
						$5 = _holidays_0;
						continue;
					}
				}
			}
		}
	}
	function $workday_step_if(_legal_0, _start_serial_0, _count_0, _dir_0, _mask_0, _holidays_0) {
		if (_legal_0) return $workday_step_go(nat_chk(7 * nat_chk(_count_0 + $$list_len_go(_holidays_0, 0))), _count_0, _dir_0, _start_serial_0, _mask_0, _holidays_0);
		else return { $: "None" };
	}
	function $workday_step(_start_serial_0, _count_0, _dir_0, _mask_0, _holidays_0) {
		return $workday_step_if($$is_legal_mask(_mask_0), _start_serial_0, _count_0, _dir_0, _mask_0, _holidays_0);
	}
	function $networkdays_go($0, $1, $2, $3, $4) {
		for (;;) {
			let _rem_0 = $0;
			let _cur_0 = $1;
			let _mask_0 = $2;
			let _holidays_0 = $3;
			let _acc_0 = $4;
			if (_rem_0 == 0) return _acc_0;
			else {
				$0 = _rem_0 - 1;
				$1 = nat_chk(_cur_0 + 1);
				$2 = _mask_0;
				$3 = _holidays_0;
				$4 = $$inc_if_working($$is_working_day(_cur_0, _mask_0, _holidays_0), _acc_0);
				continue;
			}
		}
	}
	function $networkdays_dir(_forward_0, _start_serial_0, _end_serial_0, _mask_0, _holidays_0) {
		if (_forward_0) {
			let _x_0 = _end_serial_0 < _start_serial_0 ? 0 : _end_serial_0 - _start_serial_0;
			return {
				$: "Some",
				value: {
					$: "NetDays",
					neg: !1,
					count: $$networkdays_go(nat_chk(_x_0 + 1), _start_serial_0, _mask_0, _holidays_0, 0)
				}
			};
		} else {
			let _x_1 = _start_serial_0 < _end_serial_0 ? 0 : _start_serial_0 - _end_serial_0;
			return {
				$: "Some",
				value: {
					$: "NetDays",
					neg: !0,
					count: $$networkdays_go(nat_chk(_x_1 + 1), _end_serial_0, _mask_0, _holidays_0, 0)
				}
			};
		}
	}
	function $networkdays_if(_legal_0, _start_serial_0, _end_serial_0, _mask_0, _holidays_0) {
		if (_legal_0) return $networkdays_dir($$Nat_is_le(_start_serial_0, _end_serial_0), _start_serial_0, _end_serial_0, _mask_0, _holidays_0);
		else return { $: "None" };
	}
	function $networkdays_count(_start_serial_0, _end_serial_0, _mask_0, _holidays_0) {
		return $networkdays_if($$is_legal_mask(_mask_0), _start_serial_0, _end_serial_0, _mask_0, _holidays_0);
	}
	function $Nat_mod(_a_0, _b_0) {
		return $Nat_mod_go(nat_divmod(_a_0, _b_0));
	}
	function $Nat_is_eq(_a_0, _b_0) {
		return $Cmp_is_eq(cmp_new(_a_0, _b_0));
	}
	function $Nat_div(_a_0, _b_0) {
		return $Nat_div_go(nat_divmod(_a_0, _b_0));
	}
	function $Bool_not(_b_0) {
		if (_b_0) return !1;
		else return !0;
	}
	function $Nat_is_le(_a_0, _b_0) {
		return $Cmp_is_le(cmp_new(_a_0, _b_0));
	}
	function $Nat_mod_go(_p_0) {
		return _p_0.snd;
	}
	function $Cmp_is_eq(_c_0) {
		if (_c_0.$ === "EQ") return !0;
		else return !1;
	}
	function $Nat_div_go(_p_0) {
		return _p_0.fst;
	}
	function $Cmp_is_le(_c_0) {
		if (_c_0.$ === "GT") return !1;
		else return !0;
	}
	let $$pow2_dow = $pow2_dow;
	let $$Nat_div = $Nat_div;
	let $$Nat_mod = $Nat_mod;
	let $$Nat_is_eq = $Nat_is_eq;
	let $$is_holiday_go = $is_holiday_go;
	let $$iso_dow = $iso_dow;
	let $$mask_day_off = $mask_day_off;
	let $$is_working_day = $is_working_day;
	let $$dec_if_working = $dec_if_working;
	let $$list_len_go = $list_len_go;
	let $$is_legal_mask = $is_legal_mask;
	let $$inc_if_working = $inc_if_working;
	let $$networkdays_go = $networkdays_go;
	let $$Nat_is_le = $Nat_is_le;
	let TAB_0 = [
		1,
		2,
		4,
		8,
		16,
		32,
		64
	];
	return {
		decode_weekend_code: run_lib((a0) => run_loop($decode_weekend_code(nat_in(a0))), 1),
		is_legal_mask: run_lib((a0) => run_loop($is_legal_mask(nat_in(a0))), 1),
		is_working_day: run_lib((a0, a1, a2) => run_loop($is_working_day(nat_in(a0), nat_in(a1), a2)), 3),
		workday_step: run_lib((a0, a1, a2, a3, a4) => run_loop($workday_step(nat_in(a0), nat_in(a1), a2, nat_in(a3), a4)), 5),
		networkdays_count: run_lib((a0, a1, a2, a3) => run_loop($networkdays_count(nat_in(a0), nat_in(a1), nat_in(a2), a3)), 4)
	};
})();
