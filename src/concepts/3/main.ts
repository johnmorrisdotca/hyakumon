// The Lantern Road: one road for each chapter, a gate for each family, a lantern for each crest.
// You walk straight ahead. Every lantern shows its crest; the one beside you draws itself. A tap on it steps up to look.
import { Camera, Player, bi, el, favButton, favourites, loadCatalogue, mountFinder, mountSettings, mountSignIn, place, readHash, reduced, showCaption, createSettings, writeHash } from "./core.js";
import { cedarImage, lanternHtml, rangeSvg, sceneSvg, toriiSvg } from "./art.js";

const INKS = [
  { en: "Sumi black", ja: "墨", color: "#171a20" },
  { en: "Prussian blue", ja: "ベロ藍", color: "#143a6c" },
  { en: "Vermilion", ja: "朱", color: "#a3321f" },
  { en: "Moss green", ja: "苔色", color: "#3a5230" },
];
const PAPERS = [
  { en: "Lamplight", ja: "灯の色", color: "#f7e2ac" },
  { en: "Cream", ja: "クリーム色", color: "#f3ead2" },
  { en: "White", ja: "白", color: "#f8f5ea" },
  { en: "Cherry pink", ja: "桜色", color: "#f3d6c8" },
];

const STEP = 340, GATE = 1500, GROUND = 175, TURN = 28, TOP = GROUND - 1 - 340, PAPER_Y = TOP + 131, EYE = -34;
const SIN = Math.sin((TURN * Math.PI) / 180), COS = Math.cos((TURN * Math.PI) / 180);
const small = () => innerWidth <= 720;
// how far from the middle of the road the lanterns stand, how far ahead the one beside you is, and how far you lean to it
let SIDE = 250, AHEAD = 520, LEAN = 18;
const measure = () => ([SIDE, AHEAD, LEAN] = small() ? [190, 470, 44] : [250, 520, 18]);

function $(id: string): HTMLElement;
function $<K extends keyof HTMLElementTagNameMap>(id: string, tag: K): HTMLElementTagNameMap[K];
function $(id: string, tag?: keyof HTMLElementTagNameMap) {
  const node = document.getElementById(id);
  if (!node || (tag && node.localName !== tag)) throw new Error(`Missing page element: ${id}`);
  return node;
}
const world = $("world");
const settings = createSettings("hyakumon.lanternroad.settings");
const roadside = { get: () => ({ ...settings.get(), widths: false }) };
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

let chapter: Chapter | null = null, stops: Stop[] = [], shown = new Set<number>(), at = 0, to = 0, look = 0, lookTo = 0, moving = false, faced: Stop | null = null, strolling = false, strollTimer = 0;

const applyLook = () => {
  const s = settings.get();
  document.documentElement.style.setProperty("--ink", INKS[s.ink]?.color ?? INKS[0]!.color);
  document.documentElement.style.setProperty("--paper", PAPERS[s.paper]?.color ?? PAPERS[0]!.color);
};
const camera = new Camera($("view"), $("rig"), { half: (w) => (w <= 720 ? 38 : 32) });
const ground = place(el(`<div class="piece ground"></div>`), { y: GROUND, rx: 90, w: 3400, h: 4800 });
$("range").innerHTML = rangeSvg();

// ---------- laying out a road ----------

function buildRoad(next: Chapter) {
  for (const stop of stops) stop.player?.halt();
  measure();
  chapter = next;
  world.innerHTML = "";
  world.append(ground);
  shown = new Set();
  stops = [];
  let z = 0;
  for (const family of next.families) {
    z -= GATE;
    stops.push({ kind: "gate", index: stops.length, family, z });
    z -= 260;
    family.crests.forEach((id, k) => {
      z -= STEP;
      stops.push({ kind: "lantern", index: stops.length, family, id, side: k % 2 ? 1 : -1, z });
    });
  }
  stops.push({ kind: "gate", index: stops.length, family: null, onward: cat.chapters[next.no % cat.chapters.length]!, z: z - GATE });
  $("route", "input").max = String(next.families.length - 1);
}

function make(stop: Stop) {
  const r = (n: number) => ((stop.index * 9301 + n * 49297) % 233) / 233;
  if (stop.kind === "gate") {
    const name = stop.family ? stop.family.ja : stop.onward!.ja;
    stop.node = place(el(`<div class="piece torii"><svg viewBox="0 0 840 580" aria-hidden="true">${toriiSvg("g" + stop.index)}</svg><span class="plaque${name.length > 2 ? " long" : ""}" lang="ja">${name}</span></div>`), { y: GROUND - 290, z: stop.z, w: 840, h: 580 });
    stop.extras = [];
  } else {
    const s = stop.side;
    stop.node = place(el(`<div class="piece lantern">${lanternHtml()}</div>`), { x: s * SIDE, y: GROUND - 171, z: stop.z, ry: -s * TURN, w: 200, h: 340 });
    stop.node.classList.toggle("is-fav", favourites.has(stop.id));
    stop.player = new Player(stop.node.querySelector<HTMLDivElement>(".crest")!, stop.id, roadside, (caption) => faced === stop && showCaption($("caption"), caption, settings));
    stop.player.onEnd = () => faced === stop && strolling && (strollTimer = setTimeout(() => act("next"), 1400));
    stop.player?.still();
    // its glow, behind it; its light on the ground, toward the road; and cedars well back from both
    stop.halo = place(el(`<div class="piece halo"></div>`), { x: s * (SIDE + SIN * 8), y: PAPER_Y - 10, z: stop.z - COS * 8, ry: -s * TURN, w: 440, h: 396 });
    stop.spill = place(el(`<div class="piece spill"></div>`), { x: s * (SIDE - 70), y: GROUND - 0.5, z: stop.z + 70, rx: 90, w: 520, h: 420 });
    stop.extras = [stop.halo, stop.spill];
    for (const [n, out, back] of [[0, 470, -70], [1, -520, 150], [2, 880, -190]] as const) {
      const height = 640 + r(n) * 360;
      const tree = place(el(`<div class="piece tree"></div>`), { x: s * (out > 0 ? SIDE + out + r(n + 3) * 230 : -SIDE + out - r(n + 3) * 230), y: GROUND - height / 2, z: stop.z + back, w: height * (0.34 + r(n + 6) * 0.08), h: height });
      tree.style.backgroundImage = cedarImage((stop.index * 3 + n) % 7);
      stop.extras.push(tree);
    }
  }
  stop.node.dataset.index = String(stop.index);
  world.append(...stop.extras, stop.node);
}

// where you stand on the road at a stop: always looking straight ahead
const onRoad = (stop: Stop) => (stop.kind === "gate" ? { x: 0, y: EYE - 30, z: stop.z + (small() ? 1180 : 880), yaw: 0 } : { x: stop.side * LEAN, y: EYE, z: stop.z + AHEAD, yaw: 0 });

// and where you stand when you have chosen to step up to a lantern
function closeTo(stop: Lantern) {
  const top = 76, bottom = small() ? 214 : 170;
  const space = Math.max(200, camera.h - top - bottom);
  const horizon = camera.h * (small() ? 0.43 : 0.47);
  const d = Math.max((250 * camera.p) / space, (226 * camera.p) / (camera.w * 0.86));
  return { x: stop.side * (SIDE - SIN * d), y: PAPER_Y - ((top + space / 2 - horizon) * d) / camera.p, z: stop.z + COS * d, yaw: stop.side * TURN };
}

function render() {
  const i = Math.max(0, Math.min(stops.length - 1, Math.floor(at)));
  const a = onRoad(stops[i]!), b = onRoad(stops[Math.min(stops.length - 1, i + 1)]!);
  const t = at - i, k = t * t * (3 - 2 * t);
  const pose = { ...a };
  for (const key of ["x", "y", "z", "yaw"] as const) pose[key] = a[key] + (b[key] - a[key]) * k;
  if (look > 0 && faced?.kind === "lantern") {
    const c = closeTo(faced), m = look * look * (3 - 2 * look);
    for (const key of ["x", "y", "z", "yaw"] as const) pose[key] += (c[key] - pose[key]) * m;
  }
  camera.go({ ...pose, pitch: 0 }, true);
  place(ground, { y: GROUND, z: pose.z - 1800, rx: 90 });
  ground.style.setProperty("--shift", ((((1800 - pose.z) % 300) + 300) % 300) + "px");
  $("far").style.transform = `translateX(${-pose.yaw * 0.1}%)`;

  const first = Math.max(0, i - 2), last = Math.min(stops.length - 1, i + 12);
  const next = new Set<number>();
  for (let n = first; n <= last; n++) {
    const stop = stops[n]!;
    if (!stop.node) make(stop);
    if (!stop.node || !stop.extras) continue;
    next.add(n);
    // far things are paler: they fade into the haze at the horizon
    const far = Math.max(0, n - at - 1);
    const haze = Math.min(1, far / 10);
    const gone = far > 8 ? Math.max(0, 1 - (far - 8) / 3) : 1;
    stop.node.style.display = "";
    stop.node.style.opacity = ((1 - haze * 0.5) * gone).toFixed(2);
    for (const node of stop.extras) {
      node.style.display = "";
      if (node !== stop.halo && node !== stop.spill) node.style.opacity = ((1 - haze * 0.62) * gone).toFixed(2);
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
    const dt = Math.min(time - last, 60) / 1000;
    last = time;
    at += (to - at) * (1 - Math.exp(-dt * 3.2));
    look += (lookTo - look) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(to - at) < 0.004 || reduced.matches) at = to;
    if (Math.abs(lookTo - look) < 0.004 || reduced.matches) look = lookTo;
    render();
    if (at !== to || look !== lookTo) return requestAnimationFrame(frame);
    moving = false;
    arrive();
  };
  requestAnimationFrame(frame);
}

const mark = (stop: Stop, on: boolean) => {
  for (const node of [stop.node, stop.halo, stop.spill]) node?.classList.toggle("now", on);
};

function leave() {
  clearTimeout(strollTimer);
  if (!faced) return;
  mark(faced, false);
  if (faced.player?.state === "playing") faced.player.still();
  faced = null;
}

function arrive() {
  if (at !== Math.round(at)) return;
  const stop = stops[at];
  if (!chapter || !stop || stop === faced) return;
  leave();
  faced = stop;
  mark(stop, true);
  const f = stop.family;
  $("caption").hidden = true;
  $("fav-slot").replaceChildren();
  $("again").hidden = $("closer").hidden = stop.kind === "gate";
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
    else if (strolling) strollTimer = setTimeout(() => act("next"), 3200);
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

const closer = (on: boolean) => {
  lookTo = on && faced?.kind === "lantern" ? 1 : 0;
  $("closer").setAttribute("aria-pressed", String(lookTo === 1));
  walk();
};

function go(index: number) {
  to = Math.max(0, Math.min(stops.length - 1, index));
  if (to !== Math.round(to) || stops[to] !== faced) {
    // walking on: step back to the road first, and let the lantern you leave rest
    lookTo = 0;
    $("closer").setAttribute("aria-pressed", "false");
    if (Math.abs(to - at) > 0.5) leave();
  }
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
  look = lookTo = 0;
  $("closer").setAttribute("aria-pressed", "false");
  render();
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
$("closer").addEventListener("click", () => closer(lookTo === 0));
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
  const keys: Record<string, string> = { ArrowUp: "next", ArrowRight: "next", w: "next", d: "next", n: "next", ArrowDown: "previous", ArrowLeft: "previous", s: "previous", a: "previous", p: "previous", " ": "again", Enter: "closer" };
  const name = keys[event.key];
  if (!name || ((event.target instanceof Element && event.target.matches("input")) && event.key.startsWith("Arrow"))) return;
  event.preventDefault();
  if (name === "closer") closer(lookTo === 0);
  else act(name);
});

const view = $("view");
let down: { x: number; y: number; from: number; moved: number } | null = null, wheelTimer = 0;
const settle = (direction: number) => go(direction > 0 ? Math.ceil(to - 0.12) : direction < 0 ? Math.floor(to + 0.12) : Math.round(to));
view.addEventListener("pointerdown", (event) => {
  down = { x: event.clientX, y: event.clientY, from: to, moved: 0 };
  view.setPointerCapture?.(event.pointerId);
});
view.addEventListener("pointermove", (event) => {
  if (!down) return;
  const travel = -(event.clientY - down.y) - (event.clientX - down.x) * 0.6;
  if (!down.moved && Math.abs(travel) < 8) return;
  down.moved = travel;
  // one swipe is one lantern at most
  go(down.from + Math.max(-1, Math.min(1, travel / 220)));
});
view.addEventListener("pointerup", (event) => {
  if (!down) return;
  const { moved } = down;
  down = null;
  if (moved) return settle(Math.sign(moved));
  const node = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-index]");
  if (!node) return lookTo === 1 && closer(false);
  const stop = stops[Number(node.dataset.index)]!;
  if (stop === faced) closer(lookTo === 0);
  else go(stop.index);
});
view.addEventListener("pointercancel", () => {
  down = null;
  settle(0);
});
view.addEventListener("wheel", (event) => {
  event.preventDefault();
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  go(to + Math.max(-0.5, Math.min(0.5, delta / 420)));
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => settle(Math.sign(delta)), 200);
}, { passive: false });

let wasSmall = small();
addEventListener("resize", () => {
  fitSplash();
  if (!chapter) return;
  if (small() === wasSmall) return render();
  // the road is laid out narrower on a phone: lay it again and stand where you were
  wasSmall = small();
  const here = faced ?? stops[Math.round(at)];
  const family = here?.family ?? chapter.families[0];
  if (!family) return;
  chapter = null;
  jump(family.id, here?.id ?? null);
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
    setTimeout(() => (splash.hidden = true), reduced.matches ? 0 : 1400);
    for (const id of ["bar", "hud"]) $(id).hidden = false;
  }
  jump(familyId, crestId);
}

const fitSplash = () => $("splash").style.setProperty("--k", ((innerHeight * (small() ? 0.4 : 0.66)) / 340).toFixed(3));
$("s-scene").innerHTML = sceneSvg();
$("s-lantern").innerHTML = `<div class="lantern now">${lanternHtml()}</div>`;
const SPLASH = ["kikyo", "ume-bachi", "hidari-mitsu-tomoe", "tsuta", "mikazuki"].filter((id) => cat.crests[id]);
let turn = 0;
const splashSettings = { get: () => ({ ...settings.get(), speed: 1.4, loop: false, guides: true, pen: false, widths: false }) };
const splashPlayer = new Player($("s-lantern").querySelector<HTMLDivElement>(".crest")!, SPLASH[0]!, splashSettings, (caption) => {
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
