// render-units.js — distinct silhouettes per class: you can tell a Brute from a Scout at a glance.
import { CLASSES } from './unit-classes.js';
import { tileCenter } from './render-board.js';

export function drawUnits(ctx, state, currentId) {
  const sorted = state.units.filter(u => u.hp > 0).slice().sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, state, u, u.id === currentId);
}
function drawUnit(ctx, state, u, isCurrent) {
  const c = CLASSES[u.cls];
  const { px, py } = tileCenter(u.x, u.y);
  const bob = Math.sin(state.time * 2.4 + u.id * 1.7) * 1.6;
  const cx = px + (u.lungeX || 0), cy = py + 6 + bob + (u.lungeY || 0);
  // Shadow + team ring (gold lantern-keepers, violet Ashen); current actor pulses white.
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(px, py + 24, 20, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = isCurrent ? '#ffffff' : (u.team === 'player' ? '#ffc94d' : '#c45ae3');
  ctx.lineWidth = isCurrent ? 3.5 : 2.5;
  ctx.beginPath(); ctx.ellipse(px, py + 24, 21 + (isCurrent ? Math.sin(state.time * 5) * 1.6 : 0), 7.5, 0, 0, Math.PI * 2); ctx.stroke();
  if (u.shield > 0) {
    ctx.strokeStyle = 'rgba(140,220,255,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy - 8, 24, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  ctx.save();
  if (u.flash > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 18; }
  SILHOUETTES[u.cls](ctx, cx, cy, c, state.time, u);
  ctx.restore();
  if (u.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.42, u.flash * 0.6)})`; ctx.beginPath(); ctx.arc(cx, cy - 8, 16, 0, Math.PI * 2); ctx.fill(); }
  // Status pips: marked target, hex swirl, shield value.
  if (u.marked > 0) {
    ctx.strokeStyle = '#ffdf4d'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy - 34, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 11, cy - 34); ctx.lineTo(cx + 11, cy - 34); ctx.moveTo(cx, cy - 45); ctx.lineTo(cx, cy - 23); ctx.stroke();
  }
  if (u.hexed > 0) { ctx.fillStyle = '#e38bff'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.fillText('✦', cx + 17, cy - 26); }
  // HP bar + class label pill (big enough to read on the contact sheet).
  const bw = 46, bx = px - bw / 2, by = py - 30;
  ctx.fillStyle = 'rgba(8,10,16,.85)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 9);
  ctx.fillStyle = u.hp > u.maxHp * 0.5 ? '#69d66f' : u.hp > u.maxHp * 0.25 ? '#ffc94d' : '#ff5a5a';
  ctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.maxHp), 7);
  if (u.shield > 0) { ctx.fillStyle = '#8cdcff'; ctx.fillRect(bx, by, Math.min(bw, bw * u.shield / u.maxHp), 3); }
  ctx.font = 'bold 10.5px system-ui'; ctx.textAlign = 'center';
  const label = `${u.label} ${u.hp}`;
  const tw = ctx.measureText(label).width + 10;
  ctx.fillStyle = u.team === 'player' ? 'rgba(46,32,8,.92)' : 'rgba(40,14,52,.92)';
  roundRect(ctx, px - tw / 2, py + 27, tw, 15, 7); ctx.fill();
  ctx.strokeStyle = u.team === 'player' ? 'rgba(255,201,77,.8)' : 'rgba(196,90,227,.8)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#fff7e0'; ctx.fillText(label, px, py + 38.5);
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const skin = '#f2c79b';
function head(ctx, cx, cy, r = 8) { ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); }
function cloak(ctx, cx, cy, w, h, color, dark) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(cx, cy - h); ctx.lineTo(cx - w, cy + 16); ctx.lineTo(cx - w * 0.4, cy + 12);
  ctx.lineTo(cx, cy + 17); ctx.lineTo(cx + w * 0.4, cy + 12); ctx.lineTo(cx + w, cy + 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark; ctx.fillRect(cx - w * 0.55, cy - 2, w * 1.1, 4);
}
const SILHOUETTES = {
  warden(ctx, cx, cy, c) { // tower shield + long spear + plume helm
    cloak(ctx, cx, cy, 15, 22, c.dark, c.dark);
    ctx.strokeStyle = '#d9d9d9'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 15, cy + 16); ctx.lineTo(cx + 19, cy - 30); ctx.stroke();
    ctx.fillStyle = '#eef2f5'; ctx.beginPath(); ctx.moveTo(cx + 19, cy - 40); ctx.lineTo(cx + 14.5, cy - 28); ctx.lineTo(cx + 23.5, cy - 28); ctx.closePath(); ctx.fill();
    head(ctx, cx, cy - 20);
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(cx, cy - 23, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 2, cy - 38, 4, 9);
    ctx.fillStyle = '#b8c4cc'; roundRect(ctx, cx - 19, cy - 14, 19, 30, 5); ctx.fill();
    ctx.fillStyle = c.color; roundRect(ctx, cx - 16, cy - 11, 13, 24, 4); ctx.fill();
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(cx - 9.5, cy + 1, 4.5, 0, Math.PI * 2); ctx.fill();
  },
  longbow(ctx, cx, cy, c) { // hood + tall bow arc + quiver
    cloak(ctx, cx, cy, 15, 21, c.color, c.dark);
    ctx.fillStyle = c.dark; ctx.beginPath(); ctx.moveTo(cx, cy - 36); ctx.lineTo(cx - 11, cy - 16); ctx.lineTo(cx + 11, cy - 16); ctx.closePath(); ctx.fill();
    head(ctx, cx, cy - 19, 7.5);
    ctx.strokeStyle = '#a06a30'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx + 12, cy - 8, 23, -Math.PI * 0.62, Math.PI * 0.62); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx + 13 + 21 * Math.cos(-Math.PI * 0.62), cy - 8 + 21 * Math.sin(-Math.PI * 0.62));
    ctx.lineTo(cx + 13 + 21 * Math.cos(Math.PI * 0.62), cy - 8 + 21 * Math.sin(Math.PI * 0.62)); ctx.stroke();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 6, cy - 10); ctx.lineTo(cx + 26, cy - 10); ctx.stroke();
    ctx.fillStyle = '#6e4a22'; ctx.fillRect(cx - 15, cy - 18, 6, 16);
  },
  pyre(ctx, cx, cy, c, time) { // pointed hat + flame orb staff
    cloak(ctx, cx, cy, 14, 20, c.color, c.dark);
    head(ctx, cx, cy - 18, 7.5);
    ctx.fillStyle = c.dark;
    ctx.beginPath(); ctx.moveTo(cx + 3, cy - 44); ctx.lineTo(cx - 12, cy - 22); ctx.lineTo(cx + 13, cy - 22); ctx.closePath(); ctx.fill();
    ctx.fillRect(cx - 14, cy - 24, 28, 4);
    ctx.strokeStyle = '#5c3a1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 16, cy + 16); ctx.lineTo(cx + 18, cy - 24); ctx.stroke();
    const fl = 1 + Math.sin(time * 8) * 0.18;
    ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(cx + 18, cy - 31, 8 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.arc(cx + 18, cy - 31, 4.2 * fl, 0, Math.PI * 2); ctx.fill();
  },
  scout(ctx, cx, cy, c) { // low crouch, hood, twin daggers, scarf
    cloak(ctx, cx, cy + 4, 16, 14, c.color, c.dark);
    ctx.fillStyle = c.dark; ctx.beginPath(); ctx.moveTo(cx, cy - 26); ctx.lineTo(cx - 10, cy - 8); ctx.lineTo(cx + 10, cy - 8); ctx.closePath(); ctx.fill();
    head(ctx, cx, cy - 12, 7);
    ctx.fillStyle = '#ffdf4d'; ctx.fillRect(cx - 9, cy - 6, 18, 4);
    ctx.strokeStyle = '#eef2f5'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - 14, cy + 8); ctx.lineTo(cx - 22, cy - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 14, cy + 8); ctx.lineTo(cx + 22, cy - 2); ctx.stroke();
  },
  mender(ctx, cx, cy, c, time) { // lantern staff + white-gold robe + halo ring
    cloak(ctx, cx, cy, 14, 21, c.color, c.dark);
    head(ctx, cx, cy - 19, 7.5);
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cx, cy - 31, 9, 3.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8a683f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 15, cy + 16); ctx.lineTo(cx + 15, cy - 26); ctx.stroke();
    const glow = 0.8 + Math.sin(time * 3.2) * 0.2;
    ctx.fillStyle = `rgba(255,196,80,${glow})`; roundRect(ctx, cx + 8, cy - 38, 14, 15, 3); ctx.fill();
    ctx.fillStyle = '#fff7dd'; ctx.fillRect(cx + 12, cy - 34, 6, 7);
    ctx.fillStyle = c.dark; ctx.fillRect(cx - 2, cy - 8, 4, 12); ctx.fillRect(cx - 6, cy - 4, 12, 4);
  },
  husk(ctx, cx, cy, c) { // hunched ash wraith, long claws, hollow eyes
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.moveTo(cx - 4, cy - 26); ctx.quadraticCurveTo(cx + 16, cy - 18, cx + 13, cy + 14);
    ctx.lineTo(cx + 4, cy + 10); ctx.lineTo(cx - 2, cy + 16); ctx.lineTo(cx - 9, cy + 10); ctx.lineTo(cx - 15, cy + 15);
    ctx.quadraticCurveTo(cx - 17, cy - 12, cx - 4, cy - 26); ctx.fill();
    ctx.fillStyle = '#2c2447'; ctx.beginPath(); ctx.arc(cx - 3, cy - 18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9b8ff'; ctx.fillRect(cx - 7, cy - 20, 3, 3); ctx.fillRect(cx, cy - 20, 3, 3);
    ctx.strokeStyle = '#e6defc'; ctx.lineWidth = 2.5;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx + s * 14, cy + 2 + i * 3); ctx.lineTo(cx + s * (21 + i * 2), cy + 8 + i * 3); ctx.stroke();
    }
  },
  stinger(ctx, cx, cy, c, time) { // winged insect, striped abdomen, sting tail
    const flap = Math.sin(time * 22) * 6;
    ctx.fillStyle = 'rgba(220,245,255,.65)';
    ctx.beginPath(); ctx.ellipse(cx - 15, cy - 20 - flap * 0.4, 14, 5.5, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 15, cy - 20 + flap * 0.4, 14, 5.5, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.ellipse(cx, cy - 4, 11, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.fillRect(cx - 10, cy - 12, 20, 4); ctx.fillRect(cx - 11, cy - 3, 22, 4); ctx.fillRect(cx - 9, cy + 6, 18, 4);
    ctx.beginPath(); ctx.moveTo(cx - 4, cy + 12); ctx.lineTo(cx, cy + 26); ctx.lineTo(cx + 4, cy + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1d2608'; ctx.beginPath(); ctx.arc(cx, cy - 22, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5a5a'; ctx.fillRect(cx - 5, cy - 24, 3.5, 3.5); ctx.fillRect(cx + 2, cy - 24, 3.5, 3.5);
  },
  brute(ctx, cx, cy, c) { // huge shoulders, horns, iron maul
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.moveTo(cx - 21, cy + 16); ctx.lineTo(cx - 19, cy - 14); ctx.quadraticCurveTo(cx, cy - 26, cx + 19, cy - 14);
    ctx.lineTo(cx + 21, cy + 16); ctx.lineTo(cx + 8, cy + 12); ctx.lineTo(cx, cy + 17); ctx.lineTo(cx - 8, cy + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.dark; ctx.fillRect(cx - 19, cy + 2, 38, 6);
    ctx.fillStyle = '#3d1420'; ctx.beginPath(); ctx.arc(cx, cy - 16, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 8, cy - 22); ctx.quadraticCurveTo(cx - 19, cy - 26, cx - 20, cy - 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 8, cy - 22); ctx.quadraticCurveTo(cx + 19, cy - 26, cx + 20, cy - 36); ctx.stroke();
    ctx.fillStyle = '#ffb3ba'; ctx.fillRect(cx - 6, cy - 18, 4, 3.5); ctx.fillRect(cx + 2.5, cy - 18, 4, 3.5);
    ctx.strokeStyle = '#5c3a1a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx + 18, cy + 14); ctx.lineTo(cx + 26, cy - 16); ctx.stroke();
    ctx.fillStyle = '#9aa7b1'; roundRect(ctx, cx + 17, cy - 30, 19, 15, 3); ctx.fill();
  },
  hexer(ctx, cx, cy, c, time) { // tall crooked hat, orb staff, tattered violet robe
    cloak(ctx, cx, cy, 14, 21, c.color, c.dark);
    ctx.fillStyle = '#2c1038'; ctx.beginPath(); ctx.arc(cx, cy - 18, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e38bff'; ctx.fillRect(cx - 4.5, cy - 20, 3, 3); ctx.fillRect(cx + 2, cy - 20, 3, 3);
    ctx.fillStyle = c.dark;
    ctx.beginPath(); ctx.moveTo(cx + 6, cy - 48); ctx.quadraticCurveTo(cx - 2, cy - 34, cx - 11, cy - 23);
    ctx.lineTo(cx + 12, cy - 23); ctx.quadraticCurveTo(cx + 8, cy - 36, cx + 6, cy - 48); ctx.fill();
    ctx.fillRect(cx - 14, cy - 25, 28, 4);
    ctx.strokeStyle = '#3a1c4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 16, cy + 16); ctx.lineTo(cx - 18, cy - 22); ctx.stroke();
    const pulse = 1 + Math.sin(time * 5) * 0.15;
    ctx.fillStyle = '#c45ae3'; ctx.beginPath(); ctx.arc(cx - 18, cy - 29, 7 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3d1ff'; ctx.beginPath(); ctx.arc(cx - 18, cy - 29, 3 * pulse, 0, Math.PI * 2); ctx.fill();
  },
};
export function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `bold ${f.size || 24}px system-ui`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,8,6,.9)';
    ctx.strokeText(f.text, f.px, f.py);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.px, f.py);
  }
  ctx.globalAlpha = 1;
}
export function drawEmberParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.fillStyle = `rgba(255,${150 + Math.round(p.glow * 80)},60,${0.25 + p.glow * 0.5})`;
    ctx.beginPath(); ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2); ctx.fill();
  }
}
