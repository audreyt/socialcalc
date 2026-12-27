// SocialCalc subset of bend-js-readback/{proof,emit}.mts. Keep the JS
// denotation separate from the source side used to construct rewrite motives.
import { bend, type Sig } from "./abi.mts";
import { requireThat } from "./tokens.mts";

type Step = { readonly proof: string; readonly hole: string };
export type Term = {
  readonly js: string;
  readonly source: string;
  readonly steps: readonly Step[];
};
export type Row = {
  readonly patterns: readonly string[];
  readonly term: Term;
  readonly line: number;
};
type Render = (args: readonly string[]) => string;

export const literal = (s: string): Term => ({ js: s, source: s, steps: [] });

// Work from js_* back to the source one argument at a time. Only a named
// call adds an equation; primitives and constructors just lift child steps.
export function apply(
  args: readonly Term[],
  render: Render,
  call?: { readonly source: Render; readonly proof: Render },
): Term {
  const parts = args.map((t) => t.js);
  const js = render(parts);
  const steps: Step[] = [];
  args.forEach((t, i) => {
    for (const step of t.steps) {
      parts[i] = step.hole;
      steps.push({ proof: step.proof, hole: render(parts) });
    }
    parts[i] = t.source;
  });
  if (call) steps.push({ proof: call.proof(parts), hole: "_" });
  return { js, source: call ? call.source(parts) : render(parts), steps };
}

export function invoke(f: Sig, args: readonly Term[], type: string): Term {
  const prefix = f.poly ? `${bend(type.slice(1))}, ` : "";
  const call =
    (name: string, quant = ""): Render =>
    (xs) =>
      `${name}(${quant}${prefix}${xs.join(", ")})`;
  return apply(args, call(`js_${f.id}`), {
    source: call(f.source, f.poly ? "&2, " : ""),
    proof: call(`eq_${f.id}`),
  });
}

export function emit(f: Sig, rows: readonly Row[]) {
  const params = f.params.map((_, i) => `v${i}`);
  const match = params.flatMap((id, i) => (rows.some((r) => r.patterns[i] !== id) ? [i] : []));
  requireThat(rows.length === 1 || match.length, `ambiguous cases in ${f.id}`);
  const decl = f.params.map((type, i) => `+${params[i]}: ${bend(type)}`);
  if (f.poly) decl.unshift("-A: Data");
  const ty = bend(f.result);
  const lhs: Render = (xs) => `${f.source}(${f.poly ? "&2, A, " : ""}${xs.join(", ")})`;
  const args = (f.poly ? "A, " : "") + params.join(", ");

  function cases(proving: boolean) {
    const out = match.length ? [`  match ${match.map((i) => params[i]).join(" ")}:`] : [];
    const pad = match.length ? "      " : "  ";
    for (const { patterns, term, line } of rows) {
      if (match.length) out.push(`    case ${match.map((i) => patterns[i]).join(" ")}:`);
      if (proving) {
        for (const { proof, hole } of term.steps) {
          out.push(`${pad}%${proof} : {${lhs(patterns)} == ${hole} : ${ty}}`);
        }
        out.push(`${pad}{==}`);
      } else {
        out.push(`${pad}${term.js} # JS:${line}`);
      }
    }
    return out.join("\n");
  }
  return [
    `def js_${f.id}(${decl.join(", ")}) -> ${ty}:`,
    cases(false),
    "",
    `law eq_${f.id}:`,
    ...decl.map((d) => `  for ${d}`),
    `  {${lhs(params)} == js_${f.id}(${args}) : ${ty}}`,
    `def eq_${f.id}(${args}):`,
    cases(true),
    "",
  ].join("\n");
}
