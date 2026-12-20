import base from "./rules.json" with { type: "json" };
import slate from "./slate.json" with { type: "json" };
export const presets = {
  slate: [
    "银脉岩 · 37499",
    {
      shape: slate.shape,
      material: slate.material,
      color: slate.color,
      light: slate.light,
      camera: slate.camera,
    },
  ],
  basalt: ["鎏金玄武岩", {}],
  frost: [
    "冰川青晶岩",
    {
      shape: {
        seed: 8109,
        height: 2.86,
        width: 2.96,
        angularity: 0.38,
        facets: 48,
      },
      material: {
        roughness: 0.36,
        metalness: 0.28,
        glow: 0.8,
        vein: 0.63,
        relief: 0.27,
      },
      color: {
        lower: "#102942",
        body: "#416d90",
        upper: "#d4f4fc",
        mineral: "#55fff6",
      },
      light: { key: "#e0f6ff", rim: "#309fff", torch: "#5ae2ff" },
    },
  ],
  ember: [
    "余烬熔岩",
    {
      shape: {
        seed: 427,
        width: 3.64,
        height: 2.08,
        facets: 56,
        fracture: 0.53,
      },
      material: { vein: 0.8, roughness: 0.87, glow: 1.8, pixels: 136 },
      color: {
        lower: "#251823",
        body: "#513e40",
        upper: "#97827c",
        mineral: "#ff601e",
      },
      light: {
        key: "#ffd7a1",
        torch: "#ff430d",
        fire: 13,
        rim: "#ff6427",
        back: 14,
      },
    },
  ],
};
export function defaults(k = base.preset) {
  const d = JSON.parse(JSON.stringify(base));
  if (k === base.preset) return d;
  d.preset = k;
  for (const [g, props] of Object.entries(presets[k][1]))
    Object.assign(d[g], props);
  return d;
}
export const controls = {
  shape: [
    "形体",
    "切面与轮廓",
    {
      seed: ["岩样种子", 1, 99999, 1],
      width: ["宽度", 0.1, 100, 0.01, "m"],
      height: ["高度", 0.1, 100, 0.01, "m"],
      depth: ["厚度", 0.1, 100, 0.01, "m"],
      facets: ["切割次数", 12, 90, 1],
      angularity: ["方正度", 0, 1, 0.01],
      fracture: ["破碎度", 0, 1, 0.01],
      rotation: ["水平旋转", -180, 180, 1, "°"],
    },
  ],
  material: [
    "材质",
    "PBR 表面",
    {
      roughness: ["粗糙度", 0, 1, 0.01],
      metalness: ["金属度", 0, 1, 0.01],
      relief: ["法线强度", 0, 2, 0.01],
      pixels: ["像素密度", 24, 224, 8, "px"],
      grain: ["颗粒对比", 0, 1, 0.01],
      vein: ["矿脉宽度", 0, 1, 0.01],
      glow: ["矿脉自发光", 0, 3, 0.01],
    },
  ],
  color: [
    "颜色",
    "岩层色谱",
    {
      body: ["岩体主色"],
      lower: ["岩底暗色"],
      upper: ["岩顶亮色"],
      mineral: ["矿脉颜色"],
      variation: ["面间色差", 0, 0.65, 0.01],
    },
  ],
  light: [
    "光照",
    "主光与环境",
    {
      key: ["主光颜色"],
      power: ["主光强度", 0, 10, 0.1],
      azimuth: ["光源方位", -180, 180, 1, "°"],
      elevation: ["光源仰角", 5, 85, 1, "°"],
      fill: ["天光颜色"],
      ambient: ["环境强度", 0, 4, 0.01],
      rim: ["洞深光色"],
      back: ["逆光强度", 0, 30, 0.1],
      torch: ["火光颜色"],
      fire: ["火光强度", 0, 30, 0.1],
      shafts: ["光束浓度", 0, 1, 0.01],
      shadow: ["阴影强度", 0, 1, 0.01],
      bias: ["法线偏移", 0, 0.08, 0.001],
      resolution: ["阴影分辨率", [512, 1024, 2048]],
    },
  ],
  camera: [
    "镜头",
    "固定正交 · 水平取景",
    {
      zoom: ["放大倍率", 0.5, 1.8, 0.01, "×"],
      x: ["水平平移", -2, 2, 0.01, "m"],
      y: ["垂直平移", -1.8, 1.8, 0.01, "m"],
      exposure: ["曝光", 0.3, 2.8, 0.01],
    },
  ],
};
export function readRules(data) {
  if (data?.format !== base.format || !Object.hasOwn(presets, data.preset))
    throw Error("请选择岩样工坊导出的规则");
  const d = defaults(data.preset);
  for (const [g, [, , group]] of Object.entries(controls))
    for (const [k, [label, min, max, step]] of Object.entries(group)) {
      const v = data[g]?.[k];
      const valid =
        min === undefined
          ? typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v)
          : Array.isArray(min)
            ? min.includes(v)
            : Number.isFinite(v) &&
              v >= min &&
              v <= max &&
              Math.abs((v - min) / step - Math.round((v - min) / step)) < 1e-5;
      if (!valid) throw Error("无效参数 · " + label);
      d[g][k] = v;
    }
  return d;
}
