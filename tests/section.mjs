import test from "node:test";
import assert from "node:assert/strict";
import {
  room,
  caveDefaults,
  readCave,
  surface,
  lamp,
  names,
} from "../src/layout.js";
import { makeChamber } from "../src/chamber.js";
import { defaults, readRules } from "../src/settings.js";
import slate from "../src/slate.json" with { type: "json" };
import { Vector3 } from "three";
test("slate sample preserves the five original groups", () =>
  assert.deepEqual(defaults("slate"), {
    ...readRules(slate),
    preset: "slate",
  }));
for (let form = 0; form < names.length; form++)
  test(
    names[form] +
      " is closed with continuous mineral coordinates and deterministic geometry",
    () => {
      const r = room(form),
        geo = surface(r),
        { position: p, rockP } = geo.attributes;
      const edges = new Map(),
        points = new Map();
      const key = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)].join();
      for (let i = 0; i < p.count; i++) {
        const a = key(p, i),
          b = key(p, i % 3 === 2 ? i - 2 : i + 1),
          uv = key(rockP, i);
        if (points.has(a)) assert.equal(points.get(a), uv);
        points.set(a, uv);
        edges.set(a + ">" + b, 1);
      }
      assert.equal(edges.size, p.count);
      for (let edge of edges.keys())
        assert.ok(edges.has(edge.split(">").reverse().join(">")));
      if (form !== 4)
        assert.ok(
          geo.boundingBox
            .getSize(new Vector3())
            .distanceTo(new Vector3(r.width, r.height, r.depth)) < 1e-5,
        );
      assert.deepEqual(p.array, surface(r).attributes.position.array);
    },
  );
test("four lights round trip and invalid saves fail", () => {
  const c = caveDefaults();
  c.lights.push(lamp(3));
  c.active = 3;
  assert.deepEqual(readCave(JSON.parse(JSON.stringify(c))), c);
  c.lights.push(lamp(0));
  assert.throws(() => readCave(c));
  c.lights.pop();
  c.lights[3].z = Infinity;
  assert.throws(() => readCave(c));
});
test("light edits preserve mesh, removal and form changes update scene", () => {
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
        getBoundingClientRect: () => ({ width: 800, height: 480 }),
      },
      render: (s) => {
        scene = s;
      },
    });
    const c = caveDefaults(),
      r = defaults("slate");
    draw(r, c);
    const mesh = scene.children.find((o) => o.isMesh),
      geo = mesh.geometry;
    assert.equal(scene.children.filter((o) => o.isPointLight).length, 3);
    c.lights.pop();
    c.lights[0].x = 6;
    draw(r, c);
    assert.equal(mesh.geometry, geo);
    assert.deepEqual(
      scene.children.filter((o) => o.isPointLight).map((l) => l.position.x),
      [6, c.lights[1].x],
    );
    c.room = room(3);
    draw(r, c);
    assert.notEqual(mesh.geometry, geo);
  } finally {
    delete globalThis.document;
  }
});
test("hall backdrop choices persist, support original saves and do not alter the mesh", () => {
  const c = caveDefaults();
  assert.equal(c.room.form, 4);
  const mesh = surface(c.room);
  const ray = new Vector3();
  const vertices = mesh.attributes.position;
  for (let j = 0; j < vertices.count; j++) {
    ray.fromBufferAttribute(vertices, j);
    assert.ok(Math.hypot(ray.x, ray.y) > 1);
  }
  for (let id of [0, 1, 2]) {
    c.paths.backdrop = id;
    const saved = readCave(JSON.parse(JSON.stringify(c)));
    assert.equal(saved.paths.backdrop, id);
    assert.deepEqual(saved.room, c.room);
  }
  delete c.paths.backdrop;
  assert.equal(readCave(c).paths.backdrop, 0);
});
