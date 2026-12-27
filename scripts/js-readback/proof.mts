// Constructor splitting and proof recovery adapted from bend-js-readback/proof.mts.
import { shapes, signatures, type Sig, type Variant } from "./abi.mts";
import { apply, emit, invoke, literal, type Row, type Term } from "./emit.mts";
import { parse, type Body, type Expr, type Tree } from "./syntax.mts";
import { Refusal, requireThat } from "./tokens.mts";

type Slot = { readonly id: string; readonly type: string };
class Split extends Error {
  readonly id: string;
  readonly variants: readonly Variant[];
  constructor(id: string, variants: readonly Variant[]) {
    super(id);
    this.id = id;
    this.variants = variants;
  }
}

function translate(f: Sig, body: Body, earlier: ReadonlyMap<string, Sig>) {
  const inputs = f.params.map((type, i) => ({ id: `v${i}`, type }));
  const known = new Map<string, Variant>();
  const seen = new Set<Tree>();
  const sums = new Set<Expr>();
  const rows: Row[] = [];
  let backEdge = false;

  function open(x: Slot) {
    const v = known.get(x.id);
    if (v) return v;
    const variants = shapes(x.type);
    requireThat(variants.length, `cannot inspect ${x.type}`);
    throw new Split(x.id, variants);
  }
  function pattern(x: Slot): string {
    const v = known.get(x.id);
    if (!v) return x.id;
    const subs = v.fields.map((field, i) => pattern({ id: `${x.id}_${i}`, type: field.type }));
    return `${v.ctor}{${subs.join(", ")}}`;
  }

  function branch() {
    // Each lifted function starts afresh: actual parameter order, no captures.
    const env = new Map<string, Slot>();
    body.params.forEach((name, i) => {
      const x = inputs[i];
      requireThat(x, "unknown parameter");
      env.set(name, x);
    });
    function ref(op: string): Slot {
      const [name, key] = op.split(".");
      const x = name && env.get(name);
      requireThat(x, `unbound ${op}`);
      if (!key) return x;
      const fields = open(x).fields;
      const i = fields.findIndex((field) => field.key === key);
      const field = fields[i];
      requireThat(field, `no field ${op} on ${pattern(x)}`);
      return { id: `${x.id}_${i}`, type: field.type };
    }
    function evaluate(e: Expr, want: string): Term {
      const { op, args } = e;
      function fits(type: string) {
        requireThat(type === want || type + "!" === want, `expected ${want}, got ${type} at ${op}`);
      }
      function children(types: readonly string[]) {
        requireThat(args.length === types.length, `arity of ${op}`);
        return args.map((arg, i) => {
          const type = types[i];
          requireThat(type, `missing argument type for ${op}`);
          return evaluate(arg, type);
        });
      }
      if (op.startsWith("_")) {
        const x = ref(op);
        fits(x.type);
        return literal(pattern(x));
      }
      if (/^\d+$/.test(op)) {
        requireThat(Number(op) <= 4294967295, "literal out of range");
        fits("Nat");
        return literal(op + "n");
      }
      if (op === "True" || op === "False") {
        fits("Bool");
        return literal(`${op}{}`);
      }
      if (op.startsWith("#")) {
        const v = shapes(want).find((c) => c.tag === op.slice(1));
        requireThat(
          v && want !== "Bool" && v.fields.map((p) => p.key).join() === e.keys?.join(),
          `bad ${op} layout for ${want}`,
        );
        return apply(children(v.fields.map((p) => p.type)), (xs) => `${v.ctor}{${xs.join(", ")}}`);
      }
      // Bounds.checked_sum with m=2^47-1. Both operands must be narrow;
      // no narrowing back to Nat, even inside an eagerly evaluated argument.
      if (op === "Nat.add" || op === "Nat.sub") {
        if (op === "Nat.add") sums.add(e);
        fits(op === "Nat.add" ? "Nat!" : "Nat");
        return apply(children(["Nat", "Nat"]), (xs) => `${op}(${xs.join(", ")})`);
      }
      if (op === "Nat.is_lt" || op === "Nat.cmp") {
        fits(op === "Nat.cmp" ? "Cmp" : "Bool");
        return apply(children(["Nat!", "Nat!"]), (xs) => `${op}(${xs.join(", ")})`);
      }
      if (op === "recur") {
        const first = args[0];
        requireThat(
          f.loop &&
            first?.op.startsWith("_") &&
            ref(first.op).id === "v0_1" &&
            known.get("v0")?.tag === "Con",
          "loop must consume the input tail",
        );
        backEdge = true;
      }
      const g = op === "recur" ? f : earlier.get(op);
      requireThat(g, `unknown or non-decreasing call ${op}`);
      // Only List.reverse and its worker are polymorphic, both *A -> ... -> *A.
      if (g.poly) {
        requireThat(want.startsWith("*"), `list result expected at ${op}`);
        return invoke(g, children(g.params.map(() => want)), want);
      }
      fits(g.result);
      return invoke(g, children(g.params), g.result);
    }

    let t = body.tree;
    for (;;) {
      seen.add(t);
      if ("result" in t) {
        const term = evaluate(t.result, f.result);
        rows.push({ patterns: inputs.map(pattern), line: t.line, term });
        return;
      }
      if ("local" in t) {
        requireThat(!env.has(t.local), `shadowing ${t.local}`);
        env.set(t.local, ref(t.value));
        t = t.body;
      } else {
        const x = ref(t.test);
        if (t.tag) {
          const tag = t.tag;
          requireThat(
            x.type !== "Bool" && shapes(x.type).some((v) => v.tag === tag),
            `invalid test ${t.test} ${tag}`,
          );
        } else {
          requireThat(x.type === "Bool", `not a boolean ${t.test}`);
        }
        t = open(x).tag === (t.tag || "True") ? t.yes : t.no;
      }
    }
  }

  // Replay with each constructor of every newly inspected slot, including
  // projections nested under a previously matched constructor.
  function split() {
    try {
      branch();
    } catch (s) {
      if (!(s instanceof Split)) throw s;
      for (const v of s.variants) {
        known.set(s.id, v);
        split();
      }
      known.delete(s.id);
    }
  }
  function covered(t: Tree) {
    requireThat(seen.has(t), `unread arm of ${f.id}`);
    if ("test" in t) {
      covered(t.yes);
      covered(t.no);
    }
    if ("local" in t) covered(t.body);
  }
  split();
  covered(body.tree);
  requireThat(backEdge === f.loop, "missing loop edge");
  const checked = ["insert_axis_if", "remove_axis_if", "shift_nat"].includes(f.id);
  requireThat(sums.size === Number(checked), `unexpected nat_chk count ${sums.size}`);
  return emit(f, rows);
}

export function recover(text: string) {
  const bodies = parse(text);
  const earlier = new Map<string, Sig>();
  const out = ["import Base\nimport ./kernel.bend as K\n"];
  for (const f of signatures) {
    const body = bodies.get(f.key);
    requireThat(body && !earlier.has(f.key), `missing or duplicate ${f.key}`);
    try {
      out.push(translate(f, body, earlier));
    } catch (e) {
      if (e instanceof Refusal) throw new Refusal(`JS:${body.line} ${f.id}: ${e.message}`);
      throw e;
    }
    earlier.set(f.key, f);
  }
  return out.join("\n");
}
