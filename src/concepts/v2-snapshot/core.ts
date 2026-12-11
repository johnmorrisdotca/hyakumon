// The parts under the gallery: the crest package, the catalogue, settings, likes, the directory and the camera.
// Everything runs in the browser. Nothing is fetched and no remote image is used: the only requests are
// module imports of the package's own files from the CDN, so the page also works inside a sandboxed frame.
import { animatedSvg, staticSvg, stepTimes, durationOf, stepCaption } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@0.37.0/dist/animate.js";
import { crestSteps } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@0.37.0/dist/load.js";
import catalogue from "./catalogue.js";

export const CDN = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@0.37.0/dist/";
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export const bi = (en: string, ja: string) => `<span class="en">${en}</span> <span class="ja" lang="ja">${ja}</span>`;
export const el = (html: string): HTMLElement => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  const node = t.content.firstElementChild;
  if (!(node instanceof HTMLElement)) throw new TypeError("Expected an HTML element");
  return node;
};
export const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

export const pad = (n: string | number, width = 3) => String(n).padStart(width, "0");

// ---------- catalogue ----------

export function loadCatalogue() {
  const families = catalogue.families.map((f, i) => Object.assign(f, { no: i + 1 }));
  const chapters = catalogue.chapters.map((c, i) => Object.assign(c, { no: i + 1, families: families.filter((f) => f.chapter === c.id) }));
  const family = Object.fromEntries(families.map((f) => [f.id, f]));
  const chapter = Object.fromEntries(chapters.map((c) => [c.id, c]));
  const familyOf: Record<string, string> = {};
  for (const f of families) for (const id of f.crests) familyOf[id] = f.id;
  const name = (id: string) => {
    const [en, ja, reading] = catalogue.crests[id] ?? [id, id, ""];
    return { en, ja, reading };
  };
  return { ...catalogue, families, chapters, family, chapter, familyOf, name };
}

export type Catalogue = ReturnType<typeof loadCatalogue>;

export const writeHash = (path: string) => {
  try {
    history.replaceState(null, "", "#" + path);
  } catch {
    /* a sandboxed frame may refuse: the address is only a convenience */
  }
};

// ---------- small stores (this browser only, until there is an account) ----------

const isRecord = (data: unknown): data is Record<string, unknown> => typeof data === "object" && data !== null && !Array.isArray(data);

const store = (key: string): unknown => {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? null : JSON.parse(saved);
  } catch {
    return null;
  }
};
const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private window: nothing is kept */
  }
};

const DEFAULTS = { speed: 1, guides: true, captions: "both", trigger: "faced", loop: false, pen: false, ink: 0, paper: 0 };

type Setting = keyof typeof DEFAULTS;
type SettingsValues = typeof DEFAULTS & { widths?: boolean };
type SettingValue = SettingsValues[Setting];
const isSetting = (name: string | undefined): name is Setting => name !== undefined && Object.hasOwn(DEFAULTS, name);
const matches = <K extends Setting>(name: K, value: unknown): value is SettingsValues[K] => typeof value === typeof DEFAULTS[name];
export function createSettings(key: string) {
  const saved = store(key);
  const values: SettingsValues = { ...DEFAULTS };
  const restore = <K extends Setting>(name: K) => {
    const value = isRecord(saved) ? saved[name] : undefined;
    if (matches(name, value)) values[name] = value;
  };
  for (const name of Object.keys(DEFAULTS)) if (isSetting(name)) restore(name);
  const listeners = new Set<(name: Setting, value: SettingValue) => void>();
  return {
    get: () => values,
    set<K extends Setting>(name: K, value: unknown) {
      if (!matches(name, value)) return;
      values[name] = value;
      save(key, values);
      for (const fn of listeners) fn(name, value);
    },
    on: (fn: (name: Setting, value: SettingValue) => void) => listeners.add(fn),
  };
}

export type Settings = ReturnType<typeof createSettings>;

// ---------- likes ----------
// A like is a public bump, for later. A visitor's own likes are kept in this browser. There is no count yet, and none is invented.
// WHEN THERE IS A BACKEND, these two functions are the only places that change:
//   readRoom(ids): ONE request for a gallery's crests when it is entered, filling `counts` (id -> number);
//   write(id, liked): ONE request when a heart is clicked. Nothing polls, and nothing else asks the server.

const savedLikes = store("hyakumon.likes");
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

const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5.5 15.6 3 12.4 3 8.9 3 6.3 5 4.5 7.3 4.5c1.9 0 3.6 1.1 4.7 3 1.1-1.9 2.8-3 4.7-3C19 4.5 21 6.3 21 8.9c0 3.5-2.5 6.7-9 11.6z"/></svg>`;

/** A quiet heart. Beside it, the count, only when a real one is known. */
export function likeButton(id: string) {
  const button = el(`<button class="like" type="button">${HEART}<span class="like-n" hidden></span></button>`);
  const sync = () => {
    const on = likes.has(id);
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", on ? "Liked. Take it back いいねを取り消す" : "Like いいね");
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
const savedBook = store(BOOK_KEY);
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

const RIBBON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17l-5-4.2-5 4.2z"/></svg>`;

/** A ribbon bookmark: keep this crest in your book. */
export function keepButton(id: string) {
  const button = el(`<button class="keep" type="button">${RIBBON}</button>`);
  const sync = () => {
    const on = book.has(id);
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", on ? "In your crest book. Take it out 紋帳から外す" : "Keep in your crest book 紋帳に入れる");
    button.title = button.getAttribute("aria-label") ?? "";
  };
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    book.toggle(id);
  });
  book.on((changed) => changed === id && button.isConnected && sync());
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

let drawings = 0;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

interface Caption { i: number; n: number; en: string; ja: string }
interface PlayerSettings extends SettingsValues {
  options?: import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@0.37.0/dist/animate.js").AnimateOptions;
  still?: Parameters<typeof staticSvg>[1];
}
export class Player {
  declare host: HTMLElement;
  declare id: string;
  declare settings: { get: () => PlayerSettings };
  declare onCaption?: (caption: Caption | null) => void;
  declare onEnd?: () => void;
  declare token: number;
  declare state: "empty" | "still" | "playing";
  declare clock?: number;
  declare again?: number;

  /** `settings.get()` may carry `options` (more options for the animation) and `still` (options for the finished drawing). */
  constructor(host: HTMLElement, id: string, settings: Player["settings"], onCaption?: Player["onCaption"]) {
    Object.assign(this, { host, id, settings, onCaption, token: 0, state: "empty" });
  }
  halt() {
    this.token++;
    clearInterval(this.clock);
    clearTimeout(this.again);
    this.host.style.transition = "";
    this.host.style.opacity = "";
  }
  async still() {
    const token = ++this.token;
    const c = await construction(this.id);
    if (token !== this.token || !c) return;
    this.halt();
    this.host.innerHTML = staticSvg(c, this.settings.get().still);
    this.state = "still";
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
      this.host.innerHTML = staticSvg(c, s.still);
      this.state = "still";
      this.onCaption?.(null);
      this.onEnd?.();
      return;
    }
    // what is on the paper fades away slowly before the page is drawn again
    if (this.host.firstChild) {
      this.host.style.transition = "opacity 0.9s ease";
      this.host.style.opacity = "0";
      await pause(900);
      if (token !== this.token) return;
      this.host.style.transition = "";
      this.host.style.opacity = "";
    }
    const source = s.pen ? { ...c, inkDraw: true } : c;
    const times = stepTimes(source);
    const total = durationOf(source);
    this.host.innerHTML = animatedSvg(source, { speed: s.speed, guides: s.guides, inkDraw: s.pen, id: "hk" + ++drawings, ...s.options });
    this.state = "playing";
    const began = performance.now();
    let last = -2;
    this.clock = setInterval(() => {
      const t = ((performance.now() - began) / 1000) * s.speed;
      let i = -1;
      while (i + 1 < times.length && times[i + 1]! <= t) i++;
      if (i !== last && i >= 0) {
        last = i;
        this.onCaption?.({ i: i + 1, n: times.length, en: stepCaption(source.steps[i]!, source, "en"), ja: stepCaption(source.steps[i]!, source, "ja") });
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
    (mode !== "ja" ? `<span class="cap-en">${esc(caption.en)}</span>` : "") +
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

// ---------- the settings popover ----------

export interface Swatch { en: string; ja: string; color: string }
export function mountSettings(button: HTMLElement, panel: HTMLElement, settings: Settings, { inks, papers }: { inks: Swatch[]; papers: Swatch[] }) {
  const rows: [Setting, string, string, [SettingValue, string, string][]][] = [
    ["speed", "Speed", "速さ", [[0.5, "Slow", "ゆっくり"], [1, "Normal", "ふつう"], [2, "Fast", "速い"]]],
    ["guides", "Guide lines", "補助線", [[true, "Show", "見せる"], [false, "Hide", "隠す"]]],
    ["pen", "Pen follows the lines", "ペンで線をなぞる", [[false, "Off", "オフ"], [true, "On", "オン"]]],
    ["captions", "Step notes", "手順の説明", [["off", "Off", "なし"], ["en", "English", "英語"], ["ja", "Japanese", "日本語"], ["both", "Both", "両方"]]],
    ["trigger", "Start drawing", "描きはじめ", [["faced", "When I face it", "正面に来たら"], ["click", "When I press ↻", "↻を押したら"]]],
    ["loop", "Repeat", "くり返し", [[false, "Off", "オフ"], [true, "On", "オン"]]],
  ];
  panel.innerHTML =
    `<h2>${bi("How crests draw", "描き方の設定")}</h2>` +
    rows
      .map(
        ([name, en, ja, options]) =>
          `<div class="set-row"><div class="set-name">${bi(en, ja)}</div><div class="seg" role="radiogroup" aria-label="${en} ${ja}" data-name="${name}">` +
          options.map(([value, oen, oja]) => `<button type="button" role="radio" data-value='${JSON.stringify(value)}'>${bi(oen, oja)}</button>`).join("") +
          `</div></div>`,
      )
      .join("") +
    ([["ink", "Ink", "墨の色", inks], ["paper", "Paper", "紙の色", papers]] as const)
      .map(
        ([name, en, ja, list]) =>
          `<div class="set-row"><div class="set-name">${bi(en, ja)}</div><div class="seg swatches" role="radiogroup" aria-label="${en} ${ja}" data-name="${name}">` +
          list.map((o, i) => `<button type="button" role="radio" data-value="${i}" title="${o.en} ${o.ja}" aria-label="${o.en} ${o.ja}" style="--swatch:${o.color}"></button>`).join("") +
          `</div></div>`,
      )
      .join("");
  const sync = () => {
    for (const group of panel.querySelectorAll<HTMLElement>(".seg")) {
      const name = group.dataset.name;
      if (!isSetting(name)) continue;
      for (const b of group.querySelectorAll("button")) b.setAttribute("aria-checked", String(JSON.parse(b.dataset.value ?? "null") === settings.get()[name]));
    }
  };
  panel.addEventListener("click", (event) => {
    const b = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[role=radio]") : null;
    const name = b?.parentElement?.dataset.name;
    if (!isSetting(name) || !b?.dataset.value) return;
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
  toggle(false);
  sync();
}

// ---------- the sign-in placeholder ----------

export function mountSignIn(button: HTMLElement, dialog: HTMLDialogElement) {
  dialog.innerHTML = `<form method="dialog" class="signin">
    <h2>${bi("Sign in", "ログイン")}</h2>
    <p>${bi("Sign-in is coming soon.", "ログインは準備中です。")}</p>
    <p>${bi("For now, your crest book and your likes are kept in this browser only.", "いまは、紋帳といいねは、このブラウザだけに保存されます。")}</p>
    <button class="btn">${bi("Close", "閉じる")}</button></form>`;
  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
}

// ---------- the directory: a museum sign board, a list, and a search ----------

/** `halls` are the wings that are not chapters: { id, mark, ja, en, note, tags: [{ go, html }] }. A row's `data-go` is where it leads. */
interface Hall { id: string; mark: string; ja: string; en: string; note: string; tags: { go: string; html: string }[] }
export function mountFinder(dialog: HTMLDialogElement, cat: Catalogue, { halls = [], onGo }: { halls?: Hall[]; onGo: (go: string) => void }) {
  let view = "sign", chapter = cat.chapters[0]!.id, query = "", here: string | null = null;
  dialog.innerHTML = `<div class="finder">
    <header class="finder-head">
      <h2><b lang="ja">館内案内</b><span>Directory</span></h2>
      <input type="search" class="finder-search" placeholder="Search: name, reading, romaji　名前・読み・ローマ字" aria-label="Search crests 紋をさがす" />
      <div class="views" role="group" aria-label="View 表示">
        <button type="button" data-view="sign">${bi("Sign", "案内板")}</button><button type="button" data-view="list">${bi("List", "一覧")}</button>
      </div>
      <button type="button" class="finder-close" aria-label="Close 閉じる">×</button>
    </header>
    <nav class="chips" aria-label="Wings 棟"></nav>
    <p class="finder-lead"></p>
    <div class="register"></div>
  </div>`;
  const chips = dialog.querySelector<HTMLElement>(".chips")!;
  const lead = dialog.querySelector(".finder-lead")!;
  const register = dialog.querySelector(".register")!;
  const search = dialog.querySelector<HTMLInputElement>(".finder-search")!;
  const range = (c: Catalogue["chapters"][number]) => `${pad(c.families[0]!.no)}–${pad(c.families.at(-1)!.no)}`;
  const row = (go: string, inner: string, cls = "") => `<div class="row${cls}" role="button" tabindex="0" data-go="${go}">${inner}</div>`;
  const crestRow = (id: string) => {
    const n = cat.name(id);
    const f = cat.family[cat.familyOf[id]!]!;
    return row(`${f.id}/${id}`, `${mark(id)}<span class="row-ja" lang="ja">${esc(n.ja)}<small>${esc(n.reading)}</small></span><span class="row-en">${esc(n.en)}</span><span class="row-n"><i>${pad(f.no)}</i> <span lang="ja">${esc(f.ja)}</span></span>`);
  };
  const crestList = (ids: string[]) => {
    register.className = "register crests";
    register.innerHTML = ids.map(crestRow).join("");
  };
  const hall = (h: Hall) =>
    `<section class="wing wing-hall"><header><b lang="ja">${h.mark}</b><span class="ja" lang="ja">${h.ja}</span><span class="en">${h.en}</span><small>${h.note}</small></header><div class="wing-rooms">` +
    h.tags.map((t) => row(t.go, t.html, t.go === here ? " tag here" : " tag")).join("") +
    `</div></section>`;
  const render = () => {
    for (const b of dialog.querySelectorAll<HTMLButtonElement>("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === view && !query));
    const listing = view === "list" && !query;
    chips.hidden = !listing;
    chips.innerHTML = !listing
      ? ""
      : cat.chapters.map((c) => `<button type="button" class="chip" data-chapter="${c.id}" aria-pressed="${c.id === chapter}"><b>${c.no}</b><span class="ja" lang="ja">${c.ja}</span><span class="en">${c.en}</span></button>`).join("") +
        halls.map((h) => `<button type="button" class="chip" data-chapter="${h.id}" aria-pressed="${h.id === chapter}"><b lang="ja">${h.mark}</b><span class="ja" lang="ja">${h.ja}</span><span class="en">${h.en}</span></button>`).join("");
    const aHall = halls.find((h) => h.id === chapter);
    if (query) {
      const q = query.toLowerCase().replace(/[\s-]+/g, "");
      const hits = Object.keys(cat.crests).filter((id) => {
        const [en, ja, reading] = cat.crests[id]!;
        return [id, en, ja, reading, cat.family[cat.familyOf[id]!]!.en].some((s) => s.toLowerCase().replace(/[\s-]+/g, "").includes(q));
      });
      lead.innerHTML = bi(`${hits.length} crests found`, `${hits.length}件`);
      crestList(hits.slice(0, 90));
    } else if (view === "sign") {
      lead.innerHTML = `<span class="legend"><i class="dot"></i>${bi("You are here", "現在地")}</span>${bi("Choose a gallery.", "行きたい展示室をえらんでください。")}`;
      register.className = "register board";
      register.innerHTML =
        cat.chapters
          .map(
            (c) =>
              `<section class="wing"><header><b>${c.no}</b><span class="ja" lang="ja">${c.ja}</span><span class="en">${c.en}</span><small>${range(c)}</small></header><div class="wing-rooms">` +
              c.families.map((f) => row(f.id, `<i>${pad(f.no)}</i><span lang="ja">${esc(f.ja)}</span><span class="en">${esc(f.en)}</span>`, f.id === here ? " tag here" : " tag")).join("") +
              `</div></section>`,
          )
          .join("") +
        halls.map(hall).join("") +
        `<section class="wing wing-hall"><header><b lang="ja">帳</b><span class="ja" lang="ja">紋帳</span><span class="en">Your crest book</span></header><div class="wing-rooms">${row("book", `<i>${book.list().length}</i>${bi("Open your book", "紋帳をひらく")}`, " tag")}</div></section>`;
    } else if (aHall) {
      lead.innerHTML = bi(aHall.en, aHall.ja);
      register.className = "register board";
      register.innerHTML = hall(aHall);
    } else {
      const c = cat.chapter[chapter]!;
      const total = c.families.reduce((sum, f) => sum + f.crests.length, 0);
      lead.innerHTML = bi(`Wing ${c.no}, ${c.en}: galleries ${range(c)}, ${total} crests`, `第${c.no}棟 ${c.ja}：展示室 ${range(c)}、${total}種`);
      register.className = "register";
      register.innerHTML = c.families.map((f) => row(f.id, `${mark(f.base)}<span class="row-ja" lang="ja">${esc(f.ja)}<small>${esc(f.reading)}</small></span><span class="row-en">${esc(f.en)}</span><span class="row-n"><i>${pad(f.no)}</i></span>`)).join("");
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
  dialog.querySelector(".views")!.addEventListener("click", (event) => {
    const b = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-view]") : null;
    if (!b?.dataset.view) return;
    view = b.dataset.view;
    query = search.value = "";
    render();
  });
  search.addEventListener("input", () => {
    query = search.value.trim();
    render();
  });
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
  dialog.querySelector(".finder-close")!.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
  return {
    /** `at` is the `go` of the room the visitor stands in; `chapterId` the wing to show in the list. */
    open(at?: string | null, chapterId?: string | null) {
      here = at ?? null;
      if (chapterId) chapter = chapterId;
      query = search.value = "";
      dialog.showModal();
      render();
    },
  };
}

// ---------- a camera for a world built from CSS 3D transforms ----------

/** Sizes and places a flat piece of the world: its centre at x, y, z, turned by ry then rx (degrees). */
export function place<T extends HTMLElement>(node: T, { x = 0, y = 0, z = 0, ry = 0, rx = 0, w, h }:
  { x?: number; y?: number; z?: number; ry?: number; rx?: number; w?: number; h?: number }) {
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

interface Position { x: number; y: number; z: number; yaw: number; pitch: number }
interface CameraOptions {
  rate?: number;
  onFrame?: (position: Position) => void;
  onSettle?: (position: Position) => void;
}

export class Camera {
  declare view: HTMLElement;
  declare rig: HTMLElement;
  declare rate: number;
  declare onFrame?: CameraOptions["onFrame"];
  declare onSettle?: CameraOptions["onSettle"];
  declare now: Position;
  declare to: Position;
  declare settled: boolean;
  declare w: number;
  declare h: number;
  declare p: number;

  /** `view` has the perspective; `rig` holds the world. The camera looks down -z at yaw 0, and a positive yaw turns right. */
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
  go(target: Partial<Position>, instant = false) {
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
