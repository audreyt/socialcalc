// Adapted from bend-js-readback/abi/social.mts. These are interfaces, not bodies.
// * and ? mean reusable List and Maybe. ! widens every Nat leaf from 47 to 48 bits.
import { requireThat } from "./tokens.mts";

const types = `
Tok Cell acol Bool col Nat arow Bool row Nat
Tok Bang
Tok Colon
Tok Sign
Tok Other
Tok Dead
Edit Same
Edit Insert at Nat by Nat
Edit Remove at Nat by Nat
Shift Up by Nat
Shift Down by Nat
Band Band left Nat right Nat top Nat bottom Nat
Spot Spot col Nat row Nat
Ref Ref tok Tok to ?Spot`;

// Dependency order. $ declarations, $$ let-bound functions, @parent closed
// IIFEs (no callable JS binding), loop declarations and exported IIFEs.
const functions = `
$ Bool.and Bool Bool Bool
@Nat_is_le Cmp.is_le Cmp Bool
$$ Nat.is_le Nat! Nat! Bool
loop List.reverse.go *A *A *A
$ List.reverse *A *A
$$ in_grid Nat! Nat! Bool
@grid_cell grid_cell.if Bool Bool Nat! Bool Nat! Tok!
$ grid_cell Bool Nat! Bool Nat! Tok!
$$ next_q Tok Bool Bool
@insert_axis insert_axis.if Bool Nat Nat Nat!
$$ insert_axis Nat Nat Nat Nat!
@remove_axis_if remove_axis.past Bool Nat Nat ?Nat
$ remove_axis.if Bool Nat Nat Nat ?Nat
@edit_axis remove_axis Nat Nat Nat ?Nat
$$ edit_axis Edit Nat ?Nat!
$ adjust_pair ?Nat! ?Nat! Bool Bool Tok!
@adjust_tok adjust_cell Bool Bool Nat Bool Nat Edit Edit Tok!
$$ adjust_tok Bool Tok Edit Edit Tok!
loop adjust.go *Tok Bool Edit Edit *Tok! *Tok!
entry adjust *Tok Edit Edit *Tok!
$ in_band Band Nat Nat Bool
$ shift_nat Shift Nat Nat!
$$ shift_leg Bool Shift Nat Nat!
$$ offset_active ?Band Bool Nat Nat Bool
@offset_tok offset_cell.if Bool Bool Nat Bool Nat Shift Shift Tok!
$$ offset_tok Bool Tok Shift Shift ?Band Tok!
loop offset.go *Tok Bool Shift Shift ?Band *Tok! *Tok!
entry offset *Tok Shift Shift ?Band *Tok!
$ replace_cell Bool Bool Bool ?Spot ?Tok
$$ replace_step Bool Tok ?Spot ?Tok
loop replace.go *Ref Bool *?Tok *?Tok
entry replace *Ref *?Tok`;

export type Sig = {
  readonly key: string;
  readonly id: string;
  readonly source: string;
  readonly params: readonly string[];
  readonly result: string;
  readonly loop: boolean;
  readonly poly: boolean;
};

const rows = (text: string) =>
  text
    .trim()
    .split("\n")
    .map((row) => row.split(" "));
export const signatures: readonly Sig[] = rows(functions).map(([site, name, ...params]) => {
  const result = params.pop();
  requireThat(site && name && result, "bad ABI signature");
  const id = name.replaceAll(".", "_");
  const loop = site === "loop";
  const key = site.startsWith("@") ? site : site === "entry" ? id : (loop ? "$" : site) + id;
  const source = /^(Bool|Cmp|Nat|List)\./.test(name) ? name : `K.${name}`;
  return { key, id, source, params, result, loop, poly: name.startsWith("List.") };
});

export function bend(type: string): string {
  if (type.startsWith("*")) return `List<&2, ${bend(type.slice(1))}>`;
  if (type.startsWith("?")) return `Maybe<&2, ${bend(type.slice(1))}>`;
  const name = type.replace(/!$/, "");
  return ["Bool", "Nat", "Cmp", "A"].includes(name) ? name : `K.${name}`;
}

export type Variant = {
  readonly tag: string;
  readonly ctor: string;
  readonly fields: readonly { readonly key: string; readonly type: string }[];
};

export function shapes(type: string): readonly Variant[] {
  const name = type.replace(/!$/, "");
  const item = name.slice(1);
  const base = name.startsWith("*")
    ? [["Nil"], ["Con", "head", item, "tail", name]]
    : name.startsWith("?")
      ? [["None"], ["Some", "value", item]]
      : name === "Bool"
        ? [["True"], ["False"]]
        : name === "Cmp"
          ? [["LT"], ["EQ"], ["GT"]]
          : undefined;
  const variants =
    base ??
    rows(types)
      .filter((row) => row[0] === name)
      .map((row) => row.slice(1));
  return variants.map(([tag, ...pairs]) => {
    requireThat(tag && pairs.length % 2 === 0, "bad ABI variant");
    const fields = [];
    while (pairs.length) {
      const key = pairs.shift(),
        field = pairs.shift();
      requireThat(key && field, "bad ABI field");
      const wide = type.endsWith("!") && field !== "Bool";
      fields.push({ key, type: wide ? field + "!" : field });
    }
    return { tag, ctor: base ? tag : `K.${tag}`, fields };
  });
}
