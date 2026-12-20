import * as T from "three";
import { random } from "./stone.js";

// Inner edge traced in screen space (percent), clockwise. The ledge at left
// and lower right shoulder frame the distant arches without a central shaft.
const outline = [
  [89, 50],
  [90, 57],
  [86, 59],
  [85, 65],
  [82, 71],
  [78, 73],
  [77, 78],
  [73, 81],
  [71, 86],
  [66, 87],
  [64, 91],
  [57, 92],
  [52, 90],
  [48, 88],
  [46, 84],
  [42, 84],
  [42, 80],
  [38, 80],
  [38, 76],
  [34, 76],
  [34, 72],
  [29, 72],
  [23, 72],
  [18, 72],
  [16, 69],
  [12, 68],
  [11, 63],
  [8, 62],
  [9, 54],
  [12, 50],
  [12, 44],
  [16, 39],
  [17, 31],
  [20, 29],
  [21, 22],
  [25, 18],
  [31, 15],
  [35, 18],
  [40, 18],
  [43, 21],
  [47, 19],
  [51, 13],
  [57, 9],
  [63, 8],
  [68, 10],
  [72, 8],
  [77, 12],
  [79, 16],
  [82, 18],
  [83, 25],
  [86, 29],
  [86, 35],
  [88, 37],
  [88, 44],
];
export function hall(r) {
  const rand = random(r.seed),
    rough = r.rough / 100,
    w = r.width,
    h = r.height,
    d = r.depth;
  const spokes = [],
    pos = [],
    tex = [],
    shade = [];
  for (let i = 0; i < outline.length; i++) {
    const [a, b] = outline[i],
      [x, y] = outline[(i + 1) % outline.length];
    const n = Math.max(
      1,
      Math.ceil((Math.hypot(x - a, y - b) * r.count) / 150),
    );
    for (let k = 0; k < n; k++) {
      const t = k / n,
        u = (a + (x - a) * t) / 100 - 0.5,
        v = 0.5 - (b + (y - b) * t) / 100;
      const cut = 1 + (rand() - 0.5) * 0.075 * rough - (r.taper - 40) * 0.004;
      const ridge = rand() - 0.5;
      const strip = [];
      function add(s, z, jitter = 0) {
        const m = cut * s * (1 + (rand() - 0.5) * rough * jitter);
        const rise = Math.max(0, s - 1) * cut;
        const vertical = Math.min(1, Math.max(0, (Math.abs(v) - 0.11) * 8));
        const xx = u * (m - rise * 0.76 * vertical) + v * r.lean * 0.005 * m;
        const yy = v * m + Math.sign(v) * 0.14 * vertical * rise;
        strip.push([xx * w, yy * h, z * d]);
      }
      add(1.15, -0.5);
      add(1.03, -0.33);
      add(1, -0.1 + 0.13 * rough * ridge);
      add(1.025, 0.12 + 0.19 * rough * ridge, 0.025);
      add(1.09, 0.29 + 0.22 * rough * ridge, 0.05);
      for (let j = 0; j < r.levels; j++) {
        const a = j / r.levels;
        add(
          1.19 + 1.22 * a ** 1.35,
          0.31 + 0.17 * a + rough * (0.22 * ridge + (rand() - 0.5) * 0.115),
          0.045,
        );
      }
      add(12, 0.4);
      add(12, -0.5);
      spokes.push(strip);
    }
  }
  function face(a, b, c, j) {
    const tint = (rand() - 0.5) * 1.25 - (Math.max(0, j - 4) / r.levels) * 3;
    for (let p of [a, b, c]) {
      const [x, y, z] = p;
      pos.push(...p);
      tex.push((x / w) * 2, y / h, (z / d) * 0.48);
      shade.push(tint);
    }
  }
  for (let i = 0; i < spokes.length; i++) {
    const A = spokes[i],
      B = spokes[(i + 1) % spokes.length];
    for (let j = 0; j < A.length; j++) {
      const k = (j + 1) % A.length;
      face(A[j], B[j], B[k], j);
      face(A[j], B[k], A[k], j);
    }
  }
  const geo = new T.BufferGeometry();
  for (let [name, array, size] of [
    ["position", pos, 3],
    ["rockP", tex, 3],
    ["shade", shade, 1],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(array, size));
  geo.computeVertexNormals();
  return geo;
}
