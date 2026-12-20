export const offsets = [-9.8, 13.4];
// The work points use the same horizontal translations as the room meshes.
function deposits(dx, first, second, a, b) {
  const x = dx - 1.5,
    y = dx + 3.4;
  return [
    {
      id: first,
      name: "黄水晶",
      x,
      stand: x - 1.46,
      hits: a,
      color: "#ffbe60",
    },
    {
      id: second,
      name: "火水晶",
      x: y,
      stand: y - 1.12,
      hits: b,
      color: "#ff8250",
    },
  ];
}
export const sites = [
  ...deposits(offsets[0], "amber", "azure", 6, 7),
  { id: "wall", name: "隔墙", x: 0, stand: -3.35, hits: 9, color: "#ffda9d" },
  ...deposits(offsets[1], "amethyst", "sun", 8, 7),
];
export const period = 0.74;
export function newMine() {
  return {
    time: 0,
    jobs: sites.map((s) => ({ ...s, left: s.hits, queued: false })),
    crew: [-16.1, -14.2, -9.1].map((x, i) => ({
      x,
      dir: i === 0 ? -1 : 1,
      job: null,
      phase: 0,
      step: 0,
      mode: "idle",
    })),
    queue: [],
    ore: 0,
  };
}
export const connected = (s) => s.jobs[2].left === 0;
export function order(s, id) {
  const j = s.jobs.find((j) => j.id === id);
  if (!j?.left) return "empty";
  if (j.queued || s.crew.some((w) => w.job === j)) return "assigned";
  if (
    j.x > 0 &&
    !connected(s) &&
    !s.jobs[2].queued &&
    !s.crew.some((w) => w.job === s.jobs[2])
  )
    return "locked";
  s.queue.push(j);
  j.queued = true;
  dispatch(s);
  return j.queued ? "queued" : "sent";
}
function dispatch(s) {
  for (const j of [...s.queue]) {
    if (j.x > 0 && !connected(s)) continue;
    const w = s.crew
      .filter((w) => !w.job)
      .sort((a, b) => Math.abs(a.x - j.stand) - Math.abs(b.x - j.stand))[0];
    if (!w) return;
    s.queue.splice(s.queue.indexOf(j), 1);
    j.queued = false;
    Object.assign(w, {
      job: j,
      mode: "walk",
      phase: 0,
      dir: Math.sign(j.stand - w.x) || 1,
    });
  }
}
export function tick(s, dt, emit = () => {}) {
  s.time += dt;
  for (const w of s.crew) {
    const j = w.job;
    if (!j) continue;
    if (w.mode === "walk") {
      const dx = j.stand - w.x,
        dist = Math.min(dt * 4.1, Math.abs(dx));
      w.x += Math.sign(dx) * dist;
      w.step += dist;
      if (Math.abs(dx) <= dist + 0.0001) {
        w.x = j.stand;
        w.dir = Math.sign(j.x - w.x);
        w.mode = "dig";
        w.phase = 0;
      }
      continue;
    }
    const old = w.phase;
    w.phase += dt;
    if (old < period * 0.625 && w.phase >= period * 0.625) {
      j.left--;
      if (j.id !== "wall") s.ore++;
      if (!j.left) {
        w.job = null;
        w.mode = "idle";
      }
      emit(j, w);
    }
    w.phase %= period;
  }
  dispatch(s);
}
