import { game } from './game.js';
// Damage meter: how much damage each source has really dealt this run (a page reload starts a new run).
// Sources are keyed by id; `power` is the upgrade/legendary name it belongs to (for the level-up cards).
export const SOURCES = {
  arrow:   { icon: '🏹', name: 'Arrows' },
  crit:    { icon: '💥', name: 'Critical Strikes', power: 'Critical Strikes', note: 'bonus damage on top of arrows' },
  twin:    { icon: '🧙', name: 'Twin Sorcerer', power: 'Twin Sorcerer' },
  tesla:   { icon: '🌩', name: 'Tesla Coil', power: 'Tesla Coil' },
  storm:   { icon: '⛈', name: 'Arcane Storm', power: 'Arcane Storm' },
  burn:    { icon: '🔥', name: 'Fire (burn)', power: 'Fire Arrows' },
  phoenix: { icon: '🐦‍🔥', name: 'Phoenix Heart', power: 'Phoenix Heart' },
  knights: { icon: '👻', name: 'Shadow Knights', power: 'Shadow Knights' },
  ballista:{ icon: '🏰', name: 'Ballista', power: 'Ballista' },
  ricochet:{ icon: '🌀', name: 'Ricochet', power: 'Ricochet' },
  poison:  { icon: '☠', name: 'Poison', power: 'Poison Tips' },
  dragon:  { icon: '🐉', name: 'Dragon', power: 'Baby Dragon' },
  spikes:  { icon: '🔱', name: 'Spikes', power: 'Spike Wall' },
  thorns:  { icon: '🌵', name: 'Thorns', power: 'Thorns' },
  meteor:  { icon: '☄', name: 'Meteor Strike' },
};
export const stats = { total: 0, biggest: { src: '', dmg: 0 }, by: {}, waves: {} };

export function record(src, dmg, killed) {
  if (!src || !(dmg > 0)) return;
  // Meteor Strike is a one-off purchase, not a tower power: it stays out of the total, the shares and the lists
  if (src === 'meteor') { const m = stats.by.meteor || (stats.by.meteor = { dmg: 0, kills: 0, big: 0, first: game.wave || 1 }); m.dmg += dmg; return; }
  const s = stats.by[src] || (stats.by[src] = { dmg: 0, kills: 0, big: 0, first: game.wave || 1 });
  s.dmg += dmg; stats.total += dmg;
  if (killed) s.kills++;
  if (dmg > s.big) s.big = dmg;
  if (dmg > stats.biggest.dmg) stats.biggest = { src, dmg };
}
export const fmt = n => n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(Math.round(n));
export const share = d => stats.total ? Math.round(d / stats.total * 1000) / 10 : 0;
export const rows = () => Object.entries(stats.by).filter(([id]) => id !== 'meteor').map(([id, s]) => ({ id, ...SOURCES[id], ...s })).sort((a, b) => b.dmg - a.dmg);
