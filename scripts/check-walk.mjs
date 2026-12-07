import assert from "node:assert/strict";
import building from "../concepts/2/building.js";
import { galleryLayout, places, visitOrder, walkBetween } from "../concepts/2/walk.js";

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
console.log(`Walk checks passed for ${places.size} exhibit rooms`);
