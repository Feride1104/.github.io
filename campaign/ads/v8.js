// Ролик 08 — премиальное 3D: «Ко мне садятся даже те, кто не садится к другим», 15 с
import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';
import { Reflector } from './Reflector.js';
import { W, H, SERIF, clamp, lerp, seg, ease, win, text } from './lib.js';
import { L, vig, grain, dust, streak, hair, caps, reveal, luxEnd, champ } from './lux.js';
import { makeTooth, seedRandom } from './lib3d.js';
export const dur = 15;
let R, scene, cam, bear, tooth, halo, cone, spot, pts, ped, rims = [];

const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); return t; };
function makeBear() {
  const g = new THREE.Group();
  const fur = new THREE.MeshPhysicalMaterial({ color: 0x9c7046, roughness: .85, sheen: 1, sheenColor: new THREE.Color(0xffe6c2), sheenRoughness: .45, envMapIntensity: .5 });
  const light = new THREE.MeshPhysicalMaterial({ color: 0xcfae84, roughness: .8, sheen: .8, sheenColor: new THREE.Color(0xffffff), envMapIntensity: .5 });
  const black = new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: .15, clearcoat: 1, envMapIntensity: 1 });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd8b57b, metalness: 1, roughness: .22, envMapIntensity: 1.2 });
  const S = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  S(.55, fur, 0, .58, 0, 1, 1.08, .92);         // тело
  S(.34, light, 0, .5, .3, 1, 1.1, .5);         // животик
  S(.44, fur, 0, 1.3, .02);                     // голова
  for (const s of [-1, 1]) { S(.16, fur, s * .32, 1.66, -.02, 1, 1, .7); S(.09, light, s * .32, 1.66, .06, 1, 1, .4); } // уши
  S(.19, light, 0, 1.2, .37, 1.1, .85, .8);     // мордочка
  S(.065, black, 0, 1.28, .52, 1.2, .8, .9);     // нос
  for (const s of [-1, 1]) S(.05, black, s * .16, 1.4, .38);          // глаза
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .42, 8, 24), fur); a.position.set(s * .52, .78, .12); a.rotation.set(-.5, 0, s * .55); a.castShadow = true; g.add(a); } // лапы
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .3, 8, 24), fur); l.position.set(s * .3, .2, .38); l.rotation.x = Math.PI / 2 - .1; l.castShadow = true; g.add(l); S(.12, light, s * .3, .2, .62, 1, 1, .35); }
  // бабочка
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.11, .2, 4), gold); c.rotation.z = s * Math.PI / 2; c.position.set(s * .1, .97, .4); c.scale.set(1, 1, .5); g.add(c); }
  S(.045, gold, 0, .97, .43);
  return g;
}
export function init() {
  seedRandom(8);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.setPixelRatio(1);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x060607);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  cam = new THREE.PerspectiveCamera(30, W / H, .1, 100);
  // зеркальный пол, затемнённый к краям
  const mir = new Reflector(new THREE.PlaneGeometry(40, 40), { textureWidth: 540, textureHeight: 960, color: 0x8a8a8a }); mir.rotation.x = -Math.PI / 2; scene.add(mir);
  const fade = tex(512, 512, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(6,6,7,.55)'); gr.addColorStop(.35, 'rgba(6,6,7,.82)'); gr.addColorStop(1, 'rgba(6,6,7,1)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false })); fp.rotation.x = -Math.PI / 2; fp.position.y = .003; scene.add(fp);
  // пьедестал
  ped = new THREE.Group();
  const pm2 = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0e, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .8 });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, .5, 128), pm2); cyl.position.y = .25; cyl.castShadow = cyl.receiveShadow = true; ped.add(cyl);
  const goldM = new THREE.MeshPhysicalMaterial({ color: 0xd8b57b, metalness: 1, roughness: .2, envMapIntensity: 1.3, emissive: 0x3a2a10 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, .018, 12, 200), goldM); rim.rotation.x = Math.PI / 2; rim.position.y = .5; ped.add(rim);
  scene.add(ped);
  bear = makeBear(); bear.position.y = .5; scene.add(bear);
  tooth = makeTooth(); const pm3 = new THREE.MeshPhysicalMaterial({ color: 0xfffcf6, roughness: .08, clearcoat: 1, clearcoatRoughness: .03, sheen: .4, envMapIntensity: 1.4, iridescence: .25 });
  tooth.traverse(m => { if (m.isMesh) m.material = pm3; }); tooth.scale.setScalar(.42); scene.add(tooth);
  halo = new THREE.Mesh(new THREE.TorusGeometry(1.3, .02, 16, 260), goldM.clone()); halo.position.set(0, 1.35, -.9); scene.add(halo);
  // свет
  spot = new THREE.SpotLight(0xfff0dc, 0, 20, .42, .55, 1.2); spot.position.set(.4, 7.5, 2.2); spot.target.position.set(0, .8, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.radius = 5; scene.add(spot, spot.target);
  for (const [x, z, c] of [[-4, -3, 0xd8a860], [4, -3, 0xffd9a0]]) { const d = new THREE.SpotLight(c, 0, 20, .5, .6, 1); d.position.set(x, 3, z); d.target.position.set(0, 1.2, 0); scene.add(d, d.target); rims.push(d); }
  scene.add(new THREE.AmbientLight(0xffffff, .03));
  // объёмный конус света
  const ct = tex(8, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.9, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  cone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 7.4, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2b8, alphaMap: ct, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  cone.position.set(.22, 3.8, 1.1); cone.rotation.x = -.22; scene.add(cone);
  // золотые искры
  const n = 260, pos = new Float32Array(n * 3), seeds = []; for (let i = 0; i < n; i++) { seeds.push([Math.random() * 6.28, 1.2 + Math.random() * 2.2, Math.random() * 3, Math.random()]); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dot = tex(64, 64, (x, w) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(.3, 'rgba(255,210,140,.6)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, w); });
  pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .07, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a0, opacity: 0 })); pts.userData.seeds = seeds; scene.add(pts);
}
function render3d(t) {
  const on = ease.out(seg(t, .25, .9));
  spot.intensity = 130 * on; cone.material.opacity = .09 * on * (1 - .5 * seg(t, 7.5, 9));
  rims.forEach((r, i) => r.intensity = 70 * ease.out(seg(t, 1.0 + i * .3, 2.2 + i * .3)));
  // камера
  const a = ease.io(seg(t, 0, 4)), b = ease.io(seg(t, 3.6, 7.6)), c = ease.io(seg(t, 7.4, 11));
  const ang = lerp(-.12, .1, a) + b * .5 + c * -.25, d = lerp(10.5, 8.2, a) - b * .5 + c * 2.8, y = lerp(1.6, 1.9, a) + b * .4 + c * 1.2;
  cam.position.set(Math.sin(ang) * d, y, Math.cos(ang) * d); cam.lookAt(0, lerp(2.15, 2.0, a) + b * .1 + c * .6, 0);
  // мишка «дышит», в S2 поворачивается к зубу
  bear.rotation.y = Math.sin(t * .6) * .05 + ease.io(seg(t, 4.4, 5.4)) * .35; bear.scale.y = 1 + Math.sin(t * 2) * .006;
  // зуб поднимается и парит
  const tp = ease.out(seg(t, 3.9, 5.2)); tooth.visible = tp > 0;
  tooth.position.set(lerp(.3, .95, tp), lerp(.8, 2.35, tp) + Math.sin(t * 1.6) * .05, lerp(.0, -.1, tp)); tooth.rotation.set(.1, t * .7, Math.sin(t) * .08); tooth.scale.setScalar(.27 * tp);
  // нимб
  const hp = ease.out(seg(t, 4.2, 5.8)); halo.scale.setScalar(lerp(.6, 1, hp)); halo.visible = hp > 0; halo.rotation.set(Math.sin(t * .4) * .08, t * .15, 0);
  halo.material.emissive.setRGB(.9 * hp * (.6 + .4 * Math.sin(t * 2)), .62 * hp * (.6 + .4 * Math.sin(t * 2)), .3 * hp);
  // искры
  const P = pts.geometry.attributes.position.array, pa = seg(t, 4.2, 5.0); pts.material.opacity = pa;
  pts.userData.seeds.forEach(([ph, r, yy, sp], i) => { const tt = t - 4.2; const rr = r * (.4 + .6 * ease.out(clamp(tt / 1.5))); P[i * 3] = Math.cos(ph + tt * (.15 + sp * .2)) * rr; P[i * 3 + 1] = .6 + yy + Math.sin(tt * .7 + ph) * .2 + tt * .08 * sp; P[i * 3 + 2] = Math.sin(ph + tt * (.15 + sp * .2)) * rr; });
  pts.geometry.attributes.position.needsUpdate = true;
  R.render(scene, cam);
}
export function draw(g, t) {
  if (t < 11.2) {
    render3d(t); g.drawImage(R.domElement, 0, 0); vig(g, .6);
    if (t > 4.2) streak(g, lerp(380, 760, seg(t, 4.3, 5.1)), 900, 700, Math.sin(Math.PI * seg(t, 4.3, 5.1)) * .9);
    // текст
    const top = 300;
    caps(g, 'ДЕТСКАЯ СТОМАТОЛОГИЯ · DR.ILMIR', W / 2, 200, { size: 22, alpha: win(t, .3, 11, .5, .4) });
    hair(g, W / 2, 235, 420, seg(t, .4, 1.2), win(t, .3, 11, .5, .4));
    if (t < 3.9) { g.save(); g.globalAlpha = 1 - seg(t, 3.5, 3.9); reveal(g, 'Ребёнок не садится\nв кресло *ни к кому?*', W / 2, top + 60, t - .9, { size: 84 }); text(g, 'Бала ешкімнің креслосына отырмай ма?', W / 2, top + 250, { size: 30, weight: 500, color: L.mute, alpha: seg(t, 1.8, 2.3) }); g.restore(); }
    else if (t < 7.5) { g.save(); g.globalAlpha = 1 - seg(t, 7.1, 7.5); reveal(g, 'Ко мне —\n*садится сам.*', W / 2, top + 60, t - 4.1, { size: 104 }); text(g, 'Маған — өзі келіп отырады', W / 2, top + 290, { size: 30, weight: 500, color: L.mute, alpha: seg(t, 5, 5.5) }); g.restore(); }
    else {
      const items = [['01', 'Сначала — знакомство', 'алдымен танысамыз'], ['02', 'Объясняем каждый шаг', 'әр қадамды түсіндіреміз'], ['03', 'Без крика и принуждения', 'айқайсыз, мәжбүрлеусіз']];
      const fo = 1 - seg(t, 10.8, 11.2);
      g.save(); g.globalAlpha = fo * .55 * seg(t, 7.5, 8); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore();
      items.forEach(([n, ru, k], i) => {
        const a0 = 7.7 + i * .55, p = ease.out(seg(t, a0, a0 + .7)), y = 560 + i * 250;
        g.save(); g.globalAlpha = p * fo; g.translate((1 - p) * 40, 0);
        text(g, n, 110, y, { size: 96, fam: SERIF, color: 'rgba(216,181,123,.35)', align: 'left' });
        text(g, ru, 260, y - 20, { size: 60, fam: SERIF, color: L.ch1, align: 'left' });
        text(g, k, 262, y + 30, { size: 30, weight: 500, color: L.ch2, align: 'left' });
        g.fillStyle = champ(g, 260, 0, 900, 0); g.fillRect(262, y + 70, 560 * p, 1.5);
        g.restore();
      });
    }
  }
  if (t >= 10.9) { const o = seg(t, 10.9, 11.2); if (t < 11.2) { g.fillStyle = `rgba(10,10,12,${o})`; g.fillRect(0, 0, W, H); } }
  if (t >= 11.2) luxEnd(g, t - 11.2, { code: 'ДЕТИ', title: 'Детская стоматология\n*премиум-уровня*', kzTitle: 'Премиум деңгейдегі балалар стоматологиясы', line1: 'Взрослым — все зубы', titleSize: 76, note: 'запись детей на декабрь открыта' });
  else dust(g, t, .35, 30, 9);
  grain(g, t, .06);
}
