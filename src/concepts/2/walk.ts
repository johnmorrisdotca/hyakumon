import building from "./building.js";

import type { Door, Room, RoomKind } from "./building-data.js";

export type Place = Room & { level: number };
export type WallSide = "n" | "e" | "s" | "w";
interface EdgeBase { from: Place; to: Place; next: string }
export type DoorEdge = EdgeBase & { kind: "door"; door: Door };
export type Edge = DoorEdge | (EdgeBase & { kind: "lift" | "stair"; door?: undefined });

const adjacency = new Map<string, Edge[]>();
const positions = new Map<string, Place>();
export const places = new Map<string, Place>();
export const visitOrder: string[] = [];
const key = (level: number, id: string) => `${level}:${id}`;
for (const floor of building.floors) {
  for (const room of floor.rooms) {
    const place = { ...room, level: floor.level };
    positions.set(key(floor.level, room.id), place);
    if (room.works !== undefined) places.set(room.id, place);
  }
}
for (const wing of Object.keys(building.wings))
  for (const place of places.values())
    if (place.wing === wing) visitOrder.push(place.id);
for (const kind of ["tower", "samurai", "hall", "pavilion"])
  for (const place of places.values())
    if (place.kind === kind) visitOrder.push(place.id);

function addEdge(a: string, b: string, passage: { kind: "door"; door: Door } | { kind: "lift" | "stair" }) {
  for (const [from, to] of [[a, b], [b, a]] as const) {
    if (!adjacency.has(from)) adjacency.set(from, []);
    adjacency.get(from)!.push({ from: positions.get(from)!, to: positions.get(to)!, next: to, ...passage });
  }
}
for (const floor of building.floors)
  for (const door of floor.doors)
    if (!door.rooms.includes("outside"))
      addEdge(key(floor.level, door.rooms[0]), key(floor.level, door.rooms[1]), { kind: "door", door });

for (const link of building.links) addEdge(key(link.from, link.core), key(link.to, link.core), { kind: link.kind });

function roomDoors(id: string) {
  const room = places.get(id)!;
  return (adjacency.get(key(room.level, id)) ?? []).filter((edge): edge is DoorEdge => edge.kind === "door");
}

export function walkBetween(from: Place, to: Place) {
  const start = key(from.level, from.id), goal = key(to.level, to.id);
  const vertical = from.kind === "tower" && to.kind === "tower" ? "stair" : "lift";
  const queue = [start];
  const previous = new Map<string, { from: string; link: Edge } | null>([[start, null]]);
  for (const at of queue) {
    if (at === goal) break;
    for (const link of adjacency.get(at) ?? []) {
      if (previous.has(link.next) || (link.kind !== "door" && link.kind !== vertical)) continue;
      if (vertical === "stair" && (link.to.level < Math.min(from.level, to.level) || link.to.level > Math.max(from.level, to.level))) continue;
      previous.set(link.next, { from: at, link });
      queue.push(link.next);
    }
  }
  if (!previous.has(goal)) return [];
  const steps: Edge[] = [];
  for (let entry = previous.get(goal); entry; entry = previous.get(entry.from)) steps.unshift(entry.link);
  return steps;
}

function doorPosition(room: Room, door: Door): [WallSide, number] {
  const [start, , end] = room.polygon;
  const [x, y] = door.at;
  if (door.along === "y") {
    const east = x === end[0];
    return [east ? "e" : "w", (east ? 1 : -1) * (y - (start[1] + end[1]) / 2) / (end[1] - start[1])];
  }
  const north = y === start[1];
  return [north ? "n" : "s", (north ? 1 : -1) * (x - (start[0] + end[0]) / 2) / (end[0] - start[0])];
}


// A room is a square, 2 * HALF across. A work hangs with its wall label to its right, and the frame, the gap and the label are
// centred together on a slot, so that the last label on a wall keeps clear of the corner.
export const HALF = 900, LABEL = 150;
export const hang = (kind: RoomKind, offset: number) => {
  const gap = kind === "pavilion" ? 11 : 21;
  return { gap, pos: offset * HALF * 2 - (gap + LABEL) / 2 };
};
// Fit approximate display positions in the existing walkthrough room around the plan's actual door walls.
const slotsOnWalls = (["n", "e", "s", "w"] as const).flatMap((wall) => [-0.319, 0, 0.319].map((offset): [WallSide, number] => [wall, offset]));
export function galleryLayout(id: string) {
  const room = places.get(id)!;
  const portals = roomDoors(id).map((edge): { edge: DoorEdge; side: WallSide; position: number } => {
    const [side, position] = doorPosition(room, edge.door);
    return { edge, side: room.kind === "hall" ? (side === "e" ? "n" : "s") : side, position };
  });
  const slots = slotsOnWalls.filter(([side, offset]) =>
    portals.every((portal) => portal.side !== side || Math.abs(portal.position - offset) >= 0.2));
  return { portals, slots };
}
