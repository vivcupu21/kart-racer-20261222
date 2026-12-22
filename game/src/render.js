// Canvas painter: sunset monsoon circuit, ribbon tarmac with kerbs, palm shade,
// lanterns, item crates, boost chevrons and eight distinct karts — all vector, no images.
import { center, at, scenery, TRACK_HALF, SHORTCUT, N } from './track.js';
import { crates, pads, projectiles, traps, ITEMS } from './items.js';

export const particles = [];
export function burst(x, y, color, n = 14, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = speed * (0.3 + Math.random());
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.55 + Math.random() * 0.4, color, r: 2.5 + Math.random() * 4 });
  }
}
export function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function ribbon(ctx, half, style) {
  ctx.beginPath();
  for (let i = 0; i <= N; i++) { const c = at(i); const x = c.x + c.nx * half, y = c.y + c.ny * half; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  for (let i = N; i >= 0; i--) { const c = at(i); ctx.lineTo(c.x - c.nx * half, c.y - c.ny * half); }
  ctx.closePath(); ctx.fillStyle = style; ctx.fill();
}

function drawScenery(ctx, time) {
  for (const s of scenery) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.scale(s.s, s.s);
    if (s.kind === 'palm') {
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(10, 12, 34, 13, 0.5, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 14); ctx.quadraticCurveTo(6, -8, 2, -26); ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283 + Math.sin(time * 0.8 + s.x) * 0.05;
        ctx.strokeStyle = i % 2 ? '#1f9d55' : '#27b364'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(2, -26);
        ctx.quadraticCurveTo(2 + Math.cos(a) * 30, -26 + Math.sin(a) * 30 - 12, 2 + Math.cos(a) * 52, -26 + Math.sin(a) * 52 + 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#5b3a1e'; ctx.beginPath(); ctx.arc(-3, -24, 6, 0, 6.29); ctx.arc(8, -22, 6, 0, 6.29); ctx.fill();
    } else if (s.kind === 'lantern') {
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -30); ctx.stroke();
      const glow = ctx.createRadialGradient(0, -36, 2, 0, -36, 34);
      glow.addColorStop(0, 'rgba(255,190,80,.85)'); glow.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -36, 34, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffb84d'; ctx.beginPath(); ctx.ellipse(0, -36, 11, 14, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.stroke();
    } else {
      ctx.fillStyle = '#8d99ae'; ctx.beginPath();
      ctx.moveTo(-22, 12); ctx.lineTo(-10, -14); ctx.lineTo(12, -18); ctx.lineTo(24, 8); ctx.lineTo(8, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#aebacd'; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(12, -18); ctx.lineTo(6, 2); ctx.lineTo(-14, 2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

function drawKart(ctx, k, time) {
  ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.angle);
  ctx.fillStyle = 'rgba(0,0,0,.30)'; ctx.beginPath(); ctx.ellipse(4, 7, 30, 19, 0, 0, 6.29); ctx.fill();
  if (k.boost > 0) {  // chili flame
    const fl = 26 + Math.sin(time * 42 + k.id) * 9;
    const g = ctx.createLinearGradient(-24, 0, -24 - fl, 0);
    g.addColorStop(0, 'rgba(255,220,90,.95)'); g.addColorStop(0.5, 'rgba(255,110,40,.85)'); g.addColorStop(1, 'rgba(255,40,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-22, -9); ctx.lineTo(-24 - fl, 0); ctx.lineTo(-22, 9); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#191919';   // wheels
  for (const [wx, wy] of [[16, -17], [16, 17], [-16, -18], [-16, 18]]) {
    ctx.beginPath(); ctx.roundRect(wx - 8, wy - 5.5, 16, 11, 4); ctx.fill();
    ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.arc(wx, wy, 3.2, 0, 6.29); ctx.fill(); ctx.fillStyle = '#191919';
  }
  ctx.fillStyle = k.color;     // body + nose + spoiler
  ctx.beginPath(); ctx.roundRect(-24, -15, 44, 30, 9); ctx.fill();
  ctx.beginPath(); ctx.moveTo(16, -11); ctx.lineTo(34, -4); ctx.lineTo(34, 4); ctx.lineTo(16, 11); ctx.closePath(); ctx.fill();
  ctx.fillRect(-29, -19, 7, 38);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-6, -15, 9, 30);
  ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.roundRect(-14, -11, 20, 22, 6); ctx.fill();  // seat
  ctx.fillStyle = k.suit; ctx.beginPath(); ctx.arc(-3, 0, 10.5, 0, 6.29); ctx.fill();          // driver
  ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(1, 0, 8.5, 0, 6.29); ctx.fill();           // helmet
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(3, 0, 5.2, -1.1, 1.1); ctx.lineTo(3, 0); ctx.fill();
  ctx.restore();
  if (k.shield > 0) {
    ctx.strokeStyle = 'rgba(120,220,255,.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(k.x, k.y, 40 + Math.sin(time * 5) * 3, Math.PI, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(120,220,255,.16)'; ctx.beginPath(); ctx.arc(k.x, k.y, 40, Math.PI, 6.29); ctx.closePath(); ctx.fill();
  }
  ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  const label = `${k.place} ${k.name}`;
  ctx.fillText(label, k.x + 1.5, k.y - 33);
  ctx.fillStyle = k.isPlayer ? '#ffe45e' : '#ffffff';
  ctx.fillText(label, k.x, k.y - 34.5);
}

export function drawWorld(ctx, view, karts, time) {
  const { w, h, camX, camY, zoom } = view;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2e7d4f'); sky.addColorStop(1, '#1c5c39');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2); ctx.scale(zoom, zoom); ctx.translate(-camX, -camY);

  // mown grass stripes + infield pond
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  for (let x = -1600; x < 1600; x += 160) ctx.fillRect(x, -1500, 80, 3000);
  ctx.fillStyle = '#2fa8c9'; ctx.beginPath(); ctx.ellipse(-40, -60, 300, 190, 0.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-110, -110, 150, 60, 0.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f4e3b2'; ctx.beginPath(); ctx.ellipse(430, 130, 210, 120, -0.5, 0, 6.29); ctx.fill(); // beach patch

  // dirt shortcut
  const sa = at(SHORTCUT.from), sb = at(SHORTCUT.to);
  ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 104; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,55,25,.5)'; ctx.lineWidth = 6; ctx.setLineDash([26, 30]);
  ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y); ctx.stroke(); ctx.setLineDash([]);

  ribbon(ctx, TRACK_HALF + 17, '#d8434f');                    // kerb bed
  for (let i = 0; i < N; i += 6) {                            // white kerb blocks
    if ((i / 6) % 2) continue;
    const c = at(i);
    ctx.fillStyle = '#f5f5f5';
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(c.x + c.nx * s * (TRACK_HALF + 8), c.y + c.ny * s * (TRACK_HALF + 8));
      ctx.rotate(Math.atan2(c.ty, c.tx)); ctx.fillRect(-16, -8, 32, 16); ctx.restore();
    }
  }
  ribbon(ctx, TRACK_HALF, '#3c4450');                         // tarmac
  ribbon(ctx, TRACK_HALF - 10, '#454f5c');
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.setLineDash([34, 42]);
  ctx.beginPath();
  for (let i = 0; i <= N; i++) { const c = at(i); i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y); }
  ctx.stroke(); ctx.setLineDash([]);

  // start/finish gantry + chequered line
  const s0 = at(0);
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(Math.atan2(s0.ty, s0.tx));
  for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
    ctx.fillRect(-15 + c * 10, -TRACK_HALF + r * (TRACK_HALF * 2 / 8), 10, TRACK_HALF * 2 / 8);
  }
  ctx.fillStyle = '#6d4c2f'; ctx.fillRect(-8, -TRACK_HALF - 46, 16, 40); ctx.fillRect(-8, TRACK_HALF + 6, 16, 40);
  ctx.fillStyle = '#e63b2e'; ctx.beginPath(); ctx.roundRect(-26, -TRACK_HALF - 52, 52, TRACK_HALF * 2 + 104, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center';
  ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText('★ MONSOON GP ★', 0, 11); ctx.restore();
  ctx.restore();

  // grid slots
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4;
  for (let row = 0; row < 4; row++) for (const lane of [-52, 52]) {
    const c = at(-14 - row * 9);
    ctx.save(); ctx.translate(c.x + c.nx * lane, c.y + c.ny * lane); ctx.rotate(Math.atan2(c.ty, c.tx));
    ctx.strokeRect(-30, -21, 60, 42); ctx.restore();
  }

  drawScenery(ctx, time);

  for (const pad of pads) {                                   // boost chevrons
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(255,${170 - i * 40},40,${0.95 - i * 0.22})`;
      ctx.beginPath(); const x = -42 + i * 34;
      ctx.moveTo(x, -62); ctx.lineTo(x + 30, 0); ctx.lineTo(x, 62); ctx.lineTo(x + 14, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  for (const crate of crates) {                               // item crates
    const bob = Math.sin(time * 3.2 + crate.phase) * 6;
    ctx.save(); ctx.translate(crate.x, crate.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 26 - bob, 24, 8, 0, 0, 6.29); ctx.fill();
    const g = ctx.createLinearGradient(-22, -22, 22, 22);
    g.addColorStop(0, '#ffe45e'); g.addColorStop(0.55, '#ff9f1c'); g.addColorStop(1, '#ff5d8f');
    ctx.fillStyle = g; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(-23, -23, 46, 46, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 32px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2); ctx.restore();
  }

  for (const t of traps) {                                    // durian spikes
    ctx.save(); ctx.translate(t.x, t.y);
    ctx.fillStyle = '#6a994e'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#386641'; ctx.lineWidth = 3.5;
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.stroke(); }
    ctx.restore();
  }
  for (const p of projectiles) {                              // rolling coconut
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(time * 9);
    ctx.fillStyle = '#6d4c2f'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#4a3220';
    for (const [dx, dy] of [[-5, -4], [6, -3], [0, 6]]) { ctx.beginPath(); ctx.arc(dx, dy, 3.4, 0, 6.29); ctx.fill(); }
    ctx.restore();
  }

  for (const k of [...karts].sort((a, b) => a.y - b.y)) drawKart(ctx, k, time);

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life * 1.6);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // sunset vignette
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, 'rgba(255,150,60,0)'); v.addColorStop(1, 'rgba(70,20,60,.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}

export function drawMinimap(ctx, karts, x, y, size) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,25,18,.62)';
  ctx.beginPath(); ctx.roundRect(x, y, size, size * 0.86, 14); ctx.fill();
  const sx = (wx) => x + size / 2 + wx * (size / 2700);
  const sy = (wy) => y + size * 0.43 + wy * (size / 2700);
  ctx.strokeStyle = '#e8f5e9'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= N; i += 6) { const c = at(i); i ? ctx.lineTo(sx(c.x), sy(c.y)) : ctx.moveTo(sx(c.x), sy(c.y)); }
  ctx.closePath(); ctx.stroke();
  for (const k of karts) {
    ctx.fillStyle = k.color; ctx.strokeStyle = k.isPlayer ? '#fff' : 'rgba(0,0,0,.4)';
    ctx.lineWidth = k.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.isPlayer ? 8 : 6, 0, 6.29); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
export { ITEMS };
