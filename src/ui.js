import { waveFx, levelFx } from './fx.js';
import { stats, SOURCES, rows, share, fmt } from './stats.js';
import { offer, openDynasty, UNLOCK_WAVE } from './dynasty.js';
import { game, nextLegendary } from './game.js';
import { sfx } from './audio.js';
import { pickStars } from './upgrades-more.js';
import { famOf, FAMILIES, famLine, MASTERY, mastered } from './families.js';
import { waveLabel, recordEndless, load } from './modes.js';

const $ = id => document.getElementById(id);
let levelOpen = false;
export const isLevelOpen = () => levelOpen;

const shown = {};
const text = (id, v) => { if (shown[id] !== v) $(id).textContent = shown[id] = v; };
const width = (id, v) => { if (shown[id] !== v) $(id).style.width = shown[id] = v; };
export function updateHud() {
  text('wave', `⚔ ${waveLabel()}`);
  text('kills', `☠ ${game.kills}`);
  text('goldhud', `🪙 ${game.coins || 0}`);
  text('gems', `💎 ${game.gems || 0}`);
  text('gemrun', game.runEmeralds ? `+${game.runEmeralds} this run` : 'emeralds');
  width('hpfill', `${((game.towerHp / game.maxHp) * 100).toFixed(1)}%`);
  text('hptext', `${Math.ceil(game.towerHp)} / ${game.maxHp}`);
  width('xpfill', `${((game.xp / game.xpNeed) * 100).toFixed(1)}%`);
  const next = nextLegendary(), soon = next === game.level + 1;
  text('lvl', !next ? `Level ${game.level}` : soon ? `Level ${game.level} · ✦ Legendary next!` : `Level ${game.level} · ✦ Legendary at ${next}`);
  if (shown.soon !== soon) $('xp').classList.toggle('soon', (shown.soon = soon));
}

export function banner(text) {
  const b = $('banner');
  b.textContent = text;
  sfx(text.includes('BOSS') ? 'boss' : 'wave'); waveFx(text.includes('BOSS'));
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}

export function showLevelUp(choices, onPick, again) {
  levelOpen = true;
  const legend = !!choices[0]?.legendary;
  sfx(legend ? 'fanfare' : 'levelup'); levelFx();
  $('levelup').classList.toggle('legend', legend);
  $('lvltitle').textContent = legend ? '✦ LEGENDARY CHOICE ✦' : game.freePick ? '👑 Free upgrade' : `Level ${game.level}!`;
  const next = nextLegendary();
  const catching = game.catchTotal && !game.freePick, nth = game.catchTotal - game.catchLeft;
  if (catching) $('lvltitle').textContent = legend ? `✦ Catch-up ${nth} of ${game.catchTotal}: Legendary ✦` : `Catch-up upgrade ${nth} of ${game.catchTotal}`;
  $('catchbar').hidden = !catching;
  if (catching) $('catchbar').firstElementChild.style.width = `${nth / game.catchTotal * 100}%`;
  $('lvlsub').textContent = catching ? `Chapter ${game.chapter} · Tower level ${game.level} · ${game.catchLeft ? `${game.catchLeft} more after this one` : 'Last one'} · The battle has not started`
    : legend ? `Level ${game.level} — choose one. Each can be taken only once.`
    : 'Choose an upgrade for your tower' + (!next ? '' : next === game.level + 1 ? ' · ✦ Your next level is legendary!' : ` · ✦ Next legendary at level ${next}`);
  // rerolls from upgrades come back every level-up and are used first; the Crown one is once per run
  let left = legend ? 0 : (game.rerolls || 0) + (game.runReroll || 0);
  const box = $('cards');
  const render = list => {
    box.innerHTML = '';
    list.forEach(u => {
      const c = document.createElement('button');
      c.className = 'card';
      const own = game.picks[u.name] || 0, instant = u.name === 'Mending Stones';
      const badge = instant ? '<em class="badge inst">Instant</em>' : own ? '<em class="badge up">Upgrade</em>' : '<em class="badge">New</em>';
      const level = instant ? '' : u.max
        ? `${pickStars(own, u.max)}<small class="lv">${own ? `You have level ${own} → get level ${own + 1}` : "You don't have this yet"}</small>`
        : `<small class="lv">${own ? `You have ×${own} → get ×${own + 1}` : "You don't have this yet"}</small>`;
      const sid = own && Object.keys(SOURCES).find(k => SOURCES[k].power === u.name), ss = sid && stats.by[sid];
      const dealt = !own || !sid ? '' : ss ? `<small class="so-far">So far: ${fmt(ss.dmg)} ${SOURCES[sid].note ? 'bonus ' : ''}damage · ${share(ss.dmg)}% of total · ~${fmt(ss.dmg / Math.max(1, game.wave - ss.first + 1))} per wave</small>` : '<small class="so-far">So far: no damage dealt yet</small>';
      const fam = famOf(u.name), ms = u.max > 1 && MASTERY[u.name];
      const tag = fam ? `<em class="fam ${fam}">${FAMILIES[fam].icon} ${FAMILIES[fam].name}</em>` : '';
      const cnt = fam ? `<small class="cnt">${famLine(fam)}</small>` : '';
      const mast = ms ? `<small class="mast${own + 1 >= u.max ? ' now' : ''}">⭐ Max level bonus: ${ms.text}</small>` : '';
      c.innerHTML = `${badge}${tag}<div class="ic">${u.icon}</div><b>${u.name}</b><span>${u.desc}</span>${level}${mast}${cnt}${dealt}`;
      if (u.legendary) {
        c.className = 'card legcard';
        c.innerHTML = `<div class="legin"><em class="legtag">Legendary</em><div class="ic">${u.icon}</div><b>${u.name}</b><span>${u.desc}</span></div>`;
      }
      c.onclick = () => { $('levelup').hidden = true; levelOpen = false; onPick(u); };
      box.appendChild(c);
    });
    if (left > 0) {
      const r = document.createElement('button');
      r.className = 'card'; r.style.width = '120px'; r.style.justifyContent = 'center';
      r.innerHTML = `<div class="ic">🔄</div><b>Reroll</b><span>${left} left</span>`;
      r.onclick = () => { if (left <= (game.runReroll || 0)) game.runReroll--; left--; sfx('levelup'); render(again()); };
      box.appendChild(r);
    }
  };
  render(choices);
  $('levelup').hidden = false;
}

export function showGameOver() {
  sfx('over');
  recordEndless();
  const best = load().best;
  $('goinfo').textContent = `You held out to ${waveLabel()} with ${game.kills} kills and found ${game.runEmeralds || 0} emeralds.` + (game.mode === 'endless' ? ` Best: wave ${best}.` : '');
  const r = rows(), kill = [...r].sort((a, b) => b.kills - a.kills)[0], big = stats.biggest;
  const line = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  $('gostats').innerHTML = r.length ? line('Total damage', fmt(stats.total)) + line('Best source', `${r[0].icon} ${r[0].name} (${share(r[0].dmg)}%)`)
    + (kill.kills ? line('Most kills', `${kill.icon} ${kill.name} (${kill.kills})`) : '') + line('Biggest hit', `${SOURCES[big.src].icon} ${SOURCES[big.src].name} ${fmt(big.dmg)}`) : '';
  const o = offer();
  $('godyn').innerHTML = o.unlocked
    ? `<h3>👑 You can start a New Dynasty!</h3><p>Great job! Now you can play from the very start again and win <b>${o.total} 👑 Crown${o.total === 1 ? '' : 's'}</b>. Crowns make you stronger in every game, forever.</p>
      <p>Your Shop upgrades reset, but you get all the emeralds you spent back to buy them again.</p>`
    : o.reached ? `<p class="gohint">👑 No new Crowns to win yet. ${o.goal}</p>`
    : `<p class="gohint">👑 Finish chapter 2 (or reach wave 20 in Endless) to unlock New Dynasty: start over and win Crowns that make you stronger forever.</p>`;
  $('godynbtn')?.remove();
  if (o.unlocked) {
    const b = document.createElement('button');
    b.className = 'card'; b.id = 'godynbtn'; b.innerHTML = '<b>👑 Start a New Dynasty</b>';
    b.onclick = () => openDynasty('gameover');
    $('gobtns').appendChild(b);
  }
  $('restart').firstElementChild.textContent = o.unlocked ? 'Try again (no dynasty)' : 'Try again';
  $('gameover').hidden = false;
}
$('restart').onclick = () => location.reload();
