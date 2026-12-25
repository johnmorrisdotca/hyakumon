// The languages the site will have, with no browser in it, so the checks can read it too.
export const DEFAULT = "en";
/** Every language the site will have. Only the `enabled` ones are offered; a language is turned on by adding its file and setting `enabled`.
    `short` is what the small control shows, `offer` is the one line that offers the page in that language (kept here, so that no page loads another language's words), `crests` says that the package's `i18n/<code>` (crests, families, chapters) and `crests.<code>.js` (houses) exist. */
export const LANGUAGES = [
  { code: "en", flag: "GB", name: "English", english: "English", short: "EN", dir: "ltr", enabled: true, crests: false, offer: "Read this page in English" },
  { code: "ja", flag: "JP", name: "日本語", reading: "にほんご", english: "Japanese", short: "JA", dir: "ltr", enabled: true, crests: false, offer: "このページを日本語で読む" },
  { code: "zh-Hans", flag: "CN", name: "简体中文", english: "Chinese (Simplified)", short: "ZH", dir: "ltr", enabled: true, crests: true, offer: "用简体中文阅读本页" },
  { code: "zh-Hant", flag: "TW", name: "繁體中文", english: "Chinese (Traditional)", short: "ZH-TW", dir: "ltr", enabled: true, crests: true, offer: "用繁體中文閱讀本頁" },
  { code: "de", flag: "DE", name: "Deutsch", english: "German", short: "DE", dir: "ltr", enabled: true, crests: true, offer: "Diese Seite auf Deutsch lesen" },
  { code: "fr", flag: "FR", name: "Français", english: "French", short: "FR", dir: "ltr", enabled: true, crests: true, offer: "Lire cette page en français" },
  { code: "es", flag: "ES", name: "Español", english: "Spanish", short: "ES", dir: "ltr", enabled: true, crests: true, offer: "Leer esta página en español" },
  { code: "ko", flag: "KR", name: "한국어", english: "Korean", short: "KO", dir: "ltr", enabled: true, crests: true, offer: "이 페이지를 한국어로 읽기" },
] as const;

export type LanguageCode = typeof LANGUAGES[number]["code"];

/** The address of a page in a language: English is the plain address, every other language has its code first (/ja/book). */
export const pathIn = (code: string, path: string) => (code === DEFAULT ? path : `/${code}${path.replace(/^\/(?=$|\?|#)/, "")}`);
/** The language an address is in, and the same address without it. An unknown code is not a language: it is part of the address. */
export function splitPath(pathname: string): { code: LanguageCode; path: string } {
  const [, first, ...rest] = pathname.split("/");
  const code = LANGUAGES.find((l) => l.enabled && l.code !== DEFAULT && l.code === first)?.code;
  return code ? { code, path: `/${rest.join("/")}` } : { code: DEFAULT, path: pathname };
}
