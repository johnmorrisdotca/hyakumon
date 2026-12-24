import { existsSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import catalogue from "../src/concepts/2/catalogue.ts";
import { BAY_HOUSES, GOLDEN, HOUSES, TOWER } from "../src/concepts/2/halls.ts";
import { museumPlan } from "../src/concepts/2/plan.ts";

const BAY = 7.2;
const STOREY = 4.8;
const SLAB = 0.28;
const WALL = 0.25;
const MIN_RESERVE = 3;
const MAX_WING_FLOORS = 6;
const ANNEX_ROWS = 6;
const WINGS = [
  ["plants", 0, -1, 15], ["animals", 0, 1, 8], ["nature", 5, -1, 8],
  ["objects", 11, -1, 12], ["buildings", 5, 1, 7], ["patterns", 16, -1, 11],
  ["characters", 11, 1, 7],
];

export const exhibitPlan = museumPlan(catalogue, TOWER, HOUSES, GOLDEN, BAY_HOUSES);

const metric = (n) => Math.round(n * BAY * 100) / 100;
const round = (n) => Math.round(n * 100) / 100;
const polygon = ([x, y, w, h]) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((point) => point.map(metric));
const stairSide = (row) => row % 2 ? -1 : row % 4 ? 2 : 0;

function slots(depth, floors) {
  return Array.from({ length: floors }, (_, level) => Array.from({ length: depth }, (_, row) =>
    [0, 2].filter((side) => side !== stairSide(row) && (row || side !== 2))
      .map((side) => ({ level, row, side })),
  ).flat()).flat();
}

function wingLayout(galleries, depth, previous) {
  const open = new Set(galleries.map((room) => room.key));
  const placement = Object.fromEntries(Object.entries(previous?.placement ?? {}).filter(([key]) => open.has(key)));
  let floors = previous?.floors ?? 1;
  depth = previous?.depth ?? depth;
  const wanted = previous ? galleries.length : galleries.length + MIN_RESERVE;
  while (slots(depth, floors).length < wanted) {
    if (floors < MAX_WING_FLOORS) floors++;
    else depth += ANNEX_ROWS;
  }
  const taken = new Set(Object.values(placement).map(({ level, row, side }) => `${level}/${row}/${side}`));
  const available = slots(depth, floors).filter(({ level, row, side }) => !taken.has(`${level}/${row}/${side}`));
  for (const room of galleries) {
    if (placement[room.key]) continue;
    const prev = previous && placement[`gallery/${room.family.id}/${room.part}`];
    const distance = (slot) => 2 * Math.abs(slot.level - prev.level) + Math.abs(slot.row - prev.row) / depth;
    const nearest = prev ? available.reduce((best, slot, i) => distance(slot) < distance(available[best]) ? i : best, 0) : 0;
    [placement[room.key]] = available.splice(nearest, 1);
  }
  return { depth, floors, placement, reserve: available.length };
}

export function makeBuilding(plan = exhibitPlan, previous) {
  const wings = Object.fromEntries(WINGS.map(([id, , , depth]) => [id,
    wingLayout(plan.filter((room) => room.family?.chapter === id), depth, previous?.wings[id]),
  ]));
  const exhibits = new Map(plan.map((room) => [room.key, room]));
  const podium = Math.max(...Object.values(wings).map((wing) => wing.floors));
  const tower = plan.filter((room) => room.kind === "tower").length;
  const floors = [];
  const cores = new Map();
  const links = [];
  for (let level = 0; level < Math.max(tower, podium); level++) {
    const rectangles = new Map();
    const rooms = [];
    const doors = [];
    const floorCores = [];
    const cells = new Map();
    const floor = { level: level + 1, z: round(level * STOREY), height: STOREY, slab: SLAB, rooms, doors, cores: floorCores };
    floors.push(floor);

    function add(id, kind, box, detail = {}) {
      const [x, y, w, h] = box;
      for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) {
        const cell = `${i},${j}`;
        if (cells.has(cell)) throw new Error(`Overlapping rooms: ${id} and ${cells.get(cell)} on ${level + 1}`);
        cells.set(cell, id);
      }
      rectangles.set(id, box);
      rooms.push({ id, kind, polygon: polygon(box), ...detail });
      return id;
    }

    function connect(a, b, width = 1.8, kind = "door", edge, shift = 0) {
      const [x, y, w, h] = rectangles.get(a);
      const [u, v, s, t] = rectangles.get(b) ?? [x, y, w, h];
      let center, direction;
      if (edge === "w" || edge === "e" || (!edge && (x + w === u || u + s === x))) {
        const lo = Math.max(y, v), hi = Math.min(y + h, v + t);
        if (hi <= lo) throw new Error(`Rooms do not share a wall: ${a}, ${b}`);
        center = [edge === "e" || x + w === u ? x + w : x, Math.floor((lo + hi) / 2) + 0.5];
        direction = "y";
      } else if (edge === "n" || edge === "s" || y + h === v || v + t === y) {
        const lo = Math.max(x, u), hi = Math.min(x + w, u + s);
        if (hi <= lo) throw new Error(`Rooms do not share a wall: ${a}, ${b}`);
        center = [Math.floor((lo + hi) / 2) + 0.5, edge === "s" || y + h === v ? y + h : y];
        direction = "x";
      } else throw new Error(`Rooms do not share a wall: ${a}, ${b}`);
      center[direction === "x" ? 0 : 1] += shift;
      doors.push({ id: `${a}:${b}${shift ? `:${shift}` : ""}`, rooms: [a, b], at: center.map(metric), along: direction, width, height: kind === "passage" ? 3.1 : 2.4, kind });
    }

    function core(group, name, kind, box, corridor, exitSide) {
      const id = `${group}/${name}`;
      const room = add(id, kind, box);
      const [x, y, w, h] = box;
      const item = { id, kind, polygon: polygon(box), ...(kind === "lift" ? {
        // Twin car shafts and a stacked service riser sit along the outside wall of the lift lobby.
        shafts: ["car", "car", "service"].map((use, index) => ({ use,
          polygon: polygon([exitSide === "w" ? x + 0.06 : x + w - 0.46, y + 0.06 + index * h / 3, 0.4, h / 3 - 0.12]),
        })),
      } : { opening: polygon([x + 0.12, y + 0.12, w - 0.24, h - 0.24]), clearWidth: 1.8 }) };
      floorCores.push(item);
      const last = cores.get(id);
      if (last !== undefined) links.push({ core: id, kind, from: last, to: level + 1 });
      cores.set(id, level + 1);
      connect(room, corridor, 1.8);
      if (!level && kind === "stair") connect(room, "outside", 1.8, "exit", exitSide);
    }

    const exhibit = (key, box) => {
      const entry = exhibits.get(key);
      return add(key, entry.kind, box, { path: entry.path, works: entry.crests.length,
        ...(entry.number ? { number: entry.number } : {}),
        ...(entry.family ? { family: entry.family.id, wing: entry.family.chapter, part: entry.part + 1 } : {}) });
    };

    if (level < podium) {
      add("spine-west", "concourse", [0, 0, 7, 1]);
      add("spine-east", "concourse", [11, 0, 8, 1]);
      add("entrance-hall", "entrance", [7, 0, 4, 1]);
      connect("spine-west", "entrance-hall", 4.8, "passage");
      connect("entrance-hall", "spine-east", 4.8, "passage");
      if (!level) {
        add("entry", "vestibule", [8, 1, 2, 2]);
        connect("entry", "outside", 4.8, "entry", "s", -1);
        connect("entry", "entrance-hall", 4.8, "passage");
        for (const [kind, box, hall] of [
          ["shop", [9, -1, 1, 1], "entrance-hall"],
          ["book", [8, -1, 1, 1], "entrance-hall"],
          ["cafe", [9, -2, 2, 1], "shop"],
          ["cloak", [9, 3, 1, 1], "entry"],
          ["info", [10, 2, 1, 1], "entry"],
          ["toilets", [3, -1, 1, 1], "spine-west"],
          ["accessible", [3, 1, 1, 1], "spine-west"],
          ["toilets", [14, -1, 1, 1], "spine-east"],
          ["accessible", [14, 1, 1, 1], "spine-east"],
        ]) {
          const id = hall === "spine-east" || hall === "spine-west" ? `${kind}-${hall.slice(6)}` : kind;
          add(id, kind, box, kind === "book" ? { path: "/book" } : {});
          connect(id, hall);
        }
        connect("cafe", "outside", 1.8, "garden", "n");
      } else {
        for (const [kind, box] of [["toilets", [8, 1, 1, 1]], ["accessible", [9, 1, 1, 1]]]) {
          add(kind, kind, box);
          connect(kind, "entrance-hall");
        }
      }
    }

    for (const [id, x, side] of WINGS) {
      const wing = wings[id];
      if (level >= wing.floors) continue;
      const y = side < 0 ? -wing.depth : 1;
      const corridor = add(`${id}/corridor`, "corridor", [x + 1, y, 1, wing.depth]);
      const spine = x < 7 ? "spine-west" : "spine-east";
      connect(corridor, spine, 4.8, "passage");
      if (!level) connect(corridor, "outside", 2.4, "exit", side < 0 ? "n" : "s");
      const bySlot = new Map(Object.entries(wing.placement)
        .filter(([, slot]) => slot.level === level)
        .map(([key, slot]) => [`${slot.row}/${slot.side}`, key]));
      for (let row = 0; row < wing.depth; row++) {
        const stepY = side < 0 ? -row - 1 : row + 1;
        for (const column of [0, 2]) {
          const box = [x + column, stepY, 1, 1];
          if (column === stairSide(row)) {
            core(id, `stair-${row + 1}`, "stair", box, corridor, column ? "e" : "w");
          } else if (!row) {
            core(id, "lift", "lift", box, corridor, column ? "e" : "w");
          } else {
            const key = bySlot.get(`${row}/${column}`);
            const room = key ? exhibit(key, box) : add(`${id}/reserve-${row + 1}-${column}`, "reserve", box, { wing: id });
            connect(room, corridor);
          }
        }
      }
    }

    if (level < tower) {
      const corridor = add("tower/corridor", "corridor", [17, 1, 1, 3]);
      if (level < podium) connect(corridor, "spine-east", 4.8, "passage");
      core("tower", "stair-west", "stair", [16, 1, 1, 1], corridor, "w");
      core("tower", "lift", "lift", [18, 1, 1, 1], corridor, "e");
      core("tower", "stair-east", "stair", [18, 3, 1, 1], corridor, "e");
      const hall = exhibit(`tower/${level + 1}`, [16, 2, 1, 2]);
      connect(hall, corridor);
      connect(hall, corridor, 1.8, "door", undefined, -1);
      if (!level) connect(hall, "outside", 1.8, "exit", "w");
      connect(add("tower/services", "toilets", [18, 2, 1, 1]), corridor);
    }

    if (!level) {
      const samurai = plan.filter((room) => room.kind === "samurai");
      const length = 1 + Math.ceil(samurai.length / 2);
      const passage = add("samurai/corridor", "corridor", [-length, 0, length, 1]);
      connect(passage, "spine-west", 4.8, "passage");
      connect(passage, "outside", 2.4, "exit", "w");
      samurai.forEach((room, i) => {
        const box = [-2 - Math.floor(i / 2), i % 2 ? 1 : -1, 1, 1];
        const id = exhibit(room.key, box);
        connect(id, passage);
        if (i % 4 >= 2) connect(id, "outside", 1.2, "exit", i % 2 ? "s" : "n");
      });
      exhibit("golden", [19, 0, 1, 2]);
      connect("golden", "spine-east", 4.8, "passage");
      for (let i = 1; i <= 3; i++) {
        const id = exhibit(`golden/${i}`, [19 + i, 0, 1, 2]);
        connect(id, i === 1 ? "golden" : `golden/${i - 1}`, 2.4);
      }
      connect("golden", "outside", 2.4, "exit", "s");
      connect("golden/3", "outside", 2.4, "exit", "e");
    }

    floor.grounds = level ? [] : [
      ["garden", [8, -5, 3, 3]], ["court", [14, 2, 2, 3]],
      ["plaza", [8, 3, 1, 1]], ["plaza", [10, 3, 1, 1]], ["plaza", [8, 4, 3, 3]],
    ].map(([kind, box], i) => {
      const [x, y, w, h] = box;
      for (let a = x; a < x + w; a++) for (let b = y; b < y + h; b++)
        if (cells.has(`${a},${b}`)) throw new Error(`Open ground ${kind} overlaps ${cells.get(`${a},${b}`)}`);
      return { id: `${kind}-${i}`, kind, polygon: polygon(box) };
    });

    // Each grid edge shared by two cells of one space disappears. Other edges become walls with door openings.
    const edges = new Map();
    const columns = new Map();
    for (const [cell, id] of cells) {
      const [x, y] = cell.split(",").map(Number);
      const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      for (const point of corners) columns.set(String(point), { at: point.map(metric), width: 0.42 });
      corners.forEach((start, i) => {
        const end = corners[(i + 1) % 4];
        const token = [String(start), String(end)].sort().join("/");
        const existing = edges.get(token);
        if (existing?.rooms[0] === id) edges.delete(token);
        else if (existing) existing.rooms.push(id);
        else edges.set(token, { start, end, rooms: [id] });
      });
    }
    floor.columns = [...columns.values()];
    const walls = [...edges.values()];
    const outer = new Map(walls.filter((edge) => edge.rooms.length === 1).map((edge) => [String(edge.start), edge]));
    floor.outline = [];
    while (outer.size) {
      const start = outer.values().next().value;
      let next = start;
      const ring = [];
      for (;;) {
        ring.push(next.start.map(metric));
        outer.delete(String(next.start));
        if (String(next.end) === String(start.start)) break;
        next = outer.get(String(next.end));
        if (!next) throw new Error(`Broken slab outline on ${level + 1}`);
      }
      floor.outline.push(ring);
    }
    floor.area = round(cells.size * BAY * BAY);
    floor.slabOpenings = level ? floorCores.flatMap((c) => c.opening ? [c.opening] : c.shafts.map((shaft) => shaft.polygon)) : [];
    floor.cells = [...cells.keys()];
    floor.walls = walls.map(({ start, end, rooms: sides }) => {
      const a = start.map(metric), b = end.map(metric);
      const axis = a[0] === b[0] ? 1 : 0;
      const openings = doors.filter((door) =>
        door.along === (axis ? "y" : "x") && door.at[1 - axis] === a[1 - axis] &&
        door.at[axis] + door.width / 2 > Math.min(a[axis], b[axis]) &&
        door.at[axis] - door.width / 2 < Math.max(a[axis], b[axis]));
      return { from: a, to: b, thickness: WALL, height: round(STOREY - SLAB), rooms: sides, openings: openings.map((door) => door.id) };
    });
  }
  floors.forEach((floor, i) => {
    const above = new Set(floors[i + 1]?.cells);
    floor.roof = floor.cells.filter((cell) => !above.has(cell)).map((cell) => polygon([...cell.split(",").map(Number), 1, 1]));
  });
  for (const floor of floors) delete floor.cells;
  return { units: "m", grid: BAY, floors, links, wings, area: round(floors.reduce((sum, f) => sum + f.area, 0)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = new URL("../src/concepts/2/building.ts", import.meta.url);
  const previous = existsSync(out) ? (await import(out)).default : undefined;
  const building = makeBuilding(exhibitPlan, previous);
  writeFileSync(out, `// Written by scripts/make-building.mjs. Do not edit by hand.\nimport type { Building } from "./building-data.js";\nconst building: Building = ${JSON.stringify(building)};\nexport default building;\n`);
  console.log(`${building.floors.length} storeys, ${building.area} m², ${exhibitPlan.length} exhibit rooms`);
}
