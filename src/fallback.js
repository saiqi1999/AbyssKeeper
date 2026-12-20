// Software preview for WebViews without WebGL 2. Project the same meshes into
// a small depth buffer. Lighting is approximate and has no shadow maps.
import * as T from "three";
import { sky, glow, rockKit, partTransform, palette } from "./chamber.js";
import { frame, layout, lantern } from "./layout.js";
import { stoneGeometry } from "./stone.js";

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const box = new T.BoxGeometry().toNonIndexed(),
  far = new T.DodecahedronGeometry(0.64);
const sat = (x) => Math.min(Math.max(x, 0), 1);
export function fallback(canvas) {
  const ctx = canvas.getContext("2d");
  let prev = "",
    kit = [],
    single,
    landKey = "",
    parts = [],
    buffer;
  return (r, mode, wire, c) => {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(1.5, 1200 / width, 880 / height);
    const W = Math.round(width * scale),
      H = Math.round(height * scale);
    if (canvas.width !== W || canvas.height !== H || !buffer) {
      canvas.width = W;
      canvas.height = H;
      buffer = new Float32Array(W * H);
    }
    const h = Math.max(4.82, (5.75 * H) / W) / r.camera.zoom;
    const view = c
      ? frame(c, W / H)
      : { w: (h * W) / H, h, x: r.camera.x, y: 1.02 + r.camera.y };
    const zoom = H / view.h,
      ox = W / 2 - view.x * zoom,
      oy = H / 2 + view.y * zoom;
    const s = r.shape,
      m = r.material,
      l = r.light;
    const stamp = JSON.stringify({ ...s, rotation: 0 });
    if (prev !== stamp) {
      for (const g of kit) g.dispose();
      single?.dispose();
      kit = rockKit(s);
      single = stoneGeometry(s);
      prev = stamp;
    }
    const key = c ? JSON.stringify([c.room, c.paths]) : "";
    if (landKey !== key) {
      parts = c ? layout(c) : [];
      landKey = key;
    }
    if (c) sky(ctx, W, H, c, r);
    else {
      ctx.fillStyle = mode === "plain" ? "#202733" : "#101a27";
      ctx.fillRect(0, 0, W, H);
      if (mode === "cave") {
        const g = ctx.createRadialGradient(
          W * 0.72,
          H * 0.36,
          0,
          W * 0.55,
          H * 0.42,
          W * 0.62,
        );
        g.addColorStop(0, "#38536a");
        g.addColorStop(1, "#10131c");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = "#252630";
      ctx.fillRect(0, oy, W, H);
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.ellipse(ox, oy, s.width * zoom * 0.54, zoom * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    buffer.fill(-1e4);
    const image = ctx.getImageData(0, 0, W, H),
      data = image.data;
    const loc = c ? lantern(c) : [-2.55, 1.1, 1.45],
      light = rgb(c ? c.lamp.hue : l.torch);
    const body = rgb(r.color.body),
      top = rgb(r.color.upper),
      bottom = rgb(r.color.lower),
      mineral = rgb(r.color.mineral);
    const keyRGB = rgb(l.key),
      exposure = Math.sqrt(r.camera.exposure);
    const sun = new T.Vector3().setFromSphericalCoords(
      1,
      ((90 - l.elevation) * Math.PI) / 180,
      (l.azimuth * Math.PI) / 180,
    );
    const mat = new T.Matrix4(),
      rot = new T.Euler(),
      size = new T.Vector3(),
      q = new T.Quaternion(),
      position = new T.Vector3();
    const A = new T.Vector3(),
      B = new T.Vector3(),
      C = new T.Vector3(),
      D = new T.Vector3(),
      E = new T.Vector3(),
      N = new T.Vector3();
    function plot(part, i) {
      const {
        stone,
        type,
        yaw,
        width: w,
        depth: d,
      } = partTransform(part, s, i);
      const { kind, x, y, z, h, roll, tone } = part;
      if (
        c &&
        (Math.abs(x - view.x) > view.w / 2 + w + d ||
          Math.abs(y - view.y) > view.h / 2 + h + w)
      )
        return;
      const geo = !c ? single : stone ? kit[type] : kind === "far" ? far : box;
      mat.compose(
        position.set(x, y, z),
        q.setFromEuler(rot.set(0, yaw, roll, "ZXY")),
        size.set(c ? w : 1, h, c ? d : 1),
      );
      const { position: p, shade, rockP } = geo.attributes;
      const paint = stone
        ? body
        : rgb(kind === "far" ? palette.far[tone] : palette[kind]);
      const opaque = kind === "far" || kind === "core";
      for (let j = 0; j < p.count; j += 3) {
        A.fromBufferAttribute(p, j).applyMatrix4(mat);
        B.fromBufferAttribute(p, j + 1).applyMatrix4(mat);
        C.fromBufferAttribute(p, j + 2).applyMatrix4(mat);
        D.subVectors(B, A);
        E.subVectors(C, A);
        N.crossVectors(D, E);
        if (N.z < 1e-9) continue;
        const inv = 1 / N.z;
        N.normalize();
        const left = Math.max(
            0,
            Math.ceil(ox + zoom * Math.min(A.x, B.x, C.x)),
          ),
          right = Math.min(
            W - 1,
            Math.floor(ox + zoom * Math.max(A.x, B.x, C.x)),
          );
        const low = Math.max(0, Math.ceil(oy - zoom * Math.max(A.y, B.y, C.y))),
          high = Math.min(
            H - 1,
            Math.floor(oy - zoom * Math.min(A.y, B.y, C.y)),
          );
        if (low > high || right < left) continue;
        const tint = stone
          ? Math.sqrt(Math.max(0.01, 1 + shade.getX(j) * r.color.variation)) *
            Math.sqrt(tone)
          : 1;
        const direct = c
          ? 0
          : Math.sqrt(Math.max(0, N.dot(sun)) * l.power) * 0.68;
        const ambient = (0.44 + 0.18 * N.y + 0.08 * N.x) * Math.sqrt(l.ambient);
        const fog = c ? sat((-A.z - 1) * c.lamp.fog * 0.00073) : 0;
        for (let py = low; py <= high; py++) {
          const yy = (oy - py) / zoom - A.y;
          for (let px = left; px <= right; px++) {
            const xx = (px - ox) / zoom - A.x;
            const u = (xx * E.y - yy * E.x) * inv,
              v = (yy * D.x - xx * D.y) * inv;
            if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
            const k = py * W + px,
              idx = k * 4;
            const zz = A.z + D.z * u + E.z * v;
            if (zz <= buffer[k]) continue;
            buffer[k] = zz;
            if (opaque) {
              for (let n = 0; n < 3; n++)
                data[idx + n] = paint[n] * (1 - fog) + [55, 90, 109][n] * fog;
              continue;
            }
            const dx = loc[0] - xx - A.x,
              dy = loc[1] - yy - A.y,
              dz = loc[2] - zz;
            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz + 0.015);
            const angle = sat((N.x * dx + N.y * dy + N.z * dz) / dist);
            const fade = sat(1 - (dist / (c ? c.lamp.radius : 9)) ** 4);
            const power =
              (Math.sqrt(
                (c ? c.lamp.power * 3.8 : l.fire) * (0.012 + angle) * 0.36,
              ) *
                fade) /
              dist;
            let ore = 0,
              lightness = 1,
              pale = 0,
              base = 1;
            if (stone) {
              const U = rockP.array;
              const at = (n) =>
                U[j * 3 + n] * (1 - u - v) +
                U[(j + 1) * 3 + n] * u +
                U[(j + 2) * 3 + n] * v;
              const X = at(0),
                Y = at(1),
                Z = at(2);
              const hash = Math.sin(
                Math.floor(m.pixels * X) * 14.9 +
                  Math.floor(m.pixels * Y) * 31.7 +
                  Math.floor(Z * m.pixels) * 5.1 +
                  s.seed,
              );
              const band =
                Y -
                0.42 * X +
                0.21 * Z +
                0.04 * Math.sin(14 * X + s.seed) +
                0.023 * Math.sin(25 * Z + 32 * X);
              ore =
                m.vein *
                sat(
                  1 -
                    Math.min(
                      Math.abs(band - 0.045),
                      Math.abs(band + 0.235) * 1.7,
                    ) /
                      (0.008 + 0.028 * m.vein),
                ) *
                (1.5 + hash * 0.55);
              lightness =
                tint * (1 + hash * (m.grain * 0.11 + m.relief * 0.035));
              pale = sat((Y - 0.13) * 2) * 0.64;
              base = sat((Y + 0.5) * 1.52);
            }
            const gloss = (1 - m.roughness) * Math.pow(angle, 8) * 0.22;
            for (let n = 0; n < 3; n++) {
              const a = stone
                ? (1 - pale) * (bottom[n] * (1 - base) + body[n] * base) +
                  pale * top[n]
                : paint[n];
              const lit =
                ambient + (direct * keyRGB[n]) / 220 + (power * light[n]) / 210;
              let final =
                (lightness * a * (1 - 0.3 * m.metalness) * lit +
                  mineral[n] * ore * (m.glow + 0.54) +
                  gloss * light[n] * power) *
                exposure;
              if (wire && !c && Math.min(u, v, 1 - u - v) < 0.012)
                final = [236, 198, 136][n];
              data[idx + n] = final * (1 - fog) + [50, 85, 107][n] * fog;
            }
          }
        }
      }
    }
    if (c) parts.forEach(plot);
    else
      plot(
        {
          kind: "rock",
          x: 0,
          y: 0,
          z: 0,
          w: 1,
          h: 1,
          d: 1,
          roll: 0,
          yaw: 0,
          tone: 1,
        },
        0,
      );
    ctx.putImageData(image, 0, 0);
    if (c) {
      const x = ox + zoom * loc[0],
        y = oy - zoom * loc[1];
      ctx.fillStyle = "#171822";
      ctx.fillRect(x - 0.018 * zoom, 0, 0.036 * zoom, y);
      ctx.fillRect(x - 0.17 * zoom, y - 0.28 * zoom, 0.34 * zoom, 0.54 * zoom);
      ctx.fillStyle = c.lamp.power ? "#ffe9af" : "#302e29";
      ctx.fillRect(x - 0.11 * zoom, y - 0.18 * zoom, 0.22 * zoom, 0.34 * zoom);
      glow(ctx, x, y, zoom, c);
    }
    return [single.userData.planes, single.attributes.position.count / 3];
  };
}
