// Kart physics + rival drivers. A kart is a heading, a velocity vector and grip:
// steering rotates the heading, grip bleeds sideways velocity, drifting loosens grip
// and charges a mini-turbo that fires on release — the heart of the racing feel.
import { at, nearest, onShortcut, TRACK_HALF, N } from './track.js';

export const RACERS = [
  { name: 'YOU',   color: '#ffcf3f', suit: '#e63b2e', skill: 1.00 },
  { name: 'SARI',  color: '#ff5d8f', suit: '#7b2ff7', skill: 0.985 },
  { name: 'BIMO',  color: '#35c4ff', suit: '#0b5fa5', skill: 0.975 },
  { name: 'LALA',  color: '#7CFC00', suit: '#1d7a3a', skill: 0.965 },
  { name: 'RAKA',  color: '#ff8c42', suit: '#8a3b12', skill: 0.955 },
  { name: 'DEWI',  color: '#c792ff', suit: '#4a1d8f', skill: 0.945 },
  { name: 'JOKO',  color: '#4dffd2', suit: '#0a6e5c', skill: 0.935 },
  { name: 'PUTRI', color: '#ff6b6b', suit: '#7a1020', skill: 0.925 },
];

export function makeKart(i, gridIndex) {
  const row = Math.floor(gridIndex / 2), col = gridIndex % 2;
  const sample = at(-14 - row * 9);
  const lane = (col === 0 ? -1 : 1) * 52;
  return {
    id: i, ...RACERS[i],
    x: sample.x + sample.nx * lane, y: sample.y + sample.ny * lane,
    angle: Math.atan2(sample.ty, sample.tx), vx: 0, vy: 0,
    hint: ((N - 14 - row * 9) % N + N) % N, progress: -14 - row * 9,
    lap: 1, sector: 0, finished: 0, place: gridIndex + 1,
    item: null, boost: 0, shield: 0, spin: 0, drift: 0, driftCharge: 0,
    offroad: false, lane: (i % 3 - 1) * 44, wobble: i * 1.7, aiItemAt: 0,
  };
}

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function stepKart(k, input, dt, raceTime) {
  const speed = Math.hypot(k.vx, k.vy);
  const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
  const forward = k.vx * fx + k.vy * fy;
  const side = -k.vx * fy + k.vy * fx;

  const near = nearest(k.x, k.y, k.hint);
  k.hint = near.index;
  k.offroad = near.dist > TRACK_HALF && !onShortcut(k.x, k.y);

  // Progress in samples, unwrapped across the start line; sectors stop line-camping.
  let delta = near.index - ((k.progress % N) + N) % N;
  if (delta > N / 2) delta -= N; if (delta < -N / 2) delta += N;
  if (Math.abs(delta) < 60) k.progress += delta;
  const frac = (((k.progress % N) + N) % N) / N;
  const sector = Math.floor(frac * 4);
  if (k.sector === 3 && sector === 0 && forward > 0) {
    k.sector = 0; k.lap++;
    if (k.lap > 3 && !k.finished) k.finished = raceTime;
  } else if (sector === (k.sector + 1) % 4) k.sector = sector;

  if (k.spin > 0) {
    k.spin -= dt; k.angle += dt * 11;
    k.vx *= Math.pow(0.12, dt); k.vy *= Math.pow(0.12, dt);
  } else {
    const drifting = input.drift && Math.abs(input.steer) > 0 && forward > 190;
    k.drift = drifting ? input.steer : 0;
    if (drifting) k.driftCharge = Math.min(1, k.driftCharge + dt * 0.85);
    else if (k.driftCharge > 0.35) { k.boost = Math.max(k.boost, 0.55 + k.driftCharge * 0.5); k.driftCharge = 0; }
    else k.driftCharge = Math.max(0, k.driftCharge - dt * 2);

    const steerRate = (drifting ? 2.55 : 1.95) * Math.min(1, Math.abs(forward) / 130);
    k.angle += input.steer * steerRate * dt * (forward < 0 ? -1 : 1);

    const top = (k.offroad ? 215 : 470) * (k.isPlayer ? 1 : (k.skillNow ?? k.skill));
    if (input.gas && forward < top) { k.vx += fx * 560 * dt; k.vy += fy * 560 * dt; }
    if (input.brake) {
      const dec = forward > 20 ? 760 : 330;
      k.vx -= fx * dec * dt; k.vy -= fy * dec * dt;
    }
    if (k.boost > 0) { k.boost -= dt; if (forward < 640) { k.vx += fx * 980 * dt; k.vy += fy * 980 * dt; } }
    const cap = k.boost > 0 ? 660 : top;
    const f2 = k.vx * fx + k.vy * fy;
    if (f2 > cap) { const cut = (f2 - cap) * Math.min(1, dt * 6); k.vx -= fx * cut; k.vy -= fy * cut; }
    if (f2 < -150) { k.vx -= fx * (f2 + 150); k.vy -= fy * (f2 + 150); }
  }

  // Grip: kill sideways slide (less while drifting), plus rolling drag.
  const grip = k.drift ? 2.1 : 8.5;
  const kill = side * Math.min(1, grip * dt);
  k.vx += fy * kill; k.vy -= fx * kill;
  const drag = Math.pow(k.offroad ? 0.35 : 0.72, dt);
  if (!input.gas && k.boost <= 0) { k.vx *= drag; k.vy *= drag; }

  k.x += k.vx * dt; k.y += k.vy * dt;
  k.speed = speed;
  if (k.shield > 0) k.shield -= dt;
}

// Rival brain: chase a lookahead point on the spline, brake for curvature,
// rubber-band gently so the pack stays a race, never a parade.
export function aiInput(k, player, raceTime) {
  const look = 26 + Math.hypot(k.vx, k.vy) * 0.055;
  const target = at(k.hint + Math.round(look));
  const laneWobble = Math.sin(raceTime * 0.35 + k.wobble) * 26;
  const tx = target.x + target.nx * (k.lane + laneWobble);
  const ty = target.y + target.ny * (k.lane + laneWobble);
  const want = Math.atan2(ty - k.y, tx - k.x);
  const err = wrapAngle(want - k.angle);
  const ahead = at(k.hint + 46);
  const curve = Math.abs(wrapAngle(Math.atan2(ahead.ty, ahead.tx) - Math.atan2(target.ty, target.tx)));
  const gap = (player.progress - k.progress) / N;           // laps behind the player
  const rubber = Math.max(0.94, Math.min(1.07, 1 + gap * 0.10));
  k.skillNow = k.skill * rubber;
  return {
    steer: Math.max(-1, Math.min(1, err * 2.4)),
    gas: Math.abs(err) < 1.15,
    brake: curve > 0.62 && Math.hypot(k.vx, k.vy) > 360,
    drift: curve > 0.5 && Math.abs(err) > 0.28 && Math.hypot(k.vx, k.vy) > 300,
  };
}

// Soft body contact: karts shove, never tunnel through each other.
export function collide(karts) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 46) {
      const push = (46 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) { a.vx += ux * rel * 0.6; a.vy += uy * rel * 0.6; b.vx -= ux * rel * 0.6; b.vy -= uy * rel * 0.6; }
    }
  }
}
