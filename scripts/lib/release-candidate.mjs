// Shared by the tag packer and the read-only promotion checks. The matrix
// comes from the same checkout as the workflow, without an install.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mutationMatrixLegs } from "../../stryker-file.mjs";

const workflowPath = ".github/workflows/release.yml";

export function releaseTarget(env, pkg) {
  assert.equal(pkg.name, "socialcalc");
  assert.match(pkg.version, /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/);
  const tag = `v${pkg.version}`;
  assert.equal(env.GITHUB_REF_TYPE, "tag");
  assert.equal(env.GITHUB_REF, `refs/tags/${tag}`);
  assert.equal(env.GITHUB_REF_NAME, tag);
  assert.match(env.GITHUB_SHA, /^[a-f0-9]{40}$/);
  return {
    repository: env.GITHUB_REPOSITORY,
    ref: env.GITHUB_REF,
    tag,
    version: pkg.version,
    commit: env.GITHUB_SHA,
  };
}

export function requestedRun(env) {
  assert.equal(env.GITHUB_EVENT_NAME, "workflow_dispatch");
  assert.equal(env.CONFIRM, "PUBLISH"); // Actions expression equality ignores case.
  assert.equal(env.GITHUB_REPOSITORY, "audreyt/socialcalc");
  assert.equal(
    env.GITHUB_WORKFLOW_REF,
    `${env.GITHUB_REPOSITORY}/${workflowPath}@${env.GITHUB_REF}`,
  );
  assert.match(env.CANDIDATE_RUN_ID, /^[1-9]\d*$/, "supply the successful tag push run ID");
  const id = Number(env.CANDIDATE_RUN_ID);
  assert(Number.isSafeInteger(id), "invalid candidate run ID");
  return id;
}

function successful(item, label) {
  assert.equal(item.status, "completed", `${label} did not complete`);
  assert.equal(item.conclusion, "success", `${label} did not succeed`);
}

function unique(items, name) {
  const matches = items.filter((item) => item.name === name);
  assert.equal(matches.length, 1, `expected exactly one ${name}`);
  return matches[0];
}

export function verifyRun(request, run, workflow) {
  const { target, runId, repositoryId } = request;
  assert.equal(run.id, runId);
  assert(Number.isSafeInteger(run.run_attempt) && run.run_attempt > 0);
  successful(run, "candidate run");
  assert.equal(workflow.path, workflowPath);
  assert(Number.isSafeInteger(workflow.id) && workflow.id > 0);
  assert.equal(workflow.name, "Release");
  assert.equal(run.name, workflow.name);
  assert.equal(run.workflow_id, workflow.id);
  assert.equal(run.path, workflowPath);
  assert.equal(run.event, "push");
  assert.deepEqual(run.pull_requests, []);
  // The canonical repo is itself a fork; reject other source repositories
  // by identity, not by the `fork` flag.
  for (const repo of [run.repository, run.head_repository]) {
    assert.equal(repo.id, repositoryId);
    assert.equal(repo.full_name, target.repository);
  }
  assert.equal(run.head_branch, target.tag);
  assert.equal(run.head_sha, target.commit);
  // head_branch alone cannot disambiguate a branch and a same-named tag.
  const source = `${target.repository}/.github/workflows/mutation.yml@${target.commit}`;
  const calls = run.referenced_workflows.filter((call) => call.path === source);
  assert.equal(calls.length, 1, "missing or ambiguous local mutation workflow");
  assert.equal(calls[0].ref, target.ref);
  assert.equal(calls[0].sha, target.commit);
  return { ...target, event: run.event, runId, attempt: run.run_attempt };
}

// Exact Actions job and step names, including the reusable workflow prefix.
// A green run (or even a green parent job) can contain skipped gates.
const fullScope = "full mutation testing / mutation (full scope, ";
const slugs = mutationMatrixLegs().map(({ slug }) => slug);
assert(slugs.length > 0 && new Set(slugs).size === slugs.length, "invalid mutation matrix");
const requiredSteps = {
  "validate candidate tag": ["Resolve and validate release version"],
  "core quality gates + blocking high-severity audit": [
    "Dependency audit — high/critical (blocking)",
  ],
  "source-attributed coverage": ["Source-attributed coverage (per-file + global floors)"],
  "browser matrix (Chromium/Firefox/WebKit)": ["Run browser suite"],
  "pinned EtherCalc candidate-tarball canary": ["EtherCalc canary"],
  [`${fullScope}discover modules)`]: [
    "Verify workflow and exact unsharded mutant identities before fan-out",
    "List mutation matrix legs",
  ],
  ...Object.fromEntries(
    slugs.map((slug) => [
      `${fullScope}${slug})`,
      [`Mutation test (${slug})`, "Upload mutation report"],
    ]),
  ),
  "full mutation testing / mutation (release gate — all 16 modules enforced)": [
    "Download all mutation reports",
    "Verify every shipping module has a measured, passing baseline",
  ],
  "package-contract gate + deterministic pack-twice release artifact": [
    "Package artifact gate",
    "Pack twice and byte-compare (refuse a non-deterministic build)",
    "Record release candidate provenance",
    "Upload the one exact release artifact",
  ],
};

export function artifactName(candidate) {
  return `socialcalc-release-${candidate.version}-${candidate.runId}-${candidate.attempt}`;
}

function verifyJobs(candidate, jobs) {
  const actions = `https://api.github.com/repos/${candidate.repository}/actions`;
  const ids = new Map();
  assert.equal(
    jobs.filter((job) => job.name.startsWith(fullScope)).length,
    slugs.length + 1,
    "unexpected mutation job count",
  );
  for (const [name, steps] of Object.entries(requiredSteps)) {
    const job = unique(jobs, name);
    successful(job, name);
    assert(
      Number.isSafeInteger(job.id) && job.id > 0 && !ids.has(job.id),
      `invalid job ID: ${name}`,
    );
    ids.set(job.id, name);
    assert.equal(job.url, `${actions}/jobs/${job.id}`);
    assert.equal(job.run_url, `${actions}/runs/${candidate.runId}`);
    assert.equal(job.workflow_name, "Release");
    assert.equal(job.run_id, candidate.runId);
    assert.equal(job.run_attempt, candidate.attempt);
    assert.equal(job.head_sha, candidate.commit);
    assert.equal(job.head_branch, candidate.tag);
    for (const step of steps) successful(unique(job.steps, step), step);
  }
  return [...ids];
}

function verifyArtifact(candidate, repositoryId, artifact) {
  assert.equal(artifact.expired, false);
  assert(Number.isSafeInteger(artifact.id) && artifact.id > 0);
  assert.match(artifact.digest, /^sha256:[0-9a-f]{64}$/);
  const source = artifact.workflow_run;
  assert.equal(source.id, candidate.runId);
  assert.equal(source.repository_id, repositoryId);
  assert.equal(source.head_repository_id, repositoryId);
  assert.equal(source.head_branch, candidate.tag);
  assert.equal(source.head_sha, candidate.commit);
}

export function verifyEvidence(candidate, repositoryId, { jobs, artifacts }) {
  const jobIds = verifyJobs(candidate, jobs);
  // Artifact lists span attempts. An earlier report must never fill in a
  // missing upload, even if a rerun of the aggregate gate alone went green.
  const prefix = `mutation-report-${candidate.attempt}-`;
  const reports = artifacts.filter((item) => item.name.startsWith(prefix));
  assert.equal(reports.length, slugs.length, "unexpected mutation report count");
  const artifact = unique(artifacts, artifactName(candidate));
  const uploads = [artifact, ...slugs.map((slug) => unique(reports, prefix + slug))];
  const ids = new Set();
  for (const upload of uploads) {
    verifyArtifact(candidate, repositoryId, upload);
    assert(!ids.has(upload.id), "duplicate artifact ID");
    ids.add(upload.id);
  }
  // Stable expected-name order, independent of REST pagination or job start order.
  const evidence = sha256(JSON.stringify([jobIds, [...ids]]));
  return {
    id: artifact.id,
    digest: artifact.digest,
    identity: `${candidate.runId}:${candidate.attempt}:${artifact.id}:${artifact.digest}:${evidence}`,
  };
}

export function verifyDraftAssets(assets, expected) {
  assert.equal(assets.length, Object.keys(expected).length, "unexpected draft assets");
  const ids = new Set();
  for (const [name, digest] of Object.entries(expected)) {
    const asset = unique(assets, name);
    assert(Number.isSafeInteger(asset.id) && asset.id > 0 && !ids.has(asset.id));
    ids.add(asset.id);
    assert.equal(asset.state, "uploaded", `incomplete draft asset: ${name}`);
    assert.equal(asset.digest, `sha256:${digest}`, `draft asset SHA-256 mismatch: ${name}`);
  }
}

export function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export function manifest(candidate, bytes) {
  return {
    ...candidate,
    file: `socialcalc-${candidate.version}.tgz`,
    sha256: sha256(bytes),
    integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
  };
}
