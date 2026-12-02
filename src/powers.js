import { game } from './game.js';
import { sfx } from './audio.js';
import { castStorm, castWarp, canCast, STORM_EVERY, WARP_EVERY } from './legendary.js';

// Buttons for the legendary powers you cast yourself (Arcane Storm = Q, Time Warp = W).
// A button shows up once the power is picked; it glows and pulses gold when it is charged.
const POWERS = [
  { key: 'q', icon: '🌩', name: 'Arcane Storm', has: () => game.storm, left: () => game.stormT, every: STORM_EVERY, cast: castStorm },
  { key: 'w', icon: '⏳', name: 'Time Warp', has: () => game.warp, left: () => game.warpCd, every: WARP_EVERY, cast: castWarp },
];
const bar = document.createElement('div');
bar.id = 'powers';
document.body.appendChild(bar);
POWERS.forEach(p => {
  const b = p.el = document.createElement('button');
  b.hidden = true;
  b.innerHTML = `<span class="pkey">${p.key.toUpperCase()}</span><span class="pic">${p.icon}</span><small>${p.name}</small><span class="pfill"></span><span class="ptime"></span>`;
  b.onclick = () => p.cast();
  bar.appendChild(b);
  p.fill = b.querySelector('.pfill'); p.time = b.querySelector('.ptime');
});
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.repeat) return;
  POWERS.find(p => p.key === e.key.toLowerCase())?.cast();
});

let last = '';
export function updatePowers() {
  bar.style.display = game.menu || game.over ? 'none' : '';
  for (const p of POWERS) {
    const own = !!p.has();
    p.el.hidden = !own;
    if (!own) continue;
    const left = p.left(), ready = left <= 0, ok = ready && canCast();
    const state = `${Math.ceil(left)}${ready}${ok}`;
    if (p.state === state) continue;
    p.state = state;
    if (ready && p.wasWaiting) sfx('charged');       // chimes once, the moment it becomes ready
    p.wasWaiting = !ready;
    p.el.classList.toggle('ready', ready);
    p.el.classList.toggle('pulse', ok);
    p.fill.style.height = `${Math.min(100, left / p.every * 100)}%`;
    p.time.textContent = ready ? '' : `${Math.ceil(left)}s`;
  }
}
