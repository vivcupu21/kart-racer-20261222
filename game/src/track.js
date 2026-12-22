// The Monsoon Circuit: one closed spline, sampled once, shared by physics, AI and paint.
// A dirt shortcut chord cuts the big hairpin for drivers brave enough to leave the tarmac.

const CONTROL = [
  [0, -980], [520, -940], [900, -700], [980, -320], [760, -60], [900, 300],
  [700, 640], [300, 560], [120, 860], [-260, 900], [-520, 620], [-900, 700],
  [-1080, 340], [-820, 40], [-980, -360], [-700, -760], [-340, -700],
];

export const TRACK_HALF = 118;          // half the tarmac width, world units
export const SAMPLES = 720;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export const center = [];   // {x,y,tx,ty,nx,ny} tangent + left normal per sample
{
  const n = CONTROL.length, per = Math.floor(SAMPLES / n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < per; j++) {
      const [x, y] = catmull(CONTROL[(i + n - 1) % n], CONTROL[i], CONTROL[(i + 1) % n], CONTROL[(i + 2) % n], j / per);
      center.push({ x, y, tx: 0, ty: 0, nx: 0, ny: 0 });
    }
  }
  const m = center.length;
  for (let i = 0; i < m; i++) {
    const a = center[(i + m - 1) % m], b = center[(i + 1) % m];
    let dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    center[i].tx = dx; center[i].ty = dy; center[i].nx = -dy; center[i].ny = dx;
  }
}
export const N = center.length;
export const at = (i) => center[((i % N) + N) % N];

// Nearest sample to (x,y), searched in a window around `hint` so progress never teleports.
export function nearest(x, y, hint = 0, window = 90) {
  let best = hint, bestD = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = ((hint + k) % N + N) % N, c = center[i];
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}
export function nearestGlobal(x, y) {
  let best = 0, bestD = Infinity;
  for (let i = 0; i < N; i++) {
    const d = (center[i].x - x) ** 2 + (center[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// The shortcut: a dirt chord between two distant samples across the hairpin infield.
export const SHORTCUT = { from: Math.floor(N * 0.30), to: Math.floor(N * 0.415) };
export function onShortcut(x, y) {
  const a = at(SHORTCUT.from), b = at(SHORTCUT.to);
  const abx = b.x - a.x, aby = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / (abx * abx + aby * aby)));
  return Math.hypot(x - (a.x + abx * t), y - (a.y + aby * t)) < 62;
}

// Item rows and boost pads sit at fixed fractions of the lap.
export const ITEM_ROWS = [0.10, 0.34, 0.55, 0.78].map((f) => Math.floor(N * f));
export const BOOST_PADS = [0.205, 0.47, 0.66, 0.92].map((f) => Math.floor(N * f));

// Scenery: palms, lanterns and rocks scattered off-track with a fixed seed.
export const scenery = [];
{
  let seed = 20261222;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 340; i++) {
    const x = -1500 + rnd() * 3000, y = -1400 + rnd() * 2800;
    if (nearestGlobal(x, y).dist < TRACK_HALF + 55 || onShortcut(x, y)) continue;
    scenery.push({ x, y, kind: rnd() < 0.62 ? 'palm' : rnd() < 0.5 ? 'lantern' : 'rock', s: 0.7 + rnd() * 0.9, rot: rnd() * 6.28 });
  }
}
