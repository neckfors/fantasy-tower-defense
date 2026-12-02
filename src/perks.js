import * as THREE from 'three';
import { game } from './game.js';
import { mastered } from './families.js';
import { burst } from './fx.js';

// Tower perks that tick over time: Healing Fairy and Iron Shield. (Fresh Start is called when a wave starts.)
let fairyT = 0, ironT = 0;
const heal = n => { game.towerHp = Math.min(game.maxHp, game.towerHp + n); };
const glow = (col, y) => burst(new THREE.Vector3((Math.random() - 0.5) * 4, y, (Math.random() - 0.5) * 4), col, 14, 3, 0.8, 1, 0);

// the fairy: a glowing orb with two flapping wings that circles the tower (one per level)
let fairies = [], fairyT2 = 0;
function makeFairy() {
  const g = new THREE.Group();
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshBasicMaterial({ color: 0xc8ffd8 }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshBasicMaterial({ color: 0x8dffa8, transparent: true, opacity: 0.3, depthWrite: false }));
  const wm = new THREE.MeshBasicMaterial({ color: 0xe8fff0, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  const wing = new THREE.Mesh(new THREE.CircleGeometry(0.5, 10), wm);
  wing.scale.set(1, 0.55, 1);
  const w1 = new THREE.Group(), w2 = new THREE.Group();
  wing.position.x = 0.45; w1.add(wing); const wb = wing.clone(); wb.position.x = -0.45; w2.add(wb);
  g.add(orb, halo, w1, w2); g.userData = { w1, w2 };
  return g;
}
function updateFairies(dt, scene) {
  const want = game.over ? 0 : (game.fairy || 0);
  while (fairies.length < want) { const f = makeFairy(); scene.add(f); fairies.push(f); }
  while (fairies.length > want) scene.remove(fairies.pop());
  fairyT2 += dt;
  fairies.forEach((f, i) => {
    const a = fairyT2 * 0.9 + i * (Math.PI * 2 / Math.max(1, fairies.length)), r = 7 + i * 0.6;
    f.position.set(Math.cos(a) * r, 5.5 + Math.sin(fairyT2 * 3 + i) * 0.5, Math.sin(a) * r);
    const flap = Math.sin(fairyT2 * 28) * 0.9;
    f.userData.w1.rotation.z = flap; f.userData.w2.rotation.z = -flap;
    f.rotation.y = -a;
  });
}

export function updatePerks(dt, scene) {
  if (scene) updateFairies(dt || 0, scene);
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
