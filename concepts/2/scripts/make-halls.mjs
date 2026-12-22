// Updates the Tower, Hall of Samurai and Golden Room from the package and the existing exhibit register.
import { writeFileSync } from "node:fs";
import catalogue from "../../../src/concepts/2/catalogue.ts";
import * as previous from "../../../src/concepts/2/halls.ts";
import { samuraiBays, TOWER_CAPACITY } from "../../../src/concepts/2/plan.ts";
import opening from "../../../scripts/opening-rooms.json" with { type: "json" };
import { readManifest } from "../../../scripts/manifest.mjs";
import { extendTower } from "../../../scripts/tower-growth.mjs";

const { version, crests } = await readManifest(process.argv[2] ?? catalogue.version);
if (version !== catalogue.version) throw new Error("Update the catalogue before updating the halls");
const byId = new Map(crests.map((c) => [c.id, c]));
const updated = previous.TOWER.map(({ id }) => {
  const { stats: s } = byId.get(id);
  return { id, score: s.score, meter: s.meter, arcs: s.arcs, circles: s.circles, lines: s.lines, widths: s.widths };
}).sort((a, b) => a.score - b.score);
const tower = extendTower(updated, crests);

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
    // names not yet in the hall wait for the package to mark warrior houses; a house in the hall keeps what already hangs
    const hung = previous.HOUSES.find((x) => (x.note?.ja ?? x.ja) === h.ja);
    if (!hung) continue;
    // a crest stays only while its record still names the house, by id or by name
    const named = (id) => byId.get(id).families?.some((f) => (hung.id && f.house === hung.id) || f.ja === (hung.note?.ja ?? hung.ja));
    // entries with the same kanji are one house: "Ashikaga" and "Ashikaga (granted)", "Hojo" and "Hojo (Kamakura)"
    const house = houses.get(h.ja) ?? { id: hung.id, en: h.en, ja: h.ja, reading: h.reading, crests: hung.crests.filter(named) };
    if (!h.en.includes("(") || house.en.includes("(")) house.en = house.en.includes("(") && !h.en.includes("(") ? h.en : house.en.replace(/ \(granted\)$/, "");
    if (!house.crests.includes(c.id)) house.crests.push(c.id);
    houses.set(h.ja, house);
  }

// one entry in the manifest is a man, not a house: he hangs under his house's name, and the label names him
const yamanaka = houses.get("山中鹿介");
if (yamanaka) Object.assign(yamanaka, { en: "Yamanaka", ja: "山中氏", reading: "やまなかし", note: { en: "Yamanaka Shikanosuke", ja: yamanaka.ja, reading: yamanaka.reading } });

const golden = previous.GOLDEN ?? [1, 2, 3].flatMap((n) => opening[`golden/${n}`]);
const oldBays = previous.BAY_HOUSES ?? samuraiBays(previous.HOUSES).map((bay) => [...new Set(bay.map((w) => w.house.ja))]);
const currentHouses = new Map([...houses.values()].map((house) => [house.ja, house]));
const oldSizes = new Map(previous.HOUSES.map((house) => [house.ja, house.crests.length]));
const assigned = new Set();
const bays = oldBays.map((bay) => {
  let count = 0;
  const byGrowth = [...bay].sort((a, b) =>
    (currentHouses.get(a)?.crests.length ?? 0) - oldSizes.get(a) -
    ((currentHouses.get(b)?.crests.length ?? 0) - oldSizes.get(b)));
  for (const id of byGrowth) {
    const size = currentHouses.get(id)?.crests.length ?? 0;
    if (!size || count + size > 8) continue;
    assigned.add(id);
    count += size;
  }
  return bay.filter((id) => assigned.has(id));
});
for (const [id, house] of currentHouses) {
  if (assigned.has(id)) continue;
  if (house.crests.length > 8) throw new Error(`House ${id} needs a larger bay`);
  if (bays.length === oldBays.length || bays.at(-1).reduce((n, h) => n + currentHouses.get(h).crests.length, 0) + house.crests.length > 8) bays.push([]);
  bays.at(-1).push(id);
}
const aliases = { ...previous.HALL_ALIASES };
const towerFloor = new Map(tower.map((crest, i) => [crest.id, Math.floor(i / TOWER_CAPACITY) + 1]));
const samuraiFloor = bays.map((bay) => bay.flatMap((id) => currentHouses.get(id).crests));
const oldRooms = {
  ...Object.fromEntries(previous.TOWER.map(({ id }, i) => [`tower/${Math.floor(i / TOWER_CAPACITY) + 1}/${id}`, id])),
  ...Object.fromEntries(oldBays.flatMap((bay, i) => bay.flatMap((name) => previous.HOUSES.find((h) => h.ja === name).crests.map((id) => [`samurai/${i + 1}/${id}`, id])))),
};
for (const [address, id] of Object.entries(oldRooms)) {
  const [kind, number] = address.split("/");
  const stillThere = kind === "tower" ? towerFloor.get(id) === Number(number) : samuraiFloor[Number(number) - 1].includes(id);
  if (!stillThere) aliases[address] = id;
}

const exports = { TOWER: tower, HOUSES: [...houses.values()], LEFT_OUT: [...leftOut.values()], GOLDEN: golden, BAY_HOUSES: bays, HALL_ALIASES: aliases };
const types = { TOWER: "TowerCrest[]", HOUSES: "House[]", LEFT_OUT: "Name[]", GOLDEN: "string[]", BAY_HOUSES: "string[][]", HALL_ALIASES: "Record<string, string>" };
writeFileSync(new URL("../../../src/concepts/2/halls.ts", import.meta.url), `// Written by scripts/make-halls.mjs from the package manifest ${version}. Do not edit by hand.\n` +
  'import type { House, Name, TowerCrest } from "./catalogue-data.js";\n' +
  Object.entries(exports).map(([name, value]) => `export const ${name}: ${types[name]} = ${JSON.stringify(value)};\n`).join(""));
console.log(`${tower.length} tower crests, ${houses.size} houses across ${bays.length} bays, ${golden.length} Golden Room crests`);
