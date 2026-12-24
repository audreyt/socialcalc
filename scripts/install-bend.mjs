#!/usr/bin/env node
// Downloads the pinned Bend 2.0.41 compiler archive, verifies its SHA-256,
// unpacks it, bundles bend2/main.ts for Bun, and writes a `bend` launcher
// into the requested directory.
//
// Usage: node scripts/install-bend.mjs <target-dir>

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";

const BEND = {
  version: "2.0.41",
  revision: "4196f030447ad669a56a6fefa061203d8d0c1d5b",
  url: "https://codeload.github.com/bendlang/bend/tar.gz/4196f030447ad669a56a6fefa061203d8d0c1d5b",
  sha256: "ff664e1b5dea902d0be173e9fa3ce7dd25c7816b68847851d4235156bb543022",
  root: "bend-4196f030447ad669a56a6fefa061203d8d0c1d5b",
};

const targetArg = process.argv[2];
if (!targetArg || process.argv.length > 3) {
  console.error("usage: node scripts/install-bend.mjs <target-dir>");
  process.exit(1);
}

const targetDir = resolve(targetArg);

function shellQuote(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function runOrThrow(command, args, label) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) {
    throw new Error(`${label} failed to start: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} failed with exit code ${result.status}`);
  }
}

async function main() {
  const response = await fetch(BEND.url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) {
    throw new Error(`Bend ${BEND.version} download failed: HTTP ${response.status}`);
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  const actualSha256 = createHash("sha256").update(bytes).digest("hex");
  if (actualSha256 !== BEND.sha256) {
    throw new Error(
      `Bend ${BEND.version} archive SHA-256 mismatch: expected ${BEND.sha256}, got ${actualSha256}`,
    );
  }

  mkdirSync(targetDir, { recursive: true });
  const scratch = mkdtempSync(join(targetDir, ".install-bend-"));
  try {
    const archivePath = join(scratch, "bend.tar.gz");
    writeFileSync(archivePath, bytes, { mode: 0o600 });

    runOrThrow(
      "tar",
      ["-xzf", archivePath, "-C", scratch, `${BEND.root}/bend2`, `${BEND.root}/guide`],
      "Bend archive extraction",
    );

    const stagedRoot = join(scratch, BEND.root);
    const stagedMain = join(stagedRoot, "bend2", "main.ts");
    const stagedBundle = join(stagedRoot, "bend2", "main.bundle.mjs");

    // Bundle main.ts with Bun before running it: running main.ts directly
    // causes Bun's JIT TS transpiler to rewrite Bend.f32_round, changing
    // f32_round.toString() in comp.ts and diverging from compiled `bend`.
    runOrThrow(
      "bun",
      ["build", "--target=bun", stagedMain, "--outfile", stagedBundle],
      "Bend compiler bundle",
    );

    const installRoot = join(targetDir, `bend-${BEND.version}`);
    const bundlePath = join(installRoot, "bend2", "main.bundle.mjs");
    const stagedLauncher = join(scratch, "bend");
    writeFileSync(stagedLauncher, `#!/bin/sh\nexec bun ${shellQuote(bundlePath)} "$@"\n`, {
      mode: 0o755,
    });
    chmodSync(stagedLauncher, 0o755);

    const oldRoot = join(scratch, "previous");
    const hadPrevious = existsSync(installRoot);
    if (hadPrevious) {
      renameSync(installRoot, oldRoot);
    }
    try {
      renameSync(stagedRoot, installRoot);
    } catch (error) {
      if (hadPrevious && existsSync(oldRoot) && !existsSync(installRoot)) {
        renameSync(oldRoot, installRoot);
      }
      throw error;
    }

    const launcherPath = join(targetDir, "bend");
    renameSync(stagedLauncher, launcherPath);

    console.log(`Installed Bend ${BEND.version} (${BEND.revision}) to ${launcherPath}`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
