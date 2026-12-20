import { defaults, presets, readRules, controls } from "./settings.js";
import { stage } from "./stage.js";

const $ = (id) => document.getElementById(id);
const icons = {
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
function load(k) {
  try {
    return readRules(JSON.parse(localStorage.getItem(prefix + k)));
  } catch {
    return null;
  }
}
function save(k) {
  try {
    localStorage.setItem(prefix + k, JSON.stringify(r));
    return true;
  } catch {
    $("saveNote").textContent = "浏览器存储不可用，请导出 JSON";
    return false;
  }
}
let r = load("draft") || defaults(),
  tab = "shape",
  mode = "cave",
  wire = false,
  timer,
  raf;
const canvas = $("canvas");
let paint;
try {
  paint = stage(canvas);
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
  const result = paint(r, mode, wire);
  if (!result) return;
  $("stats").textContent = result[0] + " 个切面  ·  " + result[1] + " 个三角形";
  $("csm").textContent = "CSM 3 × " + r.light.resolution;
  $("size").textContent = canvas.width + " × " + canvas.height;
}
function refresh() {
  if (!raf) raf = requestAnimationFrame(draw);
}
function changed() {
  save("draft");
  refresh();
}
function field(k, [label, min, max, step, unit]) {
  const el = document.createElement("div");
  el.className =
    "field" +
    (["facets", "fill", "rim", "shafts", "pixels"].includes(k) ? " break" : "");
  const name = tab + "-" + k;
  el.innerHTML = '<label for="' + name + '">' + label + "</label>";
  const group = r[tab];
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
      dice.innerHTML = icon("dice") + "换一块";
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
  for (const t of $("tabs").children)
    t.setAttribute("aria-pressed", t.id === "tab-" + g);
  $("caption").textContent = controls[g][1];
  $("fields").replaceChildren();
  Object.entries(controls[g][2]).forEach(([k, def]) => field(k, def));
  $("scroll").scrollTop = 0;
}
function loadUI() {
  $("preset").value = r.preset;
  $("title").textContent = presets[r.preset][0];
  $("restore").disabled = !load("baseline");
  show(tab);
  changed();
}
for (const [k, [title]] of Object.entries(presets))
  $("preset").add(new Option(title, k));
for (const [k, [title]] of Object.entries(controls)) {
  const btn = document.createElement("button");
  btn.innerHTML = icon(k) + title;
  btn.id = "tab-" + k;
  btn.onclick = () => show(k);
  $("tabs").append(btn);
}
$("preset").onchange = () => {
  r = defaults($("preset").value);
  loadUI();
};
$("groupReset").onclick = () => {
  r[tab] = defaults(r.preset)[tab];
  show(tab);
  changed();
};
$("reset").onclick = () => {
  r = defaults(r.preset);
  loadUI();
  notify("已还原当前预设");
};
$("save").onclick = () => {
  if (save("baseline")) {
    $("restore").disabled = false;
    notify("已保存本机基准 · 可随时读取");
  } else notify("保存失败，请导出 JSON");
};
$("restore").onclick = () => {
  const d = load("baseline");
  if (d) {
    r = d;
    loadUI();
    notify("已读取本机基准");
  }
};
$("wire").onclick = () => {
  wire = !wire;
  $("wire").setAttribute("aria-pressed", wire);
  refresh();
};
for (const m of ["cave", "plain"])
  $(m).onclick = () => {
    mode = m;
    for (const id of ["cave", "plain"])
      $(id).setAttribute("aria-pressed", m === id);
    refresh();
  };
let drag;
canvas.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  canvas.setPointerCapture(e.pointerId);
  drag = [e.clientX, r.shape.rotation];
};
canvas.onlostpointercapture = () => {
  drag = null;
};
canvas.onpointermove = (e) => {
  if (!drag || !e.isPrimary) return;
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
      ? download(blob, "rock-" + r.shape.seed + ".png")
      : notify("无法输出图片"),
  );
};
const parameterText = () => JSON.stringify(r, null, 2) + "\n";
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
    "rules.json",
  );
$("import").onclick = () => $("file").click();
$("file").onchange = async () => {
  const f = $("file").files[0];
  if (!f) return;
  try {
    if (f.size > 65536) throw Error("文件超过 64 KB");
    const data = readRules(JSON.parse(await f.text()));
    r = data;
    loadUI();
    notify("规则已导入");
  } catch (e) {
    notify(e instanceof SyntaxError ? "JSON 格式错误" : e.message);
  } finally {
    $("file").value = "";
  }
};
loadUI();
new ResizeObserver(refresh).observe(canvas);
