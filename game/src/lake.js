// lake.js — one job: painting the place. Sky, sun, mountains, pines, water and the wooden
// dock with its angler, all shifting colour as the day walks from dawn to dusk. The interface
// lives in the side panel (hud.js) so the water itself stays clean and carries the mood.
import { clamp, lerp } from './rng.js';

export const SCENE_W = 920;          // the lake occupies the left of the 1280x720 frame
export const HORIZON = 308;
export const DOCK_Y = 566;

// Keyframes of the day: [hour, skyTop, skyLow, waterTop, waterLow, sunColour, sunHeight 0..1]
const DAY = [
  [5.5, '#2e4470', '#f2a65a', '#3d6a8a', '#1d3a52', '#ffd9a0', 0.06],
  [7.5, '#5b8fc4', '#f7c98b', '#4d84a8', '#27506e', '#ffe3ae', 0.3],
  [12, '#6fb3e8', '#cfeaf7', '#4f97b8', '#2a6484', '#fff3c4', 0.95],
  [16.5, '#5d8fc0', '#f4c47e', '#487fa4', '#264e6c', '#ffdf9e', 0.42],
  [18.8, '#3a3f6e', '#f08a4b', '#37597e', '#1a2f47', '#ffb877', 0.05],
  [19.6, '#232a4a', '#c96a5a', '#2b4462', '#14253a', '#ff9d6b', -0.04],
];
function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
export function paletteAt(hour) {
  let i = 0;
  while (i < DAY.length - 2 && hour > DAY[i + 1][0]) i++;
  const a = DAY[i], b = DAY[i + 1];
  const t = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  return {
    skyTop: mix(a[1], b[1], t), skyLow: mix(a[2], b[2], t),
    waterTop: mix(a[3], b[3], t), waterLow: mix(a[4], b[4], t),
    sun: mix(a[5], b[5], t), sunH: lerp(a[6], b[6], t),
  };
}
export function phaseName(hour) {
  if (hour < 7.5) return 'Dawn';
  if (hour < 11) return 'Morning';
  if (hour < 15) return 'Midday';
  if (hour < 18) return 'Golden hour';
  return 'Dusk';
}

function ridge(ctx, baseY, amp, colour, seed, w) {
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= w; x += 23) {
    const y = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.006 + seed) * Math.cos(x * 0.0021 + seed * 2)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, baseY + 4); ctx.closePath();
  ctx.fillStyle = colour; ctx.fill();
}
function pine(ctx, x, y, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - h * 0.03, y - h * 0.22, h * 0.06, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1), top = y - h * (0.55 + i * 0.24);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + h * 0.34); ctx.lineTo(x, top); ctx.lineTo(x + w / 2, top + h * 0.34);
    ctx.closePath(); ctx.fill();
  }
}

export function drawLake(ctx, G, t) {
  const pal = paletteAt(G.hour);
  const W = SCENE_W;
  // Sky and sun.
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, pal.skyTop); sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HORIZON + 2);
  const sunX = lerp(180, 760, clamp((G.hour - 5.5) / 14, 0, 1));
  const sunY = HORIZON - 26 - pal.sunH * 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.25, 'rgba(255,205,130,.55)'); glow.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, 7); ctx.fillStyle = pal.sun; ctx.fill();
  // Clouds drifting, birds heading home.
  ctx.fillStyle = 'rgba(255,244,228,.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 263 + t * (5 + i * 2)) % (W + 260)) - 130;
    const cy = 52 + (i % 3) * 44, s = 0.7 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58 * s, 15 * s, 0, 0, 7);
    ctx.ellipse(cx + 34 * s, cy + 5 * s, 42 * s, 12 * s, 0, 0, 7);
    ctx.ellipse(cx - 38 * s, cy + 6 * s, 38 * s, 11 * s, 0, 0, 7);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(38,44,66,.8)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 211 + t * 26) % (W + 160)) - 80;
    const by = 84 + i * 26 + Math.sin(t * 2 + i) * 5;
    const flap = Math.sin(t * 9 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
  // Mountain ridges, then the pine shore.
  ridge(ctx, HORIZON, 118, 'rgba(70,88,124,.55)', 1.7, W);
  ridge(ctx, HORIZON, 74, 'rgba(46,66,88,.8)', 4.2, W);
  ctx.fillStyle = '#2c4a3e';
  ctx.fillRect(0, HORIZON - 16, W, 20);
  for (let x = 6; x < W; x += 26) pine(ctx, x + ((x * 37) % 13), HORIZON - 6, 34 + ((x * 53) % 30), '#24402f');
  // Water.
  const water = ctx.createLinearGradient(0, HORIZON, 0, 720);
  water.addColorStop(0, pal.waterTop); water.addColorStop(1, pal.waterLow);
  ctx.fillStyle = water; ctx.fillRect(0, HORIZON, W, 720 - HORIZON);
  // Sun path shimmering on the water.
  for (let i = 0; i < 46; i++) {
    const yy = HORIZON + 10 + i * 8.6;
    const spread = 14 + i * 2.6;
    const xx = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 2.2 + i * 1.3) * 7;
    const len = 16 + (i % 5) * 9 + i * 0.5;
    ctx.strokeStyle = `rgba(255,214,150,${0.34 - i * 0.005})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(xx - len / 2, yy); ctx.lineTo(xx + len / 2, yy); ctx.stroke();
  }
  // Gentle wave strokes everywhere else.
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 60; i++) {
    const xx = ((i * 173) % W) + Math.sin(t * 1.1 + i * 2.1) * 9;
    const yy = HORIZON + 22 + ((i * 97) % 360);
    ctx.strokeStyle = `rgba(230,244,250,${0.1 + (i % 4) * 0.035})`;
    ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + 16, yy - 3, xx + 34, yy); ctx.stroke();
  }
  if (G.spot === 1) drawLilyPads(ctx, t);
  if (G.spot === 2) {
    // The deep middle is visibly darker and stiller.
    const deep = ctx.createRadialGradient(640, 560, 60, 640, 560, 430);
    deep.addColorStop(0, 'rgba(8,22,40,.5)'); deep.addColorStop(1, 'rgba(8,22,40,0)');
    ctx.fillStyle = deep; ctx.fillRect(0, HORIZON, W, 720 - HORIZON);
  }
  drawReeds(ctx, t);
  drawDock(ctx, G, t);
  return { sunX, pal };
}

function drawLilyPads(ctx, t) {
  const pads = [[520, 452, 44], [640, 512, 56], [768, 438, 38], [452, 556, 50], [838, 548, 46], [700, 624, 60], [560, 652, 42]];
  for (let i = 0; i < pads.length; i++) {
    const [x, y, r] = pads[i];
    const bob = Math.sin(t * 1.4 + i * 1.8) * 2;
    ctx.beginPath();
    ctx.ellipse(x, y + bob + 4, r, r * 0.32, 0, 0, 7);
    ctx.fillStyle = 'rgba(10,30,26,.35)'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y + bob);
    ctx.ellipse(x, y + bob, r, r * 0.32, 0, 0.5 + i, Math.PI * 2 - 0.4 + i);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#3f7d4a' : '#4c8f52'; ctx.fill();
    ctx.strokeStyle = 'rgba(24,54,30,.6)'; ctx.lineWidth = 2; ctx.stroke();
    if (i % 3 === 0) { // a lotus flower on some pads
      ctx.fillStyle = '#f4a7c3';
      for (let p = -2; p <= 2; p++) {
        ctx.beginPath();
        ctx.ellipse(x + p * 7, y + bob - 8 - (2 - Math.abs(p)) * 3, 6, 11, p * 0.35, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x, y + bob - 9, 4, 0, 7); ctx.fill();
    }
  }
}
function drawReeds(ctx, t) {
  ctx.lineCap = 'round';
  for (const baseX of [18, 884]) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + i * 5 - 18, h = 92 + ((i * 41) % 56);
      const sway = Math.sin(t * 1.3 + i * 0.9 + baseX) * 6;
      ctx.strokeStyle = i % 2 ? '#3d6b45' : '#4d7d50';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, 720);
      ctx.quadraticCurveTo(x + sway * 0.4, 720 - h * 0.6, x + sway, 720 - h);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x + sway, 720 - h + 26); ctx.lineTo(x + sway + 1, 720 - h + 2); ctx.stroke();
      }
    }
  }
}

// The dock, the angler and the bent rod. Rod bend follows cast power / line tension, so the
// strain of the fight is visible in the frame before any meter is read.
export function rodTip(G) {
  const bend = G.phase === 'reeling' ? G.tension / 100 : G.phase === 'charging' ? G.power / 130 : 0.06;
  return { x: 318 - bend * 58, y: 356 + bend * 74, bend };
}
function drawDock(ctx, G, t) {
  // Posts and planks.
  ctx.fillStyle = '#5a3d26';
  for (const px of [36, 150, 262]) ctx.fillRect(px, DOCK_Y + 8, 17, 720 - DOCK_Y);
  ctx.fillStyle = 'rgba(16,34,48,.4)';
  ctx.fillRect(0, DOCK_Y + 46, 318, 10);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#8a6238' : '#96693c';
    ctx.fillRect(0, DOCK_Y + i * 0, 322, 15);
    ctx.fillStyle = 'rgba(60,38,20,.55)';
    ctx.fillRect(0, DOCK_Y + 13, 322, 2);
    break;
  }
  ctx.fillStyle = '#7c5631';
  ctx.fillRect(0, DOCK_Y + 15, 322, 9);
  ctx.strokeStyle = 'rgba(52,34,18,.6)'; ctx.lineWidth = 2;
  for (let x = 44; x < 322; x += 46) { ctx.beginPath(); ctx.moveTo(x, DOCK_Y); ctx.lineTo(x, DOCK_Y + 15); ctx.stroke(); }
  // Bucket and tackle box: the day's kit, waiting.
  ctx.fillStyle = '#b8452e';
  ctx.beginPath(); ctx.moveTo(238, DOCK_Y); ctx.lineTo(246, DOCK_Y - 34); ctx.lineTo(284, DOCK_Y - 34); ctx.lineTo(292, DOCK_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f3522'; ctx.fillRect(244, DOCK_Y - 40, 42, 8);
  ctx.fillStyle = '#d9e6ee';
  ctx.beginPath(); ctx.ellipse(265, DOCK_Y - 38, 17, 5, 0, 0, 7); ctx.fill(); // water in the bucket
  ctx.fillStyle = '#3f6d5a'; ctx.fillRect(52, DOCK_Y - 26, 56, 26);
  ctx.fillStyle = '#33594a'; ctx.fillRect(52, DOCK_Y - 26, 56, 8);
  ctx.fillStyle = '#e8c872'; ctx.fillRect(74, DOCK_Y - 16, 12, 7);

  // Angler: straw hat, teal jacket, seated-leaning stance, both hands on the rod.
  const ax = 168, ay = DOCK_Y;
  const lean = G.phase === 'reeling' ? -7 - G.tension * 0.05 : G.phase === 'charging' ? 5 : Math.sin(t * 1.2) * 1.6;
  ctx.strokeStyle = '#31435c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax - 14, ay - 4); ctx.stroke();   // back leg
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 62); ctx.lineTo(ax + 26, ay - 2); ctx.stroke(); // front leg
  ctx.fillStyle = '#26303e';
  ctx.beginPath(); ctx.ellipse(ax - 18, ay - 2, 13, 5, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 32, ay - 1, 13, 5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(ax, ay - 60); ctx.lineTo(ax + 8 + lean, ay - 118); ctx.stroke(); // torso
  const hx = ax + 12 + lean, hy = ay - 138;
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(hx, hy, 15, 0, 7); ctx.fill();                                   // head
  ctx.fillStyle = '#e3c26a';
  ctx.beginPath(); ctx.ellipse(hx, hy - 9, 27, 7, -0.08, 0, 7); ctx.fill();                  // hat brim
  ctx.beginPath(); ctx.ellipse(hx - 1, hy - 15, 15, 10, 0, Math.PI, 0); ctx.fill();          // hat crown
  ctx.fillStyle = '#b8452e'; ctx.fillRect(hx - 16, hy - 13, 30, 5);                          // hat band
  // Arms to the rod handle, then the rod itself, bending with the strain.
  const grip = { x: ax + 44 + lean, y: ay - 104 };
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 8 + lean, ay - 112); ctx.quadraticCurveTo(ax + 34, ay - 118, grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6 + lean, ay - 106); ctx.quadraticCurveTo(ax + 30, ay - 96, grip.x - 8, grip.y + 9); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 6.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x - 8, grip.y + 9, 6.5, 0, 7); ctx.fill();
  const tip = rodTip(G);
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(grip.x - 16, grip.y + 13); ctx.lineTo(grip.x + 14, grip.y - 6); ctx.stroke(); // handle
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(grip.x + 10, grip.y - 4);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 26 + tip.bend * 30, tip.x, tip.y);
  ctx.stroke();
  // Reel under the handle; it spins while reeling.
  const spin = G.phase === 'reeling' && G.holding ? t * 14 : 0.6;
  ctx.fillStyle = '#c8d2da';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 14, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5a6a76'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 14, 10, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(grip.x + 2, grip.y + 14);
  ctx.lineTo(grip.x + 2 + Math.cos(spin) * 13, grip.y + 14 + Math.sin(spin) * 13);
  ctx.stroke();
  return tip;
}
