#!/bin/sh
# Run on both the PR path and the release's required core job. A successful
# independent tag workflow alone cannot gate the release package.
set -eu
vp run core:check
vp build
vp run check:adapter-mutants
vp exec tsc -p scripts/js-readback/tsconfig.json

tools=$(mktemp -d)
trap 'rm -rf -- "$tools"' EXIT
wasm_toolchain=1.94.0
rustup toolchain install "$wasm_toolchain" --no-self-update --profile minimal \
  --target wasm32-unknown-unknown
sh scripts/install-b2r.sh "$tools/verify"
RUSTUP_TOOLCHAIN="$wasm_toolchain" B2R="$tools/verify/b2r" vp exec node scripts/check-core-proofs.mjs
