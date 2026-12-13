// hud.js — one job: everything the player reads. A wooden log panel on the right always shows
// the counted catch, the weight and the coins the day is worth, the latest fish, the species
// collection, and the spot/bait choices — so the water stays clean. Meters for cast power and
// line tension, the title, the tackle shop and the catch card also live here.
import { SPECIES, speciesById, drawFish } from './fish.js';
import { SPOTS, BAITS, GEAR } from './shop.js';
import { phaseName } from './lake.js';
import { fmtKg } from './log.js';
import { clamp } from './rng.js';

export const PANEL_X = 920;
const INK = '#2b1d12';
const PAPER = '#f7ead2';

export function clockLabel(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, font, colour, align = 'left') {
  ctx.font = font; ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
export function button(ctx, G, id, x, y, w, h, label, opts = {}) {
  const { fill = '#f7ead2', ink = INK, font = '700 16px system-ui, sans-serif', disabled = false, selected = false } = opts;
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = disabled ? 'rgba(120,100,80,.55)' : fill; ctx.fill();
  ctx.lineWidth = selected ? 3.5 : 1.6;
  ctx.strokeStyle = selected ? '#ffd166' : 'rgba(43,29,18,.55)'; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, font, disabled ? 'rgba(247,234,210,.75)' : ink, 'center');
  if (!disabled) G.buttons.push({ id, x, y, w, h });
}

export function drawPanel(ctx, G) {
  const x = PANEL_X, w = 1280 - PANEL_X;
  // Wooden board.
  ctx.fillStyle = '#6e4a2c'; ctx.fillRect(x, 0, w, 720);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,220,170,.05)' : 'rgba(30,18,8,.07)';
    ctx.fillRect(x + i * 60, 0, 60, 720);
    ctx.fillStyle = 'rgba(40,24,12,.5)'; ctx.fillRect(x + i * 60, 0, 2, 720);
  }
  ctx.fillStyle = 'rgba(20,12,6,.35)'; ctx.fillRect(x, 0, 5, 720);
  text(ctx, "TODAY'S LOG", x + 20, 27, '800 25px Georgia, serif', PAPER);
  text(ctx, `${clockLabel(G.hour)} · ${phaseName(G.hour)}`, x + w - 18, 27, '700 17px system-ui, sans-serif', '#ffd9a0', 'right');
  // Counted catch: fish, weight, coins — what the day is worth, always on show.
  const boxes = [
    [`${G.log.catches.length}`, 'FISH CAUGHT'],
    [fmtKg(G.log.totalKg), 'TOTAL WEIGHT'],
    [`${G.coins}`, 'COINS'],
  ];
  boxes.forEach(([big, small], i) => {
    const bx = x + 16 + i * 112;
    rr(ctx, bx, 52, 104, 60, 10);
    ctx.fillStyle = PAPER; ctx.fill();
    ctx.strokeStyle = 'rgba(43,29,18,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, big, bx + 52, 76, '800 27px system-ui, sans-serif', INK, 'center');
    text(ctx, small, bx + 52, 100, '700 10.5px system-ui, sans-serif', '#7a5c38', 'center');
  });
  // Latest catches.
  text(ctx, 'Latest catches', x + 20, 132, '800 17px Georgia, serif', PAPER);
  const recent = G.log.catches.slice(-4).reverse();
  if (!recent.length) {
    text(ctx, 'Nothing yet — the lake is waiting.', x + 20, 158, 'italic 15px Georgia, serif', 'rgba(247,234,210,.8)');
  }
  recent.forEach((c, i) => {
    const y = 156 + i * 27;
    const sp = speciesById(c.speciesId);
    drawFish(ctx, sp, x + 38, y, 42, 0, 1, 0);
    text(ctx, c.name, x + 68, y, '700 16px system-ui, sans-serif', PAPER);
    text(ctx, `${c.kg.toFixed(1)} kg · +${c.coins}`, x + w - 18, y, '700 15px system-ui, sans-serif', '#ffd9a0', 'right');
  });
  // Species collection: silhouettes until landed.
  text(ctx, `Species ${G.log.seen.size} / ${SPECIES.length}`, x + 20, 278, '800 17px Georgia, serif', PAPER);
  SPECIES.forEach((sp, i) => {
    const cx = x + 20 + (i % 2) * 168, cy = 306 + Math.floor(i / 2) * 36;
    const seen = G.log.seen.has(sp.id);
    ctx.save();
    if (!seen) ctx.globalAlpha = 0.32;
    drawFish(ctx, sp, cx + 30, cy, 54, 0, 1, 0);
    ctx.restore();
    text(ctx, seen ? sp.name : '???', cx + 66, cy, '700 14.5px system-ui, sans-serif', seen ? PAPER : 'rgba(247,234,210,.55)');
  });
  // Spots: opened by catching fish, each with different fish.
  text(ctx, 'Fishing spot', x + 20, 428, '800 17px Georgia, serif', PAPER);
  SPOTS.forEach((spot, i) => {
    const y = 444 + i * 42;
    const locked = G.log.catches.length < spot.unlockAt;
    const label = locked
      ? `${spot.name} — catch ${spot.unlockAt} fish to open`
      : `${spot.name} · ${spot.depth}`;
    button(ctx, G, `spot:${i}`, x + 16, y, w - 32, 36, label, {
      selected: G.spot === i, disabled: locked,
      fill: G.spot === i ? '#ffe3ae' : PAPER, font: '700 15px system-ui, sans-serif',
    });
  });
  // Bait.
  text(ctx, 'Bait', x + 20, 584, '800 17px Georgia, serif', PAPER);
  BAITS.forEach((bait, i) => {
    const owned = bait.id !== 'lure' || G.lureOwned;
    button(ctx, G, `bait:${bait.id}`, x + 16 + i * 112, 600, 104, 36,
      owned ? bait.name : `${bait.name} ${bait.cost}`, {
        selected: G.bait === bait.id, fill: G.bait === bait.id ? '#ffe3ae' : PAPER,
        font: '700 14px system-ui, sans-serif',
      });
  });
  button(ctx, G, 'shop', x + 16, 646, w - 32, 42, 'TACKLE SHOP — gear & upgrades  (S)', {
    fill: '#ffd166', font: '800 16px system-ui, sans-serif',
  });
  text(ctx, 'Hold SPACE / mouse: charge cast · release: throw', x + w / 2, 702, '600 12.5px system-ui, sans-serif', 'rgba(247,234,210,.75)', 'center');
}

export function drawTopHud(ctx, G) {
  // The counted catch, big over the water too — readable at a glance.
  const label = `${G.log.catches.length} FISH CAUGHT   ·   ${fmtKg(G.log.totalKg)}   ·   ${G.coins} COINS`;
  ctx.font = '800 23px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 92;
  rr(ctx, 16, 14, w, 46, 23);
  ctx.fillStyle = 'rgba(24,32,44,.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,.7)'; ctx.lineWidth = 1.8; ctx.stroke();
  drawFish(ctx, speciesById('koi'), 52, 37, 52, 0, 1, 0);
  text(ctx, label, 88, 38, '800 23px system-ui, sans-serif', '#fff6e6');
  const spot = `${SPOTS[G.spot].name} · ${BAITS.find((b) => b.id === G.bait).name} · ${phaseName(G.hour)} ${clockLabel(G.hour)}`;
  ctx.font = '700 16px system-ui, sans-serif';
  const w2 = ctx.measureText(spot).width + 34;
  rr(ctx, 16, 68, w2, 32, 16);
  ctx.fillStyle = 'rgba(24,32,44,.62)'; ctx.fill();
  text(ctx, spot, 33, 85, '700 16px system-ui, sans-serif', '#ffe9c4');
  if (G.muted) text(ctx, 'muted (M)', 896, 30, '700 14px system-ui, sans-serif', 'rgba(255,246,230,.85)', 'right');
}

function banner(ctx, s, y, fill, ink = '#fff6e6', size = 30) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(s).width + 52;
  rr(ctx, 460 - w / 2, y - 27, w, 54, 27);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,230,.8)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, s, 460, y + 1, `800 ${size}px system-ui, sans-serif`, ink, 'center');
}
export function drawPrompt(ctx, G) {
  const p = {
    ready: 'HOLD to charge your cast — farther reaches rarer fish',
    waiting: 'Waiting… watch the bobber. Nibbles telegraph the bite.',
    casting: '',
    bite: 'IT BITES — PRESS!',
    caught: '',
    title: '', shop: '', summary: '', charging: '', reeling: '',
  }[G.phase];
  if (p) banner(ctx, p, 676, G.phase === 'bite' ? 'rgba(184,69,46,.92)' : 'rgba(24,32,44,.78)', '#fff6e6', G.phase === 'bite' ? 34 : 21);
  if (G.message && G.messageT > 0) banner(ctx, G.message, 128, 'rgba(24,32,44,.82)', '#ffe9c4', 22);
}

export function drawPowerMeter(ctx, G) {
  const x = 230, y = 636, w = 460;
  text(ctx, 'CAST POWER', 460, y - 20, '800 16px system-ui, sans-serif', '#fff6e6', 'center');
  rr(ctx, x, y, w, 26, 13);
  ctx.fillStyle = 'rgba(24,32,44,.8)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.6, '#ffd166'); grad.addColorStop(1, '#e86a2a');
  rr(ctx, x + 3, y + 3, (w - 6) * clamp(G.power / 100, 0, 1), 20, 10);
  ctx.fillStyle = grad; ctx.fill();
  text(ctx, 'shallows', x + 8, y + 42, '700 13px system-ui, sans-serif', 'rgba(255,246,230,.9)');
  text(ctx, 'deep water — bigger, rarer fish', x + w - 8, y + 42, '700 13px system-ui, sans-serif', 'rgba(255,246,230,.9)', 'right');
}

export function drawTension(ctx, G) {
  const state = G.fightState;
  if (state === 'run') banner(ctx, "IT'S RUNNING — LET GO!", 612, 'rgba(184,69,46,.94)', '#fff6e6', 30);
  else if (state === 'warn') banner(ctx, 'It tenses… get ready…', 612, 'rgba(217,144,32,.94)', '#fff6e6', 26);
  else banner(ctx, 'HOLD TO REEL — it is calm', 612, 'rgba(47,125,79,.92)', '#fff6e6', 26);
  const x = 230, y = 652, w = 460;
  rr(ctx, x, y, w, 28, 14);
  ctx.fillStyle = 'rgba(24,32,44,.85)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b06a'); grad.addColorStop(0.55, '#ffd166'); grad.addColorStop(0.82, '#e86a2a'); grad.addColorStop(1, '#d63a2a');
  rr(ctx, x + 3, y + 3, (w - 6) * clamp(G.tension / 100, 0, 1), 22, 11);
  ctx.fillStyle = grad; ctx.fill();
  // The red zone where the line is about to snap.
  ctx.fillStyle = 'rgba(214,58,42,.35)';
  ctx.fillRect(x + w * 0.85, y + 3, w * 0.15 - 3, 22);
  text(ctx, `LINE TENSION ${Math.round(G.tension)}%`, x + 12, y + 15, '800 15px system-ui, sans-serif', '#fff6e6');
  text(ctx, G.tension > 82 ? 'ABOUT TO SNAP!' : 'red = snap', x + w - 12, y + 15, '800 15px system-ui, sans-serif', '#fff6e6', 'right');
  text(ctx, `${G.fish ? G.fish.name : 'Fish'} — ${G.dist.toFixed(1)} m from the dock`, 460, y + 46, '800 17px system-ui, sans-serif', '#fff6e6', 'center');
}

export function drawTitle(ctx, G, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, 'rgba(20,28,48,.42)'); grad.addColorStop(0.55, 'rgba(20,28,48,.18)'); grad.addColorStop(1, 'rgba(20,28,48,.55)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 920, 720);
  text(ctx, 'DAWN CAST', 460, 148, '800 92px Georgia, serif', '#fff6e6', 'center');
  text(ctx, '— The Quiet Lake —', 460, 208, 'italic 700 32px Georgia, serif', '#ffd9a0', 'center');
  text(ctx, 'One dock, three spots, six species, and a day that changes what bites.', 460, 248, '600 19px system-ui, sans-serif', '#fff6e6', 'center');
  const steps = [
    ['1 · CAST', 'Hold to charge, release\nto throw. Farther = rarer.'],
    ['2 · READ THE BITE', 'Nibbles telegraph it.\nBobber dives + “!” = press!'],
    ['3 · REEL BY READING', 'Hold while it is calm,\nlet go while it runs.'],
  ];
  steps.forEach(([head, body], i) => {
    const x = 72 + i * 272;
    rr(ctx, x, 292, 252, 118, 14);
    ctx.fillStyle = 'rgba(247,234,210,.94)'; ctx.fill();
    ctx.strokeStyle = 'rgba(43,29,18,.5)'; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, head, x + 126, 322, '800 19px system-ui, sans-serif', '#b8452e', 'center');
    body.split('\n').forEach((line, j) => text(ctx, line, x + 126, 352 + j * 24, '600 16px system-ui, sans-serif', INK, 'center'));
  });
  text(ctx, 'Sell every catch, upgrade rod, line and reel, open the lily bay and the deep middle —', 460, 452, '600 17px system-ui, sans-serif', '#fff6e6', 'center');
  text(ctx, 'and watch for one golden glint at dawn.', 460, 478, 'italic 700 18px Georgia, serif', '#ffd166', 'center');
  rr(ctx, 56, 502, 808, 112, 16);
  ctx.fillStyle = 'rgba(20,28,44,.55)'; ctx.fill();
  SPECIES.forEach((sp, i) => {
    drawFish(ctx, sp, 150 + i * 132, 544, sp.id === 'eel' ? 104 : 92, 0, 1, t + i);
    text(ctx, sp.name, 150 + i * 132, 590, '700 14px system-ui, sans-serif', '#fff6e6', 'center');
  });
  banner(ctx, 'CLICK OR PRESS ENTER TO START FISHING', 660, 'rgba(184,69,46,.94)', '#fff6e6', 24);
}

export function drawShop(ctx, G) {
  ctx.fillStyle = 'rgba(16,22,36,.62)'; ctx.fillRect(0, 0, 920, 720);
  rr(ctx, 110, 66, 700, 588, 20);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'TACKLE SHOP', 460, 112, '800 42px Georgia, serif', INK, 'center');
  text(ctx, `You have ${G.coins} coins — every catch is sold the moment it lands.`, 460, 148, '600 17px system-ui, sans-serif', '#7a5c38', 'center');
  GEAR.forEach((gear, i) => {
    const y = 186 + i * 104, lv = G.gear[gear.id];
    rr(ctx, 150, y, 620, 90, 14);
    ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.strokeStyle = 'rgba(43,29,18,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, gear.name, 176, y + 28, '800 22px system-ui, sans-serif', INK);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.beginPath(); ctx.arc(176 + p * 26 + 8, y + 58, 8, 0, 7);
      ctx.fillStyle = p < lv ? '#e86a2a' : 'rgba(43,29,18,.18)'; ctx.fill();
    }
    text(ctx, gear.blurb, 268, y + 58, '600 15.5px system-ui, sans-serif', '#5d4630');
    text(ctx, `now: ${gear.effect(lv)}`, 620, y + 28, '700 15px system-ui, sans-serif', '#b8452e', 'right');
    if (lv >= 3) {
      text(ctx, 'MAX', 700, y + 45, '800 20px system-ui, sans-serif', '#2f7d4f', 'center');
    } else {
      button(ctx, G, `buy:${gear.id}`, 636, y + 20, 112, 50, `Buy ${gear.costs[lv]}`, {
        fill: G.coins >= gear.costs[lv] ? '#ffd166' : 'rgba(150,130,105,.6)',
        font: '800 18px system-ui, sans-serif',
      });
    }
  });
  // The lure lives in the shop too.
  const y = 498;
  rr(ctx, 150, y, 620, 78, 14);
  ctx.fillStyle = '#fffaf0'; ctx.fill();
  ctx.strokeStyle = 'rgba(43,29,18,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, 'Shiny Lure (bait)', 176, y + 26, '800 22px system-ui, sans-serif', INK);
  text(ctx, 'Flashes in deep water. The golden carp cannot ignore it.', 176, y + 54, '600 15.5px system-ui, sans-serif', '#5d4630');
  if (G.lureOwned) text(ctx, 'OWNED', 700, y + 39, '800 20px system-ui, sans-serif', '#2f7d4f', 'center');
  else button(ctx, G, 'buy:lure', 636, y + 14, 112, 50, 'Buy 60', {
    fill: G.coins >= 60 ? '#ffd166' : 'rgba(150,130,105,.6)', font: '800 18px system-ui, sans-serif',
  });
  button(ctx, G, 'close-shop', 340, 592, 240, 48, 'Back to the water (S)', { fill: '#2f7d4f', ink: '#fff6e6', font: '800 17px system-ui, sans-serif' });
}

export function drawCatchCard(ctx, G, t) {
  const c = G.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  ctx.fillStyle = 'rgba(16,22,36,.45)'; ctx.fillRect(0, 0, 920, 720);
  const pop = clamp(G.cardT * 3, 0, 1);
  const w = 560 * (0.85 + pop * 0.15), h = 430 * (0.85 + pop * 0.15);
  const x = 460 - w / 2, y = 340 - h / 2;
  rr(ctx, x, y, w, h, 22);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.strokeStyle = sp.id === 'golden' ? '#d18f0e' : '#6e4a2c'; ctx.lineWidth = sp.id === 'golden' ? 6 : 4; ctx.stroke();
  text(ctx, c.isNew ? '★ NEW SPECIES! ★' : 'CAUGHT!', 460, y + 42, '800 30px Georgia, serif', c.isNew ? '#b8452e' : '#2f7d4f', 'center');
  drawFish(ctx, sp, 460, y + 150, sp.id === 'eel' ? 400 : 330, -0.06, 1, t);
  text(ctx, sp.name, 460, y + 248, '800 44px Georgia, serif', INK, 'center');
  text(ctx, `${sp.rarity} · ${c.kg.toFixed(2)} kg · sold for ${c.coins} coins`, 460, y + 292, '800 21px system-ui, sans-serif', '#7a5c38', 'center');
  text(ctx, sp.note, 460, y + 326, 'italic 600 17px Georgia, serif', '#5d4630', 'center');
  text(ctx, `Day so far: ${G.log.catches.length} fish · ${fmtKg(G.log.totalKg)} · ${G.coins} coins`, 460, y + 360, '700 16px system-ui, sans-serif', INK, 'center');
  banner(ctx, 'CLICK OR PRESS SPACE TO CAST AGAIN', 664, 'rgba(47,125,79,.94)', '#fff6e6', 21);
}

export function drawSummary(ctx, G, t) {
  ctx.fillStyle = 'rgba(16,22,36,.66)'; ctx.fillRect(0, 0, 920, 720);
  rr(ctx, 170, 92, 580, 520, 22);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'THE DAY IS DONE', 460, 146, '800 42px Georgia, serif', INK, 'center');
  text(ctx, 'Dusk settles on the Quiet Lake. Here is what the day was worth:', 460, 188, '600 17px system-ui, sans-serif', '#7a5c38', 'center');
  const rows = [
    ['Fish caught', `${G.log.catches.length}`],
    ['Total weight', fmtKg(G.log.totalKg)],
    ['Coins earned today', `${G.log.earned}`],
    ['Species found', `${G.log.seen.size} / ${SPECIES.length}`],
    ['Best fish', G.log.best ? `${G.log.best.name}, ${G.log.best.kg.toFixed(1)} kg` : '—'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 240 + i * 46;
    text(ctx, k, 250, y, '600 19px system-ui, sans-serif', '#5d4630');
    text(ctx, v, 670, y, '800 21px system-ui, sans-serif', INK, 'right');
  });
  if (G.log.best) drawFish(ctx, speciesById(G.log.best.speciesId), 460, 502, 240, 0, 1, t);
  button(ctx, G, 'new-day', 320, 540, 280, 50, 'Start a new day at dawn', { fill: '#e86a2a', ink: '#fff6e6', font: '800 18px system-ui, sans-serif' });
}
