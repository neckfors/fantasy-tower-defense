import { game, UPGRADES, LEGENDARY, nextLegendary, PHOENIX_SHIELD } from './game.js';
import { crowns } from './dynasty.js';
import { stars } from './upgrades-more.js';
import { compactToggle } from './compact.js';
import { STORM_EVERY, WARP_EVERY, WARP_TIME } from './legendary.js';
import { FAMILIES, MILESTONES, famCount, famTier, nextMilestone } from './families.js';
import { stats, rows, share, fmt, SOURCES } from './stats.js';

// "Your power": how strong the tower is, on the left. Collapsed on small screens; tap the title to open.
const el = document.createElement('div');
el.id = 'power';
el.innerHTML = '<button id="powerhead">Your power <i></i></button><div id="powerlegs"></div><div id="powerbody"></div>';
document.body.appendChild(el);
const head = el.querySelector('#powerhead'), body = el.querySelector('#powerbody'), legs = el.querySelector('#powerlegs');
if (innerWidth < 900 || innerHeight < 560) el.classList.add('closed');
head.onclick = () => el.classList.toggle('closed');
compactToggle(el, el.insertBefore(document.createElement('div'), legs), 'ftd-small-power');

const BASE = { dmg: 12, rate: 1.5, range: 26 };       // a tower without any bonus
const pct = (now, base) => `+${Math.max(0, Math.round((now / base - 1) * 100))}%`;

// what an owned legendary is doing right now: [text, style, how charged it is (0-1)]
function status(name) {
  const timer = (left, every) => left <= 0.5 ? ['Ready', 'ready', 1] : [`⏳ ${Math.ceil(left)}s`, 'wait', Math.max(0, 1 - left / every)];
  if (name === 'Arcane Storm') return timer(game.stormT, STORM_EVERY);
  if (name === 'Time Warp') return game.warpT > 0 ? [`Active ${Math.ceil(game.warpT)}s`, 'active', game.warpT / WARP_TIME] : timer(game.warpCd, WARP_EVERY);
  if (name === 'Phoenix Heart') return game.invulnT > 0 ? [`Invincible ${Math.ceil(game.invulnT)}s`, 'active', game.invulnT / PHOENIX_SHIELD] : game.phoenix ? ['Ready', 'ready', 1] : [`Used ↻ lv ${nextLegendary()}`, 'used', 0];
  return ['On', 'on', 0];
}
let ldTick = -1, ldCache = {};
function updateLegs(list) {
  const tk = Math.floor(performance.now() / 1000);
  if (tk !== ldTick) { ldTick = tk; ldCache = {}; }
  const html = list.map(u => {
    const [text, cls, full] = status(u.name);
    const sid = Object.keys(SOURCES).find(k => SOURCES[k].power === u.name), d = sid && stats.by[sid]?.dmg;
    const dealt = !sid ? '' : ldCache[u.name] ||= `<small class="ld">${d ? `Dealt ${fmt(d)} damage (${share(d)}%)` : 'No damage yet'}</small>`;
    return `<div class="pu leg ${cls}" title="${u.desc}" style="--full:${Math.round(full * 50) * 2}%"><span>${u.icon}</span><span class="n">${u.name}${dealt}</span><span class="st">${text}</span></div>`;
  }).join('');
  if (html !== lastLegs) legs.innerHTML = lastLegs = html;
}

let last = '', lastLegs = '';
export function updatePanel() {
  const hide = !!(game.menu || game.over);
  el.hidden = hide;
  updateDamageTab();
  if (!hide) updateLegs(LEGENDARY.filter(u => game.picks[u.name]));
  const state = [hide, game.twin, game.dmg, game.rate, game.range, game.multi, game.level, JSON.stringify(game.picks)].join();
  if (state === last) return;
  last = state;
  if (hide) return;
  const stat = (icon, name, v) => `<span title="${name}">${icon}<em> ${name}</em></span><b>${v}</b>`;
  const owned = u => game.picks[u.name];
  const ups = UPGRADES.filter(u => u.name !== 'Mending Stones' && owned(u))
    .map(u => `<div class="pu" title="${u.desc}"><span>${u.icon}</span><span class="n">${u.name}</span>${u.max ? stars(owned(u), u.max) : `<span class="x">×${owned(u)}</span>`}</div>`);
  const next = nextLegendary();
  const builds = '<div class="pbuilds">' + Object.keys(FAMILIES).map(id => {
    const f = FAMILIES[id], c = famCount(id), t = famTier(id), nx = nextMilestone(id);
    const dots = Array.from({ length: 15 }, (_, i) => `<i class="${i < c ? 'on' : ''}${MILESTONES.includes(i + 1) ? ' mile' : ''}"></i>`).join('');
    return `<div class="pb ${id}" title="${f.name}: bonus at 5, 10 and 15 upgrades"><div><b>${f.icon} ${f.name}</b><em>${c}</em></div><div class="dots">${dots}</div><small>${t ? '✔ ' + f.bonus[t - 1] : ''}${t && nx ? ' · ' : ''}${nx ? `next at ${nx}: ${f.bonus[t]}` : ''}</small></div>`;
  }).join('') + '</div>';
  body.innerHTML = `<div class="pstats">${stat('🗡', 'Damage', pct(game.dmg, BASE.dmg))}${stat('⚡', 'Fire rate', pct(game.rate, BASE.rate))}${stat('🔭', 'Range', pct(game.range, BASE.range))}${stat('🎯', 'Bolts per cast', game.multi)}</div>`
    + (next ? `<div class="pnext${next === game.level + 1 ? ' soon' : ''}">✦ Next legendary: level ${next}</div>` : '')
    + (crowns() ? `<div class="pu" title="Crowns from earlier dynasties"><span>👑</span><span class="n">Crowns</span><span class="x">×${crowns()}</span></div>` : '')
    + builds + ups.join('');
}

// ---- Damage tab: what every source has really dealt this run ----
const tabs = document.createElement('div');
tabs.id = 'ptabs';
tabs.innerHTML = '<button class="on" data-t="p">Powers</button><button data-t="d">Damage</button>';
el.insertBefore(tabs, legs);
const dmgBox = document.createElement('div');
dmgBox.id = 'powerdmg'; dmgBox.hidden = true;
el.appendChild(dmgBox);
let tab = 'p', dmgLast = '';
tabs.onclick = e => {
  const t = e.target.dataset?.t; if (!t) return;
  tab = t; dmgLast = '';
  tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  legs.hidden = body.hidden = tab !== 'p'; dmgBox.hidden = tab !== 'd';
};
const OWNED_SRC = { 'Arcane Storm': 'storm', 'Phoenix Heart': 'phoenix', 'Twin Sorcerer': 'twin' };
export function updateDamageTab() {
  if (tab !== 'd' || el.hidden) return;
  const list = rows(), seen = new Set(list.map(r => r.id));
  const idle = Object.entries(SOURCES).filter(([id, s]) => !seen.has(id) && s.power && game.picks[s.power]).map(([id, s]) => ({ id, ...s, dmg: 0 }));
  const top = list[0]?.dmg || 1, waves = Math.max(1, game.wave);
  const row = r => `<div class="dr${r.dmg ? '' : ' idle'}"><div class="dt"><b>${r.icon} ${r.name}</b><i>${r.dmg ? `${fmt(r.dmg)} · ${share(r.dmg)}%` : 'nothing yet'}</i></div><div class="db"><div style="width:${Math.round(r.dmg / top * 100)}%"></div></div>${r.dmg ? `<small>~${fmt(r.dmg / Math.max(1, waves - (r.first || 1) + 1))} per wave${r.note ? ' · ' + r.note : ''}</small>` : ''}</div>`;
  const html = (list.length || idle.length ? list.concat(idle).map(row).join('') : '<div class="dn">Nothing hit yet.</div>')
    + `<div class="dtot"><span>Total this run</span><b>${fmt(stats.total)}</b></div><div class="dn">Percent = share of all damage this run.</div>`;
  if (html !== dmgLast) dmgBox.innerHTML = dmgLast = html;
}
