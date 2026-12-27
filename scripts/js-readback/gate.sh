#!/bin/sh
# Usage: sh gate.sh social KERNEL.bend SHIPPED_JS NEW_OUTPUT_DIR
set -eu
if test "$#" != 4 || test "$1" != social; then
  echo "expected social KERNEL.bend SHIPPED_JS NEW_OUTPUT_DIR" >&2
  exit 2
fi
unset CDPATH BENDTT
tool=$(cd -- "$(dirname -- "$0")" && pwd)
export LEAN_NUM_THREADS=2 BEND_NO_TELEMETRY=1 BUN_JSC_maxPerThreadStackUsage=8388608
test "$(bend version)" = 'bend 2.0.41' || { echo "expected bend 2.0.41" >&2; exit 1; }
umask 077
mkdir -- "$4"
cp -- "$2" "$4/kernel.bend"
cp -- "$3" "$4/shipped.js"
cp -- "$tool/Bounds.bend" "$4/Bounds.bend"
cd -- "$4"
count=$(node "$tool/read.mts")
test "$count" = 32 && test -s Back.bend || exit 1
verdict() {
  if bend "$1" --verdict > "$2" 2> "$2.err" &&
     test ! -s "$2.err" && printf 'ALL PROOFS CHECK\n' | cmp -s - "$2"; then
    return 0
  fi
  echo "NO VERDICT: $1" >&2
  cat "$2" "$2.err" >&2
  exit 1
}
verdict Bounds.bend bounds.log
verdict Back.bend back.log
bend Back.bend -o Back.bendtt
test -s Back.bendtt
printf 'social shipped.js: %s equalities; ALL PROOFS CHECK\n' "$count"
