// The site's words. Every phrase has a key; each language is a file of the same keys (en.js, ja.js, ...).
// `t(key, vars)` says a phrase in the language now chosen, filling its {placeholders}; a phrase a language lacks is said in English.
import { isRecord, prefs } from "../store.js";
import en from "./en.js";
import { DEFAULT, LANGUAGES } from "./languages.js";

import type { LanguageCode } from "./languages.js";
import type { Name } from "../catalogue-data.js";

export { DEFAULT, LANGUAGES };
interface Language {
  code: LanguageCode;
  flag?: string;
  name: string;
  english: string;
  reading?: string;
  short: string;
  dir: "ltr" | "rtl";
  enabled: boolean;
  crests: boolean;
}
const HIDDEN: Language = { code: "pseudo", name: "Pseudo", english: "Long test text", short: "XX", dir: "ltr", enabled: false, crests: false };
const known = (code: string | null): Language | null => LANGUAGES.find((l) => l.code === code) ?? (code === HIDDEN.code ? HIDDEN : null);

/** A language tag as a browser or a link writes it ("zh-TW", "ja-JP", "zh-hans") -> the code it means, whether or not it is enabled. */
export function codeOf(tag: unknown): LanguageCode | null {
  const parts = String(tag ?? "").toLowerCase().replace(/_/g, "-").split("-");
  if (parts[0] === "zh") {
    const rest = parts.slice(1);
    return rest.includes("hant") || rest.some((p) => ["tw", "hk", "mo"].includes(p)) ? "zh-Hant" : "zh-Hans";
  }
  return LANGUAGES.find((l) => l.code === parts[0])?.code ?? (parts[0] === HIDDEN.code ? HIDDEN.code : null);
}
const usable = (code: LanguageCode | null) => (code && (known(code)?.enabled || code === HIDDEN.code) ? code : null);

const dictionaries: Partial<Record<LanguageCode, Record<string, unknown>>> = { en };
const tables: Partial<Record<LanguageCode, Record<string, unknown>>> = {};
const english: Record<string, string> = en;
let current: LanguageCode = DEFAULT;
const listeners = new Set<(code: LanguageCode) => void>();

type Variables = Record<string, string | number>;
const fill = (text: string, vars?: Variables) => (vars ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : text);
export const t = (key: string, vars?: Variables) => {
  const text = dictionaries[current]?.[key];
  return fill(typeof text === "string" ? text : english[key] ?? key, vars);
};
export const lang = () => current;
export const onLang = (fn: (code: LanguageCode) => void) => (listeners.add(fn), () => listeners.delete(fn));
export const languages = (): Language[] => LANGUAGES.filter((l) => l.enabled);
export const shortName = () => known(current)?.short ?? current.toUpperCase();

const ORDINAL_ENGLISH = ["th", "st", "nd", "rd"];
/** A rank as the language writes it: "41st" in English, a plain number elsewhere (the phrase around it says the rest). */
export const ordinal = (n: number) => (current === "en" ? n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ORDINAL_ENGLISH[n % 10] ?? "th") : String(n));
const KANJI = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
/** A small count as a room number: kanji in Japanese, digits elsewhere. */
export const numeral = (n: number) => (current === "ja" ? KANJI[n] || String(n) : String(n));
export const number = (n: number | string) => Number(n).toLocaleString(current === "pseudo" ? "en" : current);

/** The descriptive name of something the catalogue names: a crest, a family, a chapter or a house. `base` is the catalogue's own { en, ja };
    other languages read the package's `i18n/<code>` (houses: `crests.<code>.js`), kind by kind and id by id, and say the English where they have nothing. */
export type NameKind = "crests" | "families" | "chapters" | "houses";
export const describe = (kind: NameKind, id: string, base: Name) => {
  if (current === "ja") return base.ja;
  const entries = tables[current]?.[kind];
  const name = isRecord(entries) ? entries[id] : undefined;
  return typeof name === "string" ? name : base.en;
};

const load = async (code: LanguageCode) => {
  if (!dictionaries[code]) {
    const { default: words }: { default: unknown } = await import(/* @vite-ignore */ `./${code}.js`).catch(() => ({ default: en }));
    dictionaries[code] = isRecord(words) ? words : en;
  }
  if (known(code)?.crests && !tables[code]) {
    const [names, { default: houses }] = await Promise.all([
      import(/* @vite-ignore */ `https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.23.0/dist/i18n/${code}.js`).catch(() => ({})),
      import(/* @vite-ignore */ `./crests.${code}.js`).catch(() => ({ default: {} })),
    ]);
    tables[code] = { crests: names.CREST_NAMES, families: names.MOTIF_FAMILY_NAMES, chapters: names.CHAPTER_NAMES, houses: houses.houses };
  }
};

const applyToPage = () => {
  const root = document.documentElement;
  root.lang = current === "pseudo" ? "en" : current;
  root.dir = known(current)?.dir ?? "ltr";
};

/** Switches the language at once. `remember` keeps it as the visitor's choice; a language asked for by a link is not remembered. */
export async function setLang(code: unknown, { remember = false } = {}) {
  const next = usable(codeOf(code)) ?? DEFAULT;
  await load(next);
  if (remember) prefs.set("lang", next);
  if (next === current) return;
  current = next;
  applyToPage();
  for (const fn of listeners) fn(current);
}

/** The language a visit starts in: a link's ?lang=, else the saved choice, else the first enabled language the browser asks for, else English. */
export function startingLanguage(): { code: LanguageCode; fromLink: boolean } {
  const asked = usable(codeOf(new URLSearchParams(location.search).get("lang")));
  if (asked) return { code: asked, fromLink: true };
  const stored = prefs.get("lang");
  const saved = typeof stored === "string" ? usable(known(stored)?.code ?? null) : null;
  if (saved) return { code: saved, fromLink: false };
  for (const tag of navigator.languages ?? [navigator.language]) {
    const code = usable(codeOf(tag));
    if (code) return { code, fromLink: false };
  }
  return { code: DEFAULT, fromLink: false };
}
const start = startingLanguage();
export const linkLanguage = new URLSearchParams(location.search).has("lang");
await load(start.code);
current = start.code;
applyToPage();

/** Writes the current language into the page's own words: [data-t] is a text, [data-aria] a name for assistive technology, [data-title] a tooltip, [data-label] both
    (with [data-key] a shortcut after it), [data-placeholder] a field's hint. */
export function translatePage(root: ParentNode = document) {
  for (const node of root.querySelectorAll<HTMLElement>("[data-t]")) node.textContent = t(node.dataset.t ?? "");
  for (const node of root.querySelectorAll<HTMLElement>("[data-aria]")) node.setAttribute("aria-label", t(node.dataset.aria ?? ""));
  for (const node of root.querySelectorAll<HTMLElement>("[data-title]")) node.title = node.dataset.key ? `${t(node.dataset.title ?? "")} (${node.dataset.key})` : t(node.dataset.title ?? "");
  for (const node of root.querySelectorAll<HTMLElement>("[data-label]")) {
    const text = t(node.dataset.label ?? "");
    node.setAttribute("aria-label", text);
    node.title = node.dataset.key ? `${text} (${node.dataset.key})` : text;
  }
  for (const node of root.querySelectorAll<HTMLInputElement>("[data-placeholder]")) node.placeholder = t(node.dataset.placeholder ?? "");
}
