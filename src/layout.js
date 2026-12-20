import { strata, boulder } from "./strata.js";
import { hall } from "./hall.js";
import * as T from "three";
import { random } from "./stone.js";
export const names = [
  "连续石柱",
  "石墙",
  "石堆",
  "倒悬石堆",
  "裂岩厅",
  "地板",
  "天花板",
  "地表块石",
  "扁平岩板",
  "尖岩",
];
export const caveGroups = {
  room: [
    "岩体",
    "连续岩面",
    {
      seed: ["岩体种子", 1, 99999, 1],
      width: ["宽度", 0.1, 100, 0.1, "m"],
      height: ["高度", 0.1, 100, 0.1, "m"],
      depth: ["厚度", 0.1, 100, 0.1, "m"],
      count: ["纵向棱数", 8, 60, 2],
      levels: ["岩层细分", 3, 24, 1],
      rough: ["岩面起伏", 0, 100, 1, "%"],
      taper: ["收束程度", 0, 100, 1, "%"],
      lean: ["偏斜", -50, 50, 1, "%"],
    },
  ],
  lamp: [
    "光源",
    "独立点光源",
    {
      hue: ["颜色"],
      power: ["强度", 0, 800, 0.5],
      radius: ["范围", 1, 160, 0.5, "m"],
      x: ["左右位置", -150, 150, 0.1, "m"],
      y: ["垂直位置", -150, 150, 0.1, "m"],
      z: ["前后位置", -150, 150, 0.1, "m"],
      shadow: ["阴影", 0, 100, 1, "%"],
    },
  ],
  paths: [
    "远景",
    "多层洞窟",
    {
      layers: ["景深层数", 0, 8, 1],
      parallax: ["视差", 0, 100, 1, "%"],
      mist: ["雾量", 0, 100, 1, "%"],
      sky: ["远处天光"],
      dark: ["近处暗部"],
      offset: ["远景横移", -150, 150, 0.1, "m"],
      lift: ["远景升降", -150, 150, 0.1, "m"],
      magnify: ["背景倍率", 0.8, 3, 0.01, "×"],
      shafts: ["光束", 0, 100, 1, "%"],
    },
  ],
  view: [
    "取景",
    "水平正交",
    {
      zoom: ["放大倍率", 0.05, 5, 0.01, "×"],
      x: ["水平平移", -150, 150, 0.1, "m"],
      y: ["垂直平移", -150, 150, 0.1, "m"],
      ambient: ["环境光", 0, 3, 0.01],
      exposure: ["曝光倍率", 0.1, 3, 0.01],
    },
  ],
};
export function room(form = 0) {
  let [width, height, depth, count, levels, taper] = [
    [4.5, 9, 3.8, 22, 9, 57],
    [12, 7, 3, 44, 8, 14],
    [10, 5, 4, 32, 7, 78],
    [10, 5, 4, 32, 7, 78],
    [16, 9, 3.8, 44, 9, 40],
    [18, 3, 4, 34, 6, 28],
    [19, 3.6, 4, 38, 7, 43],
    [1.6, 1.1, 1.2, 20, 5, 64],
    [2.8, 0.5, 1.7, 18, 4, 93],
    [1, 2.4, 1, 14, 4, 37],
  ][form];
  return {
    form,
    seed: 7316,
    width,
    height,
    depth,
    count,
    levels,
    rough: 63,
    taper,
    lean: form === 4 ? 0 : 5,
  };
}
export const lamp = (i) => ({
  hue: ["#ffb367", "#81caff", "#bc91ff", "#ff6744"][i],
  x: [-3, 3, 0, -1][i],
  y: [1.7, -1.3, 4, -3][i],
  z: [3.5, 2.6, 2, 3][i],
  power: [38, 23, 21, 20][i],
  radius: 12,
  shadow: 80,
});
export const caveDefaults = () => ({
  room: room(4),
  lights: [
    { ...lamp(0), x: -4.2, y: -0.7, z: 1.4, power: 42, hue: "#ff9c42" },
    { ...lamp(1), x: 5, y: -0.6, z: 2.1, power: 25 },
    { ...lamp(2), x: -3.2, y: 1.5, z: 1.5, hue: "#ffb952", power: 11 },
  ],
  active: 0,
  paths: {
    backdrop: 1,
    layers: 5,
    parallax: 90,
    mist: 40,
    sky: "#76adbc",
    dark: "#081324",
    offset: 0,
    lift: 0,
    magnify: 1,
    shafts: 32,
  },
  view: { zoom: 1, x: 0, y: 0, ambient: 0.62, exposure: 1 },
});
export function readCave(c) {
  const fail = () => {
    throw Error("岩面参数无效");
  };
  const check = (g, obj) => {
    const data = {};
    for (const [key, [, lo, hi, step]] of Object.entries(caveGroups[g][2])) {
      const x = obj?.[key];
      if (
        lo === undefined
          ? typeof x !== "string" || !/^#[0-9a-f]{6}$/i.test(x)
          : !Number.isFinite(x) ||
            x < lo ||
            x > hi ||
            Math.abs((x - lo) / step - Math.round((x - lo) / step)) > 0.0001
      )
        fail();
      data[key] = x;
    }
    return data;
  };
  if (
    !Array.isArray(c?.lights) ||
    !c.lights.length ||
    c.lights.length > 4 ||
    !Number.isInteger(c.active) ||
    !c.lights[c.active] ||
    !Number.isInteger(c.room?.form) ||
    !names[c.room.form]
  )
    fail();
  return {
    room: { form: c.room.form, ...check("room", c.room) },
    lights: c.lights.map((x) => check("lamp", x)),
    active: c.active,
    paths: {
      backdrop: [0, 1, 2].includes(c.paths?.backdrop) ? c.paths.backdrop : 0,
      ...check("paths", { lift: 0, magnify: 1, ...c.paths }),
    },
    view: check("view", c.view),
  };
}
export function frame({ room: r, view: v, items }, aspect) {
  if (items) {
    let h = Math.max(10, 16 / aspect) / v.zoom;
    return { w: h * aspect, h, x: v.x, y: v.y };
  }
  if (r.form === 4) {
    const h = Math.max(r.height * 0.98, (r.width * 0.94) / aspect) / v.zoom;
    return { w: h * aspect, h, x: v.x, y: v.y };
  }
  let h = Math.max(r.height * 1.26, (r.width * 1.27) / aspect) / v.zoom;
  return { w: h * aspect, h, x: v.x, y: v.y };
}
export function surface(r) {
  if (r.form === 5 || r.form === 6) return strata(r);
  if (r.form >= 7) return boulder(r);
  if (r.form === 4) return hall(r);
  const { width: w, height: h, depth: d, count: N, levels: M, form } = r;
  const rng = random(r.seed),
    a = rng() * 6.28,
    rough = r.rough * 0.01,
    k = r.taper * 0.01;
  const ring = [],
    pos = [],
    tex = [],
    shade = [];
  const signPow = (x, n) => Math.sign(x) * Math.abs(x) ** n;
  const layer = (i, j) => {
    const t = j / M,
      theta = ((i + 0.27 * (rng() - 0.5)) * 2 * Math.PI) / N;
    const power = form === 1 ? 0.46 : form === 0 ? 0.86 : 0.74;
    const norm = (Math.cos(theta) ** 6 + Math.sin(theta) ** 6) ** (1 / 6),
      u = form === 1 ? Math.cos(theta) / norm : signPow(Math.cos(theta), power),
      v = form === 1 ? Math.sin(theta) / norm : signPow(Math.sin(theta), power);
    const crest =
      Math.sin(5 * theta + a) * 0.11 + Math.cos(9 * theta - a) * 0.07;
    const bulge =
      1 +
      rough *
        (crest +
          0.25 * (rng() - 0.5) +
          0.095 * Math.sin(3 * theta + t * 8 + a));
    const waist =
      form < 2
        ? 1 - k * 0.68 * Math.sin(Math.PI * t) ** 0.8
        : 1 - (0.51 + 0.39 * k) * t ** (1.95 - 1.15 * k);
    const x =
      (u * waist * (form === 1 ? 1 + 0.18 * (bulge - 1) : bulge) * 0.5 +
        r.lean * 0.006 * (t - 0.5) +
        0.023 * rough * Math.sin(a + t * 7)) *
      w;
    const z = v * bulge * waist * d * 0.5;
    const y =
      (t -
        0.5 +
        (j === 0 || j === M ? 0 : ((rng() - 0.5) * 0.56) / M) +
        rough *
          (0.043 * Math.sin(a + theta * 2 + t * 4) +
            0.027 * Math.cos(theta * 4 + a)) *
          (form >= 2 ? t : 1)) *
      h;
    return [x, form === 3 ? -y : y, z];
  };
  for (let j = 0; j <= M; j++)
    ring.push(Array.from({ length: N }, (_, i) => layer(i, j)));
  function face(A, B, C) {
    let tint = rng() * 2 - 1;
    for (const [x, y, z] of form === 3 ? [A, C, B] : [A, B, C]) {
      pos.push(x, y, z);
      tex.push(x / w, y / h, z / d);
      shade.push(tint);
    }
  }
  for (let i = 0; i < N; i++) {
    let next = (i + 1) % N;
    for (let j = 0; j < M; j++) {
      const A = ring[j][i],
        B = ring[j + 1][i],
        C = ring[j + 1][next],
        D = ring[j][next];
      if (rng() < 0.5) {
        face(A, B, C);
        face(A, C, D);
      } else {
        face(A, B, D);
        face(D, B, C);
      }
    }
    for (let j of [0, M]) {
      const center = ring[j].reduce(
        (sum, p) => sum.map((x, l) => x + p[l] / N),
        [0, 0, 0],
      );
      const A = ring[j][i],
        B = ring[j][next];
      if (j) face(center, B, A);
      else face(center, A, B);
    }
  }
  const geo = new T.BufferGeometry();
  for (let [key, arr, n] of [
    ["position", pos, 3],
    ["rockP", tex, 3],
    ["shade", shade, 1],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(arr, n));
  geo.computeBoundingBox();
  const span = geo.boundingBox.getSize(new T.Vector3()),
    mid = geo.boundingBox.getCenter(new T.Vector3());
  geo.translate(-mid.x, -mid.y, -mid.z);
  geo.scale(w / span.x, h / span.y, d / span.z);
  geo.computeVertexNormals();
  return geo;
}
