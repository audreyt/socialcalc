// Run only inside the private directory created by gate.sh. JS is input data.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { recover } from "./proof.mts";
import { Refusal, requireThat } from "./tokens.mts";

try {
  const input = readFileSync("shipped.js");
  const proof = recover(input.toString("utf8"));
  const count = proof.match(/^law eq_/gm)?.length;
  requireThat(count === 32, "incomplete readback");
  // Provenance only: neither digest is an acceptance criterion.
  const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  const stamp = `\n# JS ${hash(input)}\n# kernel.bend ${hash(readFileSync("kernel.bend"))}\n`;
  writeFileSync("Back.bend", proof + stamp, { flag: "wx" });
  console.log(count);
} catch (e) {
  if (!(e instanceof Refusal)) throw e;
  console.error("REFUSED", e.message);
  process.exitCode = 2;
}
