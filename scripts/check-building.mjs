import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import building from "../concepts/2/building.js";
import { floorMesh } from "../concepts/2/building-model.js";
import { exhibitPlan, makeBuilding } from "./make-building.mjs";

const bounds = (polygon) => [polygon[0], polygon[2]];
const areaOf = (ring) => ring.reduce((sum, [x, y], i) => {
  const [u, v] = ring[(i + 1) % ring.length];
  return sum + x * v - y * u;
}, 0) / 2;
const distance = ([x, y], [u, v]) => Math.abs(x - u) + Math.abs(y - v);
const inside = ([x, y], [[a, b], [c, d]]) => x >= a && x <= c && y >= b && y <= d;
const node = (level, id) => `${level}:${id}`;

export function checkBuilding(data, plan) {
  const installed = new Map();
  const graph = new Map();
  const connect = (a, b) => {
    if (!graph.has(a)) graph.set(a, []);
    if (!graph.has(b)) graph.set(b, []);
    graph.get(a).push(b);
    graph.get(b).push(a);
  };
  let maxEgress = 0;
  for (const floor of data.floors) {
    const rooms = new Map(floor.rooms.map((room) => [room.id, room]));
    assert.equal(rooms.size, floor.rooms.length);
    const columns = new Set(floor.columns.map((col) => String(col.at)));
    assert(Math.abs(floor.outline.reduce((sum, ring) => sum + areaOf(ring), 0) - floor.area) < 0.02);
    assert(Math.abs(floor.rooms.reduce((sum, room) => sum + areaOf(room.polygon), 0) - floor.area) < 0.02);
    assert(floor.columns.every((col) => col.at.every((n) => Math.abs(n / data.grid - Math.round(n / data.grid)) < 1e-7)));
    if (floor.level > 1) {
      const below = new Set(data.floors[floor.level - 2].columns.map((col) => String(col.at)));
      assert([...columns].every((col) => below.has(col)), `Unsupported column on floor ${floor.level}`);
    }
    for (let i = 0; i < floor.rooms.length; i++) {
      const room = floor.rooms[i];
      const [[x, y], [u, v]] = bounds(room.polygon);
      for (const other of floor.rooms.slice(i + 1)) {
        const [[a, b], [c, d]] = bounds(other.polygon);
        assert(Math.min(u, c) <= Math.max(x, a) || Math.min(v, d) <= Math.max(y, b), `${room.id} overlaps ${other.id}`);
      }
      if (room.works === undefined) continue;
      assert(!installed.has(room.id), room.id);
      installed.set(room.id, room);
      let hanging = 0;
      for (const wall of floor.walls.filter((edge) => edge.rooms.includes(room.id))) {
        const axis = wall.from[0] === wall.to[0] ? 1 : 0;
        const start = Math.min(wall.from[axis], wall.to[axis]) + 0.21;
        const end = Math.max(wall.from[axis], wall.to[axis]) - 0.21;
        let cursor = start;
        const openings = floor.doors.filter((door) => wall.openings.includes(door.id)).sort((a, b) => a.at[axis] - b.at[axis]);
        for (const door of openings) {
          const edge = door.at[axis] - door.width / 2;
          hanging += Math.floor(Math.max(0, edge - cursor) / 2.4);
          cursor = door.at[axis] + door.width / 2;
        }
        hanging += Math.floor(Math.max(0, end - cursor) / 2.4);
      }
      assert(hanging >= room.works, `Hanging walls for ${room.id}: ${hanging} spaces for ${room.works} works`);
    }
    for (const door of floor.doors) {
      const [a, b] = door.rooms;
      const axis = door.along === "x" ? 0 : 1;
      const ends = [-1, 1].map((side) => door.at.map((n, i) => i === axis ? n + side * door.width / 2 : n));
      assert(ends.every((point) => inside(point, bounds(rooms.get(a).polygon))), door.id);
      if (b !== "outside") {
        assert(ends.every((point) => inside(point, bounds(rooms.get(b).polygon))), door.id);
        connect(node(floor.level, a), node(floor.level, b));
      }
      const segments = floor.walls.filter((wall) => wall.openings.includes(door.id));
      assert(segments.length, door.id);
      if (b === "outside") assert(segments.every((wall) => wall.rooms.length === 1), `Exterior discharge ${door.id}`);
      for (const col of floor.columns) {
        if (col.at[1 - axis] !== door.at[1 - axis]) continue;
        assert(Math.abs(col.at[axis] - door.at[axis]) >= (door.width + col.width) / 2, `Column in doorway ${door.id}`);
      }
    }
    // Follow door centres along the rectangular rooms to each exit or protected stair.
    const exits = floor.doors.filter((door) => door.rooms.includes("outside") ||
      (floor.level > 1 && door.rooms.some((id) => rooms.get(id)?.kind === "stair")));
    const travel = new Map(exits.map((exit) => [exit, 0]));
    const remaining = new Set(floor.doors);
    while (remaining.size) {
      const closest = [...remaining].filter((door) => travel.has(door)).sort((a, b) => travel.get(a) - travel.get(b))[0];
      assert(closest, `No exit route on floor ${floor.level}`);
      remaining.delete(closest);
      for (const door of remaining)
        if (door.rooms.some((id) => id !== "outside" && closest.rooms.includes(id)))
          travel.set(door, Math.min(travel.get(door) ?? Infinity, travel.get(closest) + distance(door.at, closest.at)));
    }
    for (const room of rooms.values()) {
      if (!["gallery", "tower", "samurai", "pavilion", "reserve"].includes(room.kind)) continue;
      const doors = floor.doors.filter((door) => door.rooms.includes(room.id));
      // Use the worst corner to the best available door, plus half the wall thickness.
      const worst = Math.max(...room.polygon.map((point) => Math.min(...doors.map((door) => distance(point, door.at) + travel.get(door)))));
      maxEgress = Math.max(maxEgress, worst + 0.125);
      assert(worst + 0.125 <= 30, `Egress ${room.id}: ${worst + 0.125} m`);
    }
  }
  for (const { core, from, to } of data.links) {
    assert.equal(to, from + 1);
    const lower = data.floors[from - 1].cores.find((entry) => entry.id === core);
    const upper = data.floors[to - 1].cores.find((entry) => entry.id === core);
    assert.deepEqual(upper, lower);
    connect(node(from, core), node(to, core));
  }
  for (const floor of data.floors.slice(1))
    for (const core of floor.cores) assert(data.links.some((link) => link.core === core.id && link.to === floor.level));
  const accessible = new Set([node(1, "entrance-hall")]);
  for (const at of accessible)
    for (const next of graph.get(at) ?? []) accessible.add(next);
  for (const floor of data.floors) {
    assert(floor.rooms.every((room) => accessible.has(node(floor.level, room.id))), `Unreachable room on floor ${floor.level}`);
  }
  assert.equal(installed.size, plan.length);
  for (const exhibit of plan) {
    const room = installed.get(exhibit.key);
    assert(room, exhibit.key);
    assert.equal(room.works, exhibit.crests.length);
    assert.equal(room.path, exhibit.path);
  }
  return maxEgress;
}

function checkModel(floors) {
  const near = (a, b) => Math.abs(a - b) < 0.0001;
  for (const floor of floors) {
    const { vertices, openCount } = floorMesh(floor);
    assert(vertices.every(Number.isFinite), `Non-finite geometry on floor ${floor.level}`);
    let slab = 0, roof = 0;
    for (let i = 0; i < vertices.length; i += 18) {
      const [x, y, z] = vertices.subarray(i, i + 3);
      const [u, v, w] = vertices.subarray(i + 6, i + 9);
      const [a, b, c] = vertices.subarray(i + 12, i + 15);
      if (!near(z, w) || !near(z, c)) continue;
      const area = Math.abs((u - x) * (b - y) - (v - y) * (a - x)) / 2;
      if (near(z, floor.z - floor.slab)) slab += area;
      if (near(z, floor.z + floor.height)) {
        assert(i / 6 >= openCount, `Roof visible in cut on floor ${floor.level}`);
        roof += area;
      }
    }
    assert(Math.abs(slab - floor.area + floor.slabOpenings.reduce((sum, ring) => sum + areaOf(ring), 0)) < 0.02,
      `Slab surface on floor ${floor.level}`);
    assert(Math.abs(roof - floor.roof.reduce((sum, ring) => sum + areaOf(ring), 0)) < 0.02, `Roof surface on floor ${floor.level}`);

    const door = floor.doors.find((entry) => entry.kind === (floor.level === 1 ? "entry" : "door"));
    assert(door);
    const wall = floor.walls.find((entry) => entry.openings.includes(door.id)
      && [0, 1].every((i) => Math.min(entry.from[i], entry.to[i]) <= door.at[i] && Math.max(entry.from[i], entry.to[i]) >= door.at[i]));
    const along = door.along === "x" ? 0 : 1;
    const across = 1 - along, face = door.at[across] - wall.thickness / 2;
    function crosses(height) {
      for (let i = 0; i < openCount * 6; i += 18) {
        if (![i, i + 6, i + 12].every((j) => near(vertices[j + across], face))) continue;
        const positions = [vertices[i + along], vertices[i + 6 + along], vertices[i + 12 + along]];
        const heights = [vertices[i + 2], vertices[i + 8], vertices[i + 14]];
        if (Math.min(...positions) < door.at[along] && Math.max(...positions) > door.at[along]
            && Math.min(...heights) < height && Math.max(...heights) > height) return true;
      }
      return false;
    }
    assert(!crosses(floor.z + door.height - 0.1), `Blocked opening ${door.id}`);
    assert(crosses(floor.z + door.height + 0.1), `Missing lintel ${door.id}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(JSON.stringify(building), JSON.stringify(makeBuilding(exhibitPlan, building)), "Regenerate building.js");
  const egress = checkBuilding(building, exhibitPlan);
  checkModel(building.floors);
  console.log(`Building and 3D geometry checks passed, longest measured exhibit egress ${egress.toFixed(2)} m`);
}
