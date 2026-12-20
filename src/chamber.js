import * as T from "three";
import { layerRock, stoneGeometry, random } from "./stone.js";
import { frame, lantern, layout } from "./layout.js";

export function rockKit(shape) {
  const common = { ...shape, width: 1, height: 1, depth: 1 };
  const variants = Array.from({ length: 6 }, (_, i) =>
    stoneGeometry({ ...common, seed: shape.seed + i * 131 }).translate(
      0,
      -0.5,
      0,
    ),
  );
  const spike = variants[2].clone(),
    p = spike.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = 0.05 + (0.5 + p.getY(i)) * 0.95;
    p.setXYZ(i, p.getX(i) * s, p.getY(i), p.getZ(i) * s);
  }
  spike.computeVertexNormals();
  return [...variants, spike];
}
export function partTransform(part, shape, i) {
  const stone = ["rock", "pebble", "tooth"].includes(part.kind);
  const type = part.kind === "tooth" ? 6 : i % 6;
  const yaw = part.yaw + (stone ? T.MathUtils.degToRad(shape.rotation) : 0);
  const width =
    part.w *
    (stone
      ? T.MathUtils.clamp(
          1 + 0.17 * (shape.width / shape.height - 1.2),
          0.88,
          1.28,
        )
      : 1);
  const depth =
    part.d * (stone ? T.MathUtils.clamp(shape.depth / 1.66, 0.8, 1.35) : 1);
  return { stone, type, yaw, width, depth };
}
export const palette = {
  core: "#0b101b",
  wood: "#a56b36",
  rope: "#be905a",
  iron: "#4c4650",
  far: ["#335366", "#213848", "#162635"],
};
const rad = (ctx, x, y, r, color) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};
export function sky(ctx, w, h, c, r) {
  const fog = c.lamp.fog / 100;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#0a1423");
  g.addColorStop(0.48, "#2f5368");
  g.addColorStop(1, "#07121a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = fog;
  rad(ctx, w * 0.52, h * 0.44, w * 0.63, "#65adbc");
  ctx.globalAlpha = fog * r.light.shafts;
  for (let j = 0; j < 6; j++) {
    const left = w * (0.48 + j * 0.036);
    ctx.fillStyle = j % 2 ? "#bbddde33" : "#bbddde88";
    ctx.beginPath();
    ctx.moveTo(left, 0);
    ctx.lineTo(left + w * 0.014 * (j + 1), 0);
    ctx.lineTo(left - 0.16 * w, h);
    ctx.lineTo(left - 0.32 * w, h);
    ctx.fill();
  }
  ctx.restore();
}
export function glow(ctx, x, y, size, c) {
  const l = c.lamp;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = (l.halo / 100) * Math.min(1, l.power / 20);
  rad(ctx, x, y, size * 2.8, l.hue + "87");
  rad(ctx, x, y, size * 0.86, l.hue + "ee");
  ctx.restore();
}
export function makeChamber(renderer) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 55);
  const rock = new T.MeshStandardMaterial({ flatShading: true });
  const surface = layerRock(rock);
  const box = new T.BoxGeometry(),
    far = new T.DodecahedronGeometry(0.64, 0);
  const solid = new T.MeshStandardMaterial({
    roughness: 0.83,
    flatShading: true,
  });
  const flat = new T.MeshBasicMaterial();
  const point = new T.PointLight(),
    base = new T.HemisphereLight(0xffe5c0, 0x515675, 1);
  point.castShadow = true;
  point.shadow.camera.near = 0.08;
  point.shadow.bias = -0.0005;
  point.shadow.normalBias = 0.018;
  point.shadow.mapSize.set(512, 512);
  const world = new T.Group();
  scene.add(world, point, base);
  const bg = document.createElement("canvas");
  bg.width = 900;
  bg.height = 600;
  const tex = new T.CanvasTexture(bg);
  tex.colorSpace = T.SRGBColorSpace;
  scene.background = tex;
  const spriteCanvas = document.createElement("canvas");
  spriteCanvas.width = spriteCanvas.height = 256;
  const haloMap = new T.CanvasTexture(spriteCanvas);
  haloMap.colorSpace = T.SRGBColorSpace;
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: haloMap,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  halo.scale.setScalar(5.65);
  const holder = new T.Group(),
    bulb = new T.MeshBasicMaterial({ color: 0xffdda6, toneMapped: false });
  const metal = new T.MeshStandardMaterial({
    color: 0x48301d,
    roughness: 0.69,
  });
  const make = (g, m, x, y, z) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    holder.add(o);
    return o;
  };
  make(new T.CylinderGeometry(0.13, 0.105, 0.37, 6), bulb, 0, 0, 0);
  make(new T.CylinderGeometry(0.085, 0.23, 0.15, 6), metal, 0, 0.25, 0);
  make(new T.CylinderGeometry(0.18, 0.14, 0.09, 6), metal, 0, -0.21, 0);
  make(new T.TorusGeometry(0.084, 0.018, 6, 10), metal, 0, 0.39, 0);
  for (let i of [-1, 1])
    make(new T.BoxGeometry(0.027, 0.44, 0.043), metal, i * 0.133, 0, 0.063);
  const cord = make(new T.CylinderGeometry(0.017, 0.019, 1, 5), metal, 0, 0, 0);
  holder.add(halo);
  halo.position.z = 0.23;
  scene.add(holder);
  const dust = new T.BufferGeometry();
  const rand = random(73),
    positions = [];
  for (let i = 0; i < 220; i++)
    positions.push((rand() - 0.5) * 20, (rand() - 0.1) * 10, -rand() * 3);
  dust.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const dustMat = new T.PointsMaterial({
    size: 1.7,
    sizeAttenuation: false,
    color: 0xffedc1,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  scene.add(new T.Points(dust, dustMat));
  const fog = new T.FogExp2("#233e51", 0.038);
  scene.fog = fog;
  let previous = "",
    kit = [],
    prevShape = "",
    prevHalo = "",
    prevSky = "";
  function populate(c, r) {
    const shape = JSON.stringify(r.shape);
    const id = JSON.stringify([shape, c.room, c.paths]);
    if (id === previous) return;
    for (const m of world.children) m.dispose();
    world.clear();
    if (shape !== prevShape) {
      for (const geo of kit) geo.dispose();
      kit = rockKit(r.shape);
      prevShape = shape;
    }
    const groups = new Map();
    layout(c).forEach((part, i) => {
      const { stone, type, yaw, width, depth } = partTransform(
        part,
        r.shape,
        i,
      );
      const key = stone ? type : part.kind;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ ...part, width, depth, yaw });
    });
    const dummy = new T.Object3D(),
      col = new T.Color();
    for (const [key, items] of groups) {
      const stone = typeof key === "number",
        distant = key === "far",
        dim = distant || key === "core";
      const group = new T.InstancedMesh(
        stone ? kit[key] : distant ? far : box,
        stone ? rock : dim ? flat : solid,
        items.length,
      );
      items.forEach((v, j) => {
        dummy.position.set(v.x, v.y, v.z);
        dummy.scale.set(v.width, v.h, v.depth);
        dummy.rotation.set(0, v.yaw, v.roll, "ZXY");
        dummy.updateMatrix();
        group.setMatrixAt(j, dummy.matrix);
        if (stone) col.setScalar(v.tone);
        else if (distant) col.set(palette.far[v.tone]);
        else col.set(palette[key]).multiplyScalar(v.tone);
        group.setColorAt(j, col);
      });
      group.receiveShadow = group.castShadow = !dim;
      world.add(group);
    }
    previous = id;
  }
  return function render(r, c) {
    const d = renderer.domElement.getBoundingClientRect();
    if (!d.width || !d.height) return;
    const f = frame(c, d.width / d.height),
      L = c.lamp;
    camera.left = -f.w / 2;
    camera.right = f.w / 2;
    camera.top = f.h / 2;
    camera.bottom = -f.h / 2;
    camera.position.set(f.x, f.y, 8);
    camera.updateProjectionMatrix();
    renderer.toneMappingExposure = r.camera.exposure;
    populate(c, r);
    surface(r);
    const sk = [L.fog, r.light.shafts].join();
    if (prevSky !== sk) {
      sky(bg.getContext("2d"), 900, 600, c, r);
      tex.needsUpdate = true;
      prevSky = sk;
    }
    fog.density = 0.004 + L.fog * 0.00059;
    const loc = lantern(c);
    point.position.set(...loc);
    holder.position.set(...loc);
    holder.position.z += 0.05;
    cord.scale.y = c.room.height + 10;
    cord.position.y = 0.46 + cord.scale.y / 2;
    point.color.set(L.hue);
    point.intensity = L.power * 3.8;
    point.distance = L.radius;
    point.shadow.intensity = r.light.shadow;
    point.shadow.normalBias = 0.016 + r.light.bias;
    base.color.set(r.light.fill).lerp(new T.Color("#bfdcff"), 0.38);
    base.intensity = r.light.ambient * 1.15;
    bulb.color
      .set(L.hue)
      .lerp(new T.Color("#fff3c7"), 0.82)
      .multiplyScalar(Math.min(1, L.power * 0.15));
    const k = [L.hue, L.halo, L.power].join();
    if (prevHalo !== k) {
      const ctx = spriteCanvas.getContext("2d");
      ctx.clearRect(0, 0, 256, 256);
      glow(ctx, 128, 128, 45, c);
      haloMap.needsUpdate = true;
      prevHalo = k;
    }
    renderer.render(scene, camera);
  };
}
