import { instance, readScene, matrix, visibleGeometry } from "./assembly.js";
import { defaults } from "./settings.js";
import { workerAsset } from "./worker.js";
import miner from "./miner.json" with { type: "json" };
import room from "./mine-room.json" with { type: "json" };
import { offsets } from "./mining.js";
export const width = 46,
  height = 23,
  floor = -5.2;
export function cavern() {
  const copies = offsets.map((dx) => {
    const c = readScene({
      ...room,
      items: room.items.map((o) => ({ ...o, rock: room.rock })),
    });
    for (const o of [...c.items, ...c.lights]) o.x += dx;
    return c;
  });
  const [l, r] = copies.map((c) => c.items);
  const c = {
    ...copies[0],
    items: [...l, ...r],
    lights: copies.flatMap((c) => c.lights),
  };
  Object.assign(c.view, { x: 0, y: 0, zoom: 10 / height });
  return {
    c,
    halves: copies.map((part) => ({ ...part, view: c.view })),
    nodes: [[l[4]], [l[5]], [l[3], r[2]], [r[4]], [r[5]]],
  };
}
export function minerFrame(mode, t) {
  const w = structuredClone(miner.worker),
    p = w.pose;
  let grip = 76;
  const a = t * 2 * Math.PI,
    k = Math.cos(a);
  if (mode === "walk") {
    Object.assign(p, {
      sl: 28 * k,
      sr: -13 * k,
      kl: 4 + 57 * Math.max(0, -k),
      kr: 4 + 57 * Math.max(0, k),
      left: -55 * k,
      right: 25 * k,
      bend: 5 + 2 * Math.sin(a),
    });
  } else if (mode === "dig") {
    const rise = t < 0.4 ? t / 0.4 : t < 0.625 ? 1 - (t - 0.4) / 0.225 : 0;
    const drop =
      t < 0.4 ? 0 : t < 0.625 ? (t - 0.4) / 0.225 : 1 - (t - 0.625) / 0.375;
    grip = 85 + 84 * rise + 8 * drop;
    Object.assign(p, {
      bend: 8 - 13 * rise + 20 * drop,
      nod: 8 - 16 * rise + 9 * drop,
      left: 8 + 42 * rise,
      right: 24 + 66 * rise + 8 * drop,
      el: 38,
      er: 16 + 29 * rise,
      sl: 12,
      sr: -15,
      kl: 7 + 10 * drop,
      kr: 12 + 16 * drop,
    });
  } else
    Object.assign(p, {
      sl: 0,
      sr: 0,
      kl: 0,
      kr: 0,
      left: -9,
      right: 15,
      nod: 10 + 4 * k,
      bend: 3 + 1.5 * k,
    });
  for (const k in p) p[k] = Math.round(p[k]);
  const o = instance(workerAsset("影子矿工", w));
  o.worker.grip = grip;
  return o;
}

// Bake orthographic frames from the workshop meshes. Each frame is projected
// from posed limbs, keeping the hip horizontally aligned and boots grounded.
import * as T from "three";
import { makeChamber } from "./chamber.js";
import { geometry, sample } from "./assembly.js";
import { fallback } from "./fallback.js";
// Trace the visible upper contour of the two cut floor slabs once.
export function traceFloor(c) {
  const samples = new Float32Array(1151).fill(-20);
  for (const slab of c.items.filter((o) => o.shape && !o.angle)) {
    const p = visibleGeometry(slab, c).attributes.position,
      m = matrix(slab);
    const v = (i) => new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(m);
    for (let i = 0; i < p.count; i++) {
      const a = v(i),
        b = v(i % 3 === 2 ? i - 2 : i + 1);
      if (a.x > b.x) [a.x, b.x, a.y, b.y] = [b.x, a.x, b.y, a.y];
      const start = (a.x + width / 2) * 25,
        end = (b.x + width / 2) * 25;
      for (
        let k = Math.max(0, Math.ceil(start));
        k <= end && k < samples.length && end > start;
        k++
      )
        samples[k] = Math.max(
          samples[k],
          a.y + ((b.y - a.y) * (k - start)) / (end - start),
        );
    }
  }
  return (x) => samples[Math.round((x + width / 2) * 25)] - 0.16;
}
export function makeAtlas() {
  const surface = document.createElement("canvas"),
    rule = defaults("slate");
  surface.style.cssText = "position:fixed;left:-5000px;top:0;max-width:none";
  document.body.append(surface);
  const gl = surface.getContext("webgl2", {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const gpu = gl
    ? new T.WebGLRenderer({
        canvas: surface,
        context: gl,
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      })
    : null;
  if (gpu) gpu.toneMapping = T.ACESFilmicToneMapping;
  const render = gpu ? makeChamber(gpu) : fallback(surface);
  function bake(c, w, h) {
    surface.style.width = w + "px";
    surface.style.height = h + "px";
    if (gpu) {
      if (surface.width !== w || surface.height !== h) gpu.setSize(w, h, false);
      render(rule, c);
    } else render(rule, "cave", false, c);
    const picture = document.createElement("canvas");
    picture.width = surface.width;
    picture.height = surface.height;
    picture.getContext("2d").drawImage(surface, 0, 0);
    return picture;
  }
  const { nodes, halves } = cavern();
  const actor = sample();
  actor.transparent = true;
  actor.paths.backdrop = 2;
  actor.view = { x: 0, y: 0, zoom: 16 / 2.5, ambient: 1.8, exposure: 1.4 };
  actor.lights = [
    { x: 1, y: 2, z: 2, power: 20, hue: "#ffe2c0", radius: 12, shadow: 0 },
    { x: -1, y: 1, z: 0.1, power: 6, hue: "#7eb7ff", radius: 6, shadow: 0 },
  ];
  const frames = {};
  for (const [mode, n] of [
    ["idle", 6],
    ["walk", 16],
    ["dig", 16],
  ]) {
    frames[mode] = Array.from({ length: n }, (_, i) => {
      const o = minerFrame(mode, i / n);
      o.yaw = 90;
      const g = geometry(o);
      actor.items = [o];
      return {
        image: bake(actor, 170, 170),
        dx: g.userData.hip.z,
        dy: g.boundingBox.min.y,
      };
    });
  }
  // The two floor silhouettes meet at the lip just right of center.
  const seam = 0.8,
    [leftFloor, rightFloor] = halves.map(traceFloor);
  let key, picture;
  return {
    frames,
    ground: (x) => (x < seam ? leftFloor(x) : rightFloor(x)),
    terrain(state) {
      const next = state.jobs.map((j) => Number(!j.left)).join("");
      if (next !== key) {
        nodes.forEach((group, i) =>
          group.forEach((o) => (o.hidden = !state.jobs[i].left)),
        );
        // Crop each outward-facing cut independently so that the back of
        // one wall never projects through the opposite room.
        const draw = (part) => bake(part, gpu ? 1920 : 960, gpu ? 960 : 480);

        picture = draw(halves[0]);
        const right = draw(halves[1]),
          ctx = picture.getContext("2d");
        const w = picture.width / 2,
          h = picture.height;
        const start = state.jobs[2].left
          ? w
          : Math.round(w + (seam * picture.width) / width);
        const span = picture.width - start;
        ctx.drawImage(right, start, 0, span, h, start, 0, span, h);
        key = next;
      }
      return picture;
    },
  };
}
