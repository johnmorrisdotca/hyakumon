// Writes src/concepts/2/data/sky.ts (which crests have a sky panel and what is drawn in it) and src/concepts/2/data/sky/<figure>.ts (one drawing each, loaded only when a panel opens).
// The Sun, Moon and planets are line drawings from wakusei-planets; the two star figures are traditional Japanese figures drawn by hoshi-stars. Nothing of either runs in the browser.
//   cd scripts && npm install && node make-sky.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { lineSvg } from "@johnmorrisdotca/wakusei-planets";
import { figureOf } from "@johnmorrisdotca/hoshi-stars/lines";
import { japanese } from "@johnmorrisdotca/hoshi-stars/cultures/japanese";
import { figureThumbnail } from "@johnmorrisdotca/hoshi-stars/thumbnails";
import catalogue from "../concepts/2/catalogue.js";

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const table = JSON.parse(readFileSync(here("data/sky-crests.json"), "utf8"));

// one decimal is plenty at this size; the two big drawings (Jupiter and Saturn, with their rings) get whole numbers
const art = {};
const dir = here("../src/concepts/2/data/sky/");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
for (const [id, kind] of Object.entries(table.figures)) {
  let svg;
  if (kind === "body") {
    const big = id === "jupiter" || id === "saturn";
    svg = lineSvg(id, { size: 120, stroke: "#141414", paper: "#fbfaf7", fill: big ? 0.5 : 0.8 }).replace(/<title>.*?<\/title>/, "").replace(/ aria-label="[^"]*"/, "").replace(/(\d+)\.(\d)\d+/g, big ? "$1" : "$1.$2");
  } else {
    const figure = figureOf(kind, japanese);
    svg = figureThumbnail({ title: kind, stars: figure.stars, segments: figure.segments }, { theme: "light", size: 160, neighbours: false }).replace(/<title>.*?<\/title>/, "").replace(/ aria-label="[^"]*"/, "").replace(/<rect [^>]*\/>/, "").replace(/<path [^>]*stroke-dasharray[^>]*\/>/, "").replace(/ data-hr="\d+"/g, "").replace(/ width="160" height="160"/, "").replace(/#3b5bb5/g, "#141414").replace(/(<circle [^>]*fill=")#[0-9a-f]{6}/g, "$1#d3281d").replace(/ r="([\d.]+)"/g, (_, r) => ` r="${(r * 2.4).toFixed(1)}"`).replace(/stroke-width="2.2"/g, 'stroke-width="3.4"');
  }
  art[id] = svg;
  writeFileSync(`${dir}${id}.ts`, `// Written by scripts/make-sky.mjs. Do not edit by hand.\nexport default ${JSON.stringify(svg)};\n`);
}
const crests = {};
const groups = {};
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
