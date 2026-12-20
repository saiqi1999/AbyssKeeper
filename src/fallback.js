import { visibleGeometry, matrix } from "./assembly.js";
// Software preview for WebViews without WebGL 2. Project the same meshes into
// a small depth buffer. Lighting is approximate and has no shadow maps.
import * as T from "three";
import { sky } from "./chamber.js";
import { frame, surface } from "./layout.js";
import { stoneGeometry } from "./stone.js";

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const sat = (x) => Math.min(Math.max(x, 0), 1);
export function fallback(canvas) {
  const ctx = canvas.getContext("2d");
  let prev = "",
    geoC,
    single,
    landKey = "",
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
      l = r.light;
    const stamp = JSON.stringify({ ...s, rotation: 0 });
    if (prev !== stamp) {
      single?.dispose();

      single = stoneGeometry(s);
      prev = stamp;
    }
    const key = c && !c.items ? JSON.stringify(c.room) : "";
    if (landKey !== key) {
      geoC?.dispose();
      geoC = key ? surface(c.room) : null;
      landKey = key;
    }
    if(c?.transparent)ctx.clearRect(0,0,W,H);else if (c) sky(ctx, W, H, c, r);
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
    const sources = c
      ? c.lights.map((l) => ({ ...l, col: rgb(l.hue) }))
      : [
          {
            x: -2.55,
            y: 1.1,
            z: 1.45,
            power: l.fire,
            radius: 9,
            col: rgb(l.torch),
          },
        ];
    const keyRGB = rgb(l.key),
      exposure = Math.sqrt(r.camera.exposure * (c ? c.view.exposure : 1));
    const sun = new T.Vector3().setFromSphericalCoords(
      1,
      ((90 - l.elevation) * Math.PI) / 180,
      (l.azimuth * Math.PI) / 180,
    );
    const A = new T.Vector3(),
      B = new T.Vector3(),
      C = new T.Vector3(),
      D = new T.Vector3(),
      E = new T.Vector3(),
      N = new T.Vector3();
    function plot(o) {
      const gem = o?.gem,
        edge = gem && rgb(gem.color.edge);
      const rule = o ? o.rock : r,
        s = rule.shape,
        m = rule.material;
      const body = rgb(rule.color.body),
        top = rgb(rule.color.upper),
        bottom = rgb(rule.color.lower),
        mineral = rgb(rule.color.mineral);
      const geo = o ? visibleGeometry(o, c) : c ? geoC : single,
        mat = o
          ? matrix(o)
          : new T.Matrix4().makeRotationY(c ? 0 : (s.rotation * Math.PI) / 180);
      const { position: p, shade, rockP } = geo.attributes;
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
        const tint = Math.sqrt(
          Math.max(0.01, 1 + shade.getX(j) * rule.color.variation),
        );
        const direct = c
          ? 0
          : Math.sqrt(Math.max(0, N.dot(sun)) * l.power) * 0.68;
        const ambient =
          (0.44 + 0.18 * N.y + 0.08 * N.x) *
          Math.sqrt(l.ambient * (c ? c.view.ambient : 1));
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
            if (
              zz <= buffer[k] ||
              (gem?.material.clear === 100 && !(j >= geo.userData.capStart))
            )
              continue;
            buffer[k] = zz;if(c?.transparent)data[idx+3]=255;
            if (j >= geo.userData.capStart) {
              data[idx] = data[idx + 1] = data[idx + 2] = 0;
              continue;
            }
            let red = 0,
              green = 0,
              blue = 0,
              spec = 0;
            for (let li = 0; li < sources.length; li++) {
              const L = sources[li],
                dx = L.x - xx - A.x,
                dy = L.y - yy - A.y,
                dz = L.z - zz;
              const dist = Math.sqrt(dx * dx + dy * dy + dz * dz + 0.015);
              const angle = sat((N.x * dx + N.y * dy + N.z * dz) / dist);
              const q =
                (Math.sqrt(L.power * (c ? 0.55 : 0.36) * (0.012 + angle)) *
                  sat(1 - (dist / L.radius) ** 4)) /
                dist;
              red += q * L.col[0];
              green += q * L.col[1];
              blue += q * L.col[2];
              spec += q * Math.pow(angle, 8);
            }
            if (o?.worker) {
              const kind = shade.getX(j) % 4,
                mat = o.worker.material;
              const rough = [mat.roughness, mat.leather, mat.polish, 1][kind];
              for (let n = 0; n < 3; n++) {
                const pigment = rockP.array[3 * j + n],
                  light = [red, green, blue][n] / 255;
                const metal = kind === 2 ? mat.metalness : 0;
                const b =
                  pigment *
                    (ambient * 0.83 +
                      light * (1 - metal * 0.35) +
                      (kind === 3 ? mat.glow : 0)) +
                  (1 - rough) * spec * (0.05 + metal * 0.45);
                data[idx + n] = 255 * Math.pow(b / (0.68 + b), 0.48);
              }
              continue;
            }
            if (gem) {
              const mat = gem.material,
                F = rockP.array,
                alpha = 1 - mat.clear * 0.01;
              for (let n = 0; n < 3; n++) {
                const a = 3 * j + n;
                const pigment = Math.max(
                  0,
                  F[a] * (1 - u - v) + F[a + 3] * u + F[a + 6] * v,
                );
                const light = (n === 0 ? red : n === 1 ? green : blue) / 255;
                const br =
                  pigment *
                    (ambient + light * (1 - mat.metalness * 0.6) + mat.glow) +
                  spec * (1 - mat.roughness) * 0.4;
                const tone =
                  255 * Math.pow(br / (0.8 + br), 0.55) +
                  edge[n] * mat.rim * 0.02 * (1 - N.z) ** 2.5;
                data[idx + n] = data[idx + n] * (1 - alpha) + tone * alpha;
              }
              continue;
            }
            let ore = 0,
              lightness = 1,
              pale = 0,
              base = 1;
            {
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
            const gloss = (1 - m.roughness) * spec * 0.22;
            for (let n = 0; n < 3; n++) {
              const a =
                (1 - pale) * (bottom[n] * (1 - base) + body[n] * base) +
                pale * top[n];
              const lit =
                ambient +
                (direct * keyRGB[n]) / 220 +
                (n === 0 ? red : n === 1 ? green : blue) / 210;
              let final =
                (lightness * a * (1 - 0.3 * m.metalness) * lit +
                  mineral[n] * ore * (m.glow + 0.54) +
                  gloss * 210) *
                exposure;
              if (wire && !c && Math.min(u, v, 1 - u - v) < 0.012)
                final = [236, 198, 136][n];
              data[idx + n] = final;
            }
          }
        }
      }
    }
    if (c?.items) {
      for (const o of [...c.items].sort(
        (a, b) => Number(!!a.gem) - Number(!!b.gem) || a.z - b.z,
      ))
        if (!o.hidden) plot(o);
    } else plot();
    ctx.putImageData(image, 0, 0);
    return [single.userData.planes, single.attributes.position.count / 3];
  };
}
