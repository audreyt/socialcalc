// Dependency-free GitHub Actions adapter. Only GETs; publishing stays in
// release.yml behind the protected environment.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  artifactName,
  manifest,
  releaseTarget,
  requestedRun,
  sha256,
  verifyDraftAssets,
  verifyEvidence,
  verifyRun,
} from "./lib/release-candidate.mjs";

const env = process.env;
const target = releaseTarget(env, JSON.parse(readFileSync("package.json", "utf8")));
const file = `socialcalc-${target.version}.tgz`;
const tarball = `./dist-release/${file}`;

function record() {
  const candidate = {
    ...target,
    event: env.GITHUB_EVENT_NAME,
    runId: Number(env.GITHUB_RUN_ID),
    attempt: Number(env.GITHUB_RUN_ATTEMPT),
  };
  const data = manifest(candidate, readFileSync(tarball));
  writeFileSync(`${tarball}.integrity.json`, `${JSON.stringify(data, null, 2)}\n`);
  appendFileSync(env.GITHUB_OUTPUT, `artifact-name=${artifactName(candidate)}\n`);
  appendFileSync(
    env.GITHUB_STEP_SUMMARY,
    `### Release artifact: ${file}
- Run: ${candidate.runId} (attempt ${candidate.attempt}, ${candidate.event})
- SHA-256: \`${data.sha256}\`
- npm integrity: \`${data.integrity}\`
- Identical across two independent packs.
`,
  );
}

async function get(path) {
  const response = await fetch(`https://api.github.com/repos/${target.repository}/${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${env.GH_TOKEN}`,
      "X-GitHub-Api-Version": "2026-03-10",
    },
    signal: AbortSignal.timeout(60_000),
  });
  assert(response.ok, `GET ${path} failed (${response.status})`);
  return response;
}

async function json(path) {
  return (await get(path)).json();
}

// Runs can retain several attempts' worth of uploads. Never decide on a
// partial page or silently ignore a duplicate on the next one.
async function list(path, key) {
  const items = [];
  for (let page = 1; ; page++) {
    const result = await json(`${path}?per_page=100&page=${page}`);
    const batch = key ? result[key] : result;
    items.push(...batch);
    if (batch.length < 100 || items.length === result.total_count) {
      if (key) assert.equal(items.length, result.total_count, `incomplete ${key} list`);
      return items;
    }
  }
}

async function checkTag() {
  const ref = await json(`git/ref/tags/${encodeURIComponent(target.tag)}`);
  assert.equal(ref.ref, target.ref);
  let object = ref.object;
  while (object.type === "tag") {
    assert.match(object.sha, /^[0-9a-f]{40}$/);
    object = (await json(`git/tags/${object.sha}`)).object;
  }
  assert.equal(object.type, "commit");
  assert.equal(object.sha, target.commit, "tag no longer points to the dispatched commit");
}

async function checkDraft() {
  // The by-tag endpoint only finds published releases. Select one draft
  // by its exact tag and query the assets scoped to that release ID.
  const matches = (await list("releases")).filter((release) => release.tag_name === target.tag);
  assert.equal(matches.length, 1, "missing or ambiguous draft release");
  const [draft] = matches;
  assert.equal(draft.draft, true, "expected an unpublished draft");
  assert(Number.isSafeInteger(draft.id) && draft.id > 0);
  const assets = await list(`releases/${draft.id}/assets`);
  verifyDraftAssets(assets, {
    [file]: env.APPROVED_SHA256,
    [`${file}.integrity.json`]: sha256(readFileSync(`${tarball}.integrity.json`)),
  });
}

async function download(candidate, artifact) {
  const response = await get(`actions/artifacts/${artifact.id}/zip`);
  const archive = Buffer.from(await response.arrayBuffer());
  assert.equal(`sha256:${sha256(archive)}`, artifact.digest, "artifact ZIP digest mismatch");
  const zip = join(mkdtempSync(join(env.RUNNER_TEMP, "candidate-")), "artifact.zip");
  writeFileSync(zip, archive, { flag: "wx" });
  const members = execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).trimEnd().split("\n");
  const metadata = `${file}.integrity.json`;
  assert.deepEqual(members.sort(), ["audit.json", file, metadata].sort());
  execFileSync("unzip", ["-tq", zip]);

  // Read only the two exact names, never extract paths from the archive.
  const bytes = execFileSync("unzip", ["-p", zip, file], { maxBuffer: 16 * 1024 * 1024 });
  const recorded = execFileSync("unzip", ["-p", zip, metadata]);
  const expected = manifest(candidate, bytes);
  assert.deepEqual(JSON.parse(recorded.toString()), expected, "release manifest mismatch");
  const pkg = JSON.parse(
    execFileSync("tar", ["-xzOf", "-", "package/package.json"], { input: bytes, encoding: "utf8" }),
  );
  assert.equal(pkg.name, "socialcalc");
  assert.equal(pkg.version, target.version, "packed version does not match the release tag");
  return { bytes, recorded, digest: expected.sha256 };
}

async function promote(mode) {
  const runId = requestedRun(env);
  const repositoryId = Number(env.GITHUB_REPOSITORY_ID);
  const path = `actions/runs/${runId}`;
  const run = await json(path);
  const workflow = await json("actions/workflows/release.yml");
  const request = { target, runId, repositoryId };
  const candidate = verifyRun(request, run, workflow);
  const jobs = await list(`${path}/attempts/${candidate.attempt}/jobs`, "jobs");
  const artifacts = await list(`${path}/artifacts`, "artifacts");
  const artifact = verifyEvidence(candidate, repositoryId, { jobs, artifacts });
  if (mode !== "preflight") {
    assert.equal(artifact.identity, env.APPROVED_IDENTITY, "candidate changed since preflight");
  }
  // The read-only job and the newly approved job each download the exact
  // artifact into a fresh directory. No preflight files cross the boundary.
  const packed = mode === "recheck" ? null : await download(candidate, artifact);
  if (mode !== "preflight") {
    const digest = packed?.digest ?? sha256(readFileSync(tarball));
    assert.equal(digest, env.APPROVED_SHA256, "tarball changed since preflight");
  }
  if (mode === "recheck") await checkDraft();
  // Approval and download may take time. Re-read both mutable bindings
  // immediately before staging the draft and again before npm publish.
  assert.deepEqual(verifyRun(request, await json(path), workflow), candidate);
  await checkTag();
  if (mode === "preflight") {
    appendFileSync(env.GITHUB_OUTPUT, `identity=${artifact.identity}\nsha256=${packed.digest}\n`);
    appendFileSync(
      env.GITHUB_STEP_SUMMARY,
      `Verified candidate: \`${artifact.identity}\`\n\nTarball SHA-256: \`${packed.digest}\`\n`,
    );
  } else if (mode === "verify") {
    mkdirSync("dist-release");
    writeFileSync(tarball, packed.bytes);
    writeFileSync(`${tarball}.integrity.json`, packed.recorded);
    appendFileSync(env.GITHUB_ENV, `TARBALL=${tarball}\n`);
  }
}

const mode = process.argv[2];
switch (mode) {
  case "candidate":
    assert(!env.CONFIRM && !env.CANDIDATE_RUN_ID, "validation requires empty inputs");
    console.log(`Validated ${target.ref} against package.json`);
    break;
  case "record":
    record();
    break;
  case "preflight":
  case "verify":
  case "recheck":
    await promote(mode);
    break;
  default:
    assert.fail("unknown release mode");
}
