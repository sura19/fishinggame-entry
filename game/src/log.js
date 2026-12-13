// log.js — one job: the day's record. Every catch is counted, weighed, priced and listed,
// so the side panel can always show what the day was worth; the collection remembers which
// of the six species have ever been landed.
export function makeLog() {
  return { catches: [], totalKg: 0, earned: 0, seen: new Set(), best: null };
}
export function addCatch(log, species, kg, coins, clockLabel) {
  const entry = { speciesId: species.id, name: species.name, kg, coins, at: clockLabel };
  const isNew = !log.seen.has(species.id);
  log.seen.add(species.id);
  log.catches.push(entry);
  log.totalKg += kg;
  log.earned += coins;
  if (!log.best || kg > log.best.kg) log.best = entry;
  return { entry, isNew };
}
export const fmtKg = (kg) => `${kg.toFixed(1)} kg`;
