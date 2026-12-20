import { workerGeometry } from "./worker.js";
// Separate closed components so the artist can select and edit them in a DCC.
export function workerGLB(worker) {
  const g = workerGeometry({ worker }),
    { position, normal, rockP, shade } = g.attributes;
  const m = worker.material;
  const model = {
    asset: { version: "2.0", generator: "Abyss Keeper / Artisan" },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    accessors: [],
    buffers: [],
    bufferViews: [],
    materials: [m.roughness, m.leather, m.polish, 0.7].map(
      (roughnessFactor, k) => ({
        name: ["Cloth", "Leather", "Metal", "Spirit"][k],
        pbrMetallicRoughness: {
          roughnessFactor,
          metallicFactor: k === 2 ? m.metalness : 0,
        },
      }),
    ),
  };
  const light = model.materials[3];
  light.emissiveFactor = [1, 3, 5].map(
    (i) => (parseInt(worker.color.edge.slice(i, i + 2), 16) / 255) ** 2.2,
  );
  model.extensionsUsed = ["KHR_materials_emissive_strength"];
  light.extensions = {
    KHR_materials_emissive_strength: { emissiveStrength: m.glow },
  };
  const parts = [];
  let len = 0;
  function attr(source, start, end) {
    const a = source.array.slice(start * 3, end * 3);
    const index = model.accessors.length;
    const accessor = {
      bufferView: index,
      componentType: 5126,
      count: end - start,
      type: "VEC3",
    };
    if (source === position) {
      accessor.min = [Infinity, Infinity, Infinity];
      accessor.max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < a.length; i++) {
        const j = i % 3;
        if (j === 1) a[i] -= g.boundingBox.min.y;
        accessor.min[j] = Math.min(accessor.min[j], a[i]);
        accessor.max[j] = Math.max(accessor.max[j], a[i]);
      }
    }
    if (source === rockP)
      for (let i = 0; i < a.length; i++) a[i] = Math.min(1, a[i]);
    model.bufferViews.push({
      buffer: 0,
      byteOffset: len,
      byteLength: a.byteLength,
      target: 34962,
    });
    model.accessors.push(accessor);
    parts.push(a);
    len += a.byteLength;
    return index;
  }
  for (let i = 0; i < position.count; ) {
    let j = i + 1;
    while (j < position.count && shade.getX(j) === shade.getX(i)) j++;
    const material = shade.getX(i) % 4,
      mesh = model.meshes.length;
    model.scenes[0].nodes.push(mesh);
    model.nodes.push({
      name: model.materials[material].name + "_" + mesh,
      mesh,
    });
    model.meshes.push({
      primitives: [
        {
          attributes: {
            POSITION: attr(position, i, j),
            NORMAL: attr(normal, i, j),
            COLOR_0: attr(rockP, i, j),
          },
          material,
        },
      ],
    });
    i = j;
  }
  g.dispose();
  model.buffers.push({ byteLength: len });
  const json = new TextEncoder().encode(JSON.stringify(model)),
    size = (json.length + 3) & ~3;
  const bytes = new Uint8Array(28 + size + len);
  const view = new DataView(bytes.buffer);
  [0x46546c67, 2, bytes.length, size, 0x4e4f534a].forEach((x, i) =>
    view.setUint32(i * 4, x, true),
  );
  bytes.fill(32, 20, 20 + size);
  bytes.set(json, 20);
  view.setUint32(20 + size, len, true);
  view.setUint32(24 + size, 0x004e4942, true);
  let offset = 28 + size;
  for (const part of parts) {
    bytes.set(new Uint8Array(part.buffer), offset);
    offset += part.byteLength;
  }
  return bytes;
}
