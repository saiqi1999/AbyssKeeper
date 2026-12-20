import test from "node:test";
import assert from "node:assert/strict";
import {
  workerDefault,
  workerAsset,
  workerMaterial,
  readWorker,
  outfits,
} from "../src/worker.js";
import {
  geometry,
  instance,
  visibleGeometry,
  readScene,
  gallery,
  dimensions,
  pick,
} from "../src/assembly.js";
import { workerGLB } from "../src/worker-glb.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
test("all worker outfits have real scale, finite triangles and independent snapshots", () => {
  for (const k of Object.keys(outfits)) {
    const w = workerDefault(k),
      a = workerAsset(k, w);
    w.shape.height = 2;
    assert.ok(Math.abs(dimensions(a).height - 1.48) < 1e-5);
    const g = geometry(a);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.equal(g.attributes.normal.count, g.attributes.shade.count);
    const mat = workerMaterial(a.worker);
    const shader = { uniforms: {}, ...T.ShaderLib.standard };
    shader.uniforms = {};
    mat.onBeforeCompile(shader);
    assert.match(
      shader.fragmentShader,
      /outgoingLight\+=diffuseColor.rgb\*ak_glow/,
    );
    assert.match(shader.vertexShader, /mod\(shade/);
  }
});
test("static pose and accessories serialize, can be picked and clipped in a room", () => {
  const c = gallery(),
    w = workerDefault();
  w.pose.left = 44;
  w.gear.pack = 0;
  const a = instance(workerAsset("mine", w));
  c.items.push(a);
  assert.equal(pick(c, 0, 0), 4);
  c.cut.z = 0;
  assert.ok(visibleGeometry(a, c).groups[1].count > 0);
  assert.deepEqual(readScene(JSON.parse(JSON.stringify(c))), c);
  w.color.body = "garbage";
  assert.throws(() => readWorker(w));
  w.color.body = "#ffaabb";
  w.pose.nod = 999;
  assert.throws(() => readWorker(w));
});
test("GLB opens in GLTFLoader with separate rigid parts and feet at floor level", async () => {
  const file = workerGLB(workerDefault());
  const { scene } = await new GLTFLoader().parseAsync(file.buffer, "");
  assert.ok(scene.children.length > 20);
  assert.ok(scene.children.every((o) => o.isMesh && !o.isSkinnedMesh));
  const bounds = new T.Box3().setFromObject(scene);
  assert.equal(bounds.min.y, 0);
  assert.ok(Math.abs(bounds.max.y - 1.48) < 0.0001);
});
