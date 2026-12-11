// Writes src/concepts/2/data/kanji.ts: for each kanji in the crests' names, its strokes, readings and meanings from jisho (KANJIDIC2, EDRDG), with the few
// meanings that mislead inside a crest's name replaced by scripts/data/kanji-overrides.json. Read at build time only.
//   cd scripts && npm install && node make-kanji.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { kanjiIn, readKanji } from "@johnmorrisdotca/jisho";
import { KANJI } from "@johnmorrisdotca/jisho/kanji";
import catalogue from "../concepts/2/catalogue.js";

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const rows = new Map(readKanji(KANJI).map((k) => [k.kanji, k]));
const overrides = JSON.parse(readFileSync(here("data/kanji-overrides.json"), "utf8"));
const names = Object.values(catalogue.crests).map((v) => v[1]);
const used = new Set(names.flatMap((name) => kanjiIn(name)));
const clean = (list) => list.filter((m) => !/copulate|sex|vulgar/i.test(m)).slice(0, 3);

const data = {};
for (const kanji of [...used].sort()) {
  const k = rows.get(kanji);
  if (k) data[kanji] = [k.strokes, k.on.slice(0, 3), k.kun.slice(0, 3).map((r) => r.replace(".", "・")), clean(k.meanings), clean(k.meaningsFr)];
}
for (const o of overrides) {
  if (!used.has(o.k)) throw new Error(`override for ${o.k}, which no crest name uses`);
  if (!names.some((name) => name.includes(o.k) && o.in.some((w) => name.includes(w)))) throw new Error(`override ${o.k}: no crest name has it in ${o.in.join(" or ")}`);
}
const module = { release: KANJI.release, kanji: data, overrides: overrides.map((o) => [o.k, o.in, o.en, o.fr]) };
mkdirSync(here("../src/concepts/2/data"), { recursive: true });
writeFileSync(
  here("../src/concepts/2/data/kanji.ts"),
  `// Written by scripts/make-kanji.mjs. Do not edit by hand.\n// Kanji data from KANJIDIC2, the property of the Electronic Dictionary Research and Development Group, used under the Group's licence\n// (https://www.edrdg.org/edrdg/licence.html), through @johnmorrisdotca/jisho. This table is derived from it and is under the same licence, CC BY-SA 4.0.\n` +
    `import type { KanjiData } from "./schema.js";\nconst data: KanjiData = ${JSON.stringify(module)};\nexport default data;\n`,
);
console.log("kanji.ts", Object.keys(data).length, "of", used.size, "kanji;", overrides.length, "overrides");
