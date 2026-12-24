import { writeFileSync } from "node:fs";
import { RENAMED_IDS } from "@johnmorrisdotca/kamon-crests/manifest";
import previous from "../src/concepts/2/catalogue.ts";
import { readManifest } from "./manifest.mjs";

const manifest = await readManifest(process.argv[2] ?? previous.version);
const byId = new Map(manifest.crests.map((c) => [c.id, c]));
const familyById = new Map(manifest.families.map((f) => [f.id, f]));
const families = [];
for (const old of previous.families) {
  const current = familyById.get(old.id);
  const held = old.crests.map((id) => RENAMED_IDS[id] ?? id);
  for (const id of held) if (!byId.has(id)) throw new Error(`Existing gallery crest is missing: ${old.id}/${id}`);
  if (!current) continue;
  families.push({ ...current, crests: held.filter((id) => byId.get(id).family === old.id) });
  familyById.delete(old.id);
}
for (const family of familyById.values()) families.push({ ...family, crests: [] });
const galleryById = new Map(families.map((f) => [f.id, f]));
const seen = new Set(families.flatMap((f) => f.crests));
for (const c of manifest.crests) if (!seen.has(c.id)) galleryById.get(c.family).crests.push(c.id);
const crests = Object.fromEntries(manifest.crests.map((c) => [c.id, [
  c.name.en, c.name.ja, c.name.reading, c.stats.grade, c.no, c.stats.score, c.stats.meter, c.origin,
]]));
const output = { version: manifest.version, chapters: manifest.chapters, families, renamed: RENAMED_IDS, crests };
writeFileSync(new URL("../src/concepts/2/catalogue.ts", import.meta.url), `// Written by scripts/make-catalogue.mjs from the package manifest.\nimport type { CatalogueData } from "./catalogue-data.js";\nconst catalogue: CatalogueData = ${JSON.stringify(output)};\nexport default catalogue;\n`);
console.log(`${manifest.version}: ${manifest.crests.length} crests in ${families.length} families`);
