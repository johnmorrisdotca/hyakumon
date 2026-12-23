// The directory's search: a name matches as it is written, in katakana or hiragana, or as romaji of any kind (Hepburn, Kunrei, macrons).
// The kana folding is nanori's; the romaji reader is one small file of @johnmorrisdotca/jisho, and the crests' motifs and other names are searched
// by the search of @johnmorrisdotca/kamon-crests. Both are fetched the first time the search box is used.
import { toHiragana } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/nanori@0.3.0/dist/kana.js";
let toKana: typeof import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/jisho@2.12.0/dist/romaji.js").romajiToKana | null = null;
export let findCrests: typeof import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.23.0/dist/search.js").findCrests | null = null;
let pending: Promise<unknown> | null = null;

/** Fetches both once; `then` runs when they have arrived, so a query already typed can be matched again. */
export function prepareSearch(then?: () => void) {
  pending ??= Promise.all([
    import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/jisho@2.12.0/dist/romaji.js").then((module) => {
      toKana = module.romajiToKana;
    }).catch(() => {}),
    import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.23.0/dist/search.js").then((module) => {
      findCrests = module.findCrests;
    }).catch(() => {}),
  ]);
  return pending.then(() => (toKana || findCrests) && then?.());
}

const fold = (s: string) => toHiragana(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s\-\u2013\u30fb\u00b7'\u2019]+/g, "");

const words = (s: string) => toHiragana(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'\u2019]/g, "").split(/[^\p{L}\p{N}]+/u);

/** A test for one crest's strings: `fields` are the strings to look in, `kanaFields` the Japanese ones (name and reading). */
export function matcher(query: string) {
  const q = fold(query);
  const kana = toKana?.(query.toLowerCase().replace(/[\s-]+/g, "")) ?? null;
  const k = kana ? fold(kana) : /^[\u3041-\u309f\u30a0-\u30ff]+$/.test(q) ? q : null;
  // A query in Latin letters starts at the start of a word, so "kiri" is not found across the space in "Rock iris".
  const holds = /^\d*[a-z][a-z\d]*$/.test(q) ? (s: string) => words(s).some((_, i, all) => all.slice(i).join("").startsWith(q)) : (s: string) => fold(s).includes(q);
  return (fields: string[], kanaFields: string[]) => fields.some(holds) || (k !== null && kanaFields.some((s) => fold(s).includes(k)));
}
