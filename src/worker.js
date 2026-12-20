import * as T from "three";
import base from "./kenney-base.json" with { type: "json" };
import { defaults } from "./settings.js";
const pct = (name, min = 60, max = 150) => [name, min, max, 1, "%"];
const deg = (name, min = -90, max = 90) => [name, min, max, 1, "°"];
export const workerGroups = {
  shape: [
    "形体",
    "身体比例",
    {
      height: ["身高", 0.6, 2.6, 0.01, "m"],
      head: pct("头部大小"),
      shoulder: pct("肩宽", 75),
      body: pct("躯干长度"),
      arm: pct("手臂长度"),
      leg: pct("腿长"),
      bulk: pct("四肢粗细"),
      hands: pct("手套大小"),
      boots: pct("靴子大小"),
    },
  ],
  gear: [
    "装束",
    "兜帽与行装",
    {
      hood: pct("兜帽高度", 80, 160),
      tail: pct("帽尖后倾", 0, 200),
      eyes: pct("眼睛大小", 40, 160),
      gap: pct("眼距", 55, 130),
      cape: pct("披肩长度", 0, 180),
      apron: pct("围裙长度", 0, 140),
      pack: pct("背包大小", 0, 150),
      tool: pct("矿镐大小", 0, 150),
      bottle: pct("药瓶大小", 0, 155),
    },
  ],
  pose: [
    "姿势",
    "静态关节",
    {
      turn: deg("头部转向", -75, 75),
      nod: deg("低头", -30, 40),
      bend: deg("躯干前倾", -30, 55),
      spread: deg("双臂外展", 0, 100),
      left: deg("左肩前抬", -55, 145),
      right: deg("右肩前抬", -55, 145),
      el: deg("左肘弯曲", 0, 130),
      er: deg("右肘弯曲", 0, 130),
      sl: deg("左腿前摆", -60, 80),
      sr: deg("右腿前摆", -60, 80),
      kl: deg("左膝弯曲", 0, 110),
      kr: deg("右膝弯曲", 0, 110),
    },
  ],
  material: [
    "材质",
    "布革与金属",
    {
      roughness: ["布料粗糙", 0.05, 1, 0.01],
      leather: ["皮革粗糙", 0.05, 1, 0.01],
      metalness: ["金属度", 0, 1, 0.01],
      polish: ["金属粗糙", 0.05, 1, 0.01],
      glow: ["灵火亮度", 0, 6, 0.05],
      contrast: pct("切面明暗", 0, 100),
    },
  ],
  color: [
    "配色",
    "分区染色",
    {
      hood: ["兜帽"],
      body: ["工装"],
      scarf: ["领巾"],
      leather: ["皮革"],
      metal: ["黄铜"],
      iron: ["镐头"],
      edge: ["灵火"],
      mask: ["暗面"],
    },
  ],
  camera: [
    "镜头",
    "工坊灯光",
    {
      rotation: deg("旋转", -180, 180),
      pitch: deg("俯仰", -60, 60),
      zoom: ["缩放", 0.35, 3, 0.01, "×"],
      light: ["主灯强度", 0, 300, 1],
      hue: ["主灯颜色"],
      dark: ["背景色"],
    },
  ],
};
export const outfits = {
  暮紫矿工: [
    "#51416f",
    "#29263e",
    "#c75833",
    "#754332",
    "#e6ad50",
    "#8ba6bc",
    "#80fbff",
    "#080616",
  ],
  苔绿育兽师: [
    "#39645b",
    "#1c3742",
    "#d5a256",
    "#814b31",
    "#edc272",
    "#91acad",
    "#adff82",
    "#070e1c",
  ],
  霜白炼金师: [
    "#cdc9bd",
    "#353559",
    "#337f98",
    "#734431",
    "#efbb65",
    "#93acba",
    "#d076ff",
    "#120c25",
  ],
};
export function workerDefault(k = "暮紫矿工") {
  return {
    shape: {
      height: 1.48,
      head: 100,
      shoulder: 100,
      body: 100,
      arm: 100,
      leg: 100,
      bulk: 100,
      hands: 105,
      boots: 100,
    },
    gear: {
      hood: 100,
      tail: 100,
      eyes: 100,
      gap: 100,
      cape: 95,
      apron: 88,
      pack: k === "苔绿育兽师" ? 120 : 84,
      tool: k === "暮紫矿工" ? 92 : 0,
      bottle: k === "暮紫矿工" ? 95 : 135,
    },
    pose: {
      turn: 0,
      nod: 0,
      bend: 0,
      spread: 11,
      left: 3,
      right: 4,
      el: 9,
      er: 22,
      sl: 0,
      sr: 0,
      kl: 0,
      kr: 0,
    },
    material: {
      roughness: 0.92,
      leather: 0.67,
      metalness: 0.62,
      polish: 0.33,
      glow: 2.35,
      contrast: 38,
    },
    color: Object.fromEntries(
      Object.keys(workerGroups.color[2]).map((name, i) => [
        name,
        outfits[k][i],
      ]),
    ),
    camera: {
      rotation: 24,
      pitch: 5,
      zoom: 1,
      light: 108,
      hue: "#ffe2c0",
      dark: "#101828",
    },
  };
}
export function readWorker(v) {
  const w = workerDefault();
  for (const [g, [, , fields]] of Object.entries(workerGroups))
    for (const [key, [label, min, max, step]] of Object.entries(fields)) {
      const a = v?.[g]?.[key];
      if (
        min == null
          ? typeof a !== "string" || !/^#[a-f0-9]{6}$/i.test(a)
          : !Number.isFinite(a) ||
            a < min ||
            a > max ||
            (step === 1 && !Number.isInteger(a))
      )
        throw Error("工匠参数无效 · " + label);
      w[g][key] = a;
    }
  return w;
}
export function workerAsset(name, w) {
  return { name, worker: readWorker(w), rock: defaults("slate"), shape: null };
}
const V = T.Vector3,
  rad = T.MathUtils.degToRad;
function frame(parent, x, y, z, rx = 0, ry = 0, rz = 0) {
  return parent
    .clone()
    .multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(rad(rx), rad(ry), rad(rz), "YXZ"))
        .setPosition(x, y, z),
    );
}
// Closed, individually transformable shells. The fourth channel of each part ID distinguishes cloth, leather, metal and soul fire.
export function workerGeometry({ worker: w }) {
  const { shape: s, gear: g, pose: p } = w,
    pos = [],
    rgb = [],
    ids = [];
  let part = 0;
  function add(m, points, indices, key, kind = 0) {
    const id = part++ * 4 + kind,
      tint = new T.Color(w.color[key]);
    const vs = points.map((a) => new V(...a).applyMatrix4(m));
    for (let i = 0; i < indices.length; i++) {
      const v = vs[indices[i]],
        f =
          1 +
          Math.sin(((i / 3) | 0) * 13 + part) * 0.0018 * w.material.contrast;
      pos.push(v.x, v.y, v.z);
      rgb.push(tint.r * f, tint.g * f, tint.b * f);
      ids.push(id);
    }
  }
  function block(m, x, y, z, a, b, c, k, t = 0, name = "torso") {
    const mesh = base[name];
    add(
      frame(m, x, y, z),
      mesh.points.map(([u, v, h]) => [u * a, v * b, h * c]),
      mesh.indices,
      k,
      t,
    );
  }
  function rings(m, rows, key, t = 0, n = 10) {
    const points = [],
      indices = [];
    for (const [y, x, z, d = 0] of rows)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * 2 * Math.PI) / n;
        points.push([Math.sin(a) * x, y, Math.cos(a) * z + d]);
      }
    const end = points.length - n;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      for (let l = 0; l < end; l += n)
        indices.push(l + j, l + k, l + n + j, l + k, l + n + k, l + n + j);
      if (j && k) indices.push(0, k, j, end, end + j, end + k);
    }
    add(m, points, indices, key, t);
  }
  function band(m, y, h, r, d, key, t = 0, n = 10) {
    rings(
      m,
      [
        [y - h / 2, r, d],
        [y + h / 2, r, d],
      ],
      key,
      t,
      n,
    );
  }
  const root = new T.Matrix4(),
    L = (0.495 * s.leg) / 100,
    H = (0.46 * s.body) / 100,
    A = (0.44 * s.arm) / 100,
    B = s.bulk / 100,
    S = s.shoulder / 100,
    R = s.head / 100;
  const torso = frame(root, 0, 0, 0, p.bend);
  block(torso, 0, H * 0.49, 0, 0.368 * S, H, 0.26, "body");
  rings(
    torso,
    [
      [-0.13, 0.255 * S, 0.191],
      [0.07, 0.204 * S, 0.16],
      [H * 0.78, 0.246 * S, 0.175],
      [H, 0.175 * S, 0.13],
    ],
    "body",
  );
  if (g.apron)
    block(
      torso,
      0,
      0.07 - (0.145 * g.apron) / 100,
      0.186,
      0.3 * S,
      (0.29 * g.apron) / 100,
      0.024,
      "leather",
      1,
    );
  if (g.apron) {
    const h = (0.29 * g.apron) / 100;
    for (const i of [-1, 1])
      block(
        torso,
        i * 0.125 * S,
        0.07 - h * 0.5,
        0.201,
        0.009,
        h,
        0.006,
        "metal",
        2,
      );
    if (h > 0.14) {
      block(torso, 0, 0.115 - h, 0.201, 0.213 * S, 0.012, 0.006, "metal", 2);
      block(
        frame(torso, 0, 0.16 - h, 0.203, 0, 0, 45),
        0,
        0,
        0,
        0.046,
        0.046,
        0.009,
        "metal",
        2,
      );
    }
  }
  band(torso, 0.072, 0.089, 0.251 * S, 0.207, "leather", 1);
  block(torso, 0, 0.073, 0.206, 0.119, 0.078, 0.035, "metal", 2);
  block(torso, 0, 0.073, 0.23, 0.067, 0.039, 0.012, "mask");
  if (g.cape)
    rings(
      torso,
      [
        [H - (0.2 * g.cape) / 100, 0.361 * S, 0.227],
        [H - (0.083 * g.cape) / 100, 0.304 * S, 0.215],
        [H + 0.02, 0.196 * S, 0.167],
      ],
      "hood",
    );
  if (g.pack) {
    const D = g.pack * 0.01,
      m = frame(torso, 0, 0.18, -0.17 - 0.095 * D);
    block(m, 0, 0, 0, 0.36 * D, 0.37 * D, 0.21 * D, "leather", 1);
    block(m, 0, 0.1 * D, -0.11 * D, 0.38 * D, 0.15 * D, 0.039 * D, "body");
    for (const i of [-1, 1])
      block(
        m,
        i * 0.113 * D,
        0,
        -0.117 * D,
        0.035 * D,
        0.39 * D,
        0.05 * D,
        "metal",
        2,
      );
    band(
      frame(m, 0, 0.21 * D, 0, 0, 0, 90),
      0,
      0.455 * D,
      0.079 * D,
      0.079 * D,
      "scarf",
      0,
      8,
    );
  }
  const head = frame(torso, 0, H + 0.009, 0, p.nod, p.turn).scale(
    new V(R, R, R),
  );
  const peak = (0.58 * g.hood) / 100;
  rings(
    head,
    [
      [-0.018, 0.272, 0.245],
      [0.138, 0.35, 0.318, -0.02],
      [0.364, 0.32, 0.3, -0.03],
      [0.7 * peak + 0.097, 0.221, 0.224, -0.08],
      [peak + 0.07, 0.044, 0.051, -0.26 * g.tail * 0.01],
    ],
    "hood",
    0,
    12,
  );
  // Framed dark face and luminous eyes.
  const face = frame(head, 0, 0.244, 0.191, 90);
  rings(
    face,
    [
      [0, 0.301, 0.274],
      [0.086, 0.287, 0.266],
      [0.123, 0.264, 0.241],
    ],
    "hood",
    0,
    12,
  );
  band(face, 0.126, 0.017, 0.257, 0.234, "metal", 2, 12);
  rings(
    face,
    [
      [0.132, 0.246, 0.224],
      [0.161, 0.226, 0.204],
    ],
    "mask",
    0,
    12,
  );
  block(head, 0, 0.234, 0.3, 0.31, 0.268, 0.081, "mask", 0, "head");
  for (const i of [-1, 1]) {
    const eye = frame(
      head,
      (i * 0.096 * g.gap) / 100,
      0.232,
      0.349,
      0,
      0,
      -i * 7,
    );
    band(
      frame(eye, 0, 0, 0, 90),
      0,
      0.024,
      (0.032 * g.eyes) / 100,
      (0.068 * g.eyes) / 100,
      "edge",
      3,
      8,
    );
  }
  // Diamond hood clasp and stitched front seams.
  const clasp = frame(head, 0, 0.484, 0.301, 0, 0, 45);
  block(clasp, 0, 0, 0, 0.066, 0.066, 0.04, "metal", 2);
  block(clasp, 0, 0, 0.025, 0.034, 0.034, 0.016, "edge", 3);
  band(torso, H - 0.014, 0.106, 0.302 * R, 0.283 * R, "scarf", 0, 12);
  band(torso, H - 0.065, 0.049, 0.274 * R, 0.263 * R, "scarf", 0, 12);
  const pin = frame(torso, 0, H - 0.079, 0.281 * R, 0, 0, 45);
  block(pin, 0, 0, 0, 0.084, 0.084, 0.039, "metal", 2);
  block(pin, 0, 0, 0.027, 0.046, 0.046, 0.02, "edge", 3);
  for (const i of [-1, 1]) {
    const side = i > 0 ? "left" : "right",
      arm = "arm-" + side,
      leg = "leg-" + side;
    const hip = frame(root, i * 0.123 * B, 0, 0, -(i > 0 ? p.sl : p.sr));
    block(hip, 0, -L * 0.25, 0, 0.165 * B, L * 0.52, 0.177 * B, "body", 0, leg);
    const knee = frame(hip, 0, -L * 0.5, 0, i > 0 ? p.kl : p.kr);
    block(knee, 0, -L * 0.22, 0, 0.151 * B, L * 0.48, 0.17 * B, "body", 0, leg);
    const boot = s.boots * 0.01 * B;
    band(
      knee,
      -L * 0.27,
      L * 0.34,
      0.118 * boot,
      0.127 * boot,
      "leather",
      1,
      8,
    );
    band(knee, -L * 0.127, 0.038, 0.126 * boot, 0.133 * boot, "metal", 2, 8);
    block(
      knee,
      0,
      -L * 0.46,
      0.042,
      0.195 * boot,
      0.14 * boot,
      0.293 * boot,
      "leather",
      1,
    );
    block(
      knee,
      0,
      -L * 0.46 - 0.069 * boot,
      0.042,
      0.204 * boot,
      0.041 * boot,
      0.303 * boot,
      "mask",
    );
    const shoulder = frame(
      torso,
      i * 0.284 * S,
      H * 0.8,
      0,
      -p[side],
      0,
      i * p.spread,
    );
    block(
      shoulder,
      0,
      -A * 0.22,
      0,
      0.154 * B,
      A * 0.56,
      0.178 * B,
      "hood",
      0,
      arm,
    );
    const elbow = frame(shoulder, 0, -A * 0.49, 0, -(i > 0 ? p.el : p.er));
    block(
      elbow,
      0,
      -A * 0.209,
      0,
      0.14 * B,
      A * 0.455,
      0.144 * B,
      "body",
      0,
      arm,
    );
    band(elbow, -A * 0.254, 0.111, 0.106 * B, 0.11 * B, "leather", 1, 8);
    band(elbow, -A * 0.207, 0.035, 0.111 * B, 0.115 * B, "metal", 2, 8);
    const hand = frame(elbow, 0, -A * 0.5, 0),
      h = s.hands * 0.01 * B;
    block(hand, 0, 0, 0, 0.158 * h, 0.18 * h, 0.187 * h, "leather", 1);
    block(
      hand,
      -i * 0.067 * h,
      0.018,
      0.067 * h,
      0.065 * h,
      0.11 * h,
      0.09 * h,
      "leather",
      1,
    );
    if (i < 0 && g.tool) {
      const m = frame(hand, 0, 0, 0, w.grip ?? 52, 0, 27).scale(
        new V().setScalar(g.tool * 0.01),
      );
      band(m, 0.062, 0.8, 0.037, 0.037, "leather", 1, 8);
      band(m, -0.326, 0.058, 0.045, 0.045, "metal", 2, 8);
      block(m, 0, 0.405, 0, 0.135, 0.141, 0.123, "metal", 2);
      for (const sign of [-1, 1]) {
        const blade = frame(m, 0, 0.407, 0, sign * 90, 8);
        rings(
          blade,
          [
            [0.036, 0.054, 0.061],
            [0.211, 0.041, 0.043, 0.023 * sign],
            [0.35, 0.005, 0.006, 0.101 * sign],
          ],
          "iron",
          2,
          6,
        );
      }
    }
  }
  if (g.bottle) {
    const b = frame(torso, 0.192 * S, 0.05, 0.205, 0, 0, 12).scale(
      new V().setScalar(g.bottle * 0.01),
    );
    rings(
      b,
      [
        [-0.124, 0.039, 0.039],
        [-0.09, 0.065, 0.065],
        [-0.036, 0.066, 0.066],
        [0, 0.031, 0.031],
      ],
      "edge",
      3,
      7,
    );
    band(b, 0.014, 0.048, 0.04, 0.04, "metal", 2, 7);
  }
  const mesh = new T.BufferGeometry();
  for (const [key, data, n] of [
    ["position", pos, 3],
    ["rockP", rgb, 3],
    ["shade", ids, 1],
  ])
    mesh.setAttribute(key, new T.Float32BufferAttribute(data, n));
  mesh.userData.crystal = true;
  mesh.computeVertexNormals();
  if(w.grip!=null){mesh.computeBoundingBox();mesh.userData.hip=mesh.boundingBox.getCenter(new V()).negate()}
  mesh.center();
  mesh.computeBoundingBox();
  const scale =
    s.height /
    (H + 0.009 + R * (peak + 0.07) + L * 0.96 + 0.0895 * s.boots * 0.01 * B);
  mesh.scale(scale, scale, scale);
  mesh.userData.hip?.multiplyScalar(scale)
  return mesh;
}
export function workerMaterial(w) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
  });
  mat.onBeforeCompile = (shader) => {
    const m = w.material;
    for (const k of Object.keys(m))
      shader.uniforms["ak_" + k] = { value: m[k] };
    shader.vertexShader =
      "attribute float shade; varying float partKind;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npartKind=mod(shade,4.0);",
      );
    shader.fragmentShader =
      "varying float partKind;\n" +
      Object.keys(m)
        .map((k) => "uniform float ak_" + k + ";")
        .join("\n") +
      "\n" +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor=partKind<0.5?ak_roughness:(partKind<1.5?ak_leather:ak_polish);",
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "#include <metalnessmap_fragment>\nmetalnessFactor=abs(partKind-2.0)<0.1?ak_metalness:0.0;",
        )
        .replace(
          "#include <opaque_fragment>",
          "#ifdef USE_COLOR\nif(partKind>2.5)outgoingLight+=diffuseColor.rgb*ak_glow;\n#endif\n#include <opaque_fragment>",
        );
  };
  return mat;
}
