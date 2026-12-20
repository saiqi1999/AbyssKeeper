import test from "node:test";
import assert from "node:assert/strict";
import { newMine, order, connected, tick } from "../src/mining.js";
import { readWorker } from "../src/worker.js";
import miner from "../src/miner.json" with { type: "json" };
test("miner preset survives workshop validation", () =>
  assert.deepEqual(readWorker(miner.worker), miner.worker));
test("locked chamber and duplicate orders", () => {
  const s = newMine();
  assert.equal(order(s, "sun"), "locked");
  assert.equal(order(s, "amber"), "sent");
  assert.equal(order(s, "amber"), "assigned");
  for (let i = 0; i < 300; i++) tick(s, 0.05);
  assert.equal(s.ore, 6);
  assert.equal(order(s, "amber"), "empty");
  assert.equal(connected(s), false);
});
test("three workers, two queued jobs, one connected hall", () => {
  const s = newMine();
  for (const id of ["amber", "azure", "wall"])
    assert.equal(order(s, id), "sent");
  assert.equal(new Set(s.crew.map((w) => w.job.id)).size, 3);
  for (const id of ["amethyst", "sun"]) assert.equal(order(s, id), "queued");
  for (let i = 0; i < 600; i++) {
    if (!connected(s)) {
      assert.ok(s.crew.every((w) => w.x < 0));
      assert.ok(s.jobs.slice(3).every((j) => j.left === j.hits));
    }
    tick(s, 0.05);
  }
  assert.ok(connected(s));
  assert.equal(s.ore, 28);
  assert.ok(s.crew.every((w) => !w.job));
  assert.equal(s.crew.filter((w) => w.x > 0).length, 2);
});

import { cavern, traceFloor } from "../src/mine-art.js";
import { sites } from "../src/mining.js";
test("two room copies share one removable partition and retain independent deposits", () => {
  const { halves, nodes } = cavern();
  assert.deepEqual(nodes[2], [halves[0].items[3], halves[1].items[2]]);
  assert.notEqual(nodes[0][0], nodes[3][0]);
  const [left, right] = halves.map(traceFloor);
  assert.ok(Math.abs(left(0.8) - right(0.8)) < 0.25);
  for (let x = -17; x <= 18; x += 0.05)
    assert.ok((x < 0.8 ? left(x) : right(x)) > -7);
  for (const [i, group] of nodes.entries())
    if (i !== 2) assert.equal(group[0].x, sites[i].x);
  for (const part of halves) {
    assert.equal(part.lights.length, 3);
    assert.deepEqual(part.cut, { enabled: true, z: 1.85 });
  }
});
