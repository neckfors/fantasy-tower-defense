import { game } from './game.js';
import { load, save } from './modes.js';
import { SHOP, forgeSpent } from './shop.js';

// "Start a new dynasty": resets the Shop and story, pays Crowns (1 per 10 waves reached, +2 for the story)
// and gives every emeralds spent in the Shop back. Save keys in 'ftd-save': crowns, dynEndless (best Endless wave
// since the last reset), storyDone (story finished since the last reset).
export const UNLOCK_WAVE = 20;
const WAVES_PER_CROWN = 10, STORY_CROWNS = 2;

// what each of the first ten Crowns unlocks; every Crown after that gives +5% damage and +5% emeralds
export const REWARDS = [
  'Start each run with 100 coins',
  '15% more emeralds',
  '1 extra reroll in each run',
  'Pick a free upgrade when a run starts',
  'The Armoury is 15% cheaper',
  '15% more damage',
  '25% more tower health',
  'Choose from 4 cards at level-up',
  'A fallen tower rises once per run (25% health)',
  'Your first legendary comes at level 5',
];

export const crowns = () => load().crowns || 0;
// best Endless wave in this dynasty (resets with it); called as each wave starts
const dynEndless = () => load().dynEndless || 0;
export function recordDynastyWave() { if (game.mode === 'endless' && game.wave > dynEndless()) save({ dynEndless: game.wave }); }

// at the start of a run, after the Shop bonuses (not for the next story chapter: it is the same run)
export function applyCrowns() {
  const n = crowns(), has = k => n >= k, extra = Math.max(0, n - REWARDS.length);
  if (has(1)) game.coins = 100;
  game.gemMul = 1 + (has(2) ? 0.15 : 0) + 0.05 * extra;
  game.runReroll = has(3) ? 1 : 0;
  game.armouryMul = has(5) ? 0.85 : 1;
  game.dmg *= (has(6) ? 1.15 : 1) * (1 + 0.05 * extra);
  if (has(7)) { game.maxHp = Math.round(game.maxHp * 1.25); game.towerHp = game.maxHp; }
  game.extraCard = has(8) ? 1 : 0;
  game.rise = has(9);
  game.earlyLegend = has(10);
  if (has(4)) game.freePick = game.leveling = true;
}

const spentInShop = () => {
  const owned = load().shop || {};
  let sum = forgeSpent();
  for (const it of SHOP) for (let l = 0; l < (owned[it.id] || 0); l++) sum += Math.round(it.base * (1 + l * 1.2));
  return sum;
};

// what a reset would give right now: 1 Crown per story chapter cleared, +2 for the whole story,
// and 1 per 10 waves of Endless
export function offer() {
  const s = load(), spent = spentInShop();
  // chapters and the story only pay once, across all dynasties: you need a chapter further than ever before for a new Crown
  const cleared = Math.min(Math.max((s.unlocked || 1) - 1, 0), 5), paid = s.paidChapters || 0;
  const chapters = Math.max(0, cleared - paid), story = s.storyDone && !s.storyPaid ? STORY_CROWNS : 0;
  const endlessWave = dynEndless(), endlessBlocks = Math.floor(endlessWave / WAVES_PER_CROWN), paidEndless = s.paidEndless || 0;
  const endlessCrowns = Math.max(0, endlessBlocks - paidEndless);   // also only pays beyond your best ever
  const reached = cleared >= 2 || endlessWave >= UNLOCK_WAVE, total = chapters + story + endlessCrowns;
  return {
    // a new dynasty is only offered when it pays at least 1 Crown
    reached, unlocked: reached && total > 0,
    goal: `Go further than ever before to win Crowns: clear chapter ${paid + 1} in Story, or reach wave ${(paidEndless + 1) * WAVES_PER_CROWN} in Endless.`,
    unspent: s.emeralds || 0, spent, chapters, cleared, paid, story, endlessWave, endlessCrowns, endlessBlocks, paidEndless,
    total, have: s.crowns || 0,
    shopLevels: Object.values(s.shop || {}).reduce((a, b) => a + b, 0), chapter: Math.min(s.unlocked || 1, 5),
  };
}

function startDynasty() {
  const o = offer();
  if (!o.unlocked) return;
  const s = load();
  save({ crowns: o.have + o.total, emeralds: o.unspent + o.spent, shop: {}, unlocked: 1, chLevel: {}, dynEndless: 0, storyDone: false,
    paidChapters: Math.max(o.paid, o.cleared), paidEndless: Math.max(o.paidEndless, o.endlessBlocks), storyPaid: !!(s.storyPaid || s.storyDone) });
  location.reload();
}

// ---- menu card and the confirm screen ----
const $ = id => document.getElementById(id);

export function refreshDynastyMenu() {
  const o = offer(), n = o.have;
  $('m-crowns').textContent = n ? `👑 ${n} Crown${n > 1 ? 's' : ''}` : '';
  $('m-dyn').classList.toggle('ready', o.unlocked);
  $('m-dyn').classList.toggle('locked', !o.unlocked);
  $('m-dyn').querySelector('.ic').textContent = o.unlocked ? '👑' : '🔒';
  $('m-dyn-what').textContent = o.unlocked ? 'Start over for permanent Crowns' : o.reached ? 'No new Crowns yet: go further than before' : 'Finish chapter 2 (or Endless wave 20)';
  $('m-dyn-state').textContent = o.unlocked ? `+${o.total} Crowns ready` : o.cleared ? `${o.cleared} chapter${o.cleared > 1 ? 's' : ''} cleared` : '';
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function render() {
  const o = offer(), after = o.have + (o.unlocked ? o.total : 0);
  $('dyntitle').textContent = o.unlocked ? 'Start a new dynasty?' : 'New Dynasty';
  $('dynsub').textContent = o.unlocked
    ? 'Play the whole game again from the start, and win 👑 Crowns. Crowns make you stronger in every game after that, forever!'
    : o.reached ? `You have no new Crowns to win right now. ${o.goal}`
    : `Finish chapter 2 in Story, or reach wave 20 in Endless, to unlock this. ${o.cleared ? `Chapters cleared: ${o.cleared}.` : ''}`;
  $('dynboxes').hidden = !o.unlocked;
  $('dynboxes').innerHTML = `
    <div class="dynbox lose"><b>You start over</b><span>🛒 Shop upgrades reset (${o.shopLevels})</span><span>🗺 Story goes back to chapter 1</span></div>
    <div class="dynbox gain"><b>You win ${plural(o.total, 'Crown')}!</b><span>⚔ ${o.chapters} for new chapters (you have been paid for ${o.paid} so far)</span>${o.story ? `<span>🏆 ${o.story} for finishing the story</span>` : ''}<span>∞ ${o.endlessCrowns} for Endless (best wave ${o.endlessWave}, paid up to wave ${o.paidEndless * WAVES_PER_CROWN})</span>
      <small>Every Crown is paid only once, ever: each Story chapter 1, finishing all 5 chapters +2, and every 10 Endless waves 1. To win more, you must get further than ever before.</small></div>
    <div class="dynbox keep"><b>You keep</b><span>👑 All your Crowns</span><span>💎 All your emeralds (${o.unspent + o.spent}, Shop ones given back)</span><span>∞ Your best Endless wave</span><span>🔊 Your settings</span></div>`;
  $('dynlist').innerHTML = REWARDS.map((text, i) => {
    const n = i + 1, cls = n <= o.have ? 'have' : n <= after ? 'new' : '';
    return `<li class="${cls}"><b>👑 ${n}</b><span>${text}</span><em>${cls === 'have' ? '✔ Yours' : cls === 'new' ? 'New!' : ''}</em></li>`;
  }).join('') + `<li class="${after > REWARDS.length ? 'new' : ''}"><b>👑 11+</b><span>Each: 5% more damage and emeralds</span><em></em></li>`;
  $('dynhold').hidden = $('dynnote').hidden = !o.unlocked;
  $('dynback').firstElementChild.textContent = o.unlocked ? 'No, go back' : 'Back';
}

// opened from the main menu or from the game-over screen; "go back" returns to where you came from
let backTo = 'menu';
export function openDynasty(from) { backTo = from; render(); $(from).hidden = true; $('dynasty').hidden = false; }

export function initDynastyMenu(click) {
  refreshDynastyMenu();
  $('m-dyn').onclick = () => { click(); openDynasty('menu'); };
  $('dynback').onclick = () => { click(); $('dynasty').hidden = true; $(backTo).hidden = false; };

  // hold for 2 seconds, so a stray tap can't wipe anything
  const btn = $('dynhold');
  let timer = 0;
  const start = () => { if (!timer) { btn.classList.add('holding'); timer = setTimeout(startDynasty, 2000); } };
  const stop = () => { clearTimeout(timer); timer = 0; btn.classList.remove('holding'); };
  btn.onpointerdown = e => { if (e.button === 0) start(); };
  btn.onpointerup = btn.onpointerleave = btn.onpointercancel = btn.onblur = stop;
  btn.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); } };
  btn.onkeyup = stop;
  btn.oncontextmenu = e => e.preventDefault();       // a long press on touch screens would open a menu

  // full reset: erases every save (Crowns, Shop, emeralds, story, records); only sound and display settings stay
  const rb = $('m-reset');
  let rt = 0;
  const rstop = () => { clearTimeout(rt); rt = 0; rb.classList.remove('holding'); };
  rb.onpointerdown = e => { if (e.button === 0 && !rt) { rb.classList.add('holding'); rt = setTimeout(() => { try { localStorage.removeItem('ftd-save'); } catch {} location.reload(); }, 3000); } };
  rb.onpointerup = rb.onpointerleave = rb.onpointercancel = rb.onblur = rstop;
  rb.oncontextmenu = e => e.preventDefault();
}
