import { workerGeometry, workerAsset } from "./worker.js";
import { crystalGeometry, gemAsset } from "./crystal.js";
import { slice } from "./slice.js";
import * as T from "three";
import { room, caveDefaults, readCave, surface, names } from "./layout.js";
import { defaults, readRules } from "./settings.js";
import { stoneGeometry } from "./stone.js";
export const clone = (x) => JSON.parse(JSON.stringify(x));
export function sample() {
  return {
    room: {
      form: 4,
      seed: 50269,
      width: 14.5,
      height: 9.7,
      depth: 6.2,
      count: 32,
      levels: 17,
      rough: 63,
      taper: 16,
      lean: -38,
    },
    lights: [
      {
        hue: "#ff9c42",
        power: 113,
        radius: 12,
        x: -4.1,
        y: -0.4,
        z: 1.4,
        shadow: 80,
      },
      {
        hue: "#ffb952",
        power: 109.5,
        radius: 32,
        x: 1.4,
        y: 3.1,
        z: 12,
        shadow: 80,
      },
    ],
    active: 1,
    paths: { ...caveDefaults().paths, parallax: 87, mist: 50, offset: 2.7 },
    view: { zoom: 0.97, x: 0.1, y: 0.4, ambient: 0.84, exposure: 1.08 },
  };
}
export function asset(name, rock, shape = null) {
  return clone({ name, rock, shape });
}
export function builtins() {
  return [
    asset("裂岩厅 · 50269", defaults("slate"), sample().room),
    ...[5, 6, 7, 8, 9, 0, 1, 2, 3].map((i) =>
      asset(names[i], defaults("slate"), room(i)),
    ),
  ];
}
export function instance(a, x = 0, y = 0, z = 0, scale = 1, angle = 0) {
  return {
    ...clone(a),
    x,
    y,
    z,
    scale,
    angle,
    pitch: 0,
    yaw: 0,
    hidden: false,
  };
}
export function starter() {
  const [hall, floor, roof, block, slab, spike] = builtins();
  const items = [
    instance(hall, 0, 0, -2),
    instance(floor, 0, -4.9, 1),
    instance(roof, 0, 5.9, 1),
    instance(slab, -3.6, -3.3, 1.6, 1.5, 3),
    instance(block, -5.8, -2.85, 2.1, 1.35, 9),
    instance(spike, 5.8, -2.4, 2.4, 1.3, -14),
    instance(block, 4.9, -3.1, 2.6, 0.83, 6),
    instance(block, -1.4, -3.45, 2.8, 0.4, -8),
  ];
  items.forEach((o, i) => {
    if (i) o.shape.seed += i * 133;
  });
  return { ...sample(), items, cut: { enabled: false, z: 2 }, selected: 3 };
}
export function readAsset(o) {
  if (!o || typeof o.name !== "string" || o.name.length > 64)
    throw Error("素材名称无效");
  if (o.worker) return workerAsset(o.name, o.worker);
  if (o.gem) return gemAsset(o.name, o.gem, o.cluster === true);
  return asset(
    o.name,
    readRules(o.rock),
    o.shape === null ? null : readCave({ ...sample(), room: o.shape }).room,
  );
}
export const transform = {
  x: ["水平位置", -150, 150, 0.1, "m"],
  y: ["垂直位置", -150, 150, 0.1, "m"],
  z: ["前后位置", -150, 150, 0.1, "m"],
  scale: ["等比缩放", 0.05, 10, 0.01, "×"],
  pitch: ["俯仰 X", -180, 180, 1, "°"],
  yaw: ["转向 Y", -180, 180, 1, "°"],
  angle: ["平转 Z", -180, 180, 1, "°"],
};
export function readScene(s) {
  if (
    !Array.isArray(s?.items) ||
    s.items.length > 150 ||
    !Number.isInteger(s.selected) ||
    s.selected < 0 ||
    s.selected >= Math.max(s.items.length, 1)
  )
    throw Error("房间数据无效");
  const items = s.items.map((o) => {
    const obj = instance(readAsset(o));
    obj.hidden = !!o.hidden;
    for (const [k, [, min, max]] of Object.entries(transform)) {
      if ((k === "pitch" || k === "yaw") && o[k] === undefined) continue;
      if (!Number.isFinite(o[k]) || o[k] < min || o[k] > max)
        throw Error("物体位置无效");
      obj[k] = o[k];
    }
    return obj;
  });
  const cut = s.cut ?? { enabled: false, z: 2 };
  if (
    typeof cut.enabled !== "boolean" ||
    !Number.isFinite(cut.z) ||
    Math.abs(cut.z) > 250
  )
    throw Error("剖切设置无效");
  return {
    ...readCave(s),
    items,
    selected: s.selected,
    cut: { enabled: cut.enabled, z: cut.z },
  };
}
const cache = new WeakMap();
export function geometry(o) {
  if (!cache.has(o)) {
    const s = o.rock.shape;
    const g = o.worker
      ? workerGeometry(o)
      : o.gem
        ? crystalGeometry(o)
        : o.shape
          ? surface(o.shape)
          : stoneGeometry(s)
              .translate(0, -s.height / 2, 0)
              .rotateY((s.rotation * Math.PI) / 180);
    cache.set(o, g);
  }
  return cache.get(o);
}
export function matrix(o) {
  return new T.Matrix4()
    .makeRotationFromEuler(
      new T.Euler(
        ...[o.pitch || 0, o.yaw || 0, o.angle].map(T.MathUtils.degToRad),
        "ZYX",
      ),
    )
    .scale(new T.Vector3().setScalar(o.scale))
    .setPosition(o.x, o.y, o.z);
}
export function pick(c, x, y) {
  const ray = new T.Raycaster(
    // Avoid exact shared edges on axis-aligned section strips.
    new T.Vector3(x + 1e-7, y + 1e-7, 2000),
    new T.Vector3(0, 0, -1),
  );
  const mesh = new T.Mesh();
  let closest = Infinity,
    id = -1;
  c.items.forEach((o, i) => {
    if (o.hidden) return;
    mesh.geometry = visibleGeometry(o, c);
    mesh.matrixWorld.copy(matrix(o));
    const hit = ray.intersectObject(mesh, false)[0];
    if (hit && hit.distance < closest) {
      closest = hit.distance;
      id = i;
    }
  });
  mesh.material.dispose();
  return id;
}

const sliced = new WeakMap();
export function visibleGeometry(o, c) {
  const src = geometry(o);
  if (!c.cut?.enabled) return src;
  const key = [o.angle, o.pitch, o.yaw, o.scale, o.z, c.cut.z].join();
  let hit = sliced.get(o);
  if (hit?.key !== key) {
    const g = slice(src, matrix(o), c.cut.z);
    if (hit && hit.g !== src) hit.g.dispose();
    hit = { key, g };
    sliced.set(o, hit);
  }
  return hit.g;
}
export const directions = ["前", "后", "左", "右", "上", "下"];
export function orient(o, i) {
  const base =
    o.worker || o.gem || o.shape?.form === 5
      ? 90
      : o.shape?.form === 6
        ? -90
        : 0;
  const [pitch, yaw] = [
    [base, 0],
    [base, 180],
    [base, -90],
    [base, 90],
    [base - 90, 0],
    [base + 90, 0],
  ][i];
  Object.assign(o, { pitch, yaw, angle: 0 });
}
export function enclosure() {
  const s = sample();
  const panel = (name, x, y, angle, width, height, seed, tilt) => {
    const shape = {
      ...room(5),
      width,
      height,
      depth: 5,
      seed,
      count: 32,
      levels: 7,
      lean: 0,
      taper: 10,
      rough: 49,
    };
    return {
      ...instance(asset(name, defaults("slate"), shape), x, y, 0, 1, angle),
      pitch: tilt,
    };
  };
  const items = [
    panel("地面 · 朝上", 0, -6.7, 0, 28, 8, 50269, -26),
    panel("拱顶 · 朝下", 0, 6.9, 180, 28, 8, 58581, -26),
    panel("左壁 · 朝右", -9.1, 0, -90, 22, 8, 14725, -26),
    panel("右壁 · 朝左", 9.1, 0, 90, 22, 8, 31064, -26),
  ];
  return {
    ...s,
    items,
    selected: 0,
    cut: { enabled: true, z: 1.35 },
    view: { ...s.view, x: 0, y: 0, zoom: 0.91 },
  };
}

export function dimensions(o) {
  if (!o.gem && !o.worker) return o.shape || o.rock.shape;
  const v = geometry(o).boundingBox.getSize(new T.Vector3());
  return { width: v.x, height: v.y, depth: v.z };
}
export function gallery() {
  const s = enclosure();
  Object.assign(s.lights[1], { power: 724.5, radius: 87.5, z: -13.7 });
  Object.assign(s.paths, { mist: 81, offset: 14.5 });
  Object.assign(s.view, { zoom: 0.5, x: 1.7, y: -0.9 });
  Object.assign(s.items[0], { x: 1, y: -8.3 });
  Object.assign(s.items[2], { x: -13.2, y: -6 });
  Object.assign(s.items[3], { scale: 0.92, angle: 93, pitch: -23, yaw: 3 });
  s.selected = 3;
  s.cut.z = 1.75;
  return s;
}
export function galleryAssets() {
  return [
    ["裂岩厅 · 4", 4, 35594, 21.5, 15.7, 69.3, 54, 21, 72, 9, 36],
    ["裂岩厅 · 3", 4, 35594, 83.3, 57.4, 69.3, 54, 21, 72, 9, 36],
    ["地板 · 3", 5, 35594, 43.2, 26, 86.2, 36, 6, 14, 22, -32],
    ["地板 · 2", 5, 46532, 43.2, 6.4, 69.1, 36, 6, 33, 22, -32],
  ].map(
    ([
      name,
      form,
      seed,
      width,
      height,
      depth,
      count,
      levels,
      rough,
      taper,
      lean,
    ]) =>
      asset(name, defaults("slate"), {
        form,
        seed,
        width,
        height,
        depth,
        count,
        levels,
        rough,
        taper,
        lean,
      }),
  );
}
