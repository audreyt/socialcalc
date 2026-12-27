import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vite-plus/test";
import { mutationMatrixLegs } from "../stryker-file.mjs";
import {
  releaseTarget,
  requestedRun,
  verifyDraftAssets,
  verifyEvidence,
  verifyRun,
} from "../scripts/lib/release-candidate.mjs";

const repository = "audreyt/socialcalc";
const commit = "a".repeat(40);
const ref = "refs/tags/v3.3.2";
const path = ".github/workflows/release.yml";
const pkg = { name: "socialcalc", version: "3.3.2" };
const env = {
  GITHUB_REPOSITORY: repository,
  GITHUB_REPOSITORY_ID: "345645",
  GITHUB_REF: ref,
  GITHUB_REF_TYPE: "tag",
  GITHUB_REF_NAME: "v3.3.2",
  GITHUB_SHA: commit,
  GITHUB_EVENT_NAME: "workflow_dispatch",
  GITHUB_WORKFLOW_REF: `${repository}/${path}@${ref}`,
  CONFIRM: "PUBLISH",
  CANDIDATE_RUN_ID: "321",
};
const target = releaseTarget(env, pkg);
const request = { target, runId: 321, repositoryId: 345645 };
const repo = { full_name: repository, id: 345645, fork: true };
const workflow = { id: 81, path, name: "Release" };
const success = { status: "completed", conclusion: "success" };
const call = { path: `${repository}/.github/workflows/mutation.yml@${commit}`, ref, sha: commit };
const run = {
  ...success,
  name: "Release",
  id: 321,
  event: "push",
  workflow_id: 81,
  path,
  repository: repo,
  head_repository: repo,
  head_sha: commit,
  head_branch: "v3.3.2",
  pull_requests: [],
  referenced_workflows: [call],
  run_attempt: 2,
};
const candidate = { ...target, runId: 321, event: "push", attempt: 2 };

let nextJobId = 100;
function job(name: string, ...steps: string[]) {
  const id = nextJobId++;
  return {
    ...success,
    id,
    url: `https://api.github.com/repos/audreyt/socialcalc/actions/jobs/${id}`,
    run_url: "https://api.github.com/repos/audreyt/socialcalc/actions/runs/321",
    workflow_name: "Release",
    name,
    run_id: 321,
    run_attempt: 2,
    head_sha: commit,
    head_branch: "v3.3.2",
    steps: steps.map((step) => ({ name: step, ...success })),
  };
}

const mutation = job(
  "full mutation testing / mutation (release gate — all 16 modules enforced)",
  "Download all mutation reports",
  "Verify every shipping module has a measured, passing baseline",
);
const pack = job(
  "package-contract gate + deterministic pack-twice release artifact",
  "Package artifact gate",
  "Pack twice and byte-compare (refuse a non-deterministic build)",
  "Record release candidate provenance",
  "Upload the one exact release artifact",
);
const candidateJob = job("validate candidate tag", "Resolve and validate release version");
const discover = job(
  "full mutation testing / mutation (full scope, discover modules)",
  "Verify workflow and exact unsharded mutant identities before fan-out",
  "List mutation matrix legs",
);
const legs = mutationMatrixLegs();
const matrix = legs.map(({ slug }) =>
  job(
    `full mutation testing / mutation (full scope, ${slug})`,
    `Mutation test (${slug})`,
    "Upload mutation report",
  ),
);
const gates = [
  candidateJob,
  discover,
  ...matrix,
  job(
    "core quality gates + blocking high-severity audit",
    "Dependency audit — high/critical (blocking)",
  ),
  job("source-attributed coverage", "Source-attributed coverage (per-file + global floors)"),
  job("browser matrix (Chromium/Firefox/WebKit)", "Run browser suite"),
  job("pinned EtherCalc candidate-tarball canary", "EtherCalc canary"),
];
const artifact = {
  name: "socialcalc-release-3.3.2-321-2",
  id: 748,
  expired: false,
  digest: `sha256:${"f".repeat(64)}`,
  workflow_run: {
    id: 321,
    repository_id: 345645,
    head_repository_id: 345645,
    head_branch: "v3.3.2",
    head_sha: commit,
  },
};

const reports = legs.map(({ slug }, index) => ({
  ...artifact,
  name: `mutation-report-2-${slug}`,
  id: 800 + index,
}));

function evidence(jobs = [...gates, mutation, pack], releases = [artifact]) {
  return { jobs, artifacts: [...reports, ...releases] };
}

test.each([
  { CONFIRM: "publish" },
  { CONFIRM: "" },
  { GITHUB_EVENT_NAME: "push" },
  { GITHUB_REPOSITORY: "other/socialcalc" },
  { GITHUB_WORKFLOW_REF: `${repository}/other.yml@${ref}` },
  ...["", "0", "01", "1e3", "1/../2", "9007199254740993"].map((id) => ({ CANDIDATE_RUN_ID: id })),
])("rejects malformed or unauthorized dispatch %j", (change) => {
  expect(() => requestedRun({ ...env, ...change })).toThrow();
});

test("a same-named branch cannot request a release", () => {
  expect(() => releaseTarget({ ...env, GITHUB_REF: "refs/heads/v3.3.2" }, pkg)).toThrow();
});

test.each([
  { id: 322 },
  { status: "in_progress" },
  { conclusion: "failure" },
  { event: "workflow_dispatch" },
  { event: "pull_request" },
  { pull_requests: [{ number: 1 }] },
  { head_sha: "b".repeat(40) },
  { head_branch: "v3.3.1" },
  { workflow_id: 82 },
  { path: ".github/workflows/ci.yml" },
  { repository: { ...repo, id: 1 } },
  { head_repository: { ...repo, full_name: "other/socialcalc" } },
  { referenced_workflows: [{ ...call, ref: "refs/heads/v3.3.2" }] },
  { referenced_workflows: [{ ...call, sha: "b".repeat(40) }] },
])("rejects a different or unsuccessful run %j", (change) => {
  expect(() => verifyRun(request, { ...run, ...change }, workflow)).toThrow();
});

const invalidJobs = [
  [mutation],
  [pack],
  [mutation, mutation, pack],
  [{ ...mutation, conclusion: "skipped" }, pack],
  [mutation, { ...pack, conclusion: "skipped" }],
  [{ ...mutation, run_attempt: 1 }, pack],
  [mutation, { ...pack, run_id: 123 }],
  [
    { ...mutation, steps: [mutation.steps[0], { ...mutation.steps[1], conclusion: "skipped" }] },
    pack,
  ],
  [mutation, { ...pack, steps: pack.steps.slice(0, -1) }],
  [mutation, { ...pack, steps: pack.steps.filter((step) => !step.name.startsWith("Record")) }],
];
test.each(invalidJobs.map((jobs) => ({ jobs })))(
  "requires unique successful gates and steps in this attempt ($#)",
  ({ jobs }) => {
    expect(() => verifyEvidence(candidate, 345645, evidence([...gates, ...jobs]))).toThrow();
  },
);

test.each([candidateJob, discover, ...matrix])("requires the exact job $name", (missing) => {
  const data = evidence();
  data.jobs = data.jobs.filter((item) => item.id !== missing.id);
  expect(() => verifyEvidence(candidate, 345645, data)).toThrow();
});

const first = matrix[0];
test.each([
  { ...candidateJob, run_attempt: 1 },
  { ...discover, conclusion: "skipped" },
  { ...discover, steps: discover.steps.slice(1) },
  { ...first, run_attempt: 1 },
  { ...first, id: 0 },
  { ...first, id: discover.id, url: discover.url },
  { ...first, url: discover.url },
  { ...first, name: matrix[1].name },
  { ...first, head_sha: "b".repeat(40) },
  { ...first, head_branch: "v3.3.1" },
  { ...first, status: "queued" },
  { ...first, steps: first.steps.slice(1) },
  { ...first, steps: [first.steps[0], { ...first.steps[1], conclusion: "skipped" }] },
])("rejects stale, skipped or misidentified jobs and uploads ($#)", (bad) => {
  const data = evidence();
  const source = [candidateJob, discover].find((item) => item.name === bad.name) ?? first;
  data.jobs = data.jobs.map((item) => (item === source ? bad : item));
  expect(() => verifyEvidence(candidate, 345645, data)).toThrow();
});

test.each([
  { ...reports[0], name: `mutation-report-1-${legs[0].slug}` },
  { ...reports[0], name: reports[1].name },
  { ...reports[0], id: reports[1].id },
  { ...reports[0], workflow_run: { ...artifact.workflow_run, id: 999 } },
])("rejects a report from a different attempt, leg or run ($#)", (bad) => {
  const data = evidence();
  data.artifacts[0] = bad;
  expect(() => verifyEvidence(candidate, 345645, data)).toThrow();
});

test("a complete rerun pins job IDs but ignores order and earlier reports", () => {
  const data = evidence();
  const approved = verifyEvidence(candidate, 345645, data);
  data.jobs.reverse();
  data.artifacts.unshift({ ...reports[0], name: `mutation-report-1-${legs[0].slug}`, id: 125 });
  expect(verifyEvidence(candidate, 345645, data)).toEqual(approved);
  data.jobs[0] = {
    ...pack,
    id: 987,
    url: `https://api.github.com/repos/${repository}/actions/jobs/987`,
  };
  expect(verifyEvidence(candidate, 345645, data).identity).not.toBe(approved.identity);
});

const invalidArtifacts = [
  [],
  [artifact, artifact],
  [{ ...artifact, expired: true }],
  [{ ...artifact, digest: "" }],
  [{ ...artifact, name: "socialcalc-release-3.3.2-321-1" }],
  [{ ...artifact, workflow_run: { ...artifact.workflow_run, id: 123 } }],
  [{ ...artifact, workflow_run: { ...artifact.workflow_run, head_repository_id: 999 } }],
];
test.each(invalidArtifacts.map((artifacts) => ({ artifacts })))(
  "rejects missing, stale or ambiguous artifacts ($#)",
  ({ artifacts }) => {
    expect(() => verifyEvidence(candidate, 345645, evidence(undefined, artifacts))).toThrow();
  },
);

const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

test.each([{ digest: null }, { state: "open" }, { id: 0 }, { name: "other.tgz" }])(
  "rejects missing or unfinished draft metadata %j",
  (change) => {
    const asset = { id: 5, name: "a.tgz", state: "uploaded", digest: `sha256:${"b".repeat(64)}` };
    expect(() =>
      verifyDraftAssets([{ ...asset, ...change }], { "a.tgz": "b".repeat(64) }),
    ).toThrow();
  },
);

test("preflight verifies bytes, approval pins both hashes and npm requires stored draft digests", () => {
  const dir = mkdtempSync(join(tmpdir(), "sc-promotion-"));
  const script = resolve("scripts/release.mjs");
  const file = "socialcalc-3.3.2.tgz";
  const output = join(dir, "outputs");
  const base = {
    ...env,
    PATH: process.env.PATH,
    GITHUB_STEP_SUMMARY: join(dir, "summary"),
    GITHUB_OUTPUT: output,
  };
  try {
    const build = join(dir, "build");
    const dist = join(build, "dist-release");
    const preflight = join(dir, "preflight");
    mkdirSync(preflight);
    mkdirSync(dist, { recursive: true });
    mkdirSync(join(build, "package"));
    for (const cwd of [dir, preflight, build, join(build, "package")]) {
      writeFileSync(join(cwd, "package.json"), JSON.stringify(pkg));
    }
    function packAndRecord(outputs: string) {
      execFileSync("tar", ["-czf", join(dist, file), "package"], { cwd: build });
      execFileSync("node", [script, "record"], {
        cwd: build,
        env: {
          ...base,
          GITHUB_OUTPUT: outputs,
          GITHUB_EVENT_NAME: "push",
          GITHUB_RUN_ID: "321",
          GITHUB_RUN_ATTEMPT: "2",
        },
      });
    }
    packAndRecord(output);
    writeFileSync(join(dist, "audit.json"), "{}");
    const metadata = `${file}.integrity.json`;
    const archiveFiles = () =>
      execFileSync("zip", ["-q", "-", file, metadata, "audit.json"], { cwd: dist });
    const zip = archiveFiles();
    const digest = `sha256:${hash(zip)}`;
    const current = { ...artifact, digest };
    const tagSha = "b".repeat(40);
    const original = readFileSync(join(dist, file));
    const sha256 = hash(original);
    const manifestDigest = `sha256:${hash(readFileSync(join(dist, metadata)))}`;
    let identity = "";
    // Intercept only HTTP. All filesystem, hashes, ZIP and tar operations
    // run through the real dependency-free CLI in separate runner directories.
    function invoke(
      mode: string,
      {
        sha = commit,
        selected = current,
        archive = zip,
        cwd = mode === "preflight" ? preflight : dir,
        approved = sha256,
        draftDigest = `sha256:${sha256}`,
      } = {},
    ) {
      const data = evidence(undefined, [selected]);
      const responses = {
        "actions/runs/321": run,
        "actions/workflows/release.yml": workflow,
        "actions/runs/321/attempts/2/jobs?per_page=100&page=1": {
          jobs: data.jobs,
          total_count: data.jobs.length,
        },
        "actions/runs/321/artifacts?per_page=100&page=1": {
          artifacts: data.artifacts,
          total_count: data.artifacts.length,
        },
        "git/ref/tags/v3.3.2": { ref, object: { type: "tag", sha: tagSha } },
        [`git/tags/${tagSha}`]: { object: { type: "commit", sha } },
        "releases?per_page=100&page=1": [{ tag_name: "v3.3.2", draft: true, id: 42 }],
        "releases/42/assets?per_page=100&page=1": [
          { id: 51, name: file, state: "uploaded", digest: draftDigest },
          { id: 52, name: metadata, state: "uploaded", digest: manifestDigest },
        ],
      };
      writeFileSync(join(cwd, "responses.json"), JSON.stringify(responses));
      writeFileSync(join(cwd, "download.zip"), archive);
      const preload = `import { readFileSync } from 'node:fs';
      const responses = JSON.parse(readFileSync('responses.json', 'utf8'));
      globalThis.fetch = async url => {
        const key = url.replace('https://api.github.com/repos/audreyt/socialcalc/', '');
        if (key === 'actions/artifacts/748/zip') return new Response(readFileSync('download.zip'));
        return Response.json(responses[key]);
      };`;
      const hook = `data:text/javascript,${encodeURIComponent(preload)}`;
      execFileSync("node", ["--import", hook, script, mode], {
        cwd,
        env: {
          ...base,
          RUNNER_TEMP: cwd,
          GITHUB_ENV: join(cwd, "env"),
          APPROVED_IDENTITY: identity,
          APPROVED_SHA256: approved,
        },
        stdio: "pipe",
      });
    }
    expect(() => invoke("preflight", { archive: Buffer.from("bad") })).toThrow(
      /ZIP digest mismatch/,
    );
    function preflightWithDigest(archive: typeof zip) {
      invoke("preflight", { archive, selected: { ...current, digest: `sha256:${hash(archive)}` } });
    }
    expect(() => preflightWithDigest(Buffer.from("not a ZIP"))).toThrow(/unzip/);
    writeFileSync(join(dist, metadata), "{}");
    expect(() => preflightWithDigest(archiveFiles())).toThrow(/release manifest mismatch/);
    // Even a matching ZIP digest and freshly computed integrity manifest
    // must not authenticate package.json from a different release.
    writeFileSync(
      join(build, "package/package.json"),
      JSON.stringify({ ...pkg, version: "3.3.1" }),
    );
    packAndRecord(join(build, "bad-outputs"));
    expect(() => preflightWithDigest(archiveFiles())).toThrow(/packed version does not match/);
    expect(readFileSync(output, "utf8")).toBe("artifact-name=socialcalc-release-3.3.2-321-2\n");
    invoke("preflight");
    const outputs = readFileSync(output, "utf8");
    identity = outputs.split("\n")[1].slice("identity=".length);
    expect(identity).toMatch(new RegExp(`^321:2:748:${digest}:[0-9a-f]{64}$`));
    expect(outputs).toBe(
      `artifact-name=socialcalc-release-3.3.2-321-2\nidentity=${identity}\nsha256=${sha256}\n`,
    );
    const moved = mkdtempSync(join(dir, "moved-"));
    writeFileSync(join(moved, "package.json"), JSON.stringify(pkg));
    expect(() => invoke("verify", { sha: tagSha, cwd: moved })).toThrow(/tag no longer points/);
    expect(() => invoke("verify", { selected: artifact })).toThrow(
      /candidate changed since preflight/,
    );
    expect(() => invoke("verify", { archive: Buffer.from("bad") })).toThrow(/ZIP digest mismatch/);
    expect(() => invoke("verify", { approved: "0".repeat(64) })).toThrow(/tarball changed/);
    invoke("verify");
    expect(readFileSync(join(dir, "dist-release", file))).toEqual(original);
    expect(readFileSync(join(dir, "env"), "utf8")).toBe(`TARBALL=./dist-release/${file}\n`);
    invoke("recheck");
    expect(() => invoke("recheck", { draftDigest: `sha256:${"0".repeat(64)}` })).toThrow(
      /draft asset SHA-256 mismatch/,
    );
    expect(() => invoke("recheck", { sha: tagSha })).toThrow(/tag no longer points/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
