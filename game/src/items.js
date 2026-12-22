// Items: glowing crates on the racing line hand out one of four tools.
// Position-weighted odds mean last place draws comebacks, first place draws defence.
import { at, ITEM_ROWS, BOOST_PADS } from './track.js';

export const ITEMS = {
  chili:   { label: 'CABAI BOOST',  icon: '🌶', blurb: 'a fiery burst of speed' },
  coconut: { label: 'KELAPA ROLLER', icon: '🥥', blurb: 'a bouncing coconut that spins rivals' },
  umbrella:{ label: 'PAYUNG SHIELD', icon: '☂', blurb: 'a rain umbrella that blocks one hit' },
  durian:  { label: 'DURIAN SPIKE', icon: '🦔', blurb: 'a spiky trap dropped behind you' },
};

export const crates = [];
for (const row of ITEM_ROWS) for (const lane of [-58, 0, 58]) {
  const c = at(row);
  crates.push({ x: c.x + c.nx * lane, y: c.y + c.ny * lane, taken: 0, phase: (row + lane) * 0.13 });
}
export const pads = BOOST_PADS.map((row) => {
  const c = at(row);
  return { x: c.x, y: c.y, angle: Math.atan2(c.ty, c.tx), row };
});
export const projectiles = [];   // rolling coconuts
export const traps = [];         // dropped durians

export function rollItem(place, total) {
  const back = (place - 1) / Math.max(1, total - 1);      // 0 = leading, 1 = last
  const table = [
    ['chili', 0.16 + back * 0.42],
    ['coconut', 0.34],
    ['umbrella', 0.34 - back * 0.18],
    ['durian', 0.16 - back * 0.06],
  ];
  let r = Math.random(), acc = 0;
  for (const [name, w] of table) { acc += w; if (r <= acc) return name; }
  return 'coconut';
}

export function fireItem(k, events) {
  if (!k.item || k.spin > 0) return;
  const item = k.item; k.item = null;
  const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
  if (item === 'chili') { k.boost = Math.max(k.boost, 1.5); events.push({ type: 'boost', kart: k }); }
  if (item === 'umbrella') { k.shield = 9; events.push({ type: 'shield', kart: k }); }
  if (item === 'coconut') {
    projectiles.push({ x: k.x + fx * 40, y: k.y + fy * 40, vx: fx * 640 + k.vx * 0.4, vy: fy * 640 + k.vy * 0.4, owner: k.id, life: 6 });
    events.push({ type: 'throw', kart: k });
  }
  if (item === 'durian') {
    traps.push({ x: k.x - fx * 44, y: k.y - fy * 44, owner: k.id, life: 25, arm: 0.8 });
    events.push({ type: 'drop', kart: k });
  }
}

function hit(k, events, kind) {
  if (k.shield > 0) { k.shield = 0; events.push({ type: 'blocked', kart: k }); return; }
  if (k.spin <= 0) { k.spin = 1.15; k.boost = 0; k.driftCharge = 0; events.push({ type: kind, kart: k }); }
}

export function stepItems(karts, dt, raceTime, events) {
  for (const crate of crates) {
    if (crate.taken > raceTime) continue;
    for (const k of karts) {
      if (!k.item && !k.finished && Math.hypot(k.x - crate.x, k.y - crate.y) < 42) {
        k.item = rollItem(k.place, karts.length);
        crate.taken = raceTime + 5;
        events.push({ type: 'pickup', kart: k, item: k.item });
        break;
      }
    }
  }
  for (const pad of pads) for (const k of karts) {
    if (Math.abs(k.hint - pad.row) < 7 && Math.hypot(k.x - pad.x, k.y - pad.y) < 86 && k.boost < 0.7) {
      k.boost = 0.85; events.push({ type: 'pad', kart: k });
    }
  }
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    let dead = p.life <= 0;
    for (const k of karts) {
      if (k.id !== p.owner && Math.hypot(k.x - p.x, k.y - p.y) < 34) { hit(k, events, 'coconutHit'); dead = true; break; }
    }
    if (dead) projectiles.splice(i, 1);
  }
  for (let i = traps.length - 1; i >= 0; i--) {
    const t = traps[i];
    t.life -= dt; t.arm -= dt;
    let dead = t.life <= 0;
    if (t.arm <= 0) for (const k of karts) {
      if (Math.hypot(k.x - t.x, k.y - t.y) < 32) { hit(k, events, 'durianHit'); dead = true; break; }
    }
    if (dead) traps.splice(i, 1);
  }
  // Rivals use what they hold, with a human-ish delay.
  for (const k of karts) {
    if (k.isPlayer || !k.item || k.finished) continue;
    if (!k.aiItemAt) k.aiItemAt = raceTime + 1.2 + Math.random() * 2.6;
    if (raceTime >= k.aiItemAt) { fireItem(k, events); k.aiItemAt = 0; }
  }
}
