// unit-classes.js — the five lantern-keepers and the four kinds of Ashen wraith.
export const CLASSES = {
  warden:  { label: 'WARDEN', name: 'Warden',  team: 'player', hp: 40, move: 4, atk: 12, def: 4, spd: 6,  minR: 1, maxR: 1, hit: 92, crit: 5,
             color: '#f2b544', dark: '#8a5a17', ability: 'Guard Stance', abilityText: 'Shield self + adjacent allies (+6 shield, +2 def)',
             role: 'Spear + guard aura: adjacent allies take -2 damage' },
  longbow: { label: 'LONGBOW', name: 'Longbow', team: 'player', hp: 26, move: 4, atk: 11, def: 2, spd: 8,  minR: 2, maxR: 3, hit: 90, crit: 16,
             color: '#7fd069', dark: '#38662c', ability: 'Piercing Shot', abilityText: 'Shot ignores forest cover and defense',
             role: 'Range 2-3, cannot hit adjacent. Hills extend her reach' },
  pyre:    { label: 'PYRE', name: 'Pyre Mage', team: 'player', hp: 24, move: 4, atk: 13, def: 1, spd: 7,  minR: 1, maxR: 2, hit: 86, crit: 10,
             color: '#ff7a45', dark: '#8f3312', ability: 'Ignite', abilityText: 'Splash fire: target + neighbours, forest burns',
             role: 'Splash damage splashes neighbours; ignites cinderwood' },
  scout:   { label: 'SCOUT', name: 'Scout',    team: 'player', hp: 28, move: 6, atk: 9,  def: 2, spd: 11, minR: 1, maxR: 1, hit: 96, crit: 22,
             color: '#57c7e3', dark: '#1f5d73', ability: 'Mark Prey', abilityText: 'Mark an enemy at range 3: allies deal +3 to it',
             role: 'Fastest feet. Marks prey so the squad focus-fires it down' },
  mender:  { label: 'MENDER', name: 'Mender',  team: 'player', hp: 28, move: 4, atk: 8,  def: 2, spd: 9,  minR: 1, maxR: 2, hit: 90, crit: 5,
             color: '#f6e7c8', dark: '#8a7648', ability: 'Mend + Shield', abilityText: 'Heal an ally 12 HP and give +6 shield (range 3)',
             role: 'Lantern-light heals and shields. Keep her behind the Warden' },
  husk:    { label: 'HUSK', name: 'Husk',      team: 'enemy', hp: 22, move: 4, atk: 8,  def: 2, spd: 6,  minR: 1, maxR: 1, hit: 88, crit: 5,
             color: '#9b8ec4', dark: '#4a3f73', ability: 'Rake', abilityText: 'Claws', role: 'Ashen foot-soldier. Comes in packs' },
  stinger: { label: 'STINGER', name: 'Stinger', team: 'enemy', hp: 15, move: 6, atk: 8, def: 0, spd: 12, minR: 1, maxR: 1, hit: 92, crit: 18,
             color: '#c4e35a', dark: '#5d7016', ability: 'Sting', abilityText: 'Fast sting', role: 'Very fast, very fragile. Hunts your Mender' },
  brute:   { label: 'BRUTE', name: 'Brute',    team: 'enemy', hp: 40, move: 3, atk: 12, def: 5, spd: 4,  minR: 1, maxR: 1, hit: 84, crit: 8,
             color: '#e35a6b', dark: '#701c28', ability: 'Slam', abilityText: 'Heavy slam', role: 'A walking wall. Mark it, burn it, never trade blows' },
  hexer:   { label: 'HEXER', name: 'Hexer',    team: 'enemy', hp: 19, move: 4, atk: 8,  def: 1, spd: 8,  minR: 2, maxR: 3, hit: 88, crit: 8,
             color: '#c45ae3', dark: '#57166e', ability: 'Hex', abilityText: 'Hits curse: -15 hit for 2 rounds',
             role: 'Ranged curse. Its hits make your next attacks whiff' },
};
export const PLAYER_SQUAD = ['warden', 'longbow', 'pyre', 'scout', 'mender'];
export const FIRST_NAMES = {
  warden: 'Bram', longbow: 'Sella', pyre: 'Ivo', scout: 'Pip', mender: 'Mira',
  husk: 'Husk', stinger: 'Stinger', brute: 'Brute', hexer: 'Hexer',
};
