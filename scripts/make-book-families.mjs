import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import catalogue from "../src/concepts/2/catalogue.ts";

const familyNames = new Map([["三", "三の字"], ["升", "枡"], ["舟", "船"], ["洲浜", "州浜"]]);

export function emptyBookFamilies(cells, catalogue) {
  const byFamily = new Map();
  const represented = new Set(catalogue.families.filter((family) => family.crests.length).map((family) => family.ja));
  const crestNames = new Set(Object.values(catalogue.crests).map((crest) => crest[1]));
  for (const cell of cells) {
    const { family, name, ourId, labelConfidence, frame, page, row, col } = cell;
    if (!family) continue;
    if (![frame, row, col].every((n) => Number.isInteger(n) && n > 0) || !["L", "R"].includes(page)) {
      throw new Error(`Invalid book cell for ${family}`);
    }
    if (represented.has(family) || represented.has(familyNames.get(family)) || crestNames.has(name) || (ourId && Object.hasOwn(catalogue.crests, ourId))) {
      represented.add(family);
      byFamily.delete(family);
    } else if (!byFamily.has(family) || (labelConfidence === "sure" && byFamily.get(family).labelConfidence !== "sure")) {
      byFamily.set(family, { family, frame, page, row, col, labelConfidence });
    }
  }
  return [...byFamily.values()].map(({ family, frame, page, row, col }) => ({ family, frame, page, row, col }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = `https://raw.githubusercontent.com/johnmorrisdotca/kamon-crests/v${catalogue.version}/docs/coverage/book-1892.json`;
  const file = process.argv[2];
  let cells;
  if (file) cells = JSON.parse(readFileSync(file, "utf8"));
  else {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`${response.status} reading the ${catalogue.version} book index`);
    cells = await response.json();
  }
  if (!Array.isArray(cells) || !cells.length) throw new Error("The book index has no cells");
  const empty = emptyBookFamilies(cells, catalogue);
  writeFileSync(new URL("../src/concepts/2/data/book-families.ts", import.meta.url),
    `// Written by scripts/make-book-families.mjs from docs/coverage/book-1892.json.\nexport const version = ${JSON.stringify(catalogue.version)};\nimport type { BookFamily } from "./schema.js";\nexport const empty: BookFamily[] = [\n${empty.map((record) => `  ${JSON.stringify(record)},`).join("\n")}\n];\n`);
  console.log(`${catalogue.version}: ${empty.length} book families awaiting their first crest`);
}
