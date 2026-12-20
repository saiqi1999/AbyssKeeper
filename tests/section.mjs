import test from "node:test";
import assert from "node:assert/strict";
import slate from "../src/slate.json" with { type: "json" };
import { defaults, readRules } from "../src/settings.js";
import {
  layout,
  profile,
  frame,
  lantern,
  readCave,
  caveDefaults,
} from "../src/layout.js";
import { makeChamber } from "../src/chamber.js";

test("slate preserves all five parameter groups of the submitted basalt sample", () => {
  assert.deepEqual(defaults("slate"), { ...readRules(slate), preset: "slate" });
});
test("cave saves round trip. Reject invalid switches, color, range and step", () => {
  const c = caveDefaults();
  c.paths.bridge = false;
  c.view.zoom = 1.15;
  c.lamp.x = 13;
  assert.deepEqual(readCave(JSON.parse(JSON.stringify(c))), c);
  for (const [g, k, v] of [
    ["paths", "up", "false"],
    ["lamp", "hue", "#XYZ"],
    ["room", "width", 31],
    ["room", "height", 7.33],
  ]) {
    const bad = structuredClone(c);
    bad[g][k] = v;
    assert.throws(() => readCave(bad));
  }
});
test("all 16 opening combinations cut the right solid walls, with a bridge only over an open drop", () => {
  for (let mask = 0; mask < 16; mask++) {
    const c = caveDefaults(),
      p = c.paths;
    ["up", "down", "left", "right"].forEach(
      (k, i) => (p[k] = !!(mask & (1 << i))),
    );
    const parts = layout(c);
    const clear = (x, y) =>
      !parts.some(
        (a) =>
          a.kind === "core" &&
          Math.abs(x - a.x) < a.w / 2 &&
          Math.abs(y - a.y) < a.h / 2,
      );
    assert.equal(clear(0, c.room.height + 2), p.up);
    assert.equal(clear(0, -2), p.down);
    for (const side of [-1, 1]) {
      const x = (side * c.room.width) / 2;
      assert.equal(
        clear(x + side, profile(c).floor(x) + p.opening / 2),
        side < 0 ? p.left : p.right,
      );
    }
    assert.equal(
      parts.some((a) => a.kind === "wood"),
      p.down,
    );
    p.bridge = false;
    assert.ok(!layout(c).some((a) => a.kind === "wood"));
  }
});
test("layout is stable under lighting, framing and pebble changes", () => {
  const c = caveDefaults(),
    original = layout(c);
  c.view.zoom = 2;
  c.lamp.x = 25;
  c.lamp.power = 19;
  assert.deepEqual(layout(c), original);
  assert.equal(lantern(c)[0], 4);
  assert.equal(frame(c, 2).h, 5.5);
  c.room.density = 0;
  assert.deepEqual(
    layout(c),
    original.filter((p) => p.kind !== "pebble"),
  );
  c.room.flat = 100;
  for (let x = -8; x <= 8; x += 0.25)
    assert.equal(Math.abs(profile(c).floor(x)), 0);
});
test("scene has one local light and reuses instances while changing material and light", () => {
  const gradient = { addColorStop() {} };
  const context = new Proxy(
    {},
    {
      get() {
        return () => gradient;
      },
    },
  );
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };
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
    assert.equal(scene.children.filter((o) => o.isPointLight).length, 1);
    const world = scene.children[0],
      mesh = world.children.find((m) => m.geometry.hasAttribute("rockP"));
    assert.equal(mesh.material.roughness, r.material.roughness);
    c.lamp.y = 72;
    r.material.roughness = 0.21;
    draw(r, c);
    assert.ok(world.children.includes(mesh));
    assert.equal(mesh.material.roughness, 0.21);
    assert.deepEqual(
      scene.children.find((o) => o.isPointLight).position.toArray(),
      lantern(c),
    );
    c.paths.down = false;
    draw(r, c);
    assert.ok(!world.children.includes(mesh));
  } finally {
    delete globalThis.document;
  }
});
