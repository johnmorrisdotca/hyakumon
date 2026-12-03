// Writes halls.js: the Tower of Complexity's 100 crests and the Hall of Samurai's houses.
// Both come from the published manifest of @johnmorrisdotca/kamon-crests and are never typed by hand.
//   node scripts/make-halls.mjs
import { writeFileSync } from "node:fs";

const VERSION = "0.37.0";
const { crests } = await (await fetch(`https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@${VERSION}/dist/manifest.json`)).json();

// The tower: the most complex crest of each motif family, the 100 highest of those, lowest first (floor 1 is the first ten).
const best = {};
for (const c of crests) if (!best[c.family] || c.stats.score > best[c.family].stats.score) best[c.family] = c;
const tower = Object.values(best)
  .sort((a, b) => b.stats.score - a.stats.score)
  .slice(0, 100)
  .reverse()
  .map(({ id, stats: s }) => ({ id, score: s.score, meter: s.meter, arcs: s.arcs, circles: s.circles, lines: s.lines, widths: s.widths }));

// The hall: the houses the manifest names on a crest (`families`), warrior houses only.
// Left out, by the name the manifest gives: shrines, the Imperial House, the government, court families, a lineage that is
// not one warrior house, and a merchant house.
const NOT_WARRIOR_HOUSES = ["Sugawara (Tenjin shrines)", "Hachiman shrines", "The Imperial House of Japan", "The Government of Japan", "Tachibana|橘", "Fujiwara", "Ichijo", "Uda Genji", "Sumitomo"];
const houses = new Map();
const leftOut = new Map();
for (const c of crests)
  for (const h of c.families ?? []) {
    if (NOT_WARRIOR_HOUSES.includes(h.en) || NOT_WARRIOR_HOUSES.includes(`${h.en}|${h.ja}`)) {
      leftOut.set(`${h.en}|${h.ja}`, { en: h.en, ja: h.ja });
      continue;
    }
    // entries with the same kanji are one house: "Ashikaga" and "Ashikaga (granted)", "Hojo" and "Hojo (Kamakura)"
    const house = houses.get(h.ja) ?? { en: h.en, ja: h.ja, reading: h.reading, crests: [] };
    if (!h.en.includes("(") || house.en.includes("(")) house.en = house.en.includes("(") && !h.en.includes("(") ? h.en : house.en.replace(/ \(granted\)$/, "");
    if (!house.crests.includes(c.id)) house.crests.push(c.id);
    houses.set(h.ja, house);
  }

// one entry in the manifest is a man, not a house: he hangs under his house's name, and the label names him
const yamanaka = houses.get("山中鹿介");
if (yamanaka) Object.assign(yamanaka, { en: "Yamanaka", ja: "山中氏", reading: "やまなかし", note: { en: "Yamanaka Shikanosuke", ja: "山中鹿介" } });

writeFileSync(new URL("../halls.js", import.meta.url), `// Written by scripts/make-halls.mjs from the package manifest ${VERSION}. Do not edit by hand.\nexport const TOWER = ${JSON.stringify(tower)};\nexport const HOUSES = ${JSON.stringify([...houses.values()])};\nexport const LEFT_OUT = ${JSON.stringify([...leftOut.values()])};\n`);
console.log(`${tower.length} tower crests, scores ${tower[0].score} to ${tower.at(-1).score}`);
console.log(`${houses.size} houses:`, [...houses.values()].map((h) => `${h.en} ${h.ja} (${h.crests.length})`).join(", "));
console.log(`left out:`, [...leftOut.values()].map((h) => `${h.en} ${h.ja}`).join(", "));
