// The Lantern Road: one road for each chapter, a gate for each family, a lantern for each crest.
// Walking is one number, how far along the road you are; the camera turns to each lantern as you reach it.
import { Camera, Player, bi, el, favButton, favourites, loadCatalogue, mountFinder, mountSettings, mountSignIn, place, readHash, reduced, showCaption, createSettings, writeHash } from "./core.js";

const INKS = [
  { en: "Sumi black", ja: "墨", color: "#14161c" },
  { en: "Prussian blue", ja: "ベロ藍", color: "#123f7a" },
  { en: "Vermilion", ja: "朱", color: "#b8321f" },
  { en: "Moss green", ja: "苔色", color: "#3c5a32" },
];
const PAPERS = [
  { en: "Lamplight", ja: "灯の色", color: "#fbeec6" },
  { en: "Cream", ja: "クリーム色", color: "#f6efdc" },
  { en: "White", ja: "白", color: "#fbfaf4" },
  { en: "Cherry pink", ja: "桜色", color: "#f8dcd2" },
];

const STEP = 340, GATE = 1500, SIDE = 255, GROUND = 175, TURN = 34, BOX_Y = GROUND - 340 + 24 + 103;
const SIN = Math.sin((TURN * Math.PI) / 180), COS = Math.cos((TURN * Math.PI) / 180);

function $(id: string): HTMLElement;
function $<K extends keyof HTMLElementTagNameMap>(id: string, tag: K): HTMLElementTagNameMap[K];
function $(id: string, tag?: keyof HTMLElementTagNameMap) {
  const node = document.getElementById(id);
  if (!node || (tag && node.localName !== tag)) throw new Error(`Missing page element: ${id}`);
  return node;
}
const world = $("world");
const settings = createSettings("hyakumon.lanternroad.settings");
const cat = await loadCatalogue();
type Family = typeof cat.families[number];

type Chapter = typeof cat.chapters[number];
interface StopBase {
  index: number;
  z: number;
  node?: HTMLElement;
  extras?: HTMLElement[];
  halo?: HTMLElement;
  spill?: HTMLElement;
}
type Gate = StopBase & { kind: "gate"; id?: undefined; player?: undefined } &
  ({ family: Family; onward?: undefined } | { family: null; onward: Chapter });
type Lantern = StopBase & { kind: "lantern"; family: Family; id: string; side: number; player?: Player; lit?: boolean };
type Stop = Gate | Lantern;

let chapter: Chapter | null = null, stops: Stop[] = [], shown = new Set<number>(), at = 0, to = 0, moving = false, faced: Stop | null = null, strolling = false, strollTimer = 0;

const applyLook = () => {
  const s = settings.get();
  document.documentElement.style.setProperty("--ink", INKS[s.ink]?.color ?? INKS[0]!.color);
  document.documentElement.style.setProperty("--paper", PAPERS[s.paper]?.color ?? PAPERS[0]!.color);
};
const camera = new Camera($("view"), $("rig"));
const ground = place(el(`<div class="piece ground"></div>`), { y: GROUND, rx: 90, w: 3200, h: 4600 });

// ---------- laying out a road ----------

function buildRoad(next: Chapter) {
  for (const stop of stops) stop.player?.halt();
  chapter = next;
  world.innerHTML = "";
  world.append(ground);
  shown = new Set();
  stops = [];
  let z = 0;
  for (const family of next.families) {
    z -= GATE;
    stops.push({ kind: "gate", index: stops.length, family, z });
    z -= 200;
    family.crests.forEach((id, k) => {
      z -= STEP;
      stops.push({ kind: "lantern", index: stops.length, family, id, side: k % 2 ? 1 : -1, z });
    });
  }
  const onward = cat.chapters[next.no % cat.chapters.length]!;
  stops.push({ kind: "gate", index: stops.length, family: null, onward, z: z - GATE });
  const route = $("route", "input");
  route.max = String(next.families.length - 1);
}

function make(stop: Stop) {
  if (stop.kind === "gate") {
    const name = stop.family ? stop.family.ja : stop.onward!.ja;
    stop.node = place(el(`<div class="piece torii"><i class="top"></i><i class="tie"></i><i class="post l"></i><i class="post r"></i><span class="plaque${name.length > 2 ? " long" : ""}" lang="ja">${name}</span></div>`), { y: GROUND - 290, z: stop.z, w: 840, h: 580 });
    stop.extras = [];
  } else {
    stop.node = place(el(`<div class="piece lantern"><i class="roof"></i><div class="box"><div class="crest"></div></div><i class="legs"></i></div>`), { x: stop.side * SIDE, y: GROUND - 170, z: stop.z, ry: -stop.side * TURN, w: 200, h: 340 });
    stop.node.classList.toggle("is-fav", favourites.has(stop.id));
    stop.player = new Player(stop.node.querySelector<HTMLDivElement>(".crest")!, stop.id, settings, (caption) => faced === stop && showCaption($("caption"), caption, settings));
    stop.player.onEnd = () => faced === stop && strolling && (strollTimer = setTimeout(() => act("next"), 1400));
    // two cedars behind it, sized by its place on the road so that they never change
    const r = (n: number) => ((stop.index * 9301 + n * 49297) % 233) / 233;
    stop.extras = [0, 1].map((n) => {
      const h = 520 + r(n) * 260;
      return place(el(`<div class="piece tree${r(n + 4) > 0.5 ? " pale" : ""}"></div>`), { x: (n ? -1 : 1) * stop.side * (SIDE + 420 + r(n + 2) * 240), y: GROUND - h / 2, z: stop.z - 60 + n * STEP * 0.5, w: 250 + r(n + 6) * 90, h });
    });
    stop.halo = place(el(`<div class="piece halo"></div>`), { x: stop.side * (SIDE + SIN * 6), y: BOX_Y - 12, z: stop.z - COS * 6, ry: -stop.side * TURN, w: 420, h: 400 });
    stop.extras.push(stop.halo);
  }
  stop.node.dataset.index = String(stop.index);
  world.append(...stop.extras, stop.node);
}

// where you stand at a stop: before a gate, looking through it; or square in front of a lantern
function standing(stop: Stop) {
  if (stop.kind === "gate") return { x: 0, y: -70, z: stop.z + (camera.w <= 720 ? 1250 : 860), yaw: 0 };
  const top = 78, bottom = camera.w <= 720 ? 216 : 176;
  const space = Math.max(200, camera.h - top - bottom);
  const d = Math.max((262 * camera.p) / space, (232 * camera.p) / (camera.w * 0.86));
  return { x: stop.side * (SIDE - SIN * d), y: BOX_Y - ((top + space / 2 - camera.h / 2) * d) / camera.p, z: stop.z + COS * d, yaw: stop.side * TURN };
}

function render() {
  const i = Math.max(0, Math.min(stops.length - 1, Math.floor(at)));
  const a = standing(stops[i]!), b = standing(stops[Math.min(stops.length - 1, i + 1)]!);
  const t = at - i, k = t * t * (3 - 2 * t);
  const pose = { ...a };
  for (const key of ["x", "y", "z", "yaw"] as const) pose[key] = a[key] + (b[key] - a[key]) * k;
  camera.go({ ...pose, pitch: 0 }, true);
  place(ground, { y: GROUND, z: pose.z - 1700, rx: 90 });
  ground.style.setProperty("--shift", ((-(pose.z - 1700) % 170) + 170) % 170 + "px");
  $("far").style.transform = `translateX(${-pose.yaw * 0.12}%)`;

  const first = Math.max(0, i - 3), last = Math.min(stops.length - 1, i + 11);
  const next = new Set<number>();
  for (let n = first; n <= last; n++) {
    const stop = stops[n]!;
    if (!stop.node) make(stop);
    if (!stop.node || !stop.extras) continue;
    next.add(n);
    const ahead = n - at;
    const opacity = ahead > 6 ? Math.max(0, 1 - (ahead - 6) / 5) : 1;
    for (const node of [stop.node, ...stop.extras]) {
      node.style.display = "";
      if (node !== stop.halo) node.style.opacity = opacity.toFixed(2);
    }
    if (stop.kind === "lantern") {
      const lit = n <= at + 0.5;
      if (lit !== stop.lit) {
        stop.lit = lit;
        stop.node.classList.toggle("lit", lit);
        stop.halo?.classList.toggle("lit", lit);
        if (lit && stop.player?.state === "empty" && stop !== faced && n < Math.round(to)) stop.player?.still();
        if (!lit) stop.player?.blank();
      }
    }
  }
  for (const n of shown) if (!next.has(n)) {
    const stop = stops[n];
    for (const node of [stop?.node, ...(stop?.extras ?? [])]) if (node) node.style.display = "none";
  }
  shown = next;
}

function walk() {
  if (moving) return;
  moving = true;
  let last = performance.now();
  const frame = (time: number) => {
    const k = 1 - Math.exp((-Math.min(time - last, 60) / 1000) * 3.4);
    last = time;
    at += (to - at) * k;
    if (Math.abs(to - at) < 0.004 || reduced.matches) at = to;
    render();
    if (at !== to) return requestAnimationFrame(frame);
    moving = false;
    arrive();
  };
  requestAnimationFrame(frame);
}

function leave() {
  clearTimeout(strollTimer);
  if (!faced) return;
  if (faced.player?.state === "playing") faced.player.still();
  faced = null;
}

function arrive() {
  if (at !== Math.round(at)) return;
  const stop = stops[at];
  if (!chapter || !stop || stop === faced) return;
  leave();
  faced = stop;
  const f = stop.family;
  $("caption").hidden = true;
  $("fav-slot").replaceChildren();
  $("again").hidden = stop.kind === "gate";
  if (stop.kind === "gate") {
    $("name").innerHTML = f
      ? `<span class="ja" lang="ja">${f.ja}</span><span class="kana" lang="ja">${f.reading}</span><span class="en">${f.en}</span><span class="gate">${bi(`${f.crests.length} lanterns beyond this gate`, `この鳥居の先に、あんどんが${f.crests.length}つ`)}</span>`
      : `<span class="ja" lang="ja">${stop.onward!.ja}</span><span class="en">${stop.onward!.en}</span><span class="gate">${bi("The next road begins here. Walk on.", "ここから次の道です。先へ進んでください。")}</span>`;
    if (strolling) strollTimer = setTimeout(() => act("next"), 2200);
  } else {
    const n = cat.name(stop.id);
    $("name").innerHTML = `<span class="ja" lang="ja">${n.ja}</span><span class="kana" lang="ja">${n.reading}</span><span class="en">${n.en}</span>`;
    $("fav-slot").replaceChildren(favButton(stop.id));
    if (settings.get().trigger === "faced") stop.player?.play();
    else {
      stop.player?.still();
      if (strolling) strollTimer = setTimeout(() => act("next"), 3200);
    }
  }
  if (f) {
    const index = chapter.families.indexOf(f);
    $("room").innerHTML = `<span lang="ja">${f.ja}<small>${chapter.ja}</small></span>`;
    $("route", "input").value = String(index);
    $("route-name").innerHTML = `<span lang="ja">${f.ja}</span>${f.en}`;
    $("route-count").textContent = `${index + 1} / ${chapter.families.length}`;
    writeHash(f.id, stop.id);
  }
}

function go(index: number) {
  to = Math.max(0, Math.min(stops.length - 1, index));
  if (to !== Math.round(to) || stops[to] !== faced) leave();
  walk();
}

async function jump(familyId: string, crestId: string | null) {
  const family = cat.family[familyId];
  if (!family) return;
  $("veil").classList.add("on");
  await new Promise((done) => setTimeout(done, reduced.matches || !chapter ? 0 : 400));
  leave();
  if (chapter?.id !== family.chapter) buildRoad(cat.chapter[family.chapter]!);
  const stop = stops.find((s) => s.family === family && (crestId ? s.id === crestId : s.kind === "gate"));
  at = to = stop!.index;
  render();
  for (const n of shown) if (n < at) stops[n]?.player?.still();
  arrive();
  $("veil").classList.remove("on");
}

function act(name: string | undefined) {
  if (!chapter) return;
  if (name === "again") return faced?.player?.play();
  const base = Math.round(to);
  if (name === "next" && base >= stops.length - 1) {
    const last = stops.at(-1);
    if (last?.kind === "gate" && last.onward) return jump(last.onward.families[0]!.id, null);
  }
  if (name === "previous" && base <= 0) {
    const before = cat.chapters[(chapter.no - 2 + cat.chapters.length) % cat.chapters.length];
    const last = before?.families.at(-1);
    if (last) return jump(last.id, null);
  }
  go(base + (name === "next" ? 1 : -1));
}

// ---------- hands ----------

$("hud").addEventListener("click", (event) => {
  const b = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-act]") : null;
  if (b) act(b.dataset.act);
});
$("again").addEventListener("click", () => act("again"));
$("stroll").addEventListener("click", () => {
  strolling = !strolling && !reduced.matches;
  $("stroll").setAttribute("aria-pressed", String(strolling));
  $("stroll").textContent = strolling ? "❚❚" : "▶";
  clearTimeout(strollTimer);
  if (strolling) act("next");
});
$("route", "input").addEventListener("input", () => {
  const f = chapter?.families[+$("route", "input").value];
  if (!chapter || !f) return;
  $("route-name").innerHTML = `<span lang="ja">${f.ja}</span>${f.en}`;
  $("route-count").textContent = `${+$("route", "input").value + 1} / ${chapter.families.length}`;
});
$("route", "input").addEventListener("change", () => {
  const family = chapter?.families[+$("route", "input").value];
  if (family) jump(family.id, null);
});
addEventListener("keydown", (event) => {
  if ((event.target instanceof Element && event.target.matches("input[type=search]")) || document.querySelector("dialog[open]") || !chapter) return;
  const keys: Record<string, string> = { ArrowUp: "next", ArrowRight: "next", w: "next", d: "next", n: "next", ArrowDown: "previous", ArrowLeft: "previous", s: "previous", a: "previous", p: "previous", " ": "again", Enter: "again" };
  const name = keys[event.key];
  if (!name || ((event.target instanceof Element && event.target.matches("input")) && event.key.startsWith("Arrow"))) return;
  event.preventDefault();
  act(name);
});

const view = $("view");
let down: { x: number; y: number; from: number; moved: number } | null = null, wheelTimer = 0;
const settleSoon = (direction: number) => {
  const nearest = direction > 0 ? Math.ceil(to - 0.12) : direction < 0 ? Math.floor(to + 0.12) : Math.round(to);
  go(nearest);
};
view.addEventListener("pointerdown", (event) => {
  down = { x: event.clientX, y: event.clientY, from: to, moved: 0 };
  view.setPointerCapture?.(event.pointerId);
});
view.addEventListener("pointermove", (event) => {
  if (!down) return;
  const travel = -(event.clientY - down.y) - (event.clientX - down.x) * 0.6;
  if (!down.moved && Math.abs(travel) < 8) return;
  down.moved = travel;
  go(down.from + travel / 240);
});
view.addEventListener("pointerup", (event) => {
  if (!down) return;
  const { moved } = down;
  down = null;
  if (moved) return settleSoon(Math.sign(moved));
  const node = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-index]");
  if (!node) return;
  const stop = stops[Number(node.dataset.index)]!;
  if (stop === faced) act("again");
  else go(stop.index);
});
view.addEventListener("pointercancel", () => {
  down = null;
  settleSoon(0);
});
view.addEventListener("wheel", (event) => {
  event.preventDefault();
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  go(to + Math.max(-0.5, Math.min(0.5, delta / 420)));
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => settleSoon(Math.sign(delta)), 200);
}, { passive: false });
addEventListener("resize", () => {
  fitSplash();
  if (chapter) render();
});

favourites.on((id) => stops.find((s) => s.id === id)?.node?.classList.toggle("is-fav", favourites.has(id)));
settings.on((name) => {
  applyLook();
  if (name === "captions" && settings.get().captions === "off") $("caption").hidden = true;
  if (faced?.player && name !== "ink" && name !== "paper" && name !== "captions") settings.get().trigger === "faced" || name !== "trigger" ? faced.player.play() : faced.player.still();
});

mountSettings($("open-settings"), $("settings"), settings, { inks: INKS, papers: PAPERS });
mountSignIn($("open-signin"), $("signin", "dialog"));
const finder = mountFinder($("finder", "dialog"), cat, { title: bi("Road map", "道案内"), roomWord: { en: "gates", ja: "の鳥居" }, onGo: (familyId, crestId) => enter(familyId, crestId) });
$("open-finder").addEventListener("click", () => finder.open(chapter?.id));

// ---------- the entrance ----------

function enter(familyId: string, crestId: string | null) {
  const splash = $("splash");
  if (!splash.hidden) {
    splashPlayer.halt();
    splash.classList.add("opening");
    setTimeout(() => (splash.hidden = true), reduced.matches ? 0 : 1500);
    for (const id of ["bar", "hud"]) $(id).hidden = false;
  }
  jump(familyId, crestId);
}

const fitSplash = () => $("splash").style.setProperty("--k", ((innerHeight * (innerWidth <= 720 ? 0.36 : 0.62)) / 340).toFixed(3));
const SPLASH = ["kikyo", "agehacho", "hidari-mitsu-tomoe", "tsuta", "mikazuki"].filter((id) => cat.crests[id]);
let turn = 0;
const splashSettings = { get: () => ({ ...settings.get(), speed: 1.5, loop: false, guides: true, pen: false }) };
const splashPlayer = new Player($("splash-crest"), SPLASH[0]!, splashSettings, (caption) => {
  if (caption) $("splash-note").innerHTML = `<span>${caption.en}</span><span lang="ja">${caption.ja}</span>`;
});
splashPlayer.onEnd = () => {
  const n = cat.name(splashPlayer.id);
  $("splash-note").innerHTML = `<span>${n.en}</span><span lang="ja">${n.ja}</span>`;
  if (reduced.matches) return;
  splashPlayer.again = setTimeout(() => {
    splashPlayer.id = SPLASH[++turn % SPLASH.length]!;
    splashPlayer.play();
  }, 2600);
};

applyLook();
fitSplash();
$("enter").addEventListener("click", () => enter(cat.chapters[0]!.families[0]!.id, null));
const linked = readHash(cat);
if (linked) {
  $("splash").hidden = true;
  for (const id of ["bar", "hud"]) $(id).hidden = false;
  jump(linked.family, linked.crest);
} else splashPlayer.play();
