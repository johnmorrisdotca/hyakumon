export interface ReadableName {
  ja: string;
  reading?: string;
  en?: string;
  ro?: string;
}

export interface JapanMap {
  viewBox: string;
  prefectures: Record<string, ReadableName & { iso: string; en: string; d: string }>;
  houses: Record<string, { old?: ReadableName } & (
    { none: true; pref?: undefined } |
    { pref: string; town: ReadableName & { en: string }; x: number; y: number; many?: boolean }
  )>;
}

export interface KanjiData {
  release: string;
  kanji: Record<string, [strokes: number, on: string[], kun: string[], en: string[], fr: string[]]>;
  overrides: [kanji: string, words: string[], en: string[], fr: string[]][];
}

export interface SkyData {
  groups: Record<string, string[]>;
  crests: Record<string, string>;
}

export interface Work {
  name: string;
  title?: string;
  word: ReadableName | null;
  localized?: boolean;
  description?: string;
  demo: string;
  site: string;
  npm: string;
  github: string;
  nonNpm?: boolean;
}

export interface BookFamily {
  family: string;
  frame: number;
  page: "L" | "R";
  row: number;
  col: number;
}
