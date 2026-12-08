// Names and marks that are the same in every language, and the permanent addresses of the crests.
import catalogue from "./catalogue.js";

const crestByNumber = new Map(Object.entries(catalogue.crests).map(([id, crest]) => [String(crest[4]), id]));
export const crestPath = (id) => `/mon/${catalogue.crests[id][4]}/${id}`;
export function crestAt(pathname) {
  const match = /^\/mon\/([^/]+)(?:\/([^/]+))?$/.exec(pathname);
  if (!match) return null;
  const [, first, slug] = match;
  if (/^[0-9]+$/.test(first)) return crestByNumber.get(String(Number(first))) ?? null;
  return !slug && Object.hasOwn(catalogue.crests, first) ? first : null;
}

export const BRAND = "百紋";
export const MARKS = { tower: "塔", golden: "金", samurai: "侍", about: "館", book: "帳", plaque: "黄金の間" };
export const BOOK = {
  title: "伊呂波分新撰紋帳",
  romanTitle: "Iroha-wake shinsen monchō",
  editor: "井上勝五郎",
  romanEditor: "Inoue Katsugorō",
  press: "薫志堂",
  romanPress: "Kunshidō",
  callNumber: "特59-56",
};
export const TITLE_BAR = "｜";
export const ORIGIN = "https://hyakumon.com";
