// reel.js — one job: the fight. A hooked fish alternates calm and running, in a rhythm set
// by its species, and the angler must read it rather than mash: hold to reel while it is calm,
// let go while it runs or the tension meter climbs into the red and the line snaps. A short
// shake telegraphs each run, and strong fish leap clear of the water as they fight.
import { reelSpeed, tensionFactor } from './shop.js';
import { clamp } from './rng.js';

export function startFight(G, species, kg, rng) {
  G.fish = species;
  G.fishKg = kg;
  G.dist = G.castMetres;
  G.tension = 18;
  G.fightState = 'calm';
  G.fightTimer = rng.range(1.5, 2.4) / species.fight;
  G.leap = 0;
  G.leapTimer = rng.range(0.8, 1.8);
}
// Returns 'caught' | 'snapped' | null.
export function updateFight(G, dt, holding, rng, events) {
  const sp = G.fish;
  G.fightTimer -= dt;
  if (G.fightTimer <= 0) {
    if (G.fightState === 'calm') {
      G.fightState = 'warn';
      G.fightTimer = 0.38;
      events.push('warn');
    } else if (G.fightState === 'warn') {
      G.fightState = 'run';
      G.fightTimer = rng.range(0.85, 1.5) * sp.fight;
      if (sp.leaper || rng.chance(0.4)) { G.leap = 1; events.push('leap'); }
      events.push('run');
    } else {
      G.fightState = 'calm';
      G.fightTimer = rng.range(1.5, 2.7) / sp.fight;
      events.push('calm');
    }
  }
  G.leapTimer -= dt;
  if (G.leapTimer <= 0) {
    G.leapTimer = rng.range(1.6, 3.2);
    if (sp.leaper && G.fightState !== 'calm') { G.leap = 1; events.push('leap'); }
  }
  if (G.leap > 0) G.leap = Math.max(0, G.leap - dt * 1.15);

  const tf = tensionFactor(G.gear);
  if (holding) {
    if (G.fightState === 'run') {
      G.tension += 36 * sp.fight * tf * dt;      // reeling against a run strains the line
      G.dist -= 0.35 * dt;
    } else {
      G.tension += 8.5 * tf * dt;                // steady pressure while it is calm
      G.dist -= reelSpeed(G.gear) * dt;
      G.reelClickT = (G.reelClickT || 0) - dt;
      if (G.reelClickT <= 0) { G.reelClickT = 0.09; events.push('click'); }
    }
  } else {
    G.tension -= 30 * dt;                        // letting go is how tension is shed
    G.dist += (G.fightState === 'run' ? 1.05 * sp.fight : 0.12) * dt;
  }
  G.tension = clamp(G.tension, 0, 100);
  G.dist = clamp(G.dist, 0, 34);
  if (G.tension >= 100) return 'snapped';
  if (G.dist <= 1.1) return 'caught';
  return null;
}
