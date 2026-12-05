import { game, dmgNow } from './game.js';
import { sfx } from './audio.js';
import { enemies, isAlive, damageEnemy } from './enemies.js';
import { stats, fmt } from './stats.js';
import { castFx, meteor, shake } from './fx.js';
import { compactToggle } from './compact.js';

// In-run Armoury: spend coins (run-only) on consumables and timed buffs. These are different
// from the level-up upgrades, which are permanent for the run.
const inRange = e => isAlive(e) && Math.hypot(e.obj.position.x, e.obj.position.z) <= game.range;
const ITEMS = [
  { icon: '🔧', name: 'Repair Tower', desc: 'Heals your tower for half of its health', short: 'Heals half your HP', base: 50, use: g => (g.towerHp = Math.min(g.maxHp, g.towerHp + g.maxHp * 0.5)) },
  { icon: '📯', name: 'Rally Cry', desc: 'Your tower deals 50% more damage for 30 seconds. Buying it again adds 30 more seconds.', short: '+50% damage, 30s', base: 70, timer: 'rallyT', use: g => (g.rallyT = (g.rallyT || 0) + 30) },
  { icon: '🔥', name: 'Rapid Fire', desc: 'Your tower shoots twice as fast for 30 seconds. Buying it again adds 30 more seconds.', short: 'Shoot 2× as fast, 30s', base: 70, timer: 'rapidT', use: g => (g.rapidT = (g.rapidT || 0) + 30) },
  { icon: '☄', name: 'Meteor Strike', desc: 'A meteor falls on every enemy in range. Each one hits for 5 times your normal arrow damage.', short: 'Hits all enemies in range', base: 90, can: () => enemies.some(inRange),
    use: g => enemies.filter(inRange).forEach(e => meteor(e, Math.random() * 0.6, () => { damageEnemy(e, dmgNow() * 5, false, 'heavy', 'meteor'); sfx('boom'); shake(0.35); })) },
  { icon: '❄', name: 'Frost Nova', desc: 'All enemies move 60% slower for 8 seconds. Buying it again adds 8 more seconds.', short: 'Slows all enemies, 8s', base: 60, timer: 'frostT', use: g => (g.frostT = (g.frostT || 0) + 8) },
  { icon: '🧱', name: 'Barricade', desc: 'A shield that blocks the next 200 damage', short: 'Shield: blocks 200 damage', base: 80, use: g => (g.shield = (g.shield || 0) + 200) },
].map(it => ({ ...it, count: 0 }));
const cost = it => Math.round(it.base * (1 + 0.25 * it.count) * (game.armouryMul || 1));

const side = document.createElement('div');
side.id = 'side';
side.innerHTML = '<h3>Armoury <span id="sidecoins"></span></h3>';
compactToggle(side, side.firstChild, 'ftd-small-armoury');
const btns = ITEMS.map((it, i) => {
  const b = document.createElement('button');
  b.innerHTML = `<span><small>${i + 1}</small>${it.icon} ${it.name}<i>${it.short}</i></span><b></b>`;
  b.title = it.desc;
  b.onclick = () => buy(it);
  side.appendChild(b);
  return b;
});
const xp = document.getElementById('xp');   // level bar lives under the Armoury
if (xp) side.appendChild(xp);
document.body.appendChild(side);

const canBuy = () => !(game.briefing || game.leveling || game.over || game.menu || game.cleared || game.paused || game.cine);
function buy(it) {
  if (!canBuy() || (game.coins || 0) < cost(it) || (it.can && !it.can())) return;
  game.coins -= cost(it); it.count++;
  it.use(game);
  castFx(it.name);
  sfx(SND[it.name] || 'levelup');
}
const SND = { 'Repair Tower': 'heal', 'Rally Cry': 'horn', 'Rapid Fire': 'rapid', 'Meteor Strike': 'meteor', 'Frost Nova': 'frost', 'Barricade': 'shield' };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const i = +e.key - 1;
  if (ITEMS[i]) buy(ITEMS[i]);
});

export function resetArmoury() { ITEMS.forEach(it => (it.count = 0)); }

let last = '';
export function updateSidebar() {
  // redraw only when something on it changed
  const state = [game.menu, game.over, canBuy(), game.coins, Math.round((stats.by.meteor?.dmg || 0) / 50), ...ITEMS.map(it => `${it.count}:${it.timer ? Math.ceil(game[it.timer] || 0) : ''}`)].join();
  if (state === last) return;
  last = state;
  side.style.display = game.menu || game.over ? 'none' : '';
  document.getElementById('sidecoins').textContent = `🪙 ${game.coins || 0}`;
  ITEMS.forEach((it, i) => {
    const t = it.timer && game[it.timer] > 0 ? ` ${Math.ceil(game[it.timer])}s` : '';
    btns[i].lastChild.textContent = t || `🪙 ${cost(it)}`;
    const dealt = it.name === 'Meteor Strike' && stats.by.meteor ? `Dealt ${fmt(stats.by.meteor.dmg)} so far` : it.short;
    btns[i].querySelector('i').textContent = dealt;
    btns[i].classList.toggle('active', !!t);
    btns[i].disabled = !canBuy() || (game.coins || 0) < cost(it);
  });
}
