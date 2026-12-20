import { gallery, instance, asset, dimensions } from "./assembly.js";
import { defaults } from "./settings.js";
import { room } from "./layout.js";
import { fresh, gemAsset } from "./crystal.js";
import { workerAsset } from "./worker.js";
import miner from "./miner.json" with { type: "json" };
import { sites } from "./mining.js";
export const width = 23,
  height = 11.5,
  floor = -2.83;
const colors = [
  ["#832031", "#fc6923", "#ffe595", "#ffb351"],
  ["#113377", "#10bcdd", "#baffff", "#59f4ff"],
  null,
  ["#42178c", "#af50ff", "#fad5ff", "#d095ff"],
];
export function cavern() {
  const c = gallery();
  c.items = [];
  c.cut.z = 1.4;
  c.view = { x: 0, y: 0, zoom: 10 / height, ambient: 0.84, exposure: 0.99 };
  Object.assign(c.paths, {
    offset: 1.4,
    mist: 75,
    dark: "#07101e",
    magnify: 1,
  });
  const rock = defaults("slate");
  function add(form, x, y, z, seed, params = {}, angle = 0, pitch = 0) {
    const shape = { ...room(form), seed, lean: 0, ...params };
    const o = instance(asset("岩层", rock, shape), x, y, z, 1, angle);
    o.pitch = pitch;
    c.items.push(o);
    return o;
  }
  add(
    5,
    0,
    -5.38,
    0,
    50269,
    { width: 30, height: 5, depth: 4.3, count: 65, rough: 10, taper: 8 },
    0,
    -26,
  );
  add(
    6,
    0,
    6.05,
    0,
    58581,
    { width: 29, height: 6.1, depth: 5.3, count: 45, rough: 75 },
    0,
    24,
  );
  for (const d of [-1, 1])
    add(
      5,
      d * 13.2,
      0,
      0,
      d < 0 ? 14725 : 31064,
      { width: 19, height: 6.7, depth: 4.8, count: 26, rough: 54 },
      d * 90,
      -25,
    );
  const wall = add(0, 0, 0.35, -0.55, 4647, {
    width: 2.8,
    height: 9.4,
    depth: 3.5,
    rough: 78,
    taper: 24,
    count: 15,
    levels: 13,
  });
  for (let i = 0; i < 42; i++) {
    const x = Math.sin(i * 32.7) * 10.4,
      k = 0.08 + 0.14 * (0.5 + 0.5 * Math.cos(i * 87));
    add(7, x, floor - 0.06, -0.4, 100 + i, {
      width: k * 2,
      height: k,
      depth: k * 1.7,
      count: 7,
      levels: 4,
    });
  }
  const nodes = sites.map((s, i) => {
    if (i === 2) return wall;
    const g = fresh(),
      [root, body, tip, edge] = colors[i] || colors[0];
    g.color = { root, body, tip, edge };
    Object.assign(g.material, { glow: 1.05, clear: 0 });
    Object.assign(g.cluster, {
      count: [10, 7, 0, 12, 9][i],
      seed: 4527 + i * 95,
      base: 0.42,
      crown: 1.06,
      flatten: 67,
      falloff: 48,
    });
    Object.assign(g.shape, {
      height: [1.7, 1.39, 0, 1.97, 1.58][i],
      radius: 0.26,
      point: 33,
    });
    const o = instance(gemAsset(s.name, g, true), s.x, 0, 0.41);
    o.y = floor + dimensions(o).height / 2 - 0.13;
    c.items.push(o);
    return o;
  });
  c.lights = [
    [-7, 0, 3, 37, "#ffb364"],
    [-2, 1, 3, 19, "#78d8ff"],
    [4, 0, 3, 37, "#978bff"],
    [9, 1, 3, 30, "#ffc075"],
  ].map(([x, y, z, power, hue]) => ({
    x,
    y,
    z,
    power,
    hue,
    shadow: 0,
    radius: 10,
  }));
  return { c, nodes };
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
  const { c, nodes } = cavern();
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
  let key, picture;
  return {
    frames,
    terrain(state) {
      const next = state.jobs.map((j) => Number(!j.left)).join("");
      if (next !== key) {
        nodes.forEach((o, i) => (o.hidden = !state.jobs[i].left));
        picture = bake(c, gpu ? 1920 : 800, gpu ? 960 : 400);
        key = next;
      }
      return picture;
    },
  };
}
