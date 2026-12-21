import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { zones, lanes, nearest, free, route } from "../public/floor.js";
test("Guided routes reach every aisle and avoid shelves and counters", () => {
  for (const start of lanes.keys()) {
    const path = route(T, start),
      visited = new Set();
    for (const { x, z } of path.getSpacedPoints(8000)) {
      assert.ok(free(x, z), JSON.stringify({ start, x, z }));
      assert.ok(x >= lanes[0]-1.87 && x <= lanes.at(-1)+1.87 && z >= -12.03 && z <= 15.02);
      if (Math.abs(z) < 1) visited.add(nearest(x));
    }
    assert.equal(visited.size, lanes.length);
    assert.equal(nearest(route(T, start, true).getPoint(1).x), start);
  }
});
test("Cross aisles allow walking between shelves but the shelving blocks passage", () => {
  for (const z of [-11, 11])
    for (let x = lanes[0]; x < lanes.at(-1); x += 0.1) assert.ok(free(x, z));
  for (const x of lanes.slice(1).map(x => x-2.6)) assert.ok(!free(x, 0));
  for (const x of lanes) assert.ok(!free(x + 1.2, 14));
});
test("All 35 departments have exactly one home across 16 aisles", () => {
  assert.equal(lanes.length, 16);
  assert.deepEqual(zones.flat().sort((a,b)=>a-b), Array.from({length:35}, (_,i)=>i));
});
