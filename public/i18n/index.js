// The site's words. Every phrase has a key; each language is a file of the same keys (en.js, ja.js, ...).
// `t(key, vars)` says a phrase in the language of the page's address, filling its {placeholders}. A visit loads that one language's words.
import { isRecord, prefs } from "../store.js";
import { DEFAULT, LANGUAGES, pathIn, splitPath } from "./languages.js";
export { DEFAULT, LANGUAGES, pathIn, splitPath };
const known = (code) => LANGUAGES.find((l) => l.code === code) ?? null;
/** A language tag as a browser or a link writes it ("zh-TW", "ja-JP", "zh-hans") -> the code it means, whether or not it is enabled. */
export function codeOf(tag) {
    const parts = String(tag ?? "").toLowerCase().replace(/_/g, "-").split("-");
    if (parts[0] === "zh") {
        const rest = parts.slice(1);
        return rest.includes("hant") || rest.some((p) => ["tw", "hk", "mo"].includes(p)) ? "zh-Hant" : "zh-Hans";
    }
    return LANGUAGES.find((l) => l.code === parts[0])?.code ?? null;
}
const usable = (code) => (code && known(code)?.enabled ? code : null);
const dictionaries = {};
const tables = {};
const current = splitPath(location.pathname).code;
const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (whole, name) => (name in vars ? String(vars[name]) : whole)) : text);
export const t = (key, vars) => fill(dictionaries[current]?.[key] ?? key, vars);
export const lang = () => current;
/** An address inside the site, in the language of this page. Files (pictures, data, styles, scripts) have one address and do not go through here. */
export const localPath = (path) => pathIn(current, path);
export const languages = () => LANGUAGES.filter((l) => l.enabled);
export const shortName = () => known(current)?.short ?? current.toUpperCase();
const ORDINAL_ENGLISH = ["th", "st", "nd", "rd"];
/** A rank as the language writes it: "41st" in English, a plain number elsewhere (the phrase around it says the rest). */
export const ordinal = (n) => (current === "en" ? n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ORDINAL_ENGLISH[n % 10] ?? "th") : String(n));
const KANJI = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
/** A small count as a room number: kanji in Japanese, digits elsewhere. */
export const numeral = (n) => (current === "ja" ? KANJI[n] || String(n) : String(n));
export const number = (n) => Number(n).toLocaleString(current);
export const describe = (kind, id, base) => {
    if (current === "ja")
        return base.ja;
    const entries = tables[current]?.[kind];
    const name = isRecord(entries) ? entries[id] : undefined;
    return typeof name === "string" ? name : base.en;
};
const load = async (code) => {
    if (!dictionaries[code]) {
        // only this language's words are loaded; the English is asked for only if they cannot be
        const { default: words } = await import(/* @vite-ignore */ `./${code}.js`).catch(() => import(/* @vite-ignore */ `./${DEFAULT}.js`));
        dictionaries[code] = words;
    }
    if (known(code)?.crests && !tables[code]) {
        const [names, { default: houses }] = await Promise.all([
            import(/* @vite-ignore */ `https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.30.0/dist/i18n/${code}.js`).catch(() => ({})),
            import(/* @vite-ignore */ `./crests.${code}.js`).catch(() => ({ default: {} })),
        ]);
        tables[code] = { crests: names.CREST_NAMES, families: names.MOTIF_FAMILY_NAMES, chapters: names.CHAPTER_NAMES, houses: houses.houses };
    }
};
/** The visitor's choice. It changes no page by itself: every address has its own language. */
export const remember = (code) => prefs.set("lang", code);
export const chosen = () => typeof prefs.get("lang") === "string";
await load(current);
document.documentElement.lang = current;
document.documentElement.dir = known(current)?.dir ?? "ltr";
/** Writes the current language into the page's own words: [data-t] is a text, [data-aria] a name for assistive technology, [data-title] a tooltip, [data-label] both
    (with [data-key] a shortcut after it), [data-placeholder] a field's hint. */
export function translatePage(root = document) {
    for (const node of root.querySelectorAll("[data-t]"))
        node.textContent = t(node.dataset.t);
    for (const node of root.querySelectorAll("[data-aria]"))
        node.setAttribute("aria-label", t(node.dataset.aria));
    for (const node of root.querySelectorAll("[data-title]"))
        node.title = node.dataset.key ? `${t(node.dataset.title)} (${node.dataset.key})` : t(node.dataset.title);
    for (const node of root.querySelectorAll("[data-label]")) {
        const text = t(node.dataset.label);
        node.setAttribute("aria-label", text);
        node.title = node.dataset.key ? `${text} (${node.dataset.key})` : text;
    }
    for (const node of root.querySelectorAll("[data-placeholder]"))
        node.placeholder = t(node.dataset.placeholder);
}
