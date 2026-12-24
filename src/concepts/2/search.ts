// The directory's search: a name matches as it is written, in katakana or hiragana, or as romaji of any kind (Hepburn, Kunrei, macrons).
// The kana folding is nanori's; the romaji reader is one small file of @johnmorrisdotca/jisho, and the crests' motifs and other names are searched
// by the search of @johnmorrisdotca/kamon-crests. Both are fetched the first time the search box is used.
import { toHiragana } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/nanori@0.4.0/dist/kana.js";
let toKana: typeof import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/jisho@2.13.0/dist/romaji.js").romajiToKana | null = null;
export let findCrests: typeof import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.30.0/dist/search.js").findCrests | null = null;
let pending: Promise<unknown> | null = null;

/** Fetches both once; `then` runs when they have arrived, so a query already typed can be matched again. */
export function prepareSearch(then?: () => void) {
  pending ??= Promise.all([
    import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/jisho@2.13.0/dist/romaji.js").then((module) => {
      toKana = module.romajiToKana;
    }).catch(() => {}),
    import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.30.0/dist/search.js").then((module) => {
      findCrests = module.findCrests;
    }).catch(() => {}),
  ]);
  return pending.then(() => (toKana || findCrests) && then?.());
}

const fold = (s: string) => toHiragana(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s\-\u2013\u30fb\u00b7'\u2019]+/g, "").normalize("NFC");

const words = (s: string) => toHiragana(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'\u2019]/g, "").split(/[^\p{L}\p{N}]+/u);

/** A romaji word's sound in kana: a long vowel written out ("hikiryou") and left out ("hikiryo") are the same. */
const soundOf = (romaji: string) => toKana?.(romaji.replace(/o[ou]/g, "o").replace(/uu/g, "u")) ?? null;

/** A test for one crest's strings: `fields` are the strings to look in, ids among them, and `kanaFields` the Japanese ones (name and reading). */
export function matcher(query: string) {
  const q = fold(query);
  const kana = toKana?.(query.toLowerCase().replace(/[\s-]+/g, "")) ?? null;
  const k = kana ? fold(kana) : /^[\u3041-\u309f\u30a0-\u30ff]+$/.test(q) ? q : null;
  // A query in Latin letters starts at the start of a word, so "kiri" is not found across the space in "Rock iris".
  const latin = /^\d*[a-z][a-z\d]*$/.test(q);
  const holds = latin ? (s: string) => words(s).some((_, i, all) => all.slice(i).join("").startsWith(q)) : (s: string) => fold(s).includes(q);
  if (k === null) return (fields: string[], _kanaFields: string[]) => fields.some(holds);
  if (!latin) return (fields: string[], kanaFields: string[]) => fields.some(holds) || kanaFields.some((s) => fold(s).includes(k));
  // A reading has no spaces, so the romaji id says where its words start: "kiri" is not found inside "hikiryo".
  const sound = soundOf(q);
  const sounds = (s: string) => sound !== null && /^[a-z][a-z\d-]*$/.test(s) && words(s).map((word) => soundOf(word) ?? " ").some((_, i, all) => all.slice(i).join("").startsWith(sound));
  return (fields: string[], kanaFields: string[]) => fields.some(holds) || fields.some(sounds) || kanaFields.some((s) => fold(s).startsWith(k));
}
