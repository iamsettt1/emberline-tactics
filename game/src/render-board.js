// render-board.js — the ember terraces themselves: tiles, terrain art, move/attack overlays.
import { terrainCharAt } from './terrain.js';
export const LAYOUT = { W: 1280, H: 800, boardX: 16, boardY: 146, tile: 62, cols: 12, rows: 9, panelX: 776, panelW: 488 };
export const tileCenter = (x, y) => ({ px: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2, py: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2 });
export function tileAtPixel(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  return (x >= 0 && x < LAYOUT.cols && y >= 0 && y < LAYOUT.rows) ? { x, y } : null;
}
const TILE_FILL = { '.': '#3d4a3a', 'R': '#5c5340', 'F': '#274434', 'H': '#6b5636', '~': '#1d4e5e', '=': '#7a5c38', 'S': '#4a5a48', 'V': '#4a2c28' };
// Deterministic per-tile jitter so the board looks hand-placed, never random per frame.
const jitter = (x, y, n) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };

export function drawBoard(ctx, state) {
  const { boardX, boardY, tile } = LAYOUT;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#10151f';
  ctx.fillRect(boardX - 6, boardY - 6, tile * 12 + 12, tile * 9 + 12);
  ctx.restore();
  for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) drawTile(ctx, state, x, y);
  ctx.strokeStyle = 'rgba(255,214,150,.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(boardX - 6, boardY - 6, tile * 12 + 12, tile * 9 + 12);
}
function drawTile(ctx, state, x, y) {
  const { boardX, boardY, tile } = LAYOUT;
  const px = boardX + x * tile, py = boardY + y * tile;
  const ch = terrainCharAt(state.map, x, y);
  ctx.fillStyle = TILE_FILL[ch] || TILE_FILL['.'];
  ctx.fillRect(px, py, tile, tile);
  if ((x + y) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.045)'; ctx.fillRect(px, py, tile, tile); }
  // Terrace contour lines + scattered pebbles/grass tufts.
  ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(px, py + tile - 7 - jitter(x, y, 1) * 6); ctx.lineTo(px + tile, py + tile - 7 - jitter(x, y, 2) * 6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,200,.14)';
  for (let i = 0; i < 3; i++) ctx.fillRect(px + 6 + jitter(x, y, i + 3) * 48, py + 6 + jitter(x, y, i + 6) * 48, 3, 2);
  if (ch === 'F') drawCinderwood(ctx, px, py, x, y, state.burning.has(x + ',' + y), state.time);
  else if (ch === 'H') drawHill(ctx, px, py);
  else if (ch === '~') drawWater(ctx, px, py, x, y, state.time);
  else if (ch === '=') drawBridge(ctx, px, py);
  else if (ch === 'S') drawShrine(ctx, px, py, state.time);
  else if (ch === 'V') drawVent(ctx, px, py, x, y, state.time);
  else if (ch === 'R') drawRoad(ctx, px, py);
  ctx.strokeStyle = 'rgba(10,14,20,.5)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
}
function drawCinderwood(ctx, px, py, x, y, burning, time) {
  const trees = [[16, 40, 15], [34, 30, 19], [48, 44, 13]];
  for (const [ox, oy, s] of trees) {
    ctx.fillStyle = '#4a3220'; ctx.fillRect(px + ox - 2, py + oy, 4, 10);
    ctx.fillStyle = burning ? '#a33d12' : '#1e5c3a';
    ctx.beginPath(); ctx.moveTo(px + ox, py + oy - s - 12); ctx.lineTo(px + ox - s * 0.62, py + oy + 2); ctx.lineTo(px + ox + s * 0.62, py + oy + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = burning ? '#ff8a3d' : '#2e7d4f';
    ctx.beginPath(); ctx.moveTo(px + ox, py + oy - s - 12); ctx.lineTo(px + ox - s * 0.34, py + oy - 2); ctx.lineTo(px + ox + s * 0.34, py + oy - 2); ctx.closePath(); ctx.fill();
  }
  if (burning) {
    ctx.fillStyle = 'rgba(255,120,40,.85)';
    for (let i = 0; i < 4; i++) {
      const fx = px + 12 + i * 12, fh = 14 + Math.sin(time * 9 + x * 3 + i * 2) * 5;
      ctx.beginPath(); ctx.moveTo(fx - 5, py + 56); ctx.lineTo(fx, py + 56 - fh); ctx.lineTo(fx + 5, py + 56); ctx.closePath(); ctx.fill();
    }
  }
}
function drawHill(ctx, px, py) {
  ctx.fillStyle = '#7d683f';
  ctx.beginPath(); ctx.moveTo(px + 4, py + 54); ctx.lineTo(px + 31, py + 14); ctx.lineTo(px + 58, py + 54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#967d4a';
  ctx.beginPath(); ctx.moveTo(px + 16, py + 54); ctx.lineTo(px + 31, py + 26); ctx.lineTo(px + 46, py + 54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.moveTo(px + 25, py + 24); ctx.lineTo(px + 31, py + 14); ctx.lineTo(px + 37, py + 24); ctx.lineTo(px + 31, py + 28); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,15,.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px + 12, py + 46); ctx.lineTo(px + 50, py + 46); ctx.stroke();
}
function drawWater(ctx, px, py, x, y, time) {
  ctx.fillStyle = '#25657a'; ctx.fillRect(px, py + 4, 62, 54);
  ctx.strokeStyle = 'rgba(160,225,245,.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wy = py + 14 + i * 16, off = Math.sin(time * 1.6 + x + y * 2 + i) * 4;
    ctx.beginPath(); ctx.moveTo(px + 8 + off, wy); ctx.quadraticCurveTo(px + 20 + off, wy - 5, px + 32 + off, wy);
    ctx.quadraticCurveTo(px + 44 + off, wy + 5, px + 54 + off, wy); ctx.stroke();
  }
}
function drawBridge(ctx, px, py) {
  ctx.fillStyle = '#25657a'; ctx.fillRect(px, py, 62, 62);
  ctx.fillStyle = '#8a683f'; ctx.fillRect(px, py + 12, 62, 38);
  ctx.strokeStyle = 'rgba(50,32,12,.8)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(px + i * 15.5, py + 12); ctx.lineTo(px + i * 15.5, py + 50); ctx.stroke(); }
  ctx.fillStyle = '#6e522e'; ctx.fillRect(px, py + 8, 62, 5); ctx.fillRect(px, py + 49, 62, 5);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(px + 4, py + 6, 4, 8); ctx.fillRect(px + 54, py + 6, 4, 8);
}
function drawShrine(ctx, px, py, time) {
  ctx.strokeStyle = 'rgba(255,217,138,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px + 31, py + 33, 21, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5c4a2a'; ctx.fillRect(px + 24, py + 30, 14, 22);
  ctx.fillStyle = '#8a683f'; ctx.beginPath(); ctx.moveTo(px + 18, py + 31); ctx.lineTo(px + 31, py + 18); ctx.lineTo(px + 44, py + 31); ctx.closePath(); ctx.fill();
  const glow = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.fillStyle = `rgba(255,190,80,${glow})`;
  ctx.beginPath(); ctx.arc(px + 31, py + 40, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(px + 31, py + 40, 3, 0, Math.PI * 2); ctx.fill();
}
function drawVent(ctx, px, py, x, y, time) {
  ctx.fillStyle = '#3a2320'; ctx.beginPath(); ctx.ellipse(px + 31, py + 34, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
  const pulse = 0.65 + Math.sin(time * 4 + x * 2 + y) * 0.35;
  ctx.strokeStyle = `rgba(255,${Math.round(90 + pulse * 70)},30,${pulse})`; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px + 12, py + 40); ctx.lineTo(px + 26, py + 30); ctx.lineTo(px + 34, py + 40); ctx.lineTo(px + 50, py + 28); ctx.stroke();
  ctx.fillStyle = `rgba(255,140,40,${pulse})`;
  ctx.beginPath(); ctx.ellipse(px + 31, py + 34, 9, 5.5, 0, 0, Math.PI * 2); ctx.fill();
}
function drawRoad(ctx, px, py) {
  ctx.fillStyle = '#6b5f45'; ctx.fillRect(px, py + 20, 62, 22);
  ctx.fillStyle = 'rgba(255,230,170,.5)';
  for (let i = 0; i < 3; i++) ctx.fillRect(px + 6 + i * 20, py + 29, 10, 3);
}
// Blue move tiles, red attack ring, orange splash — translucent so the board stays readable.
export function drawOverlays(ctx, state, view) {
  const { boardX, boardY, tile } = LAYOUT;
  const paint = (tiles, fill, stroke) => {
    for (const t of tiles) {
      ctx.fillStyle = fill; ctx.fillRect(boardX + t.x * tile + 2, boardY + t.y * tile + 2, tile - 4, tile - 4);
      ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(boardX + t.x * tile + 2, boardY + t.y * tile + 2, tile - 4, tile - 4);
    }
  };
  if (view.attackTiles) paint(view.attackTiles, 'rgba(230,50,60,.30)', 'rgba(255,90,100,.85)');
  if (view.moveTiles) paint(view.moveTiles, 'rgba(60,140,255,.38)', 'rgba(130,200,255,.95)');
  if (view.splashTiles) paint(view.splashTiles, 'rgba(255,130,30,.48)', 'rgba(255,190,80,1)');
  if (view.path && view.path.length > 1) {
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.beginPath();
    view.path.forEach((p, i) => { const c = tileCenter(p.x, p.y); i ? ctx.lineTo(c.px, c.py) : ctx.moveTo(c.px, c.py); });
    ctx.stroke(); ctx.setLineDash([]);
    const end = tileCenter(view.path[view.path.length - 1].x, view.path[view.path.length - 1].y);
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(end.px, end.py, 6, 0, Math.PI * 2); ctx.fill();
  }
  const cur = state.hover || state.cursor;
  if (cur && state.phase !== 'over') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(boardX + cur.x * tile + 1.5, boardY + cur.y * tile + 1.5, tile - 3, tile - 3);
  }
}
