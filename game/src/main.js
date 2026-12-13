// main.js — one job: running the day. It owns the state machine (title -> charge -> cast ->
// wait -> bite -> fight -> catch card -> shop -> dusk summary), the input (hold/release is
// the whole control scheme, mouse, touch or Space), and drawing the line, bobber, leaping
// fish and splashes over the lake that lake.js paints. A ?shot= link poses a reachable
// state for screenshots; ?seed= replays the same lake.
import { makeRng, clamp, lerp } from './rng.js';
import { drawLake, rodTip, SCENE_W } from './lake.js';
import { drawFish, speciesById } from './fish.js';
import { castDistance, depthLabel, pickSpecies, rollWeight, biteDelay } from './cast.js';
import { startFight, updateFight } from './reel.js';
import { makeLog, addCatch } from './log.js';
import { SPOTS, BAITS, GEAR } from './shop.js';
import { sfx, setMuted, isMuted } from './audio.js';
import {
  drawPanel, drawTopHud, drawPrompt, drawPowerMeter, drawTension,
  drawTitle, drawShop, drawCatchCard, drawSummary, clockLabel,
} from './hud.js';

const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || 20261213);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const G = {
  phase: 'title', hour: 5.7, coins: 20, spot: 0, bait: 'worm', lureOwned: false,
  gear: { rod: 0, line: 0, reel: 0 }, log: makeLog(),
  power: 0, powerDir: 1, holding: false,
  castMetres: 0, castT: 0, bobber: { x: 0, y: 0 }, biteTimer: 0, nibbleTimer: 0, nibbleDip: 0,
  fish: null, fishKg: 0, dist: 0, tension: 0, fightState: 'calm', fightTimer: 0, leap: 0, leapTimer: 0,
  lastCatch: null, cardT: 0, message: '', messageT: 0, buttons: [], muted: false,
  particles: [], ripples: [], shot: params.get('shot') || '',
};
window.__dawn = G;

const waterY = (metres) => 560 - metres * 4.4;            // farther = nearer the horizon
const waterX = (metres) => 362 + metres * 15.2;
function say(s) { statusEl.textContent = s; }
function message(s, secs = 2.6) { G.message = s; G.messageT = secs; }
function splash(x, y, n = 26, power = 1) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: rng.range(-95, 95) * power, vy: rng.range(-230, -60) * power,
      r: rng.range(1.6, 4.2), life: rng.range(0.4, 0.85),
    });
  }
  G.ripples.push({ x, y, r: 8, life: 1 });
  G.ripples.push({ x, y, r: 2, life: 1, delay: 0.16 });
}
function advanceClock(hours) {
  G.hour += hours;
  if (G.hour >= 19.25 && (G.phase === 'ready' || G.phase === 'caught')) {
    G.phase = 'summary';
    say('Dusk. The day is done.');
  }
}

// ---- the hold/release control scheme --------------------------------------
function press() {
  if (G.holding) return;
  G.holding = true;
  if (G.phase === 'title') { G.phase = 'ready'; say('Hold to charge your cast.'); return; }
  if (G.phase === 'ready') { G.phase = 'charging'; G.power = 0; G.powerDir = 1; return; }
  if (G.phase === 'bite') {
    G.phase = 'reeling';
    startFight(G, G.pendingSpecies, G.pendingKg, rng);
    sfx.hook(); sfx.splash();
    splash(G.bobber.x, G.bobber.y, 34, 1.15);
    say(`Hooked a ${G.fish.name}! Hold while it is calm, let go when it runs.`);
    return;
  }
  if (G.phase === 'caught') { G.phase = 'ready'; advanceClock(0); }
}
function release() {
  G.holding = false;
  if (G.phase !== 'charging') return;
  G.castMetres = castDistance(G.power, G.gear);
  G.phase = 'casting';
  G.castT = 0;
  sfx.cast();
  advanceClock(0.55);
  say(`Cast ${G.castMetres.toFixed(1)} metres into ${depthLabel(G.castMetres)}.`);
}
function onButton(id) {
  const canChoose = ['title', 'ready', 'caught', 'shop'].includes(G.phase);
  if (id === 'shop' && canChoose) { G.phase = 'shop'; return; }
  if (id === 'close-shop') { G.phase = 'ready'; return; }
  if (id === 'new-day') {
    G.log = makeLog(); G.hour = 5.7; G.phase = 'ready'; G.lastCatch = null;
    message('A new dawn. The lake is quiet again.');
    return;
  }
  if (id.startsWith('spot:') && canChoose) {
    G.spot = Number(id.slice(5));
    message(`${SPOTS[G.spot].name} — ${SPOTS[G.spot].blurb}`);
    if (G.phase === 'caught') G.phase = 'ready';
    return;
  }
  if (id.startsWith('bait:') && canChoose) {
    const bait = BAITS.find((b) => b.id === id.slice(5));
    if (bait.id === 'lure' && !G.lureOwned) { G.phase = 'shop'; message('The shiny lure is in the tackle shop.'); return; }
    G.bait = bait.id;
    message(`${bait.name} on the hook. ${bait.blurb}`);
    if (G.phase === 'caught') G.phase = 'ready';
    return;
  }
  if (id.startsWith('buy:')) {
    const what = id.slice(4);
    if (what === 'lure') {
      if (G.coins >= 60 && !G.lureOwned) { G.coins -= 60; G.lureOwned = true; G.bait = 'lure'; sfx.buy(); message('Shiny lure bought and tied on.'); }
      else sfx.denied();
      return;
    }
    const gear = GEAR.find((g) => g.id === what);
    const lv = G.gear[what];
    if (lv < 3 && G.coins >= gear.costs[lv]) {
      G.coins -= gear.costs[lv]; G.gear[what]++; sfx.buy();
      message(`${gear.name} upgraded — ${gear.effect(G.gear[what])}.`);
    } else sfx.denied();
  }
}
function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (1280 / r.width), y: (e.clientY - r.top) * (720 / r.height) };
}
canvas.addEventListener('pointerdown', (e) => {
  const p = pointerPos(e);
  const hit = [...G.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { onButton(hit.id); return; }
  if (p.x < SCENE_W) press();
});
window.addEventListener('pointerup', () => release());
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.code === 'Enter' && G.phase === 'title') press();
  else if (e.code === 'KeyS') {
    if (G.phase === 'shop') G.phase = 'ready';
    else if (['ready', 'title', 'caught'].includes(G.phase)) G.phase = 'shop';
  } else if (e.code === 'Escape' && G.phase === 'shop') G.phase = 'ready';
  else if (e.code === 'KeyM') { G.muted = !isMuted(); setMuted(G.muted); }
  else if (e.code === 'KeyB') {
    const order = BAITS.filter((b) => b.id !== 'lure' || G.lureOwned);
    const i = order.findIndex((b) => b.id === G.bait);
    onButton(`bait:${order[(i + 1) % order.length].id}`);
  } else if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) onButton(`spot:${Number(e.code.slice(5)) - 1}`);
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });

// ---- simulation ------------------------------------------------------------
function update(dt, t) {
  if (G.messageT > 0) G.messageT -= dt;
  G.cardT += dt;
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt; }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const r of G.ripples) {
    if (r.delay > 0) { r.delay -= dt; continue; }
    r.r += 46 * dt; r.life -= dt * 0.75;
  }
  G.ripples = G.ripples.filter((r) => r.life > 0);
  G.nibbleDip = Math.max(0, G.nibbleDip - dt * 3);

  if (G.phase === 'charging') {
    G.power += G.powerDir * 88 * dt;
    if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.phase === 'casting') {
    G.castT += dt / 0.72;
    if (G.castT >= 1) {
      G.phase = 'waiting';
      G.bobber = { x: waterX(G.castMetres), y: waterY(G.castMetres) };
      G.biteTimer = biteDelay(G, rng);
      G.nibbleTimer = rng.range(0.7, 1.4);
      sfx.plop();
      splash(G.bobber.x, G.bobber.y, 14, 0.55);
      message(`${G.castMetres.toFixed(1)} m — ${depthLabel(G.castMetres)} at ${SPOTS[G.spot].name}.`);
    }
  } else if (G.phase === 'waiting') {
    G.biteTimer -= dt;
    G.nibbleTimer -= dt;
    if (G.nibbleTimer <= 0 && G.biteTimer > 0.5) {
      G.nibbleTimer = rng.range(0.8, 1.7);
      G.nibbleDip = 1;
      sfx.nibble();
      G.ripples.push({ x: G.bobber.x, y: G.bobber.y + 4, r: 5, life: 0.8 });
    }
    if (G.biteTimer <= 0) {
      G.phase = 'bite';
      G.biteWindow = 1.15;
      G.pendingSpecies = pickSpecies(G, rng);
      G.pendingKg = rollWeight(G.pendingSpecies, rng, G.castMetres);
      sfx.bite();
      splash(G.bobber.x, G.bobber.y, 30, 0.95);
      say('It bites! Press now!');
    }
  } else if (G.phase === 'bite') {
    G.biteWindow -= dt;
    if (rng.chance(dt * 22)) splash(G.bobber.x + rng.range(-16, 16), G.bobber.y, 5, 0.6);
    if (G.biteWindow <= 0) {
      G.phase = 'ready';
      message('Too slow — it spat the hook and slipped away.');
      say('The fish got away. Cast again.');
      advanceClock(0);
    }
  } else if (G.phase === 'reeling') {
    const events = [];
    const result = updateFight(G, dt, G.holding, rng, events);
    for (const ev of events) {
      if (ev === 'click') sfx.reelClick();
      if (ev === 'leap') { sfx.splash(); splash(waterX(G.dist), waterY(G.dist), 36, 1.25); }
      if (ev === 'run') say("It's running — let go!");
      if (ev === 'calm') say('Calm again — hold to reel.');
    }
    if (G.fightState === 'run' && rng.chance(dt * 16)) splash(waterX(G.dist), waterY(G.dist), 6, 0.7);
    if (result === 'snapped') {
      G.phase = 'ready';
      sfx.snap();
      splash(waterX(G.dist), waterY(G.dist), 30, 1.1);
      message(`The line snapped! The ${G.fish.name} keeps the ${G.bait}. Stronger line would help.`, 3.6);
      say('The line snapped.');
      G.fish = null;
      advanceClock(0);
    } else if (result === 'caught') {
      const coins = Math.max(2, Math.round(G.fishKg * G.fish.coinsPerKg));
      const { entry, isNew } = addCatch(G.log, G.fish, G.fishKg, coins, clockLabel(G.hour));
      G.coins += coins;
      G.lastCatch = { ...entry, isNew };
      G.phase = 'caught';
      G.cardT = 0;
      sfx.caught(G.fish.id === 'golden');
      splash(330, 540, 40, 1.3);
      say(`Caught a ${G.fish.name}, ${G.fishKg.toFixed(1)} kilograms, worth ${coins} coins.`);
      const opened = SPOTS.find((s) => s.unlockAt === G.log.catches.length);
      if (opened) message(`${opened.name} is open! Choose it in the log panel.`, 4);
    }
  }
}

// ---- drawing the action over the lake --------------------------------------
function drawLine(ctx, tip, endX, endY, sag, t) {
  ctx.strokeStyle = 'rgba(250,250,244,.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + sag, endX, endY);
  ctx.stroke();
}
function drawBobber(ctx, x, y, t, sunk) {
  const bob = Math.sin(t * 2.6) * 2.4 - G.nibbleDip * 5 - (sunk ? 13 : 0);
  ctx.beginPath(); ctx.ellipse(x, y + 5, 17, 4.5, 0, 0, 7);
  ctx.fillStyle = 'rgba(14,34,50,.35)'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + bob, 9, 0, 7);
  ctx.fillStyle = '#f4f1e8'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + bob, 9, Math.PI, 0);
  ctx.fillStyle = '#d63a2a'; ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,30,.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x, y + bob, 9, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#d63a2a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y + bob - 8); ctx.lineTo(x, y + bob - 19); ctx.stroke();
  return y + bob - 19;
}
function drawAction(ctx, t) {
  const tip = rodTip(G);
  // Ripples under everything.
  for (const r of G.ripples) {
    if (r.delay > 0) continue;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, 7);
    ctx.strokeStyle = `rgba(235,248,252,${0.55 * r.life})`;
    ctx.lineWidth = 2.2; ctx.stroke();
  }
  if (G.phase === 'ready' || G.phase === 'title' || G.phase === 'shop' || G.phase === 'summary') {
    // Lure dangling from the rod tip, waiting.
    const lx = tip.x + Math.sin(t * 1.7) * 5, ly = tip.y + 44;
    drawLine(ctx, tip, lx, ly, 4, t);
    ctx.fillStyle = G.bait === 'lure' ? '#ffd166' : G.bait === 'bread' ? '#e8c872' : '#a85b4a';
    ctx.beginPath(); ctx.ellipse(lx, ly + 5, 6, 8, 0.4, 0, 7); ctx.fill();
  } else if (G.phase === 'charging') {
    drawLine(ctx, tip, tip.x + 8, tip.y + 40, 2, t);
  } else if (G.phase === 'casting') {
    const u = clamp(G.castT, 0, 1);
    const tx = waterX(G.castMetres), ty = waterY(G.castMetres);
    const x = lerp(tip.x, tx, u);
    const y = lerp(tip.y, ty, u) - Math.sin(u * Math.PI) * 190;
    drawLine(ctx, tip, x, y, 26 * (1 - u), t);
    ctx.fillStyle = '#d63a2a';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(x, y + 3, 8, 0.15, Math.PI - 0.15); ctx.fill();
  } else if (G.phase === 'waiting' || G.phase === 'bite') {
    const sunk = G.phase === 'bite';
    const topY = drawBobber(ctx, G.bobber.x, G.bobber.y, t, sunk);
    drawLine(ctx, tip, G.bobber.x, topY, sunk ? 6 : 42, t);
    if (sunk) {
      // The bite reads in the frame: a huge mark over the diving bobber.
      const pulse = 1 + Math.sin(t * 16) * 0.1;
      ctx.save();
      ctx.translate(G.bobber.x, G.bobber.y - 86);
      ctx.scale(pulse, pulse);
      ctx.font = '900 84px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 10; ctx.strokeStyle = '#fff6e6';
      ctx.strokeText('!', 0, 0);
      ctx.fillStyle = '#d63a2a';
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  } else if (G.phase === 'reeling' && G.fish) {
    const fx = waterX(G.dist), fyBase = waterY(G.dist);
    const leapH = Math.sin(clamp(G.leap, 0, 1) * Math.PI) * 158;
    const fy = fyBase - 16 - leapH + Math.sin(t * 5) * (G.leap > 0 ? 0 : 4);
    const len = clamp(118 + G.fishKg * 46, 130, 312);
    const angle = G.leap > 0 ? -0.62 + G.leap * 0.5 : Math.sin(t * 6) * 0.12;
    // Shadow / churned water where the fish is.
    ctx.beginPath(); ctx.ellipse(fx, fyBase + 8, len * 0.42, 13, 0, 0, 7);
    ctx.fillStyle = 'rgba(12,32,48,.4)'; ctx.fill();
    if (G.fightState === 'warn') {
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7; ctx.strokeStyle = '#fff6e6';
      ctx.strokeText('…', fx, fy - len * 0.34);
      ctx.fillStyle = '#d99020';
      ctx.fillText('…', fx, fy - len * 0.34);
    }
    drawFish(ctx, G.fish, fx, fy, len, angle, -1, t);
    // Line from the bent rod tip straight to the fish's mouth — taut, trembling under strain.
    const mouthX = fx - Math.cos(angle) * len * 0.47;
    const mouthY = fy + Math.sin(angle) * len * 0.47;
    const tremble = G.tension > 70 ? Math.sin(t * 46) * 2.2 : 0;
    drawLine(ctx, tip, mouthX + tremble, mouthY, clamp(30 - G.tension * 0.34, -4, 30), t);
  } else if (G.phase === 'caught' && G.lastCatch) {
    drawLine(ctx, tip, tip.x + 8, tip.y + 40, 4, t);
  }
  // Splash droplets over everything.
  ctx.fillStyle = 'rgba(240,250,253,.92)';
  for (const p of G.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
}

function render(t) {
  G.buttons = [];
  drawLake(ctx, G, t);
  drawAction(ctx, t);
  drawTopHud(ctx, G);
  if (G.phase === 'charging') drawPowerMeter(ctx, G);
  if (G.phase === 'reeling') drawTension(ctx, G);
  drawPrompt(ctx, G);
  if (G.phase === 'title') drawTitle(ctx, G, t);
  if (G.phase === 'shop') drawShop(ctx, G);
  if (G.phase === 'caught') drawCatchCard(ctx, G, t);
  if (G.phase === 'summary') drawSummary(ctx, G, t);
  drawPanel(ctx, G);
}

// ---- screenshot poses: states reachable in normal play, posed for the camera
function seedLog(entries, coins) {
  G.log = makeLog();
  for (const [id, kg, c] of entries) addCatch(G.log, speciesById(id), kg, c, '06:10');
  G.coins = coins;
}
function applyShot(shot) {
  const day = [
    ['bluegill', 0.5, 7], ['tilapia', 1.4, 22], ['bluegill', 0.6, 8], ['tilapia', 1.9, 30],
    ['catfish', 2.6, 52], ['koi', 1.8, 61], ['tilapia', 1.1, 18],
  ]; // 7 fish, 9.9 kg, 198 coins earned
  if (shot === 'cover') {
    seedLog(day, 186);
    G.hour = 6.35; G.spot = 1; G.bait = 'bread';
    G.gear = { rod: 1, line: 1, reel: 0 };
    G.phase = 'reeling';
    G.fish = speciesById('koi'); G.fishKg = 3.2;
    G.castMetres = 19; G.dist = 16.4; G.tension = 68;
    G.fightState = 'run'; G.leap = 0.58; G.holding = false;
    splash(waterX(G.dist), waterY(G.dist), 46, 1.5);
    for (const p of G.particles) { p.x += p.vx * 0.32; p.y += p.vy * 0.32 + 34; }
  } else if (shot === 'title') {
    G.hour = 6.1; G.phase = 'title';
  } else if (shot === 'shop') {
    seedLog(day, 186);
    G.hour = 9.6; G.spot = 1; G.bait = 'bread';
    G.gear = { rod: 1, line: 1, reel: 1 };
    G.phase = 'shop';
  } else if (shot === 'rare') {
    // Ten fish landed first, so the Deep Middle is honestly open when the golden carp bites.
    seedLog([...day, ['bluegill', 0.4, 6], ['tilapia', 1.6, 26], ['catfish', 3.1, 62], ['golden', 4.8, 432]], 712);
    G.hour = 6.8; G.spot = 2; G.bait = 'lure'; G.lureOwned = true;
    G.gear = { rod: 2, line: 2, reel: 1 };
    G.lastCatch = { speciesId: 'golden', name: 'Golden Carp', kg: 4.8, coins: 432, isNew: true };
    G.phase = 'caught'; G.cardT = 1;
  }
}
if (G.shot) applyShot(G.shot);

function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * s)}px`;
  canvas.style.height = `${Math.floor(720 * s)}px`;
}
addEventListener('resize', fit);
fit();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.shot) update(dt, now / 1000);
  render(G.shot ? 2.3 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
say('Dawn Cast. Click or press Enter to start fishing.');
