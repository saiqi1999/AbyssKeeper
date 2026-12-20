import test from "node:test";
import assert from "node:assert/strict";
import { fresh, gemAsset, readGem, crystalMaterial } from "../src/crystal.js";
import {
  geometry,
  instance,
  visibleGeometry,
  readAsset,
  readScene,
  gallery,
  galleryAssets,
  dimensions,
  orient,
  pick,
} from "../src/assembly.js";
test("single and cluster are deterministic closed prisms with independent snapshots", () => {
  for (const cluster of [true, false])
    for (const blunt of [0, 4, 100]) {
      const g = fresh();
      g.shape.blunt = blunt;
      const a = gemAsset("test", g, cluster);
      g.shape.height = 7;
      const mesh = geometry(a);
      assert.equal(a.gem.shape.height, 2.8);
      assert.equal(new Set(mesh.attributes.shade.array).size, cluster ? 14 : 1);
      assert.deepEqual(
        mesh.attributes.position.array,
        geometry(readAsset(a)).attributes.position.array,
      );
      const edges = new Map(),
        p = mesh.attributes.position.array;
      for (let i = 0; i < p.length; i += 9) {
        const vs = [0, 3, 6].map((j) => p.slice(i + j, i + j + 3).join());
        for (let j = 0; j < 3; j++) {
          const key = [vs[j], vs[(j + 1) % 3]].sort().join("|");
          edges.set(key, (edges.get(key) || 0) + 1);
        }
      }
      assert.ok([...edges.values()].every((v) => v === 2));
    }
});
test("crystal clipping, picking, rotation and room round trip", () => {
  const c = gallery();
  const a = instance(gemAsset("簇", fresh(), true));
  c.items.push(a);
  c.cut.z = 0;
  const geo = visibleGeometry(a, c);
  assert.ok(geo.groups[1].count > 0);
  assert.equal(pick(c, 0, 0), 4);
  orient(a, 5);
  assert.equal(a.pitch, 180);
  assert.deepEqual(readScene(JSON.parse(JSON.stringify(c))), c);
  assert.deepEqual(galleryAssets().map(readAsset), galleryAssets());
  assert.equal(gallery().lights[1].z, -13.7);
});
test("cluster range and optical inputs", () => {
  const g = fresh();
  const size = () => dimensions(gemAsset("簇", g, true)).width;
  const w = size();
  g.cluster.crown = 7;
  assert.ok(size() > w);
  const mat = crystalMaterial(g);
  assert.equal(mat.opacity, 0.84);
  g.cluster.count = 65;
  assert.throws(() => readGem(g));
  g.cluster.count = 1;
  g.color.edge = "invalid";
  assert.throws(() => readGem(g));
});
