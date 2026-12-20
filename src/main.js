import miner from "./miner.json" with { type: "json" };
import { workerGLB } from "./worker-glb.js";
import {
  workerDefault,
  workerAsset,
  workerGroups,
  readWorker,
  outfits,
} from "./worker.js";
import {
  groups as crystalGroups,
  fresh,
  palettes,
  palette,
  readGem,
  gemAsset,
} from "./crystal.js";
import { gallery, galleryAssets, dimensions } from "./assembly.js";
import {
  sample,
  asset,
  builtins,
  instance,
  starter,
  enclosure,
  orient,
  directions,
  matrix,
  readAsset,
  readScene,
  transform,
  pick,
  clone,
} from "./assembly.js";
import { defaults, presets, readRules, controls } from "./settings.js";
import { stage } from "./stage.js";

import { caveGroups, readCave, frame, names, room, lamp } from "./layout.js";
import { fallback } from "./fallback.js";
import {play} from "./mine.js";
const mining=location.hash==="#mine";
window.addEventListener("hashchange",()=>{if((location.hash==="#mine")!==mining)location.reload()});
if(mining)play();else workshop();
function workshop(){
const $ = (id) => document.getElementById(id);
const icons = {
  room: "M2 19V9l5-5h9l6 5v10H2ZM5 19v-5l4-5h6l4 5v5",
  paths: "M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4",
  lamp: "M5 20h14M8 20 6 9h12l-2 11M5 9l4-4h6l4 4M10 5V2h4v3M12 13v3",
  view: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m5-3h8M12 8v8",
  copy: "M8 8h13v13H8ZM4 16H3V3h13v1",
  up: "M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5",
  down: "M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5",
  mesh: "M12 2 22 8v9l-10 5-10-5V8ZM2 8l10 5 10-5M12 13v9M12 2v11M2 17l10-4 10 4",
  pic: "M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  rotate: "M3 12c0-6 18-6 18 0s-18 6-18 1m0 5v-5l5 1",
  shape: "M2 15 5 7 14 3 20 8 22 17 12 21ZM5 7l6 4 9-3M11 11l1 10M14 3l-3 8",
  material:
    "M12 2a10 10 0 1 0 .01 0M12 2v20M12 8l4-4m-4 10 8-8m-8 14 10-10m-6 11 5-5",
  color:
    "M12 2a10 10 0 1 0 0 20c5-1-4-7 5-7 7 0 6-13-5-13ZM6 11h1M9 7h1m4 0h1m2 4h1",
  light:
    "M12 7a5 5 0 1 0 .01 0M12 1v2M12 21v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  camera: "M3 5h18v14H3ZM9 9h6v6H9ZM12 2v3m0 14v3",
  undo: "M4 11h10a6 6 0 0 1 0 12M4 11l6-6m-6 6 6 6",
  refresh: "M4 11a8 8 0 1 1 1 6M4 5v6h6",
  save: "M3 3h14l4 4v14H3ZM7 3v6h9V3M7 21v-8h10v8",
  dice: "M3 3h18v18H3ZM7 7h.5M12 12h.5m4.5 5h.5M17 7h.5M7 17h.5",
};
const icon = (k) =>
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  icons[k] +
  '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
// A new project baseline must not be obscured by a draft from an older build.
const revision = Array.from(JSON.stringify(defaults())).reduce(
  (h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0,
  2166136261,
);
const prefix = "abyss.rock.v1." + revision + ".";
function load(k, parse = readRules) {
  try {
    return parse(JSON.parse(localStorage.getItem(prefix + k)));
  } catch {
    return null;
  }
}
function save(k, data = r) {
  try {
    localStorage.setItem(prefix + k, JSON.stringify(data));
    return true;
  } catch {
    $("saveNote").textContent = "浏览器存储不可用，请导出 JSON";
    return false;
  }
}
const sectionData = () => ({ format: "abyss-keeper/cave-2", rock: r, cave: c });
function readSection(data) {
  if (data?.format !== "abyss-keeper/cave-2") throw Error("请选择洞穴参数");
  return { rock: readRules(data.rock), cave: readCave(data.cave) };
}
const identify = (d) =>
  d.preset === "basalt" &&
  JSON.stringify({ ...d, preset: "slate" }) ===
    JSON.stringify(defaults("slate"))
    ? defaults("slate")
    : d;

const gemRoute = () =>
  ["#crystal", "#cluster", "#worker"].includes(location.hash)
    ? location.hash
    : "";
let gemPage = gemRoute(),
  gem = load("gemDraft", readGem) || fresh();
let worker = load("workerDraft", readWorker) || workerDefault();
const puppet = () => gemPage === "#worker";
const edited = () => (puppet() ? worker : gem);
const cluster = () => gemPage === "#cluster";
const crystalTabs = () =>
  puppet()
    ? workerGroups
    : Object.fromEntries(
        Object.entries(crystalGroups).filter(
          ([k]) => cluster() || k !== "cluster",
        ),
      );
const gemName = () => (puppet() ? "影子工匠" : cluster() ? "晶簇" : "单晶");
const currentGem = (name = gemName()) =>
  puppet() ? workerAsset(name, worker) : gemAsset(name, gem, cluster());
let gemTab = cluster() ? "cluster" : "shape";
const rooms = {
  "#room": [starter, "scene4", "roomSave4", "第一室"],
  "#cutaway": [enclosure, "cutDraft", "cutSave", "四面围合"],
  "#gallery": [gallery, "galleryDraft", "gallerySave", "晶矿厅"],
};
let arranging = Object.hasOwn(rooms, location.hash),
  roomHash = arranging ? location.hash : "#gallery",
  stageTab = "object";
const draftKey = () => rooms[roomHash][1],
  slot = () => rooms[roomHash][2];
const openRoom = () => load(draftKey(), readScene) || rooms[roomHash][0]();
let bench = load("bench4", readCave) || sample(),
  sceneData = openRoom();
let library = load("materials4", (list) => list.map(readAsset)) || [];
const defaultAssets = [...builtins(), ...galleryAssets()];
const groupsForRoom = {
  object: ["物体", "房间物体", transform],
  library: ["素材", "素材库", {}],
  lamp: caveGroups.lamp,
  paths: caveGroups.paths,
  view: caveGroups.view,
};
const stored = load("draft");
const firstVisit = !load("visited", (v) => v === true);
let r = identify(
    !stored ||
      (firstVisit && JSON.stringify(stored) === JSON.stringify(defaults()))
      ? defaults("slate")
      : stored,
  ),
  c = arranging ? sceneData : bench,
  inCave = arranging || location.hash === "#cave",
  rockTab = "shape",
  sectionTab = "room",
  soft = false,
  tab = "shape",
  mode = "cave",
  wire = false,
  timer,
  raf;
const canvas = $("canvas");
let paint;
try {
  soft = !canvas.getContext("webgl2", {
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: false,
  });
  paint = soft ? fallback(canvas) : stage(canvas);
  if (soft) $("model").textContent = "简化预览";
} catch (e) {
  $("error").hidden = false;
  console.error(e);
}
function notify(t) {
  $("toast").textContent = t;
  $("toast").classList.add("on");
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").classList.remove("on"), 2300);
}
let sampleGem, gemStamp;
function drawGem() {
  const gem = edited();
  const stamp = JSON.stringify([
    gemPage,
    gem.shape,
    gem.material,
    gem.color,
    gem.cluster,
    gem.gear,
    gem.pose,
  ]);
  if (stamp !== gemStamp) {
    sampleGem = instance(currentGem());
    gemStamp = stamp;
  }
  const o = sampleGem,
    v = gem.camera,
    d = dimensions(o),
    c = sample();
  const rect = canvas.getBoundingClientRect(),
    aspect = rect.width / rect.height;
  if (!aspect || !isFinite(aspect)) return;
  const f = frame({ ...c, items: [], view: { ...c.view, zoom: 1 } }, aspect);
  o.scale = 0.73 * Math.min(f.w / Math.max(d.width, d.depth), f.h / d.height);
  o.yaw = v.rotation;
  o.pitch = v.pitch;
  c.items = [o];
  c.view = { zoom: v.zoom, x: 0, y: 0, ambient: 1.4, exposure: 1.45 };
  c.paths = { ...c.paths, backdrop: 2, dark: v.dark };
  c.lights = [
    {
      ...c.lights[0],
      x: -4,
      y: 5,
      z: 4,
      hue: v.hue,
      power: v.light,
      radius: 45,
      shadow: 0,
    },
    {
      ...c.lights[1],
      hue: puppet() ? "#9abaff" : gem.color.edge,
      x: 4,
      y: 2,
      z: -3,
      power: 50,
      shadow: 0,
    },
  ];
  paint(defaults("slate"), mode, false, c);
  $("markers").replaceChildren();
  $("title").textContent = puppet()
    ? "影子工匠"
    : cluster()
      ? "晶簇 · " + gem.cluster.count + " 枚"
      : "单晶 · " + gem.shape.sides + " 棱";
  $("stats").textContent =
    [d.width, d.height, d.depth].map((x) => x.toFixed(2)).join(" × ") + " m";
  $("size").textContent = canvas.width + " × " + canvas.height;
  $("csm").textContent = puppet()
    ? "静态分件"
    : "透明度 " + gem.material.clear + "%";
}
function draw() {
  raf = 0;
  if (!paint) return;
  if (gemPage) return drawGem();
  const preview = arranging ? defaults("slate") : { ...r };
  if (!inCave) {
    const sh = preview.shape,
      factor = Math.min(1, 4.5 / sh.width, 3.6 / sh.height, 4 / sh.depth);
    if (factor < 1)
      preview.shape = {
        ...sh,
        width: sh.width * factor,
        height: sh.height * factor,
        depth: sh.depth * factor,
      };
  }
  const result = paint(preview, mode, wire, inCave ? c : null);
  if (!result) return;
  $("markers").replaceChildren();
  if (inCave) {
    const b = canvas.getBoundingClientRect(),
      v = frame(c, b.width / b.height);
    $("instruction").textContent =
      tab === "lamp" ? "拖动光源 · " + (c.active + 1) : "拖动画面查看视差";
    $("title").textContent =
      names[c.room.form] + " · " + presets[r.preset][0].split(" · ")[0];
    if (tab === "lamp")
      c.lights.forEach((l, i) => {
        const el = document.createElement("span");
        el.textContent = i + 1;
        el.style.cssText =
          "left:" +
          (50 + (100 * (l.x - v.x)) / v.w) +
          "%;top:" +
          (50 - (100 * (l.y - v.y)) / v.h) +
          "%;border-color:" +
          l.hue +
          ";opacity:" +
          (i === c.active ? 1 : 0.64);
        $("markers").append(el);
      });
  }
  $("stats").textContent = inCave
    ? c.room.width +
      " × " +
      c.room.height +
      " m  ·  " +
      (soft ? "简化预览" : c.lights.length + " 盏灯")
    : (soft ? "简化预览 · " : "") +
      result[0] +
      " 个切面  ·  " +
      result[1] +
      " 个三角形";
  $("csm").textContent = inCave
    ? "岩体种子 " + c.room.seed
    : soft
      ? "CPU"
      : "CSM 3 × " + r.light.resolution;
  if (arranging) {
    $("title").textContent = "裂岩厅 · " + rooms[roomHash][3];
    $("stats").textContent =
      c.items.length +
      " 个物体  ·  " +
      c.lights.length +
      " 盏灯  ·  " +
      (soft ? "简化预览" : "PBR");
    $("csm").textContent =
      "场宽 " + frame(c, canvas.width / canvas.height).w.toFixed(1) + " m";
    if (tab === "object") {
      const o = c.items[c.selected];
      $("instruction").textContent = "点选拖动 · 空白平移";
      if (o && !o.hidden) {
        const f = frame(c, canvas.width / canvas.height),
          el = document.createElement("span");
        el.style.left = 50 + (100 * (o.x - f.x)) / f.w + "%";
        el.style.top = 50 - (100 * (o.y - f.y)) / f.h + "%";
        el.style.borderColor = "#ffd887";
        el.textContent = c.selected + 1;
        $("markers").append(el);
      }
    }
  }
  $("size").textContent = canvas.width + " × " + canvas.height;
}
function refresh() {
  if (!raf) raf = requestAnimationFrame(draw);
}
function styleLabel(m) {
  return (
    "低多边形 · " +
    (m.roughness >= 0.76 ? "哑光" : m.roughness > 0.4 ? "半哑光" : "亮面") +
    (m.metalness > 0.55 ? "金属" : "岩材") +
    " · " +
    m.pixels +
    " px" +
    (m.glow > 0.65 && m.vein > 0 ? " · 发光矿脉" : "")
  );
}
function changed() {
  if (puppet()) {
    save("workerDraft", worker);
    refresh();
    return;
  }
  if (gemPage) {
    if (tab === "color")
      $("preset").value =
        Object.keys(palettes).find(
          (k) => JSON.stringify(palette(k)) === JSON.stringify(gem.color),
        ) || "";
    save("gemDraft", gem);
    refresh();
    return;
  }
  $("itemSize")?.update();
  save("draft");
  if (arranging) {
    sceneData = c;
    save(draftKey(), c);
  } else {
    bench = c;
    save("bench4", c);
  }
  if (!inCave) {
    const m = r.material;
    $("hintStyle").textContent = styleLabel(m);
  }
  refresh();
}
function field(k, [label, min, max, step, unit], override = null) {
  const el = document.createElement("div");
  el.className =
    "field" +
    (["facets", "fill", "rim", "shafts", "pixels"].includes(k) ? " break" : "");
  const name = (override ? "cut" : tab) + "-" + k;
  el.innerHTML = '<label for="' + name + '">' + label + "</label>";
  const group =
    override ||
    (gemPage && edited()[tab]) ||
    (tab === "object"
      ? c.items[c.selected]
      : tab === "lamp"
        ? c.lights[c.active]
        : (inCave ? c : r)[tab]);
  const input = (type, desc) => {
    const node = document.createElement("input");
    node.type = type;
    node.value = group[k];
    node.setAttribute("aria-label", desc);
    return node;
  };
  if (min === undefined) {
    const picker = input("color", label),
      hex = input("text", label + " HEX");
    picker.id = name;
    picker.oninput = () => {
      group[k] = hex.value = picker.value;
      changed();
    };
    hex.maxLength = 7;
    hex.onchange = () => {
      if (/^#[a-f0-9]{6}$/i.test(hex.value)) {
        group[k] = picker.value = hex.value;
        changed();
      } else hex.value = group[k];
    };
    el.append(picker, hex);
  } else if (Array.isArray(min)) {
    const select = document.createElement("select");
    select.id = name;
    min.forEach((v) => select.add(new Option(v + " × " + v, v)));
    select.value = group[k];
    select.onchange = () => {
      group[k] = +select.value;
      changed();
    };
    el.append(select);
  } else {
    const range = input("range", label),
      num = input("number", label + " 数值");
    num.id = name;
    for (const x of [range, num])
      Object.assign(x, { min, max, step, value: group[k] });
    const value = document.createElement("div");
    value.className = "value" + (unit ? " unit" : "");
    value.append(num);
    if (unit)
      value.insertAdjacentHTML("beforeend", "<small>" + unit + "</small>");
    const fine = tab === "object" && k === "z";
    const windowZ = () => {
      if (!fine) return;
      const center = Math.round(group[k]);
      range.min = Math.max(min, center - 8);
      range.max = Math.min(max, center + 8);
    };
    windowZ();
    const sync = () => {
      range.value = group[k];
      num.value = group[k];
      range.style.setProperty(
        "--pct",
        (100 * (group[k] - range.min)) / (range.max - range.min) + "%",
      );
    };
    sync();
    range.onchange = () => {
      windowZ();
      sync();
    };
    range.oninput = () => {
      group[k] = +range.value;
      sync();
      changed();
    };
    num.onchange = () => {
      if (num.value !== "") {
        if (fine) {
          range.min = min;
          range.max = max;
        }
        range.value = num.value;
        group[k] = +range.value;
        windowZ();
      }
      sync();
      changed();
    };
    num.onkeydown = (e) => {
      if (e.key === "Enter") num.blur();
    };
    if (k === "seed") {
      const seed = document.createElement("div");
      seed.className = "seed";
      const dice = document.createElement("button");
      dice.innerHTML =
        icon("dice") + (gemPage ? "换种子" : inCave ? "换岩面" : "换一块");
      dice.id = "dice";
      dice.onclick = () => {
        group[k] = 1 + ((group[k] + Math.floor(Math.random() * 99998)) % 99999);
        sync();
        changed();
      };
      seed.append(num, dice);
      el.append(seed);
    } else el.append(range, value);
  }
  $("fields").append(el);
}
function show(g) {
  tab = g;
  refresh();
  if (gemPage) gemTab = g;
  else if (arranging) stageTab = g;
  else if (inCave) sectionTab = g;
  else rockTab = g;
  const groups = gemPage
    ? crystalTabs()
    : arranging
      ? groupsForRoom
      : inCave
        ? caveGroups
        : controls;
  for (const t of $("tabs").children)
    t.setAttribute("aria-pressed", t.id === "tab-" + g);
  $("caption").textContent = groups[g][1];
  $("fields").replaceChildren();
  if (puppet() && ["shape", "pose", "camera"].includes(tab)) {
    const row = document.createElement("div");
    row.className = "objectActions";
    const choices =
      tab === "pose"
        ? {
            站立: {},
            行走: {
              sl: 28,
              sr: -24,
              kr: 24,
              left: -24,
              right: 25,
              el: 20,
              er: 22,
            },
            俯身: {
              bend: 36,
              nod: 15,
              left: 35,
              right: 30,
              kl: 25,
              kr: 20,
              el: 12,
              er: 8,
            },
            平举: { spread: 90, left: 0, right: 0, el: 0, er: 0 },
          }
        : { 正面: 0, 侧面: 90, 背面: 180, 斜侧: 35 };
    for (const [name, v] of Object.entries(choices)) {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => {
        if (tab === "pose") worker.pose = { ...workerDefault().pose, ...v };
        else Object.assign(worker.camera, { rotation: v, pitch: 0 });
        show(tab);
        changed();
      };
      row.append(b);
    }
    $("fields").append(row);
  }
  $("groupReset").hidden = tab === "library" || tab === "object";
  if (tab === "object" || tab === "library") {
    panel();
    return;
  }
  if (tab === "room" || tab === "lamp" || tab === "paths") {
    const grid = document.createElement("div");
    grid.id = "pathsGrid";
    $("fields").append(grid);
    function button(label, active, fn, disabled = false, hue) {
      const b = document.createElement("button");
      b.textContent = label;
      b.disabled = disabled;
      b.setAttribute("aria-pressed", active);
      if (hue) b.style.borderLeft = "5px solid " + hue;
      b.onclick = () => {
        fn();
        show(tab);
        changed();
      };
      grid.append(b);
    }
    if (tab === "paths")
      ["多层剪影", "裂岩厅贴图", "纯色"].forEach((name, i) =>
        button(name, c.paths.backdrop === i, () => (c.paths.backdrop = i)),
      );
    else if (tab === "room")
      names.forEach((n, i) =>
        button(n, c.room.form === i, () => {
          if (c.room.form !== i) {
            c.room = { ...room(i), seed: c.room.seed };
            c.view.x = c.view.y = 0;
            c.view.zoom = 1;
          }
        }),
      );
    else {
      c.lights.forEach((l, i) =>
        button(
          "光源 " + (i + 1),
          c.active === i,
          () => (c.active = i),
          false,
          l.hue,
        ),
      );
      button(
        "＋ 添加光源",
        false,
        () => {
          c.active = c.lights.length;
          c.lights.push(lamp(c.active));
        },
        c.lights.length >= 4,
      );
      button(
        "移除当前灯",
        false,
        () => {
          c.lights.splice(c.active, 1);
          c.active = Math.max(0, c.active - 1);
        },
        c.lights.length === 1,
      );
    }
  }
  Object.entries(groups[g][2]).forEach(([k, def]) => {
    if (tab === "paths" && c.paths.backdrop === 2 && k !== "dark") return;
    if (
      tab === "paths" &&
      c.paths.backdrop === 1 &&
      ["layers", "shafts", "sky"].includes(k)
    )
      return;
    if (tab === "room" && c.room.form >= 5) {
      const title = {
        count: "棱面密度",
        taper: c.room.form < 7 ? "断面收窄" : "方正度",
      }[k];
      if (title) def = [title, ...def.slice(1)];
    }
    if (tab === "room" && c.room.form === 4) {
      const label = {
        width: "洞室宽度",
        height: "洞室高度",
        count: "岩棱密度",
        taper: "洞口收束",
      }[k];
      if (label) def = [label, ...def.slice(1)];
    }
    if (!(soft && tab === "lamp" && k === "shadow")) field(k, def);
  });
  const help = document.createElement("p");
  help.id = "help";
  if (puppet()) {
    help.textContent = {
      shape:
        "身高以站立时的靴底到帽顶为准。横向拖动旋转，侧面用于检查游戏视角。",
      gear: "将背包、矿镐、药瓶、披肩或围裙调到 0 即可卸下。",
      pose: "左右按角色自身区分。仅调整分件姿势，无骨骼、碰撞或动画。",
      color: "灵火色同步影响眼睛、胸针和药瓶。",
      material: "布料、皮革与金属分开调节。灵火不会照亮周围物体。",
      camera: "镜头与灯光仅供工坊预览。放入房间时沿用房间灯光。",
    }[tab];
  } else if (gemPage) {
    help.textContent = {
      shape:
        "尖端长度按总高度计算。平顶比例调到 0 可得到尖顶。两个页面共用同一套单晶参数。",
      cluster:
        "半径指晶根和晶尖的分布范围。顶部比底部大时向外展开，反之向内收拢。",
      material: "自发光只改变晶面亮度。透明度采用混合近似，不模拟折射。",
      color: "从晶根到尖端分段渐变。反光色控制棱边高光。",
      camera: "拖动晶体可水平旋转。预览灯光和镜头不会带入房间。",
    }[g];
  } else if (inCave) {
    help.textContent = {
      room: "切换形态会载入该形态的默认尺寸。地板、天花板和石块可单独存为素材。",
      lamp: "选中灯后拖动圆点。前后位置以岩体中心为零，正值朝向镜头。最多四盏。简化预览不显示阴影。",
      paths: "拖动画面查看视差。切换背景保留近景形体和灯位。",
      view: "拖动画面平移，镜头始终水平。曝光和环境光以岩样设置为基准。",
    }[tab];
  } else {
    const style = document.createElement("span");
    style.id = "hintStyle";
    help.append(style);
    const m = r.material;
    style.textContent = styleLabel(m);
  }
  $("fields").append(help);
  $("scroll").scrollTop = 0;
}

function loadUI() {
  $("glb").hidden = !puppet();
  $("roomPage").href = roomHash;
  document.body.classList.toggle("section", inCave || !!gemPage);
  $("preset").replaceChildren();
  if (puppet()) {
    $("preset").add(new Option("装束预设", ""));
    $("preset").add(new Option("原型矿工", "miner"));
    for (const k of Object.keys(outfits)) $("preset").add(new Option(k, k));
  } else if (gemPage) {
    $("preset").add(new Option("选择配色", ""));
    for (const k of Object.keys(palettes)) $("preset").add(new Option(k, k));
  } else
    for (const [k, [title]] of Object.entries(presets))
      $("preset").add(new Option(title, k));
  document.body.classList.toggle("arranging", arranging);
  $("example").hidden = !inCave || arranging;
  $("collect").hidden = arranging;
  for (const [key, isActive] of [
    ["rockPage", !inCave && !gemPage],
    ["crystalPage", gemPage === "#crystal"],
    ["clusterPage", cluster()],
    ["workerPage", puppet()],
    ["cavePage", inCave && !arranging],
    ["roomPage", arranging],
  ]) {
    if (isActive) $(key).setAttribute("aria-current", "page");
    else $(key).removeAttribute("aria-current");
  }
  $("preset").value = r.preset;
  $("presetTitle").textContent = inCave ? "沿用岩样" : "岩样预设";
  $("title").textContent = presets[r.preset][0];
  $("serial").textContent = inCave ? "CAVE  /  002" : "ROCK  /  001";
  $("instruction").textContent = inCave ? "拖动光源位置" : "拖动旋转岩石";
  $("canvas").setAttribute(
    "aria-label",
    inCave ? "洞穴横版切面，拖动光源" : "洞穴岩石，拖动旋转",
  );
  $("switchPage").textContent = "返回修改材质";
  $("switchPage").href = "#rock";
  $("reset").title = inCave ? "重置洞穴设置，保留岩样" : "重置整套预设";
  $("save").lastChild.textContent = inCave ? "保存洞穴" : "保存本机基准";
  $("saveNote").textContent = inCave
    ? "保存、复制和导出包含岩样与洞穴"
    : "修改会在此浏览器自动暂存";
  $("copy").title = inCave ? "复制岩样与洞穴" : "复制当前五组参数";
  $("restore").disabled = !(inCave
    ? load("savedSurface2", readSection)
    : load("baseline"));
  $("tabs").replaceChildren();
  for (const [k, [title]] of Object.entries(
    gemPage
      ? crystalTabs()
      : arranging
        ? groupsForRoom
        : inCave
          ? caveGroups
          : controls,
  )) {
    const btn = document.createElement("button");
    btn.innerHTML =
      icon(
        k === "gear"
          ? "mesh"
          : k === "pose"
            ? "rotate"
            : k === "cluster"
              ? "mesh"
              : k === "object"
                ? "mesh"
                : k === "library"
                  ? "shape"
                  : k,
      ) + title;
    btn.id = "tab-" + k;
    btn.onclick = () => show(k);
    $("tabs").append(btn);
  }
  if (arranging) {
    $("serial").textContent = "ROOM / 003";
    $("save").lastChild.textContent = "保存房间";
    $("reset").title = "恢复" + rooms[roomHash][3];
    $("restore").disabled = !load(slot(), readScene);
    $("saveNote").textContent = "房间自动暂存 · 导出包含所有已放置素材";
    $("copy").title = "复制完整房间";
    $("switchPage").href = "#cave";
    $("switchPage").textContent = "制作素材";
    $("canvas").setAttribute("aria-label", "房间编排，点选并拖动物体");
  }
  if (puppet()) {
    $("preset").value =
      worker.color.hood === miner.worker.color.hood ? "miner" :
      Object.keys(outfits).find(
        (k) =>
          JSON.stringify(workerDefault(k).color) ===
          JSON.stringify(worker.color),
      ) || "";
    $("preset").setAttribute("aria-label", "工匠装束");
    $("serial").textContent = "ARTISAN  /  01";
    $("instruction").textContent = "水平拖动旋转";
    $("canvas").setAttribute("aria-label", "影子工匠静态人形预览");
    $("switchPage").href = roomHash;
    $("switchPage").textContent = "去房间试摆 →";
    $("reset").title = "还原工匠";
    $("save").lastChild.textContent = "保存工匠";
    $("saveNote").textContent = "静态分件 · 存为素材可保留多个造型";
    $("copy").title = "复制工匠参数";
    $("restore").disabled = !load("workerSaved", readWorker);
    show(gemTab);
    changed();
    return;
  }
  if (gemPage) {
    $("preset").value =
      Object.keys(palettes).find(
        (k) => JSON.stringify(palette(k)) === JSON.stringify(gem.color),
      ) || "";
    $("preset").setAttribute("aria-label", "晶体配色");
    $("serial").textContent = cluster() ? "CLUSTER  /  02" : "CRYSTAL  /  01";
    $("instruction").textContent = "水平拖动旋转";
    $("canvas").setAttribute("aria-label", gemName() + "预览");
    $("switchPage").href = cluster() ? roomHash : "#cluster";
    $("switchPage").textContent = cluster() ? "进入房间编排" : "生成晶簇 →";
    $("reset").title = cluster() ? "重置晶簇分布" : "重置单晶";
    $("save").lastChild.textContent = "保存晶体";
    $("saveNote").textContent = "单晶与晶簇同步 · 存为素材后可在房间放入";
    $("copy").title = "复制晶体参数";
    $("restore").disabled = !load("gemSaved", readGem);
    show(gemTab);
    changed();
    return;
  }
  $("preset").setAttribute("aria-label", "岩样预设");
  show(arranging ? stageTab : inCave ? sectionTab : rockTab);
  changed();
}
window.addEventListener("hashchange", () => {
  if(location.hash==="#mine")return;
  const gemPageBefore = gemPage;
  gemPage = gemRoute();
  gemTab = cluster() ? "cluster" : "shape";
  arranging = Object.hasOwn(rooms, location.hash);
  if (arranging && roomHash !== location.hash) {
    roomHash = location.hash;
    sceneData = openRoom();
    stageTab = "object";
  }
  if (arranging && gemPageBefore) stageTab = "library";
  c = arranging ? sceneData : bench;
  inCave = arranging || location.hash === "#cave";
  loadUI();
});
$("preset").onchange = () => {
  if (puppet()) {
    if ($("preset").value === "miner") worker = readWorker(miner.worker);
    else if ($("preset").value) {
      const { gear, color } = workerDefault($("preset").value);
      Object.assign(worker, { gear, color });
    }
    loadUI();
    return;
  }
  if (gemPage) {
    if ($("preset").value) gem.color = palette($("preset").value);
    loadUI();
    return;
  }
  r = defaults($("preset").value);
  loadUI();
};
$("groupReset").onclick = () => {
  if (gemPage) {
    if (puppet()) worker[tab] = workerDefault()[tab];
    else gem[tab] = fresh()[tab];
    loadUI();
    return;
  }
  if (tab === "lamp") c.lights[c.active] = lamp(c.active);
  else if (tab === "room") c.room = room(c.room.form);
  else if (inCave) c[tab] = sample()[tab];
  else r[tab] = defaults(r.preset)[tab];
  show(tab);
  changed();
};
$("reset").onclick = () => {
  if (gemPage) {
    if (puppet()) worker = workerDefault();
    else if (cluster()) gem.cluster = fresh().cluster;
    else gem = { ...fresh(), cluster: gem.cluster };
    loadUI();
    return;
  }
  if (arranging) {
    if (!confirm("恢复示例房间？当前编排会被替换，已保存的房间不受影响。"))
      return;
    c = rooms[roomHash][0]();
  } else if (inCave) c = sample();
  else r = defaults(r.preset);
  loadUI();
  notify(
    arranging
      ? "已恢复" + rooms[roomHash][3]
      : inCave
        ? "已重置洞穴，保留当前岩样"
        : "已还原当前预设",
  );
};
$("save").onclick = () => {
  const ok = puppet()
    ? save("workerSaved", worker)
    : gemPage
      ? save("gemSaved", gem)
      : arranging
        ? save(slot(), c)
        : inCave
          ? save("savedSurface2", sectionData())
          : save("baseline");
  if (ok) {
    $("restore").disabled = false;
    notify(
      gemPage
        ? puppet()
          ? "工匠已保存"
          : "已保存单晶与晶簇"
        : arranging
          ? "房间已保存"
          : inCave
            ? "洞穴与岩样已在本机保存"
            : "已保存本机基准 · 可随时读取",
    );
  } else notify("保存失败，请导出 JSON");
};
$("restore").onclick = () => {
  if (gemPage) {
    if (puppet()) worker = load("workerSaved", readWorker) || worker;
    else gem = load("gemSaved", readGem) || gem;
    loadUI();
    return;
  }
  if (arranging) {
    const d = load(slot(), readScene);
    if (d) {
      c = d;
      loadUI();
      notify("已读取房间");
    }
    return;
  }
  if (inCave) {
    const data = load("savedSurface2", readSection);
    if (!data) return;
    r = data.rock;
    c = data.cave;
  } else {
    const data = load("baseline");
    if (!data) return;
    r = identify(data);
  }
  loadUI();
  notify(inCave ? "已读取洞穴与岩样" : "已读取本机基准");
};
$("wire").onclick = () => {
  wire = !wire;
  $("wire").setAttribute("aria-pressed", wire);
  refresh();
};
for (const m of ["cave", "plain"])
  $("mode-" + m).onclick = () => {
    mode = m;
    for (const id of ["cave", "plain"])
      $("mode-" + id).setAttribute("aria-pressed", m === id);
    refresh();
  };
let drag;
canvas.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  canvas.setPointerCapture(e.pointerId);
  drag = [e.clientX, gemPage ? edited().camera.rotation : r.shape.rotation];
  if (inCave) {
    const b = canvas.getBoundingClientRect(),
      f = frame(c, b.width / b.height);
    drag = [e.clientX, e.clientY, c.view.x, c.view.y, f.w / b.width];
    if (tab === "object") {
      const i = pick(
        c,
        f.x + (e.clientX - b.left - b.width / 2) * drag[4],
        f.y - (e.clientY - b.top - b.height / 2) * drag[4],
      );
      if (i >= 0) {
        c.selected = i;
        const o = c.items[i];
        drag[5] = o;
        drag[2] = o.x;
        drag[3] = o.y;
        show(tab);
        changed();
      }
    }
    if (tab === "lamp") {
      const i = c.lights.findIndex(
        (l) =>
          Math.hypot(
            (l.x - f.x) / drag[4] + b.left + b.width / 2 - e.clientX,
            (f.y - l.y) / drag[4] + b.top + b.height / 2 - e.clientY,
          ) < 17,
      );
      if (i >= 0) {
        c.active = i;
        show(tab);
        changed();
      } else moveLamp(e);
    }
  }
};
canvas.onlostpointercapture = () => {
  drag = null;
};
function moveLamp(e) {
  const b = canvas.getBoundingClientRect(),
    v = frame(c, b.width / b.height);
  const x = v.x + ((e.clientX - b.x) / b.width - 0.5) * v.w;
  const y = v.y + (0.5 - (e.clientY - b.y) / b.height) * v.h;
  const target = drag[5] || (tab === "lamp" ? c.lights[c.active] : c.view);
  const clamp = (a, m) => Math.max(-m, Math.min(m, Math.round(a * 10) / 10));
  if (tab === "lamp") {
    target.x = clamp(x, 150);
    target.y = clamp(y, 150);
  } else if (drag[5]) {
    target.x = clamp(drag[2] + (e.clientX - drag[0]) * drag[4], 150);
    target.y = clamp(drag[3] - (e.clientY - drag[1]) * drag[4], 150);
  } else {
    target.x = clamp(drag[2] - (e.clientX - drag[0]) * drag[4], 150);
    target.y = clamp(drag[3] + (e.clientY - drag[1]) * drag[4], 150);
  }
  if (drag[5] || tab === "lamp" || tab === "view")
    for (let axis of ["x", "y"]) {
      const n = $(tab + "-" + axis),
        s = n.closest(".field").querySelector("input[type=range]");
      n.value = s.value = target[axis];
      s.style.setProperty(
        "--pct",
        (100 * (+s.value - s.min)) / (s.max - s.min) + "%",
      );
    }
  changed();
}
canvas.onpointermove = (e) => {
  if (!drag || !e.isPrimary) return;
  if (inCave) return moveLamp(e);
  const a = Math.round(
    drag[1] + ((e.clientX - drag[0]) * 180) / canvas.clientWidth,
  );
  if (gemPage) {
    edited().camera.rotation = ((((a + 180) % 360) + 360) % 360) - 180;
    if (tab === "camera") {
      const t = $("camera-rotation"),
        bar = t.closest(".field").querySelector("input[type=range]");
      t.value = bar.value = edited().camera.rotation;
      bar.style.setProperty(
        "--pct",
        (edited().camera.rotation + 180) / 3.6 + "%",
      );
    }
    changed();
    return;
  }
  r.shape.rotation = ((((a + 180) % 360) + 360) % 360) - 180;
  if (tab === "shape") {
    const t = $("shape-rotation"),
      bar = t.closest(".field").querySelector("input[type=range]");
    t.value = bar.value = r.shape.rotation;
    bar.style.setProperty("--pct", (r.shape.rotation + 180) / 3.6 + "%");
  }
  changed();
};
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$("glb").onclick = () =>
  download(
    new Blob([workerGLB(worker)], { type: "model/gltf-binary" }),
    "shadow-artisan.glb",
  );
$("shot").onclick = () => {
  draw();
  canvas.toBlob((blob) =>
    blob
      ? download(
          blob,
          (gemPage
            ? gemPage.slice(1)
            : arranging
              ? "room-1"
              : inCave
                ? "cave-" + c.room.seed
                : "rock-" + r.shape.seed) + ".png",
        )
      : notify("无法输出图片"),
  );
};
const parameterText = () =>
  JSON.stringify(
    gemPage
      ? puppet()
        ? { format: "abyss-keeper/worker-1", worker }
        : { format: "abyss-keeper/crystal-1", gem, cluster: cluster() }
      : arranging
        ? { format: "abyss-keeper/room-1", scene: c, assets: library }
        : inCave
          ? sectionData()
          : r,
    null,
    2,
  ) + "\n";
function selectParameters() {
  const field = $("parameters");
  field.focus();
  field.select();
  field.setSelectionRange(0, field.value.length);
}
$("selectAll").onclick = selectParameters;
$("copy").onclick = async () => {
  const text = parameterText();
  try {
    await navigator.clipboard.writeText(text);
    notify("参数已复制，可粘贴到聊天框");
  } catch {
    $("parameters").value = text;
    $("manual").showModal();
    selectParameters();
  }
};
$("export").onclick = () =>
  download(
    new Blob([parameterText()], { type: "application/json" }),
    gemPage
      ? puppet()
        ? "worker.json"
        : "crystal.json"
      : arranging
        ? "room.json"
        : inCave
          ? "cave.json"
          : "rules.json",
  );
$("import").onclick = () => $("file").click();
$("file").onchange = async () => {
  const f = $("file").files[0];
  if (!f) return;
  try {
    if (f.size > 4194304) throw Error("文件超过 4 MB");
    const data = JSON.parse(await f.text());
    if (data.format === "abyss-keeper/worker-1") {
      worker = readWorker(data.worker);
      save("workerDraft", worker);
      if (!puppet()) location.hash = "#worker";
      else loadUI();
      return;
    }
    if (data.format === "abyss-keeper/crystal-1") {
      gem = readGem(data.gem);
      save("gemDraft", gem);
      const target = data.cluster ? "#cluster" : "#crystal";
      if (location.hash !== target) location.hash = target;
      else loadUI();
      return;
    }
    if (data.format === "abyss-keeper/room-1") {
      const next = readScene(data.scene),
        incoming = (data.assets || []).map(readAsset);
      const seen = new Set(library.map((x) => JSON.stringify(x)));
      const updated = library.concat(
        incoming.filter((a) => !seen.has(JSON.stringify(a))),
      );
      if (!save("materials4", updated)) throw Error("素材存储空间不足");
      library = updated;
      gemPage = "";
      sceneData = next;
      c = next;
      arranging = inCave = true;
      location.hash = roomHash;
      loadUI();
      notify("已载入房间与素材");
      return;
    }
    if (data.format === "abyss-keeper/cave-1") {
      r = identify(readRules(data.rock));
      if (gemPage) {
        save("draft");
        location.hash = "#rock";
        return;
      }
      loadUI();
      notify("已提取旧版岩样，保留当前连续岩体");
      return;
    }
    if (data.format === "abyss-keeper/cave-2") {
      const next = readSection(data);
      r = next.rock;
      gemPage = "";
      bench = c = next.cave;
      arranging = false;
      inCave = true;
      location.hash = "#cave";
    } else {
      r = identify(readRules(data));
      if (gemPage) {
        save("draft");
        location.hash = "#rock";
        return;
      }
    }
    loadUI();
    notify("规则已导入");
  } catch (e) {
    notify(e instanceof SyntaxError ? "JSON 格式错误" : e.message);
  } finally {
    $("file").value = "";
  }
};
$("example").onclick = () => {
  r = defaults("slate");
  c = sample();
  sectionTab = "room";
  loadUI();
  notify("已载入裂岩厅 · 50269");
};
$("collect").onclick = () => {
  $("assetName").value =
    (gemPage ? gemName() : inCave ? names[c.room.form] : presets[r.preset][0]) +
    " · " +
    (library.length + 1);
  $("newAsset").showModal();
  $("assetName").select();
};
$("cancelAsset").onclick = () => $("newAsset").close();
$("assetForm").onsubmit = (e) => {
  e.preventDefault();
  const name = $("assetName").value.trim();
  if (!name) return;
  const next = [
    gemPage ? currentGem(name) : asset(name, r, inCave ? c.room : null),
    ...library,
  ];
  $("newAsset").close();
  if (save("materials4", next)) {
    library = next;
    notify("已保存 · 房间编排 → 素材");
  } else notify("存储空间不足，请先导出房间");
};
function panel() {
  const root = $("fields");
  const node = (parent, tag, text, cls) => {
    const el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    parent.append(el);
    return el;
  };
  const button = (parent, text, fn, cls) => {
    const b = node(parent, "button", text, cls);
    b.onclick = () => {
      fn();
      changed();
    };
    return b;
  };
  const size = (o) => {
    const d = dimensions(o);
    return (
      [d.width, d.height, d.depth]
        .map((n) => +(n * (o.scale || 1)).toFixed(2))
        .join(" × ") + " m"
    );
  };
  function focus(o) {
    const d = dimensions(o);
    const m = matrix(o).elements;
    const extent = (i) =>
      Math.abs(m[i]) * d.width +
      Math.abs(m[i + 4]) * d.height +
      Math.abs(m[i + 8]) * d.depth;
    c.view.x = o.x;
    c.view.y = o.y;
    const v = frame(
      { ...c, view: { ...c.view, zoom: 1 } },
      canvas.width / canvas.height,
    );
    c.view.zoom = Math.max(
      0.05,
      Math.min(
        5,
        Math.floor(80 * Math.min(v.w / extent(0), v.h / extent(1))) / 100,
      ),
    );
  }
  function place(o) {
    if (c.items.length >= 150) return notify("已达到 150 件上限");
    c.selected = c.items.length;
    c.items.push(o);
    const d = dimensions(o);
    if (Math.max(d.width, d.height) * o.scale * c.view.zoom > 22) focus(o);
    show("object");
  }
  if (tab === "library") {
    function row(a, i) {
      const line = node(root, "div", "", "assetRow");
      const desc = node(line, "div", "");
      node(desc, "strong", a.name);
      node(desc, "small", size(a));
      button(
        line,
        "放入",
        () =>
          place(
            instance(
              a,
              c.view.x,
              c.view.y,
              c.cut.enabled
                ? Math.max(
                    -150,
                    Math.min(
                      150,
                      Math.floor(
                        (c.cut.z -
                          (a.gem || a.worker
                            ? dimensions(a).depth / 2 + 0.05
                            : 0.5)) *
                          10,
                      ) / 10,
                    ),
                  )
                : 3,
            ),
          ),
        "primary",
      );
      if (i >= 0 && a.worker)
        button(line, "调参", () => {
          if (!confirm("替换当前工匠草稿？已保存的素材不受影响。")) return;
          worker = readWorker(a.worker);
          save("workerDraft", worker);
          location.hash = "#worker";
        });
      if (i >= 0 && a.gem)
        button(line, "调参", () => {
          if (
            !confirm(
              "将这份素材载入晶体工坊？当前晶体草稿会被替换，已保存的素材和房间不变。",
            )
          )
            return;
          gem = readGem(a.gem);
          save("gemDraft", gem);
          location.hash = a.cluster ? "#cluster" : "#crystal";
        });
      if (i >= 0)
        button(line, "移除", () => {
          if (!confirm("从素材库移除「" + a.name + "」？已放置的实例会保留。"))
            return;
          const next = library.filter((_, j) => i !== j);
          if (save("materials4", next)) {
            library = next;
            show(tab);
          }
        });
    }
    node(
      root,
      "p",
      library.length
        ? "本机素材 · " + library.length
        : "在工匠、晶体或岩石页面点击「存为素材」即可加入。",
      "subnote",
    );
    node(root, "p", "当前工匠 · 实时预设", "subnote");
    row(workerAsset("影子工匠", worker), -1);
    library.forEach(row);
    node(root, "p", "当前晶体 · 实时预设", "subnote");
    row(gemAsset("单晶", gem, false), -1);
    row(gemAsset("晶簇", gem, true), -1);
    node(root, "p", "内置素材", "subnote");
    defaultAssets.forEach((a) => row(a, -1));
  } else {
    const grid = node(root, "div", "", "objectActions");
    button(grid, "＋ 放入素材", () => show("library"), "primary");
    button(grid, "恢复示例", () => $("reset").click());
    button(grid, "清空房间", () => {
      if (confirm("清空当前编排？不会移除素材库和保存的房间。")) {
        c.items = [];
        c.selected = 0;
        show(tab);
      }
    });
    const tools = node(root, "div", "", "objectActions");
    const select = node(tools, "select", "", "itemSelect");
    select.setAttribute("aria-label", "切换房间草稿");
    for (const [key, value] of Object.entries(rooms))
      select.add(new Option(value[3], key));
    select.value = roomHash;
    select.onchange = () => (location.hash = select.value);
    const toggle = button(
      tools,
      c.cut.enabled ? "黑色剖切 · 开" : "黑色剖切 · 关",
      () => {
        c.cut.enabled = !c.cut.enabled;
        show(tab);
      },
      c.cut.enabled ? "primary" : "",
    );
    toggle.setAttribute("aria-pressed", c.cut.enabled);
    if (c.cut.enabled) {
      field("z", ["剖切深度", -250, 250, 0.05, "m"], c.cut);
      node(
        root,
        "p",
        "全室共用切面。向左拖，剖得更深。岩体完全越过切面后会消失。",
        "subnote",
      );
    }
    if (!c.items.length) {
      node(root, "p", "房间为空。请从素材库放入切面或石块。", "subnote");
      return;
    }
    const list = node(root, "select", "", "itemSelect");
    list.setAttribute("aria-label", "选择房间物体");
    c.items.forEach((o, i) =>
      list.add(
        new Option(i + 1 + " · " + o.name + (o.hidden ? "（隐藏）" : ""), i),
      ),
    );
    list.value = c.selected;
    list.onchange = () => {
      c.selected = +list.value;
      show(tab);
      changed();
    };
    const o = c.items[c.selected];
    const bar = node(root, "div", "", "objectActions");
    button(bar, "聚焦", () => focus(o));
    button(bar, o.hidden ? "显示" : "隐藏", () => {
      o.hidden = !o.hidden;
      show(tab);
    });
    button(bar, "复制", () =>
      place({
        ...clone(o),
        hidden: false,
        x: Math.min(150, +(o.x + 0.5).toFixed(1)),
      }),
    );
    button(bar, "删除", () => {
      c.items.splice(c.selected, 1);
      c.selected = Math.max(0, c.selected - 1);
      show(tab);
    });
    const itemSize = node(root, "p", size(o), "subnote");
    itemSize.id = "itemSize";
    itemSize.update = () => (itemSize.textContent = size(o));
    const presets = node(root, "div", "", "directions");
    directions.forEach((name, i) =>
      button(presets, "朝" + name, () => {
        const scroll = $("scroll").scrollTop;
        orient(o, i);
        show(tab);
        $("scroll").scrollTop = scroll;
      }),
    );
    for (const [k, v] of Object.entries(transform)) field(k, v);
    node(
      root,
      "p",
      "拖动岩体改变位置，拖空白处平移。前后位置越大越靠近镜头。选不到的物体可以从上方列表选择。",
      "subnote",
    );
  }
  $("scroll").scrollTop = 0;
}

save("visited", true);
$("hallPlate").addEventListener("load", refresh);
loadUI();
new ResizeObserver(refresh).observe(canvas);
}
