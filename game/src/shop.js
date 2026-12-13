// shop.js — one job: what can be chosen or bought, and what it changes.
// Three spots (opened by catching fish), three baits (the shiny lure is bought once), and
// three gear tracks bought with the coins a catch is worth. Gear is not decoration: a longer
// rod casts farther into rarer water, stronger line survives a running fish, a faster reel
// closes distance while the fish is calm.
export const SPOTS = [
  { id: 'dock', name: 'Dock Shallows', unlockAt: 0, depth: 'shallow, warm',
    blurb: 'Bluegill and tilapia under the planks.' },
  { id: 'lily', name: 'Lily Bay', unlockAt: 4, depth: 'pads and shade',
    blurb: 'Koi cruise the pads. Cast between them.' },
  { id: 'deep', name: 'Deep Middle', unlockAt: 10, depth: 'cold and dark',
    blurb: 'Catfish, eels — and one golden glint.' },
];
export const BAITS = [
  { id: 'worm', name: 'Worm', cost: 0, blurb: 'Honest. Everything nibbles.' },
  { id: 'bread', name: 'Bread', cost: 0, blurb: 'Bluegill and koi cannot resist.' },
  { id: 'lure', name: 'Shiny Lure', cost: 60, blurb: 'Flashes deep. Tempts the golden carp.' },
];
export const GEAR = [
  { id: 'rod', name: 'Longer Rod', icon: 'rod', costs: [40, 90, 180],
    blurb: 'Casts farther, into rarer water.', effect: (lv) => `cast up to ${20 + lv * 4} m` },
  { id: 'line', name: 'Stronger Line', icon: 'line', costs: [40, 90, 180],
    blurb: 'Tension climbs slower when a fish runs.', effect: (lv) => `tension x${(1 - lv * 0.18).toFixed(2)}` },
  { id: 'reel', name: 'Faster Reel', icon: 'reel', costs: [40, 90, 180],
    blurb: 'Closes more distance while it is calm.', effect: (lv) => `reel ${(2.3 + lv * 0.7).toFixed(1)} m/s` },
];
export const maxCast = (gear) => 20 + gear.rod * 4;
export const tensionFactor = (gear) => 1 - gear.line * 0.18;
export const reelSpeed = (gear) => 2.3 + gear.reel * 0.7;
