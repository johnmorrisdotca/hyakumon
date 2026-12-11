// The Golden Corridor: one room for each family of crests, walked bay by bay, a scroll on each wall.
import { Camera, Player, bi, el, favButton, favourites, loadCatalogue, mountFinder, mountSettings, mountSignIn, place, readHash, reduced, showCaption, createSettings, writeHash } from "./core.js";

const INKS = [
  { en: "Sumi black", ja: "墨", color: "#1b1814" },
  { en: "Vermilion", ja: "朱", color: "#a92a1b" },
  { en: "Indigo", ja: "藍", color: "#1f3a5f" },
  { en: "Pine green", ja: "松葉色", color: "#2c4a36" },
];
const PAPERS = [
  { en: "Washi", ja: "和紙", color: "#f3ead7" },
  { en: "White", ja: "白", color: "#fbf8f1" },
  { en: "Tea", ja: "茶色", color: "#e2cfa6" },
  { en: "Pale gold", ja: "うすい金", color: "#ecd9a0" },
];

const DEPTH = 460, WIDTH = 820, TOP = -310, FLOOR = 210, HEIGHT = FLOOR - TOP, MID = (TOP + FLOOR) / 2;
const WORK_W = 230, WORK_H = 404, WORK_Y = -8;

function $(id: string): HTMLElement;
function $<K extends keyof HTMLElementTagNameMap>(id: string, tag: K): HTMLElementTagNameMap[K];
function $(id: string, tag?: keyof HTMLElementTagNameMap) {
  const node = document.getElementById(id);
  if (!node || (tag && node.localName !== tag)) throw new Error(`Missing page element: ${id}`);
  return node;
}
const world = $("world");
const settings = createSettings("hyakumon.corridor.settings");
const cat = await loadCatalogue();
type Family = typeof cat.families[number];

interface Work { id: string; index: number; node: HTMLElement; bay: number; side: number; player: Player }
type Direction = "prev" | "next";
let family: Family | undefined, works: Work[] = [], bays: HTMLElement[] = [];
let doors: Partial<Record<Direction, HTMLElement>> = {}, bay = 0, quarter = 0, faced: Work | null = null, busy = false;

const applyLook = () => {
  const s = settings.get();
  document.documentElement.style.setProperty("--ink", INKS[s.ink]?.color ?? INKS[0]!.color);
  document.documentElement.style.setProperty("--paper", PAPERS[s.paper]?.color ?? PAPERS[0]!.color);
};

const camera = new Camera($("view"), $("rig"), {
  onFrame(now) {
    const at = -now.z / DEPTH - 0.5;
    bays.forEach((node, k) => {
      const d = Math.abs(k - at);
      node.style.display = d > 7 ? "none" : "";
      node.style.setProperty("--fog", Math.min(0.9, Math.max(0, (d - 1) * 0.14)).toFixed(3));
    });
  },
  onSettle: () => arrive(),
});

// ---------- building a room ----------

const piece = (cls: string) => el(`<div class="piece ${cls}"></div>`);

function makeWork(id: string, index: number): Work {
  const n = cat.name(id);
  const node = el(`<div class="piece work" data-index="${index}"><div class="rod"></div><div class="scroll"><div class="sheet"><div class="crest"></div><div class="name" lang="ja">${n.ja}<small lang="en">${n.en}</small></div><span class="stamp" lang="ja">好</span></div></div><div class="rod low"></div></div>`);
  node.classList.toggle("is-fav", favourites.has(id));
  const player = new Player(node.querySelector<HTMLDivElement>(".crest")!, id, settings, (caption) => faced === work && showCaption($("caption"), caption, settings));
  const work = { id, index, node, bay: index >> 1, side: index % 2 ? 1 : -1, player };
  return work;
}

function makeDoor(target: Family, label: { en: string; ja: string }, z: number) {
  const node = place(piece("door"), { y: MID, z, w: WIDTH, h: HEIGHT });
  node.innerHTML = `<div class="door-name" lang="ja">${target.ja}の間<small lang="en">${label.en} · ${target.en} · <span lang="ja">${label.ja}</span></small></div><div class="leafs"><div class="leaf-door"><div class="crest"></div></div><div class="leaf-door"><div class="crest"></div></div></div>`;
  for (const host of node.querySelectorAll<HTMLDivElement>(".crest")) new Player(host, target.base, settings).still();
  return node;
}

function buildRoom(next: Family, crestId: string | null) {
  for (const w of works) w.player.halt();
  family = next;
  world.innerHTML = "";
  works = family.crests.map(makeWork);
  bays = [];
  const count = Math.ceil(works.length / 2);
  for (let k = 0; k < count; k++) {
    const z = -(k + 0.5) * DEPTH;
    const node = el(`<div class="solid bay"></div>`);
    node.append(
      place(piece("wall"), { x: -WIDTH / 2, y: MID, z, ry: 90, w: DEPTH, h: HEIGHT }),
      place(piece("wall"), { x: WIDTH / 2, y: MID, z, ry: -90, w: DEPTH, h: HEIGHT }),
      place(piece("floor"), { y: FLOOR, z, rx: 90, w: WIDTH, h: DEPTH }),
      place(piece("ceiling"), { y: TOP, z, rx: 90, w: WIDTH, h: DEPTH }),
    );
    for (const w of works.filter((w) => w.bay === k)) node.append(place(w.node, { x: w.side * (WIDTH / 2 - 5), y: WORK_Y, z, ry: -w.side * 90, w: WORK_W, h: WORK_H }));
    bays.push(node);
    world.append(node);
  }
  doors = { next: makeDoor(cat.next(family.id, 1), { en: "Next room", ja: "次の間" }, -count * DEPTH), prev: makeDoor(cat.next(family.id, -1), { en: "Previous room", ja: "前の間" }, 0) };
  bays[count - 1]!.append(doors.next!);
  bays[0]!.append(doors.prev!);
  const chapter = cat.chapter[family.chapter]!;
  $("room").innerHTML = `<span class="room-ja" lang="ja">${family.ja}の間</span><span class="room-en">${family.en} room · ${chapter.en} <span lang="ja">${chapter.ja}</span> · ${works.length}</span>`;
  const start = works.find((w) => w.id === crestId);
  if (start) faceWork(start, true);
  else {
    bay = 0;
    quarter = 0;
    pose(true);
  }
}

// ---------- standing, turning, walking ----------

const side = () => [0, 1, 0, -1][((quarter % 4) + 4) % 4] ?? 0;
const facing = () => works.find((w) => w.bay === bay && w.side === side()) ?? null;

function pose(instant = false) {
  const target = { z: -(bay + 0.5) * DEPTH, yaw: quarter * 90, x: 0, y: 0 };
  const work = facing();
  if (work) {
    // stand back just far enough for the scroll to fill the space between the bar and the placard
    const phone = camera.w <= 720;
    const top = 64, bottom = phone ? 312 : 296;
    const room = Math.max(200, camera.h - top - bottom);
    const distance = Math.min(WIDTH - 110, Math.max((WORK_H * camera.p) / room, (WORK_W * camera.p) / (camera.w * 0.86)));
    target.x = work.side * (WIDTH / 2 - distance);
    target.y = WORK_Y - ((top + room / 2 - camera.h / 2) * distance) / camera.p;
  }
  leave();
  camera.go(target, instant);
}

function leave() {
  if (!faced) return;
  faced.node.classList.remove("is-faced");
  if (faced.player.state === "playing") faced.player.still();
  faced = null;
  $("placard").hidden = true;
}

function arrive() {
  if (!family) return;
  for (const w of works) if (Math.abs(w.bay - bay) <= 3 && w.player.state === "empty") w.player.still();
  const work = facing();
  writeHash(family.id, work?.id);
  if (!work || work === faced) return;
  faced = work;
  work.node.classList.add("is-faced");
  const n = cat.name(work.id);
  const card = $("placard");
  card.querySelector(".pl-ja")!.textContent = n.ja;
  card.querySelector(".pl-kana")!.textContent = n.reading;
  card.querySelector(".pl-en")!.textContent = n.en;
  $("fav-slot").replaceChildren(favButton(work.id));
  $("caption").hidden = true;
  card.hidden = false;
  if (settings.get().trigger === "faced") work.player.play();
  else work.player.still();
}

const turnTo = (want: number) => {
  const delta = (((want - quarter) % 4) + 4) % 4;
  quarter += delta === 3 ? -1 : delta;
};

function faceWork(work: Work, instant = false) {
  bay = work.bay;
  turnTo(work.side === 1 ? 1 : 3);
  pose(instant);
}

async function through(which: Direction) {
  if (busy || !family || !doors[which]) return;
  busy = true;
  const target = cat.next(family.id, which === "next" ? 1 : -1);
  leave();
  doors[which].classList.add("open");
  turnTo(which === "next" ? 0 : 2);
  camera.go({ x: 0, y: 0, yaw: quarter * 90, z: which === "next" ? -bays.length * DEPTH + 120 : -120 });
  await wait(reduced.matches ? 0 : 900);
  $("veil").classList.add("on");
  await wait(reduced.matches ? 0 : 560);
  buildRoom(target, null);
  if (which === "prev") {
    bay = bays.length - 1;
    quarter = 2;
    pose(true);
  }
  $("veil").classList.remove("on");
  busy = false;
}
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

function act(name: string | undefined) {
  if (busy || !family) return;
  const q = ((quarter % 4) + 4) % 4;
  if (name === "left") quarter--;
  else if (name === "right") quarter++;
  else if (name === "forward" || name === "back") {
    const step = (q === 2 ? -1 : 1) * (name === "forward" ? 1 : -1);
    if (bay + step >= bays.length && q === 0) return through("next");
    if (bay + step < 0 && q === 2) return through("prev");
    bay = Math.max(0, Math.min(bays.length - 1, bay + step));
  } else if (name === "next" || name === "previous") {
    const step = name === "next" ? 1 : -1;
    const current = facing();
    const index = current ? current.index + step : step > 0 ? works.findIndex((w) => w.bay >= bay) : (works.findLast((w) => w.bay < bay)?.index ?? -1);
    if (index >= works.length || (index < 0 && step > 0)) return through("next");
    if (index < 0) return through("prev");
    return faceWork(works[index]!);
  } else if (name === "again") return faced?.player.play();
  pose();
}

// ---------- hands: keys, buttons, taps, swipes, the wheel ----------

$("pad").addEventListener("click", (event) => {
  const b = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-act]") : null;
  if (b) act(b.dataset.act);
});
$("again").addEventListener("click", () => act("again"));
addEventListener("keydown", (event) => {
  if ((event.target instanceof Element && event.target.matches("input")) || document.querySelector("dialog[open]") || !family) return;
  const keys: Record<string, string> = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "forward", w: "forward", ArrowDown: "back", s: "back", n: "next", p: "previous", " ": "again", Enter: "again" };
  const name = keys[event.key];
  if (!name) return;
  event.preventDefault();
  act(name);
});
let down: { x: number; y: number; target: EventTarget | null } | null = null;
$("view").addEventListener("pointerdown", (event) => (down = { x: event.clientX, y: event.clientY, target: event.target }));
$("view").addEventListener("pointerup", (event) => {
  if (!down) return;
  const dx = event.clientX - down.x, dy = event.clientY - down.y;
  const target = down.target;
  down = null;
  if (Math.hypot(dx, dy) < 12) {
    if (!(target instanceof Element)) return;
    const node = target.closest<HTMLElement>(".work");
    if (node) {
      const work = works[Number(node.dataset.index)]!;
      return work === faced ? work.player.play() : faceWork(work);
    }
    if (target.closest(".door")) return through(target.closest(".door") === doors.next ? "next" : "prev");
    return;
  }
  if (Math.abs(dx) > Math.abs(dy)) act(dx < 0 ? "right" : "left");
  else act(dy < 0 ? "forward" : "back");
});
let wheeled = 0;
$("view").addEventListener("wheel", (event) => {
  event.preventDefault();
  if (performance.now() - wheeled < 420 || Math.abs(event.deltaY) < 8) return;
  wheeled = performance.now();
  act(event.deltaY > 0 ? "forward" : "back");
}, { passive: false });
addEventListener("resize", () => family && pose(true));

favourites.on((id) => works.find((w) => w.id === id)?.node.classList.toggle("is-fav", favourites.has(id)));
settings.on((name) => {
  applyLook();
  if (name === "captions" && settings.get().captions === "off") $("caption").hidden = true;
  if (faced && name !== "ink" && name !== "paper" && name !== "captions") settings.get().trigger === "faced" || name !== "trigger" ? faced.player.play() : faced.player.still();
});

mountSettings($("open-settings"), $("settings"), settings, { inks: INKS, papers: PAPERS });
mountSignIn($("open-signin"), $("signin", "dialog"));
const finder = mountFinder($("finder", "dialog"), cat, { title: bi("Floor plan", "間取り"), roomWord: { en: "rooms", ja: "の間" }, onGo: (familyId, crestId) => enter(familyId, crestId) });
$("open-finder").addEventListener("click", () => finder.open(family?.chapter));

// ---------- the entrance ----------

function enter(familyId: string, crestId: string | null) {
  const splash = $("splash");
  if (!splash.hidden) {
    splashPlayer.halt();
    splash.classList.add("opening");
    setTimeout(() => (splash.hidden = true), reduced.matches ? 0 : 1700);
    for (const id of ["bar", "pad"]) $(id).hidden = false;
  }
  buildRoom(cat.family[familyId]!, crestId);
}

const SPLASH = ["gosan-no-kiri", "kikyo", "hidari-mitsu-tomoe", "maru-ni-tachibana", "mitsuba-aoi"].filter((id) => cat.crests[id]);
let turn = 0;
const splashSettings = { get: () => ({ ...settings.get(), speed: 1.6, loop: false, guides: true, pen: false, captions: "both", widths: false }) };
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
$("enter").addEventListener("click", () => enter("kiri", null));
const linked = readHash(cat);
if (linked) {
  $("splash").hidden = true;
  for (const id of ["bar", "pad"]) $(id).hidden = false;
  buildRoom(cat.family[linked.family]!, linked.crest);
} else splashPlayer.play();
