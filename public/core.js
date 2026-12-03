// The parts under the gallery: the crest package, the catalogue, settings, likes, the directory and the camera.
// Everything runs in the browser. Nothing is fetched and no remote image is used: the only requests are
// module imports of the package's own files from the CDN, so the page also works inside a sandboxed frame.
import { animatedSvg, staticSvg, stepSvg, stepTimes, durationOf, stepCaption } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.0.0/dist/animate.js";
import { crestSteps } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.0.0/dist/load.js";
import catalogue from "./catalogue.js";

export const CDN = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@1.0.0/dist/";
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export const bi = (en, ja) => `<span class="en">${en}</span> <span class="ja" lang="ja">${ja}</span>`;
export const el = (html) => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const pad = (n, width = 3) => String(n).padStart(width, "0");
export const thousands = (n) => Number(n).toLocaleString("en-US");
export const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
/** A crest's complexity as one quiet line: the score, its rank among all the crests when asked for, and a thin meter. */
export const complexity = (cat, id, { rank = true, bar = true } = {}) =>
  `<span class="cx"><span class="en">Complexity</span> <span class="ja" lang="ja">複雑さ</span> <b>${thousands(cat.score(id))}</b>` +
  (rank ? `<span class="cx-rank"><span class="en">${ordinal(cat.rank(id))} of ${cat.count}</span> <span class="ja" lang="ja">第${cat.rank(id)}位 / ${cat.count}</span></span>` : "") +
  (bar ? `<em style="--meter:${cat.meter(id)}%"></em>` : "") +
  `</span>`;
/** The same for a wall label: at rest only the thin meter and a tiny score; opened, one line that never wraps. */
export const complexityLine = (cat, id) =>
  `<span class="cx-line" title="Complexity 複雑さ"><em style="--meter:${cat.meter(id)}%"></em><i>${thousands(cat.score(id))}</i>` +
  `<span class="cx-full"><span class="en">Complexity</span> <span class="ja" lang="ja">複雑さ</span> <b>${thousands(cat.score(id))}</b> · ${cat.rank(id)} / ${cat.count}</span></span>`;

// ---------- catalogue ----------

export function loadCatalogue() {
  const cat = catalogue;
  cat.family = Object.fromEntries(cat.families.map((f, i) => [f.id, Object.assign(f, { no: i + 1 })]));
  cat.chapter = Object.fromEntries(cat.chapters.map((c, i) => [c.id, Object.assign(c, { no: i + 1, families: cat.families.filter((f) => f.chapter === c.id) })]));
  cat.familyOf = {};
  for (const f of cat.families) for (const id of f.crests) cat.familyOf[id] = f.id;
  // a crest's catalogue number is its `no` in the package manifest (1 to 914), kept as the fifth value of its entry
  cat.no = (id) => cat.crests[id]?.[4] ?? 0;
  // complexity: the package's score (an integer with no fixed top) and its meter (0 to 100); the rank is worked out here,
  // among all the crests, the most complex first
  cat.score = (id) => cat.crests[id]?.[5] ?? 0;
  cat.meter = (id) => cat.crests[id]?.[6] ?? 0;
  const ranked = Object.keys(cat.crests).sort((a, b) => cat.score(b) - cat.score(a));
  const ranks = {};
  ranked.forEach((id, i) => (ranks[id] = i > 0 && cat.score(ranked[i - 1]) === cat.score(id) ? ranks[ranked[i - 1]] : i + 1));
  cat.rank = (id) => ranks[id] ?? 0;
  cat.count = ranked.length;
  cat.name = (id) => {
    const [en, ja, reading] = cat.crests[id] ?? [id, id, ""];
    return { en, ja, reading };
  };
  return cat;
}

// ---------- the address bar ----------
// The page keeps one address of its own (a room's #room/crest, or the crest in the entrance sun). A view that shows
// one crest, such as the poster or focus mode, lays that crest's link over it, and when it leaves the page's own address is back.

export const crestPath = (id) => `/mon/${id}`;
export const crestUrl = (id) => `https://hyakumon.com${crestPath(id)}`;
let page = null;
const covers = [];
const apply = () => {
  const url = covers.length ? crestPath(covers.at(-1).id) : page;
  if (url == null) return;
  try {
    history.replaceState(null, "", url);
  } catch {
    /* a sandboxed frame may refuse: the address is only a convenience */
  }
};
export const writeHash = (path) => {
  page = `${location.pathname.startsWith("/mon/") ? "/" : location.pathname}${location.search}#${path}`;
  apply();
};
export const writeCrest = (id) => {
  page = crestPath(id);
  apply();
};
/** A view that shows one crest takes the address. Give the result back to `uncover` when the view closes, and to `recover` when it shows another crest. */
export const cover = (id) => {
  const held = { id };
  covers.push(held);
  apply();
  return held;
};
export const recover = (held, id) => {
  held.id = id;
  apply();
};
export const uncover = (held) => {
  const at = covers.indexOf(held);
  if (at >= 0) covers.splice(at, 1);
  apply();
};

/** Shares a crest's link: the share sheet where the device has one, otherwise the link goes on the clipboard. Resolves to "copied" when that happened, and never throws. */
export async function shareCrest(cat, id) {
  const n = cat.name(id), url = crestUrl(id);
  try {
    if (navigator.share) {
      await navigator.share({ title: `${n.ja} ${n.en}｜百紋 Hyakumon`, url });
      return "shared";
    }
  } catch (error) {
    if (error?.name === "AbortError") return "shared";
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

const store = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* a private window or a sandboxed frame: nothing is kept */
  }
};

const DEFAULTS = { speed: 1, guides: true, captions: "both", trigger: "faced", loop: false, pen: false, finish: "clean", ink: 0, paper: 0 };

export function createSettings(key) {
  const values = { ...DEFAULTS, ...store(key, {}) };
  const listeners = new Set();
  return {
    get: () => values,
    set(name, value) {
      values[name] = value;
      save(key, values);
      for (const fn of listeners) fn(name, value);
    },
    on: (fn) => listeners.add(fn),
  };
}

// ---------- likes ----------
// A like is a public bump, for later. A visitor's own likes are kept in this browser. There is no count yet, and none is invented.
// WHEN THERE IS A BACKEND, these two functions are the only places that change:
//   readRoom(ids): ONE request for a gallery's crests when it is entered, filling `counts` (id -> number);
//   write(id, liked): ONE request when a heart is clicked. Nothing polls, and nothing else asks the server.

const liked = new Set(store("hyakumon.likes", []));
const likeListeners = new Set();
export const likes = {
  counts: new Map(),
  has: (id) => liked.has(id),
  list: () => [...liked],
  on: (fn) => likeListeners.add(fn),
  async readRoom(ids) {
    // later: const rows = await (await fetch(`/api/likes?ids=${ids.join(",")}`)).json(); for (const [id, n] of rows) this.counts.set(id, n);
    void ids;
    for (const fn of likeListeners) fn(null);
  },
  async write(id, on) {
    // later: await fetch(`/api/likes/${id}`, { method: on ? "PUT" : "DELETE" });
    void id, on;
  },
  toggle(id) {
    const on = !liked.has(id);
    on ? liked.add(id) : liked.delete(id);
    save("hyakumon.likes", [...liked]);
    if (this.counts.has(id)) this.counts.set(id, Math.max(0, this.counts.get(id) + (on ? 1 : -1)));
    this.write(id, on);
    for (const fn of likeListeners) fn(id);
  },
};

const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5.5 15.6 3 12.4 3 8.9 3 6.3 5 4.5 7.3 4.5c1.9 0 3.6 1.1 4.7 3 1.1-1.9 2.8-3 4.7-3C19 4.5 21 6.3 21 8.9c0 3.5-2.5 6.7-9 11.6z"/></svg>`;

/** A quiet heart. Beside it, the count, only when a real one is known. */
export function likeButton(id) {
  const button = el(`<button class="like" type="button">${HEART}<span class="like-n" hidden></span></button>`);
  const sync = () => {
    const on = likes.has(id);
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", on ? "Liked. Take it back いいねを取り消す" : "Like いいね");
    button.title = button.getAttribute("aria-label");
    const n = button.querySelector(".like-n");
    n.hidden = !likes.counts.has(id);
    n.textContent = likes.counts.get(id) ?? "";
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
let entries = store(BOOK_KEY, []).filter((e) => e && typeof e.id === "string");
const bookListeners = new Set();
export const book = {
  has: (id) => entries.some((e) => e.id === id),
  list: () => entries.slice(),
  on: (fn) => bookListeners.add(fn),
  toggle(id) {
    const kept = !this.has(id);
    entries = kept ? [...entries, { id, at: new Date().toISOString() }] : entries.filter((e) => e.id !== id);
    save(BOOK_KEY, entries);
    for (const fn of bookListeners) fn(id, kept);
  },
};

const RIBBON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17l-5-4.2-5 4.2z"/></svg>`;

/** A ribbon bookmark: keep this crest in your book. */
export function keepButton(id) {
  const button = el(`<button class="keep" type="button">${RIBBON}</button>`);
  const sync = () => {
    const on = book.has(id);
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", on ? "In your crest book. Take it out 紋帳から外す" : "Keep in your crest book 紋帳に入れる");
    button.title = button.getAttribute("aria-label");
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

const constructions = new Map();
export const construction = (id) => {
  if (!constructions.has(id)) constructions.set(id, crestSteps(id).catch(() => null));
  return constructions.get(id);
};

/** How long the last step, the rubbing out of the guide lines, should take. The package plays it in about 0.7 s today and
    has no option for it yet. When it has one, this is passed to `animatedSvg` in `Player.play` below, and to nothing else. */
export const GUIDE_FADE_SECONDS = 1.4;

/** The index of the last step before the rub-out: the finished crest with every guide still on the paper. */
const lastBeforeRubOut = (c) => {
  let last = c.steps.length - 1;
  while (last >= 0 && c.steps[last].op === "fade") last--;
  return last;
};
const constructionSvg = (c) => stepSvg(c, lastBeforeRubOut(c), { guides: true, compassArm: false, widths: false });
const finishedSvg = (c, s) => (s.finish === "construction" && c.steps?.length ? constructionSvg(c) : staticSvg(c, s.still));

/** How long the wait before a drawing begins is, in milliseconds. */
const ANTICIPATION = 700;
let drawings = 0;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

export class Player {
  /** `settings.get()` may carry `options` (more options for the animation) and `still` (options for the finished drawing). */
  constructor(host, id, settings, onCaption) {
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
  async showConstruction(on) {
    if (this.state !== "still" && this.state !== "construction") return false;
    const c = await construction(this.id);
    if (!c || (this.state !== "still" && this.state !== "construction")) return false;
    if (on) {
      this.host.innerHTML = constructionSvg(c);
      this.state = "construction";
    } else {
      this.host.innerHTML = staticSvg(c, this.settings.get().still);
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
    if (this.host.firstChild) {
      this.host.firstChild.style.transition = `opacity ${ANTICIPATION}ms ease`;
      this.host.firstChild.style.opacity = "0";
    }
    await new Promise((done) => {
      this.skip = done;
      setTimeout(done, ANTICIPATION);
    });
    if (token !== this.token) return;
    this.skip = null;
    this.host.classList.remove("anticipate");
    const source = { ...c, rubOutSeconds: GUIDE_FADE_SECONDS, ...(s.pen ? { inkDraw: true } : {}) };
    const times = stepTimes(source);
    // "with construction": the drawing stops where the rub-out would begin, and the guides stay on the paper
    const keep = s.finish === "construction" && lastBeforeRubOut(source) < source.steps.length - 1;
    const total = keep ? times[lastBeforeRubOut(source) + 1] : durationOf(source);
    this.host.innerHTML = animatedSvg(source, { speed: s.speed, guides: s.guides, inkDraw: s.pen, id: "hk" + ++drawings, ...s.options });
    this.state = "playing";
    const began = performance.now();
    let last = -2;
    this.clock = setInterval(() => {
      const t = ((performance.now() - began) / 1000) * s.speed;
      let i = -1;
      while (i + 1 < times.length && times[i + 1] <= t && !(keep && i + 1 > lastBeforeRubOut(source))) i++;
      if (i !== last && i >= 0) {
        last = i;
        this.onCaption?.({ i: i + 1, n: times.length, en: stepCaption(source.steps[i], source, "en"), ja: stepCaption(source.steps[i], source, "ja") });
      }
      if (keep && t >= total) {
        clearInterval(this.clock);
        this.host.innerHTML = constructionSvg(source);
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

/** Writes a step's caption into an element, in the languages the settings ask for. */
export function showCaption(target, caption, settings) {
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

const marks = new Map();
const watcher =
  "IntersectionObserver" in globalThis
    ? new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          watcher.unobserve(entry.target);
          fill(entry.target);
        }
      })
    : null;
/** A crest's finished SVG, as the string its package module exports. Resolves to null if it cannot be had. */
export function crestSvg(id) {
  if (!marks.has(id)) marks.set(id, import(/* @vite-ignore */ `${CDN}crests/${id}.js`).then((module) => module.default).catch(() => null));
  return marks.get(id);
}
function fill(node) {
  const id = node.dataset.crest;
  crestSvg(id).then((svg) => {
    if (!svg || !node.isConnected) return;
    node.innerHTML = svg;
    node.classList.add("ready");
  });
}
export const mark = (id) => `<span class="mark" data-crest="${id}" aria-hidden="true"></span>`;
export const fillMarks = (root) => {
  for (const node of root.querySelectorAll(".mark:not(.ready)")) watcher ? watcher.observe(node) : fill(node);
};

// ---------- the settings popover ----------

export function mountSettings(button, panel, settings, { inks, papers }) {
  const rows = [
    ["speed", "Speed", "速さ", [[0.5, "Slow", "ゆっくり"], [1, "Normal", "ふつう"], [2, "Fast", "速い"]]],
    ["guides", "Guide lines", "補助線", [[true, "Show", "見せる"], [false, "Hide", "隠す"]]],
    ["pen", "Pen follows the lines", "ペンが線をたどる", [[false, "Off", "オフ"], [true, "On", "オン"]]],
    ["captions", "Step notes", "手順の説明", [["off", "Off", "なし"], ["en", "English", "英語"], ["ja", "Japanese", "日本語"], ["both", "Both", "両方"]]],
    ["trigger", "Start drawing", "描きはじめるとき", [["faced", "When I face it", "正面に来たら"], ["click", "When I press ↻", "↻を押したら"]]],
    ["loop", "Repeat", "くり返し", [[false, "Off", "オフ"], [true, "On", "オン"]]],
    ["finish", "Finished crest", "仕上がり", [["clean", "Clean", "清書"], ["construction", "With construction", "補助線つき"]]],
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
    [["ink", "Ink", "墨の色", inks], ["paper", "Paper", "紙の色", papers]]
      .map(
        ([name, en, ja, list]) =>
          `<div class="set-row"><div class="set-name">${bi(en, ja)}</div><div class="seg swatches" role="radiogroup" aria-label="${en} ${ja}" data-name="${name}">` +
          list.map((o, i) => `<button type="button" role="radio" data-value="${i}" title="${o.en} ${o.ja}" aria-label="${o.en} ${o.ja}" style="--swatch:${o.color}"></button>`).join("") +
          `</div></div>`,
      )
      .join("");
  const sync = () => {
    for (const group of panel.querySelectorAll(".seg"))
      for (const b of group.children) b.setAttribute("aria-checked", String(JSON.parse(b.dataset.value) === settings.get()[group.dataset.name]));
  };
  panel.addEventListener("click", (event) => {
    const b = event.target.closest("[role=radio]");
    if (!b) return;
    settings.set(b.parentElement.dataset.name, JSON.parse(b.dataset.value));
    sync();
  });
  const toggle = (open) => {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    toggle(panel.hidden);
  });
  document.addEventListener("pointerdown", (event) => !panel.hidden && !panel.contains(event.target) && !button.contains(event.target) && toggle(false));
  document.addEventListener("keydown", (event) => event.key === "Escape" && toggle(false));
  toggle(false);
  sync();
}

// ---------- the sign-in placeholder ----------

export function mountSignIn(button, dialog) {
  dialog.innerHTML = `<form method="dialog" class="signin">
    <h2>${bi("Sign in", "ログイン")}</h2>
    <p>${bi("Sign-in is coming soon.", "ログインは準備中です。")}</p>
    <p>${bi("For now, your crest book and your likes are kept in this browser only.", "いまのところ、紋帳といいねはこのブラウザの中だけに保存されます。")}</p>
    <button class="btn">${bi("Close", "閉じる")}</button></form>`;
  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
}

// ---------- the directory: a museum sign board, a list, and a search ----------

/** `halls` are the wings that are not chapters: { id, mark, ja, en, note, tags: [{ go, html }] }. A row's `data-go` is where it leads. */
export function mountFinder(dialog, cat, { halls = [], onGo }) {
  let view = "sign", chapter = cat.chapters[0].id, query = "", here = null;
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
  const chips = dialog.querySelector(".chips");
  const lead = dialog.querySelector(".finder-lead");
  const register = dialog.querySelector(".register");
  const search = dialog.querySelector(".finder-search");
  const range = (c) => `${pad(c.families[0].no)}–${pad(c.families.at(-1).no)}`;
  const row = (go, inner, cls = "") => `<div class="row${cls}" role="button" tabindex="0" data-go="${go}">${inner}</div>`;
  const crestRow = (id) => {
    const n = cat.name(id);
    const f = cat.family[cat.familyOf[id]];
    return row(`${f.id}/${id}`, `${mark(id)}<span class="row-ja" lang="ja">${esc(n.ja)}<small>${esc(n.reading)}</small></span><span class="row-en">${esc(n.en)}</span><span class="row-n"><i>${pad(f.no)}</i> <span lang="ja">${esc(f.ja)}</span></span>`);
  };
  const crestList = (ids) => {
    register.className = "register crests";
    register.innerHTML = ids.map(crestRow).join("");
  };
  const hall = (h) =>
    `<section class="wing wing-hall"><header><b lang="ja">${h.mark}</b><span class="ja" lang="ja">${h.ja}</span><span class="en">${h.en}</span><small>${h.note}</small></header><div class="wing-rooms">` +
    h.tags.map((t) => row(t.go, t.html, t.go === here ? " tag here" : " tag")).join("") +
    `</div></section>`;
  const render = () => {
    for (const b of dialog.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === view && !query));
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
        const [en, ja, reading] = cat.crests[id];
        return [id, en, ja, reading, cat.family[cat.familyOf[id]].en].some((s) => s.toLowerCase().replace(/[\s-]+/g, "").includes(q));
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
      const c = cat.chapter[chapter];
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
    const chip = event.target.closest(".chip");
    if (!chip) return;
    chapter = chip.dataset.chapter;
    render();
  });
  dialog.querySelector(".views").addEventListener("click", (event) => {
    const b = event.target.closest("[data-view]");
    if (!b) return;
    view = b.dataset.view;
    query = search.value = "";
    render();
  });
  search.addEventListener("input", () => {
    query = search.value.trim();
    render();
  });
  // a click, a double click or Enter anywhere on a row goes there
  const choose = (event) => {
    const target = event.target.closest?.(".row");
    if (!target || (event.type === "keydown" && event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    if (!dialog.open) return;
    dialog.close();
    onGo(target.dataset.go);
  };
  for (const type of ["click", "dblclick", "keydown"]) register.addEventListener(type, choose);
  dialog.querySelector(".finder-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
  return {
    /** `at` is the `go` of the room the visitor stands in; `chapterId` the wing to show in the list. */
    open(at, chapterId) {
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
export function place(node, { x = 0, y = 0, z = 0, ry = 0, rx = 0, w, h }) {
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

export class Camera {
  /** `view` has the perspective; `rig` holds the world. The camera looks down -z at yaw 0; a positive yaw turns right, a positive pitch looks up. */
  constructor(view, rig, { rate = 4.5, onFrame, onSettle } = {}) {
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
  go(target, instant = false) {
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
    const frame = (time) => {
      const k = 1 - Math.exp((-Math.min(time - last, 60) / 1000) * this.rate);
      last = time;
      let far = 0;
      for (const key in this.now) {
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
