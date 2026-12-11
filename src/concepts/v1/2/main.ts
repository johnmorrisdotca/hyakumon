// The White Room: square galleries of eight framed crests. Stand in the middle, look around, step up to a work.
import { Camera, Player, bi, el, favButton, favourites, loadCatalogue, mountFinder, mountSettings, mountSignIn, place, readHash, reduced, showCaption, createSettings, writeHash } from "./core.js";

const INKS = [
  { en: "Black", ja: "黒", color: "#141414" },
  { en: "Red", ja: "赤", color: "#d3281d" },
  { en: "Cobalt blue", ja: "青", color: "#1d47a8" },
  { en: "Grey", ja: "灰色", color: "#6b6964" },
];
const PAPERS = [
  { en: "White", ja: "白", color: "#fbfaf7" },
  { en: "Cream", ja: "クリーム色", color: "#f3ecd9" },
  { en: "Pale grey", ja: "うすい灰色", color: "#e7e6e2" },
  { en: "Pale pink", ja: "うすい桃色", color: "#f6e3dc" },
];

const HALF = 800, TOP = -330, FLOOR = 230, MID = (TOP + FLOOR) / 2, FRAME = 300, WORK_Y = -44, PER_ROOM = 8;
// each wall: the normal pointing into the room, the direction that is "right" to someone facing it, and the yaw that faces it
const WALLS = {
  n: { nx: 0, nz: 1, tx: 1, tz: 0, ry: 0, yaw: 0 },
  e: { nx: -1, nz: 0, tx: 0, tz: 1, ry: -90, yaw: 90 },
  s: { nx: 0, nz: -1, tx: -1, tz: 0, ry: 180, yaw: 180 },
  w: { nx: 1, nz: 0, tx: 0, tz: -1, ry: 90, yaw: 270 },
};
type Wall = typeof WALLS[keyof typeof WALLS];
const SLOTS = [["n", -480], ["n", 0], ["n", 480], ["e", -340], ["s", -480], ["s", 0], ["s", 480], ["w", 340]] as const;
const on = (wall: Wall, t: number, inset: number, y: number) => ({ x: -wall.nx * HALF + wall.tx * t + wall.nx * inset, z: -wall.nz * HALF + wall.tz * t + wall.nz * inset, y, ry: wall.ry });

function $(id: string): HTMLElement;
function $<K extends keyof HTMLElementTagNameMap>(id: string, tag: K): HTMLElementTagNameMap[K];
function $(id: string, tag?: keyof HTMLElementTagNameMap) {
  const node = document.getElementById(id);
  if (!node || (tag && node.localName !== tag)) throw new Error(`Missing page element: ${id}`);
  return node;
}
const world = $("world");
const settings = createSettings("hyakumon.whiteroom.settings");
const cat = await loadCatalogue();
type Family = typeof cat.families[number];
interface Room { family: Family; part: number; parts: number; ids: string[]; index: number }
const rooms: Room[] = cat.families.flatMap((family) => {
  const parts = Math.ceil(family.crests.length / PER_ROOM);
  return Array.from({ length: parts }, (_, part) => ({ family, part, parts, index: -1, ids: family.crests.slice(part * PER_ROOM, (part + 1) * PER_ROOM) }));
});
rooms.forEach((room, index) => (room.index = index));

interface StopPosition { node: HTMLElement; wall: Wall; x: number; z: number; yaw: number }
interface Work extends StopPosition { kind: "work"; id: string; index: number; label: HTMLElement; player: Player }
interface Door extends StopPosition { kind: "door"; step: number; target: Room }
type Stop = Work | Door;
let room: Room | null = null, works: Work[] = [], doors: Door[] = [], aim: Stop | null = null, faced: Work | null = null;
let close = false, dragging = false, busy = false;

const applyLook = () => {
  const s = settings.get();
  document.documentElement.style.setProperty("--ink", INKS[s.ink]?.color ?? INKS[0]!.color);
  document.documentElement.style.setProperty("--paper", PAPERS[s.paper]?.color ?? PAPERS[0]!.color);
};
const camera = new Camera($("view"), $("rig"), { rate: 5, onSettle: () => arrive() });
const near = (yaw: number) => yaw + 360 * Math.round((camera.to.yaw - yaw) / 360);
const small = () => camera.w <= 720;
const piece = (cls: string, html = "") => el(`<div class="piece ${cls}">${html}</div>`);
const code = (work: Pick<Work, "index">) => `${String(room!.family.no).padStart(3, "0")}–${String(room!.part * PER_ROOM + work.index + 1).padStart(2, "0")}`;

// ---------- building a gallery ----------

function buildRoom(next: Room, crestId: string | null) {
  for (const w of works) w.player.halt();
  room = next;
  world.innerHTML = "";
  const f = room.family;
  for (const wall of Object.values(WALLS)) world.append(place(piece("wall"), { ...on(wall, 0, 0, MID), w: HALF * 2, h: FLOOR - TOP }));
  world.append(place(piece("floor", `<span class="floor-mark" lang="ja">${f.ja}</span>`), { y: FLOOR, rx: 90, w: HALF * 2, h: HALF * 2 }), place(piece("ceiling"), { y: TOP, rx: 90, w: HALF * 2, h: HALF * 2 }));

  works = room.ids.map((id, index) => {
    const [side, t] = SLOTS[index]!;
    const wall = WALLS[side];
    const n = cat.name(id);
    const at = on(wall, t, 4, WORK_Y);
    const node = place(piece("work", `<div class="mat"><div class="sheet"><div class="crest"></div></div></div>`), { ...at, w: FRAME, h: FRAME });
    node.dataset.index = String(index);
    const label = place(piece("label", `<b>${code({ index })}</b><span class="ja" lang="ja">${n.ja}</span><span class="kana" lang="ja">${n.reading}</span><span class="en">${n.en}</span>`), { ...on(wall, t + FRAME / 2 + 96, 2, WORK_Y + FRAME / 2 - 62), w: 150, h: 124 });
    label.classList.toggle("is-fav", favourites.has(id));
    world.append(place(piece("glow"), { ...on(wall, t, 1, WORK_Y - 20), w: 760, h: 540 }), node, label);
    const player = new Player(node.querySelector<HTMLDivElement>(".crest")!, id, settings, (caption) => {
      if (faced !== work) return;
      showCaption($("caption"), caption, settings);
    });
    const work: Work = { kind: "work", id, index, node, wall, label, player, x: at.x, z: at.z, yaw: (Math.atan2(at.x, -at.z) * 180) / Math.PI };
    player.still();
    return work;
  });

  doors = ([["e", 340, 1], ["w", -340, -1]] as const).map(([side, t, step]) => {
    const wall = WALLS[side];
    const target = rooms[(next.index + step + rooms.length) % rooms.length]!;
    const at = on(wall, t, 1, FLOOR - 218);
    const node = place(piece("door"), { ...at, w: 250, h: 436 });
    const part = target.parts > 1 ? ` ${target.part + 1}/${target.parts}` : "";
    world.append(node, place(piece("sign", `<b>${step > 0 ? "→" : "←"} ${String(target.family.no).padStart(3, "0")}</b><span class="ja" lang="ja">${target.family.ja}${part}</span><span>${target.family.en} · ${step > 0 ? "Next gallery" : "Previous gallery"} <span lang="ja">${step > 0 ? "次の展示室" : "前の展示室"}</span></span>`), { ...on(wall, t - Math.sign(t) * 232, 2, WORK_Y + 54), w: 184, h: 110 }));
    const door: Door = { kind: "door", node, wall, step, target, x: at.x, z: at.z, yaw: (Math.atan2(at.x, -at.z) * 180) / Math.PI };
    node.dataset.door = String(step);
    return door;
  });

  const chapter = cat.chapter[f.chapter]!;
  const part = room.parts > 1 ? ` ${room.part + 1}/${room.parts}` : "";
  $("room").innerHTML = `<span class="room-ja" lang="ja"><b>${String(f.no).padStart(3, "0")}</b>${f.ja}${part}</span><span class="room-en">${f.en} · ${chapter.en} <span lang="ja">${chapter.ja}</span></span>`;
  leave();
  close = false;
  face(works.find((w) => w.id === crestId) ?? works[0], small() || Boolean(crestId), true);
}

// ---------- looking, stepping up, stepping back ----------

function face(target: Stop | undefined, closer = close, instant = false) {
  if (!target) return;
  aim = target;
  close = closer && target.kind === "work";
  leave(target);
  if (!close) return camera.go({ x: 0, y: 0, z: 0, yaw: near(target.yaw) }, instant);
  const top = 70, bottom = small() ? 150 : 130;
  const space = Math.max(200, camera.h - top - bottom);
  const distance = Math.min(HALF * 2 - 160, Math.max((FRAME * 1.12 * camera.p) / space, (FRAME * camera.p) / (camera.w * 0.84)));
  camera.go({ x: target.x + target.wall.nx * distance, z: target.z + target.wall.nz * distance, y: WORK_Y - ((top + space / 2 - camera.h / 2) * distance) / camera.p, yaw: near(target.wall.yaw) }, instant);
}

function leave(keep?: Stop) {
  if (!faced || faced === keep) return;
  faced.node.classList.remove("is-faced");
  if (faced.player.state === "playing") faced.player.still();
  faced = null;
  $("name").innerHTML = "";
  $("caption").hidden = true;
  $("actions").hidden = true;
  $("hint").hidden = false;
}

function arrive() {
  if (!room || dragging || busy) return;
  const turn = (yaw: number) => Math.abs(((yaw - camera.now.yaw + 540) % 360) - 180);
  const work = close && aim?.kind === "work" ? aim : works.find((w) => turn(w.yaw) < 7 && !close);
  writeHash(room.family.id, work?.id);
  if (!work) return leave();
  if (work === faced) return;
  leave();
  faced = work;
  work.node.classList.add("is-faced");
  const n = cat.name(work.id);
  $("name").innerHTML = `<b>${code(work)}</b><span class="ja" lang="ja">${n.ja}</span><span class="kana" lang="ja">${n.reading}</span><span class="en">${n.en}</span>`;
  $("fav-slot").replaceChildren(favButton(work.id));
  $("hint").hidden = true;
  $("actions").hidden = false;
  if (settings.get().trigger === "faced") work.player.play();
  else work.player.still();
}

function snap() {
  const turn = (t: Stop) => Math.abs(((t.yaw - camera.now.yaw + 540) % 360) - 180);
  const target = [...works, ...doors].sort((a, b) => turn(a) - turn(b))[0];
  if (target && turn(target) < 24) face(target, small());
  else {
    aim = null;
    arrive();
  }
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function through(door: Door | undefined) {
  if (busy || !door) return;
  busy = true;
  leave();
  close = false;
  camera.go({ x: door.x + door.wall.nx * 150, z: door.z + door.wall.nz * 150, y: 0, yaw: near(door.wall.yaw) });
  await wait(reduced.matches ? 0 : 650);
  $("veil").classList.add("on");
  await wait(reduced.matches ? 0 : 460);
  busy = false;
  const from = room;
  buildRoom(door.target, null);
  if (door.step < 0 && from) face(works[works.length - 1], small(), true);
  $("veil").classList.remove("on");
}

function act(name: string | undefined) {
  if (busy || !room) return;
  if (name === "next" || name === "previous") {
    const step = name === "next" ? 1 : -1;
    const from = aim?.kind === "work" ? aim.index : step > 0 ? -1 : works.length;
    const index = from + step;
    if (index >= works.length) return through(doors[0]);
    if (index < 0) return through(doors[1]);
    return face(works[index], close || small());
  }
  if (name === "forward" && aim) return aim.kind === "door" ? through(aim) : face(aim, true);
  if (name === "back" && aim) return face(aim, false);
  if (name === "again") faced?.player.play();
}

// ---------- hands ----------

$("strip").addEventListener("click", (event) => {
  const b = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-act]") : null;
  if (b) act(b.dataset.act);
});
$("again").addEventListener("click", () => act("again"));
$("back").addEventListener("click", () => act(close ? "back" : "forward"));
addEventListener("keydown", (event) => {
  if ((event.target instanceof Element && event.target.matches("input")) || document.querySelector("dialog[open]") || !room) return;
  const keys: Record<string, string> = { ArrowLeft: "previous", a: "previous", ArrowRight: "next", d: "next", ArrowUp: "forward", w: "forward", ArrowDown: "back", s: "back", n: "next", p: "previous", " ": "again", Enter: "again" };
  const name = keys[event.key];
  if (!name) return;
  event.preventDefault();
  act(name);
});

const view = $("view");
let down: { x: number; y: number; yaw: number; target: EventTarget | null } | null = null;
const degreesPerPixel = () => ((2 * Math.atan(camera.w / 2 / camera.p) * 180) / Math.PI / camera.w) * 1.15;
const lookTo = (yaw: number) => {
  camera.now.yaw = camera.to.yaw = yaw;
  close = false;
  camera.go({ x: 0, y: 0, z: 0 });
  if (camera.settled) camera.apply();
};
view.addEventListener("pointerdown", (event) => {
  down = { x: event.clientX, y: event.clientY, yaw: camera.now.yaw, target: event.target };
  view.setPointerCapture?.(event.pointerId);
});
view.addEventListener("pointermove", (event) => {
  if (!down || busy) return;
  const dx = event.clientX - down.x;
  if (!dragging && Math.hypot(dx, event.clientY - down.y) < 8) return;
  dragging = true;
  view.classList.add("dragging");
  lookTo(down.yaw - dx * degreesPerPixel());
});
const release = (event: PointerEvent) => {
  if (!down) return;
  const { target } = down;
  down = null;
  view.classList.remove("dragging");
  if (dragging) {
    dragging = false;
    return snap();
  }
  if (busy) return;
  const hit = document.elementFromPoint(event.clientX, event.clientY) ?? target;
  if (!(hit instanceof Element)) return;
  const node = hit.closest<HTMLElement>(".work");
  if (node) {
    const work = works[Number(node.dataset.index)]!;
    return work === faced && close ? work.player.play() : face(work, true);
  }
  const door = hit.closest?.(".door");
  if (door) return through(doors.find((d) => d.node === door));
  if (close && aim) face(aim, false);
};
view.addEventListener("pointerup", release);
view.addEventListener("pointercancel", () => {
  down = null;
  if (dragging) {
    dragging = false;
    snap();
  }
});
let wheelTimer = 0;
view.addEventListener("wheel", (event) => {
  event.preventDefault();
  if (busy) return;
  dragging = true;
  lookTo(camera.now.yaw + (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * 0.06);
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => {
    dragging = false;
    snap();
  }, 260);
}, { passive: false });
addEventListener("resize", () => aim && face(aim, close, true));

favourites.on((id) => works.find((w) => w.id === id)?.label.classList.toggle("is-fav", favourites.has(id)));
settings.on((name) => {
  applyLook();
  if (name === "captions" && settings.get().captions === "off") $("caption").hidden = true;
  if (faced && name !== "ink" && name !== "paper" && name !== "captions") settings.get().trigger === "faced" || name !== "trigger" ? faced.player.play() : faced.player.still();
});

mountSettings($("open-settings"), $("settings"), settings, { inks: INKS, papers: PAPERS });
mountSignIn($("open-signin"), $("signin", "dialog"));
const finder = mountFinder($("finder", "dialog"), cat, { title: bi("Directory", "館内案内"), roomWord: { en: "galleries", ja: "室" }, onGo: (familyId, crestId) => enter(familyId, crestId) });
$("open-finder").addEventListener("click", () => finder.open(room?.family.chapter));

// ---------- the entrance ----------

function enter(familyId: string, crestId: string | null) {
  const splash = $("splash");
  if (!splash.hidden) {
    splashPlayer.halt();
    splash.classList.add("opening");
    setTimeout(() => (splash.hidden = true), reduced.matches ? 0 : 1400);
    for (const id of ["bar", "strip"]) $(id).hidden = false;
  }
  const destination = rooms.find((r) => r.family.id === familyId && (!crestId || r.ids.includes(crestId)));
  if (destination) buildRoom(destination, crestId);
}

const SPLASH = ["hidari-mitsu-tomoe", "kikyo", "maru-ni-chigai-takanoha", "ume-bachi", "janome"].filter((id) => cat.crests[id]);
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
$("enter").addEventListener("click", () => enter("tomoe", null));
const linked = readHash(cat);
if (linked) {
  $("splash").hidden = true;
  for (const id of ["bar", "strip"]) $(id).hidden = false;
  enter(linked.family, linked.crest);
} else splashPlayer.play();
