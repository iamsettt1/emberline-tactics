// render-hud.js — title, objective, initiative turn-order bar, forecast panel, combat log.
import { LAYOUT } from './render-board.js';
import { roundRect } from './render-units.js';
import { CLASSES } from './unit-classes.js';
import { LEGEND, terrainOf } from './terrain.js';
import { upcomingActors } from './turn-order.js';
import { CONTROLS_LINE, HELP_LINES } from './input-controls.js';
import { aliveTeam, mvpOf } from './game-state.js';

const INK = '#fff7e0', DIM = '#cdbfa3', GOLD = '#ffc94d', PANEL = 'rgba(22,26,38,.94)';
export function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#1a2030'); g.addColorStop(0.55, '#141926'); g.addColorStop(1, '#0e1119');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(255,140,60,.06)';
  ctx.beginPath(); ctx.ellipse(640, 790, 760, 190, 0, 0, Math.PI * 2); ctx.fill();
}
export function drawTopBar(ctx, state) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 31px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('EMBERLINE TACTICS', 16, 40);
  ctx.font = '600 14px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText('Lantern-keepers vs the Ashen', 18, 58 - 4);
  // Objective banner, centre.
  ctx.fillStyle = 'rgba(84,44,14,.95)'; roundRect(ctx, 428, 8, 424, 44, 10); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 19px system-ui';
  ctx.fillText('⚑ ' + state.map.objective, 640, 37);
  ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = 'bold 18px system-ui';
  ctx.fillText(state.map.name, 1264, 30);
  ctx.font = '600 15px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText(`Round ${Math.min(state.round, state.map.roundLimit)}/${state.map.roundLimit} · Ashen left: ${aliveTeam(state, 'enemy').length} · Keepers: ${aliveTeam(state, 'player').length}`, 1264, 52);
  drawTurnOrderBar(ctx, state);
}
function drawTurnOrderBar(ctx, state) {
  const actors = upcomingActors(state, Math.min(10, state.units.filter(u => u.hp > 0).length));
  ctx.textAlign = 'left'; ctx.font = 'bold 13px system-ui'; ctx.fillStyle = DIM;
  // (label sits inside first chip area top-left, chips carry the story)
  actors.forEach((u, i) => {
    const x = 16 + i * 125, y = 62, w = 119, h = 74;
    const isCurrent = u.id === state.currentId && i === 0;
    ctx.fillStyle = isCurrent ? 'rgba(92,62,12,.97)' : PANEL;
    roundRect(ctx, x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffffff' : (u.team === 'player' ? 'rgba(255,201,77,.75)' : 'rgba(196,90,227,.75)');
    ctx.lineWidth = isCurrent ? 3.5 : 2; ctx.stroke();
    const c = CLASSES[u.cls];
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + 20, y + 24, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17110a'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(u.label[0], x + 20, y + 30);
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = 'bold 13.5px system-ui';
    ctx.fillText(u.name, x + 40, y + 20);
    ctx.font = 'bold 10px system-ui'; ctx.fillStyle = DIM;
    ctx.fillText(`${u.label} SPD${u.spd}`, x + 38, y + 36);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x + 9, y + 50, w - 18, 10);
    ctx.fillStyle = u.hp > u.maxHp * 0.5 ? '#69d66f' : u.hp > u.maxHp * 0.25 ? GOLD : '#ff5a5a';
    ctx.fillRect(x + 10, y + 51, (w - 20) * Math.max(0, u.hp / u.maxHp), 8);
    ctx.fillStyle = '#0c0e14'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
    if (isCurrent) { ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'right'; ctx.fillText('▶', x + w - 7, y + 20); ctx.textAlign = 'center'; }
    ctx.fillStyle = INK; ctx.font = 'bold 10.5px system-ui';
    ctx.fillText(`${u.hp}/${u.maxHp} HP`, x + w / 2, y + 59.5);
  });
  ctx.textAlign = 'left';
}
function button(ctx, view, id, x, y, w, h, label, active = false, danger = false) {
  ctx.fillStyle = active ? '#8a5a12' : danger ? '#5e2230' : '#2a3350';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = active ? '#fff' : 'rgba(255,217,138,.65)'; ctx.lineWidth = active ? 3 : 1.6; ctx.stroke();
  ctx.fillStyle = INK; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
  view.buttons.push({ id, x, y, w, h });
}
export function drawSidePanel(ctx, state, view) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW, y = LAYOUT.boardY;
  ctx.fillStyle = PANEL; roundRect(ctx, x, y, w, 558, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,.4)'; ctx.lineWidth = 2; ctx.stroke();
  const cur = view.current;
  // Current unit card.
  if (cur) {
    const c = CLASSES[cur.cls];
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + 42, y + 42, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17110a'; ctx.font = 'bold 27px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(cur.label[0], x + 42, y + 52);
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = 'bold 25px system-ui';
    ctx.fillText(`${cur.name} · ${cur.label}`, x + 80, y + 36);
    ctx.font = '600 16px system-ui'; ctx.fillStyle = DIM;
    const phaseText = state.result ? 'Battle over'
      : cur.team === 'enemy' ? 'Ashen turn — brace!'
      : state.abilityMode ? `Choose a target for ${c.ability}`
      : state.phase === 'move' ? 'Your move: click a BLUE tile (or an enemy in RED)'
      : state.phase === 'forecast' ? 'Forecast ready — confirm the strike!'
      : 'Moved. Click an enemy in RED, use Q, or Wait.';
    ctx.fillText(phaseText, x + 80, y + 60);
    ctx.font = 'bold 16.5px system-ui'; ctx.fillStyle = '#ffe9b8';
    ctx.fillText(`HP ${cur.hp}/${cur.maxHp}${cur.shield ? ' +' + cur.shield + ' shield' : ''} · MOVE ${cur.move} · ATK ${cur.atk} · DEF ${cur.def} · RNG ${cur.minR}-${cur.maxR}`, x + 18, y + 88);
  }
  const by = y + 98;
  const isPlayerTurn = cur && cur.team === 'player' && !state.result;
  button(ctx, view, 'ability', x + 14, by, 150, 44, '✦ ABILITY (Q)', state.abilityMode);
  button(ctx, view, 'wait', x + 172, by, 96, 44, 'WAIT');
  button(ctx, view, 'auto', x + 276, by, 96, 44, state.auto ? 'AUTO: ON' : 'AUTO', state.auto);
  button(ctx, view, 'help', x + 380, by, 94, 44, 'HELP (H)');
  if (!isPlayerTurn) { ctx.fillStyle = 'rgba(10,12,20,.45)'; roundRect(ctx, x + 14, by, 254, 44, 9); ctx.fill(); }
  // Forecast / ability / briefing box.
  const fy = by + 54;
  ctx.fillStyle = 'rgba(12,15,24,.92)'; roundRect(ctx, x + 14, fy, w - 28, 230, 10); ctx.fill();
  ctx.strokeStyle = view.forecast ? '#ff8a7a' : 'rgba(255,217,138,.35)'; ctx.lineWidth = 2; ctx.stroke();
  if (view.forecast && cur && view.forecastTarget) drawForecast(ctx, state, view, x + 30, fy + 16, w - 60);
  else if (state.abilityMode && cur) drawAbilityBrief(ctx, cur, x + 30, fy + 16, w - 60);
  else drawBriefing(ctx, state, view, x + 30, fy + 16, w - 60);
  // Combat log.
  const ly = fy + 242;
  ctx.textAlign = 'left'; ctx.fillStyle = GOLD; ctx.font = 'bold 16px system-ui';
  ctx.fillText('COMBAT LOG — why things happened', x + 18, ly + 18);
  ctx.font = '600 14.5px system-ui';
  const lines = [];
  for (const entry of state.log.slice(-7)) lines.push(...wrapText(ctx, entry.text, w - 44).map(t => ({ t, kind: entry.kind })));
  lines.slice(-6).forEach((line, i) => {
    ctx.fillStyle = line.kind === 'good' ? '#9fe8a4' : line.kind === 'bad' ? '#ffab9e' : line.kind === 'combo' ? '#ffe27a' : '#e8dcc0';
    ctx.fillText(line.t, x + 18, ly + 44 + i * 20);
  });
}
function drawForecast(ctx, state, view, x, y, w) {
  const f = view.forecast, atk = view.current, def = view.forecastTarget;
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffab9e'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('⚔ DAMAGE FORECAST — before you commit', x, y + 14);
  ctx.fillStyle = INK; ctx.font = 'bold 21px system-ui';
  ctx.fillText(`${atk.name} ${atk.label}  →  ${def.name} ${def.label}`, x, y + 40);
  ctx.font = 'bold 30px system-ui';
  ctx.fillStyle = '#ffd23d'; ctx.fillText(`DMG ${f.damage}`, x, y + 76);
  ctx.fillStyle = '#9fe8a4'; ctx.fillText(`HIT ${f.hit}%`, x + 150, y + 76);
  ctx.fillStyle = '#ff9ecf'; ctx.fillText(`CRIT ${f.crit}%`, x + 305, y + 76);
  ctx.font = 'bold 17px system-ui'; ctx.fillStyle = f.kills ? '#9fe8a4' : '#ffb3a0';
  ctx.fillText(f.kills ? `✓ Lethal: ${def.name} falls (HP ${def.hp}${def.shield ? '+' + def.shield + ' shield' : ''})`
    : `Leaves ${def.name} at ${Math.max(0, def.hp + def.shield - f.damage)} HP`, x, y + 102);
  ctx.fillStyle = DIM; ctx.font = '600 16px system-ui';
  ctx.fillText(f.counter ? `Counterattack: ${f.counter.damage} dmg at ${f.counter.hit}% hit — can you survive it?`
    : 'No counterattack: outside its weapon range. Safe shot.', x, y + 126);
  ctx.font = '600 15.5px system-ui'; ctx.fillStyle = '#cfe3ff';
  (f.mods.length ? f.mods : ['No terrain modifiers — a clean exchange.']).slice(0, 3)
    .forEach((m, i) => ctx.fillText('· ' + m, x, y + 146 + i * 19));
  ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 16.5px system-ui';
  ctx.fillText('ENTER / click target again: STRIKE · Esc: rethink', x, y + 206);
}
function drawAbilityBrief(ctx, cur, x, y, w) {
  const c = CLASSES[cur.cls];
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 19px system-ui';
  ctx.fillText(`✦ ${c.ability.toUpperCase()} — ${cur.name} the ${cur.label}`, x, y + 16);
  ctx.fillStyle = INK; ctx.font = '600 18px system-ui';
  wrapText(ctx, c.abilityText, w).forEach((l, i) => ctx.fillText(l, x, y + 52 + i * 25));
  ctx.fillStyle = DIM; ctx.font = '600 16px system-ui';
  const hints = {
    scout: ['Click an Ashen within range 3 to MARK it.', 'Marked prey: allies +3 damage, +10 hit.', 'Then let Longbow + Pyre focus it down.'],
    pyre: ['Click a tile in range: fire splashes the', 'target AND its neighbours. Forest ignites', 'and burns for 2 rounds.'],
    mender: ['Click a wounded ally within range 3.', 'Heals 12 HP and wraps +6 shield.', 'Best on the Warden holding the bridge.'],
    longbow: ['Click an Ashen in range: this shot ignores', 'forest cover and defense entirely.', 'From a hill she reaches range 4.'],
    warden: ['No target needed: press Q again / Enter.', 'Shield yourself and every adjacent ally.', 'Hold the bridge, hold the line.'],
  }[cur.cls] || [];
  hints.forEach((l, i) => ctx.fillText(l, x, y + 118 + i * 24));
}
function drawBriefing(ctx, state, view, x, y, w) {
  ctx.textAlign = 'left'; ctx.fillStyle = GOLD; ctx.font = 'bold 17px system-ui';
  ctx.fillText('TACTICIAN\'S BRIEFING', x, y + 14);
  ctx.fillStyle = INK; ctx.font = '600 16.5px system-ui';
  const lines = [
    'BLUE tiles = where this unit can move.',
    'RED ring = weapon range. Forest = -20 hit,',
    'hill = +2 atk & +1 range for ranged units.',
    'Combo: Scout marks → squad focus-fires.',
    'Warden aura: adjacent allies take -2 dmg.',
    'Shrine heals 6 · ember vent burns 5.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, x, y + 44 + i * 24));
  ctx.fillStyle = '#cfe3ff'; ctx.font = 'bold 15.5px system-ui';
  ctx.fillText('Hover any tile or unit — details in the bar below.', x, y + 196);
}
export function drawBottomBar(ctx, state, view) {
  const y = 714;
  ctx.fillStyle = PANEL; roundRect(ctx, 16, y, 1248, 72, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = 'bold 16px system-ui';
  ctx.fillText(truncateToWidth(ctx, view.hoverInfo || 'Hover a tile or unit to inspect it.', 672), 32, y + 28);
  ctx.fillStyle = DIM; ctx.font = '600 14.5px system-ui';
  ctx.fillText(CONTROLS_LINE, 32, y + 54);
  // Terrain legend chips, right side.
  const swatches = { 'F': '#1e5c3a', 'H': '#967d4a', '~': '#25657a', '=': '#8a683f', 'S': '#c9962e', 'V': '#c2502a' };
  LEGEND.forEach(([ch, label], i) => {
    const lx = 724 + (i % 3) * 178, ly = y + 10 + Math.floor(i / 3) * 30;
    ctx.fillStyle = swatches[ch]; roundRect(ctx, lx, ly, 24, 22, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = 'bold 13.5px system-ui';
    ctx.fillText(label, lx + 30, ly + 16);
  });
}
export function drawBanner(ctx, state) {
  if (!state.banner || state.time > state.bannerUntil) return;
  ctx.fillStyle = 'rgba(20,14,8,.88)'; roundRect(ctx, 250, 330, 510, 64, 12); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(state.banner, 505, 372);
}
export function drawOverlays(ctx, state, view) {
  if (state.help) return panel(ctx, 300, 130, 680, 520, () => {
    ctx.textAlign = 'left'; ctx.fillStyle = INK;
    HELP_LINES.forEach((l, i) => {
      ctx.font = i === 0 ? 'bold 24px Georgia, serif' : '600 18px system-ui';
      ctx.fillStyle = i === 0 ? GOLD : INK;
      ctx.fillText(l, 345, 185 + i * 31);
    });
    ctx.fillStyle = DIM; ctx.font = '600 16px system-ui'; ctx.fillText('Press H or Esc to close.', 345, 185 + HELP_LINES.length * 31 + 8);
  });
  if (!state.started) return panel(ctx, 290, 150, 700, 470, () => {
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD; ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('EMBERLINE TACTICS', 640, 225);
    ctx.fillStyle = INK; ctx.font = '600 19px system-ui';
    ctx.fillText('Five lantern-keepers. Three ember terraces. The Ashen are coming.', 640, 262);
    ctx.font = '600 17.5px system-ui'; ctx.fillStyle = '#e8dcc0';
    ['Warden holds the bridge · Scout marks prey · Longbow snipes from hills',
     'Pyre ignites the cinderwood · Mender keeps the lanterns lit',
     'Speed decides the turn order — friend and foe interleaved.',
     'Every attack shows its forecast first. No mystery misses.']
      .forEach((l, i) => ctx.fillText(l, 640, 306 + i * 29));
    button(ctx, view, 'start', 490, 452, 300, 58, '▶  START BATTLE');
    ctx.fillStyle = DIM; ctx.font = '600 15px system-ui';
    ctx.fillText('Mouse + keyboard · H for help · AUTO lets the AI play your squad', 640, 548);
  });
  if (state.result) {
    const win = state.result === 'victory';
    const mvp = mvpOf(state);
    return panel(ctx, 330, 205, 620, 390, () => {
      ctx.textAlign = 'center';
      ctx.fillStyle = win ? '#9fe8a4' : '#ffab9e'; ctx.font = 'bold 46px Georgia, serif';
      ctx.fillText(win ? 'VICTORY — Ashen routed' : 'DEFEAT — lanterns dimmed', 640, 285);
      ctx.fillStyle = INK; ctx.font = '600 20px system-ui';
      ctx.fillText(state.map.name, 640, 322);
      ctx.font = '600 19px system-ui'; ctx.fillStyle = '#e8dcc0';
      [`Rounds: ${Math.min(state.round, state.map.roundLimit)} / ${state.map.roundLimit}      Ashen slain: ${state.stats.slain}`,
       `Keepers lost: ${state.stats.lost}      Keepers standing: ${aliveTeam(state, 'player').length}/5`,
       `MVP: ${mvp.name} the ${mvp.label} — ${mvp.kills} kills, ${mvp.damageDealt} damage`]
        .forEach((l, i) => ctx.fillText(l, 640, 368 + i * 33));
      if (win && state.mapIndex < 2) button(ctx, view, 'next-map', 450, 478, 380, 56, `▶  NEXT: MAP ${state.mapIndex + 2} (N)`);
      else if (win) button(ctx, view, 'restart', 450, 478, 380, 56, '↻  PLAY AGAIN (R)');
      else button(ctx, view, 'restart', 450, 478, 380, 56, '↻  RETRY THIS MAP (R)');
    });
  }
}
function panel(ctx, x, y, w, h, draw) {
  ctx.fillStyle = 'rgba(8,10,16,.45)'; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(24,28,42,.97)'; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke();
  draw();
}
export function truncateToWidth(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 4 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1);
  return out + '…';
}
export function wrapText(ctx, text, maxWidth) {
  const words = text.split(' '), lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}
export function hoverDescription(state, tile) {
  if (!tile) return '';
  const unit = state.units.find(u => u.hp > 0 && u.x === tile.x && u.y === tile.y);
  const terr = terrainOf(state.map, tile.x, tile.y);
  if (unit) {
    const c = CLASSES[unit.cls];
    const status = [unit.marked ? 'MARKED' : '', unit.hexed ? 'HEXED' : '', unit.shield ? `shield ${unit.shield}` : ''].filter(Boolean).join(' · ');
    return `${unit.name} ${unit.label} — HP ${unit.hp}/${unit.maxHp} · ATK ${unit.atk} DEF ${unit.def} RNG ${unit.minR}-${unit.maxR}${status ? ' · ' + status : ''} · ${c.role}`;
  }
  return `${terr.name}: ${terr.blurb}`;
}
