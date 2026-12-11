import { pathToFileURL } from "node:url";
import catalogue from "../src/concepts/2/catalogue.ts";
import * as halls from "../src/concepts/2/halls.ts";
import { museumPlan } from "../src/concepts/2/plan.ts";
import { readManifest } from "./manifest.mjs";

export function coverage(manifest, plan) {
  const placements = new Map();
  const exhibits = {};
  for (const room of plan)
    for (const id of room.crests) {
      if (!placements.has(id)) placements.set(id, []);
      placements.get(id).push(room.key);
      exhibits[room.kind] ??= new Set();
      exhibits[room.kind].add(id);
    }
  const waiting = Object.fromEntries(manifest.chapters.map((chapter) => [chapter.id, {}]));
  const chapterOf = new Map(manifest.families.map((family) => [family.id, family.chapter]));
  let hung = 0, variants = 0, hungVariants = 0;
  const repeated = {};
  const locations = {};
  for (const crest of manifest.crests) {
    const rooms = placements.get(crest.id) ?? [];
    const variant = crest.origin === "variant";
    if (variant) variants++;
    if (rooms.length) {
      hung++;
      if (variant) hungVariants++;
      if (rooms.length > 1) repeated[crest.id] = rooms;
      locations[crest.id] = rooms;
    } else {
      const chapter = chapterOf.get(crest.family);
      if (!waiting[chapter]) throw new Error(`No chapter for motif family ${crest.family}`);
      waiting[chapter][crest.family] ??= [];
      waiting[chapter][crest.family].push(crest.id);
    }
  }
  return {
    version: manifest.version, package: manifest.crests.length, hung, waiting: manifest.crests.length - hung,
    variants: { package: variants, hung: hungVariants, waiting: variants - hungVariants },
    exhibits: Object.fromEntries(Object.entries(exhibits).map(([kind, ids]) => [kind, ids.size])),
    exactlyTwice: Object.values(repeated).filter((rooms) => rooms.length === 2).length,
    repeated: Object.keys(repeated).length, waitingByChapter: waiting, repeatedLocations: repeated, locations,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? catalogue.version;
  const manifest = await readManifest(source);
  const plan = museumPlan(catalogue, halls.TOWER, halls.HOUSES, halls.GOLDEN, halls.BAY_HOUSES);
  const { locations, repeatedLocations, waitingByChapter, ...summary } = coverage(manifest, plan);
  console.log(JSON.stringify(process.argv.includes("--summary") ? summary : { ...summary, waitingByChapter, repeatedLocations, locations }, null, 2));
}
