import * as THREE from 'three';
import { game, dmgNow, rateNow, PHOENIX_SHIELD } from './game.js';
import { enemies, isAlive, damageEnemy } from './enemies.js';
import { rankTargets, distC } from './targeting.js';
import { arc, ignite } from './combat.js';
import { burst, ring, shake } from './fx.js';
import { banner } from './ui.js';
import { sfx } from './audio.js';

// The effects of the legendary upgrades that act on their own during a battle.
export const STORM_EVERY = 20, WARP_EVERY = 30, WARP_TIME = 5;
const PHOENIX_R = 20;
const stormMat = new THREE.LineBasicMaterial({ color: 0xd9b8ff });
const BASE = new THREE.Vector3(0, 0.3, 0);

// golden dome around the tower while the risen Phoenix Heart protects it
const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0xffb03a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
dome.position.y = 6; dome.scale.set(7, 11, 7); dome.visible = false;
let sceneRef = null;
// can the player use a power right now? (not between waves, in menus or during pop-ups)
export const canCast = () => !(game.briefing || game.resting || game.leveling || game.over || game.menu || game.cleared || game.paused || game.cine);

export function castStorm() {
  if (!game.storm || game.stormT > 0 || !canCast()) return false;
  const list = rankTargets(game.range);
  if (!list.length) return false;                    // stays charged until there is something to hit
  game.stormT = STORM_EVERY;
  // one second of the tower's own damage plus a slice of the enemy's health (so it stays strong late game)
  const dmg = Math.max(dmgNow() * 2, dmgNow() * rateNow() * game.multi);
  for (const e of list) {
    if (e.type === 'boss') continue;                 // bosses are immune
    const dmg2 = dmg + e.maxHp * 0.05;
    const p = e.obj.position, hit = new THREE.Vector3(p.x, p.y + 1.2, p.z);
    const sky = new THREE.Vector3(p.x + (Math.random() - 0.5) * 5, 30, p.z + (Math.random() - 0.5) * 5);
    arc(sceneRef, sky, hit, stormMat, 0.35); arc(sceneRef, sky, hit, stormMat, 0.25);
    burst(hit, 0xd9b8ff, 12, 7, 0.4, 1, 0); ring(p, 0xb45cff, 2.5, 0.35);
    damageEnemy(e, dmg2, false, 'zap', 'storm');
  }
  sfx('zap'); sfx('boom'); shake(0.5);
  return true;
}

export function castWarp() {
  if (!game.warp || game.warpCd > 0 || !canCast()) return false;
  game.warpCd = WARP_EVERY; game.warpT = WARP_TIME;
  ring(BASE, 0x5ee0ff, 40, 1.1); ring(BASE, 0xb45cff, 28, 0.9); sfx('frost');
  return true;
}

export function updateLegendary(dt, scene) {
  sceneRef = scene;
  if (!dt || game.over) return;

  if (game.phoenixBurst) {                          // the tower just rose again (see damageTower)
    game.phoenixBurst = false;
    banner('🔥 Phoenix Heart! The tower rises 🔥'); sfx('boom'); shake(1);
    ring(BASE, 0xff7a1a, PHOENIX_R, 0.9); ring(BASE, 0xffd23f, PHOENIX_R * 0.7, 0.6);
    for (let k = 0; k < 6; k++) burst(new THREE.Vector3(0, 3 + k * 2.2, 0), k % 2 ? 0xff7a1a : 0xffd23f, 40, 16, 1.1, 3, -4);
    for (const e of [...enemies]) {
      if (!isAlive(e) || distC(e) > PHOENIX_R) continue;
      ignite(e, dmgNow() * 1.5);
      damageEnemy(e, dmgNow() * 5 + e.maxHp * (e.type === 'boss' ? 0.08 : 0.4), false, 'fire', 'phoenix');
    }
  }

  if (game.invulnT > 0) {
    game.invulnT = Math.max(0, game.invulnT - dt);
    if (!dome.parent) scene.add(dome);
    // flickers during the last 1.5 seconds so the player sees it running out
    dome.visible = game.invulnT > 1.5 || (game.invulnT > 0 && Math.floor(game.invulnT * 8) % 2 === 0);
    dome.material.opacity = 0.22 + 0.06 * Math.sin((PHOENIX_SHIELD - game.invulnT) * 9);
  }

  if (game.resting) return;

  // Arcane Storm and Time Warp only recharge here; the player casts them (castStorm / castWarp, from the buttons)
  if (game.storm) game.stormT = Math.max(0, game.stormT - dt);
  if (game.warp) {                                   // enemies.js slows them while warpT > 0
    if (game.warpT > 0) game.warpT = Math.max(0, game.warpT - dt);
    game.warpCd = Math.max(0, game.warpCd - dt);
  }

  if (game.titan && game.towerHp > 0) game.towerHp = Math.min(game.maxHp, game.towerHp + game.maxHp * 0.01 * dt);   // Titan Walls repair
}
