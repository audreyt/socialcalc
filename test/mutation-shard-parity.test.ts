import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { evaluateRelease, reportPathFor } from "../scripts/mutate-release-gate.mjs";
import {
  mutationIncrementalFile,
  mutationMatrixLegs,
  shardsForModule,
  validateShardRanges,
} from "../stryker-file.mjs";

test("the first wave prioritizes expensive partitions without losing short jobs", () => {
  const legs = mutationMatrixLegs();
  expect(legs).toHaveLength(29);
  expect(new Set(legs.map((leg) => leg.slug)).size).toBe(29);
  expect(legs.slice(0, 3).map((leg) => leg.slug)).toEqual([
    "socialcalc-3-shard-7",
    "socialcalcspreadsheetcontrol-shard-1",
    "socialcalcconstants-shard-1",
  ]);
  expect(
    legs
      .slice(20)
      .filter((leg) => leg.shard)
      .map((leg) => leg.slug),
  ).toEqual(["socialcalcconstants-shard-2"]);
  expect(legs).toContainEqual({
    file: "js/socialcalcpopup.ts",
    slug: "socialcalcpopup",
    range: "",
    shard: "",
  });
});

test.each([
  [9, 20, /gap or overlap/],
  [12, 20, /gap or overlap/],
  [11, 19, /EOF/],
] as const)("rejects a noncomplementary second range %i-%i", (startLine, endLine, error) => {
  const result = validateShardRanges(
    [
      { shard: 1, startLine: 1, endLine: 10 },
      { shard: 2, startLine, endLine },
    ],
    20,
  );
  expect(result.ok).toBe(false);
  expect(result.detail).toMatch(error);
});

// Use the actual release plan with a tiny TS program: three independent
// BooleanLiteral mutants, straddling the split and the final source line.
const file = "js/formula1.ts";
const specs = shardsForModule(file);
if (!specs || specs.length !== 2) throw new Error("Expected two formula1 legs");
const [first, second] = specs;
const source = [
  "const a = true;",
  ...Array<string>(first.endLine - 2).fill(""),
  "const b = true;",
  "const c = true;",
  ...Array<string>(second.endLine - second.startLine).fill(""),
].join("\n");

function literal(id: string, line: number) {
  return {
    id,
    location: { start: { line, column: 11 }, end: { line, column: 15 } },
    mutatorName: "BooleanLiteral",
    replacement: "false",
    status: "Killed",
  };
}

function fixture() {
  return [first, second].map(({ shard, startLine, endLine }) => {
    const slug = `formula1-shard-${shard}`;
    const mutants = [literal("0", startLine)];
    if (shard === 1) mutants.push(literal("1", endLine));
    return {
      slug,
      config: {
        mutate: [`${file}:${startLine}-${endLine}`],
        incrementalFile: mutationIncrementalFile(slug),
      },
      files: { [file]: { source, mutants } },
    };
  });
}

async function gate(reports: ReturnType<typeof fixture>, artifactPrefix = "mutation-report-") {
  const cwd = mkdtempSync(join(tmpdir(), "sc-shard-evidence-"));
  try {
    mkdirSync(join(cwd, "js"));
    writeFileSync(join(cwd, file), source);
    for (const { slug, ...report } of reports) {
      const dir = join(cwd, "artifacts", `mutation-report-${slug}`);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "mutation.json"), JSON.stringify(report));
    }
    // A historical minimum of two cannot by itself detect a lost third mutant.
    return await evaluateRelease(
      [file],
      { [file]: { measured: true, minimumMutants: 2, break: 60 } },
      { cwd, artifactsDir: "artifacts", isCI: true, artifactPrefix },
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test("real unsharded identities pass despite repeated local IDs and a low-scoring shard", async () => {
  const reports = fixture();
  reports[1].files[file].mutants[0].status = "Survived";
  const result = await gate(reports);
  expect(result.rows[0].detail).toBe("66.67% (floor 60%, 3 mutants, 2 shards)");
  expect(result.failed).toBe(false);
});

test("swapped config.mutate ranges fail even when all mutant identities are unchanged", async () => {
  const reports = fixture();
  const [a, b] = reports;
  [a.config.mutate, b.config.mutate] = [b.config.mutate, a.config.mutate];
  const result = await gate(reports);
  expect(result.failed).toBe(true);
  expect(result.rows[0].detail).toMatch(/formula1-shard-1: unexpected mutation scope/);
});

test("a rerun cannot borrow an earlier attempt's shard or a local artifact", async () => {
  const [a, b] = fixture();
  const current = { ...a, slug: `2-${a.slug}` };
  const old = { ...b, slug: `1-${b.slug}` };
  const result = await gate([current, old, a, b], "mutation-report-2-");
  expect(result.failed).toBe(true);
  expect(result.rows[0].detail).toMatch(/missing shard report\(s\): formula1-shard-2/);
});

test("a complete attempt passes without mixing an earlier attempt's reports", async () => {
  const current = fixture().map((r) => ({ ...r, slug: `12-${r.slug}` }));
  const [old] = fixture();
  old.files[file].mutants[0].status = "Pending";
  const result = await gate([...current, { ...old, slug: `1-${old.slug}` }], "mutation-report-12-");
  expect(result.rows[0].detail).toBe("100.00% (floor 60%, 3 mutants, 2 shards)");
  expect(result.failed).toBe(false);
});

test("attempt-qualified unsharded lookups never fall back to checkout reports", () => {
  const cwd = mkdtempSync(join(tmpdir(), "sc-attempt-"));
  try {
    const slug = "workbook-ui";
    const local = join(cwd, "reports", "mutation", slug);
    mkdirSync(local, { recursive: true });
    writeFileSync(join(local, "mutation.json"), "{}");
    const paths = { cwd, isCI: false, artifactsDir: "artifacts" };
    expect(reportPathFor(slug, paths)).toBe(join(local, "mutation.json"));
    expect(reportPathFor(slug, { ...paths, artifactPrefix: "mutation-report-2-" })).toBeNull();
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

type FirstReport = ReturnType<typeof fixture>[number];
const corruptions: [string, (report: FirstReport) => void, RegExp][] = [
  ["missing shard", (r) => (r.slug += "-partial"), /missing shard report/],
  ["stale source", (r) => (r.files[file].source += " "), /source differs/],
  ["renamed partial", (r) => (r.config.mutate = [`${file}:1-10`]), /mutation scope/],
  [
    "swapped target",
    (r) => (r.config.mutate = [`js/pivot.ts:1-${first.endLine}`]),
    /mutation scope/,
  ],
  ["old cache", (r) => (r.config.incrementalFile = "old.json"), /stale or partial/],
  ["missing mutant", (r) => r.files[file].mutants.pop(), /missing 1 unsharded mutant/],
  ["substitution", (r) => (r.files[file].mutants[0].replacement = "null"), /unexpected mutant/],
  ["pending", (r) => (r.files[file].mutants[0].status = "Pending"), /Pending/],
  ["ignored", (r) => (r.files[file].mutants[0].status = "Ignored"), /Ignored/],
  [
    "span crossing the cut",
    (r) => (r.files[file].mutants[1].location.end.line = second.startLine),
    /outside declared range/,
  ],
  [
    "duplicate in one shard",
    (r) => r.files[file].mutants.push(literal("2", first.startLine)),
    /overlapping mutant locus/,
  ],
];
test.each(corruptions)(
  "release rejects %s even above the count and score floors",
  async (_, change, error) => {
    const reports = fixture();
    change(reports[0]);
    const result = await gate(reports);
    expect(result.failed).toBe(true);
    expect(result.rows[0].detail).toMatch(error);
  },
);
