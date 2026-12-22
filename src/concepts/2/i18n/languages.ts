// The languages the site will have, with no browser in it, so the checks can read it too.
export const DEFAULT = "en";
/** Every language the site will have. Only the `enabled` ones are offered; a language is turned on by adding its file and setting `enabled`.
    `short` is what the small control shows, `crests` says that the package's `i18n/<code>` (crests, families, chapters) and `crests.<code>.js` (houses) exist. */
export const LANGUAGES = [
  { code: "en", flag: "GB", name: "English", english: "English", short: "EN", dir: "ltr", enabled: true, crests: false },
  { code: "ja", flag: "JP", name: "日本語", reading: "にほんご", english: "Japanese", short: "JA", dir: "ltr", enabled: true, crests: false },
  { code: "zh-Hans", flag: "CN", name: "简体中文", english: "Chinese (Simplified)", short: "ZH", dir: "ltr", enabled: true, crests: true },
  { code: "zh-Hant", flag: "TW", name: "繁體中文", english: "Chinese (Traditional)", short: "ZH-TW", dir: "ltr", enabled: true, crests: true },
  { code: "de", flag: "DE", name: "Deutsch", english: "German", short: "DE", dir: "ltr", enabled: true, crests: true },
  { code: "fr", flag: "FR", name: "Français", english: "French", short: "FR", dir: "ltr", enabled: true, crests: true },
  { code: "es", flag: "ES", name: "Español", english: "Spanish", short: "ES", dir: "ltr", enabled: true, crests: true },
  { code: "ko", flag: "KR", name: "한국어", english: "Korean", short: "KO", dir: "ltr", enabled: true, crests: true },
] as const;

export type LanguageCode = typeof LANGUAGES[number]["code"] | "pseudo";
