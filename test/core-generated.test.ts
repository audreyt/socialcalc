// Guards Bend-generated core freshness and bundle parity without requiring Bend.
// Catches: (a) source or generated file edited without `core:build`,
// (b) regenerated file shipped without `vp build` (CI/release rebuilds
// dist/SocialCalc.js instead of diffing the committed copy), and (c) Bend
// changing its export shape so the global-script wrapper breaks.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { describe, expect, test } from "vite-plus/test";
import { coreFiles, cores, wrapEmittedModule } from "../scripts/core.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const vpBin = join(root, "node_modules/.bin/vp");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

function formatForBundle(source: string): string {
  const formatted = execFileSync(vpBin, ["fmt", "--stdin-filepath=dist/SocialCalc.js"], {
    cwd: root,
    encoding: "utf8",
    input: `(function () {\n${source}\n})();\n`,
  });
  return formatted
    .replace(/^\(function \(\) \{\n/, "")
    .replace(/\n\}\)\(\);\n$/, "")
    .replace(/[ \t]+$/gmu, "");
}

describe("Bend-generated cores", () => {
  test("core/core.lock.json matches every kernel, law, proof, and generated file", () => {
    const lock = JSON.parse(read("core/core.lock.json")) as {
      bend: string;
      files: Record<string, string>;
    };
    expect(lock.bend.trim()).not.toBe("");

    const list = cores();
    expect(list).toContain("formula-ref");
    const actual = Object.assign({}, ...list.map(coreFiles)) as Record<string, string>;
    expect(actual, "stale core/core.lock.json — run core:build").toEqual(lock.files);
  });

  test("dist/SocialCalc.js ships the committed generated kernel before formula-ref.ts", () => {
    const bundle = read("dist/SocialCalc.js");
    const hasInstrumented =
      process.env.SOCIALCALC_COVERAGE !== "1" && process.env.SOCIALCALC_MUTATION_RUN !== "1";
    const instrumented = hasInstrumented ? read("dist/SocialCalc.instrumented.js") : null;

    for (const name of cores()) {
      const rel = `js/${name}-kernel.generated.js`;
      const generated = read(rel);
      const rawPos = bundle.indexOf(generated);
      const pos = rawPos !== -1 ? rawPos : bundle.indexOf(formatForBundle(generated));
      expect(pos, `dist/SocialCalc.js is stale vs ${rel} — run vp build`).toBeGreaterThan(-1);

      if (name === "formula-ref") {
        expect(bundle.indexOf("FormulaRefRoot = SocialCalc")).toBeGreaterThan(pos);
      }
      if (instrumented !== null) {
        expect(instrumented.includes(generated), `uninstrumented ${rel} missing`).toBe(true);
      }
    }
  });

  test("generated kernel exposes its global API and wrapper rejects unexpected module shapes", () => {
    const generated = read("js/formula-ref-kernel.generated.js");
    const kernel = vm.runInNewContext(`${generated}\nFormulaRefKernel;`) as typeof FormulaRefKernel;
    expect(typeof kernel.adjust).toBe("function");
    expect(typeof kernel.offset).toBe("function");
    expect(typeof kernel.replace).toBe("function");
    expect(kernel.adjust({ $: "Nil" }, { $: "Same" }, { $: "Same" })).toEqual({ $: "Nil" });

    for (const [src, key, want] of [
      ['const x = 1;export default { "a": () => x };\n', "a", 1],
      ['function f() { return 2; }\nexport default { "f": f };\n', "f", 2],
    ] as const) {
      const wrapped = wrapEmittedModule("formula-ref", src, "bend 2.0.41");
      const out = vm.runInNewContext(`${wrapped}\nFormulaRefKernel;`) as Record<
        string,
        () => number
      >;
      expect(out[key]!()).toBe(want);
    }

    for (const [bad, pattern] of [
      ["const x = 1;\n", /1 default export/],
      ["export default {};\nexport default {};\n", /1 default export/],
      ["export default 42;\n", /default object export/],
      ["export default {};\nconst extra = 1;\n", /default object export/],
      ["export const y = 1;\nexport default {};\n", /unexpected ES module/],
      ['import "x";\nexport default {};\n', /unexpected ES module/],
    ] as const) {
      expect(() => wrapEmittedModule("formula-ref", bad, "bend 2.0.41")).toThrow(pattern);
    }
  });
});
