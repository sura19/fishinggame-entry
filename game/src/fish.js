// fish.js — one job: the six species of the Quiet Lake and how each one looks.
// Every fish is drawn from its own body plan — a koi is orange with white patches, a catfish
// is slate-dark with whiskers, an eel is a long ribbon, the golden carp sparkles — so the
// catch card and the leaping fish on the line read as their species at a glance.
// fight: how hard it runs against the line. spots/times/baits: where it is likely to bite.
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', minKg: 0.2, maxKg: 0.7, coinsPerKg: 14, fight: 0.55,
    body: '#5f8f6a', belly: '#cfe3b8', fin: '#3d6b4c', rarity: 'Common',
    note: 'Small, bold, first to the bread.', spots: [3, 1, 0.3], baits: { worm: 1, bread: 2.2, lure: 0.4 } },
  { id: 'tilapia', name: 'Tilapia', minKg: 0.6, maxKg: 2.2, coinsPerKg: 16, fight: 0.8,
    body: '#7d8b74', belly: '#d8dcc4', fin: '#5a6a52', rarity: 'Common',
    note: 'Striped and steady; the dock regular.', spots: [2.4, 2, 1], baits: { worm: 1.6, bread: 1.4, lure: 0.7 } },
  { id: 'catfish', name: 'Catfish', minKg: 1.2, maxKg: 4.6, coinsPerKg: 20, fight: 1.15,
    body: '#46536b', belly: '#aebacd', fin: '#323e55', rarity: 'Uncommon',
    note: 'Whiskers first. Wakes up at dusk.', spots: [1, 1.4, 2.4], baits: { worm: 2.2, bread: 0.5, lure: 0.8 }, duskLover: true },
  { id: 'koi', name: 'Koi', minKg: 1.0, maxKg: 3.8, coinsPerKg: 34, fight: 1.05,
    body: '#e86a2a', belly: '#fff3e2', fin: '#c94f1a', rarity: 'Rare',
    note: 'Orange flag in the lily bay. Leaps when hooked.', spots: [0.4, 3, 1.2], baits: { worm: 0.8, bread: 1.8, lure: 1.4 }, leaper: true },
  { id: 'eel', name: 'River Eel', minKg: 0.8, maxKg: 3.0, coinsPerKg: 28, fight: 1.3,
    body: '#4a5d3a', belly: '#b9c48e', fin: '#36482a', rarity: 'Rare',
    note: 'A ribbon that never stops pulling sideways.', spots: [0.5, 1.2, 2.8], baits: { worm: 1.8, bread: 0.3, lure: 1.1 }, duskLover: true },
  { id: 'golden', name: 'Golden Carp', minKg: 2.0, maxKg: 5.5, coinsPerKg: 90, fight: 1.45,
    body: '#f2b921', belly: '#ffe9a3', fin: '#d18f0e', rarity: 'Legendary',
    note: 'One glint at dawn in deep water. Worth a day.', spots: [0.05, 0.25, 1], baits: { worm: 0.5, bread: 0.6, lure: 2.4 }, dawnLover: true, leaper: true },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Draw one fish centred at (x, y), `len` long, nose pointing +x before flip/angle.
export function drawFish(ctx, sp, x, y, len, angle = 0, flip = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  const L = len, H = len * (sp.id === 'eel' ? 0.16 : sp.id === 'bluegill' ? 0.52 : 0.4);
  const wag = Math.sin(t * 7) * len * 0.03;
  if (sp.id === 'eel') {
    // A sine ribbon body, thick at the head, tapering to the tail.
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, px = L / 2 - u * L, py = Math.sin(u * 5.2 + t * 6) * H * 0.9 * u;
      const w = H * (1 - u * 0.75) * 0.5;
      i === 0 ? ctx.moveTo(px, py - w) : ctx.lineTo(px, py - w);
    }
    for (let i = 24; i >= 0; i--) {
      const u = i / 24, px = L / 2 - u * L, py = Math.sin(u * 5.2 + t * 6) * H * 0.9 * u;
      const w = H * (1 - u * 0.75) * 0.5;
      ctx.lineTo(px, py + w);
    }
    ctx.closePath();
    ctx.fillStyle = sp.body; ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,18,.45)'; ctx.lineWidth = Math.max(1.5, len * 0.012); ctx.stroke();
    ctx.fillStyle = '#10160e';
    ctx.beginPath(); ctx.arc(L * 0.42, -H * 0.12, Math.max(2, len * 0.022), 0, 7); ctx.fill();
    ctx.restore();
    return;
  }
  // Tail fin (forked, wagging).
  ctx.beginPath();
  ctx.moveTo(-L * 0.36, 0);
  ctx.quadraticCurveTo(-L * 0.52, -H * 0.62 + wag, -L * 0.56, -H * 0.55 + wag);
  ctx.quadraticCurveTo(-L * 0.46, 0, -L * 0.56, H * 0.55 + wag);
  ctx.quadraticCurveTo(-L * 0.52, H * 0.62 + wag, -L * 0.36, 0);
  ctx.closePath();
  ctx.fillStyle = sp.fin; ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * 0.38);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.78, L * 0.22, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.3, -L * 0.18, -H * 0.38);
  ctx.closePath(); ctx.fillStyle = sp.fin; ctx.fill();
  // Body: blunt head for the catfish, round for the bluegill, torpedo for the rest.
  const headW = sp.id === 'catfish' ? 0.52 : 0.5;
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.55, sp.body); grad.addColorStop(1, sp.belly);
  ctx.beginPath();
  ctx.moveTo(L * headW, 0);
  ctx.quadraticCurveTo(L * 0.3, -H * 0.55, -L * 0.05, -H * 0.5);
  ctx.quadraticCurveTo(-L * 0.38, -H * 0.42, -L * 0.4, 0);
  ctx.quadraticCurveTo(-L * 0.38, H * 0.42, -L * 0.05, H * 0.5);
  ctx.quadraticCurveTo(L * 0.3, H * 0.55, L * headW, 0);
  ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = 'rgba(24,32,28,.4)'; ctx.lineWidth = Math.max(1.5, len * 0.012); ctx.stroke();
  ctx.save();
  ctx.clip();
  if (sp.id === 'koi' || sp.id === 'golden') {
    // Patches (koi) or scale arcs + glints (golden carp).
    ctx.fillStyle = sp.id === 'koi' ? '#fff6ea' : 'rgba(255,240,180,.55)';
    const patches = sp.id === 'koi'
      ? [[0.28, -0.18, 0.16], [-0.02, 0.14, 0.2], [-0.26, -0.1, 0.13], [0.1, -0.3, 0.1]]
      : [[0.2, -0.15, 0.12], [-0.1, 0.1, 0.14], [-0.3, -0.08, 0.1]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath(); ctx.ellipse(px * L, py * H * 2 * 0.5, pr * L, pr * L * 0.62, 0.4, 0, 7); ctx.fill();
    }
    if (sp.id === 'golden') {
      ctx.strokeStyle = 'rgba(160,100,10,.5)'; ctx.lineWidth = Math.max(1, len * 0.008);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
        ctx.beginPath();
        ctx.arc((-0.3 + c * 0.15 + (r % 2) * 0.07) * L, (-0.22 + r * 0.22) * H, len * 0.055, 0.3, 2.6);
        ctx.stroke();
      }
    }
  }
  if (sp.id === 'tilapia') {
    ctx.fillStyle = 'rgba(40,52,40,.35)';
    for (let i = 0; i < 5; i++) ctx.fillRect((-0.3 + i * 0.15) * L, -H / 2, len * 0.045, H);
  }
  if (sp.id === 'bluegill') {
    ctx.fillStyle = '#2e5f8a';
    ctx.beginPath(); ctx.ellipse(L * 0.3, H * 0.08, len * 0.09, H * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(30,45,35,.3)';
    for (let i = 0; i < 4; i++) ctx.fillRect((-0.24 + i * 0.13) * L, -H / 2, len * 0.04, H);
  }
  // Gill curve.
  ctx.strokeStyle = 'rgba(24,32,28,.45)'; ctx.lineWidth = Math.max(1.5, len * 0.014);
  ctx.beginPath(); ctx.arc(L * 0.3, 0, H * 0.42, -1.1, 1.1); ctx.stroke();
  ctx.restore();
  // Pectoral fin.
  ctx.beginPath();
  ctx.moveTo(L * 0.16, H * 0.18);
  ctx.quadraticCurveTo(L * 0.02, H * 0.52, -L * 0.06, H * 0.44);
  ctx.quadraticCurveTo(L * 0.06, H * 0.2, L * 0.16, H * 0.18);
  ctx.closePath(); ctx.fillStyle = sp.fin; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
  // Eye + mouth.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.37, -H * 0.14, Math.max(2.5, len * 0.032), 0, 7); ctx.fill();
  ctx.fillStyle = '#141a16';
  ctx.beginPath(); ctx.arc(L * 0.385, -H * 0.14, Math.max(1.6, len * 0.02), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(24,32,28,.6)'; ctx.lineWidth = Math.max(1.5, len * 0.012);
  ctx.beginPath(); ctx.arc(L * 0.47, H * 0.06, len * 0.035, 0.4, 2.4); ctx.stroke();
  if (sp.id === 'catfish') {
    // The whiskers that give it away.
    ctx.strokeStyle = '#2c3648'; ctx.lineWidth = Math.max(1.5, len * 0.014); ctx.lineCap = 'round';
    for (const s of [-1, 1]) for (const k of [0.5, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, H * 0.1 * s);
      ctx.quadraticCurveTo(L * (0.46 + 0.16 * k), H * (0.3 + 0.25 * k) * s, L * (0.4 + 0.24 * k), H * (0.55 + 0.3 * k) * s);
      ctx.stroke();
    }
  }
  if (sp.id === 'golden') {
    ctx.fillStyle = 'rgba(255,230,140,.95)';
    for (let i = 0; i < 7; i++) {
      const sx = Math.sin(i * 2.7 + t * 3) * L * 0.42, sy = Math.cos(i * 1.9 + t * 2.4) * H * 0.75;
      const r = 2.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(sx, sy - r * 2); ctx.lineTo(sx + r * 0.5, sy - r * 0.5); ctx.lineTo(sx + r * 2, sy);
      ctx.lineTo(sx + r * 0.5, sy + r * 0.5); ctx.lineTo(sx, sy + r * 2); ctx.lineTo(sx - r * 0.5, sy + r * 0.5);
      ctx.lineTo(sx - r * 2, sy); ctx.lineTo(sx - r * 0.5, sy - r * 0.5);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}
