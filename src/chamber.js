import { workerMaterial } from "./worker.js";
import { crystalMaterial } from "./crystal.js";
import { visibleGeometry, matrix } from "./assembly.js";
import * as T from "three";
import { frame, surface } from "./layout.js";
import { layerRock } from "./stone.js";
export function sky(ctx, w, h, c) {
  const b = c.paths,
    v = c.view;
  const image = globalThis.document?.getElementById?.("hallPlate");
  if (b.backdrop === 2) {
    ctx.fillStyle = b.dark;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (b.backdrop === 1 && image?.naturalWidth) {
    const f = frame(c, w / h),
      speed = 1 - b.parallax * 0.009;
    const scale =
      Math.max(w / image.naturalWidth, h / image.naturalHeight) *
      Math.max(1, 1.25 * b.magnify * v.zoom ** speed);
    const W = image.naturalWidth * scale,
      H = image.naturalHeight * scale;
    const x = Math.max(
      w - W,
      Math.min(0, (w - W) / 2 + ((b.offset - v.x * speed) * h) / f.h),
    );
    const y = Math.max(
      h - H,
      Math.min(0, (h - H) / 2 + ((v.y * speed - b.lift) * h) / f.h),
    );
    ctx.drawImage(image, x, y, W, H);
    ctx.save();
    ctx.globalAlpha = b.mist * 0.008;
    ctx.fillStyle = b.dark;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    return;
  }
  const mix = (t) => new T.Color(b.dark).lerp(new T.Color(b.sky), t).getStyle();
  const g = ctx.createRadialGradient(
    0.57 * w,
    0.42 * h,
    0,
    0.55 * w,
    0.4 * h,
    0.81 * Math.max(w, h),
  );
  g.addColorStop(0, b.sky);
  g.addColorStop(1, b.dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const wave = (x) =>
    Math.sin(x) * 0.43 +
    Math.sin(2.32 * x + 1) * 0.26 +
    Math.sin(x * 7.34) * 0.12 +
    0.11 * Math.sin(21 * x);
  for (let i = 1; i <= b.layers; i++) {
    const p = i / b.layers,
      speed = 1 - b.parallax * 0.01 * (1 - 0.56 * p ** 2);
    const scale = b.magnify * v.zoom ** speed,
      unit = h * scale,
      px = h / frame(c, w / h).h,
      dx = (b.offset - v.x) * speed * px,
      dy = (v.y * speed - b.lift) * px;
    const dark = mix((1 - p) ** 2 * (0.12 + b.mist * 0.004));
    ctx.fillStyle = dark;
    for (let dir of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(0, dir > 0 ? h : 0);
      for (let x = 0; x <= w + 6; x += 5) {
        let u = (x - w * 0.5 - dx) / unit,
          phase = u * 5 + dir * 7 + i * 16;
        let edge =
          0.105 +
          p * 0.48 +
          wave(phase) * 0.185 -
          0.16 * Math.max(0, Math.sin(phase * 2.24)) ** 10;
        ctx.lineTo(x, h / 2 + dy + dir * unit * edge);
      }
      ctx.lineTo(w, dir > 0 ? h : 0);
      ctx.fill();
    }
    for (let n = -10; n <= 10; n++) {
      const q = n * 0.61 + Math.sin(n * 31 + i * 5) * 0.27;
      if (Math.abs(q) < 0.23 + p * 0.23) continue;
      let x = w * 0.5 + dx + q * unit;
      if (x < -unit * 0.3 || x > w + unit * 0.3) continue;
      ctx.beginPath();
      for (let dir of [1, -1])
        for (let j = 0; j <= 12; j++) {
          const t = dir === 1 ? j / 12 : 1 - j / 12;
          ctx.lineTo(
            x +
              unit *
                (0.05 * Math.sin(i + n + t * 4) +
                  dir *
                    (0.032 +
                      0.32 * (t - 0.5) ** 2 +
                      0.017 * wave(t * 8 + i + n))),
            h * 0.5 + dy + unit * (t - 0.5) * 2,
          );
        }
      ctx.fill();
    }
    if (i === Math.ceil(b.layers * 0.55)) {
      ctx.save();
      ctx.globalAlpha = b.shafts * 0.002;
      ctx.fillStyle = "#daf8ff";
      for (let j = 0; j < 6; j++) {
        let x = w * 0.4 + dx + unit * (0.06 * j + 0.17);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + unit * 0.014 * (j + 1), 0);
        ctx.lineTo(x - h * 0.32, h);
        ctx.lineTo(x - h * 0.39, h);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
export function makeChamber(renderer) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
  const mat = new T.MeshStandardMaterial({ flatShading: true }),
    apply = layerRock(mat);
  const mesh = new T.Mesh(new T.BufferGeometry(), mat);
  mesh.castShadow = mesh.receiveShadow = true;
  const base = new T.HemisphereLight(0xffffff, 0x585373);
  const bg = document.createElement("canvas"),
    texture = new T.CanvasTexture(bg);
  texture.colorSpace = T.SRGBColorSpace;
  scene.background = texture;
  scene.add(mesh, base);
  const black = new T.MeshBasicMaterial({
    color: 0,
    toneMapped: false,
    fog: false,
  });
  const objects = new Map();
  let key = "",
    skyKey = "",
    points = [];
  return (r, c) => {
    const { width, height } = renderer.domElement.getBoundingClientRect(),
      f = frame(c, width / height);
    cam.left = -f.w / 2;
    cam.right = f.w / 2;
    cam.top = f.h / 2;
    cam.bottom = -f.h / 2;
    cam.position.set(f.x, f.y, 2000);
    cam.updateProjectionMatrix();
    mesh.visible = !c.items;
    scene.background = c.transparent ? null : texture;
    const wanted = new Set(c.items || []);
    for (let [o, m] of objects)
      if (!wanted.has(o)) {
        scene.remove(m);
        m.geometry.dispose();
        m.userData.rock.dispose();
        objects.delete(o);
      }
    if (c.items)
      for (let o of c.items) {
        let m = objects.get(o);
        const g = visibleGeometry(o, c);
        if (!m) {
          const material = o.worker
            ? workerMaterial(o.worker)
            : o.gem
              ? crystalMaterial(o.gem)
              : new T.MeshStandardMaterial({ flatShading: true });
          if (!o.gem && !o.worker) layerRock(material)(o.rock);
          m = new T.Mesh(g, material);
          m.userData.rock = material;
          m.userData.materials = [material, black];
          m.matrixAutoUpdate = false;
          m.castShadow = !o.gem || o.gem.material.clear < 90;
          m.receiveShadow = true;
          scene.add(m);
          objects.set(o, m);
        }
        if (o.gem || o.worker) g.setAttribute("color", g.attributes.rockP);
        if (m.geometry !== g) {
          m.geometry.dispose();
          m.geometry = g;
        }
        m.material = g.groups.length ? m.userData.materials : m.userData.rock;
        m.visible = !o.hidden && g.attributes.position.count > 0;
        m.matrix.copy(matrix(o));
        m.matrixWorldNeedsUpdate = true;
      }
    else {
      const id = JSON.stringify(c.room);
      if (key !== id) {
        mesh.geometry.dispose();
        mesh.geometry = surface(c.room);
        key = id;
      }
      apply(r);
    }
    base.color.set(r.light.fill);
    base.intensity = r.light.ambient * c.view.ambient;
    renderer.toneMappingExposure = r.camera.exposure * c.view.exposure;
    const sk = JSON.stringify([
      width,
      height,
      c.paths,
      c.view,
      !!c.items,
      c.room.width,
      c.room.height,
      c.room.form,
      globalThis.document?.getElementById?.("hallPlate")?.naturalWidth,
    ]);
    if (sk !== skyKey) {
      bg.width = Math.ceil(width);
      bg.height = Math.ceil(height);
      sky(bg.getContext("2d"), bg.width, bg.height, c);
      texture.needsUpdate = true;
      skyKey = sk;
    }
    while (points.length > c.lights.length) {
      const l = points.pop();
      scene.remove(l);
      l.dispose();
    }
    c.lights.forEach((v, i) => {
      if (!points[i]) {
        const light = new T.PointLight();
        light.shadow.mapSize.set(512, 512);
        light.shadow.camera.near = 0.05;
        light.shadow.normalBias = 0.028;
        light.shadow.bias = -0.0004;
        points.push(light);
        scene.add(light);
      }
      const l = points[i];
      l.color.set(v.hue);
      l.position.set(v.x, v.y, v.z);
      l.intensity = v.power * 1.55;
      l.distance = v.radius;
      l.castShadow = v.shadow > 0 && v.power > 0;
      l.shadow.intensity = v.shadow * 0.01;
    });
    renderer.render(scene, cam);
  };
}
