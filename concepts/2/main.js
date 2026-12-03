// The White Room: square galleries of framed crests. Stand in the middle, look around, step up to a work, look up to see
// the whole room. After the 147 family galleries come the Tower of Complexity and the Hall of Samurai.
import { Camera, Player, SHARE_ICON, bi, book, complexity, complexityLine, crestSvg, el, esc, fillMarks, keepButton, likeButton, likes, loadCatalogue, mark, mountFinder, mountSettings, mountSignIn, pad, place, reduced, thousands, showCaption, createSettings, shareCrest, writeCrest, writeHash } from "./core.js";
import { HOUSES, TOWER } from "./halls.js";
import { mountPoster } from "./poster.js";
import { mountPages } from "./pages.js";
import { mountFocus } from "./focus.js";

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

const HALF = 800, TOP = -330, FLOOR = 230, MID = (TOP + FLOOR) / 2, FRAME = 300, WORK_Y = -44;
// each wall: the normal pointing into the room, the direction that is "right" to someone facing it, and the yaw that faces it
const WALLS = {
  n: { nx: 0, nz: 1, tx: 1, tz: 0, ry: 0, yaw: 0 },
  e: { nx: -1, nz: 0, tx: 0, tz: 1, ry: -90, yaw: 90 },
  s: { nx: 0, nz: -1, tx: -1, tz: 0, ry: 180, yaw: 180 },
  w: { nx: 1, nz: 0, tx: 0, tz: -1, ry: 90, yaw: 270 },
};
// where works hang, clockwise from the north wall, and where the two doorways are: the way on (east) and the way back (west)
const EIGHT = { slots: [["n", -480], ["n", 0], ["n", 480], ["e", -340], ["s", -480], ["s", 0], ["s", 480], ["w", 340]], on: ["e", 340], back: ["w", -340], signAbove: false };
const GOLD = { slots: [["n", -520], ["n", 0], ["n", 520], ["e", -340], ["s", -520], ["s", 0], ["s", 520], ["w", 340]], on: ["e", 340], back: ["w", -340], signAbove: false };
const TEN = { slots: [["n", -500], ["n", 0], ["n", 500], ["e", -520], ["e", -40], ["s", -500], ["s", 0], ["s", 500], ["w", 40], ["w", 520]], on: ["e", 490], back: ["w", -490], signAbove: true };
const at = (wall, t, inset, y) => ({ x: -wall.nx * HALF + wall.tx * t + wall.nx * inset, z: -wall.nz * HALF + wall.tz * t + wall.nz * inset, y, ry: wall.ry });

const $ = (id) => document.getElementById(id);
const world = $("world");
const settings = createSettings("hyakumon.whiteroom.settings");
const cat = loadCatalogue();

// ---------- the rooms, in the order the doors lead through them ----------

const rooms = [];
for (const family of cat.families) {
  const parts = Math.ceil(family.crests.length / 8);
  const chapter = cat.chapter[family.chapter];
  for (let part = 0; part < parts; part++)
    rooms.push({
      kind: "gallery", go: family.id, family, layout: EIGHT, no: pad(family.no), floorMark: family.ja,
      ja: family.ja + (parts > 1 ? ` ${part + 1}/${parts}` : ""), en: family.en, sub: `${chapter.en} <span lang="ja">${chapter.ja}</span>`,
      works: family.crests.slice(part * 8, part * 8 + 8).map((id, i) => ({ id, code: `${pad(family.no)}–${pad(part * 8 + i + 1, 2)}` })),
    });
}
for (let floor = 1; floor <= 10; floor++)
  rooms.push({
    kind: "tower", go: `tower/${floor}`, layout: TEN, no: `${floor}F`, floorMark: `${floor}F`, floor,
    ja: `複雑な紋の塔 ${floor}階`, en: `Tower of Complexity, floor ${floor}`, sub: bi("Each floor is harder to draw than the one below.", "上の階ほど、描くのがむずかしい紋です。"),
    works: TOWER.slice((floor - 1) * 10, floor * 10).map((stats, i) => ({ id: stats.id, stats, code: `${floor}F–${pad(i + 1, 2)}` })),
  });
{
  // houses are hung together: a house's crests are never split between two rooms
  const bays = [[]];
  for (const house of HOUSES) {
    if (bays.at(-1).length + house.crests.length > 8) bays.push([]);
    for (const id of house.crests) bays.at(-1).push({ id, house });
  }
  let n = 0;
  bays.forEach((works, i) =>
    rooms.push({
      kind: "samurai", go: `samurai/${i + 1}`, layout: EIGHT, no: "侍", floorMark: "侍",
      ja: `侍の間 ${i + 1}/${bays.length}`, en: "Hall of Samurai", sub: bi("Crests of warrior houses", "武家の家紋"),
      works: works.map((w) => ({ ...w, code: `侍–${pad(++n, 2)}` })),
    }),
  );
}
// The Golden Room: a period room standing in one white gallery, and three gold rooms inside it. What hangs inside is
// worked out here, not typed: the 24 motifs with the most versions in the crest books, each in its plain form (the family's
// base crest), the most-drawn first. The first of each eight is drawn in the round window.
const classics = [...cat.families].sort((a, b) => b.crests.length - a.crests.length).slice(0, 24);
rooms.push({ kind: "hall", go: "pavilion", layout: EIGHT, no: "金", floorMark: "金", ja: "黄金の間", en: "The Golden Room", sub: bi("A golden room built inside the white gallery. Step in.", "白い展示室の中に建てた黄金の間です。どうぞ中へ。"), works: [] });
const inner = [0, 1, 2].map((i) => ({
  kind: "pavilion", go: `pavilion/${i + 1}`, layout: GOLD, no: "金", floorMark: "", inside: true,
  ja: `黄金の間 第${["一", "二", "三"][i]}室`, en: `The Golden Room, room ${i + 1}`, sub: bi("The best-loved motifs, each in its plain form", "いちばん親しまれてきた紋を、もとの形で"),
  works: classics.slice(i * 8, i * 8 + 8).map((f, k) => ({ id: f.base, code: `金–${pad(i * 8 + k + 1, 2)}`, round: k === 1 })),
}));
// in each room the round window is the middle of the north wall, so the first of the eight goes there
for (const r of inner) [r.works[0], r.works[1]] = [{ ...r.works[1], round: false }, { ...r.works[0], round: true }];
const main = rooms.slice();
rooms.push(...inner);
rooms.forEach((room, index) => (room.index = index));
/** The room a doorway leads to. The galleries are one ring; the pavilion's rooms lead on to each other and, at both ends, back out. */
function beyond(from, step) {
  if (!from.inside) return main[(main.indexOf(from) + step + main.length) % main.length];
  return inner[inner.indexOf(from) + step] ?? main.find((r) => r.kind === "hall");
}

/** The room and the work an address names: "kiri", "kiri/gosan-no-kiri", "tower/3", "samurai/2/mitsuba-aoi". */
function find(path) {
  const [first, second, third] = String(path ?? "").split("/");
  if (first === "tower" || first === "samurai" || first === "pavilion") {
    const room = rooms.find((r) => r.go === `${first}/${second}`) ?? rooms.find((r) => r.go === first) ?? rooms.find((r) => r.kind === first);
    return room && { room, id: third ?? null };
  }
  if (!cat.family[first]) return null;
  const room = rooms.find((r) => r.go === first && (!second || r.works.some((w) => w.id === second)));
  return room && { room, id: second ?? null };
}

// ---------- state ----------

let room = null, works = [], doors = [], aim = null, faced = null, close = false, dragging = false, busy = false, gridOpen = false, bigOpen = false, shown = false;

const applyLook = () => {
  const s = settings.get();
  document.documentElement.style.setProperty("--ink", INKS[s.ink]?.color ?? INKS[0].color);
  document.documentElement.style.setProperty("--paper", PAPERS[s.paper]?.color ?? PAPERS[0].color);
};
const camera = new Camera($("view"), $("rig"), { rate: 5, onSettle: () => arrive() });
const near = (yaw) => yaw + 360 * Math.round((camera.to.yaw - yaw) / 360);
const small = () => camera.w <= 720;
const piece = (cls, html = "") => el(`<div class="piece ${cls}">${html}</div>`);
const wait = (ms) => new Promise((done) => setTimeout(done, reduced.matches ? 0 : ms));

// ---------- what is written beside a work, and under it in the strip ----------

function nameHtml(work) {
  const n = cat.name(work.id);
  if (work.house) return `<b>${work.code}</b><span class="ja" lang="ja">${esc(work.house.ja)}</span><span class="kana" lang="ja">${esc(work.house.reading)}</span><span class="en">${esc(work.house.en)}</span>${work.house.note ? `<span class="sub"><span lang="ja">${esc(work.house.note.ja)}</span> ${esc(work.house.note.en)}</span>` : ""}<span class="sub"><span lang="ja">${esc(n.ja)}</span> ${esc(n.en)}</span>`;
  return `<b>${work.code}</b><span class="ja" lang="ja">${esc(n.ja)}</span><span class="kana" lang="ja">${esc(n.reading)}</span><span class="en">${esc(n.en)}</span>`;
}
function labelHtml(work) {
  let more = complexityLine(cat, work.id);
  if (work.stats) {
    const s = work.stats;
    more += `<span class="counts">${bi("arcs", "弧")} ${thousands(s.arcs)} · ${bi("circles", "円")} ${thousands(s.circles)} · ${bi("lines", "直線")} ${thousands(s.lines)}<br />${bi("compass widths", "コンパスの幅")} ${thousands(s.widths)}</span>`;
  }
  if (work.house) more = `<span class="notes">${bi("Notes coming", "解説は準備中")}</span>`;
  return nameHtml(work) + more;
}

// ---------- building a room ----------

function buildRoom(next, id) {
  for (const w of works) w.player.halt();
  room = next;
  world.innerHTML = "";
  world.className = room.kind;
  const { layout } = room;
  for (const wall of Object.values(WALLS)) world.append(place(piece("wall"), { ...at(wall, 0, 0, MID), w: HALF * 2, h: FLOOR - TOP }));
  world.append(place(piece("floor", `<span class="floor-mark" lang="ja">${room.floorMark}</span>`), { y: FLOOR, rx: 90, w: HALF * 2, h: HALF * 2 }), place(piece("ceiling"), { y: TOP, rx: 90, w: HALF * 2, h: HALF * 2 }));

  const tall = room.kind !== "gallery";
  works = room.works.map((data, index) => {
    const [side, t] = layout.slots[index];
    const wall = WALLS[side];
    // in the pavilion a work is a hanging scroll, or the round window
    const [w, h] = room.kind !== "pavilion" ? [FRAME, FRAME] : data.round ? [430, 430] : [240, 372];
    const spot = at(wall, t, 4, WORK_Y);
    const node = place(piece(data.round ? "work window" : "work", `<div class="mat"><div class="sheet"><div class="crest"></div></div></div>`), { ...spot, w, h });
    const work = { ...data, kind: "work", index, node, wall, w, h, x: spot.x, z: spot.z, yaw: (Math.atan2(spot.x, -spot.z) * 180) / Math.PI };
    node.dataset.index = index;
    const height = tall ? 190 : 140;
    work.label = place(piece("label", labelHtml(work)), { ...at(wall, t + w / 2 + (room.kind === "pavilion" ? 86 : 96), 2, WORK_Y + h / 2 - height / 2), w: 150, h: height });
    work.label.classList.toggle("is-kept", book.has(work.id));
    world.append(place(piece("glow"), { ...at(wall, t, 1, WORK_Y - 20), w: 760, h: 540 }), node, work.label);
    work.player = new Player(node.querySelector(".crest"), work.id, settings, (caption) => faced === work && showCaption($("caption"), caption, settings));
    work.player.still();
    return work;
  });

  doors = [["on", 1], ["back", -1]].map(([name, step]) => {
    const [side, t] = layout[name];
    const wall = WALLS[side];
    const target = beyond(room, step);
    const stairs = room.kind === "tower" && target.kind === "tower";
    const spot = at(wall, t, 1, FLOOR - 218);
    const node = place(piece(stairs ? `door stairs ${step > 0 ? "up" : "down"}` : "door"), { ...spot, w: 250, h: 436 });
    const out = room.inside && !target.inside;
    const words = out ? bi("Way out, to the white gallery", "出口：白い展示室へ") : stairs ? (step > 0 ? bi("Stairs up", "上の階へ") : bi("Stairs down", "下の階へ")) : step > 0 ? bi("Next room", "次の部屋") : bi("Previous room", "前の部屋");
    const sign = piece("sign", `<b>${stairs ? (step > 0 ? "↑" : "↓") : step > 0 ? "→" : "←"} ${target.no}</b><span class="ja" lang="ja">${target.ja}</span><span>${target.en}</span><span>${words}</span>`);
    world.append(node, place(sign, layout.signAbove ? { ...at(wall, t + 30, 2, FLOOR - 436 - 60), w: 300, h: 104 } : { ...at(wall, t - Math.sign(t) * 232, 2, WORK_Y + 54), w: 184, h: 118 }));
    node.dataset.door = name;
    return { kind: "door", name, node, wall, step, target, stairs, x: spot.x, z: spot.z, yaw: (Math.atan2(spot.x, -spot.z) * 180) / Math.PI };
  });

  if (room.kind === "hall") {
    // the pavilion's front stands out from the north wall, on a low deck, with returns back to the wall
    const K = 0.74;
    const front = place(piece("front", `<i class="eave"></i><span class="plaque" lang="ja">黄金の間</span><div class="bays"><i class="side"><b></b></i><div class="leaves"><i></i><i></i></div><i class="side"><b></b></i></div><i class="sill"></i>`), { y: FLOOR - 255 * K, z: -HALF + 170, w: 1020, h: 510 });
    front.style.transform += ` scale(${K})`;
    front.dataset.door = "in";
    world.append(
      front,
      place(piece("front-side"), { x: -470 * K, y: FLOOR - 205 * K, z: -HALF + 85, ry: 90, w: 170, h: 410 * K }),
      place(piece("front-side"), { x: 470 * K, y: FLOOR - 205 * K, z: -HALF + 85, ry: -90, w: 170, h: 410 * K }),
      place(piece("deck"), { y: FLOOR - 1, z: -HALF + 240, rx: 90, w: 1100 * K, h: 140 }),
      place(piece("sign", `<b lang="ja">黄金の間</b><span>The Golden Room</span><span>${bi("A period room. Step inside.", "中へどうぞ。")}</span>`), { ...at(WALLS.n, 500, 2, WORK_Y + 40), w: 190, h: 110 }),
    );
    doors.push({ kind: "door", name: "in", node: front, wall: WALLS.n, step: 1, target: inner[0], stairs: false, slides: true, x: 0, z: -HALF + 170, yaw: 0 });
  }

  $("room").innerHTML = `<span class="room-ja" lang="ja"><b>${room.no}</b>${room.ja}</span><span class="room-en">${room.en} · ${room.sub}</span>`;
  likes.readRoom(room.works.map((w) => w.id));
  leave();
  close = false;
  const start = works.find((w) => w.id === id) ?? works[room.kind === "pavilion" ? 1 : 0] ?? doors.at(-1);
  camera.go({ pitch: 0 }, true);
  face(start, small() || Boolean(id), true);
}

// ---------- looking, stepping up, stepping back ----------

function face(target, closer = close, instant = false) {
  aim = target;
  close = closer && target.kind === "work";
  leave(target);
  if (!close) return camera.go({ x: 0, y: 0, z: 0, pitch: 0, yaw: near(target.yaw) }, instant);
  const top = 70, bottom = small() ? 160 : 130;
  const space = Math.max(200, camera.h - top - bottom);
  const distance = Math.min(HALF * 2 - 160, Math.max((target.h * 1.12 * camera.p) / space, (target.w * camera.p) / (camera.w * 0.84)));
  camera.go({ x: target.x + target.wall.nx * distance, z: target.z + target.wall.nz * distance, y: WORK_Y - ((top + space / 2 - camera.h / 2) * distance) / camera.p, pitch: 0, yaw: near(target.wall.yaw) }, instant);
}

function leave(keep) {
  if (!faced || faced === keep) return;
  faced.node.classList.remove("is-faced");
  faced.label.classList.remove("near");
  if (faced.player.state === "playing") faced.player.still();
  faced = null;
  shown = settings.get().finish === "construction";
  $("show-construction").setAttribute("aria-pressed", String(shown));
  $("name").innerHTML = "";
  $("name").hidden = true;
  $("caption").hidden = true;
  $("actions").hidden = true;
  $("hint").hidden = false;
}

function arrive() {
  if (!room || dragging || busy || gridOpen) return;
  const turn = (yaw) => Math.abs(((yaw - camera.now.yaw + 540) % 360) - 180);
  const work = close && aim?.kind === "work" ? aim : works.find((w) => turn(w.yaw) < 7 && !close && camera.now.pitch < 10);
  writeHash(room.kind === "gallery" ? room.go + (work ? "/" + work.id : "") : room.go + (work ? "/" + work.id : ""));
  if (!work) return leave();
  if (work === faced) return;
  leave();
  faced = work;
  work.node.classList.add("is-faced");
  // stepped up close, the label says its complexity in full; from the middle of the room it keeps to the thin bar
  work.label.classList.toggle("near", close);
  $("name").innerHTML = nameHtml(work);
  $("name").hidden = false;
  $("like-slot").replaceChildren(likeButton(work.id));
  $("keep-slot").replaceChildren(keepButton(work.id));
  $("hint").hidden = true;
  $("actions").hidden = false;
  if (settings.get().trigger === "faced") work.player.play();
}

function snap() {
  const turn = (t) => Math.abs(((t.yaw - camera.now.yaw + 540) % 360) - 180);
  const target = [...works, ...doors].sort((a, b) => turn(a) - turn(b))[0];
  if (target && turn(target) < 24) face(target, small());
  else {
    aim = null;
    camera.go({ pitch: 0 });
  }
}

async function through(door) {
  if (busy) return;
  busy = true;
  leave();
  close = false;
  if (door.slides) door.node.classList.add("open");
  camera.go({ x: door.x + door.wall.nx * (door.slides ? 330 : 150), z: door.z + door.wall.nz * (door.slides ? 330 : 150), y: 0, pitch: 0, yaw: near(door.wall.yaw) });
  await wait(door.slides ? 1000 : 650);
  if (door.slides) camera.go({ z: door.z + 60 });
  // between two floors of the tower you climb: the view rises, or sinks, as the light closes over it
  if (door.stairs) camera.go({ y: door.step > 0 ? -210 : 150, pitch: door.step > 0 ? 16 : -12, x: door.x - door.wall.nx * 40, z: door.z - door.wall.nz * 40 });
  $("veil").classList.add("on");
  await wait(door.stairs ? 620 : 460);
  busy = false;
  buildRoom(door.target, null);
  if (door.step < 0 && works.length && !(door.target.kind === "hall")) face(works.at(-1), small(), true);
  if (door.stairs && !reduced.matches) {
    camera.now.y = door.step > 0 ? 170 : -170;
    camera.go({ y: camera.to.y });
  }
  $("veil").classList.remove("on");
}

/** What the arrow keys step through: the way back, each work in turn, the way on. Past either end, you go through that door. */
const ring = () => [doors[1], ...works, ...doors.slice(2), doors[0]];

function act(name) {
  if (busy || !room || bigOpen) return;
  if (gridOpen) return name === "back" || name === "grid" ? closeGrid(null) : undefined;
  if (name === "next" || name === "previous") {
    const step = name === "next" ? 1 : -1;
    const stops = ring();
    const from = aim ? stops.indexOf(aim) : step > 0 ? 0 : stops.length - 1;
    const target = stops[from + step];
    if (!target) return through(doors[step > 0 ? 0 : 1]);
    return face(target, close || small());
  }
  if (name === "nextRoom") return through(doors[0]);
  if (name === "previousRoom") return through(doors[1]);
  if (name === "enter" && aim) return aim.kind === "door" ? through(aim) : face(aim, !close);
  if (name === "up") return openGrid();
  if (name === "back" && aim && close) return face(aim, false);
  if (name === "again") { shown = settings.get().finish === "construction"; $("show-construction").setAttribute("aria-pressed", String(shown)); return faced?.player.play(); }
  if (name === "construction") return toggleConstruction();
  if (name === "grid") return openGrid();
  if (name === "big") return openBig();
  if (name === "poster" && current()) return poster.open(current().id, { label: bi("Back to the gallery", "展示室にもどる"), onBack: () => {} });
}

// ---------- the whole room at once: the visual index you find by looking up ----------

function openGrid() {
  if (gridOpen || busy || !room || !works.length) return;
  gridOpen = true;
  const from = faced ?? (aim?.kind === "work" ? aim : null);
  leave();
  close = false;
  camera.go({ x: 0, y: 0, z: 0, pitch: 64 });
  $("grid-title").innerHTML = `<b>${room.no}</b><span lang="ja">${room.ja}</span><span class="en">${room.en}</span><small>${bi(`${works.length} works`, `${works.length}点`)}</small>`;
  const tiles = $("tiles");
  tiles.className = `tiles n${works.length > 8 ? 10 : 8}`;
  tiles.innerHTML = works
    .map((w, i) => {
      const n = cat.name(w.id);
      const head = w.house ? `<span class="ja" lang="ja">${esc(w.house.ja)}</span><span class="en">${esc(w.house.en)} · <span lang="ja">${esc(n.ja)}</span></span>` : `<span class="ja" lang="ja">${esc(n.ja)}</span><span class="en">${esc(n.en)}</span>`;
      return `<button type="button" class="tile${w === from ? " from" : ""}" data-index="${i}" style="--i:${i}"><span class="tile-sheet"><span class="crest"></span></span><span class="tile-name"><b>${w.code}</b>${head}${w === from ? `<em>${bi("The crest you were at", "さっきの紋")}</em>` : ""}</span></button>`;
    })
    .join("");
  tiles.querySelectorAll(".crest").forEach((host, i) => new Player(host, works[i].id, settings).still());
  const grid = $("grid");
  grid.hidden = false;
  requestAnimationFrame(() => grid.classList.add("open"));
  $("corner").hidden = true;
}

async function closeGrid(index) {
  if (!gridOpen) return;
  const grid = $("grid");
  grid.classList.remove("open");
  gridOpen = false;
  $("corner").hidden = false;
  // come back down from the ceiling, face-on to the work that was chosen
  const target = index == null ? (aim ?? works[0]) : works[index];
  if (index != null) {
    aim = target;
    camera.now.yaw = camera.to.yaw = near(target.wall.yaw);
  }
  face(target, index != null || small());
  await wait(520);
  if (!gridOpen) grid.hidden = true;
}

// ---------- one crest, as large as the screen ----------

let bigPlayer = null;
function openBig() {
  const work = faced ?? (aim?.kind === "work" ? aim : null);
  if (!work || bigOpen) return;
  bigOpen = true;
  const big = $("big");
  big.hidden = false;
  $("big-name").innerHTML = nameHtml(work);
  $("big-caption").hidden = true;
  bigPlayer = new Player($("big-crest"), work.id, settings, (caption) => showCaption($("big-caption"), caption, settings));
  bigPlayer.play();
  // the browser's own full screen where it is allowed; the page-filling view is already there if it is not
  try {
    big.requestFullscreen?.()?.catch?.(() => {});
  } catch {
    /* refused, as in a sandboxed frame */
  }
}
function closeBig() {
  if (!bigOpen) return;
  bigOpen = false;
  bigPlayer?.halt();
  $("big-crest").innerHTML = "";
  $("big").hidden = true;
  try {
    if (document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => {});
  } catch {
    /* nothing to leave */
  }
}
document.addEventListener("fullscreenchange", () => !document.fullscreenElement && closeBig());

// ---------- a crest's own poster, and photographs ----------

const poster = mountPoster($("xposter"), $("photo"), { cat, settings, onWall: (id) => goTo(`${cat.familyOf[id]}/${id}`), onFocus: (id) => focusOn(id, "sun"), onShare: (id) => share(id) });

// ---------- focus mode ----------

const focus = mountFocus($("focus"), { cat, settings, onShare: (id) => share(id) });
const everyCrest = cat.families.flatMap((f) => f.crests);
/** From the entrance or a poster: the whole catalogue in the books' order, from this crest. From a wall: this room, then the rooms after it. */
function focusOn(id, look) {
  if (look === "sun" || !room) return focus.open(everyCrest, everyCrest.indexOf(id), "sun");
  const walk = [...rooms.slice(room.index), ...rooms.slice(0, room.index)].flatMap((r) => r.works.map((w) => w.id));
  focus.open(walk, walk.indexOf(id), "sheet");
}
function startFocus() {
  if (focus.isOpen()) return focus.close();
  if (poster.isOpen()) return focusOn(poster.current(), "sun");
  if (!$("splash").hidden) return focusOn(splashPlayer.id, "sun");
  const work = current() ?? works[0];
  if (work) focusOn(work.id, "sheet");
}
for (const id of ["home-focus", "open-focus", "big-focus"]) $(id).addEventListener("click", startFocus);
addEventListener("keydown", (event) => {
  if ((event.key === "." || event.key.toLowerCase() === "z") && !event.metaKey && !event.ctrlKey && !event.altKey && !document.querySelector("dialog[open]") && !event.target.closest?.("input, textarea")) startFocus();
});
const current = () => faced ?? (aim?.kind === "work" ? aim : null);
$("open-poster").addEventListener("click", () => act("poster"));
$("open-photo").addEventListener("click", () => current() && poster.photo(current().id, "work"));
$("share-crest").addEventListener("click", () => current() && share(current().id));

// ---------- the crest book ----------

const bookDialog = $("book");
let bookChapter = null;
function renderBook() {
  const kept = book.list().filter((e) => cat.crests[e.id]);
  const by = (chapterId) => kept.filter((e) => cat.family[cat.familyOf[e.id]].chapter === chapterId);
  if (!bookChapter || (!by(bookChapter).length && kept.length)) bookChapter = cat.chapters.find((c) => by(c.id).length)?.id ?? cat.chapters[0].id;
  const chapter = cat.chapter[bookChapter];
  const mine = by(bookChapter);
  const families = chapter.families.filter((f) => mine.some((e) => cat.familyOf[e.id] === f.id));
  const page = !kept.length
    ? `<div class="book-empty"><p lang="ja">まだ白紙です</p><p>${bi("Your book is empty. Press the ribbon on a crest you want to keep, and it is written in here.", "気に入った紋のリボンを押すと、ここに書きこまれます。")}</p></div>`
    : !mine.length
      ? `<div class="book-empty quiet"><p>${bi("Nothing kept in this chapter yet.", "この章には、まだありません。")}</p></div>`
      : families
          .map(
            (f) =>
              `<section><h4><i>${pad(f.no)}</i><span lang="ja">${esc(f.ja)}</span><span>${esc(f.en)}</span></h4>` +
              mine
                .filter((e) => cat.familyOf[e.id] === f.id)
                .map((e) => {
                  const n = cat.name(e.id);
                  return `<div class="entry row" role="button" tabindex="0" data-go="${f.id}/${e.id}">${mark(e.id)}<span class="row-ja" lang="ja">${esc(n.ja)}<small>${esc(n.reading)}</small></span><span class="row-en">${esc(n.en)}${complexity(cat, e.id, { bar: false })}</span><span class="entry-tools"><button type="button" class="entry-poster" data-poster="${e.id}" aria-label="Poster ポスター" title="This crest as a poster この紋のポスター"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3.5" y="2.5" width="13" height="15"/><circle cx="11.5" cy="9" r="3.2"/><path d="M5.5 14.5h6"/></svg></button><button type="button" class="entry-poster" data-share="${e.id}" aria-label="Share 共有" title="Share this crest この家紋を共有">${SHARE_ICON}</button></span></div>`;
                })
                .join("") +
              `</section>`,
          )
          .join("");
  bookDialog.innerHTML = `<div class="book">
    <div class="page left">
      <header><h2 lang="ja">紋帳</h2><p>${bi("My crest book", "わたしの紋帳")}</p><small>${bi(`${kept.length} crests kept`, `${kept.length}種`)}</small></header>
      <nav aria-label="Chapters 章">${cat.chapters.map((c) => `<button type="button" data-chapter="${c.id}" aria-pressed="${c.id === bookChapter}"><b>${c.no}</b><span lang="ja">${c.ja}</span><span class="en">${c.en}</span><i>${by(c.id).length || "·"}</i></button>`).join("")}</nav>
      <footer>${bi("Kept in this browser.", "このブラウザに保存しています。")}</footer>
    </div>
    <div class="page right">
      <header><h3><b>${chapter.no}</b><span lang="ja">${chapter.ja}</span><span>${chapter.en}</span></h3><button type="button" class="book-close" aria-label="Close 閉じる">×</button></header>
      <div class="entries">${page}</div>
    </div>
  </div>`;
  fillMarks(bookDialog);
}
const syncBookCount = () => ($("book-n").textContent = book.list().length || "");
bookDialog.addEventListener("click", (event) => {
  if (event.target === bookDialog || event.target.closest(".book-close")) return bookDialog.close();
  const chapter = event.target.closest("[data-chapter]");
  if (chapter) {
    bookChapter = chapter.dataset.chapter;
    return renderBook();
  }
  const asShare = event.target.closest("[data-share]");
  if (asShare) return share(asShare.dataset.share);
  const asPoster = event.target.closest("[data-poster]");
  if (asPoster) {
    bookDialog.close();
    return poster.open(asPoster.dataset.poster, { label: bi("Back to your book", "紋帳にもどる"), onBack: openBook });
  }
  const entry = event.target.closest("[data-go]");
  if (entry) {
    bookDialog.close();
    goTo(entry.dataset.go);
  }
});
bookDialog.addEventListener("keydown", (event) => event.key === "Enter" && event.target.closest?.("[data-go]")?.click());
const openBook = () => {
  renderBook();
  bookDialog.showModal();
};
$("open-book").addEventListener("click", openBook);
let toastTimer = 0;
/** A quiet word at the top. It is a popover, so it also shows over an open dialog such as the book. */
function say(html, pulse = false) {
  const toast = $("toast");
  toast.innerHTML = html;
  toast.hidden = false;
  try {
    // hidden first, so that a toast already showing is raised above a dialog opened since
    if (toast.matches(":popover-open")) toast.hidePopover();
    toast.showPopover?.();
  } catch {
    /* no popover here: the toast is plain */
  }
  $("open-book").classList.toggle("pulse", pulse);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    try {
      toast.hidePopover?.();
    } catch {
      /* already hidden */
    }
    toast.hidden = true;
    $("open-book").classList.remove("pulse");
  }, 2200);
}
async function share(id) {
  if ((await shareCrest(cat, id)) === "copied") say(bi("Link copied", "リンクをコピーしました"));
}
book.on((id, kept) => {
  syncBookCount();
  works.find((w) => w.id === id)?.label.classList.toggle("is-kept", kept);
  if (bookDialog.open) renderBook();
  say(kept ? bi("Kept in your crest book", "紋帳に入れました") : bi("Taken out of your crest book", "紋帳から外しました"), kept);
});

// ---------- hands ----------

// keys must always reach the gallery: a pressed button does not keep the focus, and the frame takes it on any touch
addEventListener("pointerdown", () => {
  try {
    window.focus();
  } catch {
    /* not allowed here */
  }
});
document.addEventListener("click", (event) => {
  const button = event.target.closest?.("button");
  if (button && !button.closest("dialog, .settings")) button.blur();
}, true);

$("strip").addEventListener("click", (event) => {
  const b = event.target.closest("[data-act]");
  if (b) act(b.dataset.act);
});
// the construction: the finished crest with every guide still on the paper. The button (or C) keeps it shown;
// on a screen with a mouse, resting the pointer on the work shows it for as long as the pointer stays.
const showConstruction = (on) => faced?.player.showConstruction(on);
function toggleConstruction() {
  if (!faced) return;
  shown = !shown;
  $("show-construction").setAttribute("aria-pressed", String(shown));
  showConstruction(shown);
}
$("show-construction").addEventListener("click", toggleConstruction);
const hovers = matchMedia("(hover: hover) and (pointer: fine)");
$("view").addEventListener("pointerover", (event) => hovers.matches && !shown && faced && event.target.closest?.(".work") === faced.node && showConstruction(true));
$("view").addEventListener("pointerout", (event) => hovers.matches && !shown && faced && event.target.closest?.(".work") === faced.node && !faced.node.contains(event.relatedTarget) && showConstruction(false));
$("again").addEventListener("click", () => act("again"));
$("back").addEventListener("click", () => act("enter"));
$("name").addEventListener("click", () => (faced ?? aim)?.kind === "work" && face(faced ?? aim, true));
$("open-grid").addEventListener("click", () => act("grid"));
$("open-big").addEventListener("click", () => act("big"));
$("close-grid").addEventListener("click", () => closeGrid(null));
$("tiles").addEventListener("click", (event) => {
  const tile = event.target.closest(".tile");
  if (tile) closeGrid(+tile.dataset.index);
});
$("close-big").addEventListener("click", closeBig);
$("big-again").addEventListener("click", () => bigPlayer?.play());
$("big").addEventListener("click", (event) => event.target === $("big") && closeBig());

const KEYS = { ArrowLeft: "previous", a: "previous", ArrowRight: "next", d: "next", ArrowUp: "up", w: "up", ArrowDown: "back", s: "back", Enter: "enter", " ": "enter", "]": "nextRoom", PageDown: "nextRoom", "[": "previousRoom", PageUp: "previousRoom", r: "again", c: "construction", g: "grid", f: "big", p: "poster" };
addEventListener("keydown", (event) => {
  if ((!room && !poster.isOpen()) || event.metaKey || event.ctrlKey || event.altKey || document.querySelector("dialog[open]") || event.target.closest?.("input, textarea, .settings")) return;
  if (poster.isOpen()) return event.key === "Escape" ? poster.close() : undefined;
  if (event.key === "Escape") return bigOpen ? closeBig() : gridOpen ? closeGrid(null) : undefined;
  let name = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
  if (!name) return;
  // in the tower, Page Up climbs and Page Down goes down
  if (room.kind === "tower" && event.key.startsWith("Page")) name = event.key === "PageUp" ? "nextRoom" : "previousRoom";
  if ((name === "enter") && event.target.closest?.("button, a, [role=button]")) return;
  event.preventDefault();
  if (bigOpen) return name === "again" ? bigPlayer?.play() : name === "big" || name === "back" ? closeBig() : undefined;
  act(name);
});

const view = $("view");
let down = null;
const degreesPerPixel = () => ((2 * Math.atan(camera.w / 2 / camera.p) * 180) / Math.PI / camera.w) * 1.15;
const lookTo = (yaw, pitch = 0) => {
  camera.now.yaw = camera.to.yaw = yaw;
  camera.now.pitch = camera.to.pitch = pitch;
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
  const dx = event.clientX - down.x, dy = event.clientY - down.y;
  if (!dragging && Math.hypot(dx, dy) < 8) return;
  dragging = true;
  view.classList.add("dragging");
  // pulling the view down tilts your head up, toward the ceiling
  lookTo(down.yaw - dx * degreesPerPixel(), Math.max(0, Math.min(64, dy * degreesPerPixel() * 1.3 - 6)));
});
const release = (event) => {
  if (!down) return;
  const { target } = down;
  down = null;
  view.classList.remove("dragging");
  if (dragging) {
    dragging = false;
    return camera.now.pitch > 26 ? openGrid() : snap();
  }
  if (busy) return;
  const hit = document.elementFromPoint(event.clientX, event.clientY) ?? target;
  const label = hit.closest?.(".label");
  if (label) return label.classList.toggle("open");
  const node = hit.closest?.(".work");
  if (node) {
    const work = works[+node.dataset.index];
    // a click on a work that is drawing finishes it; it never starts it over (that is the ↻ button's job)
    if (work === faced && (work.player.hurry() || work.player.finish())) return;
    return work === faced && close ? undefined : face(work, true);
  }
  const door = hit.closest?.(".door, .front");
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
let wheelTimer = 0, wheelUp = 0;
view.addEventListener("wheel", (event) => {
  event.preventDefault();
  if (busy || gridOpen) return;
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
    // the wheel pushed away from you looks up
    wheelUp = event.deltaY < 0 ? wheelUp - event.deltaY : 0;
    if (wheelUp > 160) {
      wheelUp = 0;
      openGrid();
    }
    return;
  }
  dragging = true;
  lookTo(camera.now.yaw + event.deltaX * 0.06);
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => {
    dragging = false;
    snap();
  }, 260);
}, { passive: false });
$("grid").addEventListener("wheel", (event) => event.deltaY > 40 && closeGrid(null), { passive: true });
addEventListener("resize", () => aim && !gridOpen && face(aim, close, true));

settings.on((name) => {
  applyLook();
  if (name === "captions" && settings.get().captions === "off") $("caption").hidden = true;
  if (name === "finish") {
    shown = settings.get().finish === "construction";
    $("show-construction").setAttribute("aria-pressed", String(shown));
    if (faced && faced.player.state !== "playing") faced.player.still();
    return;
  }
  if (faced && name !== "ink" && name !== "paper" && name !== "captions") settings.get().trigger === "faced" || name !== "trigger" ? faced.player.play() : faced.player.still();
});

mountSettings($("open-settings"), $("settings"), settings, { inks: INKS, papers: PAPERS });
mountSignIn($("open-signin"), $("signin"));
const samuraiRooms = rooms.filter((r) => r.kind === "samurai");
const finder = mountFinder($("finder"), cat, {
  onGo: (path) => (path === "book" ? openBook() : path === "credits" || path === "works" ? pages.open(path) : goTo(path)),
  halls: [
    { id: "tower", mark: "塔", ja: "複雑な紋の塔", en: "Tower of Complexity", note: "1F–10F", tags: rooms.filter((r) => r.kind === "tower").map((r) => ({ go: r.go, html: `<i>${r.no}</i>${bi(`Floor ${r.floor}`, `${r.floor}階`)}` })) },
    { id: "pavilion", mark: "金", ja: "黄金の間", en: "The Golden Room", note: bi("a golden room inside the white gallery", "白い展示室の中の黄金の間"), tags: [{ go: "pavilion", html: `<i lang="ja">金</i>${bi("From outside", "外から見る")}` }, ...inner.map((r, i) => ({ go: r.go, html: `<i lang="ja">金</i>${bi(`Inside, room ${i + 1}`, `中 第${["一", "二", "三"][i]}室`)}` }))] },
    { id: "samurai", mark: "侍", ja: "侍の間", en: "Hall of Samurai", note: `${HOUSES.length}`, tags: samuraiRooms.flatMap((r) => [...new Set(r.works.map((w) => w.house))].map((h) => ({ go: `${r.go}/${h.crests[0]}`, html: `<i lang="ja">侍</i><span lang="ja">${esc(h.ja)}</span><span class="en">${esc(h.en)}</span>` }))) },
    { id: "about", mark: "館", ja: "この館について", en: "About", note: "", tags: [{ go: "credits", html: `<i>i</i>${bi("Credits", "クレジット")}` }, { go: "works", html: `<i>W</i>${bi("Other works", "ほかの作品")}` }] },
  ],
});
$("open-finder").addEventListener("click", () => finder.open(room?.go, room?.kind === "gallery" ? room.family.chapter : room?.kind === "hall" ? "pavilion" : room?.kind));

// ---------- the two wall-text pages ----------

const pages = mountPages($("page"));
for (const b of document.querySelectorAll("[data-page]")) b.addEventListener("click", () => pages.open(b.dataset.page));

// ---------- the entrance ----------

function goTo(path) {
  const found = find(path);
  if (!found) return;
  const splash = $("splash");
  if (!splash.hidden) {
    splashPlayer.halt();
    splash.classList.add("opening");
    setTimeout(() => (splash.hidden = true), reduced.matches ? 0 : 1400);
  }
  for (const id of ["bar", "strip", "corner"]) $(id).hidden = false;
  if (gridOpen) {
    gridOpen = false;
    $("grid").hidden = true;
    $("grid").classList.remove("open");
  }
  closeBig();
  poster.close(false);
  buildRoom(found.room, found.id);
}

/** Back to the entrance poster, which goes on from the crest you were looking at. */
function goHome() {
  const from = current()?.id;
  leave();
  for (const w of works) w.player.halt();
  room = null;
  aim = null;
  for (const id of ["bar", "strip", "corner"]) $(id).hidden = true;
  const splash = $("splash");
  splash.hidden = false;
  requestAnimationFrame(() => splash.classList.remove("opening"));
  if (from) splashPlayer.id = from;
  playSplash();
}
$("home").addEventListener("click", (event) => {
  event.preventDefault();
  goHome();
});
// drilling down: the crest in the sun, on its wall
const drill = () => (shuffling ? (shuffling.stop = true) : goTo(`${cat.familyOf[splashPlayer.id]}/${splashPlayer.id}`));
for (const id of ["sun", "splash-note", "drill"]) $(id).addEventListener("click", drill);
$("sun").addEventListener("keydown", (event) => (event.key === "Enter" || event.key === " ") && drill());

const SPLASH = ["hidari-mitsu-tomoe", "kikyo", "maru-ni-chigai-takanoha", "ume-bachi", "janome"].filter((id) => cat.crests[id]);
let turn = 0;
const splashSettings = { get: () => ({ ...settings.get(), speed: 1.5, loop: false, guides: true, pen: false, options: { widths: false } }) };
const splashPlayer = new Player($("splash-crest"), SPLASH[0], splashSettings, (caption) => {
  if (caption) $("splash-note").innerHTML = `<span>${caption.en}</span><span lang="ja">${caption.ja}</span>`;
});
/** The big plate number beside the sun: the crest's number in the catalogue, with its id and its place in the galleries. */
function showNumber(id) {
  const family = cat.family[cat.familyOf[id]];
  $("home-number").innerHTML = `<small>№</small><b>${pad(cat.no(id))}</b><span>${id} · ${pad(family.no)}–${pad(family.crests.indexOf(id) + 1, 2)} <span lang="ja">${family.ja}</span></span>${complexity(cat, id)}`;
}
const playSplash = () => {
  showNumber(splashPlayer.id);
  writeCrest(splashPlayer.id);
  splashPlayer.play();
};
splashPlayer.onEnd = () => {
  const n = cat.name(splashPlayer.id);
  $("splash-note").innerHTML = `<span>${n.en}</span><span lang="ja">${n.ja}</span>`;
  if (reduced.matches) return;
  splashPlayer.again = setTimeout(() => {
    splashPlayer.id = SPLASH[++turn % SPLASH.length];
    playSplash();
  }, 3200);
};

// ---------- the shuffle: about once a minute the sun riffles through crests, then lands on one and draws it ----------

const DECK = cat.families.filter((_, i) => i % 4 === 1).map((f) => f.base);
let lastTouch = performance.now(), shuffling = null;
for (const type of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"]) addEventListener(type, () => (lastTouch = performance.now()), { passive: true });
async function shuffle() {
  if (shuffling || reduced.matches || document.hidden || $("splash").hidden || splashPlayer.state !== "still") return;
  const frames = (await Promise.all(DECK.map(async (id) => ({ id, svg: await crestSvg(id) })))).filter((f) => f.svg);
  if (frames.length < 8 || $("splash").hidden || splashPlayer.state !== "still") return;
  const sun = $("sun"), host = $("splash-crest");
  splashPlayer.halt();
  const run = (shuffling = { stop: false });
  const start = Math.floor(Math.random() * frames.length);
  let frame = frames[start];
  // slow, then a blur of crests, then slow again: each cut is clean, and the sun gives a small tick with it
  for (let i = 0; i < frames.length && !run.stop && !$("splash").hidden; i++) {
    const t = i / (frames.length - 1), pace = Math.sin(Math.PI * t);
    frame = frames[(start + i) % frames.length];
    host.innerHTML = frame.svg;
    showNumber(frame.id);
    sun.classList.toggle("fast", pace > 0.72);
    sun.classList.remove("tick");
    void sun.offsetWidth;
    sun.classList.add("tick");
    const n = cat.name(frame.id);
    $("splash-note").innerHTML = `<span>${n.en}</span><span lang="ja">${n.ja}</span>`;
    await new Promise((done) => setTimeout(done, 330 - 285 * pace));
  }
  sun.classList.remove("fast", "tick");
  shuffling = null;
  if ($("splash").hidden) return;
  splashPlayer.id = frame.id;
  playSplash();
}
setInterval(() => performance.now() - lastTouch > 9000 && shuffle(), 60000);
// for a look at it without the wait: dispatch "hyakumon:shuffle" on the window
addEventListener("hyakumon:shuffle", shuffle);

applyLook();
syncBookCount();
document.querySelector("#splash .p-no").textContent = `№ 001 — ${Math.max(...Object.keys(cat.crests).map(cat.no))}`;
$("enter").addEventListener("click", () => goTo("tomoe"));
const hash = decodeURIComponent(location.hash.slice(1));
const card = new URLSearchParams(location.search).get("card");
const linked = decodeURIComponent(location.pathname).match(/^\/mon\/([^/]+?)(?:\.html)?\/?$/)?.[1];
if (card && cat.crests[card]) {
  // the clean sheet the preview pictures are taken of
  document.documentElement.classList.add("card");
  $("splash").hidden = true;
  poster.open(card, { label: "", card: true }).then(() => (document.body.dataset.card = "ready"));
} else if (linked && cat.crests[linked]) {
  // a crest's own link: its poster, drawing, and the way back leads to the entrance
  $("splash").hidden = true;
  splashPlayer.id = linked;
  poster.open(linked, { label: bi("Back to the entrance", "入口へもどる"), onBack: goHome });
} else if (find(hash)) {
  $("splash").hidden = true;
  goTo(hash);
} else {
  playSplash();
  if (["credits", "works"].includes(hash)) pages.open(hash);
}
