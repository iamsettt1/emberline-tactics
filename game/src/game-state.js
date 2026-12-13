// game-state.js — building a battle: units from the map, seeded dice, the combat log.
import { CLASSES, PLAYER_SQUAD, FIRST_NAMES } from './unit-classes.js';
import { MAPS } from './campaign-maps.js';
import { buildTurnQueue } from './turn-order.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let nextId = 1;
export function makeUnit(cls, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, team: c.team, name: FIRST_NAMES[cls], label: c.label,
    x, y, hp: c.hp, maxHp: c.hp, move: c.move, atk: c.atk, def: c.def, spd: c.spd,
    minR: c.minR, maxR: c.maxR, hit: c.hit, crit: c.crit,
    shield: 0, marked: 0, hexed: 0, stance: 0, kills: 0, damageDealt: 0,
    flash: 0, lungeX: 0, lungeY: 0,
  };
}
export function createBattle(mapIndex, seed) {
  nextId = 1;
  const map = MAPS[mapIndex];
  const units = [];
  PLAYER_SQUAD.forEach((cls, i) => units.push(makeUnit(cls, map.players[i][0], map.players[i][1])));
  const counters = {};
  for (const [cls, x, y] of map.enemies) {
    const u = makeUnit(cls, x, y);
    counters[cls] = (counters[cls] || 0) + 1;
    u.name = FIRST_NAMES[cls] + ' ' + counters[cls];
    units.push(u);
  }
  const state = {
    mapIndex, map, units, seed, rng: makeRng(seed),
    round: 1, queue: [], queueIndex: 0, currentId: null,
    phase: 'move', // move -> action -> forecast -> animating -> over
    cursor: { x: map.players[0][0], y: map.players[0][1] },
    hover: null, forecastTargetId: null, abilityMode: false, abilityTarget: null,
    log: [], floaters: [], particles: [], burning: new Map(), // "x,y" -> rounds left
    stats: { turns: 0, lost: 0, slain: 0 }, result: null, auto: false, muted: false,
    banner: '', bannerUntil: 0, shake: 0, time: 0, started: false, help: false,
  };
  state.queue = buildTurnQueue(units);
  addLog(state, `${map.name}: ${map.objective}.`);
  addLog(state, 'Scout marks prey, Longbow snipes from hills, Warden holds the bridge.');
  return state;
}
export function addLog(state, text, kind = 'info') {
  state.log.push({ text, kind });
  if (state.log.length > 30) state.log.shift();
}
export const aliveTeam = (state, team) => state.units.filter(u => u.hp > 0 && u.team === team);
export const unitById = (state, id) => state.units.find(u => u.id === id) || null;
export function checkBattleEnd(state) {
  if (aliveTeam(state, 'enemy').length === 0) return 'victory';
  if (aliveTeam(state, 'player').length === 0) return 'defeat';
  if (state.round > state.map.roundLimit) return 'defeat';
  return null;
}
export function mvpOf(state) {
  const squad = state.units.filter(u => u.team === 'player');
  return squad.slice().sort((a, b) => (b.kills - a.kills) || (b.damageDealt - a.damageDealt))[0];
}
