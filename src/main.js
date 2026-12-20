import { defaults, presets, readRules, controls } from "./settings.js";
import { stage } from "./stage.js";

import {
  caveDefaults,
  caveGroups,
  readCave,
  frame,
  names,
  room,
  lamp,
} from "./layout.js";
import { fallback } from "./fallback.js";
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
const stored = load("draft");
const firstVisit = !load("visited", (v) => v === true);
let r = identify(
    !stored ||
      (firstVisit && JSON.stringify(stored) === JSON.stringify(defaults()))
      ? defaults("slate")
      : stored,
  ),
  c = load("surface3", readCave) || caveDefaults(),
  inCave = location.hash === "#cave",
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
function draw() {
  raf = 0;
  if (!paint) return;
  const result = paint(r, mode, wire, inCave ? c : null);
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
  save("draft");
  save("surface3", c);
  if (!inCave) {
    const m = r.material;
    $("hintStyle").textContent = styleLabel(m);
  }
  refresh();
}
function field(k, [label, min, max, step, unit]) {
  const el = document.createElement("div");
  el.className =
    "field" +
    (["facets", "fill", "rim", "shafts", "pixels"].includes(k) ? " break" : "");
  const name = tab + "-" + k;
  el.innerHTML = '<label for="' + name + '">' + label + "</label>";
  const group = tab === "lamp" ? c.lights[c.active] : (inCave ? c : r)[tab];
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
    const sync = () => {
      range.value = group[k];
      num.value = group[k];
      range.style.setProperty(
        "--pct",
        (100 * (group[k] - min)) / (max - min) + "%",
      );
    };
    sync();
    range.oninput = () => {
      group[k] = +range.value;
      sync();
      changed();
    };
    num.onchange = () => {
      if (num.value !== "") {
        range.value = num.value;
        group[k] = +range.value;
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
      dice.innerHTML = icon("dice") + (inCave ? "换岩面" : "换一块");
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
  if (inCave) sectionTab = g;
  else rockTab = g;
  const groups = inCave ? caveGroups : controls;
  for (const t of $("tabs").children)
    t.setAttribute("aria-pressed", t.id === "tab-" + g);
  $("caption").textContent = groups[g][1];
  $("fields").replaceChildren();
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
  if (inCave) {
    help.textContent = {
      room: "切换形态会载入该形态的默认尺寸。五种岩体都使用一张连续网格，材质沿用岩样工坊。",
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

for (const [k, [title]] of Object.entries(presets))
  $("preset").add(new Option(title, k));
function loadUI() {
  document.body.classList.toggle("section", inCave);
  for (const [key, isActive] of [
    ["rockPage", !inCave],
    ["cavePage", inCave],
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
  for (const [k, [title]] of Object.entries(inCave ? caveGroups : controls)) {
    const btn = document.createElement("button");
    btn.innerHTML = icon(k) + title;
    btn.id = "tab-" + k;
    btn.onclick = () => show(k);
    $("tabs").append(btn);
  }
  show(inCave ? sectionTab : rockTab);
  changed();
}
window.addEventListener("hashchange", () => {
  inCave = location.hash === "#cave";
  loadUI();
});
$("preset").onchange = () => {
  r = defaults($("preset").value);
  loadUI();
};
$("groupReset").onclick = () => {
  if (tab === "lamp") c.lights[c.active] = lamp(c.active);
  else if (tab === "room") c.room = room(c.room.form);
  else if (inCave) c[tab] = caveDefaults()[tab];
  else r[tab] = defaults(r.preset)[tab];
  show(tab);
  changed();
};
$("reset").onclick = () => {
  if (inCave) c = caveDefaults();
  else r = defaults(r.preset);
  loadUI();
  notify(inCave ? "已重置洞穴，保留当前岩样" : "已还原当前预设");
};
$("save").onclick = () => {
  const ok = inCave ? save("savedSurface2", sectionData()) : save("baseline");
  if (ok) {
    $("restore").disabled = false;
    notify(inCave ? "洞穴与岩样已在本机保存" : "已保存本机基准 · 可随时读取");
  } else notify("保存失败，请导出 JSON");
};
$("restore").onclick = () => {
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
  drag = [e.clientX, r.shape.rotation];
  if (inCave) {
    const b = canvas.getBoundingClientRect(),
      f = frame(c, b.width / b.height);
    drag = [e.clientX, e.clientY, c.view.x, c.view.y, f.w / b.width];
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
  const target = tab === "lamp" ? c.lights[c.active] : c.view;
  const clamp = (a, m) => Math.max(-m, Math.min(m, Math.round(a * 10) / 10));
  if (tab === "lamp") {
    target.x = clamp(x, 12);
    target.y = clamp(y, 10);
  } else {
    target.x = clamp(drag[2] - (e.clientX - drag[0]) * drag[4], 10);
    target.y = clamp(drag[3] + (e.clientY - drag[1]) * drag[4], 8);
  }
  if (tab === "lamp" || tab === "view")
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
$("shot").onclick = () => {
  draw();
  canvas.toBlob((blob) =>
    blob
      ? download(
          blob,
          (inCave ? "cave-" + c.room.seed : "rock-" + r.shape.seed) + ".png",
        )
      : notify("无法输出图片"),
  );
};
const parameterText = () =>
  JSON.stringify(inCave ? sectionData() : r, null, 2) + "\n";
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
    inCave ? "cave.json" : "rules.json",
  );
$("import").onclick = () => $("file").click();
$("file").onchange = async () => {
  const f = $("file").files[0];
  if (!f) return;
  try {
    if (f.size > 65536) throw Error("文件超过 64 KB");
    const data = JSON.parse(await f.text());
    if (data.format === "abyss-keeper/cave-1") {
      r = identify(readRules(data.rock));
      loadUI();
      notify("已提取旧版岩样，保留当前连续岩体");
      return;
    }
    if (data.format === "abyss-keeper/cave-2") {
      const next = readSection(data);
      r = next.rock;
      c = next.cave;
      if (!inCave) location.hash = "#cave";
    } else r = identify(readRules(data));
    loadUI();
    notify("规则已导入");
  } catch (e) {
    notify(e instanceof SyntaxError ? "JSON 格式错误" : e.message);
  } finally {
    $("file").value = "";
  }
};
save("visited", true);
$("hallPlate").addEventListener("load", refresh);
loadUI();
new ResizeObserver(refresh).observe(canvas);
