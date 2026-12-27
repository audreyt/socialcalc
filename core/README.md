# Bend cores

Verified Bend 2 kernels compiled to JavaScript and bundled into SocialCalc.

## Split of responsibilities

Four proved Bend 2 kernels live under `core/`:

| Core          | Global / types                                       | Host module(s)                                        | Responsibility                                                                                                                                           |
| ------------- | ---------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `formula-ref` | `FormulaRefKernel` (`types/formula-ref-kernel.d.ts`) | `js/formula-ref.ts`                                   | Token decisions on insert/delete (`adjust`), copy/fill/sort (`offset`), and cell move (`replace`): sheet qualification, `$` locks, bounds, `#REF!`.      |
| `workday`     | `WorkdayKernel` (`types/workday-kernel.d.ts`)        | `js/formula1.ts`                                      | `WORKDAY`/`NETWORKDAYS` weekend-code decoding, mask legality, working-day checks, stepping, and day counting (host guards `WORKDAY_NAT_LIMIT`).          |
| `array-shape` | `ArrayShapeKernel` (`types/array-shape-kernel.d.ts`) | `js/formula1.ts`                                      | Dynamic-array planning: `plan_rect`, transpose, `CHOOSEROWS`/`CHOOSECOLS`, `TAKE`/`DROP`, `TOCOL`/`TOROW`, `WRAP*`, `EXPAND`, `HSTACK`/`VSTACK`.         |
| `spill-pivot` | `SpillPivotKernel` (`types/spill-pivot-kernel.d.ts`) | `js/formula1.ts`, `js/socialcalc-3.ts`, `js/pivot.ts` | Spill claim/resize/collision/mutation decisions, `UNIQUE`/`FILTER`/stable tie policies, pivot key comparison, and aggregation status/contribution rules. |

Hosts own tokenization/parsing, clamping inputs to Bend's `Nat` range
(`0..2^47 - 1`, rejecting non-finite/negative/fractional values outside domain),
and formatting results back to spreadsheet values. A1 coordinate algebra and
`RewriteSheetNameInFormula` stay in `js/formula-ref.ts`.

## Files

- `core/<name>/kernel.bend`: Bend 2 kernel implementation.
- `core/<name>/LAWS.bend`: laws using `Base` and kernel data types only.
- `core/<name>/PROOF.bend`: proofs checked by `bend PROOF.bend --verdict`.
- `core/core.lock.json`: pinned Bend version and SHA-256 hashes of all sources
  and generated kernels.
- `js/<name>-kernel.generated.js`: emitted global script defining
  `<Name>Kernel`; never edit by hand. Runtime helpers come from Bend
  (Apache-2.0; see `LICENSE.txt` and `LEGAL.txt`).
- `types/<name>-kernel.d.ts`: internal ambient types for `<Name>Kernel`.

## Changing a kernel

1. Edit `core/<name>/{kernel,LAWS,PROOF}.bend`.
2. Prove from inside `core/<name>`: `cd core/<name> && bend PROOF.bend --verdict`
   (must output `ALL PROOFS CHECK`).
3. Run the manual mutation check: `node scripts/core-mutants.mjs <name>` (or
   `vp run core:mutants` for `formula-ref`; CI does not run it). A survivor exits
   non-zero and shows for certain that no law forbids that change (or that it
   makes no difference), whereas zero survivors does not show that `LAWS.bend`
   is complete because helper lemmas and proof scripts in `PROOF.bend` break on
   nearly any kernel change. Judge the strength of the laws instead by having a
   law for each rule that states the outcome directly, without a helper that
   repeats the kernel, so putting the same wrong rule into `kernel.bend` and
   `LAWS.bend` violates that law on a concrete input.
4. Emit JS and update the lockfile: `vp run core:build` (verify with
   `vp run core:check`).
5. Rebuild and test: `vp build`,
   `vp test run test/core-generated.test.ts test/core-workday.test.ts test/core-array-shape.test.ts test/core-spill-pivot.test.ts test/differential/reference-rewriting-generated.test.ts test/formula-rewrite-cases.test.ts test/formula-rewrite-regressions.test.ts`,
   `vp check`.

## Independent checks

With the normal build dependencies above, Node 24 or newer, `rustup`, a C
compiler, `curl`, `tar` and `shasum` on Linux x86-64 or macOS arm64, run:

```sh
sh scripts/check-bend-ci.sh
```

The Bend workflow and the release's required `core` job both run this command.
It runs `core:check`, checks the reader's types, installs Rust 1.94.0 with
the Wasm target, and unpacks checksum-pinned Bun 1.4.4 and bend2rattle 0.5.0
in a temporary directory. The first `setup --antt` builds the pinned AnTT
checker with its own Rust nightly (`nightly-2026-08-15`). Rust 1.94.0
is for the comparison targets, not that build. The tool cache may be
reused; proof results may not.

These checks answer different questions:

- **Did the generator change the formula kernel's meaning?** The
  [JS reader](../scripts/js-readback/README.md) reads the actual
  `js/formula-ref-kernel.generated.js`, including the post-Oxc inlining,
  and sends 32 equalities and bounds obligations to Bend. Its ABI and
  numeric assumptions matter. This is not a proof of the host, the other
  three JS kernels, or the minified bundle.
- **Do the specifications match the source, and do the laws hold?**
  `scripts/check-core-proofs.mjs` runs a fresh `b2r verify --proof antt --require-core`
  for each kernel. Bend must attribute every definition and law to the
  core checker. AnTT checks the resulting specification and law statements.
  Each `proofs/<core>/clients.json` binds the handwritten inductions to
  the generated signatures. Receipts must cover every law and match the
  source and client digests, with no axioms, holes or cached proofs.
  Native `nat` computation is trusted.
- **Would an incorrect edit be detected?** `proofs/probes/` reverses
  the order of two occupied cells. Ignoring either kind of owner must
  refute the corresponding named case. Four original inputs are compared
  across Bend C, Rust and Wasm and replayed through the UMD's
  `PrepareSpillMutation`. These observations do not prove binary
  equivalence. A missing proof or a type error is not a refutation.
  The wider `scripts/core-mutants.mjs` sweep remains manual.

| Kernel      | Generated proofs | Bound laws | Quantified laws |  Finite-domain / worked examples |   Total |
| ----------- | ---------------: | ---------: | --------------: | -------------------------------: | ------: |
| formula-ref |                2 |         39 |              41 |                                0 |      41 |
| workday     |               49 |         12 |              26 |       35 (18 codes, 17 examples) |      61 |
| array-shape |               90 |          4 |              44 |                    50 (examples) |      94 |
| spill-pivot |               62 |          2 |              42 | 22 (18 finite cases, 4 examples) |      64 |
| **Total**   |          **203** |     **57** |         **153** |                          **107** | **260** |

Only the **153** universally quantified declarations (`for ...`) are proved for
all inputs in their kernel domain. The remaining **107** zero-quantifier
declarations are **finite-domain case enumerations** (36: all 18 discrete
`WORKDAY.INTL` weekend codes plus exhaustive `Bool`/`ValKind` tables in
`spill-pivot`) and **concrete worked examples** (71) kept beside the quantified
laws so putting the same wrong spec into both `kernel.bend` and `LAWS.bend`
fails on concrete inputs. Do not describe worked examples as universal proofs.

- **Does the host adapter hand real inputs to the proved kernel?**
  `vp run check:adapter-mutants` (run in both `ci.yml` and `scripts/check-bend-ci.sh`)
  verifies that every kernel function named in `core/*/LAWS.bend` has at least
  one host-adapter mutant in `dist/SocialCalc.js` (including forcing
  `is_blank: false`, dropping foreign-owner/merged checks, and collapsing
  `formula-ref`, `workday`, and `array-shape` arguments) and requires end-to-end
  probes to kill every mutant. That check tests the TypeScript host adapters; it
  is a mutation gate, not a formal proof of the host.

The two closed mutation cases are separate from these totals. When adding
a law, update its proof, the count in `scripts/check-core-proofs.mjs` and
this table together. Keep independently specified helpers distinct from
kernel functions (`spec_in_grid` vs. `in_grid`). A `not found` verdict
calls for a proof, not a weaker statement or removal from the count.

## Cross-project checks

EtherCalc owns the [grid proof](https://github.com/audreyt/ethercalc/blob/2a7e781aa4fb66091dcdf681871a7518dd35629a/packages/worker/b2r/mathlib/src/Grid.antt)
and its `scripts/check-b2r-mathlib.mjs` runner. In that checkout, follow
its `packages/worker/b2r/README.md` toolchain setup, set
`SOCIALCALC_SOURCE` to this checkout's absolute path and run
`vp run b2r:mathlib`. The runner checks the two input hashes, mounts
fresh `ec`, `shape` and `spill` specifications, and requires a changed
inclusive bound to break the proof after retranslation.

For positive height and width, compare `gridFits(h,w,R,C,A)` with
`plan_rect(h,w,C,R,A)` and `plan_rect_status(1,1,h,w,C,R,A)`. The caps
are parameters, not universal defaults. Formula rewrites can produce
`A65537`; the spill limit of 65,536 rows does not apply to them.
The combined Mathlib project also counts repeated or overlapping merged
ranges by occurrence. Its reviewed trust set includes `Prim.Axiom.ac`,
`Prim.Axiom.lem` and `coded.Choice.eps`. Do not carry these assumptions
into the zero-axiom clients above. This external check is not a SocialCalc
release dependency.

## What the laws do not cover

- Bend's JavaScript emitter (`bend kernel.bend -o ...`).
- The TypeScript hosts (`js/formula-ref.ts`, `js/formula1.ts`,
  `js/socialcalc-3.ts`, `js/pivot.ts`), tokenization, `Nat`-limit clamping,
  reconstruction, and printing.
- Stack depth / tail recursion: a non-tail-recursive kernel can satisfy every
  law and still overflow the JS call stack around a few thousand items (guarded
  by 50,000-item stress tests in
  `test/differential/reference-rewriting-generated.test.ts`,
  `test/core-workday.test.ts`, `test/core-array-shape.test.ts`, and
  `test/core-spill-pivot.test.ts`).
- Any behavior no law states.

The separate formula JS check narrows the emitter boundary for that one
kernel. Keep differential tests for the whole bundle and the Dafny facade
checks: `ADDRESS`, `OFFSET` rectangle validation and the pivot numeric
accumulators still live in TypeScript. When `vite-plus` changes generated
bytes, run `vp run core:build` and recheck the actual output. A reader
refusal is not evidence that an unfamiliar rewrite is safe or wrong.

## Traps

- **Tail recursion only.** Only tail calls become loops; non-tail recursion
  overflows the JS stack around a few thousand items. Keep every loop reachable
  from any exported kernel function tail recursive.
- **Independent specs.** Never measure the kernel with the kernel's own
  functions in `LAWS.bend`; define spec helpers from `Base` and data types.
- **`Nat` ceiling.** Only the result of an emitted addition (`nat_chk`) is
  checked against `2^48 - 1`; numbers inside constructors are not checked at
  all, so a negative or fractional number produces a silent wrong answer. Hosts
  must pass only whole numbers in `0..2^47 - 1` so every kernel addition stays
  within `2^48 - 1`.
- **Lean 4.34.0.** A clean machine needs Lean 4.34.0 on `PATH` for
  `bend --verdict`.
- **Pinned compiler.** Bend moves fast; version `2.0.41` is pinned in
  `core/core.lock.json` and `scripts/install-bend.mjs`.
