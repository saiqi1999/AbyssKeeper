import page from "./mine.html";
import style from "./mine.css";
import { makeAtlas, width, height, floor } from "./mine-art.js";
import { newMine, order, connected, tick, period } from "./mining.js";
import { random } from "./stone.js";
export async function play() {
  document.title = "裂岩矿厅 · Abyss Keeper";
  document.body.className = "mining";
  const plate = document.getElementById("hallPlate");
  document.body.innerHTML = page;
  document.body.prepend(plate);
  const css = document.createElement("style");
  css.textContent = style;
  document.head.append(css);
  const $ = (id) => document.getElementById(id);
  const ctx = $("game").getContext("2d"),
    rand = random(1343);
  const particles = [],
    text = [],
    buttons = [];
  let state = newMine(),
    speed = 1,
    paused = false,
    until = 0,
    hover = null,
    atlas,
    win = false,
    blast = -5;
  const viewport = document.querySelector(".mine-screen");
  const motes = Array.from({ length: 65 }, () => [
    rand() * width - width / 2,
    rand() * 6,
    rand(),
  ]);
  function message(msg, duration = 1.7) {
    $("mine-msg").textContent = msg;
    until = performance.now() + duration * 1000;
  }
  function update() {
    const active = state.crew.filter((w) => w.job).length;
    $("busy").textContent = active + "/3";
    $("stock").textContent = state.ore;
    $("rooms").textContent = connected(state)
      ? "已连通 · 大矿室"
      : "双室 · 尚未连通";
    win = state.jobs.every((j) => !j.left);
    $("guide").textContent = win
      ? "全部开采完毕 · 共获得 " + state.ore + " 块矿石"
      : paused
        ? "已暂停 · 可以继续派工"
        : connected(state)
          ? "矿道已通，点击晶矿继续采集"
          : state.jobs[2].left < 9 ||
              state.crew.some((w) => w.job?.id === "wall")
            ? "开凿中 · 可提前点选右室晶矿"
            : "点击晶矿派工，点击中央岩墙打通两室";
    $("pause").textContent = paused ? "▶" : "Ⅱ";
    $("pause").setAttribute("aria-label", paused ? "继续" : "暂停");
    $("speed").textContent = speed + "×";
    state.jobs.forEach((j, i) => {
      const b = buttons[i],
        w = state.crew.find((w) => w.job === j),
        locked = j.x > 0 && !connected(state);
      b.hidden = !j.left;
      b.classList.toggle("locked", locked && !j.queued);
      b.classList.toggle("active", !!w);
      b.style.setProperty("--progress", (1 - j.left / j.hits) * 100 + "%");
      const label = j.queued
        ? "排队中"
        : w
          ? w.mode === "walk"
            ? "前往中"
            : (j.id === "wall" ? "破墙 " : "开采 ") +
              Math.round((1 - j.left / j.hits) * 100) +
              "%"
          : j.id === "wall"
            ? "⛏ 凿通岩墙"
            : (locked ? "◇ " : "") + j.name;
      b.firstChild.textContent = label;
      b.setAttribute(
        "aria-label",
        (j.x < 0 ? "左室" : j.x > 0 ? "右室" : "中央") + j.name + " · " + label,
      );
    });
  }
  state.jobs.forEach((j, i) => {
    const b = document.createElement("button");
    b.append(document.createElement("span"));
    b.style.left = 50 + (j.x * 100) / width + "%";
    b.style.bottom = "22%";
    b.style.width = i === 2 ? "14%" : "9%";
    b.style.height = i === 2 ? "47%" : "20%";
    b.style.setProperty("--color", j.color);
    if (i === 2) b.className = "wall";
    b.onpointerenter = () => (hover = i);
    b.onpointerleave = () => (hover = null);
    b.onclick = () => {
      const result = order(state, j.id);
      if (result === "locked") message("岩墙阻挡去路，先点击中间的岩墙");
      else if (result === "queued")
        message("已排队 · 通路和矿工就绪后自动开采");
      else if (result === "assigned") message("已派工");
      else if (result === "sent") message(paused ? "已派工，点击 ▶ 继续" : "");
      update();
    };
    buttons.push(b);
    $("targets").append(b);
  });
  $("pause").onclick = () => {
    paused = !paused;
    update();
  };
  $("speed").onclick = () => {
    speed = speed === 1 ? 2 : 1;
    update();
  };
  $("restart").onclick = () => {
    $("again").returnValue = "";
    $("again").showModal();
  };
  $("again").onclose = () => {
    if ($("again").returnValue !== "restart") return;
    state = newMine();
    particles.length = text.length = 0;
    blast = -5;
    speed = 1;
    paused = false;
    hover = null;
    viewport.scrollLeft = 0;
    message("");
    update();
    if (atlas) render(0);
  };
  function burst(x, y, color, n, shards = false) {
    for (let i = 0; i < n; i++)
      particles.push({
        x,
        y,
        color,
        vx: rand() * 4 - 2,
        vy: rand() * 3.7 + 0.5,
        age: 0,
        size: (shards ? 0.3 : 0.084) * (0.35 + rand()),
        life: shards ? 1.1 : 0.62,
      });
  }
  function strike(j, w) {
    const wall = j.id === "wall",
      x = w.x + w.dir * 0.74;
    burst(x, atlas.ground(w.x) + 0.59, j.color, 11);
    if (!wall)
      text.push({
        x: j.x,
        y: atlas.ground(j.x) + 1.65,
        age: 0,
        color: j.color,
      });
    if (!j.left) {
      if (wall) {
        blast = state.time;
        for (let k = 0; k < 48; k++)
          burst(
            rand() * 5 - 2.5,
            floor + rand() * 9,
            k % 2 ? "#716956" : "#49546c",
            1,
            true,
          );
        message("岩墙已打通 · 两室合一", 2.3);
        if (viewport.scrollWidth > viewport.clientWidth)
          viewport.scrollTo({ left: viewport.scrollWidth, behavior: "smooth" });
      } else burst(j.x, atlas.ground(j.x) + 0.45, j.color, 24);
    }
  }
  function glow(x, y, r, c, a) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, c + "00");
    ctx.globalAlpha = a;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
  }
  function render(dt) {
    const t = state.time,
      collapse = t - blast;
    let dirty = false;
    const moving = state.crew.filter((w) => w.mode === "walk");
    for (let rest = dt; rest > 0; rest -= 0.05)
      tick(state, Math.min(rest, 0.05), (j, w) => {
        strike(j, w);
        dirty = true;
      });
    if (dirty || moving.some((w) => w.mode !== "walk")) update();
    const f = $("game").width / width;
    ctx.setTransform(f, 0, 0, f, 800, 400);
    ctx.save();
    if (collapse < 0.34)
      ctx.translate(
        Math.sin(collapse * 97) * (0.34 - collapse) * 0.28,
        Math.sin(collapse * 81) * (0.34 - collapse) * 0.15,
      );
    ctx.drawImage(atlas.terrain(state), -width / 2, -height / 2, width, height);
    const shade = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
    shade.addColorStop(0, "#000000");
    shade.addColorStop(0.17, "#0000");
    shade.addColorStop(0.78, "#0000");
    shade.addColorStop(0.91, "#000000");
    ctx.fillStyle = shade;
    ctx.fillRect(-width / 2, -height / 2, width, height);
    for (const [x, y, u] of motes) {
      if (!connected(state) && Math.abs(x) < 3.5) continue;
      ctx.fillStyle =
        "rgba(255,220,156," +
        (0.26 + 0.21 * Math.sin(3 * u + t * 1.5 + x)) +
        ")";
      ctx.fillRect(
        x + 0.2 * Math.sin(t * 0.6 + y),
        2.8 - ((y + t * (0.04 + 0.1 * u)) % 6),
        0.025 + 0.02 * u,
        0.025 + 0.02 * u,
      );
    }
    for (const [i, j] of state.jobs.entries()) {
      if (!j.left) continue;
      if (i === 2) {
        ctx.fillStyle = "#000";
        ctx.fillRect(-1.03, -height / 2, 2.06, height);
        const n = j.hits - j.left;
        ctx.lineWidth = 0.035;
        ctx.strokeStyle = "#1b1a2b";
        ctx.lineJoin = "round";
        for (let l = 0; l < n; l++) {
          const y = 5 - l * 1.04;
          ctx.beginPath();
          ctx.moveTo(-2.58, y);
          ctx.lineTo(-1.5, y - 0.18);
          ctx.lineTo(-0.09, y - 0.49);
          ctx.lineTo(0.36, y - 0.56);
          ctx.lineTo(1.6, y - 0.97);
          ctx.stroke();
          ctx.strokeStyle = "#ffd787";
          ctx.lineWidth = 0.017;
          ctx.stroke();
          ctx.strokeStyle = "#1b1a2b";
          ctx.lineWidth = 0.035;
        }
      } else {
        glow(
          j.x,
          -atlas.ground(j.x) - 0.82,
          1.68,
          j.color,
          (hover === i ? 0.4 : 0.16) + 0.045 * Math.cos(t * 2 + i),
        );
        glow(
          j.x - 0.05,
          -atlas.ground(j.x) - (i === 0 || i === 3 ? 1.55 : 0.84),
          0.27,
          j.color,
          0.47 + 0.28 * Math.sin(t * 2.7 + i),
        );
      }
    }
    for (const [i, w] of state.crew.entries()) {
      const frames = atlas.frames[w.mode];
      const phase =
        w.mode === "walk"
          ? w.step / 1.11
          : w.mode === "dig"
            ? w.phase / period
            : t / 2.4 + i * 0.32;
      const frame = frames[Math.floor(phase * frames.length) % frames.length];
      ctx.save();
      ctx.translate(w.x, -atlas.ground(w.x));
      ctx.scale(w.dir, 1);
      ctx.fillStyle = "#03061dbb";
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.45, 0.078, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(frame.image, -1.25 - frame.dx, frame.dy - 1.25, 2.5, 2.5);
      glow(0.41, -0.83, 0.24, "#26faff", 0.14);
      ctx.restore();
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const v = particles[i];
      v.age += dt;
      if (v.age > v.life || v.y < floor - 1.6) {
        particles.splice(i, 1);
        continue;
      }
      v.x += v.vx * dt;
      v.vy -= 9 * dt;
      v.y += v.vy * dt;
      ctx.save();
      ctx.translate(v.x, -v.y);
      ctx.rotate(v.age * 7);
      ctx.globalAlpha = 1 - v.age / v.life;
      ctx.fillStyle = v.color;
      ctx.fillRect(-v.size * 0.5, 0, v.size, v.size * 0.7);
      ctx.restore();
    }
    for (let i = text.length - 1; i >= 0; i--) {
      const v = text[i];
      v.age += dt;
      if (v.age > 0.73) {
        text.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.fillStyle = v.color;
      ctx.globalAlpha = 1 - v.age / 0.73;
      ctx.font = "bold .74px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("+1", v.x, -v.y - v.age * 1.25);
      ctx.restore();
    }
    ctx.restore();
  }
  update();
  await plate.decode().catch(() => {});
  atlas = makeAtlas();
  render(0);
  message("");
  let last = performance.now();
  function loop(now) {
    const elapsed = Math.max(0, Math.min(0.3, (now - last) / 1000));
    last = now;
    if (now > until && until !== Infinity) {
      until = Infinity;
      $("mine-msg").textContent = win ? "矿厅已清空 · ↻ 可重新开采" : "";
    }
    if (!document.hidden && !paused && !$("again").open)
      render(elapsed * speed);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
