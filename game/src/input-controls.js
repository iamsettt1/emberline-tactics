// input-controls.js — keyboard map and the one-line control summary shown in the HUD.
export const CONTROLS_LINE = 'Click: move / target · Enter: confirm · Q: ability · Space: wait · Tab: next unit · H: help · M: mute';
export function keyAction(key) {
  const k = key.toLowerCase();
  if (k === 'arrowup' || k === 'w') return 'cursor-up';
  if (k === 'arrowdown' || k === 's') return 'cursor-down';
  if (k === 'arrowleft' || k === 'a') return 'cursor-left';
  if (k === 'arrowright' || k === 'd') return 'cursor-right';
  if (k === 'enter') return 'confirm';
  if (k === ' ') return 'wait';
  if (k === 'q') return 'ability';
  if (k === 'tab') return 'next-unit';
  if (k === 'escape') return 'cancel';
  if (k === 'h') return 'help';
  if (k === 'm') return 'mute';
  if (k === 'r') return 'restart';
  if (k === 'n') return 'next-map';
  return null;
}
export const HELP_LINES = [
  'HOW TO PLAY — EMBERLINE TACTICS',
  'Units act in SPEED order (top bar), friend and foe interleaved.',
  'On your unit: click a BLUE tile to move, then click an enemy in',
  'the RED ring to see the damage forecast. Enter / click again to strike.',
  '',
  'COMBOS: Scout MARKS prey (+3 dmg, +10 hit for allies) → focus fire.',
  'Longbow on a HILL shoots range 4 for +2. Warden aura shields allies.',
  'Pyre splashes neighbours and ignites forest. Mender heals + shields.',
  '',
  'TERRAIN: Forest -20 hit · Hill +range · Shrine heals · Vent burns 5.',
  'Water is impassable — the bridge is the chokepoint. Hold it!',
  '',
  'Keys: WASD/arrows cursor · Enter confirm · Q ability · Space wait',
  'Tab next unit · Esc cancel · H help · M mute · R restart',
];
