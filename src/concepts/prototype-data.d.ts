export interface Chapter {
  id: string;
  ja: string;
  en: string;
}

export interface Family extends Chapter {
  chapter: string;
  reading: string;
  base: string;
  crests: string[];
}

export interface CatalogueData {
  version: string;
  chapters: Chapter[];
  families: Family[];
  crests: Record<string, [en: string, ja: string, reading: string, grade: number]>;
}
