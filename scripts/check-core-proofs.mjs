#!/usr/bin/env node
// Run after core:check. Only consume fresh receipts from this invocation.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import SocialCalc from "../dist/SocialCalc.js";
import { cores } from "./core.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const b2r = process.env.B2R || "b2r";
const plans = { "array-shape": 112, "formula-ref": 41, "spill-pivot": 70, workday: 61 };
const digest = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const run = (exe, args) => execFileSync(exe, args, { stdio: "inherit" });

function checkReadBack(receipt, count) {
  assert.equal(receipt.requireCore, true);
  const back = receipt.readBack;
  assert.equal(back.laws, count);
  assert.equal(back.confirmed, back.equations);
  assert.ok(back.functions > 0 && back.confirmed > 0);
  for (const key of ["unread", "outside", "fallback"]) {
    assert.deepEqual(back[key], [], key);
  }
  // Successful receipts attribute each declaration. The lists of reader
  // failures belong to refusal diagnostics, not to successful receipts.
  for (const [byName, expected] of [
    [back.checkedBy, back.functions],
    [back.lawsCheckedBy, count],
  ]) {
    assert.equal(Object.keys(byName).length, expected);
    for (const [name, checker] of Object.entries(byName)) assert.equal(checker, "core", name);
  }
}

function verify(dir, name, count, probes = false) {
  const kernel = `core/${name}/kernel.bend`;
  const laws = probes ? "proofs/probes/Cases.bend" : `core/${name}/LAWS.bend`;
  const clients = `proofs/${name}`;
  const path = join(dir, `${probes ? "probes" : name}.json`);
  const options = probes
    ? [
        "--mutations",
        "proofs/probes/mutants",
        "--compare",
        "native,wasm,rust",
        "--compare-harness",
        "proofs/probes/probe.bend",
        "--cases",
        "proofs/probes/cases.json",
      ]
    : ["--clients", clients];
  run(b2r, [
    "verify",
    kernel,
    "--proof",
    "antt",
    "--require-core",
    "--crate-name",
    name.replaceAll("-", "_"),
    "--laws",
    laws,
    ...options,
    "--receipt",
    path,
  ]);
  const r = json(path);
  assert.equal(r.format, "b2r-assurance-v1");
  assert.equal(r.version, "0.5.0");
  assert.equal(r.status, "passed");
  assert.equal(r.translation.status, "matches-fresh-translation");
  checkReadBack(r, count);
  assert.equal(r.translation.sourceInputs.kernel.sha256, digest(kernel));
  assert.equal(r.translation.sourceInputs.laws.sha256, digest(laws));
  assert.deepEqual(r.omittedGenerics, []);
  const { spec, source, trust, laws: proved, theorems } = r.antt;
  assert.equal(spec.ok, true);
  assert.equal(source.checkedSpec, true);
  assert.equal(source.checkedLaws, true);
  assert.deepEqual(trust.nativeExtensions, ["nat"]);
  assert.deepEqual(trust.axioms, []);
  assert.equal(trust.holes, 0);
  assert.equal(trust.cacheUsed, false);
  assert.equal(proved.length, count);
  assert.equal(r.coverage.length, count);
  const expected = Object.keys(r.readBack.lawsCheckedBy).sort();
  assert.deepEqual(proved.map((row) => row.name).sort(), expected);
  assert.deepEqual(r.coverage.map((row) => row.law).sort(), expected);
  for (const row of [...proved, ...theorems]) assert.equal(row.status, "proved", row.name);
  if (!probes) {
    assert.equal(r.clientsManifestSha256, digest(`${clients}/clients.json`));
    for (const client of r.clients)
      assert.equal(client.sha256, digest(`${clients}/${client.file}`));
  }
  console.log(
    `${name}${probes ? " probes" : ""}: ${count} laws, ${theorems.length} client declarations, all proved`,
  );
  return r;
}

function checkProbes(dir) {
  const probe = "proofs/probes";
  assert.equal(
    execFileSync("bend", [`${probe}/PROOF.bend`, "--verdict"], { encoding: "utf8" }).trim(),
    "ALL PROOFS CHECK",
  );
  const r = verify(dir, "spill-pivot", 2, true);
  assert.equal(r.mutations.planSha256, digest(`${probe}/mutants/mutations.json`));
  const mutations = r.mutations.results;
  const targets = ["pivot_before_spill", "spill_before_pivot"];
  assert.equal(mutations.length, targets.length);
  for (const name of targets) {
    const mutation = mutations.find((row) => row.target.law === name);
    assert.ok(
      mutation?.refuted.some((row) => row.name === name && row.status === "refuted"),
      name,
    );
  }
  assert.equal(r.comparison.harness.sha256, digest(`${probe}/probe.bend`));
  assert.equal(r.comparison.harness.kernelSha256, r.translation.sourceInputs.kernel.sha256);
  assert.equal(r.comparison.casesSha256, digest(`${probe}/cases.json`));
  const cases = r.comparison.results;
  assert.deepEqual(
    cases.map((c) => c.expected),
    [2, 1, 2, 0],
  );
  // Replay the same inputs through the UMD host. The comparison targets
  // alone never execute PrepareSpillMutation or its owner-to-flag mapping.
  const errors = ["", SocialCalc.SpillCommandError, SocialCalc.Pivot.CommandError];
  for (const { fn, args, native, rust, wasm, expected } of cases) {
    assert.equal(fn, "blockers");
    assert.deepEqual([native, rust, wasm], [expected, expected, expected]);
    const sheet = new SocialCalc.Sheet();
    for (const [index, coord] of ["B1", "B2"].entries()) {
      const cell = sheet.GetAssuredCell(coord);
      if (args[index * 2]) cell.spillowner = "A1";
      if (args[index * 2 + 1]) cell.pivotowner = "D1";
    }
    assert.equal(SocialCalc.PrepareSpillMutation(sheet, ["B1:B2"], false), errors[expected]);
  }
}

process.chdir(root);
assert.deepEqual(cores(), Object.keys(plans), "declare a proof policy for every shipped core");
const dir = mkdtempSync(join(tmpdir(), "socialcalc-proofs-"));
try {
  run("sh", [
    "scripts/js-readback/gate.sh",
    "social",
    "core/formula-ref/kernel.bend",
    "js/formula-ref-kernel.generated.js",
    join(dir, "js"),
  ]);
  run(process.execPath, ["scripts/js-readback/controls.mts", join(dir, "controls")]);
  for (const [name, count] of Object.entries(plans)) verify(dir, name, count);
  checkProbes(dir);
  console.log("PASS: strict core read-back, formula JS, bound AnTT laws and blocker probes");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
