// Neon Monsoon Kart GP — race director: countdown, 3 laps, 8 karts, items, podium.
// Drive with WASD / arrows, drift with Shift or Space, fire items with E or click,
// steer with the mouse while holding the button. R restarts, M mutes.
import { makeKart, stepKart, aiInput, collide } from './karts.js';
import { stepItems, fireItem, ITEMS } from './items.js';
import { drawWorld, drawMinimap, burst, stepParticles } from './render.js';
import { at } from './track.js';
import { initAudio, setEngine, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const shot = new URLSearchParams(location.search).get('shot');

let W = 1280, H = 720;
function resize() {
  W = canvas.width = Math.min(1600, innerWidth);
  H = canvas.height = Math.min(1000, innerHeight);
}
addEventListener('resize', resize); resize();

const keys = {};
let mouseSteer = null;
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  initAudio();
  if (e.key.toLowerCase() === 'r') reset();
  if (e.key.toLowerCase() === 'm') toast(toggleMute() ? 'Sound off' : 'Sound on');
  if (e.key.toLowerCase() === 'e' || e.key === 'Enter') useItem();
  if (state === 'title' && (e.key === ' ' || e.key === 'Enter')) startCountdown();
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  if (state === 'title') { startCountdown(); return; }
  if (state === 'finished') { reset(); return; }
  mouseSteer = e.clientX;
});
addEventListener('pointermove', (e) => { if (mouseSteer !== null) mouseSteer = e.clientX; });
addEventListener('pointerup', () => { mouseSteer = null; });
canvas.addEventListener('dblclick', useItem);

let state = 'title';            // title | countdown | racing | finished
let karts = [], player = null, raceTime = 0, countdown = 0, lastCount = 9;
let toastText = '', toastUntil = 0, banner = '', bannerUntil = 0, shake = 0;
const events = [];

function toast(msg, secs = 2.4) { toastText = msg; toastUntil = performance.now() / 1000 + secs; }
function showBanner(msg, secs = 1.8) { banner = msg; bannerUntil = performance.now() / 1000 + secs; }

function reset() {
  karts = Array.from({ length: 8 }, (_, i) => makeKart(i, i));
  player = karts[0]; player.isPlayer = true;
  raceTime = 0; state = 'title';
}
function startCountdown() { reset(); state = 'countdown'; countdown = 3.6; lastCount = 9; }
function useItem() {
  if (state !== 'racing' || !player.item) return;
  fireItem(player, events);
}
reset();

function playerInput() {
  let steer = 0;
  if (keys['a'] || keys['arrowleft']) steer -= 1;
  if (keys['d'] || keys['arrowright']) steer += 1;
  if (mouseSteer !== null) steer = Math.max(-1, Math.min(1, (mouseSteer - W / 2) / (W * 0.22)));
  return {
    steer,
    gas: !!(keys['w'] || keys['arrowup'] || mouseSteer !== null),
    brake: !!(keys['s'] || keys['arrowdown']),
    drift: !!(keys['shift'] || keys[' ']),
  };
}

function rankKarts() {
  const sorted = [...karts].sort((a, b) =>
    (a.finished || 1e9) - (b.finished || 1e9) || b.progress - a.progress);
  sorted.forEach((k, i) => { k.place = i + 1; });
  return sorted;
}

function handleEvents() {
  for (const e of events.splice(0)) {
    const k = e.kart;
    if (e.type === 'pickup') {
      burst(k.x, k.y, '#ffe45e', 16, 220);
      if (k.isPlayer) { sfx.pickup(); toast(`${ITEMS[e.item].icon} ${ITEMS[e.item].label} — ${ITEMS[e.item].blurb}  [E]`); }
    }
    if (e.type === 'boost' || e.type === 'pad') { burst(k.x, k.y, '#ff8c42', 18, 260); if (k.isPlayer) sfx.boost(); }
    if (e.type === 'throw') { if (k.isPlayer) sfx.throwIt(); }
    if (e.type === 'coconutHit' || e.type === 'durianHit') {
      burst(k.x, k.y, '#ffffff', 22, 300);
      if (k.isPlayer) { sfx.hit(); shake = 0.45; showBanner('SPUN OUT!'); }
      else if (player.place > k.place) toast(`${k.name} spun out!`);
    }
    if (e.type === 'blocked') { burst(k.x, k.y, '#78dcff', 18, 240); if (k.isPlayer) { sfx.blocked(); toast('☂ Payung blocked the hit!'); } }
    if (e.type === 'shield' && k.isPlayer) toast('☂ Payung shield up!');
  }
}

let lastLapSeen = 1;
function step(dt) {
  if (state === 'countdown') {
    countdown -= dt;
    const c = Math.ceil(countdown);
    if (c !== lastCount && c >= 1 && c <= 3) { lastCount = c; sfx.count(); }
    if (countdown <= 0) { state = 'racing'; sfx.go(); showBanner('GO!', 1.1); }
    return;
  }
  if (state !== 'racing') return;
  raceTime += dt;
  for (const k of karts) {
    const input = k.isPlayer ? playerInput() : aiInput(k, player, raceTime);
    if (k.finished) { input.gas = true; input.brake = false; }
    stepKart(k, input, dt, raceTime);
    if (k.drift && Math.hypot(k.vx, k.vy) > 260 && Math.random() < 0.75)
      burst(k.x - Math.cos(k.angle) * 22, k.y - Math.sin(k.angle) * 22,
        k.driftCharge > 0.35 ? '#ffb84d' : '#cfd8dc', 2, 90);
    if (k.offroad && Math.hypot(k.vx, k.vy) > 160 && Math.random() < 0.5)
      burst(k.x, k.y, '#7a9a4e', 2, 110);
  }
  collide(karts);
  stepItems(karts, dt, raceTime, events);
  handleEvents();
  rankKarts();
  if (player.lap !== lastLapSeen && player.lap <= 3) {
    lastLapSeen = player.lap; sfx.lap();
    showBanner(player.lap === 3 ? 'FINAL LAP!' : `LAP ${player.lap} / 3`);
  }
  if (player.finished && state === 'racing') {
    state = 'finished'; sfx.finish();
    showBanner(player.place === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(player.place)}`, 4);
  }
  setEngine(Math.min(1, Math.hypot(player.vx, player.vy) / 560), true);
}
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 >= 11 && n % 100 <= 13) ? 0 : n % 10] || 'th');
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor(s % 1 * 10)}`;

function panel(x, y, w, h, fill = 'rgba(12,18,28,.72)') {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(str, x, y, size, color = '#fff', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

function drawHud(now) {
  // position + lap, top-left
  panel(18, 16, 252, 104);
  text(`${ordinal(player.place)}`, 36, 52, 52, player.place === 1 ? '#ffe45e' : '#fff');
  text(`of 8`, 128, 64, 22, '#cfe8ff');
  text(`LAP ${Math.min(3, player.lap)} / 3`, 36, 98, 27, '#7CFC00');
  text(fmtTime(raceTime), 158, 98, 24, '#fff', 'left', '600');
  // speed + drift meter, bottom-right
  const kmh = Math.round(Math.hypot(player.vx, player.vy) * 0.42);
  panel(W - 238, H - 118, 220, 100);
  text(`${kmh}`, W - 128, H - 82, 46, '#fff', 'right');
  text('km/h', W - 112, H - 70, 20, '#cfe8ff');
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(W - 218, H - 44, 180, 13, 7); ctx.fill();
  ctx.fillStyle = player.driftCharge > 0.35 ? '#ffb84d' : '#35c4ff';
  ctx.beginPath(); ctx.roundRect(W - 218, H - 44, 180 * player.driftCharge, 13, 7); ctx.fill();
  text(player.boost > 0 ? '🔥 BOOST!' : 'DRIFT', W - 128, H - 55, 15, '#ffe45e', 'center');
  // item slot, bottom-left
  panel(18, H - 118, 220, 100, player.item ? 'rgba(90,40,0,.78)' : 'rgba(12,18,28,.72)');
  if (player.item) {
    text(ITEMS[player.item].icon, 66, H - 72, 52, '#fff', 'center');
    text(ITEMS[player.item].label, 104, H - 84, 19, '#ffe45e');
    text('press E / double-click', 104, H - 56, 15, '#fff', 'left', '600');
  } else {
    text('?', 66, H - 72, 44, 'rgba(255,255,255,.5)', 'center');
    text('grab a ? crate', 104, H - 68, 18, '#cfe8ff', 'left', '600');
  }
  if (player.shield > 0) text('☂ SHIELD', 128, H - 140, 20, '#78dcff', 'center');
  drawMinimap(ctx, karts, W - 218, 16, 200);
  // live standings, right under minimap
  const sorted = rankKarts();
  panel(W - 218, 200, 200, 8 * 25 + 14);
  sorted.forEach((k, i) => {
    text(`${i + 1}. ${k.name}${k.finished ? ' 🏁' : ''}`, W - 200, 224 + i * 25, 18,
      k.isPlayer ? '#ffe45e' : '#e8f5e9', 'left', k.isPlayer ? 'bold' : '600');
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(W - 44, 224 + i * 25, 7, 0, 6.29); ctx.fill();
  });
  if (toastText && now < toastUntil) {
    panel(W / 2 - 330, H - 66, 660, 44, 'rgba(20,30,10,.8)');
    text(toastText, W / 2, H - 43, 20, '#fff', 'center', '600');
  }
  if (banner && now < bannerUntil) text(banner, W / 2, H * 0.30, 76, '#ffe45e', 'center');
  if (state === 'countdown') {
    const c = Math.ceil(countdown);
    text(c > 0 ? String(c) : 'GO!', W / 2, H * 0.38, 150, c === 1 ? '#ff8c42' : '#fff', 'center');
    text('hold W — release on GO for a rocket start… just kidding, floor it!', W / 2, H * 0.38 + 105, 22, '#e8f5e9', 'center', '600');
  }
}

function drawTitle() {
  ctx.fillStyle = 'rgba(10,8,30,.45)'; ctx.fillRect(0, 0, W, H);
  text('🌴 NEON MONSOON 🌴', W / 2, H * 0.20, 30, '#7CFC00', 'center');
  text('KART GP', W / 2, H * 0.20 + 78, 104, '#ffe45e', 'center');
  text('8 karts · 3 laps · cabai boosts, kelapa rollers & one very spiky durian', W / 2, H * 0.20 + 148, 24, '#fff', 'center', '600');
  panel(W / 2 - 360, H * 0.58, 720, 150);
  text('W A S D / arrows — drive        SHIFT / SPACE — drift (release = mini-turbo)', W / 2, H * 0.58 + 36, 21, '#e8f5e9', 'center', '600');
  text('E — fire item        mouse hold — steer        R — restart        M — mute', W / 2, H * 0.58 + 72, 21, '#e8f5e9', 'center', '600');
  text('Find the dirt shortcut across the hairpin. Finish first!', W / 2, H * 0.58 + 110, 21, '#ffb84d', 'center');
  const pulse = 1 + Math.sin(performance.now() / 280) * 0.05;
  ctx.save(); ctx.translate(W / 2, H * 0.58 + 205); ctx.scale(pulse, pulse);
  text('▶  CLICK OR PRESS SPACE TO RACE', 0, 0, 34, '#fff', 'center'); ctx.restore();
}

function drawPodium() {
  const sorted = rankKarts();
  ctx.fillStyle = 'rgba(10,8,30,.55)'; ctx.fillRect(0, 0, W, H);
  text(player.place === 1 ? '🏆 CHAMPION OF THE MONSOON! 🏆' : `🏁 YOU FINISHED ${ordinal(player.place).toUpperCase()} 🏁`,
    W / 2, H * 0.16, 52, '#ffe45e', 'center');
  panel(W / 2 - 270, H * 0.24, 540, 8 * 44 + 30);
  sorted.forEach((k, i) => {
    const y = H * 0.24 + 42 + i * 44;
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.roundRect(W / 2 - 240, y - 16, 34, 32, 7); ctx.fill();
    text(`${['🥇', '🥈', '🥉'][i] || `${i + 1}.`}  ${k.name}`, W / 2 - 190, y, 27,
      k.isPlayer ? '#ffe45e' : '#fff');
    text(k.finished ? fmtTime(k.finished) : 'racing…', W / 2 + 235, y, 23, '#cfe8ff', 'right', '600');
  });
  text('Click or press R to race again', W / 2, H * 0.24 + 8 * 44 + 75, 26, '#7CFC00', 'center');
}

// Screenshot staging (?shot=grid|race|item|finish): the real game, posed mid-action.
function stageShot(kind) {
  startCountdown(); state = 'racing'; raceTime = 42.7;
  if (kind === 'grid') { state = 'countdown'; countdown = 2.4; return; }
  const place = (k, idx, lane, speed) => {
    const c = at(idx);
    k.x = c.x + c.nx * lane; k.y = c.y + c.ny * lane;
    k.angle = Math.atan2(c.ty, c.tx); k.hint = idx; k.progress = idx;
    k.vx = c.tx * speed; k.vy = c.ty * speed; k.lap = 2;
  };
  if (kind === 'race') {
    place(player, 120, -30, 430); player.boost = 0.9; player.item = 'chili'; player.driftCharge = 0.7;
    karts.slice(1).forEach((k, i) => place(k, 128 - i * 7, (i % 3 - 1) * 55, 400));
    toast('🌶 CABAI BOOST — a fiery burst of speed  [E]', 99);
  } else if (kind === 'item') {
    place(player, Math.floor(0.10 * 714) - 16, 0, 380); player.item = 'coconut'; player.shield = 6;
    karts.slice(1).forEach((k, i) => place(k, Math.floor(0.10 * 714) + 6 - i * 8, (i % 3 - 1) * 58, 390));
    showBanner('LAP 2 / 3', 99);
  } else if (kind === 'finish') {
    place(player, 714 - 24, -20, 470); player.lap = 3; player.boost = 1.1;
    karts.slice(1).forEach((k, i) => { place(k, 714 - 40 - i * 10, (i % 3 - 1) * 55, 420); k.lap = 3; });
    showBanner('FINAL LAP!', 99);
  }
  rankKarts();
}
if (shot) stageShot(shot);

let prev = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  let dt = Math.min(0.033, (nowMs - prev) / 1000); prev = nowMs;
  if (!shot) step(dt); else { stepParticles(dt); }
  if (shake > 0) shake -= dt;
  const lookX = player.x + player.vx * 0.32, lookY = player.y + player.vy * 0.32;
  const zoom = Math.max(0.62, Math.min(1.05, W / 1500)) * (state === 'title' ? 0.55 : 1);
  const cam = state === 'title'
    ? { camX: Math.sin(now * 0.07) * 260, camY: Math.cos(now * 0.05) * 200 }
    : { camX: lookX + (shake > 0 ? (Math.random() - 0.5) * 16 : 0), camY: lookY + (shake > 0 ? (Math.random() - 0.5) * 16 : 0) };
  drawWorld(ctx, { w: W, h: H, zoom, ...cam }, karts, now);
  if (state === 'title') drawTitle();
  else { drawHud(now); if (state === 'finished') drawPodium(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
