// What a visitor has chosen, kept in this browser: one record under one key, with a version so a later change can migrate it.
// Book and likes keep their own keys in core.js (hyakumon.book, hyakumon.likes); everything else is here.
const KEY = "hyakumon.prefs";
const OLD_SETTINGS = "hyakumon.whiteroom.settings";
export const VERSION = 1;

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

let record = (() => {
  const saved = read(KEY);
  if (saved && saved.v === VERSION) return saved;
  const old = read(OLD_SETTINGS);
  const settings = {};
  if (old && typeof old === "object") for (const [name, value] of Object.entries(old)) if (name !== "captions" || value !== "both") settings[name] = value;
  return { v: VERSION, settings };
})();

export const prefs = {
  get: (name, fallback) => record[name] ?? fallback,
  set(name, value) {
    record = { ...record, [name]: value };
    try {
      localStorage.setItem(KEY, JSON.stringify(record));
    } catch {
      /* a private window or a sandboxed frame: nothing is kept */
    }
  },
};
