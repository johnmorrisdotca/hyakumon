// The floor plan drawing: walls with door gaps and swings, plan symbols, labels, exit signs and the marker, in metres on one frame for every floor.
import building from "./building.js";
import type { Box, Door, Floor, Point, Rectangle, Room, RoomKind } from "./building-data.js";

const esc = (text: unknown) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const num = (n: number) => Math.round(n * 100) / 100;
const poly = (ring: Point[]) => ring.map((p) => p.join(",")).join(" ");
const box = (r: Room): Box => { const [[a, b], , [c, d]] = r.polygon; return [a, b, c, d]; };

export const FACILITIES = ["entrance", "vestibule", "info", "cloak", "shop", "cafe", "book", "toilets", "accessible"];
export const OPEN_GROUND = ["garden", "court", "plaza"];

const all = building.floors[0];
const points = [...all.outline.flat(), ...all.grounds.flatMap((g) => g.polygon)];
const PAD = 9;
export const FRAME: Box = [
  Math.min(...points.map((p) => p[0])) - PAD, Math.min(...points.map((p) => p[1])) - PAD,
  Math.max(...points.map((p) => p[0])) + PAD, Math.max(...points.map((p) => p[1])) + PAD + 7,
];
export const FRAME_SIZE = [FRAME[2] - FRAME[0], FRAME[3] - FRAME[1]];

const GLYPHS = {
  toilets: '<circle cx="7" cy="5" r="2"/><path d="M7 8v7M4 9.5h6M5.5 15v6M8.5 15v6"/><circle cx="17" cy="5" r="2"/><path d="M17 8l-3.5 8h7zM15.5 16v5M18.5 16v5M12 2v20"/>',
  accessible: '<circle cx="10" cy="4" r="2"/><path d="M10 7v6h5l2.5 6M7.5 10h6"/><path d="M7.5 14.5a5 5 0 1 0 7 6"/>',
  cafe: '<path d="M4 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM15 10h2a2.5 2.5 0 0 1 0 5h-2M7 3v3M11 3v3"/>',
  shop: '<path d="M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r="1" class="solid"/>',
  cloak: '<path d="M12 8a2 2 0 1 1 2-2M12 8v2.5L3 17h18l-9-6.5"/>',
  book: '<path d="M3 6h7a2 2 0 0 1 2 2v11a2 2 0 0 0-2-2H3zM21 6h-7a2 2 0 0 0-2 2v11a2 2 0 0 1 2-2h7z"/>',
  vestibule: '<path d="M12 3v14M6 11l6 6 6-6M4 21h16"/>',
  exit: '<circle cx="9" cy="4.8" r="1.8" class="solid"/><path d="M8 8l-3 4.5M8 8l3.5 2 3-2.5M10.5 10.5L8 16l-3 2M10.5 10.5l3 3.5v5M17 4h4v16h-4"/>',
};
const glyph = (name: keyof typeof GLYPHS, x: number, y: number, size: number) =>
  `<svg class="map-glyph glyph-${name}" x="${num(x - size / 2)}" y="${num(y - size / 2)}" width="${size}" height="${size}" viewBox="0 0 24 24">${GLYPHS[name]}</svg>`;

function unit(door: Door): Point { return door.along === "x" ? [1, 0] : [0, 1]; }
function toward(door: Door, room: Room): Point {
  const [a, b, c, d] = box(room);
  const u = unit(door);
  const n: Point = [u[1], u[0]];
  const side = n[0] ? (door.at[0] < (a + c) / 2 ? 1 : -1) : (door.at[1] < (b + d) / 2 ? 1 : -1);
  return [n[0] * side, n[1] * side];
}

function wallPaths(floor: Floor) {
  const doors = new Map(floor.doors.map((d) => [d.id, d]));
  const inner: string[] = [], outer: string[] = [];
  for (const wall of floor.walls) {
    const axis = wall.from[0] === wall.to[0] ? 1 : 0;
    const lo = Math.min(wall.from[axis], wall.to[axis]), hi = Math.max(wall.from[axis], wall.to[axis]);
    const across = wall.from[axis === 0 ? 1 : 0];
    const gaps = wall.openings.map((id) => doors.get(id)!).map((d): Point => [Math.max(lo, d.at[axis] - d.width / 2), Math.min(hi, d.at[axis] + d.width / 2)])
      .sort((p, q) => p[0] - q[0]);
    let at = lo;
    const path = wall.rooms.length === 1 ? outer : inner;
    const line = (s: number, e: number) => path.push(axis ? `M${num(across)},${num(s)}V${num(e)}` : `M${num(s)},${num(across)}H${num(e)}`);
    for (const [s, e] of gaps) {
      if (s > at) line(at, s);
      at = Math.max(at, e);
    }
    if (hi > at) line(at, hi);
  }
  return [inner.join(""), outer.join("")];
}

function swing(door: Door, rooms: Map<string, Room>) {
  if (door.kind === "passage") return "";
  const r = door.width / 2;
  const [x, y] = door.at;
  const u = unit(door);
  const [first, second] = door.rooms.map((id) => rooms.get(id));
  const inward = toward(door, first!);
  const outward: Point = [-inward[0], -inward[1]];
  let n = second ? toward(door, second) : outward;
  if (door.kind === "entry" || door.kind === "exit" || door.kind === "garden") n = outward;
  const cross = n[0] * u[1] - n[1] * u[0];
  const leaves = [-1, 1].map((side) => {
    const hx = x + u[0] * r * side, hy = y + u[1] * r * side;
    const tip: Point = [hx + n[0] * r, hy + n[1] * r];
    const sweep = (side < 0 ? cross > 0 : cross < 0) ? 1 : 0;
    return `<path class="door-leaf" d="M${num(hx)},${num(hy)}L${num(tip[0])},${num(tip[1])}"/><path class="door-arc" d="M${num(tip[0])},${num(tip[1])}A${num(r)},${num(r)} 0 0 ${sweep} ${num(x)},${num(y)}"/>`;
  });
  return leaves.join("");
}

const textWidth = (text: string) => [...text].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 255 ? 1 : 0.58), 0);
function label(text: string, x: number, y: number, size: number, width: number, cls = "map-label", turn = false) {
  let lines = [text];
  if (textWidth(text) * size > width && text.includes(" ")) {
    const words = text.split(" ");
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
      const wide = Math.max(...pair.map(textWidth));
      if (!best || wide < best.wide) best = { pair, wide };
    }
    if (best) lines = best.pair;
  }
  const fitted = Math.min(size, width / Math.max(1, ...lines.map(textWidth)));
  const spots = lines.map((line, i) => y + (i - (lines.length - 1) / 2) * fitted * 1.15);
  const body = lines.map((line, i) => `<tspan x="${num(x)}" y="${num(spots[i]!)}">${esc(line)}</tspan>`).join("");
  return `<text class="${cls}" font-size="${num(fitted)}"${turn ? ` transform="rotate(-90 ${num(x)} ${num(y)})"` : ""}>${body}</text>`;
}

function stairSymbol(r: Room) {
  const [a, b, c, d] = box(r);
  const x = a + 1.4, w = c - a - 2.8, y = b + 1.0;
  const treads = Array.from({ length: 9 }, (_, i) => `M${num(x)},${num(y + 0.45 * i)}h${num(w)}`).join("");
  return `<path class="map-stair-treads" d="M${num(x)},${num(y)}h${num(w)}v${num(4.4)}h${num(-w)}z${treads}"/>
    <path class="map-stair-arrow" d="M${num((a + c) / 2)},${num(y + 4.2)}V${num(y + 0.5)}M${num((a + c) / 2 - 0.6)},${num(y + 1.3)}l0.6,-0.8l0.6,0.8"/>`;
}
function liftSymbol(r: Room) {
  const [a, b, c] = box(r);
  const s = 2.3, y = b + 0.9;
  return [a + 1.1, c - 1.1 - s].map((x) => `<path class="map-lift-car" d="M${num(x)},${num(y)}h${s}v${s}h${-s}zM${num(x)},${num(y)}l${s},${s}M${num(x + s)},${num(y)}l${-s},${s}"/>`).join("");
}

function trees(ground: Room) {
  const [[a, b], , [c, d]] = ground.polygon;
  if (ground.kind === "plaza") return "";
  const cols = Math.max(1, Math.round((c - a) / 7.2)), rows = Math.max(1, Math.round((d - b) / 7.2));
  const list: Point[] = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (ground.kind === "garden" && i === 1 && j === 2) continue;
    list.push([a + (i + (j % 2 ? 0.62 : 0.38)) * 7.2, b + (j + 0.5) * 7.2]);
  }
  return list.map(([x, y]) => `<circle class="map-tree" cx="${num(x)}" cy="${num(y)}" r="2.1"/><circle class="map-tree-top" cx="${num(x - 0.4)}" cy="${num(y - 0.4)}" r="1.1"/>`).join("");
}

function exitSign(door: Door, rooms: Map<string, Room>, kind: "stair" | "exit") {
  const inside = rooms.get(door.rooms[0])!;
  const n = toward(door, inside);
  const stairSide = kind === "stair";
  const intoOtherRoom = stairSide ? toward(door, rooms.get(door.rooms[1])!) : null;
  const at: Point = intoOtherRoom ? [-intoOtherRoom[0], -intoOtherRoom[1]] : n;
  const x = door.at[0] + at[0] * 1.5, y = door.at[1] + at[1] * 1.5;
  return `<g class="map-exit"><rect x="${num(x - 1.2)}" y="${num(y - 1.2)}" width="2.4" height="2.4" rx="0.25"/>${glyph("exit", x, y, 2.1)}</g>`;
}

function exitArrow(door: Door, rooms: Map<string, Room>) {
  const room = rooms.get(door.rooms[0])!;
  if (!["corridor", "concourse"].includes(room.kind)) return "";
  const [a, b, c, d] = box(room);
  const vertical = d - b > c - a;
  const cx = (a + c) / 2, cy = (b + d) / 2;
  const sign = vertical ? Math.sign(door.at[1] - cy) : Math.sign(door.at[0] - cx);
  if (!sign) return "";
  const start = vertical ? door.at[1] - sign * 7.5 : door.at[0] - sign * 7.5;
  const end = start + sign * 3.4;
  const head = 0.7;
  const d1 = vertical
    ? `M${num(cx)},${num(start)}V${num(end)}M${num(cx - head)},${num(end - sign * head)}L${num(cx)},${num(end)}L${num(cx + head)},${num(end - sign * head)}`
    : `M${num(start)},${num(cy)}H${num(end)}M${num(end - sign * head)},${num(cy - head)}L${num(end)},${num(cy)}L${num(end - sign * head)},${num(cy + head)}`;
  return `<path class="map-exit-arrow" d="${d1}"/>`;
}

export interface FloorTarget {
  id: string;
  polygon: Rectangle;
  kind: RoomKind;
  href: string;
  selected: boolean;
  room: Room;
}
interface FloorOptions {
  name: (room: Room) => string;
  code: (room: Room) => string | number | undefined;
  here?: Room | null;
  ariaLabel: string;
  hit: (target: FloorTarget) => string;
  href: (room: Room) => string;
  selected: string | null;
  north: string;
  scale: string;
}
export function floorSvg(floor: Floor, options: FloorOptions) {
  const { name, code, here, ariaLabel, hit } = options;
  const rooms = new Map(floor.rooms.map((r) => [r.id, r]));
  const [x, y, u, v] = FRAME;
  const [innerWalls, outerWalls] = wallPaths(floor);
  const g = building.grid;
  const content = [];

  if (floor.level > 1) content.push(`<path class="map-below" d="${building.floors[0].outline.map((ring) => `M${poly(ring)}Z`).join("")}" fill-rule="evenodd"/>`);
  for (const ground of floor.grounds) {
    const [[a, b], , [c, d]] = ground.polygon;
    const named = (c - a) * (d - b) > 2 * 7.2 * 7.2 ? label(name(ground), (a + c) / 2, d - 3.4, 1.9, c - a - 2, "map-label map-label-dim") : "";
    content.push(`<g class="map-ground map-${ground.kind}"><polygon points="${poly(ground.polygon)}"/>${trees(ground)}${named}</g>`);
  }
  for (const r of floor.rooms) content.push(`<polygon class="map-fill map-${r.kind}" points="${poly(r.polygon)}"/>`);

  const symbols = [];
  for (const r of floor.rooms) {
    const [a, b, c, d] = box(r);
    const w = c - a, cx = (a + c) / 2, cy = (b + d) / 2;
    const title = name(r);
    const short = String(code(r) ?? "");
    if (r.kind === "stair") symbols.push(stairSymbol(r), label(title, cx, d - 1.15, 1.55, w - 1));
    else if (r.kind === "lift") symbols.push(liftSymbol(r), label(title, cx, d - 1.15, 1.55, w - 1));
    else if (Object.hasOwn(GLYPHS, r.kind) && FACILITIES.includes(r.kind)) {
      symbols.push(glyph(r.kind as keyof typeof GLYPHS, cx, cy - 1.1, r.polygon[2][0] - r.polygon[0][0] > 10 ? 3.4 : 3), label(title, cx, cy + 2.15, 1.6, (c - a) - 0.8));
    } else if (r.kind === "entrance" || r.kind === "vestibule") {
      symbols.push(label(title, cx, cy, 2.1, c - a - 3, "map-label map-label-big"));
    } else if (r.kind === "concourse") {
      symbols.push(label(title, cx, cy, 1.9, c - a - 3, "map-label map-label-big"));
    } else if (r.kind === "corridor") {
      const vertical = d - b > c - a;
      if ((vertical ? d - b : c - a) >= 18) symbols.push(label(title, cx, cy, 1.5, (vertical ? d - b : c - a) - 6, "map-label map-label-dim", vertical));
    } else if (r.kind === "reserve") {
      // hatched
    } else if (short) symbols.push(label(short, cx, cy, 2.1, w - 0.8, "map-code"));
    else symbols.push(label(title, cx, cy, 1.9, w - 1.2, "map-code"));
  }

  const doors = floor.doors.map((door) => swing(door, rooms)).join("");
  const signs = [], arrows = [];
  for (const door of floor.doors) {
    const stairDoor = door.rooms.some((id) => rooms.get(id)?.kind === "stair");
    if (door.kind === "exit" && door.rooms.includes("outside")) {
      const inside = rooms.get(door.rooms[0])!;
      signs.push(exitSign(door, rooms, "exit"));
      if (inside.kind !== "stair") arrows.push(exitArrow(door, rooms));
    } else if (stairDoor && floor.level > 1) {
      const room = rooms.get(door.rooms.find((id) => rooms.get(id)?.kind === "stair")!)!;
      signs.push(exitSign({ ...door, rooms: [room.id, door.rooms.find((id) => id !== room.id)!] }, rooms, "stair"));
    }
  }
  const entry = floor.doors.filter((door) => door.kind === "entry");
  const mains = entry.map((door) => {
    const [dx, dy] = door.at;
    return `<path class="map-entry-arrow" d="M${num(dx)},${num(dy + 5.6)}V${num(dy + 1.4)}M${num(dx - 0.9)},${num(dy + 2.3)}L${num(dx)},${num(dy + 1.3)}L${num(dx + 0.9)},${num(dy + 2.3)}"/>
`;
  }).join("");

  const marker = here ? (() => {
    const [a, b, c] = box(here);
    return `<g class="map-here"><circle class="ring" cx="${num(c - 1.5)}" cy="${num(b + 1.5)}" r="1.5"/><circle class="dot" cx="${num(c - 1.5)}" cy="${num(b + 1.5)}" r="0.85"/></g>`;
  })() : "";

  const targets = [
    ...floor.rooms.map((r) => ({ id: r.id, polygon: r.polygon, kind: r.kind, href: r.path ? options.href(r) : "", selected: r.id === options.selected, room: r })),
    ...floor.grounds.map((r) => ({ id: r.id, polygon: r.polygon, kind: r.kind, href: "", selected: r.id === options.selected, room: r })),
  ].map((r) => hit(r)).join("");

  return `<svg class="building-plan" role="group" viewBox="${num(x)} ${num(y)} ${num(u - x)} ${num(v - y)}" style="aspect-ratio:${num(u - x)}/${num(v - y)}" aria-label="${esc(ariaLabel)}">
    <defs><pattern id="grid-lines" width="${g}" height="${g}" patternUnits="userSpaceOnUse"><path d="M${g},0H0V${g}"/></pattern>
    <pattern id="reserve-lines" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V2"/></pattern>
    <pattern id="lawn-lines" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0V1.6"/></pattern></defs>
    <rect class="map-site" x="${num(x)}" y="${num(y)}" width="${num(u - x)}" height="${num(v - y)}"/>
    <rect x="${num(x)}" y="${num(y)}" width="${num(u - x)}" height="${num(v - y)}" fill="url(#grid-lines)"/>
    ${content.join("")}
    <path class="map-walls" d="${innerWalls}"/><path class="map-walls map-walls-outer" d="${outerWalls}"/>
    ${doors}
    ${symbols.join("")}
    ${arrows.join("")}${signs.join("")}${mains}
    <g class="map-north" transform="translate(${num(u - 14)} ${num(y + 18)})"><path d="M0 7V0L-1.8 2.2M0 0l1.8 2.2"/><text y="-2.4">${esc(options.north)}</text></g>
    <g class="map-scale" transform="translate(${num(x + 10)} ${num(v - 9)})"><path d="M0 -1.2V0H${g * 5}V-1.2${[1, 2, 3, 4].map((i) => `M${g * i},0V-0.8`).join("")}"/><text x="${g * 2.5}" y="3.2">${esc(options.scale)}</text></g>
    ${targets}
    ${marker}
  </svg>`;
}
