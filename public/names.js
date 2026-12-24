// Names and marks that are the same in every language, and the permanent addresses of the crests.
import catalogue from "./catalogue.js";
const crestByNumber = new Map(Object.entries(catalogue.crests).map(([id, crest]) => [String(crest[4]), id]));
/** The id a crest has now, from any id it has had. */
export const currentId = (id) => Object.hasOwn(catalogue.renamed, id) ? catalogue.renamed[id] : id;
export const searchPath = (query) => query ? `/search?${new URLSearchParams({ q: query })}` : "/search";
export const crestPath = (id) => `/mon/${catalogue.crests[id][4]}/${id}`;
export function crestAt(pathname) {
    const match = /^\/mon\/([^/]+)(?:\/([^/]+))?$/.exec(pathname);
    if (!match?.[1])
        return null;
    const [, first, slug] = match;
    if (/^[0-9]+$/.test(first))
        return crestByNumber.get(String(Number(first))) ?? null;
    const id = currentId(first);
    return !slug && Object.hasOwn(catalogue.crests, id) ? id : null;
}
export const BRAND = "百紋";
export const BRAND_READING = "ひゃくもん";
export const MARKS = { tower: "塔", golden: "金", samurai: "侍", about: "館", book: "帳", plaque: "黄金の間" };
// The National Diet Library gives the title and editor readings in catalogue records 000000435247 and 000000435248.
export const BOOKS = [{
        year: "1892",
        yearJa: "1892年（明治25年）",
        pid: "780550",
        title: "伊呂波分新撰紋帳",
        titleReading: "いろはわけしんせんもんちょう",
        romanTitle: "Iroha-wake shinsen monchō",
        editor: "井上勝五郎",
        editorReading: "いのうえかつごろう",
        romanEditor: "Inoue Katsugorō",
        press: "薫志堂",
        romanPress: "Kunshidō",
        callNumber: "特59-56",
    }, {
        year: "1891",
        yearJa: "1891年（明治24年）",
        pid: "780551",
        title: "明治新撰伊呂波分紋帳大全",
        titleReading: "めいじしんせんいろはわけもんちょうたいぜん",
        romanTitle: "Meiji shinsen Iroha-wake monchō taizen",
        editor: "新井藤治郎",
        editorReading: "あらいとうじろう",
        romanEditor: "Arai Tōjirō",
        press: "風祥堂",
        romanPress: "Fūshōdō",
        callNumber: "特58-560",
    }];
// These figure names use the corresponding astronomical senses in JMdict.
export const SKY_READINGS = {
    sun: ["太陽", "たいよう"],
    moon: ["月", "つき"],
    mars: ["火星", "かせい"],
    mercury: ["水星", "すいせい"],
    jupiter: ["木星", "もくせい"],
    venus: ["金星", "きんせい"],
    saturn: ["土星", "どせい"],
    "orion-belt": ["三つ星", "みつぼし"],
    "big-dipper": ["北斗七星", "ほくとしちせい"],
};
export const TITLE_BAR = "｜";
export const ORIGIN = "https://hyakumon.com";
