// Which crests take their turn as the crest of the day, and from which day. The release runs this: when the catalogue has gained crests since
// the last round, a round is added for them, so nothing is typed. A round that has begun is never changed, so a dated address keeps its crest.
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// A dated address can be a week ahead of today; two weeks and a day leave a week between building and publishing.
const DELAY = 15;

const key = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** The rounds after a build made on `today` with crests numbered up to `highest`. */
export function nextRounds(rounds, highest, today) {
  if (highest <= rounds.at(-1).upTo) return rounds;
  // a round no dated address has reached yet gives way to the new one
  const reach = key(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7));
  const kept = rounds.filter((round) => round.from <= reach);
  return [...kept, { from: key(new Date(today.getFullYear(), today.getMonth(), today.getDate() + DELAY)), upTo: highest }];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { default: catalogue } = await import("../src/concepts/2/catalogue.ts");
  const { default: rounds } = await import("../src/concepts/2/data/day-rounds.ts");
  const next = nextRounds(rounds, Math.max(...Object.values(catalogue.crests).map((crest) => crest[4])), new Date());
  if (next !== rounds) {
    writeFileSync(new URL("../src/concepts/2/data/day-rounds.ts", import.meta.url), `// Written by scripts/make-day-rounds.mjs when the site is built. Do not edit by hand: a round that has begun is never changed.\nconst rounds = ${JSON.stringify(next)};\nexport default rounds;\n`);
    console.log("crest of the day: a new round from", next.at(-1).from, "up to crest", next.at(-1).upTo);
  }
}
