#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "$0")"
export PATH="$PWD/node_modules/.bin:$PATH"

# Keep the default full-suite Istanbul workload independent of the caller's
# coverage, mutation, browser, locale, and color settings.
export TZ=UTC
export LANG=C
export LC_ALL=C
export NO_COLOR=1
export FORCE_COLOR=0
unset SOCIALCALC_COVERAGE
unset SOCIALCALC_COVERAGE_ISTANBUL
unset SOCIALCALC_MUTATION_RUN
unset SOCIALCALC_MUTATION_TESTS
unset SOCIALCALC_BROWSER_COVERAGE
unset SOCIALCALC_BROWSER_COVERAGE_TEST

python3 - <<'PY'
import subprocess
import sys
import time

start_ns = time.perf_counter_ns()
result = subprocess.run(["vp", "test"])
elapsed_ms = (time.perf_counter_ns() - start_ns) / 1_000_000

if result.returncode != 0:
    sys.exit(result.returncode)

print(f"METRIC wallclock_ms={elapsed_ms:.3f}")
PY
