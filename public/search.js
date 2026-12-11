// The directory's search: a name matches as it is written, in katakana or hiragana, or as romaji of any kind (Hepburn, Kunrei, macrons).
// The romaji reader is one small file of @johnmorrisdotca/jisho, fetched the first time the search box is used.
const ROMAJI = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/jisho@2.12.0/dist/romaji.js";
let toKana = null;
let pending = null;
export const searchPath = (query) => query ? `/search?${new URLSearchParams({ q: query })}` : "/search";
/** Fetches the romaji reader once; `then` runs when it has arrived, so a query already typed can be matched again. */
export const prepareSearch = (then) => (pending ??= import(/* @vite-ignore */ ROMAJI).then((module) => (toKana = module.romajiToKana)).catch(() => null)).then(() => toKana && then?.());
const hiragana = (s) => s.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const fold = (s) => hiragana(s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s\-\u30fb\u00b7'\u2019]+/g, ""));
/** A test for one crest's strings: `fields` are the strings to look in, `kanaFields` the Japanese ones (name and reading). */
export function matcher(query) {
    const q = fold(query);
    const kana = toKana?.(query.toLowerCase().replace(/[\s-]+/g, "")) ?? null;
    const k = kana ? fold(kana) : /^[\u3041-\u309f\u30a0-\u30ff]+$/.test(q) ? q : null;
    return (fields, kanaFields) => fields.some((s) => fold(s).includes(q)) || (k !== null && kanaFields.some((s) => fold(s).includes(k)));
}
