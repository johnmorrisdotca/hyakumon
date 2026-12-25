// "Did you mean X?" under a crest search that found nothing. Fetched only then.
import { closest } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/ludishtein@1.1.0/dist/small.js";
import { esc, loadCatalogue } from "./core.js";
import { t } from "./i18n/index.js";
const fold = (text) => text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
/**
 * Answers a search that found nothing with the name, or the run of words of a
 * name ("Land Cruiser"), nearest to what was typed. `names` go best known
 * first: of two equally near, the earlier wins. Null when nothing is near
 * enough, when the text is short or holds a digit, and when a name already
 * holds it (the search was empty for another reason).
 */
export function suggester(names) {
    const all = new Set();
    for (const name of names) {
        all.add(name);
        for (const piece of name.split("-"))
            if (name.includes("-") && piece.length >= 4)
                all.add(piece);
        const parts = name.split(/[\s,;()/]+/).filter(Boolean);
        for (let from = 0; from < parts.length; from++) {
            for (let to = from + 1; to <= parts.length; to++) {
                const run = parts.slice(from, to).join(" ");
                if (run.length >= 4)
                    all.add(run);
            }
        }
    }
    const words = [...all];
    const keys = words.map(fold);
    const lower = words.map((word) => word.toLowerCase());
    return (search) => {
        const typed = search.trim().toLowerCase();
        const key = fold(typed);
        if (key.length < 4 || /\d/.test(key) || lower.some((word) => word.includes(typed)))
            return null;
        const found = closest(key, keys, key.length < 8 ? 1 : 2, { swaps: true });
        return found ? (words[found.index] ?? null) : null;
    };
}
let find;
export function didYouMean(typed) {
    if (!find) {
        const cat = loadCatalogue();
        find = suggester([
            ...cat.chapters.flatMap((chapter) => [chapter.en, cat.chapterName(chapter)]),
            ...cat.families.flatMap((family) => [family.en, cat.familyDesc(family)]),
            ...Object.values(cat.crests).map(([en]) => en),
        ]);
    }
    const name = find(typed);
    return name ? ` <span class="did-you-mean">${t("finder.didYouMean", { name: `<button type="button" data-suggest="${esc(name)}">${esc(name)}</button>` })}</span>` : "";
}
