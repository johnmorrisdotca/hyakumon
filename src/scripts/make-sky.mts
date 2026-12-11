// Writes src/concepts/2/data/sky.ts (which crests have a sky panel and what is drawn in it) and src/concepts/2/data/sky/<figure>.ts (one drawing each, loaded only when a panel opens).
// The Sun, Moon and planets are line drawings from wakusei-planets; the two star figures are traditional Japanese figures drawn by hoshi-stars. Nothing of either runs in the browser.
//   npm run --prefix scripts build && node scripts/make-sky.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BODY_IDS, lineSvg } from "@johnmorrisdotca/wakusei-planets";
import { figureOf } from "@johnmorrisdotca/hoshi-stars/lines";
import { japanese } from "@johnmorrisdotca/hoshi-stars/cultures/japanese";
import { figureThumbnail } from "@johnmorrisdotca/hoshi-stars/thumbnails";
import type { BodyId } from "@johnmorrisdotca/wakusei-planets";
import type { SkyData } from "../concepts/2/data/schema.js";
import catalogue from "../concepts/2/catalogue.js";

const here = (file: string) => fileURLToPath(new URL(file, import.meta.url));
interface SkyInput {
  figures: Record<string, string>;
  groups: Record<string, { figures: string[]; crests: string[] }>;
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string";
const isTexts = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText);
function isSkyInput(value: unknown): value is SkyInput {
  return isRecord(value) && isRecord(value.figures) && Object.values(value.figures).every(isText) &&
    isRecord(value.groups) && Object.values(value.groups).every((group) =>
      isRecord(group) && isTexts(group.figures) && isTexts(group.crests));
}
const table: unknown = JSON.parse(readFileSync(here("data/sky-crests.json"), "utf8"));
if (!isSkyInput(table)) throw new Error("Invalid sky register");

const bodies = new Set<string>(BODY_IDS);
const isBody = (id: string): id is BodyId => bodies.has(id);

// one decimal is plenty at this size; the two big drawings (Jupiter and Saturn, with their rings) get whole numbers
const art: Record<string, string> = {};
const dir = here("../src/concepts/2/data/sky/");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
for (const [id, kind] of Object.entries(table.figures)) {
  let svg;
  if (kind === "body") {
    if (!isBody(id)) throw new Error(`Unknown body: ${id}`);
    const big = id === "jupiter" || id === "saturn";
    svg = lineSvg(id, { size: 120, stroke: "#141414", paper: "#fbfaf7", fill: big ? 0.5 : 0.8 }).replace(/<title>.*?<\/title>/, "").replace(/ aria-label="[^"]*"/, "").replace(/(\d+)\.(\d)\d+/g, big ? "$1" : "$1.$2");
  } else {
    const figure = figureOf(kind, japanese);
    svg = figureThumbnail({ title: kind, stars: figure.stars, segments: figure.segments }, { theme: "light", size: 160, neighbours: false }).replace(/<title>.*?<\/title>/, "").replace(/ aria-label="[^"]*"/, "").replace(/<rect [^>]*\/>/, "").replace(/<path [^>]*stroke-dasharray[^>]*\/>/, "").replace(/ data-hr="\d+"/g, "").replace(/ width="160" height="160"/, "").replace(/#3b5bb5/g, "#141414").replace(/(<circle [^>]*fill=")#[0-9a-f]{6}/g, "$1#d3281d").replace(/ r="([\d.]+)"/g, (_, r) => ` r="${(Number(r) * 2.4).toFixed(1)}"`).replace(/stroke-width="2.2"/g, 'stroke-width="3.4"');
  }
  art[id] = svg;
  writeFileSync(`${dir}${id}.ts`, `// Written by scripts/make-sky.mjs. Do not edit by hand.\nexport default ${JSON.stringify(svg)};\n`);
}
const crests: SkyData["crests"] = {};
const groups: SkyData["groups"] = {};
for (const [name, group] of Object.entries(table.groups)) {
  for (const f of group.figures) if (!(f in table.figures)) throw new Error(`${name}: no figure ${f}`);
  groups[name] = group.figures;
  for (const id of group.crests) {
    if (!catalogue.crests[id]) throw new Error(`${name}: no crest ${id}`);
    if (crests[id]) throw new Error(`${id} is in two groups`);
    crests[id] = name;
  }
}
mkdirSync(here("../src/concepts/2/data"), { recursive: true });
writeFileSync(here("../src/concepts/2/data/sky.ts"), `// Written by scripts/make-sky.mjs from scripts/data/sky-crests.json. Do not edit by hand.\nimport type { SkyData } from "./schema.js";\nconst data: SkyData = ${JSON.stringify({ groups, crests })};\nexport default data;\n`);
console.log("sky", Object.keys(crests).length, "crests;", Object.entries(art).map(([k, v]) => `${k} ${v.length}`).join(", "));
