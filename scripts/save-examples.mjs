// Checks each practice target once on the live site and saves the real answers
// in app/examples.json, so visitors can see them even when the AI budget is used up.
// Run it again whenever you want fresh answers. It uses 3 of your 5 checks.
import { readFile, writeFile } from "node:fs/promises";
import { EXAMPLES } from "../app/examples.js";

const site = "https://larpedo.vercel.app";
const file = new URL("../app/examples.json", import.meta.url);
const saved = JSON.parse(await readFile(file, "utf8"));

for (const [name, text] of EXAMPLES) {
  console.log(`Checking "${name}"...`);
  const response = await fetch(`${site}/api/check`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) {
    console.log("  Skipped:", (await response.json()).error);
    continue;
  }
  const events = (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
  const start = events.find((e) => e.type === "claims");
  const end = events.find((e) => e.type === "done");
  const claims = events.filter((e) => e.type === "result").sort((a, b) => a.index - b.index).map((e) => e.result);

  // never save a broken answer
  if (!start || !end || claims.some((c) => c.verdict === "failed")) {
    console.log("  Skipped: the check didn't finish properly.");
    continue;
  }
  saved.results[text] = { claims, redFlags: start.redFlags, score: end.score };
  saved.checkedOn = new Date().toISOString().slice(0, 10);
  console.log(`  Saved: ${claims.map((c) => c.verdict).join(", ") || "red flag only"} (score ${end.score})`);
}

await writeFile(file, JSON.stringify(saved, null, 2) + "\n");
console.log(`\n${Object.keys(saved.results).length} of ${EXAMPLES.length} examples saved.`);
