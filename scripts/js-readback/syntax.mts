// Restricted grammar derived from bend-js-readback/syntax.mts. There is no
// preprocessing of executable tokens and no evaluation of the supplied script.
import { signatures, type Sig } from "./abi.mts";
import { cursor, requireThat } from "./tokens.mts";

export type Expr = {
  readonly op: string;
  readonly args: readonly Expr[];
  readonly keys?: readonly string[];
};
export type Tree =
  | { readonly test: string; readonly tag: string; readonly yes: Tree; readonly no: Tree }
  | { readonly local: string; readonly value: string; readonly body: Tree }
  | { readonly result: Expr; readonly line: number };
export type Body = {
  readonly params: readonly string[];
  readonly tree: Tree;
  readonly line: number;
};

const local = /^_[a-zA-Z_0-9]+$/;
const field = /^[a-zA-Z][a-zA-Z_0-9]*$/;
const callable = /^\$\$?[a-zA-Z][a-zA-Z_0-9]*$/;
// Bend 2.0.41 runtime patterns: Copyright 2026 HigherOrderCO, Apache-2.0.
const runtime = `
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
  function run_lib(f,n) {
    return (...a) => a.length < n ? run_lib((...b) => f(...a,...b), n-a.length) : run_loop(f(...a));
  }`;

export function parse(text: string) {
  const { peek, line, take, eat, exact, parens } = cursor(text);
  const bodies = new Map<string, Body>();
  const tag = () => take(/^"[a-zA-Z][a-zA-Z_0-9]*"$/).slice(1, -1);
  function ref() {
    const name = take(local);
    return eat(".") ? `${name}.${take(field)}` : name;
  }

  function body(key: string) {
    const sig = signatures.find((s) => s.key === key);
    const start = line();
    requireThat(sig && !bodies.has(key), `JS:${start} unknown or duplicate function ${key}`);
    const registers = sig.loop ? sig.params.map((_, i) => `$${i}`) : [];
    const params = sig.loop ? snapshots(registers) : parens(() => take(local));
    requireThat(
      params.length === sig.params.length && new Set(params).size === params.length,
      `JS:${start} bad parameters for ${key}`,
    );
    if (!sig.loop) take("{");
    const tree = statement(sig, true);
    if (sig.loop) take("}");
    take("}");
    bodies.set(key, { params, tree, line: start });
  }

  function snapshots(registers: readonly string[]) {
    exact(`(${registers.join(",")}) { for (;;) {`);
    return registers.map((r) => {
      take("let");
      const name = take(local);
      exact(`=${r};`);
      return name;
    });
  }

  function inline(parent: Sig): Expr {
    const op = `@${parent.id}`;
    body(op);
    // The comparator is a primitive only after matching its entire closed
    // two-argument implementation. Its actual arguments are still expressions.
    if (parent.id === "Nat_is_le") {
      exact(`(function(a,b){return {$:a<b?"LT":a===b?"EQ":"GT"};}`);
      const args = parens(() => expr(parent));
      take(")");
      return { op, args: [{ op: "Nat.cmp", args }] };
    }
    return { op, args: parens(() => expr(parent)) };
  }

  function atom(f: Sig): Expr {
    if (eat("function")) return inline(f);
    if (eat("{")) {
      exact("$:");
      const op = "#" + tag();
      const keys = [],
        args = [];
      while (eat(",")) {
        keys.push(take(field));
        take(":");
        args.push(expr(f));
      }
      take("}");
      return { op, keys, args };
    }
    if (eat("!")) return { op: take(/^[01]$/) === "0" ? "True" : "False", args: [] };
    if (/^[0-9]/.test(peek() ?? "")) return { op: take(/^(0|[1-9]\d*)$/), args: [] };
    if (peek()?.startsWith("_")) return { op: ref(), args: [] };
    if (eat("nat_chk")) {
      take("(");
      const x = atom(f);
      take("+");
      const y = atom(f);
      take(")");
      return { op: "Nat.add", args: [x, y] };
    }
    const name = take(callable);
    const op = name === "$$Bool_and" ? "$Bool_and" : name;
    return { op, args: parens(() => expr(f)) };
  }

  function expr(f: Sig): Expr {
    const x = atom(f);
    if (!eat("<")) return x;
    const y = atom(f);
    if (!eat("?")) return { op: "Nat.is_lt", args: [x, y] };
    requireThat(local.test(x.op) && local.test(y.op), "subtraction expects two locals");
    exact("0:");
    take(x.op);
    take("-");
    take(y.op);
    return { op: "Nat.sub", args: [x, y] };
  }

  function arm(f: Sig): Tree {
    if (!eat("{")) return statement(f, false);
    const tree = statement(f, true);
    take("}");
    return tree;
  }

  function statement(f: Sig, block: boolean): Tree {
    if (block && eat("let")) {
      const name = take(local);
      take("=");
      const value = ref();
      take(";");
      return { local: name, value, body: statement(f, true) };
    }
    if (eat("if")) {
      take("(");
      const test = take(local);
      let match = "";
      if (eat(".")) {
        exact("$ ===");
        match = tag();
      }
      take(")");
      const yes = arm(f);
      take("else");
      return { test, tag: match, yes, no: arm(f) };
    }
    const at = line();
    if (eat("return")) {
      const result = expr(f);
      take(";");
      return { line: at, result };
    }
    // Oxc drops the final continue. Fall-through is a back edge only at
    // block end. The RHS grammar cannot read any (possibly updated) register.
    requireThat(block && f.loop, `JS:${at} expected return`);
    const args = f.params.map((_, i) => {
      exact(`$${i}=`);
      const value = expr(f);
      take(";");
      return value;
    });
    return { line: at, result: { op: "recur", args } };
  }

  exact(runtime);
  while (eat("function")) body(take(/^\$[a-zA-Z][a-zA-Z_0-9]*$/));
  let alias = false;
  while (eat("let")) {
    const key = take(/^\$\$[a-zA-Z][a-zA-Z_0-9]*$/);
    take("=");
    if (key === "$$Bool_and") {
      requireThat(!alias && bodies.has("$Bool_and"), `JS:${line()} invalid alias`);
      take("$Bool_and");
      alias = true;
    } else {
      take("function");
      body(key);
    }
    take(";");
  }
  requireThat(alias, "missing $$Bool_and alias");
  exact("return {");
  for (const [i, name] of ["adjust", "offset", "replace"].entries()) {
    if (i) take(",");
    const sig = signatures.find((s) => s.key === name);
    requireThat(sig, `missing entry ${name}`);
    const args = sig.params.map((_, j) => `a${j}`).join(",");
    exact(`${name}:run_lib((${args})=>run_loop(function`);
    body(name);
    exact(`(${args})),${sig.params.length})`);
  }
  exact("};})();");
  requireThat(peek() === undefined, `JS:${line()} trailing code`);
  requireThat(bodies.size === signatures.length, "incomplete function set");
  return bodies;
}
