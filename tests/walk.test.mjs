import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { lanes, nearest, free, route } from "../public/floor.js";
test("Guided routes reach every aisle and avoid shelves and counters", () => {
  for (const start of [0, 1, 2]) {
    const path = route(T, start),
      visited = new Set();
    for (const { x, z } of path.getSpacedPoints(1600)) {
      assert.ok(free(x, z), JSON.stringify({ start, x, z }));
      assert.ok(x >= -7.07 && x <= 7.07 && z >= -12.03 && z <= 15.02);
      if (Math.abs(z) < 1) visited.add(nearest(x));
    }
    assert.equal(visited.size, 3);
    assert.equal(nearest(route(T, start, true).getPoint(1).x), start);
  }
});
test("Cross aisles allow walking between shelves but the shelving blocks passage", () => {
  for (const z of [-11, 11])
    for (let x = -5.2; x < 5.2; x += 0.1) assert.ok(free(x, z));
  for (const x of [-2.6, 2.6]) assert.ok(!free(x, 0));
  for (const x of lanes) assert.ok(!free(x + 1.2, 14));
});
