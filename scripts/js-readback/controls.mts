// End-to-end controls adapted from bend-js-readback/mutations.mts (social).
// Mutate only fresh copies. Never count a crash, timeout or missing tool as a kill.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const out = process.argv[2];
assert(out && process.argv.length === 3, "usage: node controls.mts NEW_OUTPUT_DIR");
const root = resolve(out);
mkdirSync(root, { mode: 0o700 });
const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));
const gate = path("./gate.sh");
const kernel = path("../../core/formula-ref/kernel.bend");
const original = readFileSync(path("../../js/formula-ref-kernel.generated.js"), "utf8");

type Change = readonly [string, string, string, "reader" | `eq_${string}` | "pass"];
const cases: readonly Change[] = [
  ["original", "", "", "pass"],
  ["alpha-inline", "_ok_0", "_enabled_3", "pass"],
  ["grid-bound", "702", "701", "eq_in_grid"],
  ["compare-actuals", "}(_a_0, _b_0));", "}(_b_0, _a_0));", "eq_Nat_is_le"],
  [
    "grid-formals",
    "function(_ok_0, _acol_0, _col_0, _arow_0, _row_0)",
    "function(_ok_0, _acol_0, _row_0, _arow_0, _col_0)",
    "eq_grid_cell_if",
  ],
  ["remove-actuals", "}(_n_0, _e_0.at, _e_0.by)", "}(_n_0, _e_0.by, _e_0.at)", "eq_edit_axis"],
  ["insert-order", "_n_0 < _at_0", "_at_0 < _n_0", "eq_insert_axis"],
  [
    "adjust-projection",
    "_t_0.arow, _t_0.row, _cols_0",
    "_t_0.arow, _t_0.col, _cols_0",
    "eq_adjust_tok",
  ],
  ["offset-lock", "$$shift_leg(_arow_0,", "$$shift_leg(_acol_0,", "eq_offset_cell_if"],
  ["replace-field", "row: _t_0.row", "row: _t_0.col", "eq_replace_cell"],
  ["qualifier", '=== "Bang") return !0', '=== "Bang") return !1', "eq_next_q"],
  ["loop-state", "$1 = $$next_q(_t_0, _q_0);", "$1 = _q_0;", "eq_adjust_go"],
  [
    "reverse",
    "head: _h_0,\n\t\t\t\t\ttail: _acc_0",
    'head: _h_0,\n\t\t\t\t\ttail: { $: "Nil" }',
    "eq_List_reverse_go",
  ],
  [
    "adjust-entry",
    "$adjust_go(_ts_0, !1, _cols_0, _rows_0",
    "$adjust_go(_ts_0, !1, _rows_0, _cols_0",
    "eq_adjust",
  ],
  ["offset-entry", "$offset_go(_ts_0, !1", "$offset_go(_ts_0, !0", "eq_offset"],
  ["replace-entry", "$replace_go(_rs_0, !1", "$replace_go(_rs_0, !0", "eq_replace"],
  ["wrong-export", "}(a0, a1, a2)), 3)", "}(a0, a2, a1)), 3)", "reader"],
  ["wrong-arity", "}(a0)), 1)", "}(a0)), 2)", "reader"],
  ["omit-offset", "offset: run_lib", "extra: run_lib", "reader"],
  ["trampoline", "r = r.f(r.x)", "r = r.x", "reader"],
  ["comparison", 'a === b ? "EQ"', 'a === b ? "GT"', "reader"],
  ["alias", "$$Bool_and = $Bool_and;", "$$Bool_and = $shift_nat;", "reader"],
  ["missing-global", "$$edit_axis(_rows_0", "$edit_axis(_rows_0", "reader"],
  [
    "capture",
    "if (_q_0) return $grid_cell(_acol_0, _col_0",
    "if (_q_0) return $grid_cell(_acol_0, _t_0.row",
    "reader",
  ],
  ["stuck-loop", "$0 = _ts_0.tail;", "$0 = _ts_0;", "reader"],
  ["early-exit", "$3 = _rows_0;", "$3 = _rows_0; break;", "reader"],
  ["read-register", "$$adjust_tok(_q_0,", "$$adjust_tok($1,", "reader"],
  ["snapshot-order", "let _cols_0 = $2;", "let _cols_0 = $3;", "reader"],
  ["lost-check", "nat_chk(_by_0 + _n_0)", "_by_0 + _n_0", "reader"],
  ["wide-summand", "nat_chk(_by_0 + _n_0)", "nat_chk(_by_0 + nat_chk(_n_0 + _n_0))", "reader"],
  ["ceiling", "0xffffffffffff", "0xfffffffffffe", "reader"],
  ["lost-throw", "throw ", "return ", "reader"],
  ["subtract", "? 0 : _n_0 - _by_0", "? 0 : _by_0 - _n_0", "reader"],
  ["invalid-projection", "_mr_0.value", "_mr_0.row", "reader"],
  ["unknown-tag", '=== "Insert"', '=== "InserT"', "reader"],
  ["duplicate-field", "col: _col_0,", "col: _col_0, col: 1,", "reader"],
  ["mutate-input", "return _t_0;", "{ _t_0.row = 0; return _t_0; }", "reader"],
  ["shadow", "let _t_0 = _ts_0.head;", "let _q_0 = _q_0; let _t_0 = _ts_0.head;", "reader"],
  ["asi", "return $adjust_go", "return\n $adjust_go", "reader"],
  ["arrow-break", "(...a) =>", "(...a)\n=>", "reader"],
  ["comment-break", "// Generated", "// X\u2028throw 1; // Generated", "reader"],
  ["trailing-code", "})();", "})(); throw 42;", "reader"],
];

for (const [label, before, after, expected] of cases) {
  const site = original.indexOf(before);
  assert(site >= 0, `missing mutation site: ${label}`);
  const changed =
    label === "alpha-inline"
      ? original.replaceAll(before, after)
      : original.replace(before, () => after);
  if (label !== "original") assert.notEqual(changed, original);
  const file = resolve(root, `${label}.js`);
  const dir = resolve(root, label);
  writeFileSync(file, changed, { flag: "wx" });
  const run = spawnSync("sh", [gate, "social", kernel, file, dir], {
    encoding: "utf8",
    timeout: 120000,
  });
  if (run.error) throw run.error;
  const output = run.stdout + run.stderr;
  writeFileSync(resolve(root, `${label}.log`), output);
  const actual =
    run.status === 0 && output === "social shipped.js: 32 equalities; ALL PROOFS CHECK\n"
      ? "pass"
      : run.status === 2 && output.startsWith("REFUSED ")
        ? "reader"
        : run.status === 1 && output.startsWith("NO VERDICT: Back.bend\nSOME PROOFS FAIL\n")
          ? output.match(/^Location: (eq_\w+)$/m)?.[1]
          : "inconclusive";
  assert.equal(
    actual,
    expected,
    `${label} status=${run.status} signal=${run.signal}: ${output.slice(0, 1000)}`,
  );
  const why = actual === "reader" ? output.trim() : actual;
  console.log(`${label}\tJS:${original.slice(0, site).split("\n").length}\t${why}`);
}
console.log(`${cases.length} controls passed`);
