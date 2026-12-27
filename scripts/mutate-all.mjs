#!/usr/bin/env node
// vp run mutate:all — run the release matrix sequentially, then apply the
// same whole-module evidence gate as CI. Never stop at the first failed leg.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_MUTATE_FILES, mutationIncrementalFile, mutationMatrixLegs } from "../stryker-file.mjs";

const legs = mutationMatrixLegs();
const env = { ...process.env };
delete env.MUTATE_SCOPE;
delete env.MUTATE_PARTIAL_RANGE;
delete env.MUTATE_TESTS; // Even an empty string overrides the module's owned tests.
delete env.SOCIALCALC_MUTATION_TESTS;

const reports = join("reports", "mutation");
mkdirSync(reports, { recursive: true });
const artifacts = mkdtempSync(join(reports, ".local-gate-"));
const failures = [];

function recordExit(label, { status, signal, error }) {
  if (status !== 0) {
    failures.push(
      `${label}: ${error?.message ?? (signal ? `signal ${signal}` : `exit ${status}`)}`,
    );
  }
}

try {
  console.log(`mutate:all — ${ALL_MUTATE_FILES.length} modules, ${legs.length} sequential legs`);
  // Invalidate every expected JSON before the first leg: even an interrupted
  // run must not leave a mixture of old and new reports in the local layout.
  const ready = legs.filter(({ slug }) => {
    try {
      rmSync(join(reports, slug, "mutation.json"), { force: true });
      return true;
    } catch (error) {
      failures.push(`${slug}: ${error.message}`);
      return false;
    }
  });

  for (const { file, slug, shard, range } of ready) {
    const dir = join(reports, slug);
    console.log(`\n=== ${slug}: ${file}${range ? `:${range}` : ""} (${dir}/) ===`);
    try {
      // Keep the canonical cache name attested by the gate, but do not use
      // any earlier run's results (including out-of-range incremental data).
      rmSync(mutationIncrementalFile(slug), { force: true });
      const result = spawnSync("vp", ["exec", "stryker", "run"], {
        stdio: "inherit",
        env: { ...env, MUTATE_TARGET: file, MUTATE_SHARD: shard, MUTATE_SHARD_RANGE: range },
      });
      recordExit(slug, result);
      if (existsSync(join(dir, "mutation.json"))) {
        symlinkSync(resolve(dir), join(artifacts, `mutation-report-${slug}`), "junction");
      }
    } catch (error) {
      failures.push(`${slug}: ${error.message}`);
    }
  }

  // Artifact-only mode restricts the real gate to this run's fresh local
  // reports. Neither an old CI download nor a failed cleanup can fill a gap.
  const gate = fileURLToPath(new URL("./mutate-release-gate.mjs", import.meta.url));
  recordExit(
    "release gate",
    spawnSync(process.execPath, [gate], {
      stdio: "inherit",
      env: { ...env, MUTATION_ARTIFACTS_DIR: artifacts, GITHUB_ACTIONS: "true" },
    }),
  );
} finally {
  rmSync(artifacts, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`\nmutate:all FAILED:\n${failures.join("\n")}`);
  process.exitCode = 1;
}
