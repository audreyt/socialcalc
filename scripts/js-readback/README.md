# FormulaRefKernel JS readback

From the repository root, with `bend 2.0.41`, a working `bend --verdict`
environment and Node that runs `.mts` directly. Use fresh output directories:

```sh
out=$(mktemp -d)
sh scripts/js-readback/gate.sh social core/formula-ref/kernel.bend js/formula-ref-kernel.generated.js "$out/real"
node scripts/js-readback/controls.mts "$out/controls"
```

The gate reads the **whole generated script** without executing or regenerating
it. `Back.bend` imports the supplied, trusted kernel and proves 32 equalities:
27 kernel functions (including `adjust`, `offset`, `replace`) and five Base
helpers. Inspect the `js_*` definitions and `# JS:` line references. Hashes
are provenance comments only. The controls require two successes, 14 specific
failed equations and 26 reader refusals; a crash or timeout fails the run.

## What to trust

- Review the reader and `abi.mts` against the JS representation and Bend
  constructor order. `@parent` identifies a closed inlined helper, not its
  implementation. The reader binds actual formals by position in a fresh scope,
  reads call arguments in the caller, resolves projections and splits inspected
  slots over all variants. It rejects unread arms and unknown syntax.
- The wrapper, forwarding, arities, alias, runtime and three-way comparison
  idiom are token-checked. For saturated calls `run_lib` invokes the arrow;
  list results cannot be `$JMP`. Calls follow ABI dependency order. A loop
  snapshots every register, updates from snapshots and consumes the first
  list's tail on fall-through. Bend checks the resulting recursion and proofs.
- Supply finite, immutable ABI values with stable own data fields, primitive
  booleans and integral Numbers in `0..2^47-1` (positive zero). No getters,
  proxies, cycles or modified intrinsics. All three `nat_chk` additions take
  narrow operands, including in eager arguments. `Bounds.bend` proves
  `checked_sum` and `throws` separately. At `m = 2^47-1`, `2m < 2^48-1`;
  `!` permits 48-bit leaves but never as summands. Binary64 is exact here.
  Truncated subtraction requires the same ordered operands in guard and result.
- Trust the shell, Node, Bend frontend and BendTT translation, Base and verifier
  toolchain, with adequate resources. Equality is structural, not object
  identity. This is not a verified ECMAScript parser or a proof of host
  marshaling, original laws, bundling or minification.

Adapted from the owner's non-Git `bend-js-readback` prototype (SocialCalc ABI,
reader, proof emitter, gate and controls; `Bounds.bend` unchanged). Runtime
patterns: Bend 2.0.41, Copyright 2026 HigherOrderCO, Apache-2.0. No prototype
checkout or compiler-emitted reference JS is needed.
