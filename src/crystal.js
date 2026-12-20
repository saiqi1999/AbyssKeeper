import * as T from "three";
import { random } from "./stone.js";
import { defaults } from "./settings.js";

const seed = ["种子", 1, 99999, 1],
  pct = (label, max = 100) => [label, 0, max, 1, "%"];
export const groups = {
  cluster: [
    "晶簇",
    "生长分布",
    {
      seed,
      count: ["晶体数量", 1, 64, 1],
      base: ["底部半径", 0, 12, 0.01, "m"],
      crown: ["顶部半径", 0, 15, 0.05, "m"],
      variation: pct("大小差异", 90),
      falloff: pct("外围缩短", 80),
      scatter: pct("偏移幅度"),
      flatten: pct("纵深比例"),
      rise: ["中心隆起", 0, 5, 0.05, "m"],
    },
  ],
  shape: [
    "形体",
    "单晶轮廓",
    {
      seed,
      height: ["晶体高度", 0.1, 20, 0.05, "m"],
      radius: ["柱身半径", 0.03, 5, 0.01, "m"],
      sides: ["棱面数", 3, 12, 1],
      point: ["尖端长度", 3, 85, 1, "%"],
      blunt: pct("平顶比例"),
      foot: ["根部粗细", 10, 180, 1, "%"],
      lean: ["尖端偏斜", -100, 100, 1, "%"],
      irregular: pct("不规则度"),
    },
  ],
  material: [
    "材质",
    "晶面光泽",
    {
      clear: pct("透明度"),
      roughness: ["粗糙度", 0, 1, 0.01],
      metalness: ["金属度", 0, 1, 0.01],
      glow: ["自发光", 0, 4, 0.05],
      contrast: pct("切面明暗"),
      rim: pct("边缘亮度"),
    },
  ],
  color: [
    "配色",
    "晶体渐变",
    { root: ["晶根"], body: ["柱身"], tip: ["晶尖"], edge: ["反光色"] },
  ],
  camera: [
    "预览",
    "工坊灯光与镜头",
    {
      rotation: ["旋转", -180, 180, 1, "°"],
      pitch: ["俯仰", -80, 80, 1, "°"],
      zoom: ["缩放", 0.3, 3, 0.01, "×"],
      light: ["主灯强度", 0, 250, 1],
      hue: ["主灯颜色"],
      dark: ["背景色"],
    },
  ],
};
export const palettes = {
  冰海蓝: ["#15174d", "#16bdda", "#c6ffff", "#9effff"],
  幽紫晶: ["#240f52", "#9252fb", "#ffd6fb", "#e7beff"],
  熔金石: ["#611025", "#ff7825", "#fff7b8", "#ffdb8a"],
  翡翠绿: ["#032945", "#13c687", "#e4ffc6", "#94ffe1"],
};
export function fresh() {
  return {
    shape: {
      seed: 37499,
      height: 2.8,
      radius: 0.48,
      sides: 6,
      point: 29,
      blunt: 4,
      foot: 81,
      lean: 14,
      irregular: 24,
    },
    material: {
      clear: 16,
      roughness: 0.21,
      metalness: 0.1,
      glow: 0.43,
      contrast: 61,
      rim: 42,
    },
    color: palette("冰海蓝"),
    cluster: {
      seed: 50269,
      count: 14,
      base: 0.68,
      crown: 2.05,
      variation: 41,
      falloff: 36,
      scatter: 42,
      flatten: 68,
      rise: 0.12,
    },
    camera: {
      rotation: 16,
      pitch: 9,
      zoom: 1,
      light: 68,
      hue: "#c0ebff",
      dark: "#071323",
    },
  };
}
export function palette(k) {
  const [root, body, tip, edge] = palettes[k];
  return { root, body, tip, edge };
}
export function readGem(data) {
  const out = {};
  for (const [g, [, , fields]] of Object.entries(groups)) {
    out[g] = {};
    for (const [k, [label, min, max, step]] of Object.entries(fields)) {
      const v = data?.[g]?.[k];
      if (
        min == null
          ? typeof v !== "string" || !/^#[a-f0-9]{6}$/i.test(v)
          : !Number.isFinite(v) ||
            v < min ||
            v > max ||
            (step === 1 && !Number.isInteger(v))
      )
        throw Error("晶体参数无效 · " + label);
      out[g][k] = v;
    }
  }
  return out;
}
export function gemAsset(name, data, cluster) {
  const gem = readGem(data);
  const rock = defaults("slate");
  return { name, rock, shape: null, gem, cluster };
}
export function crystalGeometry(o) {
  const { shape: s, cluster: c, color, material } = o.gem;
  const rand = random(c.seed),
    pos = [],
    rgb = [],
    ids = [];
  const n = o.cluster ? c.count : 1;
  const col = (k) => new T.Color(color[k]);
  for (let i = 0; i < n; i++) {
    const noise = random(s.seed + i * 7919);
    const t = Math.sqrt(i / Math.max(1, n - 1)),
      a = i * 2.399963 + (rand() - 0.5) * c.scatter * 0.014;
    const x = Math.cos(a) * t,
      z = Math.sin(a) * t * c.flatten * 0.01;
    const scale = i === 0 ? 1 : 1 - c.variation * 0.01 * rand();
    const h = s.height * scale * (1 - t * c.falloff * 0.01),
      r = s.radius * scale;
    const offset = i ? (rand() - 0.5) * c.scatter * 0.012 : 0;
    const origin = new T.Vector3(
      x * c.base,
      o.cluster ? (1 - t) * c.rise : 0,
      z * c.base,
    );
    const span = c.crown - c.base;
    const axis = new T.Vector3(x * span + offset, h, z * span);
    const rot = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      axis.clone().normalize(),
    );
    const phase = i ? rand() * Math.PI : 0.17;
    const ring = Array.from({ length: s.sides }, (_, j) => {
      const theta = phase + (2 * Math.PI * j) / s.sides;
      const radius = r * (1 + (noise() - 0.5) * s.irregular * 0.004);
      return [
        Math.cos(theta) * radius,
        Math.sin(theta) * radius,
        (noise() - 0.5) * s.irregular * 0.005,
      ];
    });
    const layers = [
      [0, s.foot * 0.01, "root"],
      [(1 - s.point * 0.01) * 0.29, 0.95, "body"],
      [1 - s.point * 0.01, 1, "body"],
      [1, s.blunt * 0.01, "tip"],
    ];
    const rings = layers.map(([y, w, key], k) =>
      ring.map(([u, v, jitter]) => {
        const b = k === 2 ? Math.min(y, 1 - y) * jitter : 0;
        const p = new T.Vector3(
          u * w + (k === 3 ? r * s.lean * 0.01 : 0),
          (y + b) * axis.length(),
          v * w,
        )
          .applyQuaternion(rot)
          .add(origin);
        const tint = col(key);
        if (k === 1) tint.lerp(col("root"), 0.52);
        if (k === 2) tint.lerp(col("tip"), 0.13);
        return [p, tint];
      }),
    );
    function tri(a, b, d, lum) {
      for (const [p, tint] of [a, b, d]) {
        pos.push(...p.toArray());
        rgb.push(...tint.clone().multiplyScalar(lum).toArray());
        ids.push(i);
      }
    }
    for (let j = 0; j < s.sides; j++) {
      const next = (j + 1) % s.sides;
      const light = 1 + (noise() - 0.55) * material.contrast * 0.016;
      for (let k = 0; k < 3; k++) {
        const A = rings[k],
          B = rings[k + 1],
          lum = k === 2 ? light * (0.64 + noise() * 0.78) : light;
        tri(A[j], B[j], A[next], lum);
        if (k !== 2 || s.blunt) tri(A[next], B[j], B[next], lum);
      }
      if (j > 0 && next) {
        tri(rings[0][0], rings[0][j], rings[0][next], 0.7);
        if (s.blunt) tri(rings[3][0], rings[3][next], rings[3][j], 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  for (const [key, data, size] of [
    ["position", pos, 3],
    ["rockP", rgb, 3],
    ["shade", ids, 1],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(data, size));
  g.userData.crystal = true;
  g.computeVertexNormals();
  g.center();
  g.computeBoundingBox();
  return g;
}
export function crystalMaterial({ material: m, color }) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: m.roughness,
    metalness: m.metalness,
    flatShading: true,
    transparent: m.clear > 0,
    opacity: 1 - m.clear * 0.01,
    depthWrite: !m.clear,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.edgeGlow = {
      value: new T.Color(color.edge).multiplyScalar(m.rim * 0.025),
    };
    shader.uniforms.innerGlow = { value: m.glow };
    shader.fragmentShader =
      "uniform vec3 edgeGlow;uniform float innerGlow;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 outgoingLight+=diffuseColor.rgb*innerGlow+edgeGlow*pow(max(0.0,1.0-abs(normal.z)),2.5);
 #include <opaque_fragment>`,
      );
  };
  return mat;
}
