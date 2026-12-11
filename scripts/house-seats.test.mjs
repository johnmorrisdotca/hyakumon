// Every house in the Hall of Samurai has a row in scripts/data/house-seats.json (a seat town with a source, or an explicit "no single seat" with the reason),
// and the map module the site loads was made from that table.
import assert from "node:assert/strict";
import { test } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { HOUSES } from "../src/concepts/2/halls.ts";
import map from "../src/concepts/2/data/japan-map.ts";

test("accounts for every Samurai house in the source table and generated map", () => {
  const rows = JSON.parse(readFileSync(fileURLToPath(new URL("data/house-seats.json", import.meta.url)), "utf8"));
  const problems = [];
  for (const house of HOUSES) {
    const row = rows.find((r) => r.ja === house.ja);
    if (!row) problems.push(`${house.ja}: no row in house-seats.json`);
    else if (!/^https?:\/\//.test(row.source ?? "")) problems.push(`${house.ja}: no source`);
    else if (row.seat === null && !row.why) problems.push(`${house.ja}: no seat and no reason`);
    else if (row.seat !== null && typeof row.many !== "boolean") problems.push(`${house.ja}: say whether it held more than one seat`);
    if (!map.houses[house.ja]) problems.push(`${house.ja}: not in data/japan-map.js (run scripts/make-japan-map.mjs)`);
  }
  for (const row of rows) if (!HOUSES.some((h) => h.ja === row.ja)) problems.push(`${row.ja}: a row for a house the hall does not have`);
  assert.deepEqual(problems, []);
});
