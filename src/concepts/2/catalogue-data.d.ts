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
  crests: Record<string, CrestEntry>;
}
