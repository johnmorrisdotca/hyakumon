// The languages the site will have, with no browser in it, so the checks can read it too.
export const DEFAULT = "en";
/** Every language the site will have. Only the `enabled` ones are offered; a language is turned on by adding its file and setting `enabled`.
    `short` is what the small control shows, `crests` says that `crests.<code>.js` (the crests', families' and houses' descriptive names) exists. */
export const LANGUAGES = [
  { code: "en", name: "English", english: "English", short: "EN", dir: "ltr", enabled: true, crests: false },
  { code: "ja", name: "日本語", english: "Japanese", short: "日本語", dir: "ltr", enabled: true, crests: false },
  { code: "zh-Hans", name: "简体中文", english: "Chinese (Simplified)", short: "简", dir: "ltr", enabled: false, crests: false },
  { code: "zh-Hant", name: "繁體中文", english: "Chinese (Traditional)", short: "繁", dir: "ltr", enabled: false, crests: false },
  { code: "de", name: "Deutsch", english: "German", short: "DE", dir: "ltr", enabled: false, crests: false },
  { code: "fr", name: "Français", english: "French", short: "FR", dir: "ltr", enabled: false, crests: false },
  { code: "es", name: "Español", english: "Spanish", short: "ES", dir: "ltr", enabled: false, crests: false },
  { code: "ko", name: "한국어", english: "Korean", short: "한국어", dir: "ltr", enabled: false, crests: false },
];
