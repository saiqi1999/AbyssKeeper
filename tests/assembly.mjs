import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import {
  asset,
  builtins,
  geometry,
  instance,
  pick,
  readAsset,
  readScene,
  sample,
  starter,
} from "../src/assembly.js";
import { room, readCave, frame, surface } from "../src/layout.js";
import { defaults } from "../src/settings.js";
import { makeChamber } from "../src/chamber.js";

test("the supplied scene and the eight independent pieces survive JSON", () => {
  const s = sample();
  assert.equal(s.room.seed, 50269);
  assert.deepEqual(
    s.lights.map((l) => l.power),
    [113, 109.5],
  );
  assert.deepEqual(readCave(s), s);
  const scene = starter();
  assert.equal(scene.items.length, 8);
  for (const a of builtins()) assert.deepEqual(readAsset(a), a);
  assert.deepEqual(readScene(JSON.parse(JSON.stringify(scene))), scene);
  scene.items[0].angle = Infinity;
  assert.throws(() => readScene(scene));
});
test("100 m sections, solids and rock samples retain scale", () => {
  const r = defaults("slate");
  r.shape.width = 100;
  const b = readAsset(asset("rock", r));
  r.shape.width = 2;
  assert.equal(b.rock.shape.width, 100);
  for (let i of [0, 1, 2, 3, 5, 6, 7, 8, 9]) {
    const shape = { ...room(i), width: 100, height: 100, depth: 100 };
    const item = instance(readAsset(asset("large", r, shape)));
    const g = geometry(item);
    g.computeBoundingBox();
    assert.ok(
      g.boundingBox
        .getSize(new Vector3())
        .distanceTo(new Vector3(100, 100, 100)) < 0.001,
    );
  }
  const scene = starter();
  scene.view.zoom = 0.05;
  assert.ok(frame(scene, 2).h >= 100);
});
test("picking follows z, visibility and movement", () => {
  const a = builtins()[3];
  const s = { items: [instance(a, 0, 0, -10), instance(a, 0, 0, 3)] };
  assert.equal(pick(s, 0, 0), 1);
  s.items[1].hidden = true;
  assert.equal(pick(s, 0, 0), 0);
  s.items[0].x = 8;
  assert.equal(pick(s, 0, 0), -1);
  assert.equal(pick(s, 8, 0), 0);
});
test("editing a scene retains mesh and material and removes unused objects", () => {
  const ctx = new Proxy(
    {},
    {
      get() {
        return () => ({ addColorStop() {} });
      },
    },
  );
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    let scene;
    const draw = makeChamber({
      domElement: {
        getBoundingClientRect: () => ({ width: 650, height: 450 }),
      },
      render: (s) => {
        scene = s;
      },
    });
    const c = starter(),
      r = defaults("slate");
    const meshes = () => scene.children.filter((m) => m.isMesh && m.visible);
    draw(r, c);
    assert.equal(meshes().length, 8);
    const stone = meshes()[4];
    c.items[4].z = 30;
    c.items[6].hidden = true;
    c.items.pop();
    draw(r, c);
    assert.equal(meshes().length, 6);
    assert.equal(meshes()[4], stone);
    assert.equal(stone.matrix.elements[14], 30);
    draw(r, sample());
    assert.equal(meshes().length, 1);
  } finally {
    delete globalThis.document;
  }
});
