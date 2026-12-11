import { TOWER_CAPACITY } from "../src/concepts/2/plan.ts";

export function extendTower(tower, crests) {
  const familyOf = new Map(crests.map((c) => [c.id, c.family]));
  const represented = new Set(tower.map((c) => familyOf.get(c.id)));
  const highest = tower.at(-1).score;
  const eligible = new Map();
  for (const crest of crests) {
    if (represented.has(crest.family) || crest.stats.score <= highest) continue;
    if (!(eligible.get(crest.family)?.stats.score >= crest.stats.score)) eligible.set(crest.family, crest);
  }
  const ranked = [...eligible.values()].sort((a, b) => a.stats.score - b.stats.score || a.id.localeCompare(b.id));
  return [...tower, ...ranked.slice(0, ranked.length - ranked.length % TOWER_CAPACITY).map(({ id, stats: s }) =>
    ({ id, score: s.score, meter: s.meter, arcs: s.arcs, circles: s.circles, lines: s.lines, widths: s.widths }),
  )];
}
