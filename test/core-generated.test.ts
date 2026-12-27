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
    const bundle = read("dist/SocialCalc.js").replace(/\r\n/g, "\n");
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

  test("generated kernel exposes only its public API and wrapper rejects unexpected shapes", async () => {
    const generated = read("js/formula-ref-kernel.generated.js");
    const kernel = vm.runInNewContext(`${generated}\nFormulaRefKernel;`) as typeof FormulaRefKernel;
    expect(Object.keys(kernel).sort()).toEqual(["adjust", "offset", "replace"]);
    expect(kernel.adjust({ $: "Nil" }, { $: "Same" }, { $: "Same" })).toEqual({ $: "Nil" });

    const sample =
      'function dead() { return 2n; }\nconst x = 1;export default { "dead": dead, "adjust": () => x, "offset": () => 2, "replace": () => 3 };\n';
    const wrapped = await wrapEmittedModule("formula-ref", sample, "bend 2.0.41");
    expect(wrapped).not.toContain("2n");
    const out = vm.runInNewContext(`${wrapped}\nFormulaRefKernel;`) as Record<string, () => number>;
    expect(Object.keys(out).sort()).toEqual(["adjust", "offset", "replace"]);
    expect([out.adjust!(), out.offset!(), out.replace!()]).toEqual([1, 2, 3]);

    for (const [bad, pattern] of [
      ["const x = 1;\n", /1 default export/],
      ["export default {};\nexport default {};\n", /one default export/i],
      ["export default 42;\n", /default object export/],
      ["export default {};\nconst extra = 1;\n", /default object export/],
      ["export const y = 1;\nexport default {};\n", /unexpected ES module/],
      ['import "x";\nexport default {};\n', /unexpected ES module/],
      ['export default { "adjust": () => 1, "offset": () => 2 };\n', /missing required export/],
    ] as const) {
      await expect(wrapEmittedModule("formula-ref", bad, "bend 2.0.41")).rejects.toThrow(pattern);
    }
  });
});
