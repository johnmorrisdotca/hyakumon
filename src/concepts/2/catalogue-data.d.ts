export interface Name {
  en: string;
  ja: string;
}

export interface Chapter extends Name {
  id: string;
}

export interface Family extends Chapter {
  chapter: string;
  reading: string;
  base: string;
  tags?: string[];
  crests: string[];
}

export type CrestEntry = [
  en: string,
  ja: string,
  reading: string,
  steps: number,
  no: number,
  score: number,
  meter: number,
  kind: "book" | "variant",
];

export interface CatalogueData {
  version: string;
  chapters: Chapter[];
  families: Family[];
  /** Crests renamed after they were released: the old id, then the id it became. */
  renamed: Record<string, string>;
  crests: Record<string, CrestEntry>;
}

export interface House extends Name {
  id?: string;
  reading: string;
  crests: string[];
  note?: Name & { reading: string };
}

export interface TowerCrest {
  id: string;
  score: number;
  meter: number;
  arcs: number;
  circles: number;
  lines: number;
  widths: number;
}
