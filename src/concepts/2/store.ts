// What a visitor has chosen, kept in this browser: one record under one key, with a version so a later change can migrate it.
// The book has its own key, read here and written in core.ts; likes keep theirs in core.ts (hyakumon.likes).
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

export const BOOK_KEY = "hyakumon.book";
export interface BookEntry {
  id: string;
  at?: string;
}
/** The crests a visitor has kept, oldest first. */
export function readBook(): BookEntry[] {
  const saved = readStored(BOOK_KEY);
  return Array.isArray(saved)
    ? saved.flatMap((entry: unknown) => isRecord(entry) && typeof entry.id === "string"
        ? [{ ...entry, id: entry.id, at: typeof entry.at === "string" ? entry.at : undefined }]
        : [])
    : [];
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
