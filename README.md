# Neon Monsoon Kart GP

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/vivcupu21/kart-racer-20261222/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/vivcupu21/kart-racer-20261222/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github)

A tiny tropical kart racer that plays offline in a desktop browser from its own
static files — no build step, no network, no libraries. Eight karts, three laps
around the palm-lined Monsoon Circuit, and a dirt shortcut across the hairpin
for anyone brave enough to leave the tarmac.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server) and click to race.

- **W A S D / arrow keys** — drive
- **Shift / Space** — drift; release with a charged meter for a mini-turbo
- **E** (or double-click) — fire your item
- **Hold mouse** — steer toward the pointer
- **R** — restart · **M** — mute

Grab a glowing `?` crate to draw an item: 🌶 Cabai Boost, 🥥 Kelapa Roller,
☂ Payung Shield, or a very spiky durian trap. Drivers at the back draw
comebacks; the leader draws defence. Boost chevrons reward the brave line.

## Source layout

- `game/src/track.js` — the circuit spline, shortcut, crates, scenery
- `game/src/karts.js` — kart physics (grip, drift, mini-turbo) and rival AI
- `game/src/items.js` — crates, item odds, projectiles and traps
- `game/src/render.js` — the canvas painter: tarmac, kerbs, palms, karts
- `game/src/audio.js` — generated WebAudio engine and effects, no audio files
- `game/src/main.js` — race director: countdown, laps, HUD, podium
- `main.ts` — Node 22 entry that hands `game/`, `screenshots/` and the
  dossier to the output directory

MIT licensed.
