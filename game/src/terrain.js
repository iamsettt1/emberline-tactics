// terrain.js — what every tile on the ember terraces does to movement and combat.
export const TERRAIN = {
  '.': { key: 'plain',  name: 'Terrace',    moveCost: 1,        passable: true,  blurb: 'Open ground. No bonus.' },
  'R': { key: 'road',   name: 'Lantern Road', moveCost: 1,      passable: true,  blurb: 'Firm road. No bonus.' },
  'F': { key: 'forest', name: 'Cinderwood', moveCost: 2,        passable: true,  cover: 20, defense: 2,
         blurb: 'Forest: move cost 2, -20 enemy hit, +2 defense. Can catch fire.' },
  'H': { key: 'hill',   name: 'Ember Hill', moveCost: 2,        passable: true,  attack: 2, rangeBonus: 1,
         blurb: 'Hill: move cost 2, ranged +2 attack and +1 range.' },
  '~': { key: 'water',  name: 'Ashwater',   moveCost: Infinity, passable: false, blurb: 'Deep ashwater. Impassable — use the bridge.' },
  '=': { key: 'bridge', name: 'Plank Bridge', moveCost: 1,      passable: true,  blurb: 'Bridge over the ashwater. No cover: a brave place to stand.' },
  'S': { key: 'shrine', name: 'Lantern Shrine', moveCost: 1,    passable: true,  heal: 6, defense: 1,
         blurb: 'Shrine: heal 6 HP at activation start, +1 defense.' },
  'V': { key: 'vent',   name: 'Ember Vent', moveCost: 1,        passable: true,  hazard: 5,
         blurb: 'Ember vent: takes 5 damage at activation start. Cross quickly!' },
};
export function terrainOf(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[0].length) return null;
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}
export function terrainCharAt(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[0].length) return '~';
  return map.rows[y][x];
}
export const LEGEND = [
  ['F', 'Forest -20 hit'], ['H', 'Hill +range'], ['~', 'Water'],
  ['=', 'Bridge'], ['S', 'Shrine heals'], ['V', 'Vent burns'],
];
