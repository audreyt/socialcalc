# Bend cores

Verified Bend 2 kernels compiled to JavaScript and bundled into SocialCalc.

## Split of responsibilities

- **Kernel (`core/formula-ref/kernel.bend`)** decides what happens to each
  formula token on insert/delete (`adjust`), copy/fill/sort (`offset`), and
  cell move (`replace`): sheet qualification (`!` / `:`), `$` locking, band
  checks, column `1..702` / row `>= 1` bounds, and `#REF!` (`Dead`).
- **Host (`js/formula-ref.ts`)** tokenizes formulas, clamps rows and offsets
  for Bend's `Nat` range, calls `FormulaRefKernel`, and prints tokens back to
  formula text. A1 coordinate algebra and `RewriteSheetNameInFormula` stay in
  `js/formula-ref.ts`.

## Files

- `core/formula-ref/kernel.bend`: Bend 2 kernel (`adjust`, `offset`, `replace`).
- `core/formula-ref/LAWS.bend`: laws using `Base` and kernel data types only.
- `core/formula-ref/PROOF.bend`: proofs checked by `bend PROOF.bend --verdict`.
- `core/core.lock.json`: pinned Bend version and SHA-256 hashes of all sources
  and generated kernels.
- `js/formula-ref-kernel.generated.js`: emitted global script defining
  `FormulaRefKernel`; never edit by hand. Its runtime helpers come from Bend
  (Apache-2.0; see `LICENSE.txt` and `LEGAL.txt`).
- `types/formula-ref-kernel.d.ts`: internal ambient types for `FormulaRefKernel`.

## Changing a kernel

1. Edit `core/formula-ref/{kernel,LAWS,PROOF}.bend`.
2. Prove: `bend PROOF.bend --verdict` (must output `ALL PROOFS CHECK`).
3. Emit JS and update the lockfile: `vp run core:build` (verify with
   `vp run core:check`).
4. Rebuild and test: `vp build`,
   `vp test run test/core-generated.test.ts test/differential/reference-rewriting-generated.test.ts test/formula-rewrite-cases.test.ts test/formula-rewrite-regressions.test.ts`,
   `vp check`.

## What the laws do not cover

- Bend's JavaScript emitter (`bend kernel.bend -o ...`).
- The TypeScript host (`js/formula-ref.ts`), tokenization, `ROW_LIMIT`
  reconstruction, and printing.
- Any behavior no law states.

## Traps

- **Tail recursion only.** Only tail calls become loops; non-tail recursion
  overflows the JS stack around 2,000 tokens. Keep every loop reachable from
  `adjust`, `offset`, and `replace` tail recursive.
- **Independent specs.** Never measure the kernel with the kernel's own
  functions in `LAWS.bend`; define spec helpers from `Base` and data types.
- **`Nat` ceiling.** Emitted JS `Nat` values are limited to `0..2^48 - 1` and
  throw outside that range. `js/formula-ref.ts` clamps inputs to `ROW_LIMIT`
  (`2^47 - 1`) so kernel sums stay in range, and reconstructs moved rows above
  `ROW_LIMIT` in JS.
- **Lean 4.34.0.** A clean machine needs Lean 4.34.0 on `PATH` for
  `bend --verdict`.
- **Pinned compiler.** Bend moves fast; version `2.0.41` is pinned in
  `core/core.lock.json` and `scripts/install-bend.mjs`.
