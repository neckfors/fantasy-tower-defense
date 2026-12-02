import * as THREE from 'three';
import { game } from './game.js';
import { mastered } from './families.js';
import { burst } from './fx.js';

// Tower perks that tick over time: Healing Fairy and Iron Shield. (Fresh Start is called when a wave starts.)
let fairyT = 0, ironT = 0;
const heal = n => { game.towerHp = Math.min(game.maxHp, game.towerHp + n); };
const glow = (col, y) => burst(new THREE.Vector3((Math.random() - 0.5) * 4, y, (Math.random() - 0.5) * 4), col, 14, 3, 0.8, 1, 0);

export function updatePerks(dt) {
  if (!dt || game.over || game.towerHp <= 0) return;
  if (game.fairy) {
    if ((fairyT += dt) >= (mastered('Healing Fairy') ? 3 : 5)) {
      fairyT = 0;
      if (game.towerHp < game.maxHp) { heal(game.maxHp * 0.01 * game.fairy); glow(0x8dffa8, 6); }
    }
  }
  if (game.iron) {
    const cap = game.maxHp * 0.05 * game.iron;
    if (game.shield > 0) ironT = 0;                                   // the shield is still up
    else if ((ironT += dt) >= (mastered('Iron Shield') ? 8 : 15)) { ironT = 0; game.shield = cap; glow(0x9fc8ff, 5); }
  }
}

export function freshStart() {
  if (!game.fresh || game.over) return;
  heal(game.maxHp * (0.1 * game.fresh + (mastered('Fresh Start') ? 0.1 : 0)));
  glow(0xfff0a0, 5);
}
