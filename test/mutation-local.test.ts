// Exercise the real local CLI, Stryker configuration and release gate. Only
// the expensive Stryker process is replaced. All reports are temp fixtures.
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mutationIncrementalFile, mutationMatrixLegs, testsByFile } from "../stryker-file.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const legs = mutationMatrixLegs();
const ownedTests = new Map(Object.entries(testsByFile));
const { modules }: { modules: Record<string, { minimumMutants: number; break: number }> } =
  JSON.parse(readFileSync(join(root, "stryker-mutation-baseline.json"), "utf8"));
let cwd: string;

function put(path: string, contents: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

beforeEach(() => {
  cwd = mkdtempSync(join(tmpdir(), "socialcalc-local-matrix-fixture-"));
  for (const dir of ["node_modules", "test"])
    symlinkSync(join(root, dir), join(cwd, dir), "junction");
  mkdirSync(join(cwd, "scripts"));
  for (const path of [
    "stryker-file.mjs",
    "stryker.config.mjs",
    "scripts/mutate-all.mjs",
    "scripts/mutate-release-gate.mjs",
    "scripts/mutation-shard-parity.mjs",
  ]) {
    copyFileSync(join(root, path), join(cwd, path));
  }
  // Keep a real process and exit status per leg, but don't boot Node 29 times.
  // Record the actual inputs and resolve them together below. Reject leaked
  // overrides here, before any report can enter the real release gate.
  writeFileSync(
    join(cwd, "vp"),
    `#!/bin/sh
set -eu
[ "$#" = 3 ] && [ "$*" = 'exec stryker run' ] || exit 2
[ -z "\${MUTATE_SCOPE+x}\${MUTATE_PARTIAL_RANGE+x}\${MUTATE_TESTS+x}\${SOCIALCALC_MUTATION_TESTS+x}" ] || exit 3
base=\${MUTATE_TARGET##*/}
slug=\${base%.ts}\${MUTATE_SHARD:+-shard-$MUTATE_SHARD}
[ ! -e "${mutationIncrementalFile("$slug")}" ] || exit 4
printf '%s|%s|%s|%s\\n' "$slug" "$MUTATE_TARGET" "$MUTATE_SHARD" "$MUTATE_SHARD_RANGE" >> calls
if [ -f "fixtures/$slug.json" ]; then
  mkdir -p "reports/mutation/$slug"
  cp "fixtures/$slug.json" "reports/mutation/$slug/mutation.json"
fi
if [ "$slug" = "\${FAIL_SLUG-}" ]; then exit 23; fi
`,
    { mode: 0o755 },
  );
  put(
    join(cwd, "resolve-legs.mjs"),
    `import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {mutationIncrementalFile} from './stryker-file.mjs';
const original = {...process.env};
for (const key of ['MUTATE_SCOPE', 'MUTATE_PARTIAL_RANGE', 'MUTATE_TESTS', 'SOCIALCALC_MUTATION_TESTS']) delete original[key];
for (const row of readFileSync('calls', 'utf8').trimEnd().split('\\n')) {
  const [slug, MUTATE_TARGET, MUTATE_SHARD, MUTATE_SHARD_RANGE] = row.split('|');
  process.env = {...original, MUTATE_TARGET, MUTATE_SHARD, MUTATE_SHARD_RANGE};
  const {default: config} = await import('./stryker.config.mjs?leg=' + slug);
  assert.equal(config.jsonReporter.fileName, 'reports/mutation/' + slug + '/mutation.json');
  assert.equal(config.incrementalFile, mutationIncrementalFile(slug));
  console.log(JSON.stringify([slug, config.mutate, JSON.parse(process.env.SOCIALCALC_MUTATION_TESTS)]));
}
`,
  );
  // Tiny programs at the real cut lines let the actual asynchronous release
  // gate independently instrument every fixture. Preserve the original score
  // floors; fixture count minima describe these programs, not shipping code.
  const fixtureModules: Record<string, { measured: true; break: number; minimumMutants: number }> =
    {};
  for (const [file, baseline] of Object.entries(modules)) {
    const group = legs.filter((leg) => leg.file === file);
    const lines = Array<string>(
      Math.max(...group.map(({ range }) => Number(range.split("-")[1]) || 1)),
    ).fill("");
    let total = 0;
    const reports = group.map(({ slug, range, shard }) => {
      const start = Number(range.split("-")[0]) || 1;
      // A real production count floor for workbook-ui; an intentionally
      // low-scoring first shard for formula1 (the weighted module passes).
      const count =
        file === "js/workbook-ui.ts"
          ? baseline.minimumMutants
          : file === "js/formula1.ts" && shard === "2"
            ? 9
            : 1;
      total += count;
      const mutants = Array.from({ length: count }, (_, id) => {
        const line = start + id;
        lines[line - 1] = "var a = true;";
        return {
          id,
          mutatorName: "BooleanLiteral",
          replacement: "false",
          status: file === "js/formula1.ts" && shard === "1" ? "Survived" : "Killed",
          location: { start: { line, column: 9 }, end: { line, column: 13 } },
        };
      });
      const config = {
        mutate: [range ? `${file}:${range}` : file],
        incrementalFile: mutationIncrementalFile(slug),
      };
      put(join(cwd, config.incrementalFile), "stale cache fixture");
      return { slug, config, mutants };
    });
    const source = lines.join("\n");
    put(join(cwd, file), source);
    fixtureModules[file] = { measured: true, break: baseline.break, minimumMutants: total };
    for (const { slug, config, mutants } of reports) {
      put(
        join(cwd, "fixtures", `${slug}.json`),
        JSON.stringify({ config, files: { [file]: { source, mutants } } }),
      );
    }
  }
  put(join(cwd, "stryker-mutation-baseline.json"), JSON.stringify({ modules: fixtureModules }));
});

afterEach(() => rmSync(cwd, { recursive: true, force: true }));

function run(env: NodeJS.ProcessEnv = {}) {
  const result = spawnSync(process.execPath, [join(cwd, "scripts/mutate-all.mjs")], {
    cwd,
    encoding: "utf8",
    timeout: 20_000,
    env: { ...process.env, ...env, PATH: `${cwd}${delimiter}${process.env.PATH}` },
  });
  if (result.error) throw result.error;
  const resolved = spawnSync(process.execPath, ["resolve-legs.mjs"], {
    cwd,
    encoding: "utf8",
    timeout: 20_000,
  });
  if (resolved.error) throw resolved.error;
  expect(resolved.status, resolved.stderr + result.stderr).toBe(0);
  expect(
    resolved.stdout
      .trimEnd()
      .split("\n")
      .map((row) => JSON.parse(row)),
  ).toEqual(
    legs.map(({ file, slug, range }) => [
      slug,
      [range ? `${file}:${range}` : file],
      ownedTests.get(basename(file)),
    ]),
  );
  return { status: result.status, log: result.stdout + result.stderr };
}

// Each test starts a Node process per matrix leg, which takes seconds on a CI runner.
test("runs the release legs in order with their full owned tests despite exploratory overrides", () => {
  const result = run({
    MUTATE_SCOPE: "critical",
    MUTATE_TARGET: "js/pivot.ts",
    MUTATE_SHARD: "99",
    MUTATE_SHARD_RANGE: "7-8",
    MUTATE_PARTIAL_RANGE: "4-5",
    MUTATE_TESTS: "test/not-owned.test.ts",
    SOCIALCALC_MUTATION_TESTS: '["test/not-owned.test.ts"]',
    GITHUB_ACTIONS: "true",
  });
  expect(result.status, result.log).toBe(0);
}, 30_000);

test("zero-exit legs cannot hide missing local shards, insufficient counts or a merged score regression", () => {
  const missing = "socialcalc-3-shard-1";
  const unsharded = "workbook-ui";
  // Seed both CI lookup paths and the old local file with passing results.
  for (const slug of [missing, unsharded, "formula1-shard-2"]) {
    const good = readFileSync(join(cwd, "fixtures", `${slug}.json`), "utf8");
    for (const artifacts of ["artifacts", "prior-download"]) {
      put(join(cwd, artifacts, `mutation-report-${slug}`, "mutation.json"), good);
    }
    put(join(cwd, "reports/mutation", slug, "mutation.json"), good);
  }
  rmSync(join(cwd, "fixtures", `${missing}.json`));
  put(
    join(cwd, "fixtures", `${unsharded}.json`),
    JSON.stringify({
      config: {
        mutate: ["js/workbook-ui.ts"],
        incrementalFile: mutationIncrementalFile(unsharded),
      },
      files: {
        "js/workbook-ui.ts": { mutants: [{ id: 1, mutatorName: "Fixture", status: "Killed" }] },
      },
    }),
  );
  const shard = join(cwd, "fixtures/formula1-shard-2.json");
  writeFileSync(shard, readFileSync(shard, "utf8").replaceAll('"Killed"', '"Survived"'));

  const result = run({ MUTATION_ARTIFACTS_DIR: "prior-download" });
  expect(result.status, result.log).toBe(1);
  expect(result.log).toMatch(
    /FAIL\s+js\/socialcalc-3\.ts\s+missing shard report\(s\): socialcalc-3-shard-1/,
  );
  expect(result.log).toContain(
    `complete measured baseline requires at least ${modules["js/workbook-ui.ts"].minimumMutants}`,
  );
  expect(result.log).toMatch(
    new RegExp(`FAIL\\s+js/formula1\\.ts\\s+0\\.00% \\(floor ${modules["js/formula1.ts"].break}%`),
  );
}, 30_000);

test("a failed process still fails the command even when it writes a passing report", () => {
  const first = legs[0].slug;
  const result = run({ FAIL_SLUG: first });
  expect(result.status, result.log).toBe(1);
  expect(result.log).toMatch(new RegExp(`${first}[^\\n]*exit 23`));
  const last = legs[legs.length - 1].slug;
  expect(readFileSync(join(cwd, "reports/mutation", last, "mutation.json"), "utf8")).toBe(
    readFileSync(join(cwd, "fixtures", `${last}.json`), "utf8"),
  );
}, 30_000);
