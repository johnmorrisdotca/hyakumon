// Shared by the three concepts: the crest package, the catalogue, the settings, the favourites, the index and the camera.
// Everything runs in the browser; the only network requests are the package's own files on the CDN.
import { animatedSvg, staticSvg, stepTimes, durationOf, stepCaption } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@0.37.0/dist/animate.js";
import { crestSteps } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@0.37.0/dist/load.js";

import type { CatalogueData } from "../prototype-data.js";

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
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

// ---------- catalogue ----------

const isRecord = (data: unknown): data is Record<string, unknown> => typeof data === "object" && data !== null && !Array.isArray(data);
const isChapter = (entry: unknown) => isRecord(entry) && typeof entry.id === "string" && typeof entry.ja === "string" && typeof entry.en === "string";
const isId = (id: unknown): id is string => typeof id === "string";

function isCatalogue(data: unknown): data is CatalogueData {
  return isRecord(data) && typeof data.version === "string" &&
    Array.isArray(data.chapters) && data.chapters.every(isChapter) &&
    Array.isArray(data.families) && data.families.every((family: unknown) =>
      isRecord(family) && isChapter(family) && typeof family.chapter === "string" &&
      typeof family.reading === "string" && typeof family.base === "string" &&
      Array.isArray(family.crests) && family.crests.every(isId)) &&
    isRecord(data.crests) && Object.values(data.crests).every((crest) =>
      Array.isArray(crest) && isId(crest[0]) && isId(crest[1]) && isId(crest[2]) && typeof crest[3] === "number");
}

export async function loadCatalogue() {
  const cat: unknown = await (await fetch("./catalogue.json")).json();
  if (!isCatalogue(cat)) throw new Error("Invalid crest catalogue");
  const families = cat.families.map((f, i) => Object.assign(f, { no: i + 1 }));
  const chapters = cat.chapters.map((c, i) => Object.assign(c, { no: i + 1, families: families.filter((f) => f.chapter === c.id) }));
  const family = Object.fromEntries(families.map((f) => [f.id, f]));
  const chapter = Object.fromEntries(chapters.map((c) => [c.id, c]));
  const familyOf: Record<string, string> = {};
  for (const f of families) for (const id of f.crests) familyOf[id] = f.id;
  const name = (id: string) => {
    const [en, ja, reading] = cat.crests[id] ?? [id, id, ""];
    return { en, ja, reading };
  };
  const next = (familyId: string, step: number) => families[(family[familyId]!.no - 1 + step + families.length) % families.length]!;
  return { ...cat, families, chapters, family, chapter, familyOf, name, next };
}

export type Catalogue = Awaited<ReturnType<typeof loadCatalogue>>;

export const readHash = (cat: Catalogue) => {
  const [family, crest] = decodeURIComponent(location.hash.slice(1)).split("/");
  if (!family || !cat.family[family]) return null;
  return { family, crest: crest && cat.family[family]?.crests.includes(crest) ? crest : null };
};
export const writeHash = (family: string, crest?: string | null) => history.replaceState(null, "", "#" + family + (crest ? "/" + crest : ""));

// ---------- small stores (this browser only, until there is an account) ----------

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
const savedFavourites = store("hyakumon.favourites");
const favSet = new Set(Array.isArray(savedFavourites) ? savedFavourites.filter(isId) : []);
const favListeners = new Set<(id: string) => void>();
export const favourites = {
  has: (id: string) => favSet.has(id),
  list: () => [...favSet],
  toggle(id: string) {
    favSet.has(id) ? favSet.delete(id) : favSet.add(id);
    save("hyakumon.favourites", [...favSet]);
    for (const fn of favListeners) fn(id);
  },
  on: (fn: (id: string) => void) => favListeners.add(fn),
};

export function favButton(id: string) {
  const button = el(`<button class="fav" type="button"><span class="fav-mark" aria-hidden="true"></span></button>`);
  const sync = () => {
    const on = favourites.has(id);
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", on ? "Remove from favourites お気に入りから外す" : "Add to favourites お気に入りに追加");
    button.title = button.getAttribute("aria-label") ?? "";
  };
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    favourites.toggle(id);
  });
  favourites.on((changed) => changed === id && button.isConnected && sync());
  sync();
  return button;
}

// ---------- one crest, still or drawing itself ----------

const constructions = new Map<string, ReturnType<typeof crestSteps>>();
export const construction = (id: string) => {
  if (!constructions.has(id)) constructions.set(id, crestSteps(id).catch(() => null));
  return constructions.get(id);
};

let drawings = 0;

interface Caption { i: number; n: number; en: string; ja: string }
export class Player {
  declare host: HTMLElement;
  declare id: string;
  declare settings: { get: () => SettingsValues };
  declare onCaption?: (caption: Caption | null) => void;
  declare onEnd?: () => void;
  declare token: number;
  declare state: "empty" | "still" | "playing";
  declare clock?: number;
  declare again?: number;

  constructor(host: HTMLElement, id: string, settings: Player["settings"], onCaption?: Player["onCaption"]) {
    Object.assign(this, { host, id, settings, onCaption, token: 0, state: "empty" });
  }
  halt() {
    this.token++;
    clearInterval(this.clock);
    clearTimeout(this.again);
  }
  blank() {
    this.halt();
    this.host.innerHTML = "";
    this.state = "empty";
  }
  async still() {
    const token = ++this.token;
    const c = await construction(this.id);
    if (token !== this.token || !c) return;
    this.halt();
    this.host.innerHTML = staticSvg(c);
    this.state = "still";
  }
  async play() {
    this.halt();
    const token = this.token;
    const c = await construction(this.id);
    if (token !== this.token || !c) return;
    const s = this.settings.get();
    if (reduced.matches || !c.steps?.length) {
      this.host.innerHTML = staticSvg(c);
      this.state = "still";
      this.onCaption?.(null);
      this.onEnd?.();
      return;
    }
    const source = s.pen ? { ...c, inkDraw: true } : c;
    // `widths: false` in the settings leaves out the compass-width numbers, for a drawing shown small or as a title piece
    this.host.innerHTML = animatedSvg(source, { speed: s.speed, guides: s.guides, inkDraw: s.pen, id: "hk" + ++drawings, ...(s.widths === false ? { widths: false } : {}) });
    this.state = "playing";
    const times = stepTimes(source);
    const total = durationOf(source);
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
        if (s.loop) this.again = setTimeout(() => token === this.token && this.play(), 2400);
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

// ---------- the settings popover ----------

export interface Swatch { en: string; ja: string; color: string }
export function mountSettings(button: HTMLElement, panel: HTMLElement, settings: Settings, { inks, papers }: { inks: Swatch[]; papers: Swatch[] }) {
  const rows: [Setting, string, string, [SettingValue, string, string][]][] = [
    ["speed", "Speed", "速さ", [[0.5, "Slow", "ゆっくり"], [1, "Normal", "ふつう"], [2, "Fast", "速い"]]],
    ["guides", "Guide lines", "下書きの線", [[true, "Show", "見せる"], [false, "Hide", "かくす"]]],
    ["pen", "Pen follows the lines", "ペンで線をなぞる", [[false, "Off", "オフ"], [true, "On", "オン"]]],
    ["captions", "Step notes", "手順の説明", [["off", "Off", "なし"], ["en", "English", "英語"], ["ja", "Japanese", "日本語"], ["both", "Both", "両方"]]],
    ["trigger", "Start drawing", "描きはじめ", [["faced", "When I face it", "正面に来たら"], ["click", "When I click", "クリックしたら"]]],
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
    <p>${bi("For now, your favourites are kept in this browser only.", "いまは、お気に入りはこのブラウザだけに保存されます。")}</p>
    <button class="btn">${bi("Close", "閉じる")}</button></form>`;
  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
}

// ---------- the index: chapters in a row, families as a register, a search ----------

export function mountFinder(dialog: HTMLDialogElement, cat: Catalogue, { title, roomWord, onGo }:
  { title: string; roomWord: { en: string; ja: string }; onGo: (family: string, crest: string | null) => void }) {
  let chapter = cat.chapters[0]!.id;
  let query = "";
  dialog.innerHTML = `<div class="finder">
    <header class="finder-head">
      <h2>${title}</h2>
      <input type="search" class="finder-search" placeholder="Search: name, reading, romaji　名前・よみ・ローマ字" aria-label="Search crests 紋をさがす" />
      <button type="button" class="finder-close" aria-label="Close 閉じる">×</button>
    </header>
    <nav class="chips" aria-label="Chapters 章"></nav>
    <p class="finder-lead"></p>
    <div class="register"></div>
  </div>`;
  const chips = dialog.querySelector<HTMLElement>(".chips")!;
  const lead = dialog.querySelector<HTMLParagraphElement>(".finder-lead")!;
  const register = dialog.querySelector<HTMLDivElement>(".register")!;
  const search = dialog.querySelector<HTMLInputElement>(".finder-search")!;
  const mark = (id: string) => `<img class="mark" src="${CDN}svg/${id}.svg" alt="" loading="lazy" width="34" height="34" />`;
  const crestRow = (id: string) => {
    const n = cat.name(id);
    const f = cat.family[cat.familyOf[id]!]!;
    return `<button type="button" class="row" data-family="${f.id}" data-crest="${id}">${mark(id)}<span class="row-ja" lang="ja">${esc(n.ja)}<small>${esc(n.reading)}</small></span><span class="row-en">${esc(n.en)}</span><span class="row-n" lang="ja">${esc(f.ja)}</span></button>`;
  };
  const render = () => {
    chips.innerHTML =
      cat.chapters
        .map((c) => `<button type="button" class="chip" data-chapter="${c.id}" aria-pressed="${!query && c.id === chapter}"><b>${String(c.no).padStart(2, "0")}</b><span class="ja" lang="ja">${c.ja}</span><span class="en">${c.en}</span><i>${c.families.length}</i></button>`)
        .join("") + `<button type="button" class="chip chip-fav" data-chapter="favourites" aria-pressed="${!query && chapter === "favourites"}"><b>♡</b><span class="ja" lang="ja">お気に入り</span><span class="en">Favourites</span><i>${favourites.list().length}</i></button>` + `<button type="button" class="chip chip-soon" data-chapter="samurai" aria-pressed="${!query && chapter === "samurai"}"><b>侍</b><span class="ja" lang="ja">侍の間</span><span class="en">Hall of Samurai · later</span></button>`;
    if (query) {
      const q = query.toLowerCase().replace(/[\s-]+/g, "");
      const hits = Object.keys(cat.crests).filter((id) => {
        const [en, ja, reading] = cat.crests[id]!;
        return [id, en, ja, reading, cat.family[cat.familyOf[id]!]!.en].some((s) => s.toLowerCase().replace(/[\s-]+/g, "").includes(q));
      });
      lead.innerHTML = bi(`${hits.length} crests found`, `${hits.length}件`);
      register.className = "register crests";
      register.innerHTML = hits.slice(0, 90).map(crestRow).join("");
    } else if (chapter === "samurai") {
      lead.innerHTML = bi("Coming later: a hall for the crests of famous samurai families.", "準備中：有名な武家の家紋を集めた広間です。");
      register.className = "register crests";
      register.innerHTML = "";
    } else if (chapter === "favourites") {
      const list = favourites.list().filter((id) => cat.crests[id]);
      lead.innerHTML = list.length
        ? bi("Kept in this browser. Sign in, when it arrives, will keep them everywhere.", "このブラウザに保存しています。ログインができるようになると、どこでも見られます。")
        : bi("Nothing saved yet. Mark a crest you like while you walk.", "まだありません。歩きながら、気に入った紋に印をつけてください。");
      register.className = "register crests";
      register.innerHTML = list.map(crestRow).join("");
    } else {
      const c = cat.chapter[chapter]!;
      const total = c.families.reduce((sum, f) => sum + f.crests.length, 0);
      lead.innerHTML = bi(`${c.en}: ${c.families.length} ${roomWord.en}, ${total} crests`, `${c.ja}：${c.families.length}${roomWord.ja}、${total}種`);
      register.className = "register";
      register.innerHTML = c.families
        .map((f) => `<button type="button" class="row" data-family="${f.id}">${mark(f.base)}<span class="row-ja" lang="ja">${esc(f.ja)}<small>${esc(f.reading)}</small></span><span class="row-en">${esc(f.en)}</span><span class="row-n">${f.crests.length}</span></button>`)
        .join("");
    }
    register.scrollTop = 0;
  };
  chips.addEventListener("click", (event) => {
    const chip = event.target instanceof Element ? event.target.closest<HTMLButtonElement>(".chip") : null;
    if (!chip?.dataset.chapter) return;
    chapter = chip.dataset.chapter;
    query = search.value = "";
    render();
  });
  search.addEventListener("input", () => {
    query = search.value.trim();
    render();
  });
  register.addEventListener("click", (event) => {
    const row = event.target instanceof Element ? event.target.closest<HTMLButtonElement>(".row") : null;
    if (!row?.dataset.family) return;
    dialog.close();
    onGo(row.dataset.family, row.dataset.crest ?? null);
  });
  dialog.querySelector(".finder-close")!.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
  return {
    open(chapterId?: string | null) {
      if (chapterId) chapter = chapterId;
      query = search.value = "";
      render();
      dialog.showModal();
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
  half?: number | ((width: number) => number);
  onFrame?: (position: Position) => void;
  onSettle?: (position: Position) => void;
}

export class Camera {
  declare view: HTMLElement;
  declare rig: HTMLElement;
  declare rate: number;
  declare half: number | ((width: number) => number);
  declare onFrame?: CameraOptions["onFrame"];
  declare onSettle?: CameraOptions["onSettle"];
  declare now: Position;
  declare to: Position;
  declare settled: boolean;
  declare w: number;
  declare h: number;
  declare p: number;

  /** `view` has the perspective; `rig` holds the world. The camera looks down -z at yaw 0, and a positive yaw turns right. */
  constructor(view: HTMLElement, rig: HTMLElement, { rate = 4.5, half = 32, onFrame, onSettle }: CameraOptions = {}) {
    Object.assign(this, { view, rig, rate, half, onFrame, onSettle });
    this.now = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    this.to = { ...this.now };
    this.settled = true;
    addEventListener("resize", () => this.resize());
    this.resize();
  }
  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    // `half` is half the angle of view, in degrees, or a function of the width that gives it
    const half = typeof this.half === "function" ? this.half(this.w) : this.half;
    this.p = (Math.sqrt(this.w * this.h) * 0.5) / Math.tan((half * Math.PI) / 180);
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
