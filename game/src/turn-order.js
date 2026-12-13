// turn-order.js — interleaved initiative: fastest acts first, friend and foe woven together.
export function buildTurnQueue(units) {
  return units.filter(u => u.hp > 0)
    .slice()
    .sort((a, b) => (b.spd - a.spd) || (a.team === b.team ? a.id - b.id : a.team === 'player' ? -1 : 1))
    .map(u => u.id);
}
// The next `count` actors starting at queueIndex, wrapping into a fresh round's order for display.
export function upcomingActors(state, count) {
  const out = [];
  const alive = id => state.units.find(u => u.id === id && u.hp > 0);
  for (let i = state.queueIndex; i < state.queue.length && out.length < count; i++) {
    const u = alive(state.queue[i]); if (u) out.push(u);
  }
  if (out.length < count) {
    for (const id of buildTurnQueue(state.units)) {
      if (out.length >= count) break;
      const u = alive(id); if (u) out.push(u);
    }
  }
  return out;
}
