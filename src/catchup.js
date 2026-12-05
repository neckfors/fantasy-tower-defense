import { game, checkLevel } from './game.js';
import { load, save } from './modes.js';
import { sfx } from './audio.js';

// Catch-up: a story chapter picked from the menu (2-5) starts with the upgrades the tower would have had.
// Save key 'ftd-save': chLevel = { chapter: highest tower level when reaching it }.
const ESTIMATE = { 2: 13, 3: 19, 4: 25, 5: 30 };   // used until a level has been recorded (rough, from enemy XP per chapter)
const COINS_PER_CHAPTER = 150;

export function recordChapterLevel(ch) {
  const all = load().chLevel || {};
  if (game.level > (all[ch] || 0)) save({ chLevel: { ...all, [ch]: game.level } });
}
export function catchUpPlan(ch) {
  const known = (load().chLevel || {})[ch], level = known || ESTIMATE[ch];
  return { level, picks: level - 1, coins: COINS_PER_CHAPTER * (ch - 1), known: !!known };
}

const $ = id => document.getElementById(id);
// the battle stays frozen (game.briefing) while one of these screens is up
function screen(title, html, button, then) {
  game.briefing = true;
  $('catchtitle').textContent = title;
  $('catchtext').innerHTML = html;
  const b = $('catchbtn');
  b.firstElementChild.textContent = button;
  b.onclick = () => { sfx('click'); $('catch').hidden = true; game.briefing = false; then(); };
  $('catch').hidden = false;
}

export function startCatchUp(ch) {   // after the Shop and Crown bonuses
  const p = catchUpPlan(ch);
  game.coins += p.coins;
  game.catchTotal = p.picks;
  const skipped = ch === 2 ? 'chapter 1' : `chapters 1${ch === 3 ? ' and ' : ' to '}${ch - 1}`;
  screen(`Catching up to chapter ${ch}`,
    `<p>You skipped ${skipped}, so your tower gets what it missed:</p>
     <p class="gold">⬆ ${p.picks} free upgrades (tower level ${p.level}, including ${p.level >= 20 ? 'legendaries' : 'a legendary'})<br>🪙 ${p.coins} coins for the Armoury</p>
     <p class="dim">${p.known ? 'The level is the highest you have had when reaching this chapter.' : 'The level is an estimate until your own is saved.'}<br>No enemies attack while you choose.</p>`,
    'Choose my upgrades', () => { game.catchLeft = p.picks; checkLevel(); });
}

// called after every pick; shows the summary once the last catch-up upgrade is chosen
export function finishCatchUp(ui) {
  if (!game.catchTotal || game.leveling || game.catchLeft > 0) return;
  game.towerHp = game.maxHp;
  screen('Your tower is ready',
    `<p class="gold">Level ${game.level} · ${game.catchTotal} catch-up upgrades chosen · 🪙 ${game.coins} · full health</p>
     <p>Chapter ${game.chapter}, wave 1 of 10 starts when you press the button.</p>`,
    '⚔ Start the battle', () => { game.catchTotal = 0; ui.banner('The battle begins!'); });
}
