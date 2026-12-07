// How the Hall of Samurai's houses are split between its rooms: a house's crests are never split, and a room holds at most eight.
export function samuraiBays(houses) {
  const bays = [[]];
  for (const house of houses) {
    if (bays.at(-1).length + house.crests.length > 8) bays.push([]);
    for (const id of house.crests) bays.at(-1).push({ id, house });
  }
  return bays;
}

export const GALLERY_CAPACITY = 8;
export const TOWER_CAPACITY = 10;

export function museumPlan(catalogue, tower, houses, golden, bays = samuraiBays(houses)) {
  return [
    ...catalogue.families.flatMap((family, i) => Array.from(
      { length: Math.ceil(family.crests.length / GALLERY_CAPACITY) },
      (_, part) => ({
        kind: "gallery", family, number: i + 1, part, key: `gallery/${family.id}/${part + 1}`,
        path: `/gallery/${family.id}`,
        crests: family.crests.slice(part * GALLERY_CAPACITY, (part + 1) * GALLERY_CAPACITY),
      }),
    )),
    ...Array.from({ length: Math.ceil(tower.length / TOWER_CAPACITY) }, (_, i) => {
      const stats = tower.slice(i * TOWER_CAPACITY, (i + 1) * TOWER_CAPACITY);
      return { kind: "tower", number: i + 1, key: `tower/${i + 1}`, path: `/tower/${i + 1}`, crests: stats.map((s) => s.id), stats };
    }),
    ...bays.map((works, i) => ({
      kind: "samurai", number: i + 1, key: `samurai/${i + 1}`, path: `/samurai/${i + 1}`,
      crests: works.map((w) => w.id), works,
    })),
    { kind: "hall", key: "golden", path: "/golden", crests: [] },
    ...[0, 1, 2].map((i) => ({
      kind: "pavilion", number: i + 1, key: `golden/${i + 1}`, path: `/golden/${i + 1}`,
      crests: (golden ?? goldenCrests(catalogue)).slice(i * GALLERY_CAPACITY, (i + 1) * GALLERY_CAPACITY),
    })),
  ];
}

export function goldenCrests(catalogue) {
  return [...catalogue.families].sort((a, b) => b.crests.length - a.crests.length).slice(0, 24).map((family) => family.base);
}
