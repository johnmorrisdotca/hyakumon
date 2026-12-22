// The White Room: square galleries of framed crests. Stand in the middle, look around, step up to a work, look up to see
// the whole room. After the 147 family galleries come the Tower of Complexity and the Hall of Samurai.
import { Camera, Player, SHARE_ICON, book, complexity, complexityLine, crestSvg, el, esc, fillMarks, keepButton, likeButton, likes, loadCatalogue, mark, mountFinder, mountSettings, mountSignIn, pad, place, reduced, ruby, thousands, showCaption, createSettings, shareCrest, setPage, syncPage, dropLink } from "./core.js";
import { BAY_HOUSES, GOLDEN, HALL_ALIASES, HOUSES, TOWER } from "./halls.js";
import { mountPoster } from "./poster.js";
import { mountPages } from "./pages.js";
import { mountFocus } from "./focus.js";
import { mountLanguage } from "./picker.js";
import { lang, linkLanguage, numeral, onLang, t, translatePage } from "./i18n/index.js";
import { fillKeptDays } from "./calendar.js";
import { BRAND, BRAND_READING, crestAt, crestPath, MARKS, searchPath } from "./names.js";
import { GALLERY_CAPACITY, TOWER_CAPACITY, museumPlan } from "./plan.js";
import { HALF, LABEL, galleryLayout, hang, places, visitOrder, walkBetween } from "./walk.js";
const INKS = [
    { key: "black", color: "#141414" },
    { key: "red", color: "#d3281d" },
    { key: "cobalt", color: "#1d47a8" },
    { key: "grey", color: "#6b6964" },
];
const PAPERS = [
    { key: "white", color: "#fbfaf7" },
    { key: "cream", color: "#f3ecd9" },
    { key: "paleGrey", color: "#e7e6e2" },
    { key: "palePink", color: "#f6e3dc" },
];
const TOP = -330, FLOOR = 230, MID = (TOP + FLOOR) / 2, FRAME = 300, WORK_Y = -44;
// each wall: the normal pointing into the room, the direction that is "right" to someone facing it, and the yaw that faces it
const WALLS = {
    n: { nx: 0, nz: 1, tx: 1, tz: 0, ry: 0, yaw: 0 },
    e: { nx: -1, nz: 0, tx: 0, tz: 1, ry: -90, yaw: 90 },
    s: { nx: 0, nz: -1, tx: -1, tz: 0, ry: 180, yaw: 180 },
    w: { nx: 1, nz: 0, tx: 0, tz: -1, ry: 90, yaw: 270 },
};
const at = (wall, t, inset, y) => ({ x: -wall.nx * HALF + wall.tx * t + wall.nx * inset, z: -wall.nz * HALF + wall.tz * t + wall.nz * inset, y, ry: wall.ry });
function $(id, tag) {
    const node = document.getElementById(id);
    if (!node || (tag && node.localName !== tag))
        throw new Error(`Missing page element: ${id}`);
    return node;
}
const world = $("world");
const settings = createSettings();
const cat = loadCatalogue();
// ---------- the rooms, in the order the doors lead through them ----------
const plan = museumPlan(cat, TOWER, HOUSES, GOLDEN, BAY_HOUSES);
const samuraiCount = plan.filter((r) => r.kind === "samurai").length;
let samuraiNumber = 0;
const rooms = plan.map((r) => {
    if (r.kind === "gallery") {
        const { family, part, crests } = r;
        const parts = Math.ceil(family.crests.length / GALLERY_CAPACITY);
        const suffix = parts > 1 ? ` ${part + 1}/${parts}` : "";
        const chapter = cat.chapter[family.chapter];
        return {
            ...r, index: -1, go: family.id, no: pad(r.number), floorMark: family.ja,
            title: () => family.ja + suffix, titleHtml: ruby(family.ja, family.reading) + suffix, titleLang: "ja", desc: () => cat.familyDesc(family), sub: () => cat.chapterName(chapter),
            works: crests.map((id, i) => ({ id, code: `${pad(r.number)}–${pad(part * GALLERY_CAPACITY + i + 1, 2)}` })),
        };
    }
    if (r.kind === "hall")
        return { ...r, index: -1, go: "pavilion", no: MARKS.golden, floorMark: MARKS.golden, title: () => t("room.golden"), desc: () => "", sub: () => t("room.goldenSub"), works: [] };
    const n = r.number;
    if (r.kind === "tower")
        return {
            ...r, index: -1, go: r.key, no: `${n}F`, floorMark: `${n}F`, floor: n,
            title: () => t("room.tower", { floor: n }), desc: () => "", sub: () => t("room.towerSub"),
            works: r.stats.map((stats, i) => ({ id: stats.id, stats, code: `${n}F–${pad(i + 1, 2)}` })),
        };
    if (r.kind === "samurai")
        return {
            ...r, index: -1, go: r.key, no: MARKS.samurai, floorMark: MARKS.samurai,
            title: () => t("room.samurai", { n, total: samuraiCount }), desc: () => "", sub: () => t("room.samuraiSub"),
            works: r.works.map((w) => ({ ...w, code: `${MARKS.samurai}–${pad(++samuraiNumber, 2)}` })),
        };
    return {
        ...r, index: -1, go: `pavilion/${n}`, no: MARKS.golden, floorMark: "", inside: true,
        title: () => t("room.goldenInside", { n: numeral(n) }), desc: () => "", sub: () => t("room.goldenInsideSub"),
        works: r.crests.map((id, i) => ({ id, code: `${MARKS.golden}–${pad((n - 1) * GALLERY_CAPACITY + i + 1, 2)}`, round: i === 1 })),
    };
});
const inner = rooms.filter((r) => r.inside);
// in each room the round window is the middle of the north wall, so the first of the eight goes there
for (const r of inner)
    [r.works[0], r.works[1]] = [{ ...r.works[1], round: false }, { ...r.works[0], round: true }];
const byKey = new Map(rooms.map((room) => [room.key, room]));
const walkingRooms = visitOrder.map((key) => byKey.get(key));
for (const [index, room] of walkingRooms.entries())
    room.index = index;
/** The next exhibit on the floor-by-floor walk. */
function beyond(from, step) {
    return walkingRooms[(from.index + step + walkingRooms.length) % walkingRooms.length];
}
/** The room and the work a room key names: "kiri", "kiri/gosan-no-kiri", "tower/3", "samurai/2/mitsuba-aoi", "pavilion/1". */
function find(go) {
    const [first, second, third] = String(go ?? "").split("/");
    if (first === "tower" || first === "samurai" || first === "pavilion") {
        const room = second ? rooms.find((r) => r.go === `${first}/${second}`) : rooms.find((r) => r.go === first) ?? rooms.find((r) => r.kind === first);
        if (room && third && !room.crests.includes(third) && HALL_ALIASES[go] === third) {
            const current = rooms.find((r) => r.kind === first && r.crests.includes(third));
            if (current)
                return { room: current, id: third };
            return find(`${cat.familyOf[third]}/${third}`);
        }
        return room ? { room, id: third ?? null } : null;
    }
    if (!first || !cat.family[first])
        return null;
    const room = rooms.find((r) => r.go === first && (!second || r.works.some((w) => w.id === second)));
    return room ? { room, id: second ?? null } : null;
}
// ---------- the addresses ----------
// /gallery/<family>[/<crest>], /tower/<floor>[/<crest>], /samurai/<n>[/<crest>], /golden[/<n>[/<crest>]], /mon/<no>/<id>,
// and the views /book, /directory, /credits, /works. The entrance is /.
const OVERLAYS = ["book", "directory", "credits", "works"];
const isOverlay = (name) => OVERLAYS.some((overlay) => overlay === name);
/** The address of a room, or of a work in it. */
const pathOf = (r, id) => {
    if (!id)
        return r.path;
    return r.kind === "gallery" ? `/gallery/${r.go}/${id}` : `${r.path}/${id}`;
};
/** The room an address names, with its work: null when it names none. */
function planPath(r, id) {
    const params = new URLSearchParams();
    if (r)
        params.set("room", r.key);
    if (r && id)
        params.set("crest", id);
    if (linkLanguage)
        params.set("lang", lang());
    return params.size ? `/building?${params}` : "/building";
}
function lookup(pathname) {
    const [first, a, b] = pathname.split("/").filter(Boolean);
    if (first === "gallery")
        return a ? find(a + (b ? `/${b}` : "")) ?? find(a) : null;
    if (first === "tower" || first === "samurai")
        return find([first, a, b].filter(Boolean).join("/"));
    if (first === "golden")
        return find(["pavilion", a, b].filter(Boolean).join("/"));
    return null;
}
let room = null, works = [], doors = [], aim = null, faced = null;
let close = false, dragging = false, busy = false, gridOpen = false, bigOpen = false, shown = false;
const applyLook = () => {
    const s = settings.get();
    document.documentElement.style.setProperty("--ink", INKS[s.ink]?.color ?? INKS[0].color);
    document.documentElement.style.setProperty("--paper", PAPERS[s.paper]?.color ?? PAPERS[0].color);
};
const camera = new Camera($("view"), $("rig"), { rate: 5, onSettle: () => arrive() });
const near = (yaw) => yaw + 360 * Math.round((camera.to.yaw - yaw) / 360);
const small = () => camera.w <= 720;
const piece = (cls, html = "") => el(`<div class="piece ${cls}">${html}</div>`);
// A wall, the floor or the ceiling. On a phone each is painted small and scaled up, by `k`: at full size and three pixels
// to the point, one floor is a picture too large for a phone's browser to keep, and the whole room goes blank.
const LIGHT = matchMedia("(pointer: coarse)").matches;
function surface(cls, html, spot, k) {
    if (!LIGHT)
        return place(piece(cls, html), spot);
    const node = place(el(`<div class="piece"><div class="${cls}" style="width:${spot.w}px;height:${spot.h}px;zoom:${1 / k}">${html}</div></div>`), { ...spot, w: spot.w / k, h: spot.h / k });
    node.style.transform += ` scale(${k})`;
    return node;
}
const wait = (ms) => new Promise((done) => setTimeout(done, reduced.matches ? 0 : ms));
// ---------- what is written beside a work, and under it in the strip ----------
const desc = (text) => (text ? `<span class="desc">${esc(text)}</span>` : "");
function nameHtml(work) {
    const n = cat.name(work.id);
    if (work.house) {
        const h = work.house;
        const note = h.note ? `<span class="sub"><span lang="ja">${ruby(h.note.ja, h.note.reading)}</span> ${lang() === "ja" ? "" : esc(h.note.en)}</span>` : "";
        return `<b>${work.code}</b><span class="ja" lang="ja">${ruby(h.ja, h.reading)}</span>${desc(cat.houseDesc(h))}${note}<span class="sub"><span lang="ja">${ruby(n.ja, n.reading)}</span> ${esc(n.desc)}</span>`;
    }
    return `<b>${work.code}</b><span class="ja" lang="ja" style="--name-chars:${[...n.ja].length}">${ruby(n.ja, n.reading)}</span>${desc(n.desc)}`;
}
function labelHtml(work) {
    let more = complexityLine(cat, work.id);
    if (work.stats) {
        const s = work.stats;
        more += `<span class="counts">${t("stat.arcs")} ${thousands(s.arcs)} · ${t("stat.circles")} ${thousands(s.circles)} · ${t("stat.lines")} ${thousands(s.lines)}<br />${t("stat.widths")} ${thousands(s.widths)}</span>`;
    }
    if (work.house)
        more = `<button type="button" class="notes house-where" data-house="${esc(work.house.ja)}">${t("house.where")}</button>`;
    return nameHtml(work) + more;
}
const houseSlot = el('<span id="house-slot"></span>');
$("like-slot").before(houseSlot);
houseSlot.addEventListener("click", (event) => {
    const house = event.target instanceof Element ? event.target.closest("[data-house]")?.dataset.house : undefined;
    if (house)
        showHouseMap(house);
});
const showHouseMap = (ja) => import("./hall-map.js").then((module) => module.openHouseMap(HOUSES.find((h) => h.ja === ja)));
// ---------- building a room ----------
function buildRoom(next, id, closer) {
    for (const w of works)
        w.player.halt();
    room = next;
    world.innerHTML = "";
    world.className = room.kind;
    const physical = places.get(next.key);
    const { portals, slots } = galleryLayout(room.key);
    for (const wall of Object.values(WALLS))
        world.append(surface("wall", "", { ...at(wall, 0, 0, MID), w: HALF * 2, h: FLOOR - TOP }, 2));
    world.append(surface("floor", `<span class="floor-mark" lang="ja">${room.floorMark}</span>`, { y: FLOOR, rx: 90, w: HALF * 2, h: HALF * 2 }, 4), surface("ceiling", "", { y: TOP, rx: 90, w: HALF * 2, h: HALF * 2 }, 4));
    const tall = room.kind !== "gallery";
    works = room.works.map((data, index) => {
        const [side, offset] = slots[index];
        const wall = WALLS[side];
        // in the pavilion a work is a hanging scroll, or the round window
        const [w, h] = next.kind !== "pavilion" ? [FRAME, FRAME] : data.round ? [430, 430] : [240, 372];
        const { gap, pos } = hang(next.kind, offset);
        const spot = at(wall, pos, 4, WORK_Y);
        const node = place(piece(data.round ? "work window" : "work", `<div class="mat"><div class="sheet"><div class="crest"></div></div></div>`), { ...spot, w, h });
        node.dataset.index = String(index);
        const height = tall ? 190 : 140;
        const beside = at(wall, pos + w / 2 + gap + LABEL / 2, 2, WORK_Y + h / 2 - height / 2);
        const label = place(piece("label", labelHtml(data)), { ...beside, w: LABEL, h: height });
        const player = new Player(node.querySelector(".crest"), data.id, settings, (caption) => faced === work && showCaption($("caption"), caption, settings));
        const work = {
            ...data, kind: "work", index, node, label, player, wall, w, h, x: spot.x, z: spot.z,
            yaw: (Math.atan2(spot.x, -spot.z) * 180) / Math.PI,
            get labelStop() { return labelStop; },
        };
        const labelStop = { kind: "label", work, wall, x: beside.x, z: beside.z, cy: beside.y, yaw: wall.yaw, w: LABEL * 1.4, h: height * 1.3 };
        label.classList.toggle("is-kept", book.has(work.id));
        world.append(place(piece("glow"), { ...at(wall, pos, 1, WORK_Y - 20), w: 760, h: 540 }), node, label);
        work.player.still();
        return work;
    });
    doors = portals.filter(({ edge }) => !(next.kind === "hall" && edge.to.kind === "pavilion")).map(({ edge, side, position }) => {
        const wall = WALLS[side];
        const target = byKey.get(edge.to.id);
        const pos = position * HALF * 2;
        const spot = at(wall, pos, 3, FLOOR - 218);
        const node = place(piece("door"), { ...spot, w: 250, h: 436 });
        const title = next.inside && target?.kind === "hall" ? t("door.out") : target?.title() ?? t("building.corridor");
        const sign = piece("sign", `<b>↗</b><span class="ja"${target?.titleLang ? ` lang="${target.titleLang}"` : ""}>${target?.titleHtml ?? esc(title)}</span>`);
        world.append(node, place(sign, { ...at(wall, pos, 4, FLOOR - 436 - 53), w: 290, h: 94 }));
        sign.dataset.door = edge.door.id;
        return { kind: "door", edge, node, sign, wall, w: 620, h: 520, cy: FLOOR - 230, x: spot.x, z: spot.z, yaw: (Math.atan2(spot.x, -spot.z) * 180) / Math.PI };
    });
    if (room.kind === "hall") {
        // the pavilion's front stands out from the north wall, on a low deck, with returns back to the wall
        const K = 0.74;
        const front = place(piece("front", `<i class="eave"></i><span class="plaque" lang="ja">${MARKS.plaque}</span><div class="bays"><i class="side"><b></b></i><div class="leaves"><i></i><i></i></div><i class="side"><b></b></i></div><i class="sill"></i>`), { y: FLOOR - 255 * K, z: -HALF + 170, w: 1020, h: 510 });
        front.style.transform += ` scale(${K})`;
        front.dataset.door = "in";
        world.append(front, place(piece("front-side"), { x: -470 * K, y: FLOOR - 205 * K, z: -HALF + 85, ry: 90, w: 170, h: 410 * K }), place(piece("front-side"), { x: 470 * K, y: FLOOR - 205 * K, z: -HALF + 85, ry: -90, w: 170, h: 410 * K }), place(piece("deck"), { y: FLOOR - 1, z: -HALF + 240, rx: 90, w: 1100 * K, h: 140 }), place(piece("sign", `<b lang="ja">${MARKS.plaque}</b>${lang() === "ja" ? "" : `<span>${t("room.golden")}</span>`}<span>${t("room.goldenSign")}</span>`), { ...at(WALLS.n, 500, 2, WORK_Y + 40), w: 190, h: 110 }));
        const { edge } = portals.find((portal) => portal.edge.to.kind === "pavilion");
        doors.push({ kind: "door", edge, node: front, wall: WALLS.n, slides: true, x: 0, z: -HALF + 170, yaw: 0 });
    }
    $("room-plan", "a").href = planPath(room, id);
    $("room").innerHTML = `<span class="room-ja"${room.titleLang ? ` lang="${room.titleLang}"` : ""}><b>${room.no}</b>${room.titleHtml ?? esc(room.title())}</span><span class="room-en">${esc([t("finder.floor", { floor: physical.level }), room.desc(), room.sub()].filter(Boolean).join(" · "))}</span>`;
    likes.readRoom(room.works.map((w) => w.id));
    leave();
    close = false;
    const start = works.find((w) => w.id === id) ?? works[room.kind === "pavilion" ? 1 : 0] ?? doors.at(-1);
    camera.go({ pitch: 0 }, true);
    face(start, closer ?? (small() || Boolean(id)), true);
}
// ---------- looking, stepping up, stepping back ----------
function face(target, closer = close, instant = false) {
    if (!target)
        return;
    aim = target;
    close = closer && target.w !== undefined;
    const owner = target.kind === "label" ? target.work : target;
    leave(owner);
    if (owner.kind === "work")
        owner.label.classList.toggle("near", close || target.kind === "label");
    // a work's label never brings the visitor closer: the view only turns or slides towards it
    const yaw = target.kind === "label" ? (Math.atan2(target.work.x + target.x, -(target.work.z + target.z)) * 180) / Math.PI : target.yaw;
    if (!close || owner.w === undefined || owner.h === undefined)
        return camera.go({ x: 0, y: 0, z: 0, pitch: 0, yaw: near(yaw) }, instant);
    const top = small() ? 150 : 70, bottom = small() ? 160 : 130;
    const space = Math.max(200, camera.h - top - bottom);
    const distance = Math.min(HALF * 2 - 160, Math.max((owner.h * 1.12 * camera.p) / space, (owner.w * camera.p) / (camera.w * 0.84)));
    // slid along the wall until the label is in view: for a work only when the window can hold its frame too
    let slide = 0;
    if (owner.kind === "work") {
        const scale = camera.p / distance, half = camera.w / 2 - 12;
        const over = Math.max(0, (Math.hypot(owner.labelStop.x - owner.x, owner.labelStop.z - owner.z) + LABEL / 2) * scale - half);
        if (target.kind === "label" || over <= half - (owner.w / 2) * scale)
            slide = over / scale;
    }
    camera.go({ x: owner.x + owner.wall.nx * distance + owner.wall.tx * slide, z: owner.z + owner.wall.nz * distance + owner.wall.tz * slide, y: (owner.cy ?? WORK_Y) - ((top + space / 2 - camera.h / 2) * distance) / camera.p, pitch: 0, yaw: near(owner.wall.yaw) }, instant);
}
function leave(keep) {
    if (!faced || faced === keep)
        return;
    faced.node.classList.remove("is-faced");
    faced.label.classList.remove("near");
    if (faced.player.state === "playing")
        faced.player.still();
    faced = null;
    shown = settings.get().finish === "construction" && settings.get().guides;
    $("show-construction").setAttribute("aria-pressed", String(shown));
    $("name").innerHTML = "";
    $("name").hidden = true;
    $("caption").hidden = true;
    $("actions").hidden = true;
    houseSlot.replaceChildren();
    $("hint").hidden = false;
}
function arrive() {
    if (!room || dragging || busy || gridOpen)
        return;
    const turn = (yaw) => Math.abs(((yaw - camera.now.yaw + 540) % 360) - 180);
    const aimed = aim?.kind === "label" ? aim.work : aim;
    const work = close && aimed?.kind === "work" ? aimed : works.find((w) => turn(w.yaw) < 7 && !close && camera.now.pitch < 10);
    address(pathOf(room, work?.id));
    $("room-plan", "a").href = planPath(room, work?.id);
    if (!work)
        return leave();
    if (work === faced)
        return;
    leave();
    faced = work;
    work.node.classList.add("is-faced");
    // stepped up close, the label says its complexity in full; from the middle of the room it keeps to the thin bar
    work.label.classList.toggle("near", close);
    $("name").innerHTML = nameHtml(work);
    $("name").hidden = false;
    $("like-slot").replaceChildren(likeButton(work.id));
    houseSlot.replaceChildren(...(work.house ? [el(`<button class="again quiet" type="button" data-house="${esc(work.house.ja)}" aria-label="${esc(t("house.where"))}" title="${esc(t("house.where"))}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 5.5l4-1.5 5 2 4-1.5v10.5l-4 1.5-5-2-4 1.5z"/><path d="M7.5 4v10.5M12.5 6v10.5"/></svg></button>`)] : []));
    $("keep-slot").replaceChildren(keepButton(work.id));
    $("hint").hidden = true;
    $("actions").hidden = false;
    if (settings.get().trigger === "faced")
        work.player.play();
}
function snap() {
    const turn = (t) => Math.abs(((t.yaw - camera.now.yaw + 540) % 360) - 180);
    const target = [...works, ...doors].sort((a, b) => turn(a) - turn(b))[0];
    if (target && turn(target) < 24)
        face(target, small());
    else {
        aim = null;
        camera.go({ pitch: 0 });
    }
}
async function through(door, step, target = door ? byKey.get(door.edge.to.id) : undefined) {
    if (busy || !room)
        return;
    step ??= target && target.index < room.index ? -1 : 1;
    target ??= beyond(room, step);
    const from = places.get(room.key), to = places.get(target.key);
    const route = walkBetween(from, to);
    if (!route.length)
        return;
    door ??= doors.find((option) => option.edge.door.id === route[0]?.door?.id);
    if (!door)
        return;
    busy = true;
    leave();
    close = false;
    if (door.slides)
        door.node.classList.add("open");
    camera.go({ x: door.x + door.wall.nx * (door.slides ? 330 : 150), z: door.z + door.wall.nz * (door.slides ? 330 : 150), y: 0, pitch: 0, yaw: near(door.wall.yaw) });
    await wait(door.slides ? 1000 : 650);
    if (door.slides)
        camera.go({ z: door.z + 60 });
    const riser = route.find((edge) => edge.kind === "stair" || edge.kind === "lift");
    const up = to.level > from.level;
    if (riser)
        camera.go({ y: up ? -210 : 150, pitch: up ? 16 : -12, x: door.x - door.wall.nx * 40, z: door.z - door.wall.nz * 40 });
    const roomsOnWay = route.slice(0, -1).map((edge) => edge.to);
    const passage = roomsOnWay.some((p) => p.kind === "corridor") ? t("building.corridor") : "";
    const ascent = riser ? t(riser.kind === "lift" ? "building.lift" : up ? "door.up" : "door.down") : "";
    $("walk-label").textContent = [passage, ascent, t("finder.floor", { floor: to.level }), t(step < 0 ? "door.previous" : "door.next")].filter(Boolean).join(" · ");
    $("veil").classList.add("on");
    await wait(riser ? 900 : 600);
    busy = false;
    address(pathOf(target), true);
    buildRoom(target, null);
    if (step < 0 && works.length)
        face(works.at(-1), small(), true);
    if (riser && !reduced.matches) {
        camera.now.y = up ? 170 : -170;
        camera.go({ y: camera.to.y });
    }
    $("veil").classList.remove("on");
}
// the stops, in the order the arrows walk: each work, then its wall label, then the next work, and the doors last
const ring = () => [...works.flatMap((w) => [w, w.labelStop]), ...doors];
function act(name) {
    if (busy || !room || bigOpen)
        return;
    if (gridOpen)
        return name === "back" || name === "grid" ? closeGrid(null) : undefined;
    if (name === "next" || name === "previous") {
        const step = name === "next" ? 1 : -1;
        const stops = ring();
        const from = aim ? stops.indexOf(aim) : step > 0 ? -1 : stops.length;
        const target = stops[from + step];
        if (!target)
            return through(null, step);
        return face(target, close || small());
    }
    if (name === "nextRoom" || name === "previousRoom")
        return through(null, name === "nextRoom" ? 1 : -1);
    if (name === "enter" && aim)
        return aim.kind === "door" ? through(aim) : aim.kind === "label" ? face(aim.work) : face(aim, !close);
    if (name === "up")
        return openGrid();
    if (name === "back" && aim && close)
        return face(aim.kind === "label" ? aim.work : aim, false);
    if (name === "label") {
        const work = current();
        if (work)
            return face(aim === work.labelStop ? work : work.labelStop);
        return;
    }
    if (name === "again") {
        shown = settings.get().finish === "construction" && settings.get().guides;
        $("show-construction").setAttribute("aria-pressed", String(shown));
        return faced?.player.play();
    }
    if (name === "construction")
        return toggleConstruction();
    if (name === "grid")
        return openGrid();
    if (name === "big")
        return openBig();
    const work = current();
    if (name === "poster" && work)
        return poster.open(work.id, { label: "book.backToGallery", onBack: () => { } });
}
// ---------- the whole room at once: the visual index you find by looking up ----------
function openGrid() {
    if (gridOpen || busy || !room || !works.length)
        return;
    gridOpen = true;
    const from = faced ?? (aim?.kind === "work" ? aim : null);
    leave();
    close = false;
    camera.go({ x: 0, y: 0, z: 0, pitch: 64 });
    const title = $("grid-title");
    title.removeAttribute("data-t");
    title.innerHTML = `<b>${room.no}</b><span class="ja"${room.titleLang ? ` lang="${room.titleLang}"` : ""}>${room.titleHtml ?? esc(room.title())}</span>${desc(room.desc())}<small>${t("grid.works", { n: works.length })}</small>`;
    const tiles = $("tiles");
    tiles.className = `tiles n${works.length > 8 ? 10 : 8}`;
    tiles.innerHTML = works
        .map((w, i) => {
        const n = cat.name(w.id);
        const head = w.house ? `<span class="ja" lang="ja">${ruby(w.house.ja, w.house.reading)}</span><span class="desc">${cat.houseDesc(w.house) ? `${esc(cat.houseDesc(w.house))} · ` : ""}<span lang="ja">${ruby(n.ja, n.reading)}</span></span>` : `<span class="ja" lang="ja" style="--name-chars:${[...n.ja].length}">${ruby(n.ja, n.reading)}</span>${desc(n.desc)}`;
        return `<button type="button" class="tile${w === from ? " from" : ""}" data-index="${i}" style="--i:${i}"><span class="tile-sheet"><span class="crest"></span></span><span class="tile-name"><b>${w.code}</b>${head}${w === from ? `<em>${t("grid.from")}</em>` : ""}</span></button>`;
    })
        .join("");
    for (const [i, host] of tiles.querySelectorAll(".crest").entries())
        new Player(host, works[i].id, settings).still();
    const grid = $("grid");
    grid.hidden = false;
    requestAnimationFrame(() => grid.classList.add("open"));
    $("corner").hidden = true;
}
async function closeGrid(index) {
    if (!gridOpen)
        return;
    const grid = $("grid");
    grid.classList.remove("open");
    gridOpen = false;
    $("corner").hidden = false;
    // come back down from the ceiling, face-on to the work that was chosen
    const target = index == null ? (aim ?? works[0]) : works[index];
    if (index != null && target) {
        aim = target;
        camera.now.yaw = camera.to.yaw = near(target.wall.yaw);
    }
    face(target, index != null || small());
    await wait(520);
    if (!gridOpen)
        grid.hidden = true;
}
// ---------- one crest, as large as the screen ----------
let bigPlayer = null;
function openBig() {
    const work = faced ?? (aim?.kind === "work" ? aim : null);
    if (!work || bigOpen)
        return;
    bigOpen = true;
    const big = $("big");
    big.hidden = false;
    $("big-name").innerHTML = nameHtml(work);
    $("big-caption").hidden = true;
    bigPlayer = new Player($("big-crest"), work.id, settings, (caption) => showCaption($("big-caption"), caption, settings));
    bigPlayer.play();
    // the browser's own full screen where it is allowed; the page-filling view is already there if it is not
    try {
        big.requestFullscreen?.()?.catch?.(() => { });
    }
    catch {
        /* refused, as in a sandboxed frame */
    }
}
function closeBig() {
    if (!bigOpen)
        return;
    bigOpen = false;
    bigPlayer?.halt();
    $("big-crest").innerHTML = "";
    $("big").hidden = true;
    try {
        if (document.fullscreenElement)
            document.exitFullscreen?.()?.catch?.(() => { });
    }
    catch {
        /* nothing to leave */
    }
}
document.addEventListener("fullscreenchange", () => !document.fullscreenElement && closeBig());
// ---------- a crest's own poster, and photographs ----------
const poster = mountPoster($("xposter"), $("photo", "dialog"), { cat, settings, onWall: (id) => goTo(`${cat.familyOf[id]}/${id}`), onFocus: (id) => focusOn(id, "sun"), onShare: (id) => share(id) });
// ---------- focus mode ----------
const focus = mountFocus($("focus"), { cat, settings, onShare: (id) => share(id) });
const everyCrest = cat.families.flatMap((f) => f.crests);
/** From the entrance or a poster: the whole catalogue in the books' order, from this crest. From a wall: this room, then the rooms after it. */
function focusOn(id, look) {
    if (!id)
        return;
    if (look === "sun" || !room)
        return focus.open(everyCrest, everyCrest.indexOf(id), "sun");
    const walk = [...walkingRooms.slice(room.index), ...walkingRooms.slice(0, room.index)].flatMap((r) => r.works.map((w) => w.id));
    focus.open(walk, walk.indexOf(id), "sheet");
}
function startFocus() {
    if (focus.isOpen())
        return focus.close();
    if (poster.isOpen())
        return focusOn(poster.current(), "sun");
    if (!$("splash").hidden)
        return focusOn(splashPlayer.id, "sun");
    const work = current() ?? works[0];
    if (work)
        focusOn(work.id, "sheet");
}
for (const id of ["home-focus", "open-focus", "big-focus"])
    $(id).addEventListener("click", startFocus);
addEventListener("keydown", (event) => {
    if ((event.key === "." || event.key.toLowerCase() === "z") && !event.metaKey && !event.ctrlKey && !event.altKey && !document.querySelector("dialog[open]") && !(event.target instanceof Element && event.target.closest("input, textarea")))
        startFocus();
});
const current = () => faced ?? (aim?.kind === "work" ? aim : null);
$("open-poster").addEventListener("click", () => act("poster"));
$("open-photo").addEventListener("click", () => {
    const work = current();
    if (work)
        poster.photo(work.id, "work");
});
$("share-crest").addEventListener("click", () => {
    const work = current();
    if (work)
        share(work.id);
});
// ---------- the crest book ----------
const bookDialog = $("book", "dialog");
let bookChapter = null;
function renderBook() {
    const kept = book.list().filter((e) => cat.crests[e.id]);
    const by = (chapterId) => kept.filter((e) => cat.family[cat.familyOf[e.id]].chapter === chapterId);
    if (!bookChapter || (!by(bookChapter).length && kept.length))
        bookChapter = cat.chapters.find((c) => by(c.id).length)?.id ?? cat.chapters[0].id;
    const chapter = cat.chapter[bookChapter];
    const mine = by(bookChapter);
    const families = chapter.families.filter((f) => mine.some((e) => cat.familyOf[e.id] === f.id));
    const page = !kept.length
        ? `<div class="book-empty"><p class="blank">${t("book.blank")}</p><p>${t("book.empty")}</p></div>`
        : !mine.length
            ? `<div class="book-empty quiet"><p>${t("book.nothing")}</p></div>`
            : families
                .map((f) => `<section><h4><i>${pad(f.no)}</i><span lang="ja">${ruby(f.ja, f.reading)}</span>${cat.familyDesc(f) ? `<span>${esc(cat.familyDesc(f))}</span>` : ""}</h4>` +
                mine
                    .filter((e) => cat.familyOf[e.id] === f.id)
                    .map((e) => {
                    const n = cat.name(e.id);
                    return `<div class="entry row" role="button" tabindex="0" data-go="${f.id}/${e.id}">${mark(e.id)}<span class="row-ja" lang="ja">${ruby(n.ja, n.reading)}</span><span class="row-en">${esc(n.desc)}${complexity(cat, e.id, { bar: false })}</span><span class="entry-tools"><span class="entry-day" data-kept="${esc(e.at ?? "")}"></span><button type="button" class="entry-poster" data-poster="${e.id}" aria-label="${t("book.poster")}" title="${t("strip.poster")}"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3.5" y="2.5" width="13" height="15"/><circle cx="11.5" cy="9" r="3.2"/><path d="M5.5 14.5h6"/></svg></button><button type="button" class="entry-poster" data-share="${e.id}" aria-label="${t("share.label")}" title="${t("strip.share")}">${SHARE_ICON}</button></span></div>`;
                })
                    .join("") +
                `</section>`)
                .join("");
    bookDialog.innerHTML = `<div class="book">
    <div class="page left">
      <header><h2>${t("book.title")}</h2><p>${t("book.mine")}</p><small>${t("book.count", { n: kept.length })}</small></header>
      <nav aria-label="${t("book.chapters")}">${cat.chapters.map((c) => `<button type="button" data-chapter="${c.id}" aria-pressed="${c.id === bookChapter}"><b>${c.no}</b><span class="nm">${esc(cat.chapterName(c))}</span><i>${by(c.id).length || "·"}</i></button>`).join("")}</nav>
      <footer>${t("book.saved")}</footer>
    </div>
    <div class="page right">
      <header><h3><b>${chapter.no}</b><span class="nm">${esc(cat.chapterName(chapter))}</span></h3><button type="button" class="book-close" aria-label="${t("chrome.close")}" title="${t("chrome.close")}">×</button></header>
      <div class="entries">${page}</div>
    </div>
  </div>`;
    fillMarks(bookDialog);
    fillKeptDays(bookDialog);
}
const syncBookCount = () => ($("book-n").textContent = String(book.list().length || ""));
bookDialog.addEventListener("click", (event) => {
    if (!(event.target instanceof Element))
        return;
    if (event.target === bookDialog || event.target.closest(".book-close"))
        return bookDialog.close();
    const chapter = event.target.closest("[data-chapter]");
    if (chapter?.dataset.chapter) {
        bookChapter = chapter.dataset.chapter;
        return renderBook();
    }
    const asShare = event.target.closest("[data-share]");
    if (asShare?.dataset.share)
        return share(asShare.dataset.share);
    const asPoster = event.target.closest("[data-poster]");
    if (asPoster?.dataset.poster) {
        bookDialog.close();
        dropOverlay();
        return poster.open(asPoster.dataset.poster, { label: "book.backToBook", onBack: openBook });
    }
    const entry = event.target.closest("[data-go]");
    if (entry?.dataset.go) {
        bookDialog.close();
        goTo(entry.dataset.go);
    }
});
bookDialog.addEventListener("keydown", (event) => event.key === "Enter" && event.target instanceof Element && event.target.closest("[data-go]")?.click());
const openBook = () => openOverlay("book");
$("open-book").addEventListener("click", openBook);
let toastTimer = 0;
/** A quiet word at the top. It is a popover, so it also shows over an open dialog such as the book. */
function say(html, pulse = false) {
    const toast = $("toast");
    toast.innerHTML = html;
    toast.hidden = false;
    try {
        // hidden first, so that a toast already showing is raised above a dialog opened since
        if (toast.matches(":popover-open"))
            toast.hidePopover();
        toast.showPopover?.();
    }
    catch {
        /* no popover here: the toast is plain */
    }
    $("open-book").classList.toggle("pulse", pulse);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        try {
            toast.hidePopover?.();
        }
        catch {
            /* already hidden */
        }
        toast.hidden = true;
        $("open-book").classList.remove("pulse");
    }, 2200);
}
async function share(id) {
    if ((await shareCrest(cat, id)) === "copied")
        say(t("share.copied"));
}
book.on((id, kept) => {
    syncBookCount();
    works.find((w) => w.id === id)?.label.classList.toggle("is-kept", kept);
    if (bookDialog.open)
        renderBook();
    say(t(kept ? "strip.keptToast" : "strip.unkeptToast"), kept);
});
// ---------- hands ----------
// keys must always reach the gallery: a pressed button does not keep the focus, and the frame takes it on any touch
addEventListener("pointerdown", () => {
    try {
        window.focus();
    }
    catch {
        /* not allowed here */
    }
});
document.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (button && !button.closest("dialog, .settings"))
        button.blur();
}, true);
$("strip").addEventListener("click", (event) => {
    const b = event.target instanceof Element ? event.target.closest("[data-act]") : null;
    if (b)
        act(b.dataset.act);
});
// the construction: the finished crest with every guide still on the paper, shown or hidden by the button in the strip, or C.
const showConstruction = (on) => faced?.player.showConstruction(on);
function toggleConstruction() {
    if (!faced || !settings.get().guides)
        return;
    shown = !shown;
    $("show-construction").setAttribute("aria-pressed", String(shown));
    showConstruction(shown);
}
$("show-construction").addEventListener("click", toggleConstruction);
$("show-construction").hidden = !settings.get().guides;
// a double click on the work in front draws it again (the view holds the pointer, so the work is found under it)
$("view").addEventListener("dblclick", (event) => faced && document.elementFromPoint(event.clientX, event.clientY)?.closest(".work") === faced.node && act("again"));
$("again").addEventListener("click", () => act("again"));
$("read-label").addEventListener("click", () => act("label"));
$("back").addEventListener("click", () => act("enter"));
$("name").addEventListener("click", () => (faced ?? aim)?.kind === "work" && face(faced ?? aim, true));
$("open-grid").addEventListener("click", () => act("grid"));
$("open-big").addEventListener("click", () => act("big"));
$("close-grid").addEventListener("click", () => closeGrid(null));
$("tiles").addEventListener("click", (event) => {
    const tile = event.target instanceof Element ? event.target.closest(".tile") : null;
    if (tile)
        closeGrid(Number(tile.dataset.index));
});
$("close-big").addEventListener("click", closeBig);
$("big-again").addEventListener("click", () => bigPlayer?.play());
$("big").addEventListener("click", (event) => event.target === $("big") && closeBig());
const KEYS = { ArrowLeft: "previous", a: "previous", ArrowRight: "next", d: "next", ArrowUp: "up", w: "up", ArrowDown: "back", s: "back", Enter: "enter", " ": "enter", "]": "nextRoom", PageDown: "nextRoom", "[": "previousRoom", PageUp: "previousRoom", r: "again", c: "construction", l: "label", g: "grid", f: "big", p: "poster" };
addEventListener("keydown", (event) => {
    if ((!room && !poster.isOpen()) || event.metaKey || event.ctrlKey || event.altKey || document.querySelector("dialog[open]") || (event.target instanceof Element && event.target.closest("input, textarea, .settings")))
        return;
    if (poster.isOpen())
        return event.key === "Escape" ? poster.close() : undefined;
    if (event.key === "Escape")
        return bigOpen ? closeBig() : gridOpen ? closeGrid(null) : undefined;
    const name = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!name)
        return;
    // In the tower, these keys stay inside the stack, including at its ends.
    if (room?.kind === "tower" && room.floor !== undefined && event.key.startsWith("Page")) {
        event.preventDefault();
        const step = event.key === "PageUp" ? 1 : -1;
        const target = byKey.get(`tower/${room.floor + step}`);
        if (!gridOpen && !bigOpen && target)
            through(null, step, target);
        return;
    }
    if ((name === "enter") && event.target instanceof Element && event.target.closest("button, a, [role=button]"))
        return;
    event.preventDefault();
    if (bigOpen)
        return name === "again" ? bigPlayer?.play() : name === "big" || name === "back" ? closeBig() : undefined;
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
    if (camera.settled)
        camera.apply();
};
view.addEventListener("pointerdown", (event) => {
    down = { x: event.clientX, y: event.clientY, yaw: camera.now.yaw, target: event.target };
    view.setPointerCapture?.(event.pointerId);
});
view.addEventListener("pointermove", (event) => {
    if (!down || busy)
        return;
    const dx = event.clientX - down.x, dy = event.clientY - down.y;
    if (!dragging && Math.hypot(dx, dy) < 8)
        return;
    dragging = true;
    view.classList.add("dragging");
    // pulling the view down tilts your head up, toward the ceiling
    lookTo(down.yaw - dx * degreesPerPixel(), Math.max(0, Math.min(64, dy * degreesPerPixel() * 1.3 - 6)));
});
const release = (event) => {
    if (!down)
        return;
    const { target } = down;
    down = null;
    view.classList.remove("dragging");
    if (dragging) {
        dragging = false;
        return camera.now.pitch > 26 ? openGrid() : snap();
    }
    if (busy)
        return;
    const hit = document.elementFromPoint(event.clientX, event.clientY) ?? target;
    if (!(hit instanceof Element))
        return;
    const where = hit.closest(".house-where");
    if (where)
        return showHouseMap(where.dataset.house);
    const label = hit.closest?.(".label");
    if (label) {
        const owner = works.find((w) => w.label === label);
        if (owner)
            return face(aim === owner.labelStop ? owner : owner.labelStop);
        return;
    }
    const node = hit.closest(".work");
    if (node) {
        const work = works[Number(node.dataset.index)];
        if (!work)
            return;
        // a click on a work that is drawing finishes it; it never starts it over (a double click, R or ↻ does)
        if (work === faced && (work.player.hurry() || work.player.finish()))
            return;
        return work === aim && close ? undefined : face(work, true);
    }
    const sign = hit.closest?.(".sign[data-door]");
    if (sign)
        return face(doors.find((d) => d.sign === sign), true);
    const door = hit.closest?.(".door, .front");
    if (door)
        return through(doors.find((d) => d.node === door));
    if (close && aim)
        face(aim.kind === "label" ? aim.work : aim, false);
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
    if (busy || gridOpen)
        return;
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
    if (name === "captions" && settings.get().captions === "off")
        $("caption").hidden = true;
    if (name === "guides") {
        shown = settings.get().finish === "construction" && settings.get().guides;
        $("show-construction").setAttribute("aria-pressed", String(shown));
        $("show-construction").hidden = !settings.get().guides;
    }
    if (name === "finish") {
        shown = settings.get().finish === "construction" && settings.get().guides;
        $("show-construction").setAttribute("aria-pressed", String(shown));
        if (faced && faced.player.state !== "playing")
            faced.player.still();
        return;
    }
    if (faced && name !== "ink" && name !== "paper" && name !== "captions")
        settings.get().trigger === "faced" || name !== "trigger" ? faced.player.play() : faced.player.still();
});
mountSettings($("open-settings"), $("settings"), settings, { inks: INKS, papers: PAPERS });
mountSignIn($("open-signin"), $("signin", "dialog"));
const linkToday = () => ($("bar-today", "a").href = `/today${linkLanguage ? `?lang=${lang()}` : ""}`);
onLang(linkToday);
linkToday();
mountLanguage($("langs", "dialog"));
const samuraiRooms = rooms.filter((r) => r.kind === "samurai");
const finder = mountFinder($("finder", "dialog"), cat, {
    planLink: () => planPath(room, current()?.id),
    galleryTags: (chapter) => walkingRooms.filter((r) => r.family?.chapter === chapter.id).map((r) => ({
        go: r.part ? `${r.go}/${r.crests[0]}` : r.go,
        key: r.key,
        html: `<i>${r.no}${r.part ? `·${r.part + 1}` : ""}</i><span lang="ja">${ruby(r.family.ja, r.family.reading)}</span>${desc(cat.familyDesc(r.family))}<small class="tag-floor">${t("finder.floor", { floor: places.get(r.key).level })}</small>`,
    })),
    onSearch: updateSearchAddress,
    onGo: (path) => (path === "book" ? openBook() : path === "credits" || path === "works" ? openOverlay(path) : goTo(path)),
    halls: () => [
        { id: "tower", mark: MARKS.tower, name: t("finder.tower"), note: `1F–${Math.ceil(TOWER.length / TOWER_CAPACITY)}F`, tags: rooms.filter((r) => r.kind === "tower").map((r) => ({ go: r.go, key: r.key, html: `<i>${r.no}</i>${t("finder.floor", { floor: r.floor })}` })) },
        { id: "pavilion", mark: MARKS.golden, name: t("room.golden"), note: `${t("finder.goldenNote")} · ${t("finder.floor", { floor: places.get("golden").level })}`, tags: [{ go: "pavilion", key: "golden", html: `<i lang="ja">${MARKS.golden}</i>${t("finder.outside")}` }, ...inner.map((r, i) => ({ go: r.go, key: r.key, html: `<i lang="ja">${MARKS.golden}</i>${t("finder.inside", { n: numeral(i + 1) })}` }))] },
        { id: "samurai", mark: MARKS.samurai, name: t("finder.samurai"), note: `${HOUSES.length} · ${t("finder.floor", { floor: places.get(samuraiRooms[0].key).level })}`, tags: samuraiRooms.flatMap((r) => [...new Set(r.works.map((w) => w.house))].map((h) => ({ go: `${r.go}/${h.crests[0]}`, key: r.key, html: `<i lang="ja">${MARKS.samurai}</i><span lang="ja">${ruby(h.ja, h.reading)}</span>${desc(cat.houseDesc(h))}` }))) },
        { id: "about", mark: MARKS.about, name: t("finder.about"), note: "", tags: [{ go: "credits", html: `<i>i</i>${t("page.credits")}` }, { go: "works", html: `<i>W</i>${t("page.works")}` }] },
    ],
});
$("open-finder").addEventListener("click", () => openOverlay("directory"));
// ---------- the two wall-text pages ----------
const pages = mountPages($("page", "dialog"));
for (const b of document.querySelectorAll("[data-page]"))
    b.addEventListener("click", () => {
        if (isOverlay(b.dataset.page))
            openOverlay(b.dataset.page);
    });
// ---------- the views that open over a room: the book, the directory and the two pages ----------
// Each has its own address. Opening one pushes it, so Back closes it; a view reached by a link or by Forward is closed the same way,
// and one that is the first thing in the history is closed by writing the room's address over it, so Back never leaves the site.
let overlay = null, bgPath = "/";
const overlayDialog = { book: bookDialog, directory: $("finder", "dialog"), credits: $("page", "dialog"), works: $("page", "dialog") };
const OPENERS = {
    book: () => {
        renderBook();
        if (!bookDialog.open)
            bookDialog.showModal();
    },
    directory: (query) => finder.open(room?.key, room?.kind === "gallery" ? room.family.chapter : room?.kind === "hall" ? "pavilion" : room?.kind, query),
    credits: () => pages.open("credits"),
    works: () => pages.open("works"),
};
/** The page's own address, unless a view is open over it: then it is only remembered, for when the view closes. */
function address(path, push = false) {
    bgPath = path;
    if (!overlay)
        setPage(path, push);
}
function openOverlay(name, { push = true, initial = false, query = null } = {}) {
    const was = overlay;
    const path = query === null ? `/${name}` : searchPath(query);
    overlay = { name, path, pushed: was ? was.pushed : push || !initial };
    setPage(path, push && !was);
    OPENERS[name](query ?? "");
}
function updateSearchAddress(query, submit) {
    if (overlay?.name !== "directory")
        return;
    const path = query === null ? "/directory" : searchPath(query);
    const push = submit && path !== overlay.path;
    if (push) {
        // Restore the last submitted address before adding the current draft to history.
        setPage(overlay.path);
        overlay.path = path;
    }
    if (query === null)
        overlay.path = path;
    setPage(path, push);
}
/** The view's history entry is about to be taken over by another view: it no longer closes by going back. */
function dropOverlay() {
    if (!overlay)
        return;
    overlay = null;
    setPage(bgPath);
}
for (const [name, dialog] of Object.entries(overlayDialog))
    dialog.addEventListener("close", () => {
        if (!overlay || overlay.name !== name)
            return;
        const { pushed } = overlay;
        overlay = null;
        if (pushed && location.pathname !== "/search")
            history.back();
        else
            setPage(bgPath);
    });
const closeOverlays = () => {
    overlay = null;
    for (const dialog of new Set(Object.values(overlayDialog)))
        if (dialog.open)
            dialog.close();
};
// ---------- moving about ----------
function showRoom(found, push) {
    const splash = $("splash");
    if (!splash.hidden) {
        splashPlayer.halt();
        splash.classList.add("opening");
        setTimeout(() => (splash.hidden = true), reduced.matches ? 0 : 1400);
    }
    for (const id of ["bar", "strip", "corner"])
        $(id).hidden = false;
    if (gridOpen) {
        gridOpen = false;
        $("grid").hidden = true;
        $("grid").classList.remove("open");
    }
    closeBig();
    poster.close(false);
    address(pathOf(found.room), push);
    buildRoom(found.room, found.id);
}
/** Goes to a room key ("kiri/gosan-no-kiri"). A new room is pushed on the history; another work in the same room only replaces. */
function goTo(go, { push = true } = {}) {
    const found = find(go);
    if (!found)
        return;
    const fromSearch = overlay?.name === "directory" && location.pathname === "/search";
    if (overlay) {
        overlay = null;
        if (!fromSearch) {
            push = false;
            setPage(bgPath);
        }
    }
    if (room === found.room && $("splash").hidden) {
        const work = found.id ? works.find((w) => w.id === found.id) : undefined;
        if (fromSearch)
            address(pathOf(room, work?.id ?? current()?.id), push);
        if (work && work !== current())
            face(work, true);
        return;
    }
    showRoom(found, push);
}
/** Back to the entrance poster, which goes on from the crest you were looking at. */
function goHome({ push = true } = {}) {
    const from = current()?.id;
    leave();
    for (const w of works)
        w.player.halt();
    room = null;
    aim = null;
    for (const id of ["bar", "strip", "corner"])
        $(id).hidden = true;
    const splash = $("splash");
    splash.hidden = false;
    requestAnimationFrame(() => splash.classList.remove("opening"));
    if (from)
        splashPlayer.id = from;
    address("/", push);
    playSplash();
}
$("home").addEventListener("click", (event) => {
    event.preventDefault();
    dropOverlay();
    goHome();
});
// drilling down: the crest in the sun, on its wall
const drill = () => {
    if (shuffling)
        shuffling.stop = true;
    else
        goTo(`${cat.familyOf[splashPlayer.id]}/${splashPlayer.id}`);
};
for (const id of ["sun", "splash-note", "drill"])
    $(id).addEventListener("click", drill);
const SPLASH = ["hidari-mitsu-tomoe", "kikyo", "maru-ni-chigai-takanoha", "ume-bachi", "janome"].filter((id) => cat.crests[id]);
let turn = 0;
const splashSettings = { get: () => ({ ...settings.get(), speed: 1.5, loop: false, guides: true, pen: false, options: { widths: false } }) };
const noteName = (id) => {
    const n = cat.name(id);
    return `${desc(n.desc)}<span lang="ja">${ruby(n.ja, n.reading)}</span>`;
};
const splashPlayer = new Player($("splash-crest"), SPLASH[0], splashSettings);
/** The big plate number beside the sun: the crest's number in the catalogue, with its id and its place in the galleries. */
function showNumber(id) {
    const family = cat.family[cat.familyOf[id]];
    $("home-number").innerHTML = `<small>№</small><b>${pad(cat.no(id))}</b><span>${id} · ${pad(family.no)}–${pad(family.crests.indexOf(id) + 1, 2)} <span lang="ja">${ruby(family.ja, family.reading)}</span></span>${complexity(cat, id)}`;
}
const playSplash = () => {
    $("splash-note").replaceChildren();
    showNumber(splashPlayer.id);
    splashPlayer.play();
};
splashPlayer.onEnd = () => {
    $("splash-note").innerHTML = noteName(splashPlayer.id);
    if (reduced.matches)
        return;
    splashPlayer.again = setTimeout(() => {
        splashPlayer.id = SPLASH[++turn % SPLASH.length];
        playSplash();
    }, 3200);
};
// ---------- the shuffle: about once a minute the sun riffles through crests, then lands on one and draws it ----------
const DECK = cat.families.filter((_, i) => i % 4 === 1).map((f) => f.base);
let lastTouch = performance.now(), shuffling = null;
for (const type of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"])
    addEventListener(type, () => (lastTouch = performance.now()), { passive: true });
async function shuffle() {
    if (shuffling || reduced.matches || document.hidden || $("splash").hidden || splashPlayer.state !== "still")
        return;
    const frames = (await Promise.all(DECK.map(async (id) => ({ id, svg: await crestSvg(id) })))).filter((f) => Boolean(f.svg));
    if (frames.length < 8 || $("splash").hidden || splashPlayer.state !== "still")
        return;
    const sun = $("sun"), host = $("splash-crest");
    splashPlayer.halt();
    const run = { stop: false };
    shuffling = run;
    const start = Math.floor(Math.random() * frames.length);
    let frame = frames[start];
    // slow, then a blur of crests, then slow again: each cut is clean, and the sun gives a small tick with it
    for (let i = 0; i < frames.length && !run.stop && !$("splash").hidden; i++) {
        const phase = i / (frames.length - 1), pace = Math.sin(Math.PI * phase);
        frame = frames[(start + i) % frames.length];
        host.innerHTML = frame.svg;
        showNumber(frame.id);
        sun.classList.toggle("fast", pace > 0.72);
        sun.classList.remove("tick");
        void sun.offsetWidth;
        sun.classList.add("tick");
        $("splash-note").innerHTML = noteName(frame.id);
        await new Promise((done) => setTimeout(done, 330 - 285 * pace));
    }
    sun.classList.remove("fast", "tick");
    shuffling = null;
    if ($("splash").hidden)
        return;
    splashPlayer.id = frame.id;
    playSplash();
}
setInterval(() => performance.now() - lastTouch > 9000 && shuffle(), 60000);
// for a look at it without the wait: dispatch "hyakumon:shuffle" on the window
addEventListener("hyakumon:shuffle", shuffle);
// ---------- another language ----------
onLang(() => {
    translatePage(document);
    if (room) {
        const work = current();
        buildRoom(room, work?.id ?? null, close);
    }
    else if (!$("splash").hidden) {
        showNumber(splashPlayer.id);
        document.querySelector("#splash .p-no").textContent = t("grid.works", { n: thousands(cat.count) });
        if (!shuffling && $("splash-note").hasChildNodes())
            $("splash-note").innerHTML = noteName(splashPlayer.id);
    }
});
// ---------- the address the page was opened at, and Back and Forward ----------
applyLook();
syncBookCount();
$("splash-crest-count").textContent = thousands(cat.count);
$("splash-gallery-count").textContent = thousands(plan.filter((r) => r.kind === "gallery").length);
$("splash-wing-count").textContent = thousands(cat.chapters.length);
document.querySelector("#splash .p-no").textContent = t("grid.works", { n: thousands(cat.count) });
document.querySelector("#splash .p-title [lang=ja]").innerHTML = ruby(BRAND, BRAND_READING);
$("enter").addEventListener("click", () => goTo("tomoe"));
const showPoster = (id) => poster.open(id, { label: "chrome.toEntrance", onBack: () => goHome() });
/** Shows what the address names. `initial` is the first showing, when the entrance is drawn under whatever is named. */
function route({ initial = false } = {}) {
    syncPage();
    const pathname = decodeURIComponent(location.pathname).replace(/\.html$/, "").replace(/\/+$/, "") || "/";
    const [first, second] = pathname.split("/").filter(Boolean);
    const id = crestAt(pathname);
    const searching = pathname === "/search";
    const query = searching ? new URLSearchParams(location.search).get("q") ?? "" : null;
    const named = searching ? "directory" : isOverlay(first) && !second ? first : null;
    if (!initial) {
        if (focus.isOpen())
            focus.close();
        closeBig();
        if (poster.isOpen() && poster.current() !== id)
            poster.close(false);
        if (overlay && overlay.name !== named)
            closeOverlays();
    }
    if (id) {
        setPage(crestPath(id));
        if (initial) {
            $("splash").hidden = true;
            splashPlayer.id = id;
        }
        if (!poster.isOpen() || poster.current() !== id)
            showPoster(id);
        return;
    }
    const found = lookup(pathname);
    if (found) {
        if (initial)
            $("splash").hidden = true;
        return goTo(found.id ? `${found.room.go}/${found.id}` : found.room.go, { push: false });
    }
    if (named) {
        if (initial)
            playSplash();
        if (overlay?.name !== named || named === "directory")
            openOverlay(named, { push: false, initial, query });
        return;
    }
    if (initial)
        playSplash();
    else if (room || poster.isOpen() || $("splash").hidden)
        goHome({ push: false });
    if (pathname !== "/")
        address("/");
}
addEventListener("popstate", () => route());
(function start() {
    const params = new URLSearchParams(location.search);
    const card = params.get("card");
    if (card && cat.crests[card]) {
        // the clean sheet the preview pictures are taken of
        document.documentElement.classList.add("card");
        $("splash").hidden = true;
        poster.open(card, { label: "", card: true }).then(() => (document.body.dataset.card = "ready"));
        return;
    }
    const sheet = params.get("sheet");
    if (sheet && cat.crests[sheet]) {
        // the poster as the page draws it, without its buttons: the picture a download is painted from
        document.documentElement.classList.add("sheet");
        $("splash").hidden = true;
        poster.open(sheet, { label: "", sheet: true }).then(() => (document.body.dataset.sheet = "ready"));
        return;
    }
    // an old address, #room/crest or #credits, is taken to its own path
    const old = decodeURIComponent(location.hash.slice(1));
    if (old && location.pathname === "/") {
        const found = find(old);
        setPage(isOverlay(old) ? `/${old}` : found ? pathOf(found.room, found.id) : "/");
    }
    route({ initial: true });
})();
translatePage(document);
document.documentElement.classList.remove("pending");
