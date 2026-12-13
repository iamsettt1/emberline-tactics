// pathfinding.js — Dijkstra over terrain costs: where a unit can walk, and how it gets there.
import { terrainOf } from './terrain.js';
export const keyOf = (x, y) => x + ',' + y;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export function unitAt(units, x, y) { return units.find(u => u.hp > 0 && u.x === x && u.y === y) || null; }

// All tiles `unit` can reach this activation, with cost and a parent trail for the path preview.
// Enemies block passage; allies can be walked through but not stopped on.
export function reachableTiles(map, units, unit) {
  const W = map.rows[0].length, H = map.rows.length;
  const best = new Map([[keyOf(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, parent: null }]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > best.get(keyOf(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const terr = terrainOf(map, x, y);
      if (!terr.passable) continue;
      const occupant = unitAt(units, x, y);
      if (occupant && occupant.team !== unit.team) continue; // cannot pass through foes
      const cost = cur.cost + terr.moveCost;
      if (cost > unit.move) continue;
      const k = keyOf(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        best.set(k, { x, y, cost, parent: keyOf(cur.x, cur.y) });
        frontier.push({ x, y, cost });
      }
    }
  }
  // Stopping tiles: unoccupied, plus the unit's own tile (stay put).
  const stops = new Map();
  for (const [k, tile] of best) {
    const occupant = unitAt(units, tile.x, tile.y);
    if (!occupant || occupant === unit) stops.set(k, tile);
  }
  return { stops, all: best };
}
export function pathTo(reach, x, y) {
  const path = [];
  let k = keyOf(x, y);
  while (k && reach.all.has(k)) {
    const tile = reach.all.get(k);
    path.unshift({ x: tile.x, y: tile.y });
    k = tile.parent;
  }
  return path;
}
// Tiles a weapon can hit from (x,y): a diamond ring between minR and maxR.
export function attackTiles(map, x, y, minR, maxR) {
  const out = [];
  for (let ty = 0; ty < map.rows.length; ty++)
    for (let tx = 0; tx < map.rows[0].length; tx++) {
      const d = manhattan(x, y, tx, ty);
      if (d >= minR && d <= maxR) out.push({ x: tx, y: ty });
    }
  return out;
}
export function effectiveRange(map, unit, x = unit.x, y = unit.y) {
  const terr = terrainOf(map, x, y);
  const hillBonus = unit.maxR >= 2 && terr && terr.key === 'hill' ? 1 : 0;
  return { minR: unit.minR, maxR: unit.maxR + hillBonus, hillBonus };
}
export function inWeaponRange(map, unit, target, fromX = unit.x, fromY = unit.y) {
  const r = effectiveRange(map, unit, fromX, fromY);
  const d = manhattan(fromX, fromY, target.x, target.y);
  return d >= r.minR && d <= r.maxR;
}
