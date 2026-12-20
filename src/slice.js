import * as T from "three";

// Intersect the mesh in local coordinates, keeping the original mineral
// coordinates at every cut edge. X/Y translation never invalidates this mesh.
export function slice(source, world, z) {
  const m = world.clone();
  m.elements[12] = m.elements[13] = 0;
  const p = source.attributes.position,
    uv = source.attributes.rockP,
    shade = source.attributes.shade;
  const e = m.elements;
  const dist = new Float64Array(p.count);
  let outside = 0;
  for (let i = 0; i < p.count; i++) {
    const d =
      p.getX(i) * e[2] + p.getY(i) * e[6] + p.getZ(i) * e[10] + e[14] - z;
    dist[i] = d;
    if (d > 0) outside++;
  }
  if (!outside) return source;
  const pos = [],
    tex = [],
    tones = [],
    parts = new Map();
  const point = (i) => new T.Vector3().fromBufferAttribute(p, i);
  const coord = (i) => new T.Vector3().fromBufferAttribute(uv, i);
  for (let i = 0; i < p.count; i += 3) {
    const poly = [],
      edge = [];
    for (let j = 0; j < 3; j++) {
      const a = i + j,
        b = i + ((j + 1) % 3);
      if (dist[a] <= 0) poly.push([point(a), coord(a)]);
      if (dist[a] > 0 === dist[b] > 0) continue;
      // Always interpolate from the retained side, even on reversed shared edges.
      const [u, v] = dist[a] <= 0 ? [a, b] : [b, a],
        t = dist[u] / (dist[u] - dist[v]);
      const q = point(u).lerp(point(v), t);
      poly.push([q, coord(u).lerp(coord(v), t)]);
      edge.push(q.clone().applyMatrix4(m));
    }
    if (edge.length === 2 && edge[0].y !== edge[1].y) {
      const part = source.userData.crystal ? shade.getX(i) : 0;
      if (!parts.has(part)) parts.set(part, []);
      parts.get(part).push(edge.sort((a, b) => a.y - b.y));
    }
    for (let j = 2; j < poly.length; j++)
      for (let [q, st] of [poly[0], poly[j - 1], poly[j]]) {
        pos.push(q.x, q.y, q.z);
        tex.push(st.x, st.y, st.z);
        tones.push(shade.getX(i));
      }
  }
  const capStart = tones.length;
  // Even-odd scan conversion into trapezoids preserves holes and disjoint islands.
  for (const segments of parts.values()) {
    const inv = m.clone().invert(),
      levels = [...new Set(segments.flat().map((p) => p.y))].sort(
        (a, b) => a - b,
      );
    const at = ([a, b], y) => a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
    const events = segments.sort((a, b) => a[0].y - b[0].y);
    let active = [],
      cursor = 0;
    function tri(a, b, c) {
      if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) <= 1e-14)
        return;
      for (const q of [a, b, c]) {
        const v = q.clone().applyMatrix4(inv);
        pos.push(v.x, v.y, v.z);
        tex.push(0, 0, 0);
        tones.push(0);
      }
    }
    for (let i = 1; i < levels.length; i++) {
      const low = levels[i - 1],
        high = levels[i],
        mid = (low + high) / 2;
      active = active.filter((s) => s[1].y > low);
      while (cursor < events.length && events[cursor][0].y <= low)
        active.push(events[cursor++]);
      active.sort((a, b) => at(a, mid) - at(b, mid));
      for (let j = 1; j < active.length; j += 2) {
        const v = (index, y) => new T.Vector3(at(active[index], y), y, z);
        const a = v(j - 1, low),
          b = v(j, low),
          c = v(j, high),
          d = v(j - 1, high);
        tri(a, b, c);
        tri(a, c, d);
      }
    }
  }
  const g = new T.BufferGeometry();
  for (const [key, data, n] of [
    ["position", pos, 3],
    ["rockP", tex, 3],
    ["shade", tones, 1],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(data, n));
  g.computeVertexNormals();
  g.userData.capStart = capStart;
  g.addGroup(0, capStart, 0);
  g.addGroup(capStart, tones.length - capStart, 1);
  return g;
}
