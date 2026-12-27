import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { expect, test } from "vite-plus/test";

// Exercise the workflow's real shell entry point with a virtual clock. A
// metadata error deliberately prints the desired version but exits nonzero.
function rehearse(visibleAfter: number, smokeStatus = 0) {
  const dir = mkdtempSync(join(tmpdir(), "sc-registry-"));
  try {
    function command(name: string, body: string) {
      writeFileSync(join(dir, name), `#!/bin/sh\nset -eu\n${body}\n`, { mode: 0o755 });
    }
    command(
      "npm",
      `
      echo "$1" >> "$LAB/operations"
      [ "$1 $2 $3" = 'view socialcalc@latest version' ] || exit 9
      read -r now < "$LAB/time"
      if [ "$now" = 30 ]; then echo 3.3.3; exit 1; fi
      if [ "$now" -ge "$VISIBLE" ]; then echo 3.3.3; else echo 3.3.2; fi
    `,
    );
    command("sleep", 'read -r now < "$LAB/time"; echo "$((now + $1))" > "$LAB/time"');
    command(
      "node",
      `
      read -r now < "$LAB/time"
      echo "smoke $now $*" >> "$LAB/operations"
      exit "$SMOKE_STATUS"
    `,
    );
    writeFileSync(join(dir, "time"), "0\n");
    const result = spawnSync("bash", ["scripts/registry-smoke.sh", "3.3.3"], {
      timeout: 4000,
      encoding: "utf8",
      env: {
        PATH: `${dir}${delimiter}${process.env.PATH}`,
        LAB: dir,
        VISIBLE: String(visibleAfter),
        SMOKE_STATUS: String(smokeStatus),
      },
    });
    if (result.error) throw result.error;
    const operations = readFileSync(join(dir, "operations"), "utf8").trim().split("\n");
    const elapsed = Number(readFileSync(join(dir, "time"), "utf8"));
    return { status: result.status, output: result.stdout, elapsed, operations };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("a delayed latest allows one install only after matching metadata succeeds", () => {
  const run = rehearse(900);
  expect(run.status).toBe(0);
  expect(run.operations).toEqual([
    ...Array(31).fill("view"),
    "smoke 900 scripts/verify-registry-smoke.mjs 3.3.3",
  ]);
});

test("a stale latest times out without installing or publishing again", () => {
  const run = rehearse(901);
  expect(run.status).toBe(1);
  expect(run.elapsed).toBe(900);
  expect(run.operations).toEqual(Array(31).fill("view"));
  expect(run.output).toContain("Do not republish");
});

test("a real smoke failure is propagated immediately, not retried", () => {
  const run = rehearse(0, 23);
  expect(run.status).toBe(23);
  expect(run.operations).toEqual(["view", "smoke 0 scripts/verify-registry-smoke.mjs 3.3.3"]);
});
