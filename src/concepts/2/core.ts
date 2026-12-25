// The parts under the gallery: the crest package, the catalogue, settings, likes, the directory and the camera.
// Everything runs in the browser. Nothing is fetched and no remote image is used: the only requests are
// module imports of the package's own files from the CDN, so the page also works inside a sandboxed frame.
import { animatedSvg, staticSvg, stepSvg, stepTimes, durationOf, stepCaption, withoutGuides } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.30.0/dist/animate.js";
import { crestSteps } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.30.0/dist/load.js";
import catalogue from "./catalogue.js";
import { describe as describeName, lang, languages, linkLanguage, number, onLang, ordinal, t, type MessageKey } from "./i18n/index.js";
import { isRecord, prefs, readStored } from "./store.js";
import type { AnimateOptions, Construction } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.30.0/dist/animate.js";
import type { CatalogueData, Chapter, Family, Name } from "./catalogue-data.js";
import type { NameKind } from "./i18n/index.js";
import { findCrests, matcher, prepareSearch } from "./search.js";
import { BRAND, crestPath, MARKS, ORIGIN, TITLE_BAR } from "./names.js";
import { ruby } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui@1.13.0/dist/ruby/index.js";

export { ruby };
export const CDN = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.30.0/dist/";
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export const el = (html: string): HTMLElement => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  const node = t.content.firstElementChild;
  if (!(node instanceof HTMLElement)) throw new TypeError("Expected an HTML element");
  return node;
};
export const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
export const pad = (n: number | string, width = 3) => String(n).padStart(width, "0");
export const thousands = number;
/** A crest's complexity as one quiet line: the score, its rank among all the crests when asked for, and a thin meter. */
export const complexity = (cat: Catalogue, id: string, { rank = true, bar = true } = {}) =>
  `<span class="cx"><span>${t("cx.name")}</span> <b>${thousands(cat.score(id))}</b>` +
  (rank ? `<span class="cx-rank">${t("cx.rank", { ordinal: ordinal(cat.rank(id)), total: cat.count })}</span>` : "") +
  (bar ? `<em style="--meter:${cat.meter(id)}%"></em>` : "") +
  `</span>`;
/** The same for a wall label: at rest only the thin meter and a tiny score; opened, one line that never wraps. */
export const complexityLine = (cat: Catalogue, id: string) =>
  `<span class="cx-line" title="${t("cx.name")}"><em style="--meter:${cat.meter(id)}%"></em><i>${thousands(cat.score(id))}</i>` +
  `<span class="cx-full"><span>${t("cx.name")}</span> <b>${thousands(cat.score(id))}</b> · ${cat.rank(id)} / ${cat.count}</span></span>`;

// ---------- catalogue ----------

export type NumberedFamily = Family & { no: number };
export type NumberedChapter = Chapter & { no: number; families: NumberedFamily[] };
export type CrestName = Name & { reading: string; desc: string };

export function loadCatalogue() {
  const cat = catalogue;
  const families = cat.families.map((f, i) => Object.assign(f, { no: i + 1 }));
  const chapters = cat.chapters.map((c, i) => Object.assign(c, { no: i + 1, families: families.filter((f) => f.chapter === c.id) }));
  const family = Object.fromEntries(families.map((f) => [f.id, f]));
  const chapter = Object.fromEntries(chapters.map((c) => [c.id, c]));
  const familyOf: Record<string, string> = {};
  for (const f of families) for (const id of f.crests) familyOf[id] = f.id;
  // A crest's number, score and meter come from the package. Its rank is worked out among all crests, the most complex first.
  const no = (id: string) => cat.crests[id]?.[4] ?? 0;
  const score = (id: string) => cat.crests[id]?.[5] ?? 0;
  const meter = (id: string) => cat.crests[id]?.[6] ?? 0;
  const ranked = Object.keys(cat.crests).sort((a, b) => score(b) - score(a));
  const ranks: Record<string, number> = {};
  ranked.forEach((id, i) => {
    const previous = ranked[i - 1];
    ranks[id] = previous && score(previous) === score(id) ? ranks[previous]! : i + 1;
  });
  const rank = (id: string) => ranks[id] ?? 0;
  // The Japanese name and its reading are a work's title in every language. The title already says the description in Japanese.
  const said = (kind: NameKind, id: string, base: Name) => (lang() === "ja" ? "" : describeName(kind, id, base));
  const name = (id: string): CrestName => {
    const [en, ja, reading] = cat.crests[id] ?? [id, id, ""];
    return { en, ja, reading, desc: said("crests", id, { en, ja }) };
  };
  const data: Omit<CatalogueData, "families" | "chapters"> = cat;
  return Object.assign(data, {
    family, chapter, familyOf, no, score, meter, rank, name, count: ranked.length,
    families, chapters,
    familyDesc: (value: Family) => said("families", value.id, value),
    chapterName: (value: Chapter) => describeName("chapters", value.id, value),
    houseDesc: (value: Name) => said("houses", value.ja, value),
  });
}
export type Catalogue = ReturnType<typeof loadCatalogue>;

// ---------- the address bar ----------
// The page keeps one address of its own (a room, a work in it, a view such as /book, or / for the entrance). A view that shows one
// crest, such as the poster or focus mode, lays that crest's link over it, and when it leaves the page's own address is back.
// A link that carried ?lang= keeps it in the address, so what is shared carries the language too.

export const crestUrl = (id: string) => `${ORIGIN}${crestPath(id)}${lang() === "en" ? "" : `?lang=${lang()}`}`;
let page = location.pathname;
let linked = linkLanguage;
type AddressCover = { id: string };
const covers: AddressCover[] = [];
const addressOf = (path: string) => path + (linked ? `${path.includes("?") ? "&" : "?"}lang=${lang()}` : "");
const apply = (push = false) => {
  const held = covers.at(-1);
  const path = held ? crestPath(held.id) : page;
  if (path == null || addressOf(path) === location.pathname + location.search) return;
  try {
    history[push ? "pushState" : "replaceState"](null, "", addressOf(path));
  } catch {
    /* a sandboxed frame may refuse: the address is only a convenience */
  }
};
/** The page's own address. A new room or view is pushed, so Back returns to the one before; moving between works in a room replaces. */
export const setPage = (path: string, push = false) => {
  page = path;
  apply(push);
};
/** Takes the address the browser already shows (Back, Forward) as the page's own, without writing it. */
export const syncPage = () => (page = location.pathname);
export const dropLink = () => (linked = false);
onLang(() => linked && apply());
/** A view that shows one crest takes the address. Give the result back to `uncover` when the view closes, and to `recover` when it shows another crest. */
export const cover = (id: string) => {
  const held = { id };
  covers.push(held);
  apply();
  return held;
};
export const recover = (held: AddressCover, id: string) => {
  held.id = id;
  apply();
};
export const uncover = (held: AddressCover | null) => {
  const at = held ? covers.indexOf(held) : -1;
  if (at >= 0) covers.splice(at, 1);
  apply();
};

/** Shares a crest's link: the share sheet where the device has one, otherwise the link goes on the clipboard. Resolves to "copied" when that happened, and never throws. */
export async function shareCrest(cat: Catalogue, id: string) {
  const n = cat.name(id), url = crestUrl(id);
  try {
    if (navigator.share) {
      await navigator.share({ title: `${n.ja} ${n.desc}${TITLE_BAR}${BRAND} Hyakumon`.replace("  ", " "), url });
      return "shared";
    }
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return "shared";
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    try {
      const box = Object.assign(document.createElement("textarea"), { value: url });
      box.style.cssText = "position:fixed;top:0;opacity:0";
      document.body.append(box);
      box.select();
      const done = document.execCommand("copy");
      box.remove();
      return done ? "copied" : "failed";
    } catch {
      return "failed";
    }
  }
}
export const SHARE_ICON = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 12.5V3M6.5 6.5L10 3l3.5 3.5M4.5 9.5v7h11v-7"/></svg>`;

// ---------- small stores (this browser only, until there is an account) ----------

const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* a private window or a sandboxed frame: nothing is kept */
  }
};

const DEFAULTS = { speed: 1, guides: true, fill: true, captions: "auto", trigger: "faced", loop: false, pen: false, finish: "clean", ink: 0, paper: 0 };
/** Step notes ("auto" until the visitor chooses) are written in the visitor's language where the package has it: English or Japanese. */
const captionMode = (chosen: string) => (chosen === "auto" ? (lang() === "ja" ? "ja" : "en") : chosen);

/** The visitor's settings. Only what they changed is saved (in the one preferences record), so a default applies only where nothing was chosen. */
type SettingsValues = typeof DEFAULTS;
type Setting = keyof SettingsValues;
const isSetting = (name: string | undefined): name is Setting => name !== undefined && Object.hasOwn(DEFAULTS, name);
const isSettingValue = <K extends Setting>(name: K, value: unknown): value is SettingsValues[K] => typeof value === typeof DEFAULTS[name];
type SettingListener = (name: Setting, value: SettingsValues[Setting]) => void;

export function createSettings() {
  const stored = prefs.get("settings");
  const chosen = isRecord(stored) ? { ...stored } : {};
  const listeners = new Set<SettingListener>();
  return {
    get: () => {
      const values = { ...DEFAULTS };
      const restore = <K extends Setting>(name: K) => {
        const value = chosen[name];
        if (isSettingValue(name, value)) values[name] = value;
      };
      for (const name of Object.keys(chosen)) if (isSetting(name)) restore(name);
      values.captions = captionMode(values.captions);
      return values;
    },
    set<K extends Setting>(name: K, value: unknown) {
      if (!isSettingValue(name, value)) return;
      chosen[name] = value;
      prefs.set("settings", { ...chosen });
      for (const fn of listeners) fn(name, value);
    },
    isDefault() {
      const values = this.get();
      return Object.entries(DEFAULTS).every(([name, value]) => values[name as Setting] === (name === "captions" ? captionMode("auto") : value));
    },
    reset() {
      const before = this.get();
      for (const name of Object.keys(chosen)) delete chosen[name];
      prefs.set("settings", {});
      const after = this.get();
      for (const name of Object.keys(DEFAULTS) as Setting[]) if (before[name] !== after[name]) for (const fn of listeners) fn(name, after[name]);
    },
    on: (fn: SettingListener) => listeners.add(fn),
  };
}

export type Settings = ReturnType<typeof createSettings>;

export const INKS = [
  { key: "black", color: "#141414" },
  { key: "red", color: "#d3281d" },
  { key: "cobalt", color: "#1d47a8" },
  { key: "grey", color: "#6b6964" },
];
export const PAPERS = [
  { key: "white", color: "#fbfaf7" },
  { key: "cream", color: "#f3ecd9" },
  { key: "paleGrey", color: "#e7e6e2" },
  { key: "palePink", color: "#f6e3dc" },
];

// ---------- likes ----------
// A like is a public bump, for later. A visitor's own likes are kept in this browser. There is no count yet, and none is invented.
// WHEN THERE IS A BACKEND, these two functions are the only places that change:
//   readRoom(ids: string[]): ONE request for a gallery's crests when it is entered, filling `counts` (id -> number);
//   write(id, liked): ONE request when a heart is clicked. Nothing polls, and nothing else asks the server.

const savedLikes = readStored("hyakumon.likes");
const liked = new Set(Array.isArray(savedLikes) ? savedLikes.filter((id: unknown): id is string => typeof id === "string") : []);
const likeListeners = new Set<(id: string | null) => void>();
export const likes = {
  counts: new Map<string, number>(),
  has: (id: string) => liked.has(id),
  list: () => [...liked],
  on: (fn: (id: string | null) => void) => likeListeners.add(fn),
  async readRoom(ids: string[]) {
    // later: const rows = await (await fetch(`/api/likes?ids=${ids.join(",")}`)).json(); for (const [id, n] of rows) this.counts.set(id, n);
    void ids;
    for (const fn of likeListeners) fn(null);
  },
  async write(id: string, on: boolean) {
    // later: await fetch(`/api/likes/${id}`, { method: on ? "PUT" : "DELETE" });
    void id, on;
  },
  toggle(id: string) {
    const on = !liked.has(id);
    on ? liked.add(id) : liked.delete(id);
    save("hyakumon.likes", [...liked]);
    const count = this.counts.get(id);
    if (count !== undefined) this.counts.set(id, Math.max(0, count + (on ? 1 : -1)));
    this.write(id, on);
    for (const fn of likeListeners) fn(id);
  },
};

const relabelers = new Map<() => void, HTMLElement>();
onLang(() => {
  for (const [fn, owner] of relabelers) owner.isConnected ? fn() : relabelers.delete(fn);
});
const watchLabel = (button: HTMLElement, sync: () => void) => relabelers.set(sync, button);

const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5.5 15.6 3 12.4 3 8.9 3 6.3 5 4.5 7.3 4.5c1.9 0 3.6 1.1 4.7 3 1.1-1.9 2.8-3 4.7-3C19 4.5 21 6.3 21 8.9c0 3.5-2.5 6.7-9 11.6z"/></svg>`;

/** A quiet heart. Beside it, the count, only when a real one is known. */
export function likeButton(id: string) {
  const button = el(`<button class="like" type="button">${HEART}<span class="like-n" hidden></span></button>`);
  const sync = () => {
    const on = likes.has(id);
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", t(on ? "strip.liked" : "strip.like"));
    button.title = button.getAttribute("aria-label") ?? "";
    const n = button.querySelector<HTMLSpanElement>(".like-n")!;
    n.hidden = !likes.counts.has(id);
    n.textContent = String(likes.counts.get(id) ?? "");
  };
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    likes.toggle(id);
  });
  likes.on((changed) => (changed === id || changed === null) && button.isConnected && sync());
  watchLabel(button, sync);
  sync();
  return button;
}

// ---------- the crest book ----------
// What a visitor keeps for themselves. It is one array, oldest first, of { id, at } (the crest and when it was kept, ISO time),
// in this browser. WHEN THERE IS AN ACCOUNT, sync plugs in here and nowhere else: after sign-in, merge the server's list with
// `entries` by id (keep the earlier `at`), and send each later `toggle` as one write.

const BOOK_KEY = "hyakumon.book";
interface BookEntry {
  id: string;
  at?: string;
}
const savedBook = readStored(BOOK_KEY);
let entries: BookEntry[] = Array.isArray(savedBook)
  ? savedBook.flatMap((entry: unknown) => isRecord(entry) && typeof entry.id === "string"
      ? [{ ...entry, id: entry.id, at: typeof entry.at === "string" ? entry.at : undefined }]
      : [])
  : [];
const bookListeners = new Set<(id: string, kept: boolean) => void>();
export const book = {
  has: (id: string) => entries.some((e) => e.id === id),
  list: () => entries.slice(),
  on: (fn: (id: string, kept: boolean) => void) => bookListeners.add(fn),
  toggle(id: string) {
    const kept = !this.has(id);
    entries = kept ? [...entries, { id, at: new Date().toISOString() }] : entries.filter((e) => e.id !== id);
    save(BOOK_KEY, entries);
    for (const fn of bookListeners) fn(id, kept);
  },
};

// A page brought back by Back must not write an old list over what another page has kept or taken out since.
addEventListener("pageshow", (event) => {
  if (event.persisted && entries.map((e) => e.id).join() !== ((readStored(BOOK_KEY) as BookEntry[] | undefined) ?? []).map((e) => e.id).join()) location.reload();
});

const RIBBON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17l-5-4.2-5 4.2z"/></svg>`;

/** A ribbon bookmark: keep this crest in your book. */
export function keepButton(id: string) {
  const button = el(`<button class="keep" type="button">${RIBBON}</button>`);
  const sync = () => {
    const on = book.has(id);
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", t(on ? "strip.kept" : "strip.keep"));
    button.title = button.getAttribute("aria-label") ?? "";
  };
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    book.toggle(id);
  });
  book.on((changed) => changed === id && button.isConnected && sync());
  watchLabel(button, sync);
  sync();
  return button;
}

// ---------- one crest, still or drawing itself ----------

const constructions = new Map<string, ReturnType<typeof crestSteps>>();
export const construction = (id: string) => {
  const cached = constructions.get(id);
  if (cached) return cached;
  const pending = crestSteps(id).catch(() => null);
  constructions.set(id, pending);
  return pending;
};

/** How long the last step, the rubbing out of the guide lines, should take. The package plays it in about 0.7 s today and
    has no option for it yet. When it has one, this is passed to `animatedSvg` in `Player.play` below, and to nothing else. */
export const GUIDE_FADE_SECONDS = 1.4;

/** The index of the last step before the rub-out: the finished crest with every guide still on the paper. */
const lastBeforeRubOut = (c: Construction) => {
  let last = c.steps.length - 1;
  while (last >= 0 && c.steps[last]?.op === "fade") last--;
  return last;
};
// with `fill` off ("Outline only" in the settings) every shape is drawn as its outline
const constructionSvg = (c: Construction, s: PlayerSettings) => stepSvg(c, lastBeforeRubOut(c), { guides: true, compassArm: false, widths: false, fill: s.fill });
const finishedSvg = (c: Construction, s: PlayerSettings) => (s.finish === "construction" && s.guides && c.steps?.length ? constructionSvg(c, s) : staticSvg(c, { ...s.still, fill: s.fill }));

/** How long the construction lines take to fade in or out when they are shown or hidden, in milliseconds (the same in core.css). */
const GUIDE_TOGGLE_MS = 900;
/** How long the wait before a drawing begins is, in milliseconds. */
const ANTICIPATION = 700;
let drawings = 0;
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export interface Caption {
  i: number;
  n: number;
  own: string;
  ja: string;
}

interface PlayerSettings extends SettingsValues {
  options?: AnimateOptions;
  still?: Parameters<typeof staticSvg>[1];
}

export class Player {
  declare host: HTMLElement;
  declare id: string;
  declare settings: { get: () => PlayerSettings };
  declare onCaption?: (caption: Caption | null) => void;
  declare onEnd?: () => void;
  declare token: number;
  declare state: "empty" | "still" | "construction" | "playing" | "waiting";
  declare clock?: number;
  declare again?: number;
  declare turn?: number;
  declare skip?: (() => void) | null;

  /** `settings.get()` may carry `options` (more options for the animation) and `still` (options for the finished drawing). */
  constructor(host: HTMLElement, id: string, settings: Player["settings"], onCaption?: Player["onCaption"]) {
    Object.assign(this, { host, id, settings, onCaption, token: 0, state: "empty" });
  }
  halt() {
    this.token++;
    clearInterval(this.clock);
    clearTimeout(this.again);
    this.hurry();
    this.host.classList.remove("anticipate");
    this.host.style.transition = "";
    this.host.style.opacity = "";
    this.turn = (this.turn ?? 0) + 1;
    this.host.classList.remove("guides-fade", "guides-out");
  }
  async still() {
    const token = ++this.token;
    const c = await construction(this.id);
    if (token !== this.token || !c) return;
    this.halt();
    this.host.innerHTML = finishedSvg(c, this.settings.get());
    this.state = "still";
  }
  /** The finished crest with its whole construction still on the paper: every guide, as it stands just before the rub-out. */
  async showConstruction(on: boolean) {
    if (this.state !== "still" && this.state !== "construction") return false;
    const c = await construction(this.id);
    if (!c || (this.state !== "still" && this.state !== "construction")) return false;
    // the lines fade in over the finished crest, and fade out before it is put back
    const turn = (this.turn ?? 0) + 1;
    this.turn = turn;
    this.host.classList.add("guides-fade");
    if (on) {
      if (this.state !== "construction") {
        this.host.classList.add("guides-out");
        this.host.innerHTML = constructionSvg(c, this.settings.get());
        this.state = "construction";
        void this.host.offsetWidth;
      }
      this.host.classList.remove("guides-out");
    } else {
      this.host.classList.add("guides-out");
      await pause(GUIDE_TOGGLE_MS);
      if (turn !== this.turn || this.state !== "construction") return true;
      this.host.innerHTML = staticSvg(c, { ...this.settings.get().still, fill: this.settings.get().fill });
      this.host.classList.remove("guides-out");
      this.state = "still";
    }
    return true;
  }
  /** During the short wait before a drawing begins, begin at once. True if there was a wait to cut short. */
  hurry() {
    const waiting = this.skip;
    this.skip = null;
    waiting?.();
    return Boolean(waiting);
  }
  /** Mid-draw, show the finished crest at once. */
  finish() {
    if (this.state !== "playing") return false;
    this.still();
    this.onCaption?.(null);
    this.onEnd?.();
    return true;
  }
  async play() {
    this.halt();
    const token = this.token;
    const c = await construction(this.id);
    if (token !== this.token || !c) return;
    const s = this.settings.get();
    if (reduced.matches || !c.steps?.length) {
      this.host.innerHTML = finishedSvg(c, s);
      this.state = "still";
      this.onCaption?.(null);
      this.onEnd?.();
      return;
    }
    // a moment of anticipation before every drawing: one faint ring opens from the centre of the sheet while whatever
    // is on the paper fades away. A click cuts it short (`hurry`); under reduced motion it is never reached.
    this.state = "waiting";
    this.host.classList.add("anticipate");
    const drawing = this.host.firstElementChild;
    if (drawing instanceof SVGElement || drawing instanceof HTMLElement) {
      drawing.style.transition = `opacity ${ANTICIPATION}ms ease`;
      drawing.style.opacity = "0";
    }
    await new Promise<void>((done) => {
      this.skip = done;
      setTimeout(done, ANTICIPATION);
    });
    if (token !== this.token) return;
    this.skip = null;
    this.host.classList.remove("anticipate");
    // with the guide lines hidden, only the steps that put ink on the paper are played and counted
    const source = { ...(s.guides ? c : withoutGuides(c)), rubOutSeconds: GUIDE_FADE_SECONDS, ...(s.pen ? { inkDraw: true } : {}) };
    const times = stepTimes(source);
    // "with construction": the drawing stops where the rub-out would begin, and the guides stay on the paper
    const keep = s.finish === "construction" && s.guides && lastBeforeRubOut(source) < source.steps.length - 1;
    const total = (keep ? times[lastBeforeRubOut(source) + 1] : undefined) ?? durationOf(source);
    this.host.innerHTML = animatedSvg(source, { speed: s.speed, guides: s.guides, ...(s.guides ? {} : { centres: false, compassArm: false, widths: false }), fill: s.fill, inkDraw: s.pen, id: "hk" + ++drawings, ...s.options });
    this.state = "playing";
    const began = performance.now();
    let last = -2;
    this.clock = setInterval(() => {
      const t = ((performance.now() - began) / 1000) * s.speed;
      let i = -1;
      while (i + 1 < times.length && times[i + 1]! <= t && !(keep && i + 1 > lastBeforeRubOut(source))) i++;
      const step = source.steps[i];
      if (i !== last && step) {
        last = i;
        const language = lang();
        this.onCaption?.({ i: i + 1, n: times.length, own: stepCaption(step, source, language === "ja" ? "en" : language), ja: stepCaption(step, source, "ja") });
      }
      if (keep && t >= total) {
        clearInterval(this.clock);
        this.host.innerHTML = constructionSvg(source, s);
        this.state = "still";
        this.onEnd?.();
        if (s.loop) this.again = setTimeout(() => token === this.token && this.play(), 4200);
        return;
      }
      if (t >= total + 0.4) {
        clearInterval(this.clock);
        this.state = "still";
        this.onEnd?.();
        if (s.loop) this.again = setTimeout(() => token === this.token && this.play(), 4200);
      }
    }, 100);
  }
}

/** A step's caption in the visitor's language. `own` is that language's line, or the English one for a Japanese visitor, who has `ja`. */
export const captionText = (caption: Caption) => (lang() === "ja" ? caption.ja : caption.own);

/** Writes a step's caption into an element, in the languages the settings ask for. */
export function showCaption(target: HTMLElement, caption: Caption | null, settings: Settings) {
  const mode = settings.get().captions;
  if (!caption || mode === "off") {
    target.hidden = true;
    return;
  }
  target.hidden = false;
  target.innerHTML =
    `<span class="cap-n">${caption.i}<i>/</i>${caption.n}</span>` +
    (mode !== "ja" ? `<span class="cap-en">${esc(caption.own)}</span>` : "") +
    (mode !== "en" ? `<span class="cap-ja" lang="ja">${esc(caption.ja)}</span>` : "");
}

// ---------- small crest marks, drawn in the page ----------
// Each is the package's own crest module (its default export is the SVG string), imported when the mark comes
// into view. Until then, and if the import fails, the mark is a plain empty ring: there is no image to break.

const marks = new Map<string, Promise<string | null>>();
const watcher =
  "IntersectionObserver" in globalThis
    ? new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          watcher?.unobserve(entry.target);
          fill(entry.target);
        }
      })
    : null;
/** A crest's finished SVG, as the string its package module exports. Resolves to null if it cannot be had. */
export function crestSvg(id: string) {
  const cached = marks.get(id);
  if (cached) return cached;
  const pending = import(/* @vite-ignore */ `${CDN}crests/${id}.js`)
    .then(({ default: svg }: { default: unknown }) => typeof svg === "string" ? svg : null)
    .catch(() => null);
  marks.set(id, pending);
  return pending;
}
function fill(node: Element) {
  if (!(node instanceof HTMLElement) || !node.dataset.crest) return;
  const id = node.dataset.crest;
  crestSvg(id).then((svg) => {
    if (!svg || !node.isConnected) return;
    node.innerHTML = svg;
    node.classList.add("ready");
  });
}
export const mark = (id: string) => `<span class="mark" data-crest="${id}" aria-hidden="true"></span>`;
export const fillMarks = (root: ParentNode) => {
  for (const node of root.querySelectorAll(".mark:not(.ready)")) watcher ? watcher.observe(node) : fill(node);
};

// ---------- searching ----------

/** The crests a search finds: by name, reading, romaji, gallery and wing, and by whatever the package knows about them. */
export function crestHits(cat: Catalogue, query: string) {
  const found = matcher(query);
  const known = new Set(findCrests?.({ text: query }).map((crest) => crest.id));
  return Object.keys(cat.crests).filter((id) => {
    const [en, ja, reading] = cat.crests[id]!;
    const f = cat.family[cat.familyOf[id]!]!;
    const c = cat.chapter[f.chapter]!;
    return known.has(id) || found([id, en, ja, reading, f.id, f.en, f.ja, f.reading, c.en, c.ja, cat.chapterName(c), cat.name(id).desc, `${pad(f.no)}-${pad(f.crests.indexOf(id) + 1, 2)}`, pad(cat.no(id))], [ja, reading, f.ja, f.reading, c.ja]);
  });
}

// ---------- the settings popover ----------

interface Swatch { key: string; color: string }
export function mountSettings(button: HTMLElement, panel: HTMLElement, settings: Settings, { inks, papers }: { inks: Swatch[]; papers: Swatch[] }) {
  const rows: [Setting, [string | number | boolean, string][]][] = [
    ["speed", [[0.5, "slow"], [1, "normal"], [2, "fast"]]],
    ["guides", [[true, "show"], [false, "hide"]]],
    ["fill", [[true, "filled"], [false, "outline"]]],
    ["pen", [[false, "off"], [true, "on"]]],
    ["captions", [["off", "off"], ["en", "en"], ["ja", "ja"], ["both", "both"]]],
    ["trigger", [["faced", "faced"], ["click", "click"]]],
    ["loop", [[false, "off"], [true, "on"]]],
    ["finish", [["clean", "clean"], ["construction", "construction"]]],
  ];
  const swatch = (area: string, key: string) => (area === "ink" ? t(`ink.${key}` as MessageKey) : t(`paper.${key}` as MessageKey));
  const optionKey = (name: string, option: string) => (option === "on" || option === "off") && name !== "captions" ? `settings.${option}` : `settings.${name}.${option}`;
  // The step notes' first line is in the visitor's own language, so outside English and Japanese that button carries the language's name.
  const label = (name: string, option: string) => (name === "captions" && option === "en" && !["en", "ja"].includes(lang()) && languages().find((l) => l.code === lang())?.name) || t(optionKey(name, option) as MessageKey);
  const build = () => {
    panel.innerHTML =
      `<h2>${t("settings.title")}</h2>` +
      rows
        .map(
          ([name, options]) =>
            `<div class="set-row"><div class="set-name">${t(`settings.${name}.label`)}</div><div class="seg" role="radiogroup" aria-label="${t(`settings.${name}.label`)}" data-name="${name}">` +
            options.map(([value, option]) => `<button type="button" role="radio" data-value='${JSON.stringify(value)}'>${label(name, option)}</button>`).join("") +
            `</div></div>`,
        )
        .join("") +
      ([["ink", inks, "ink"], ["paper", papers, "paper"]] as const)
        .map(
          ([name, list, area]) =>
            `<div class="set-row"><div class="set-name">${t(`settings.${name}.label`)}</div><div class="seg swatches" role="radiogroup" aria-label="${t(`settings.${name}.label`)}" data-name="${name}">` +
            list.map((o, i) => `<button type="button" role="radio" data-value="${i}" title="${swatch(area, o.key)}" aria-label="${swatch(area, o.key)}" style="--swatch:${o.color}"></button>`).join("") +
            `</div></div>`,
        )
        .join("") +
      `<button type="button" class="btn set-reset">${t("settings.reset")}</button>`;
    sync();
  };
  const sync = () => {
    panel.querySelector<HTMLButtonElement>(".set-reset")!.disabled = settings.isDefault();
    for (const group of panel.querySelectorAll<HTMLElement>(".seg")) {
      const name = group.dataset.name;
      if (!isSetting(name)) continue;
      for (const b of group.querySelectorAll("button")) {
        const value: unknown = JSON.parse(b.dataset.value ?? "null");
        b.setAttribute("aria-checked", String(value === settings.get()[name]));
      }
      // with no guide lines there is only one finished crest to choose
      if (name === "finish") group.parentElement!.hidden = !settings.get().guides;
    }
  };
  panel.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest(".set-reset")) {
      settings.reset();
      sync();
      return;
    }
    const b = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[role=radio]") : null;
    const name = b?.parentElement?.dataset.name;
    if (!isSetting(name) || b?.dataset.value === undefined) return;
    settings.set(name, JSON.parse(b.dataset.value));
    sync();
  });
  const toggle = (open: boolean) => {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    toggle(panel.hidden);
  });
  document.addEventListener("pointerdown", (event) => !panel.hidden && event.target instanceof Node && !panel.contains(event.target) && !button.contains(event.target) && toggle(false));
  document.addEventListener("keydown", (event) => event.key === "Escape" && toggle(false));
  onLang(build);
  toggle(false);
  build();
}

// ---------- the sign-in placeholder ----------

export function mountSignIn(button: HTMLElement, dialog: HTMLDialogElement) {
  const build = () =>
    (dialog.innerHTML = `<form method="dialog" class="signin">
    <h2>${t("chrome.signIn")}</h2>
    <p>${t("signin.soon")}</p>
    <p>${t("signin.local")}</p>
    <button class="btn">${t("chrome.close")}</button></form>`);
  onLang(build);
  build();
  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
}

// ---------- the directory: a museum sign board, a list, and a search ----------

/** `halls()` gives the wings that are not chapters: { id, mark, name, note, tags: [{ go, html }] }. A row's `data-go` is where it leads. */
interface FinderTag { go: string; html: string; key?: string }
interface FinderHall { id: string; mark: string; name: string; note: string; tags: FinderTag[] }
interface FinderOptions {
  halls?: () => FinderHall[];
  planLink?: () => string;
  galleryTags: (chapter: NumberedChapter) => FinderTag[];
  onSearch: (query: string | null, submit: boolean) => void;
  onGo: (destination: string) => void;
}

export function mountFinder(dialog: HTMLDialogElement, cat: Catalogue, { halls = () => [], planLink, galleryTags, onSearch, onGo }: FinderOptions) {
  let view = prefs.get("finder") === "list" ? "list" : "sign";
  let chapter = cat.chapters[0]!.id, query = "", here: string | null = null;
  dialog.innerHTML = `<div class="finder">
    <header class="finder-head">
      <h2><b></b></h2>
      <form class="finder-form" role="search" action="/search">
        <input type="search" class="finder-search" name="q" autocomplete="off" />
        <button type="submit" class="btn"></button>
      </form>
      <div class="views" role="group">
        <button type="button" data-view="sign"></button><button type="button" data-view="list"></button>
      </div>
      <div class="finder-links">
        <a class="finder-plan" href="/building"></a>
        <a class="finder-today" href="/today"></a>
      </div>
      <button type="button" class="finder-close">×</button>
    </header>
    <nav class="chips"></nav>
    <p class="finder-lead"></p>
    <div class="register"></div>
  </div>`;
  const chips = dialog.querySelector<HTMLElement>(".chips")!;
  const lead = dialog.querySelector<HTMLParagraphElement>(".finder-lead")!;
  const register = dialog.querySelector<HTMLDivElement>(".register")!;
  const search = dialog.querySelector<HTMLInputElement>(".finder-search")!;
  const form = search.form!;
  const words = () => {
    dialog.querySelector<HTMLElement>("h2 b")!.textContent = t("chrome.directory");
    search.placeholder = t("finder.search");
    search.setAttribute("aria-label", t("finder.searchLabel"));
    const go = form.querySelector("button")!;
    go.innerHTML = `<span class="wide">${esc(t("finder.searchLabel"))}</span><span class="narrow">${esc(t("finder.go"))}</span>`;
    go.setAttribute("aria-label", t("finder.searchLabel"));
    const views = dialog.querySelector<HTMLDivElement>(".views")!;
    views.setAttribute("aria-label", t("finder.view"));
    views.querySelector("[data-view=sign]")!.textContent = t("finder.sign");
    views.querySelector("[data-view=list]")!.textContent = t("finder.list");
    dialog.querySelector<HTMLAnchorElement>(".finder-plan")!.textContent = t("building.title");
    const today = dialog.querySelector<HTMLAnchorElement>(".finder-today")!;
    today.textContent = t("today.page");
    today.href = addressOf("/today");
    const close = dialog.querySelector<HTMLButtonElement>(".finder-close")!;
    close.setAttribute("aria-label", t("chrome.close"));
    close.title = t("chrome.close");
    chips.setAttribute("aria-label", t("finder.wings"));
  };
  const range = (c: NumberedChapter) => {
    const groups: [number, number][] = [];
    for (const no of c.families.map((f) => f.no).sort((a, b) => a - b)) {
      const last = groups.at(-1);
      if (last && no === last[1] + 1) last[1] = no;
      else groups.push([no, no]);
    }
    return groups.map(([first, last]) => first === last ? pad(first) : `${pad(first)}–${pad(last)}`).join(", ");
  };
  const row = (go: string, inner: string, cls = "") => `<div class="row${cls}" role="button" tabindex="0" data-go="${go}">${inner}</div>`;
  const desc = (text: string) => (text ? `<span class="desc">${esc(text)}</span>` : "");
  const crestRow = (id: string) => {
    const n = cat.name(id);
    const f = cat.family[cat.familyOf[id]!]!;
    return row(`${f.id}/${id}`, `${mark(id)}<span class="row-ja" lang="ja">${ruby(n.ja, n.reading)}</span><span class="row-en">${esc(n.desc)}</span><span class="row-n"><i>${pad(f.no)}</i> <span lang="ja">${ruby(f.ja, f.reading)}</span></span>`);
  };
  const crestList = (ids: string[]) => {
    register.className = "register crests";
    register.innerHTML = ids.map(crestRow).join("");
  };
  const hall = (h: FinderHall) =>
    `<section class="wing wing-hall"><header><b lang="ja">${h.mark}</b><span class="nm">${h.name}</span><small>${h.note}</small></header><div class="wing-rooms">` +
    h.tags.map((tag) => row(tag.go, tag.html, (tag.key ?? tag.go) === here ? " tag here" : " tag")).join("") +
    `</div></section>`;
  const render = () => {
    for (const b of dialog.querySelectorAll<HTMLButtonElement>("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === view && !query));
    dialog.querySelector<HTMLAnchorElement>(".finder-plan")!.href = planLink?.() ?? "/building";
    const listing = view === "list" && !query;
    const wings = halls();
    chips.hidden = !listing;
    chips.innerHTML = !listing
      ? ""
      : cat.chapters.map((c) => `<button type="button" class="chip" data-chapter="${c.id}" aria-pressed="${c.id === chapter}"><b>${c.no}</b><span class="nm">${esc(cat.chapterName(c))}</span></button>`).join("") +
        wings.map((h) => `<button type="button" class="chip" data-chapter="${h.id}" aria-pressed="${h.id === chapter}"><b lang="ja">${h.mark}</b><span class="nm">${h.name}</span></button>`).join("");
    const aHall = wings.find((h) => h.id === chapter);
    if (query) {
      const hits = crestHits(cat, query);
      lead.textContent = t("finder.found", { n: hits.length });
      crestList(hits.slice(0, 90));
    } else if (view === "sign") {
      lead.innerHTML = `<span class="legend"><i class="dot"></i>${t("finder.here")}</span>${t("finder.choose")}`;
      register.className = "register board";
      register.innerHTML =
        cat.chapters
          .map(
            (c) =>
              `<section class="wing"><header><b>${c.no}</b><span class="nm">${esc(cat.chapterName(c))}</span><small>${range(c)}</small></header><div class="wing-rooms">` +
              galleryTags(c).map((tag) => row(tag.go, tag.html, tag.key === here ? " tag floor-tag here" : " tag floor-tag")).join("") +
              `</div></section>`,
          )
          .join("") +
        wings.map(hall).join("") +
        `<section class="wing wing-hall"><header><b lang="ja">${MARKS.book}</b><span class="nm">${t("finder.book")}</span></header><div class="wing-rooms">${row("book", `<i>${book.list().length}</i>${t("finder.openBook")}`, " tag")}</div></section>`;
    } else if (aHall) {
      lead.textContent = aHall.name;
      register.className = "register board";
      register.innerHTML = hall(aHall);
    } else {
      const c = cat.chapter[chapter]!;
      const total = c.families.reduce((sum, f) => sum + f.crests.length, 0);
      lead.textContent = t("finder.wing", { no: c.no, name: cat.chapterName(c), range: range(c), total });
      register.className = "register";
      register.innerHTML = c.families.map((f) => row(f.id, `${mark(f.base)}<span class="row-ja" lang="ja">${ruby(f.ja, f.reading)}</span><span class="row-en">${esc(cat.familyDesc(f))}</span><span class="row-n"><i>${pad(f.no)}</i></span>`)).join("");
    }
    register.scrollTop = 0;
    fillMarks(register);
    register.querySelector(".here")?.scrollIntoView({ block: "center" });
  };
  chips.addEventListener("click", (event) => {
    const chip = event.target instanceof Element ? event.target.closest<HTMLButtonElement>(".chip") : null;
    if (!chip?.dataset.chapter) return;
    chapter = chip.dataset.chapter;
    render();
  });
  dialog.querySelector<HTMLDivElement>(".views")!.addEventListener("click", (event) => {
    const b = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-view]") : null;
    if (b?.dataset.view !== "sign" && b?.dataset.view !== "list") return;
    view = b.dataset.view;
    prefs.set("finder", view);
    query = search.value = "";
    onSearch(null, false);
    render();
  });
  search.addEventListener("input", () => {
    query = search.value.trim();
    onSearch(search.value, false);
    render();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    onSearch(search.value, true);
  });
  search.addEventListener("focus", () => prepareSearch(() => query && render()), { once: true });
  // a click, a double click or Enter anywhere on a row goes there
  const choose = (event: Event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>(".row") : null;
    if (!target?.dataset.go || (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    if (!dialog.open) return;
    dialog.close();
    onGo(target.dataset.go);
  };
  for (const type of ["click", "dblclick", "keydown"]) register.addEventListener(type, choose);
  dialog.querySelector<HTMLButtonElement>(".finder-close")!.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
  words();
  onLang(() => {
    words();
    if (dialog.open) render();
  });
  return {
    /** `at` is the `go` of the room the visitor stands in; `chapterId` the wing to show in the list. */
    open(at?: string | null, chapterId?: string | null, text = "") {
      here = at ?? null;
      if (chapterId) chapter = chapterId;
      search.value = text;
      query = text.trim();
      if (!dialog.open) dialog.showModal();
      render();
      if (query) prepareSearch(() => query && dialog.open && render());
    },
  };
}

// ---------- a camera for a world built from CSS 3D transforms ----------

/** Sizes and places a flat piece of the world: its centre at x, y, z, turned by ry then rx (degrees). */
export interface Placement {
  x?: number;
  y?: number;
  z?: number;
  ry?: number;
  rx?: number;
  w?: number;
  h?: number;
}

export function place<T extends HTMLElement>(node: T, { x = 0, y = 0, z = 0, ry = 0, rx = 0, w, h }: Placement) {
  const s = node.style;
  if (w != null) {
    s.width = w + "px";
    s.marginLeft = -w / 2 + "px";
  }
  if (h != null) {
    s.height = h + "px";
    s.marginTop = -h / 2 + "px";
  }
  s.transform = `translate3d(${x}px,${y}px,${z}px) rotateY(${ry}deg) rotateX(${rx}deg)`;
  return node;
}

export interface CameraPosition {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}
interface CameraOptions {
  rate?: number;
  onFrame?: (position: CameraPosition) => void;
  onSettle?: (position: CameraPosition) => void;
}

export class Camera {
  declare view: HTMLElement;
  declare rig: HTMLElement;
  declare rate: number;
  declare onFrame?: CameraOptions["onFrame"];
  declare onSettle?: CameraOptions["onSettle"];
  declare now: CameraPosition;
  declare to: CameraPosition;
  declare settled: boolean;
  declare w: number;
  declare h: number;
  declare p: number;

  /** `view` has the perspective; `rig` holds the world. The camera looks down -z at yaw 0; a positive yaw turns right, a positive pitch looks up. */
  constructor(view: HTMLElement, rig: HTMLElement, { rate = 4.5, onFrame, onSettle }: CameraOptions = {}) {
    Object.assign(this, { view, rig, rate, onFrame, onSettle });
    this.now = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    this.to = { ...this.now };
    this.settled = true;
    addEventListener("resize", () => this.resize());
    this.resize();
  }
  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    this.p = (Math.sqrt(this.w * this.h) * 0.5) / Math.tan((32 * Math.PI) / 180);
    this.view.style.perspective = this.p + "px";
    this.apply();
  }
  apply() {
    const n = this.now;
    this.rig.style.transform = `translateZ(${this.p}px) rotateX(${n.pitch}deg) rotateY(${n.yaw}deg) translate3d(${-n.x}px,${-n.y}px,${-n.z}px)`;
    this.onFrame?.(n);
  }
  go(target: Partial<CameraPosition>, instant = false) {
    Object.assign(this.to, target);
    if (instant || reduced.matches) {
      Object.assign(this.now, this.to);
      this.apply();
      this.settled = true;
      this.onSettle?.(this.now);
      return;
    }
    if (!this.settled) return;
    this.settled = false;
    let last = performance.now();
    const frame = (time: number) => {
      const k = 1 - Math.exp((-Math.min(time - last, 60) / 1000) * this.rate);
      last = time;
      let far = 0;
      for (const key of ["x", "y", "z", "yaw", "pitch"] as const) {
        const d = this.to[key] - this.now[key];
        this.now[key] += d * k;
        far = Math.max(far, Math.abs(d) * (key === "yaw" || key === "pitch" ? 8 : 1));
      }
      if (far < 1.2) {
        Object.assign(this.now, this.to);
        this.settled = true;
      }
      this.apply();
      if (this.settled) this.onSettle?.(this.now);
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
