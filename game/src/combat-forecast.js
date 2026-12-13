// combat-forecast.js — the numbers shown BEFORE you commit: damage, hit, crit, counter,
// and every terrain/status modifier spelled out so a miss never feels like a mystery.
import { terrainOf } from './terrain.js';
import { manhattan, effectiveRange } from './pathfinding.js';

export function guardAuraProtects(units, defender) {
  return units.some(u => u.hp > 0 && u !== defender && u.team === defender.team &&
    u.cls === 'warden' && manhattan(u.x, u.y, defender.x, defender.y) === 1);
}

// forecastAttack(state, attacker, defender, opts) — opts: {piercing, fromX, fromY}
// Returns damage/hit/crit, the counterattack (if any), and human-readable modifier lines.
export function forecastAttack(state, attacker, defender, opts = {}) {
  const map = state.map;
  const fromX = opts.fromX ?? attacker.x, fromY = opts.fromY ?? attacker.y;
  const atkTerr = terrainOf(map, fromX, fromY);
  const defTerr = terrainOf(map, defender.x, defender.y);
  const mods = [];
  let atk = attacker.atk;
  if (attacker.maxR >= 2 && atkTerr.key === 'hill') { atk += 2; mods.push('Hill high ground: +2 atk, +1 range'); }
  if (defender.marked > 0 && attacker.team === 'player') { atk += 3; mods.push('Marked prey: +3 damage (Scout combo)'); }
  let def = defender.def + (defender.stance > 0 ? 2 : 0);
  if (!opts.piercing && defTerr.defense) { def += defTerr.defense; mods.push(`${defTerr.name}: +${defTerr.defense} defense`); }
  if (opts.piercing) mods.push('Piercing shot: ignores cover + defense');
  if (guardAuraProtects(state.units, defender)) { def += 2; mods.push('Warden guard aura: -2 damage taken'); }
  const damage = Math.max(1, atk - def);
  let hit = attacker.hit;
  if (!opts.piercing && defTerr.cover) { hit -= defTerr.cover; mods.push(`Forest cover: -${defTerr.cover} hit`); }
  if (attacker.hexed > 0) { hit -= 15; mods.push('Hexed: -15 hit'); }
  if (defender.marked > 0 && attacker.team === 'player') { hit += 10; mods.push('Marked: +10 hit'); }
  hit = Math.max(35, Math.min(98, hit));
  const crit = Math.max(0, attacker.crit - (defTerr.key === 'forest' ? 5 : 0));
  // Counterattack: defender strikes back if the attacker stands inside its weapon ring.
  let counter = null;
  const dr = effectiveRange(map, defender);
  const dist = manhattan(fromX, fromY, defender.x, defender.y);
  if (dist >= dr.minR && dist <= dr.maxR) {
    const cTerr = terrainOf(map, defender.x, defender.y);
    let cAtk = defender.atk + (defender.maxR >= 2 && cTerr.key === 'hill' ? 2 : 0);
    if (attacker.marked > 0 && defender.team === 'player') cAtk += 3;
    let cDef = attacker.def + (attacker.stance > 0 ? 2 : 0) + (!opts.piercing && atkTerr.defense ? atkTerr.defense : 0);
    if (guardAuraProtects(state.units, attacker)) cDef += 2;
    let cHit = defender.hit - (atkTerr.cover || 0) - (defender.hexed > 0 ? 15 : 0);
    counter = { damage: Math.max(1, cAtk - cDef), hit: Math.max(35, Math.min(98, cHit)), crit: defender.crit };
  }
  return { damage, hit, crit, counter, mods, kills: damage >= defender.hp + defender.shield };
}
export function missReason(state, defender) {
  const t = terrainOf(state.map, defender.x, defender.y);
  if (t.key === 'forest') return 'Missed — forest cover raised evade (-20 hit)';
  if (t.key === 'hill') return 'Missed — the high ground spoiled the angle';
  return 'Missed — the wraith slipped sideways';
}
