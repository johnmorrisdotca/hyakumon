import type { Family, House, TowerCrest } from "./catalogue-data.js";

interface HouseCrest { id: string; house: House }

interface Exhibit {
  key: string;
  path: string;
  crests: string[];
}
export type ExhibitPlan<F extends Family = Family> =
  | (Exhibit & { kind: "gallery"; family: F; number: number; part: number })
  | (Exhibit & { kind: "tower"; number: number; stats: TowerCrest[] })
  | (Exhibit & { kind: "samurai"; number: number; works: HouseCrest[] })
  | (Exhibit & { kind: "hall"; number?: undefined })
  | (Exhibit & { kind: "pavilion"; number: number });

// How the Hall of Samurai's houses are split between its rooms: a house's crests are never split, and a room holds at most eight.
export function samuraiBays(houses: House[], register?: string[][]): HouseCrest[][] {
  if (register) {
    const byName = new Map(houses.map((house) => [house.ja, house]));
    return register.map((bay) => bay.flatMap((name) => {
      const house = byName.get(name)!;
      return house.crests.map((id) => ({ id, house }));
    }));
  }
  const bays: HouseCrest[][] = [[]];
  for (const house of houses) {
    if (bays.at(-1)!.length + house.crests.length > 8) bays.push([]);
    for (const id of house.crests) bays.at(-1)!.push({ id, house });
  }
  return bays;
}

export const GALLERY_CAPACITY = 8;
export const TOWER_CAPACITY = 10;

export function museumPlan<F extends Family>(catalogue: { families: F[] }, tower: TowerCrest[], houses: House[], golden?: string[], bayHouses?: string[][]): ExhibitPlan<F>[] {
  const bays = samuraiBays(houses, bayHouses);
  const classics = golden ?? goldenCrests(catalogue);
  return [
    ...catalogue.families.flatMap((family, i) => Array.from(
      { length: Math.ceil(family.crests.length / GALLERY_CAPACITY) },
      (_, part): ExhibitPlan<F> => ({
        kind: "gallery", family, number: i + 1, part, key: `gallery/${family.id}/${part + 1}`,
        path: `/gallery/${family.id}${part ? `/${family.crests[part * GALLERY_CAPACITY]}` : ""}`,
        crests: family.crests.slice(part * GALLERY_CAPACITY, (part + 1) * GALLERY_CAPACITY),
      }),
    )),
    ...Array.from({ length: Math.ceil(tower.length / TOWER_CAPACITY) }, (_, i): ExhibitPlan<F> => {
      const stats = tower.slice(i * TOWER_CAPACITY, (i + 1) * TOWER_CAPACITY);
      return { kind: "tower", number: i + 1, key: `tower/${i + 1}`, path: `/tower/${i + 1}`, crests: stats.map((s) => s.id), stats };
    }),
    ...bays.map((works, i): ExhibitPlan<F> => ({
      kind: "samurai", number: i + 1, key: `samurai/${i + 1}`, path: `/samurai/${i + 1}`,
      crests: works.map((w) => w.id), works,
    })),
    { kind: "hall", key: "golden", path: "/golden", crests: [] },
    ...[0, 1, 2].map((i): ExhibitPlan<F> => ({
      kind: "pavilion", number: i + 1, key: `golden/${i + 1}`, path: `/golden/${i + 1}`,
      crests: classics.slice(i * GALLERY_CAPACITY, (i + 1) * GALLERY_CAPACITY),
    })),
  ];
}

export function goldenCrests(catalogue: { families: Family[] }) {
  return [...catalogue.families].sort((a, b) => b.crests.length - a.crests.length).slice(0, 24).map((family) => family.base);
}
