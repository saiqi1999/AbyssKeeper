import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { readFileSync } from "node:fs";
import { defaults, readRules, presets } from "../src/settings.js";
import { stoneGeometry } from "../src/stone.js";

test("all presets round trip, malformed or out-of-range controls fail", () => {
  for (const name of Object.keys(presets)) {
    const r = defaults(name);
    assert.deepEqual(readRules(JSON.parse(JSON.stringify(r))), r);
    for (const [g, key, bad] of [
      ["material", "pixels", 25],
      ["camera", "zoom", 0],
      ["shape", "width", null],
      ["color", "body", "invalid"],
      ["light", "resolution", 4000],
    ]) {
      const copy = structuredClone(r);
      copy[g][key] = bad;
      assert.throws(() => readRules(copy));
    }
  }
});
test("same seed is reproducible and every rock stays on the ground at exact dimensions", () => {
  for (const fac of [12, 38, 90])
    for (const fracture of [0, 0.5, 1])
      for (const seed of [1, 3721, 99999]) {
        const s = { ...defaults().shape, seed, facets: fac, fracture };
        const a = stoneGeometry(s),
          b = stoneGeometry(s);
        assert.deepEqual(
          a.attributes.position.array,
          b.attributes.position.array,
        );
        assert.ok(a.attributes.normal.array.every(Number.isFinite));
        a.computeBoundingBox();
        const size = a.boundingBox.getSize(new Vector3());
        assert.ok(
          size.distanceTo(new Vector3(s.width, s.height, s.depth)) < 1e-5,
        );
        assert.equal(a.boundingBox.min.y, 0);
        a.dispose();
        b.dispose();
      }
});
test("offline build has no remote dependencies or unprocessed template markers", () => {
  const html = readFileSync("index.html", "utf8");
  assert.doesNotMatch(
    html,
    /<script[^>]*\bsrc=|<link[^>]*\bhref=|\/\* (STYLES|BUNDLE) \*\//,
  );
  assert.ok(html.includes("WebGLRenderer"));
});
