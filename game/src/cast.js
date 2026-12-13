// cast.js — one job: the throw and the wait. Hold to charge the cast, release to send the
// bobber out; where it lands (distance), which spot, which bait and what time of day it is
// together decide what bites and how long the quiet lasts. Nibbles telegraph the real bite.
import { SPECIES } from './fish.js';
import { maxCast } from './shop.js';
import { clamp } from './rng.js';

export const castDistance = (power, gear) => 5 + (power / 100) * (maxCast(gear) - 5);
export function depthLabel(metres) {
  if (metres < 10) return 'the shallows';
  if (metres < 16) return 'open water';
  return 'deep water';
}
// Farther casts reach bigger, rarer fish; dawn favours the golden carp, dusk wakes the
// catfish and the eel, midday slows everything down a little.
export function pickSpecies(G, rng) {
  const weights = SPECIES.map((sp) => {
    let w = sp.spots[G.spot] * sp.baits[G.bait];
    const far = clamp((G.castMetres - 8) / 16, 0, 1);
    w *= sp.id === 'bluegill' ? 1.25 - far * 0.75 : 0.55 + far * 1.15;
    if (sp.dawnLover) w *= G.hour < 8 ? 2.6 : 0.35;
    if (sp.duskLover) w *= G.hour > 17 ? 2.3 : G.hour < 8 ? 1.2 : 0.75;
    if (G.hour > 11 && G.hour < 15) w *= 0.8;
    return Math.max(0.001, w);
  });
  let roll = rng.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}
export function rollWeight(sp, rng, metres) {
  const far = clamp((metres - 8) / 16, 0, 1);
  const u = Math.pow(rng.next(), 1.35 - far * 0.55); // far casts skew heavy
  return +(sp.minKg + u * (sp.maxKg - sp.minKg)).toFixed(2);
}
export const biteDelay = (G, rng) => rng.range(2.2, 5.2) * (G.bait === 'lure' ? 0.8 : 1);
