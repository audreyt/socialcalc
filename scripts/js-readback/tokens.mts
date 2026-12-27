// Adapted from bend-js-readback/syntax.mts. Only this lexer consumes JS bytes.
export class Refusal extends Error {}

export function requireThat(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Refusal(message);
}

function lex(text: string, firstLine: number) {
  const token =
    /[ \t\n]+|[a-zA-Z_$][a-zA-Z_$0-9]*|0x[0-9a-f]+|[0-9]+|"[a-zA-Z0-9_ :$^-]*"|===|==|=>|\.\.\.|&&|[+=!.,:;?(){}<>-]/y;
  const tokens = [];
  let line = firstLine;
  for (let i = 0; i < text.length;) {
    token.lastIndex = i;
    const word = token.exec(text)?.[0];
    requireThat(word, `JS:${line} unsupported byte near ${text.slice(i, i + 20)}`);
    if (word.trim()) tokens.push({ word, line });
    line += word.split("\n").length - 1;
    i += word.length;
  }
  return tokens;
}

export function cursor(text: string) {
  requireThat(!/[\r\u2028\u2029\ufffd]/.test(text), "noncanonical encoding/line ending");
  const header = text.match(/^(?:\/\/[^\n]*\n)*/)?.[0] ?? "";
  const annotation = "/** @type {FormulaRefKernelApi} */";
  requireThat(text.startsWith(annotation, header.length), "missing wrapper declaration");
  const tokens = lex(text.slice(header.length + annotation.length), header.split("\n").length);
  let pos = 0;
  const peek = () => tokens.at(pos)?.word;
  const line = () => tokens.at(pos)?.line ?? -1;

  function take(pattern: RegExp | string): string {
    const word = peek();
    requireThat(
      word && (typeof pattern === "string" ? word === pattern : pattern.test(word)),
      `JS:${line()} expected ${pattern}, got ${word}`,
    );
    const at = line();
    if (word === "=>")
      requireThat(tokens.at(pos - 1)?.line === at, `JS:${at} newline before arrow`);
    pos++;
    if (word === "return" || word === "throw") {
      requireThat(at === line(), `JS:${at} line break after ${word}`);
    }
    return word;
  }

  const eat = (word: string) => peek() === word && Boolean(take(word));
  const exact = (code: string) => lex(code, 1).forEach(({ word }) => take(word));
  function parens<T>(read: () => T): T[] {
    take("(");
    const items = [];
    if (!eat(")")) {
      do items.push(read());
      while (eat(","));
      take(")");
    }
    return items;
  }
  return { peek, line, take, eat, exact, parens };
}
