// Ролик 08 — 3D в журнальном стиле: «Ко мне садятся даже те, кто не садится к другим», 15 с
import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';
import { W, H, clamp, lerp, seg, ease, win, text } from './lib.js';
import { E, M, eBg, eLabel, eRule, eTitle, eIndex, brand, eEnd } from './edit.js';
import { makeTooth, seedRandom } from './lib3d.js';
export const dur = 15;
let R, scene, cam, bear, tooth, ring, ped, orbs = [];
const BG = 0xefe9e1;
function makeBear() {
  const g = new THREE.Group();
  const fur = new THREE.MeshPhysicalMaterial({ color: 0xcdb08e, roughness: .9, sheen: 1, sheenColor: new THREE.Color(0xfff1dc), sheenRoughness: .5, envMapIntensity: .4 });
  const light = new THREE.MeshPhysicalMaterial({ color: 0xeadbc6, roughness: .85, sheen: .8, sheenColor: new THREE.Color(0xffffff), envMapIntensity: .4 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x2a2522, roughness: .3, clearcoat: .6, envMapIntensity: .6 });
  const clay = new THREE.MeshPhysicalMaterial({ color: 0xbf7c5e, roughness: .6, sheen: .6, envMapIntensity: .4 });
  const S = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  S(.55, fur, 0, .58, 0, 1, 1.08, .92); S(.34, light, 0, .5, .3, 1, 1.1, .5); S(.44, fur, 0, 1.3, .02);
  for (const s of [-1, 1]) { S(.16, fur, s * .32, 1.66, -.02, 1, 1, .7); S(.09, light, s * .32, 1.66, .06, 1, 1, .4); }
  S(.19, light, 0, 1.2, .37, 1.1, .85, .8); S(.065, dark, 0, 1.28, .52, 1.2, .8, .9);
  for (const s of [-1, 1]) S(.05, dark, s * .16, 1.4, .38);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .42, 8, 24), fur); a.position.set(s * .52, .78, .12); a.rotation.set(-.5, 0, s * .55); a.castShadow = true; g.add(a); }
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .3, 8, 24), fur); l.position.set(s * .3, .2, .38); l.rotation.x = Math.PI / 2 - .1; l.castShadow = true; g.add(l); S(.12, light, s * .3, .2, .62, 1, 1, .35); }
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.11, .2, 4), clay); c.rotation.z = s * Math.PI / 2; c.position.set(s * .1, .97, .4); c.scale.set(1, 1, .5); g.add(c); }
  S(.045, clay, 0, .97, .43);
  return g;
}
export function init() {
  seedRandom(8);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.setPixelRatio(1);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 14, 26);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  cam = new THREE.PerspectiveCamera(30, W / H, .1, 100);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: BG, roughness: 1, envMapIntensity: .3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // задник-арка
  const archShape = new THREE.Shape(); const aw = 2.3, ah = 4.4; archShape.moveTo(-aw, 0); archShape.lineTo(-aw, ah - aw); archShape.absarc(0, ah - aw, aw, Math.PI, 0, true); archShape.lineTo(aw, 0); archShape.lineTo(-aw, 0);
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape, { depth: .12, bevelEnabled: false, curveSegments: 64 }), new THREE.MeshStandardMaterial({ color: 0xa3b8ab, roughness: .95, envMapIntensity: .3 }));
  arch.position.set(0, 0, -1.9); arch.receiveShadow = true; scene.add(arch);
  ped = new THREE.Group();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .5, 128), new THREE.MeshStandardMaterial({ color: 0xf7f3ee, roughness: .7, envMapIntensity: .4 })); cyl.position.y = .25; cyl.castShadow = cyl.receiveShadow = true; ped.add(cyl);
  const cyl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, .18, 128), new THREE.MeshStandardMaterial({ color: 0xe3dbd0, roughness: .8 })); cyl2.position.y = .09; cyl2.castShadow = cyl2.receiveShadow = true; ped.add(cyl2);
  scene.add(ped);
  bear = makeBear(); bear.position.y = .5; scene.add(bear);
  tooth = makeTooth(); const pm3 = new THREE.MeshPhysicalMaterial({ color: 0xfffdf9, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, sheen: .3, envMapIntensity: 1.1 });
  tooth.traverse(m => { if (m.isMesh) { m.material = pm3; m.castShadow = true; } }); scene.add(tooth);
  ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .018, 16, 260), new THREE.MeshStandardMaterial({ color: 0x22403a, roughness: .5 })); ring.position.set(0, 1.45, -.6); scene.add(ring);
  // парящие шарики: терракота, шалфей, камень
  const cols = [0xbf7c5e, 0xa3b8ab, 0xe3dbd0, 0x22403a, 0xcdbba6, 0xbf7c5e];
  cols.forEach((c, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(.09 + (i % 3) * .05, 32, 24), new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); o.castShadow = true; o.userData = { a: i * 1.05, r: 1.7 + (i % 2) * .35, y: .9 + (i % 3) * .65 }; scene.add(o); orbs.push(o); });
  scene.add(new THREE.HemisphereLight(0xfffaf3, 0xd9cfc2, 1.4));
  const key = new THREE.DirectionalLight(0xfff3e4, 2.6); key.position.set(3.5, 7, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -3, near: .5, far: 25 }); key.shadow.radius = 8; key.shadow.bias = -.0005; scene.add(key);
  const fill = new THREE.DirectionalLight(0xe6eef0, .8); fill.position.set(-5, 3, 2); scene.add(fill);
}
function render3d(t) {
  const a = ease.io(seg(t, 0, 4)), b = ease.io(seg(t, 3.6, 7.6)), c = ease.io(seg(t, 7.4, 11));
  const ang = lerp(-.15, .08, a) + b * .35 + c * -.2, d = lerp(11, 9.2, a) - b * .4 + c * 2.2, y = lerp(1.7, 2.0, a) + b * .3 + c * .9;
  cam.position.set(Math.sin(ang) * d, y, Math.cos(ang) * d); cam.lookAt(0, lerp(2.5, 2.35, a) + c * .45, 0);
  bear.rotation.y = Math.sin(t * .6) * .05 + ease.io(seg(t, 4.4, 5.4)) * .3; bear.scale.y = 1 + Math.sin(t * 2) * .006;
  const tp = ease.out(seg(t, 3.9, 5.2)); tooth.visible = tp > 0;
  tooth.position.set(lerp(.3, .78, tp), lerp(.8, 2.4, tp) + Math.sin(t * 1.6) * .05, -.05); tooth.rotation.set(.1, t * .7, Math.sin(t) * .08); tooth.scale.setScalar(.27 * tp);
  const rp = ease.out(seg(t, 4.2, 5.6)); ring.visible = rp > 0; ring.scale.setScalar(lerp(.85, 1, rp)); ring.material.opacity = rp; ring.rotation.set(Math.sin(t * .4) * .06, t * .12, 0);
  orbs.forEach((o, i) => { const p = ease.out(seg(t, 4.4 + i * .1, 5.4 + i * .1)); o.visible = p > 0; const ud = o.userData; o.position.set(Math.cos(ud.a + t * .3) * ud.r, ud.y + Math.sin(t * 1.2 + i) * .08, Math.sin(ud.a + t * .3) * ud.r * .7); o.scale.setScalar(p); });
  R.render(scene, cam);
}
export function draw(g, t) {
  if (t >= 11.2) return eEnd(g, t - 11.2, { code: 'ДЕТИ', label: 'Детская стоматология', title: 'Детям —\nбез страха.\n*Взрослым*\n*под* *ключ.*', priceLabel: 'Взрослым: все зубы под ключ', titleSize: 78, kzTitle: 'Балаларға — қорқынышсыз', note: 'Запись детей на декабрь' });
  render3d(t); g.drawImage(R.domElement, 0, 0);
  // мягкая подложка под текст сверху
  const gr = g.createLinearGradient(0, 0, 0, 900); gr.addColorStop(0, 'rgba(239,233,225,1)'); gr.addColorStop(.75, 'rgba(239,233,225,.85)'); gr.addColorStop(1, 'rgba(239,233,225,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 900);
  brand(g, M, 170, seg(t, 0, .4)); eRule(g, M, 210, W - 2 * M, seg(t, .1, .8));
  if (t < 3.9) { const a = 1 - seg(t, 3.5, 3.9); g.save(); g.globalAlpha = a; eLabel(g, 'Детская стоматология', M, 320, seg(t, .3, .7), { color: E.clay }); eTitle(g, 'Ребёнок не садится\nв кресло *ни* *к* *кому?*', M, 450, t - .6, { size: 84 }); text(g, 'Бала ешкімнің креслосына отырмай ма?', M, 640, { size: 28, weight: 500, color: E.mute, align: 'left', alpha: seg(t, 1.5, 2) }); g.restore(); }
  else if (t < 7.5) { const a = 1 - seg(t, 7.1, 7.5); g.save(); g.globalAlpha = a; eLabel(g, 'Подход dr.ilmir', M, 320, seg(t, 4, 4.4), { color: E.clay }); eTitle(g, 'Ко мне —\n*садится сам.*', M, 460, t - 4.1, { size: 112 }); text(g, 'Маған — өзі келіп отырады', M, 680, { size: 28, weight: 500, color: E.mute, align: 'left', alpha: seg(t, 5, 5.5) }); g.restore(); }
  else {
    const items = [['Сначала — знакомство', 'алдымен танысамыз'], ['Объясняем каждый шаг', 'әр қадамды түсіндіреміз'], ['Без крика и принуждения', 'айқайсыз, мәжбүрлеусіз']];
    const fo = 1 - seg(t, 10.8, 11.2), pa = out2(seg(t, 7.5, 8.1));
    g.save(); g.globalAlpha = fo; g.fillStyle = 'rgba(251,249,246,.94)'; g.beginPath(); g.roundRect(M - 20, 280 + (1 - pa) * 40, W - 2 * M + 40, 760, 40); g.globalAlpha = fo * pa; g.fill(); g.restore();
    eLabel(g, 'Как мы лечим детей', M + 20, 360, seg(t, 7.6, 8) * fo, { color: E.clay });
    items.forEach(([ru, k], i) => {
      const a0 = 7.8 + i * .5, p = ease.out(seg(t, a0, a0 + .6)), y = 500 + i * 190;
      g.save(); g.globalAlpha = p * fo;
      eIndex(g, i + 1, 3, M + 20, y - 40, 1);
      text(g, ru, M + 20, y + 40, { size: 58, fam: 'Prata', color: E.ink, align: 'left' });
      text(g, k, M + 22, y + 86, { size: 26, weight: 500, color: E.mute, align: 'left' });
      g.restore(); if (i < 2) eRule(g, M + 20, y + 120, W - 2 * M - 40, p * fo, E.line);
    });
  }
}
const out2 = ease.out;
