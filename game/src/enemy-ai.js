// enemy-ai.js — how the Ashen (and the Auto toggle) think: forecast-aware target scoring.
// Prefers kills, low-HP prey, marked units and fragile supports; avoids suiciding into a
// counterattack it cannot survive; values forest cover and hilltops; shuns ember vents.
import { reachableTiles, manhattan, inWeaponRange } from './pathfinding.js';
import { forecastAttack } from './combat-forecast.js';
import { terrainOf } from './terrain.js';

export function choosePlan(state, unit) {
  const foes = state.units.filter(u => u.hp > 0 && u.team !== unit.team);
  const reach = reachableTiles(state.map, state.units, unit);
  let best = null;
  for (const tile of reach.stops.values()) {
    const terr = terrainOf(state.map, tile.x, tile.y);
    let tileScore = 0;
    if (terr.key === 'forest') tileScore += 4;
    if (terr.key === 'hill' && unit.maxR >= 2) tileScore += 6;
    if (terr.key === 'shrine') tileScore += unit.hp < unit.maxHp * 0.6 ? 9 : 2;
    if (terr.key === 'vent') tileScore -= 14;
    if (terr.key === 'bridge') tileScore -= 2;
    for (const foe of foes) {
      if (!inWeaponRange(state.map, unit, foe, tile.x, tile.y)) continue;
      const f = forecastAttack(state, unit, foe, { fromX: tile.x, fromY: tile.y });
      let score = tileScore + f.damage * (f.hit / 100) * 2.2;
      if (f.kills) score += 40;
      score += (1 - foe.hp / foe.maxHp) * 12;                    // finish the wounded
      if (foe.marked > 0) score += 10;                          // focus marked prey
      if (foe.cls === 'mender' || foe.cls === 'pyre' || foe.cls === 'longbow') score += 8; // hunt supports
      if (foe.cls === 'hexer' || foe.cls === 'stinger') score += 5;
      if (f.counter && !f.kills) {
        const counterRisk = f.counter.damage * (f.counter.hit / 100);
        score -= counterRisk * 1.6;
        if (counterRisk >= unit.hp + unit.shield) score -= 35;  // do not suicide into a counter
      }
      if (unit.cls === 'pyre') { // splash value: neighbours of the target burn too
        const splash = foes.filter(o => o !== foe && manhattan(o.x, o.y, foe.x, foe.y) === 1).length;
        score += splash * 9;
      }
      if (!best || score > best.score) best = { score, dest: { x: tile.x, y: tile.y }, targetId: foe.id };
    }
    // No shot from here: score by closing on the nearest foe (preferring the fragile).
    if (foes.length) {
      const nearest = Math.min(...foes.map(f => manhattan(tile.x, tile.y, f.x, f.y) - (f.hp < 12 ? 1 : 0)));
      const advance = tileScore - nearest * 3;
      if (!best || advance > best.score) best = { score: advance, dest: { x: tile.x, y: tile.y }, targetId: null };
    }
  }
  return best || { score: 0, dest: { x: unit.x, y: unit.y }, targetId: null };
}
