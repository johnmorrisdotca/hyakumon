// Writes src/concepts/2/data/japan-map.ts: Japan's 47 prefectures (chizu) with a pin for each house's seat town (kuni), from data/house-seats.json.
// Read at build time only; the site imports the written module when a house plaque asks for its map.
// Historical readings in the seat table use JMdict for provinces and Japanese encyclopedias and public catalogues for domains.
//   cd scripts && npm install && node make-japan-map.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import map from "@johnmorrisdotca/chizu/divisions/jp";
import { citiesOf } from "@johnmorrisdotca/kuni/cities";

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const seats = JSON.parse(readFileSync(here("data/house-seats.json"), "utf8"));
const cities = [...(await citiesOf("JP"))];

// Whole numbers are fine at the size the map is drawn; each path is written as one move and relative lines, and a piece under a unit across is left out.
function squeeze(path) {
  const pieces = [];
  for (const sub of path.split("M").slice(1)) {
    const points = [...sub.replace(/Z/g, "").matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [Math.round(+m[1]), Math.round(+m[2])]);
    const kept = points.filter((p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]);
    const xs = kept.map((p) => p[0]), ys = kept.map((p) => p[1]);
    if (kept.length < 3 || Math.max(...xs) - Math.min(...xs) < 2 || Math.max(...ys) - Math.min(...ys) < 2) continue;
    let text = `M${kept[0][0]} ${kept[0][1]}l`;
    let last = "";
    for (let i = 1; i < kept.length; i++) {
      const piece = `${kept[i][0] - kept[i - 1][0]} ${kept[i][1] - kept[i - 1][1]}`;
      text += (last && !piece.startsWith("-") ? " " : last ? "" : "") + piece.replace(/^(?=-)/, last ? "" : "");
      last = piece;
    }
    pieces.push(text.replace(/l([^\d-])/, "l$1") + "z");
  }
  return pieces.join("");
}

// the map's own projection: a Mercator fitted to the mainland (scale 3326.41, translate -7466.125, 2974.732)
const SCALE = 3326.41, TX = -7466.125, TY = 2974.732;
const project = (lon, lat) => [SCALE * ((lon * Math.PI) / 180) + TX, -SCALE * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) + TY];

const prefectures = {};
for (const r of map.regions) prefectures[r.code] = { iso: r.iso, ja: r.nameJa, en: r.name, reading: r.reading, d: squeeze(r.path), bbox: r.bbox };
const byIso = Object.fromEntries(map.regions.map((r) => [r.iso, r.code]));
// The city dataset gives readings for the full spelling. Remove a suffix only when both forms identify it.
const townSuffixes = { 市: "し", 都: "と" };

const houses = {};
for (const row of seats) {
  if (!row.seat) {
    houses[row.ja] = { none: true, ...(row.old ? { old: row.old } : {}) };
    continue;
  }
  const city = cities.find((c) => c.id === row.seat);
  if (!city) throw new Error(`${row.ja}: kuni has no city ${row.seat}`);
  const code = byIso[city.subdivision];
  const [x, y] = project(city.lon, city.lat);
  const [x0, y0, x1, y1] = prefectures[code].bbox;
  if (x < x0 - 2 || x > x1 + 2 || y < y0 - 2 || y > y1 + 2) throw new Error(`${row.ja}: ${city.name.en} projects outside ${prefectures[code].en}`);
  const { ja, jaShort = ja, jaReading } = city.name;
  const suffix = ja.startsWith(jaShort) ? townSuffixes[ja.slice(jaShort.length)] : undefined;
  const reading = jaShort === ja ? jaReading : suffix && jaReading?.endsWith(suffix) ? jaReading.slice(0, -suffix.length) : undefined;
  houses[row.ja] = { pref: code, town: { ja: jaShort, en: row.town.replace(/\s+[^\x00-\x7f].*$/, ""), reading }, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, many: row.many, old: row.old };
}
for (const p of Object.values(prefectures)) delete p.bbox;

mkdirSync(here("../src/concepts/2/data"), { recursive: true });
writeFileSync(
  here("../src/concepts/2/data/japan-map.ts"),
  `// Written by scripts/make-japan-map.mjs. Do not edit by hand.\n// Prefectures: @johnmorrisdotca/chizu ${JSON.parse(readFileSync(here("node_modules/@johnmorrisdotca/chizu/package.json"), "utf8")).version} (Natural Earth, public domain). Towns: @johnmorrisdotca/kuni (Wikidata, CC0). Seats: scripts/data/house-seats.json.\n` +
    `import type { JapanMap } from "./schema.js";\nconst data: JapanMap = ${JSON.stringify({ viewBox: map.viewBox, prefectures, houses })};\nexport default data;\n`,
);
console.log("japan-map.ts", Object.keys(prefectures).length, "prefectures,", Object.keys(houses).length, "houses");
