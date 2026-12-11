// What a visitor has chosen, kept in this browser: one record under one key, with a version so a later change can migrate it.
// Book and likes keep their own keys in core.ts (hyakumon.book, hyakumon.likes); everything else is here.
const KEY = "hyakumon.prefs";
const OLD_SETTINGS = "hyakumon.whiteroom.settings";
export const VERSION = 1;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readStored(key: string): unknown {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? null : JSON.parse(saved);
  } catch {
    return null;
  }
}

let record = (() => {
  const saved = readStored(KEY);
  if (isRecord(saved) && saved.v === VERSION) return saved;
  const old = readStored(OLD_SETTINGS);
  const settings: Record<string, unknown> = {};
  if (isRecord(old)) for (const [name, value] of Object.entries(old)) if (name !== "captions" || value !== "both") settings[name] = value;
  return { v: VERSION, settings };
})();

export const prefs = {
  get: (name: string): unknown => record[name],
  set(name: string, value: unknown) {
    record = { ...record, [name]: value };
    try {
      localStorage.setItem(KEY, JSON.stringify(record));
    } catch {
      /* a private window or a sandboxed frame: nothing is kept */
    }
  },
};
