import { random } from "./stone.js";

export const caveGroups = {
  room: [
    "地形",
    "洞室与地面",
    {
      seed: ["洞穴种子", 1, 99999, 1],
      width: ["洞室宽度", 8, 30, 0.5, "m"],
      height: ["净高", 4, 14, 0.5, "m"],
      flat: ["地面平坦度", 0, 100, 1, "%"],
      density: ["石子密度", 0, 100, 1, "%"],
      teeth: ["钟乳石", 0, 100, 1, "%"],
    },
  ],
  paths: [
    "连通",
    "四向通道",
    {
      up: ["上方竖井", true],
      down: ["下方深渊", true],
      left: ["左侧通道", true],
      right: ["右侧通道", true],
      gap: ["竖井宽度", 1.5, 5, 0.1, "m"],
      opening: ["通道高度", 1.5, 3.5, 0.1, "m"],
      bridge: ["跨井木桥", true],
    },
  ],
  lamp: [
    "矿灯",
    "单点光源 · 可拖动",
    {
      hue: ["灯光颜色"],
      power: ["光源强度", 0, 90, 0.5],
      radius: ["照射范围", 2, 24, 0.5, "m"],
      x: ["左右位置", -45, 45, 1, "%"],
      y: ["悬挂高度", 8, 90, 1, "%"],
      z: ["前后位置", -1, 3, 0.05, "m"],
      halo: ["光晕", 0, 100, 1, "%"],
      fog: ["洞深雾量", 0, 100, 1, "%"],
    },
  ],
  view: [
    "取景",
    "水平正交视角",
    {
      zoom: ["放大倍率", 0.65, 2.2, 0.01, "×"],
      x: ["水平平移", -10, 10, 0.1, "m"],
      y: ["垂直平移", -6, 6, 0.1, "m"],
    },
  ],
};
export const caveDefaults = () => ({
  room: { seed: 7316, width: 16, height: 7, flat: 72, density: 52, teeth: 62 },
  paths: {
    up: true,
    down: true,
    left: true,
    right: false,
    gap: 3.4,
    opening: 2.6,
    bridge: true,
  },
  lamp: {
    hue: "#ff984a",
    power: 30,
    radius: 13,
    x: -19,
    y: 37,
    z: 1.25,
    halo: 66,
    fog: 50,
  },
  view: { zoom: 1, x: 0, y: 0 },
});
export function readCave(input) {
  const d = caveDefaults();
  for (const [g, [, , fields]] of Object.entries(caveGroups)) {
    for (const [k, [name, min, max, step]] of Object.entries(fields)) {
      const v = input?.[g]?.[k];
      if (
        !(min === true
          ? typeof v === "boolean"
          : min === undefined
            ? typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)
            : Number.isFinite(v) &&
              v >= min &&
              v <= max &&
              Math.abs((v - min) / step - Math.round((v - min) / step)) < 1e-4)
      )
        throw Error("无效设置 · " + name);
      d[g][k] = v;
    }
  }
  return d;
}
export function frame({ room, view }, aspect) {
  const h = Math.max(room.height + 4, (room.width + 4) / aspect) / view.zoom;
  return { h, w: h * aspect, x: view.x, y: room.height * 0.5 + view.y };
}
export function lantern({ room, lamp }) {
  return [(room.width * lamp.x) / 100, (room.height * lamp.y) / 100, lamp.z];
}
export function profile({ room: r, paths: p }) {
  const a = r.seed * 0.004,
    edge = r.width / 2;
  const floor = (x) =>
    (1 - r.flat * 0.01) *
    Math.min(1, r.height / 6) *
    (0.63 * Math.sin(x * 1.29 + a) +
      0.28 * Math.sin(x * 3.25 - a) +
      0.44 * Math.cos(x * 0.55 + a));
  const roof = (x) => {
    const open = x < 0 ? p.left : p.right;
    const shoulder = open
      ? floor(Math.sign(x) * edge) + p.opening + 0.55
      : 2.55;
    return Math.max(
      shoulder,
      r.height -
        1.32 * Math.pow(Math.abs(x) / edge, 3) +
        0.25 * Math.sin(x * 0.87 + a) +
        0.17 * Math.cos(x * 2.2 - a),
    );
  };
  const segments = (open) =>
    open
      ? [
          [-edge, -p.gap / 2],
          [p.gap / 2, edge],
        ]
      : [[-edge, edge]];
  return { floor, roof, base: segments(p.down), ceiling: segments(p.up) };
}

// Independent random streams keep the architecture fixed while dressing it.
export function layout(c) {
  const { room: r, paths: p } = c,
    W = r.width / 2,
    H = r.height,
    gap = p.gap / 2;
  const { floor, roof, base, ceiling } = profile(c);
  const out = [];
  function add(kind, x, y, z, w, h, d, roll = 0, yaw = 0, tone = 1) {
    out.push({ kind, x, y, z, w, h, d, roll, yaw, tone });
  }
  const rock = (...args) => add("rock", ...args);
  let rnd = random(r.seed);
  const between = (lo, hi) => lo + (hi - lo) * rnd();
  function chunks(start, end, min, max, callback) {
    const n = Math.max(1, Math.round((end - start) / between(min, max)));
    let a = start;
    for (let j = 0; j < n; j++) {
      const b =
        j === n - 1
          ? end
          : start + ((end - start) * (j + between(0.72, 1.28))) / n;
      callback((a + b) * 0.5, b - a);
      a = b;
    }
  }
  // Layered silhouettes at different depths leave a shaft of mist in the middle.
  for (let layer = 0; layer < 3; layer++) {
    for (const side of [-1, 1]) {
      const z = -15 + layer * 4;
      for (let i = 0; i < 13; i++) {
        const x =
          side * (0.7 + i * 0.105 * W + 0.35 * layer + between(-0.35, 0.35));
        const height =
          H *
          (0.16 +
            Math.pow(Math.abs(x) / W, 1.45) * 0.95 +
            between(-0.18, 0.32));
        add(
          "far",
          x,
          height - 6,
          z + between(-0.4, 0.4),
          between(0.8, 3),
          12,
          2,
          between(-0.18, 0.18),
          rnd(),
          layer,
        );
        if (i > 2)
          add(
            "far",
            x,
            H + 4 - between(0.1, 3),
            z,
            between(0.4, 2),
            8,
            2,
            between(-0.12, 0.12),
            rnd(),
            layer,
          );
      }
    }
  }
  // The dark mass extends beyond the frame. Only the exposed lip carries veins.
  for (const [dir, spans, surface] of [
    [-1, base, floor],
    [1, ceiling, roof],
  ]) {
    for (const [from, to] of spans) {
      const mid = (from + to) / 2;
      add("core", mid, (dir > 0 ? H : 0) + dir * 15.75, -1, to - from, 30, 3);
      for (let row = 0; row < 3; row++) {
        chunks(from, to, 1.15, 2.45, (x, w) => {
          const h = between(1.1, 1.65);
          const y = surface(x) + dir * (h * 0.42 + row * 0.94);
          rock(
            x,
            y,
            0.1 + row * 0.45,
            w * 1.36,
            h,
            between(2.2, 3.4),
            between(-0.13, 0.13),
            between(-0.22, 0.22),
            [1, 0.55, 0.24][row],
          );
        });
      }
      // A thinner set of broken ledges, inset into the facing strata.
      chunks(from, to, 0.5, 1.35, (x, w) => {
        rock(
          x,
          surface(x) + dir * 0.32,
          1.04,
          w * 1.34,
          between(0.37, 0.67),
          between(0.56, 1.05),
          between(-0.12, 0.12),
          rnd() * 0.26,
          0.92,
        );
      });
    }
  }
  for (const side of [-1, 1]) {
    const sideOpen = side < 0 ? p.left : p.right;
    const foot = floor(side * W),
      lo = sideOpen ? foot + p.opening : foot - 0.5;
    const high = H + 14;
    add("core", side * (W + 17), 0.5 * (lo + high), -0.6, 34, high - lo, 2.6);
    add("core", side * (W + 17), foot - 14, 0, 34, 28, 2.4);
    for (let row = 0; row < 2; row++) {
      chunks(lo, H + 2, 0.94, 1.64, (y, h) =>
        rock(
          side * (W + row * 0.98 + 0.16),
          y,
          0.45 + row * 0.5,
          between(1.28, 2.25),
          h * 1.32,
          2.6,
          between(-0.21, 0.21),
          rnd() * 0.44,
          0.87 - row * 0.38,
        ),
      );
    }
    if (sideOpen) {
      for (let j = 0; j < 11; j++) {
        const x = side * (W + 0.5 + j * 1.4);
        for (const q of [-1, 1])
          rock(
            x,
            foot + (q === 1 ? p.opening : 0) + q * 0.6,
            0.6,
            2.22,
            1.35,
            2.7,
            between(-0.12, 0.12),
            rnd() * 0.3,
            0.85,
          );
      }
    }
  }
  for (const [dir, open] of [
    [1, p.up],
    [-1, p.down],
  ])
    if (open) {
      for (const side of [-1, 1]) {
        const y0 = dir > 0 ? roof(gap * side) : floor(gap * side);
        for (let j = 0; j < 11; j++) {
          rock(
            side * (gap + 0.73),
            y0 + dir * (1.18 + j * 1.57),
            0.45,
            between(1.38, 1.94),
            2.22,
            2.3,
            between(-0.13, 0.13),
            rnd() * 0.25,
            0.82,
          );
        }
      }
    }
  rnd = random(r.seed + 83);
  for (const [from, to] of ceiling) {
    for (let i = 0; i < Math.round(r.teeth * 0.038 * (to - from)); i++) {
      const x = between(from, to),
        raw = between(0.15, 1.64) * H ** 0.25 * 0.61;
      const sideOpen = x < 0 ? p.left : p.right;
      const clearance = sideOpen && Math.abs(x) > W - 1.3 ? p.opening : 1.45;
      const h = Math.min(raw, Math.max(0.12, roof(x) - floor(x) - clearance));
      add(
        "tooth",
        x,
        roof(x) - h * 0.29,
        -0.4 + between(-0.65, 0.95),
        h * between(0.27, 0.66),
        h,
        h * 0.68,
        between(-0.14, 0.14),
        rnd() * 3,
        between(0.6, 1),
      );
    }
  }
  rnd = random(r.seed + 1107);
  for (const [from, to] of base) {
    for (let j = 0; j < Math.round((to - from) * r.density * 0.098); j++) {
      const x = between(from + 0.15, to - 0.15),
        s = 0.045 + rnd() ** 3 * 0.31;
      add(
        "pebble",
        x,
        floor(x) + s * 0.48 + 0.06,
        between(0.02, 1.12),
        s * between(1, 2),
        s,
        s,
        between(-0.24, 0.24),
        rnd() * 2.8,
        between(0.86, 1.27),
      );
    }
  }
  rnd = random(r.seed + 121);
  if (p.down && p.bridge) {
    const a = gap + 0.32,
      L = floor(-a) + 0.08,
      R = floor(a) + 0.08;
    const y = (t) => L * (1 - t) + R * t - 1.08 * t * (1 - t);
    const n = Math.ceil((2 * a) / 0.25);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      add(
        "wood",
        a * (2 * t - 1),
        y(t),
        0.15,
        ((2 * a) / n) * 0.96,
        0.13,
        1.03,
        Math.atan((R - L - 1.08 * (1 - 2 * t)) / (2 * a)),
        0,
        between(0.68, 1.22),
      );
    }
    for (const j of [0, 1]) {
      const x = (j * 2 - 1) * a;
      add("wood", x, y(j) + 0.38, 0.66, 0.14, 1.32, 0.14);
      add("iron", x, y(j) + 0.88, 0.66, 0.17, 0.11, 0.17);
    }
    for (let j = 0; j < n; j++)
      for (const top of [0, 1]) {
        const t = (j + 0.5) / n;
        const sag = top ? 0.55 : 0;
        const slope = (R - L - (1.08 + sag) * (1 - 2 * t)) / (2 * a);
        add(
          "rope",
          (2 * t - 1) * a,
          y(t) + (top ? 0.87 : -0.08) - sag * t * (1 - t),
          0.67,
          ((2 * a) / n) * Math.hypot(1, slope) * 1.1,
          0.046,
          0.055,
          Math.atan(slope),
        );
        if (top && j % 3 === 1)
          add(
            "rope",
            (2 * t - 1) * a,
            y(t) + 0.36,
            0.66,
            0.031,
            0.84 - sag * t * (1 - t),
            0.031,
          );
      }
  }
  return out;
}
