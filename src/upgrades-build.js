// Upgrades that grow your Minions and Tower builds (see families.js). `max` = levels per run.
const hasMinions = g => g.knights || g.elves || g.dragons || g.twin || g.fairy;   // only offered once you own a minion
export const BUILD = [
  { icon: '🎖', name: 'Minion Training', desc: 'Your minions (knights, elves, dragons, twin) hit 20% harder per level', max: 3, needs: hasMinions, apply: g => (g.minTrain = (g.minTrain || 0) + 1) },
  { icon: '🚩', name: 'Battle Banner', desc: 'Your minions attack 15% faster per level', max: 3, needs: hasMinions, apply: g => (g.banner = (g.banner || 0) + 1) },
  { icon: '🧚', name: 'Healing Fairy', desc: 'A fairy heals the tower for 1% / 2% / 3% of its health every 5 seconds', max: 3, apply: g => (g.fairy = (g.fairy || 0) + 1) },
  { icon: '🪨', name: 'Stone Skin', desc: 'The tower takes 10% less damage per level', max: 3, apply: g => (g.skin = (g.skin || 1) * 0.9) },
  { icon: '🌅', name: 'Fresh Start', desc: 'At the start of every wave the tower heals 10% / 20% / 30% of its health', max: 3, apply: g => (g.fresh = (g.fresh || 0) + 1) },
  { icon: '🔰', name: 'Iron Shield', desc: 'A shield soaks up damage (5% of max health per level). It comes back every 15 seconds', max: 3, apply: g => (g.iron = (g.iron || 0) + 1) },
  { icon: '💢', name: 'Last Stand', desc: 'When the tower is below 30% health, your arrows and spells deal 50% more damage', max: 1, apply: g => (g.lastStand = true) },
];
