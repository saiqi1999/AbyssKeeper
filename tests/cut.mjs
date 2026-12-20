import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  enclosure,
  starter,
  readScene,
  visibleGeometry,
  geometry,
  orient,
  matrix,
  pick,
} from "../src/assembly.js";
test("wall, floor and ceiling normals point in each requested direction", () => {
  for (const o of starter().items.slice(0, 3)) {
    const axis =
      o.shape.form === 5
        ? [0, 1, 0]
        : o.shape.form === 6
          ? [0, -1, 0]
          : [0, 0, 1];
    [
      [0, 0, 1],
      [0, 0, -1],
      [-1, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
    ].forEach((d, i) => {
      orient(o, i);
      assert.ok(
        new T.Vector3(...axis)
          .transformDirection(matrix(o))
          .dot(new T.Vector3(...d)) > 0.99999,
      );
    });
  }
});
test("four independent walls have selectable black caps at one world depth", () => {
  const c = enclosure();
  assert.deepEqual(readScene(JSON.parse(JSON.stringify(c))), c);
  for (const [i, o] of c.items.entries()) {
    const g = visibleGeometry(o, c),
      p = g.attributes.position;
    assert.ok(g.userData.capStart > 0 && g.userData.capStart < p.count);
    const m = matrix(o);
    for (let j = 0; j < p.count; j++) {
      const z = new T.Vector3().fromBufferAttribute(p, j).applyMatrix4(m).z;
      assert.ok(z <= c.cut.z + 1e-5);
      if (j >= g.userData.capStart) assert.ok(Math.abs(z - c.cut.z) < 1e-5);
    }
    assert.equal(pick(c, o.x, o.y), i);
  }
  assert.equal(pick(c, 0, 0), -1);
  c.cut.z = -100;
  assert.equal(pick(c, 0, -7), -1);
  c.cut.z = 100;
  assert.equal(visibleGeometry(c.items[0], c), geometry(c.items[0]));
});
test("old room settings preserve the previous orientation and disable the cut", () => {
  const c = starter();
  delete c.cut;
  for (const o of c.items) {
    delete o.pitch;
    delete o.yaw;
  }
  assert.deepEqual(readScene(c), starter());
});
