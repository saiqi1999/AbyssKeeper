import * as T from "three";
import { random, stoneGeometry } from "./stone.js";
export function strata(r) {
  const rand = random(r.seed),
    rows = [],
    pos = [],
    tex = [],
    shade = [],
    roof = r.form === 6;
  const a = rand() * 6,
    rough = r.rough / 100;
  const n = Math.max(r.count, Math.ceil(r.width * 0.7));
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = t - 0.5,
      groove = rand() - 0.5;
    const wave =
      0.13 * Math.sin(t * 10 + a) + 0.065 * Math.sin(t * 25) + 0.11 * groove;
    const lip =
      0.32 +
      rough *
        (wave -
          (roof ? 0.29 * Math.pow(Math.max(0, Math.sin(t * 32 + a)), 8) : 0)) +
      r.lean * 0.008 * x;
    const strip = [];
    function push(y, z) {
      strip.push([x, roof ? -y : y, z]);
    }
    push(-0.5, -0.45);
    push(lip - 0.055, -0.48);
    push(lip, -0.12);
    push(lip - 0.015 + groove * 0.05, 0.17);
    push(lip - 0.09, 0.34 + rough * groove * 0.15);
    for (let j = 0; j < r.levels; j++) {
      let f = (j + 1) / r.levels;
      push(
        (lip - 0.09) * (1 - f) - 0.5 * f,
        0.4 -
          r.taper * 0.002 * f +
          rough * (groove * 0.22 + 0.12 * (rand() - 0.5)),
      );
    }
    rows.push(strip);
  }
  function face(A, B, C) {
    const tint = rand() * 1.6 - 0.8;
    for (let [x, y, z] of roof ? [C, B, A] : [A, B, C]) {
      pos.push(x, y, z);
      tex.push(x * Math.max(1, r.width / 5), y, z);
      shade.push(tint);
    }
  }
  for (let i = 0; i < n; i++) {
    const A = rows[i],
      B = rows[i + 1];
    for (let j = 0; j < A.length; j++) {
      const k = (j + 1) % A.length;
      face(A[j], A[k], B[k]);
      face(A[j], B[k], B[j]);
      if (i === 0) face([-0.5, -0.12 * (roof ? -1 : 1), -0.1], A[k], A[j]);
      if (i === n - 1) face([0.5, -0.12 * (roof ? -1 : 1), -0.1], B[j], B[k]);
    }
  }
  const g = new T.BufferGeometry();
  for (let [name, data, size] of [
    ["position", pos, 3],
    ["rockP", tex, 3],
    ["shade", shade, 1],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(data, size));
  return fitGeo(g, r);
}
function fitGeo(g, r) {
  g.computeBoundingBox();
  let center = g.boundingBox.getCenter(new T.Vector3()),
    span = g.boundingBox.getSize(new T.Vector3());
  g.translate(-center.x, -center.y, -center.z);
  g.scale(r.width / span.x, r.height / span.y, r.depth / span.z);
  g.computeVertexNormals();
  return g;
}
export function boulder(r) {
  const g = stoneGeometry({
    ...r,
    facets: r.count + r.levels,
    angularity: r.taper * 0.01,
    fracture: r.rough * 0.01,
  });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / r.height;
    const k = r.form === 9 ? 1 - 0.82 * y : 1;
    p.setXYZ(
      i,
      p.getX(i) * k + r.lean * 0.007 * y * r.width,
      p.getY(i),
      p.getZ(i) * k,
    );
  }
  return fitGeo(g, r);
}
