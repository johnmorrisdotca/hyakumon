import assert from "node:assert/strict";
import { test } from "vitest";
import building from "../src/concepts/2/building.ts";
import { HALF, LABEL, galleryLayout, hang, places, visitOrder, walkBetween } from "../src/concepts/2/walk.ts";

test("can walk the exhibit order both ways through doors, stairs and lifts", () => {
  assert.equal(visitOrder.length, places.size);
  assert.equal(new Set(visitOrder).size, places.size);
  for (const [i, id] of visitOrder.entries()) {
    const from = places.get(id), to = places.get(visitOrder[(i + 1) % visitOrder.length]);
    const { portals, slots } = galleryLayout(id);
    assert(portals.length, id);
    assert(slots.length >= from.works, `No hanging slots in ${id}`);
    for (const [a, b] of [[from, to], [to, from]]) {
      const route = walkBetween(a, b);
      assert.equal(route[0]?.from.id, a.id);
      assert.equal(route.at(-1)?.to.id, b.id);
      for (const edge of route) {
        if (edge.kind === "door") {
          assert(building.floors[edge.from.level - 1].doors.includes(edge.door));
          assert.equal(edge.from.level, edge.to.level);
          assert(edge.door.rooms.includes(edge.from.id) && edge.door.rooms.includes(edge.to.id));
        } else {
          assert.equal(Math.abs(edge.from.level - edge.to.level), 1);
          assert.equal(edge.from.id, edge.to.id);
          assert.equal(edge.kind, a.kind === "tower" && b.kind === "tower" ? "stair" : "lift");
        }
      }
    }
  }
});

test("keeps frames and labels clear of corners, doors and other frames", () => {
  // every frame with its label keeps clear of the corners, of the next frame and of the doors on its wall
  const MARGIN = 60, DOOR = 250;
  for (const [id, room] of places) {
    const { portals, slots } = galleryLayout(id);
    const used = new Map();
    for (let i = 0; i < room.works; i++) {
      const [side, offset] = slots[i];
      const w = room.kind !== "pavilion" ? 300 : i === 1 ? 430 : 240;
      const { gap, pos } = hang(room.kind, offset);
      const span = [pos - w / 2, pos + w / 2 + gap + LABEL];
      assert(span[0] >= -HALF + MARGIN && span[1] <= HALF - MARGIN, `${id}: slot ${i} on ${side} runs into a corner`);
      for (const [from, to] of used.get(side) ?? []) assert(span[0] >= to + gap || span[1] <= from - gap, `${id}: slot ${i} on ${side} touches its neighbour`);
      for (const portal of portals) {
        if (portal.side !== side) continue;
        const door = [portal.position * HALF * 2 - DOOR / 2, portal.position * HALF * 2 + DOOR / 2];
        assert(span[1] <= door[0] || span[0] >= door[1], `${id}: slot ${i} on ${side} runs into a door`);
      }
      used.set(side, [...(used.get(side) ?? []), span]);
    }
  }
});
