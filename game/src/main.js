// main.js — EMBERLINE TACTICS: activation flow, combat resolution, input, and the frame loop.
// Lantern-keepers defend the ember terraces from Ashen wraiths across three maps that end.
import { createBattle, addLog, aliveTeam, unitById, checkBattleEnd } from './game-state.js';
import { CLASSES } from './unit-classes.js';
import { terrainOf } from './terrain.js';
import { reachableTiles, pathTo, attackTiles, manhattan, unitAt, keyOf, effectiveRange, inWeaponRange } from './pathfinding.js';
import { forecastAttack, missReason } from './combat-forecast.js';
import { choosePlan } from './enemy-ai.js';
import { buildTurnQueue } from './turn-order.js';
import { LAYOUT, drawBoard, drawOverlays, tileAtPixel, tileCenter } from './render-board.js';
import { drawUnits, drawFloaters, drawEmberParticles } from './render-units.js';
import { drawBackground, drawTopBar, drawSidePanel, drawBottomBar, drawBanner, drawOverlays as drawHudOverlays, hoverDescription } from './render-hud.js';
import { SoundEffects } from './sound-effects.js';
import { keyAction } from './input-controls.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = LAYOUT.W; canvas.height = LAYOUT.H;
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shotName = params.get('shot');
const sfx = new SoundEffects();
let state = createBattle(0, seed);
let battleToken = 0;
let buttons = [];
let activationStart = null;
let movedThisActivation = false;

function fitCanvas() {
  const scale = Math.min(innerWidth / LAYOUT.W, innerHeight / LAYOUT.H);
  canvas.style.width = Math.floor(LAYOUT.W * scale) + 'px';
  canvas.style.height = Math.floor(LAYOUT.H * scale) + 'px';
}
addEventListener('resize', fitCanvas); fitCanvas();
const sleep = ms => new Promise(r => setTimeout(r, shotName ? 0 : ms));
const current = () => unitById(state, state.currentId);
function initParticles() {
  state.particles = Array.from({ length: 46 }, (_, i) => ({
    px: (i * 173) % 1280, py: (i * 211) % 800, r: 1 + (i % 3) * 0.8,
    speed: 9 + (i % 5) * 4, sway: i * 1.37, glow: (i % 7) / 7,
  }));
  state.projectiles = [];
}
initParticles();

function startBattle(mapIndex, keepAuto = false) {
  battleToken++;
  const auto = keepAuto && state.auto;
  state = createBattle(mapIndex, seed + mapIndex * 101);
  state.auto = auto; state.started = true; state.muted = sfx.muted;
  initParticles();
  beginActivation();
}
function banner(text) { state.banner = text; state.bannerUntil = state.time + 1.6; }

// ---- activation flow -------------------------------------------------------
function beginActivation() {
  const end = checkBattleEnd(state);
  if (end) return finishBattle(end);
  if (state.queueIndex >= state.queue.length) return nextRound();
  state.currentId = state.queue[state.queueIndex];
  const unit = current();
  if (!unit || unit.hp <= 0) { state.queueIndex++; return beginActivation(); }
  state.phase = 'move'; state.abilityMode = false; state.forecastTargetId = null;
  movedThisActivation = false;
  activationStart = { x: unit.x, y: unit.y };
  state.cursor = { x: unit.x, y: unit.y };
  state.stats.turns++;
  // Terrain speaks first: shrine mends, vents and burning cinderwood bite.
  const terr = terrainOf(state.map, unit.x, unit.y);
  if (terr.heal && unit.hp < unit.maxHp) {
    const healed = Math.min(terr.heal, unit.maxHp - unit.hp);
    unit.hp += healed; addFloater(unit, `+${healed} shrine`, '#9fe8a4', 21);
    addLog(state, `${unit.name} rests at the Lantern Shrine: +${healed} HP.`, 'good');
  }
  if (terr.hazard) {
    addLog(state, `${unit.name} stands on an ember vent: -${terr.hazard} HP!`, 'bad');
    applyDamage(null, unit, terr.hazard, 'vent');
    if (unit.hp <= 0) return afterDeath();
  }
  if (state.burning.has(keyOf(unit.x, unit.y))) {
    addLog(state, `${unit.name} is caught in burning cinderwood: -4 HP!`, 'bad');
    applyDamage(null, unit, 4, 'fire');
    if (unit.hp <= 0) return afterDeath();
  }
  if (unit.stance > 0) unit.stance--;
  if (unit.team === 'enemy' || state.auto) {
    state.phase = 'animating';
    runAiActivation(unit, battleToken);
  }
}
function nextRound() {
  state.round++;
  for (const u of state.units) { if (u.marked > 0) u.marked--; if (u.hexed > 0) u.hexed--; }
  for (const [k, rounds] of [...state.burning]) {
    if (rounds <= 1) state.burning.delete(k); else state.burning.set(k, rounds - 1);
  }
  const end = checkBattleEnd(state);
  if (end) return finishBattle(end);
  state.queue = buildTurnQueue(state.units);
  state.queueIndex = 0;
  banner(`ROUND ${state.round}`);
  addLog(state, `— Round ${state.round} of ${state.map.roundLimit}. Speed sets the order again. —`);
  beginActivation();
}
function endActivation() {
  state.forecastTargetId = null; state.abilityMode = false;
  const end = checkBattleEnd(state);
  if (end) return finishBattle(end);
  state.queueIndex++;
  beginActivation();
}
function afterDeath() {
  const end = checkBattleEnd(state);
  if (end) return finishBattle(end);
  state.queueIndex++;
  beginActivation();
}
function finishBattle(result) {
  if (state.result) return;
  state.result = result; state.phase = 'over';
  if (result === 'victory') { sfx.victory(); addLog(state, 'All Ashen routed — the terraces glow again.', 'good'); }
  else { sfx.defeat(); addLog(state, 'The lanterns gutter out… regroup and retry.', 'bad'); }
}

// ---- combat ----------------------------------------------------------------
function addFloater(unit, text, color, size = 25) {
  const c = tileCenter(unit.x, unit.y);
  state.floaters.push({ text, color, size, px: c.px, py: c.py - 44, life: 1.5 });
}
function burst(unit, color) {
  const c = tileCenter(unit.x, unit.y);
  for (let i = 0; i < 14; i++) {
    state.particles.push({ px: c.px, py: c.py - 8, r: 1.6 + (i % 3), speed: -26 - i * 3, sway: i * 2.4, glow: 0.9, burst: true, vx: Math.cos(i * 2.4) * 46, vy: Math.sin(i * 2.4) * 40 - 22, color });
  }
}
function applyDamage(source, target, amount, kind = 'hit') {
  let remaining = amount;
  if (target.shield > 0 && kind !== 'vent' && kind !== 'fire') {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed; remaining -= absorbed;
    if (absorbed) addFloater(target, `shield -${absorbed}`, '#8cdcff', 18);
  }
  target.hp = Math.max(0, target.hp - remaining);
  target.flash = 0.8;
  if (source) source.damageDealt += amount;
  if (remaining > 0) addFloater(target, `-${remaining}`, kind === 'crit' ? '#ffd23d' : '#ff8a7a', kind === 'crit' ? 32 : 25);
  if (target.hp <= 0) {
    if (source) source.kills++;
    if (target.team === 'enemy') state.stats.slain++; else state.stats.lost++;
    addLog(state, `${target.name} the ${target.label} ${target.team === 'enemy' ? 'dissolves into ash!' : 'has fallen!'}`, target.team === 'enemy' ? 'good' : 'bad');
    burst(target, target.team === 'enemy' ? '#c45ae3' : '#ffc94d');
    sfx.death();
  }
  return remaining;
}
async function animateAttack(attacker, defender) {
  const a = tileCenter(attacker.x, attacker.y), d = tileCenter(defender.x, defender.y);
  if (attacker.maxR >= 2) {
    state.projectiles.push({ x1: a.px, y1: a.py - 18, x2: d.px, y2: d.py - 14, t: 0, color: CLASSES[attacker.cls].color });
    sfx.swing(); await sleep(300);
    state.projectiles = state.projectiles.filter(p => p.t < 1);
  } else {
    const dx = Math.sign(d.px - a.px) * 13, dy = Math.sign(d.py - a.py) * 9;
    attacker.lungeX = dx; attacker.lungeY = dy; sfx.swing();
    await sleep(170); attacker.lungeX = 0; attacker.lungeY = 0;
  }
}
// One strike (and its counter). Returns when the dust settles.
async function resolveStrike(attacker, defender, opts = {}) {
  const f = forecastAttack(state, attacker, defender, opts);
  await animateAttack(attacker, defender);
  const roll = state.rng() * 100;
  if (roll > f.hit) {
    addFloater(defender, 'MISS', '#cfe3ff', 24); sfx.miss();
    addLog(state, `${attacker.name} → ${defender.name}: ${missReason(state, defender)} (hit ${f.hit}%).`, 'bad');
  } else {
    const crit = state.rng() * 100 < f.crit;
    const dmg = crit ? Math.ceil(f.damage * 1.6) : f.damage;
    if (crit) { state.shake = 5; sfx.crit(); addFloater(defender, 'CRIT!', '#ffd23d', 28); } else sfx.hit();
    applyDamage(attacker, defender, dmg, crit ? 'crit' : 'hit');
    const combo = defender.marked > 0 && attacker.team === 'player' ? ' Marked-prey combo!' : '';
    addLog(state, `${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' (CRITICAL)' : ''}.${combo}`,
      combo ? 'combo' : attacker.team === 'player' ? 'good' : 'bad');
    if (attacker.cls === 'hexer' && defender.hp > 0) {
      defender.hexed = 2; addFloater(defender, 'HEXED -15 hit', '#e38bff', 19);
      addLog(state, `${defender.name} is hexed: -15 hit for 2 rounds.`, 'bad');
    }
    if (attacker.cls === 'pyre') await splashDamage(attacker, defender, opts.ignite ? 0.65 : 0.5, opts.ignite);
  }
  if (defender.hp > 0 && f.counter && !opts.noCounter) {
    await sleep(260);
    await animateAttack(defender, attacker);
    if (state.rng() * 100 > f.counter.hit) {
      addFloater(attacker, 'COUNTER MISS', '#cfe3ff', 20); sfx.miss();
      addLog(state, `${defender.name} counterattacks — and whiffs (${f.counter.hit}% hit).`);
    } else {
      sfx.hit(); applyDamage(defender, attacker, f.counter.damage);
      addLog(state, `${defender.name} counterattacks ${attacker.name} for ${f.counter.damage}.`,
        defender.team === 'player' ? 'good' : 'bad');
    }
  }
  await sleep(240);
}
async function splashDamage(attacker, center, fraction, ignite) {
  const victims = state.units.filter(u => u.hp > 0 && u !== attacker && u !== center &&
    u.team !== attacker.team && manhattan(u.x, u.y, center.x, center.y) === 1);
  for (const v of victims) {
    const dmg = Math.max(2, Math.round(attacker.atk * fraction) - v.def);
    applyDamage(attacker, v, dmg);
    addLog(state, `Pyre splash burns ${v.name} for ${dmg}.`, 'combo');
  }
  if (ignite) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = center.x + dx, y = center.y + dy;
      if (x >= 0 && y >= 0 && x < 12 && y < 9 && terrainOf(state.map, x, y).key === 'forest') {
        state.burning.set(keyOf(x, y), 2);
      }
    }
    addLog(state, 'The cinderwood catches fire — burning ground for 2 rounds!', 'combo');
  }
  if (victims.length || ignite) await sleep(220);
}
async function animateMove(unit, path) {
  if (!path || path.length < 2) { unit.x = path?.[0]?.x ?? unit.x; unit.y = path?.[0]?.y ?? unit.y; return; }
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    unit.x = path[i].x; unit.y = path[i].y;
    await sleep(150);
  }
}

// ---- AI activations (Ashen, and Auto for the squad) -------------------------
async function runAiActivation(unit, token) {
  await sleep(420);
  if (token !== battleToken || state.result) return;
  // Auto-mode support brains: Mender mends, Scout marks the biggest threat.
  if (unit.team === 'player' && unit.cls === 'mender') {
    const wounded = aliveTeam(state, 'player').filter(u => u.hp < u.maxHp - 5)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded && manhattan(unit.x, unit.y, wounded.x, wounded.y) <= 3) {
      await doMend(unit, wounded); return endActivation();
    }
  }
  if (unit.team === 'player' && unit.cls === 'scout') {
    const prey = aliveTeam(state, 'enemy').filter(u => !u.marked && manhattan(unit.x, unit.y, u.x, u.y) <= 3)
      .sort((a, b) => b.maxHp - a.maxHp)[0];
    if (prey && prey.maxHp >= 30) { await doMark(unit, prey); return endActivation(); }
  }
  const plan = choosePlan(state, unit);
  const reach = reachableTiles(state.map, state.units, unit);
  await animateMove(unit, pathTo(reach, plan.dest.x, plan.dest.y));
  if (token !== battleToken || state.result) return;
  const target = plan.targetId ? unitById(state, plan.targetId) : null;
  if (target && target.hp > 0 && inWeaponRange(state.map, unit, target)) {
    await resolveStrike(unit, target, { ignite: unit.cls === 'pyre' });
  } else {
    addLog(state, `${unit.name} advances${unit.team === 'enemy' ? ' through the ash…' : ' to a better angle.'}`);
    await sleep(200);
  }
  if (token !== battleToken) return;
  endActivation();
}
async function doMark(scout, target) {
  target.marked = 2; sfx.mark();
  addFloater(target, 'MARKED +3 dmg', '#ffdf4d', 21);
  addLog(state, `${scout.name} MARKS ${target.name}: allies deal +3 damage, +10 hit. Focus fire!`, 'combo');
  await sleep(420);
}
async function doMend(mender, ally) {
  const healed = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += healed; ally.shield = Math.min(12, ally.shield + 6);
  sfx.heal(); addFloater(ally, `+${healed} HP +shield`, '#9fe8a4', 22);
  addLog(state, `${mender.name} mends ${ally.name}: +${healed} HP and a lantern shield.`, 'good');
  await sleep(450);
}
async function doGuardStance(warden) {
  const allies = state.units.filter(u => u.hp > 0 && u.team === 'player' &&
    (u === warden || manhattan(u.x, u.y, warden.x, warden.y) === 1));
  for (const ally of allies) { ally.shield = Math.min(12, ally.shield + 6); ally.stance = 2; addFloater(ally, '+6 shield', '#8cdcff', 19); }
  sfx.heal();
  addLog(state, `${warden.name} takes Guard Stance: ${allies.length} keeper(s) shielded. Hold the line!`, 'good');
  await sleep(450);
}

// ---- player input ----------------------------------------------------------
function viewState() {
  const unit = current();
  const view = { current: unit, buttons: [], moveTiles: null, attackTiles: null, splashTiles: null,
    path: null, forecast: null, forecastTarget: null, hoverInfo: '' };
  const focusTile = state.hover || state.cursor;
  view.hoverInfo = state.started ? hoverDescription(state, focusTile) : '';
  if (!unit || state.result || !state.started) return view;
  const isPlayer = unit.team === 'player' && state.phase !== 'animating';
  if (isPlayer && (state.phase === 'move' || (state.phase === 'forecast' && !movedThisActivation)) && !state.abilityMode) {
    const reach = reachableTiles(state.map, state.units, unit);
    view.moveTiles = [...reach.stops.values()];
    const r = effectiveRange(state.map, unit);
    view.attackTiles = attackTiles(state.map, unit.x, unit.y, r.minR, r.maxR);
    if (focusTile && reach.stops.has(keyOf(focusTile.x, focusTile.y))) {
      view.path = pathTo(reach, focusTile.x, focusTile.y);
    }
  }
  if (isPlayer && (state.phase === 'action' || state.phase === 'forecast') && !state.abilityMode) {
    const r = effectiveRange(state.map, unit);
    view.attackTiles = attackTiles(state.map, unit.x, unit.y, r.minR, r.maxR);
  }
  if (isPlayer && state.abilityMode) {
    if (unit.cls === 'pyre') {
      view.attackTiles = attackTiles(state.map, unit.x, unit.y, 1, 2);
      const t = state.abilityTarget || focusTile;
      if (t && manhattan(unit.x, unit.y, t.x, t.y) <= 2) {
        view.splashTiles = [{ x: t.x, y: t.y },
          ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: t.x + dx, y: t.y + dy }))
            .filter(p => p.x >= 0 && p.y >= 0 && p.x < 12 && p.y < 9)];
      }
    } else if (unit.cls === 'scout' || unit.cls === 'mender') {
      view.attackTiles = attackTiles(state.map, unit.x, unit.y, 0, 3);
    } else if (unit.cls === 'longbow') {
      const r = effectiveRange(state.map, unit);
      view.attackTiles = attackTiles(state.map, unit.x, unit.y, r.minR, r.maxR);
    }
  }
  if (state.forecastTargetId) {
    const target = unitById(state, state.forecastTargetId);
    if (target && target.hp > 0) {
      view.forecastTarget = target;
      view.forecast = forecastAttack(state, unit, target, { piercing: state.abilityMode && unit.cls === 'longbow' });
      if (unit.cls === 'pyre') view.forecast.mods.push('Pyre splash: neighbours take half damage');
    }
  }
  return view;
}
async function playerStrike(target) {
  const unit = current();
  state.phase = 'animating';
  const opts = { piercing: state.abilityMode && unit.cls === 'longbow', ignite: state.abilityMode && unit.cls === 'pyre' };
  state.forecastTargetId = null; state.abilityMode = false;
  await resolveStrike(unit, target, opts);
  endActivation();
}
async function handleTileClick(tile) {
  const unit = current();
  if (!unit || unit.team !== 'player' || state.phase === 'animating' || state.result) return;
  state.cursor = { ...tile };
  const clicked = unitAt(state.units, tile.x, tile.y);
  // Ability targeting first.
  if (state.abilityMode) {
    if (unit.cls === 'warden') { state.phase = 'animating'; state.abilityMode = false; await doGuardStance(unit); return endActivation(); }
    if (unit.cls === 'scout' && clicked?.team === 'enemy' && manhattan(unit.x, unit.y, tile.x, tile.y) <= 3) {
      state.phase = 'animating'; state.abilityMode = false; await doMark(unit, clicked); return endActivation();
    }
    if (unit.cls === 'mender' && clicked?.team === 'player' && manhattan(unit.x, unit.y, tile.x, tile.y) <= 3) {
      state.phase = 'animating'; state.abilityMode = false; await doMend(unit, clicked); return endActivation();
    }
    if (unit.cls === 'pyre' && manhattan(unit.x, unit.y, tile.x, tile.y) >= 1 && manhattan(unit.x, unit.y, tile.x, tile.y) <= 2) {
      if (state.abilityTarget && state.abilityTarget.x === tile.x && state.abilityTarget.y === tile.y && clicked?.team === 'enemy') {
        return playerStrike(clicked);
      }
      state.abilityTarget = { ...tile };
      if (clicked?.team === 'enemy') { state.forecastTargetId = clicked.id; state.phase = 'forecast'; }
      sfx.select(); return;
    }
    if (unit.cls === 'longbow' && clicked?.team === 'enemy' && inWeaponRange(state.map, unit, clicked)) {
      if (state.forecastTargetId === clicked.id) return playerStrike(clicked);
      state.forecastTargetId = clicked.id; state.phase = 'forecast'; sfx.select(); return;
    }
    return;
  }
  // Confirm a forecast by clicking the same enemy again.
  if (clicked?.team === 'enemy' && inWeaponRange(state.map, unit, clicked)) {
    if (state.forecastTargetId === clicked.id) return playerStrike(clicked);
    state.forecastTargetId = clicked.id; state.phase = 'forecast'; sfx.select(); return;
  }
  if (state.phase === 'move') {
    const reach = reachableTiles(state.map, state.units, unit);
    if (reach.stops.has(keyOf(tile.x, tile.y))) {
      state.phase = 'animating';
      await animateMove(unit, pathTo(reach, tile.x, tile.y));
      movedThisActivation = !(tile.x === activationStart.x && tile.y === activationStart.y);
      state.phase = 'action'; state.forecastTargetId = null;
      const terr = terrainOf(state.map, unit.x, unit.y);
      addLog(state, `${unit.name} moves to ${terr.name}. ${terr.key === 'hill' && unit.maxR >= 2 ? 'High ground: +2 atk, +1 range!' : 'Now strike, use Q, or Wait.'}`);
      return;
    }
  }
}
function handleButton(id) {
  sfx.ensure();
  const unit = current();
  if (id === 'start') { state.started = true; sfx.select(); banner(state.map.name.toUpperCase()); beginActivation(); return; }
  if (id === 'help') { state.help = !state.help; return; }
  if (id === 'next-map') { startBattle(Math.min(2, state.mapIndex + 1), true); banner(state.map.name.toUpperCase()); return; }
  if (id === 'restart') { startBattle(state.result === 'victory' && state.mapIndex === 2 ? 0 : state.mapIndex, true); return; }
  if (id === 'auto') {
    state.auto = !state.auto;
    addLog(state, state.auto ? 'AUTO on: the squad fights on its own. Click AUTO to take back control.' : 'AUTO off: you have command.');
    if (state.auto && unit?.team === 'player' && state.phase !== 'animating' && !state.result) {
      state.phase = 'animating'; runAiActivation(unit, battleToken);
    }
    return;
  }
  if (!unit || unit.team !== 'player' || state.phase === 'animating' || state.result) return;
  if (id === 'wait') {
    addLog(state, `${unit.name} waits, lantern raised.`);
    endActivation(); return;
  }
  if (id === 'ability') toggleAbility();
}
async function toggleAbility() {
  const unit = current();
  if (!unit || unit.team !== 'player' || state.phase === 'animating') return;
  if (unit.cls === 'warden' && state.abilityMode) {
    state.phase = 'animating'; state.abilityMode = false;
    await doGuardStance(unit); return endActivation();
  }
  state.abilityMode = !state.abilityMode;
  state.forecastTargetId = null; state.abilityTarget = null;
  if (state.abilityMode) addLog(state, `${unit.name} prepares ${CLASSES[unit.cls].ability}: ${CLASSES[unit.cls].abilityText}.`, 'combo');
  sfx.select();
}
function pointerTile(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (LAYOUT.W / rect.width);
  const py = (event.clientY - rect.top) * (LAYOUT.H / rect.height);
  return { px, py, tile: tileAtPixel(px, py) };
}
canvas.addEventListener('mousemove', event => {
  const { tile } = pointerTile(event);
  state.hover = tile;
  if (tile) state.cursor = tile;
});
canvas.addEventListener('click', event => {
  sfx.ensure();
  const { px, py, tile } = pointerTile(event);
  const hit = buttons.find(b => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  if (hit) return handleButton(hit.id);
  if (!state.started || state.help) return;
  if (tile) handleTileClick(tile);
});
addEventListener('keydown', event => {
  const action = keyAction(event.key);
  if (!action) return;
  event.preventDefault(); sfx.ensure();
  const unit = current();
  if (action === 'help') { state.help = !state.help; return; }
  if (action === 'mute') { sfx.muted = !sfx.muted; state.muted = sfx.muted; addLog(state, sfx.muted ? 'Sound muted (M).' : 'Sound on (M).'); return; }
  if (state.help && action === 'cancel') { state.help = false; return; }
  if (!state.started) { if (action === 'confirm') handleButton('start'); return; }
  if (action === 'restart' && state.result) return handleButton('restart');
  if (action === 'next-map' && state.result === 'victory' && state.mapIndex < 2) return handleButton('next-map');
  if (action.startsWith('cursor-')) {
    const d = { 'cursor-up': [0, -1], 'cursor-down': [0, 1], 'cursor-left': [-1, 0], 'cursor-right': [1, 0] }[action];
    state.cursor = { x: Math.max(0, Math.min(11, state.cursor.x + d[0])), y: Math.max(0, Math.min(8, state.cursor.y + d[1])) };
    state.hover = null; return;
  }
  if (!unit || unit.team !== 'player' || state.phase === 'animating' || state.result) return;
  if (action === 'confirm') {
    if (state.forecastTargetId) { const t = unitById(state, state.forecastTargetId); if (t) playerStrike(t); }
    else if (state.abilityMode && unit.cls === 'warden') toggleAbility();
    else handleTileClick(state.cursor);
  }
  else if (action === 'wait') handleButton('wait');
  else if (action === 'ability') toggleAbility();
  else if (action === 'cancel') {
    if (state.abilityMode || state.forecastTargetId) { state.abilityMode = false; state.forecastTargetId = null; state.phase = movedThisActivation ? 'action' : 'move'; }
    else if (movedThisActivation && state.phase === 'action') {
      unit.x = activationStart.x; unit.y = activationStart.y; movedThisActivation = false; state.phase = 'move';
      addLog(state, `${unit.name} steps back — move undone.`);
    }
  }
  else if (action === 'next-unit') {
    const upcoming = state.queue.slice(state.queueIndex + 1).map(id => unitById(state, id))
      .find(u => u && u.hp > 0 && u.team === 'player');
    if (upcoming) { state.cursor = { x: upcoming.x, y: upcoming.y }; addLog(state, `Next keeper in the order: ${upcoming.name} the ${upcoming.label}.`); }
  }
});

// ---- staged screenshots: real game states, arranged for the camera ---------
function place(state, cls, x, y, hp) {
  const u = state.units.find(v => v.cls === cls && v.team === 'player') ||
            state.units.find(v => v.cls === cls);
  u.x = x; u.y = y; if (hp !== undefined) u.hp = hp;
  return u;
}
function placeEnemy(state, cls, nth, x, y, hp) {
  const u = state.units.filter(v => v.cls === cls && v.team === 'enemy')[nth];
  u.x = x; u.y = y; if (hp !== undefined) u.hp = hp;
  return u;
}
function setCurrent(state, unit) {
  state.queue = buildTurnQueue(state.units);
  state.queueIndex = state.queue.indexOf(unit.id);
  state.currentId = unit.id;
  state.cursor = { x: unit.x, y: unit.y };
  activationStart = { x: unit.x, y: unit.y };
}
function stageShot(name) {
  state.started = true; state.time = 2.0;
  if (name === 'cover') {
    const longbow = place(state, 'longbow', 7, 0, 19);
    place(state, 'warden', 6, 4, 28); place(state, 'scout', 5, 3, 22);
    place(state, 'pyre', 4, 5, 22); place(state, 'mender', 1, 6, 25);
    const brute = placeEnemy(state, 'brute', 0, 9, 2, 31);
    placeEnemy(state, 'husk', 0, 9, 3, 18); placeEnemy(state, 'husk', 1, 10, 5, 22);
    placeEnemy(state, 'husk', 2, 8, 7, 12); placeEnemy(state, 'stinger', 0, 11, 2, 15);
    placeEnemy(state, 'stinger', 1, 10, 1, 9); placeEnemy(state, 'hexer', 0, 11, 6, 19);
    brute.marked = 2;
    state.round = 3; state.phase = 'forecast';
    setCurrent(state, longbow);
    state.forecastTargetId = brute.id;
    state.hover = { x: brute.x, y: brute.y }; state.cursor = { x: brute.x, y: brute.y };
    state.log = [
      { text: 'Pip MARKS Brute 1: allies +3 damage, +10 hit. Focus fire!', kind: 'combo' },
      { text: 'Bram holds the Plank Bridge — Warden aura shields allies.', kind: 'good' },
      { text: 'Sella climbs the Ember Hill: +2 atk, +1 range.', kind: 'good' },
      { text: 'Husk 2 missed Bram — forest cover raised evade.', kind: 'bad' },
    ];
  } else if (name === 'ability') {
    const pyre = place(state, 'pyre', 5, 4, 18);
    place(state, 'warden', 4, 4, 30); place(state, 'scout', 5, 3, 26);
    place(state, 'longbow', 2, 2, 24); place(state, 'mender', 3, 5, 21);
    const brute = placeEnemy(state, 'brute', 0, 7, 4, 36);
    placeEnemy(state, 'husk', 0, 8, 4, 20); placeEnemy(state, 'husk', 1, 7, 3, 22);
    placeEnemy(state, 'husk', 2, 9, 6, 22); placeEnemy(state, 'stinger', 0, 10, 2, 15);
    placeEnemy(state, 'stinger', 1, 11, 5, 15); placeEnemy(state, 'hexer', 0, 11, 7, 19);
    brute.marked = 2;
    state.round = 2; state.phase = 'action'; state.abilityMode = true;
    setCurrent(state, pyre);
    state.abilityTarget = { x: brute.x, y: brute.y };
    state.forecastTargetId = brute.id;
    state.hover = { x: brute.x, y: brute.y }; state.cursor = { x: brute.x, y: brute.y };
    state.log = [
      { text: 'Missed — forest cover raised evade (-20 hit).', kind: 'bad' },
      { text: 'Pip MARKS Brute 1: +3 damage for every ally. Combo!', kind: 'combo' },
      { text: 'Ivo prepares Ignite: splash hits neighbours too.', kind: 'combo' },
    ];
  } else if (name === 'enemy') {
    state = createBattle(1, seed); state.started = true; state.time = 2.0; initParticles();
    place(state, 'warden', 5, 5, 17); place(state, 'longbow', 3, 3, 14);
    place(state, 'pyre', 4, 5, 11); place(state, 'scout', 6, 2, 19); place(state, 'mender', 1, 4, 25);
    const brute = placeEnemy(state, 'brute', 0, 6, 5, 29);
    placeEnemy(state, 'husk', 0, 8, 3, 15); placeEnemy(state, 'husk', 1, 9, 6, 22);
    placeEnemy(state, 'husk', 2, 9, 4, 8);
    placeEnemy(state, 'stinger', 0, 9, 1, 15); placeEnemy(state, 'stinger', 1, 10, 3, 10);
    placeEnemy(state, 'hexer', 0, 11, 6, 19); placeEnemy(state, 'hexer', 1, 10, 0, 13);
    state.round = 5; state.phase = 'animating';
    setCurrent(state, brute);
    state.hover = { x: 5, y: 5 }; state.cursor = { x: 5, y: 5 };
    const warden = state.units.find(u => u.cls === 'warden');
    const pyre = state.units.find(u => u.cls === 'pyre');
    addFloater(warden, '-11', '#ff8a7a', 32);
    addFloater(pyre, 'VENT -5', '#ffb03d', 21);
    state.floaters.forEach(f => { f.life = 2; });
    state.floaters[1].py -= 30; state.floaters[1].px -= 14;
    state.log = [
      { text: 'Brute 1 slams Bram for 11 — bridge held, barely.', kind: 'bad' },
      { text: 'Ivo stands on an ember vent: -5 HP! Cross quickly.', kind: 'bad' },
      { text: 'Mira rests at the Lantern Shrine: +6 HP.', kind: 'good' },
      { text: 'Hexer 2 hexes Sella: -15 hit for 2 rounds.', kind: 'bad' },
    ];
  } else if (name === 'victory') {
    place(state, 'warden', 7, 4, 21); place(state, 'longbow', 7, 0, 19);
    place(state, 'pyre', 6, 4, 14); place(state, 'scout', 9, 3, 17); place(state, 'mender', 5, 4, 25);
    for (const u of state.units.filter(u => u.team === 'enemy')) u.hp = 0;
    const pyre = state.units.find(u => u.cls === 'pyre');
    pyre.kills = 3; pyre.damageDealt = 58;
    state.units.find(u => u.cls === 'longbow').kills = 2;
    state.units.find(u => u.cls === 'longbow').damageDealt = 41;
    state.units.find(u => u.cls === 'scout').kills = 2;
    state.round = 6; state.stats = { turns: 61, lost: 0, slain: 7 };
    state.result = 'victory'; state.phase = 'over';
    setCurrent(state, pyre);
    state.log = [
      { text: 'Ivo ignites the cinderwood — Husk 3 dissolves into ash!', kind: 'combo' },
      { text: 'All Ashen routed — the terraces glow again.', kind: 'good' },
    ];
  }
}

// ---- frame loop --------------------------------------------------------------
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!shotName) {
    state.time += dt;
    for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 2.2);
    for (const f of state.floaters) { f.py -= dt * 34; f.life -= dt * 0.75; }
    state.floaters = state.floaters.filter(f => f.life > 0);
    for (const p of state.particles) {
      if (p.burst) { p.px += p.vx * dt; p.py += p.vy * dt; p.vy += 130 * dt; p.glow -= dt * 1.4; }
      else { p.py -= p.speed * dt; p.px += Math.sin(state.time * 1.4 + p.sway) * 14 * dt; }
      if (p.py < -6) { p.py = 806; p.px = (p.px * 7 + 131) % 1280; }
    }
    state.particles = state.particles.filter(p => !p.burst || p.glow > 0);
    for (const p of state.projectiles || []) p.t += dt * 3.4;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);
  }
  const view = viewState();
  buttons = view.buttons;
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  drawBackground(ctx, state);
  drawEmberParticles(ctx, state);
  drawTopBar(ctx, state);
  drawBoard(ctx, state);
  drawOverlays(ctx, state, view);
  drawUnits(ctx, state, state.currentId);
  for (const p of state.projectiles || []) {
    const t = Math.min(1, p.t);
    const px = p.x1 + (p.x2 - p.x1) * t, py = p.y1 + (p.y2 - p.y1) * t - Math.sin(t * Math.PI) * 26;
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px - (p.x2 - p.x1) * 0.05, py - (p.y2 - p.y1) * 0.05 + 4); ctx.lineTo(px, py); ctx.stroke();
  }
  drawFloaters(ctx, state);
  drawBanner(ctx, state);
  drawSidePanel(ctx, state, view);
  buttons = view.buttons;
  drawBottomBar(ctx, state, view);
  drawHudOverlays(ctx, state, view);
  buttons = view.buttons;
  ctx.restore();
  requestAnimationFrame(frame);
}
if (shotName) stageShot(shotName);
else { state.started = false; state.currentId = state.queue[0]; }
requestAnimationFrame(frame);
