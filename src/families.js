import { game } from './game.js';

// Builds: every upgrade belongs to a family. Owning 5 / 10 / 15 upgrades (levels count) of one family unlocks a bonus.
// Reaching the top level of one upgrade gives a "max level bonus" on top (MASTERY).
export const FAMILIES = {
  sor: { icon: '🧙', name: 'Sorcerer', bonus: ['+10% sorcerer damage', '+20% sorcerer damage', '+30% sorcerer damage'] },
  min: { icon: '🐉', name: 'Minions', bonus: ['+20% minion damage', '+40% minion damage', '+60% minion damage'] },
  tow: { icon: '🏰', name: 'Tower', bonus: ['+15% health and thorns damage', '+30% health and thorns damage', '+45% health and thorns damage'] },
};
export const MILESTONES = [5, 10, 15];
const LISTS = {
  sor: ['Sharper Arrows', 'Quick Draw', 'Eagle Eye', 'Critical Strikes', 'Ricochet', 'Sniper Shot', 'Frost Arrows', 'Fire Arrows', 'Poison Tips', 'Volley', 'Last Stand'],
  min: ['Baby Dragon', 'Shadow Knights', 'Elf Archer', 'Minion Training', 'Battle Banner', 'Healing Fairy'],
  tow: ['Reinforced Walls', 'Mending Stones', 'Thorns', 'Spike Wall', 'Moat', 'Blizzard', 'Stone Skin', 'Fresh Start', 'Iron Shield', 'Tesla Coil', 'Ballista'],
};
const FAM = {};
for (const id in LISTS) for (const n of LISTS[id]) FAM[n] = id;
export const famOf = name => FAM[name];

// upgrades you own in a family (each level counts; the Twin Sorcerer counts as a Minions power)
export const famCount = id => LISTS[id].reduce((s, n) => s + (game.picks[n] || 0), 0) + (id === 'min' && game.twin ? 1 : 0);
export const famTier = id => MILESTONES.filter(m => famCount(id) >= m).length;
export const nextMilestone = id => MILESTONES.find(m => famCount(id) < m) || 0;

// multipliers used by the rest of the game
export const sorMul = () => (1 + 0.1 * (game.famT?.sor || 0)) * (game.lastStand && game.towerHp < game.maxHp * 0.3 ? 1.5 : 1);   // Last Stand is an arrow upgrade
export const towMul = () => 1 + 0.15 * (game.famT?.tow || 0);
export const minMul = () => (1 + 0.2 * (game.famT?.min || 0)) * (1 + 0.2 * (game.minTrain || 0));
export const minSpeed = () => 1 + 0.15 * (game.banner || 0);
export const mastered = name => !!game.master?.[name];

// the extra bonus for reaching the top level of one upgrade: text, and an optional immediate effect
export const MASTERY = {
  'Eagle Eye': { text: '+10% more range and damage', apply: g => { g.range = Math.min(33, g.range * 1.1); g.dmg *= 1.1; } },
  'Critical Strikes': { text: '+10% more crit chance', apply: g => (g.crit = (g.crit || 0) + 0.1) },
  'Quick Learner': { text: 'another +25% XP', apply: g => (g.xpMul = (g.xpMul || 1) * 1.25) },
  'Lucky Charm': { text: 'another +10% double-XP chance', apply: g => (g.lucky = (g.lucky || 0) + 0.1) },
  'Reroll': { text: '+1 more reroll', apply: g => (g.rerolls = (g.rerolls || 0) + 1) },
  'Wise Tower': { text: '+1 more choice on your first level-up each wave', apply: g => (g.wise = (g.wise || 0) + 1) },
  'Fire Arrows': { text: 'fire burns 50% harder' },
  'Poison Tips': { text: 'poison stacks up to 8 times' },
  'Ricochet': { text: 'arrows bounce 1 more time' },
  'Sniper Shot': { text: 'a sniper shot every 3rd shot' },
  'Tesla Coil': { text: 'lightning chains to 1 more enemy' },
  'Ballista': { text: 'fires 30% faster' },
  'Frost Arrows': { text: '10% more slow' },
  'Blizzard': { text: '10% more slow' },
  'Moat': { text: '10% more slow' },
  'Spike Wall': { text: 'spikes hit twice as often' },
  'Thorns': { text: 'reflects 50% more damage' },
  'Shadow Knights': { text: 'knights hit 50% harder' },
  'Elf Archer': { text: 'elves hit 50% harder' },
  'Baby Dragon': { text: 'dragon fire hits 50% harder' },
  'Minion Training': { text: 'minions also attack 10% faster', apply: g => (g.banner = (g.banner || 0) + 0.67) },
  'Battle Banner': { text: 'minions hit 15% harder', apply: g => (g.minTrain = (g.minTrain || 0) + 0.75) },
  'Healing Fairy': { text: 'heals every 3 s instead of 5 s' },
  'Stone Skin': { text: 'another 10% less damage taken', apply: g => (g.skin = (g.skin || 1) * 0.9) },
  'Fresh Start': { text: 'heals another 10% each wave' },
  'Iron Shield': { text: 'comes back every 8 s' },
};

const bonusLine = (id, t) => `${FAMILIES[id].icon} ${FAMILIES[id].name} ${[5, 10, 15][t - 1]}: ${FAMILIES[id].bonus[t - 1]}!`;
export const famLine = id => {
  const c = famCount(id), nx = nextMilestone(id);
  const f = FAMILIES[id], left = nx - c;
  return !nx ? `${f.icon} All ${f.name} bonuses unlocked!`
    : left === 1 ? `${f.icon} This card unlocks a bonus: ${f.bonus[famTier(id)]}!`
    : `${f.icon} Pick ${left} more ${f.name} upgrades for ${f.bonus[famTier(id)]}`;
};

// call after an upgrade was picked: updates bonuses and returns messages to show
export function onPick(up) {
  const msgs = [];
  game.master ||= {};
  const own = game.picks[up.name] || 0;
  if (up.max > 1 && own >= up.max && MASTERY[up.name] && !game.master[up.name]) {
    game.master[up.name] = true;
    MASTERY[up.name].apply?.(game);
    msgs.push(`⭐ ${up.name} maxed: ${MASTERY[up.name].text}!`);
  }
  refreshFamilies(msgs);
  return msgs;
}

// recompute family tiers (also used when the Twin Sorcerer is chosen); changes max HP when the Tower tier changes
export function refreshFamilies(msgs = []) {
  const old = game.famT || { sor: 0, min: 0, tow: 0 }, now = {};
  for (const id in FAMILIES) { now[id] = famTier(id); if (now[id] > old[id]) msgs.push(bonusLine(id, now[id])); }
  if (now.tow !== old.tow) {
    const f = (1 + 0.15 * now.tow) / (1 + 0.15 * old.tow), add = Math.round(game.maxHp * f) - game.maxHp;
    game.maxHp += add; game.towerHp += add;
  }
  game.famT = now;
  return msgs;
}
