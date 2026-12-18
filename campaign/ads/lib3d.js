// 3D-сцены для роликов (three.js): зуб, подарок, семья, снег
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { W, H } from './lib.js';
export { THREE };

export function makeStage({ bg = 0x18243f, fog = true } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.Fog(bg, 15, 32);
  const camera = new THREE.PerspectiveCamera(35, W / H, .1, 100);
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x22325a, 1.1));
  const key = new THREE.DirectionalLight(0xffe7c4, 2.4); key.position.set(3, 7, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 20 }); key.shadow.radius = 6; scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb7e0, 1.6); rim.position.set(-5, 3, -4); scene.add(rim);
  const fill = new THREE.PointLight(0xc9a063, 6, 12, 1.5); fill.position.set(-2, 1.5, 3); scene.add(fill);
  // пол
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: 0x1d2b4d, roughness: .85 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  return { canvas, renderer, scene, camera, key, floor, render() { renderer.render(scene, camera); } };
}

export const RB = (w, h, d, r = .06) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .45, metalness: 0, ...o });
export const shiny = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .18, metalness: 0, clearcoat: 1, clearcoatRoughness: .08, ...o });
const shadowAll = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

export function makeTooth() {
  const g = new THREE.Group(); const m = shiny(0xfffdf8, { sheen: .3, emissive: 0x2a2620 });
  const crown = new THREE.Mesh(new THREE.SphereGeometry(.62, 48, 32), m); crown.scale.set(1.12, .78, 1); crown.position.y = .25; g.add(crown);
  for (const [x, z] of [[-.32, -.25], [.32, -.25], [-.32, .25], [.32, .25]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(.32, 32, 24), m); c.position.set(x, .55, z); c.scale.set(1, .8, 1); g.add(c); }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.58, .5, .4, 40), m); neck.position.y = -.05; g.add(neck);
  for (const s of [-1, 1]) { const r = new THREE.Group(); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.25, .12, .62, 32), m); r.add(cyl); const tip = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 14), m); tip.position.y = -.31; r.add(tip); r.rotation.z = s * .26; r.position.set(s * .3, -.48, 0); g.add(r); }
  shadowAll(g); return g;
}
export function makeGift(boxColor = 0xc9a063, ribbon = 0x7a2f45) {
  const g = new THREE.Group(); const mb = shiny(boxColor, { metalness: .35, roughness: .3 }); const mr = shiny(ribbon, { roughness: .35 });
  const body = new THREE.Mesh(RB(1.8, 1.5, 1.8, .08), mb); body.position.y = .75; g.add(body);
  const r1 = new THREE.Mesh(RB(.32, 1.52, 1.84, .03), mr); r1.position.y = .75; g.add(r1);
  const r2 = new THREE.Mesh(RB(1.84, 1.52, .32, .03), mr); r2.position.y = .75; g.add(r2);
  const lid = new THREE.Group(); lid.position.y = 1.5; g.add(lid);
  const lb = new THREE.Mesh(RB(1.98, .36, 1.98, .08), mb); lb.position.y = .18; lid.add(lb);
  const l1 = new THREE.Mesh(RB(.34, .38, 2.0, .03), mr); l1.position.y = .18; lid.add(l1);
  const l2 = new THREE.Mesh(RB(2.0, .38, .34, .03), mr); l2.position.y = .18; lid.add(l2);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(.32, .1, 16, 40), mr); b.position.set(s * .3, .55, 0); b.rotation.set(0, 0, s * .6); b.scale.set(1, .7, 1); lid.add(b); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.14, 24, 16), mr); knot.position.y = .42; lid.add(knot);
  shadowAll(g); g.userData.lid = lid; return g;
}
// Человечек 3D: «блендер-стиль»
export function makeFigure({ height = 1.6, shirt = 0x9fb7e0, pants = 0x22325a, skin = 0xf1c7a5, hair = 0x3b2a20, long = false } = {}) {
  const g = new THREE.Group(); const k = height / 1.6;
  const leg = mat(pants), body = mat(shirt, { roughness: .6 }), sk = mat(skin, { roughness: .6 }), hr = mat(hair, { roughness: .8 });
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.1 * k, .45 * k, 6, 16), leg); l.position.set(s * .12 * k, .33 * k, 0); g.add(l); }
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.24 * k, .42 * k, 8, 20), body); torso.position.y = .9 * k; g.add(torso);
  const arms = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * .3 * k, 1.1 * k, 0); const a = new THREE.Mesh(new THREE.CapsuleGeometry(.075 * k, .4 * k, 6, 12), body); a.position.y = -.25 * k; piv.add(a); const hnd = new THREE.Mesh(new THREE.SphereGeometry(.08 * k, 16, 12), sk); hnd.position.y = -.5 * k; piv.add(hnd); piv.rotation.z = s * .15; g.add(piv); arms.push(piv); }
  const head = new THREE.Group(); head.position.y = 1.47 * k; g.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(.27 * k, 40, 28), sk); head.add(hd);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.285 * k, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5), hr); cap.rotation.x = -.25; cap.position.set(0, .02 * k, -.03 * k); head.add(cap);
  if (long) { const back = new THREE.Mesh(new THREE.CapsuleGeometry(.24 * k, .3 * k, 6, 16), hr); back.position.set(0, -.12 * k, -.1 * k); back.scale.z = .7; head.add(back); }
  const eyeM = mat(0x1d2333, { roughness: .2 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.035 * k, 16, 12), eyeM); e.position.set(s * .095 * k, .03 * k, .25 * k); e.scale.set(1, 1.3, .6); head.add(e); }
  // улыбка: тёмный рот-полумесяц и ряд белых зубов на поверхности лица
  const mouthShape = new THREE.Shape(); mouthShape.moveTo(-.13 * k, 0); mouthShape.quadraticCurveTo(0, -.16 * k, .13 * k, 0); mouthShape.lineTo(-.13 * k, 0);
  const mouth = new THREE.Mesh(new THREE.ShapeGeometry(mouthShape, 24), mat(0x6b1f33, { roughness: .6 })); mouth.position.set(0, -.045 * k, .262 * k); mouth.rotation.x = -.32; head.add(mouth);
  const teethShape = new THREE.Shape(); teethShape.moveTo(-.115 * k, -.004 * k); teethShape.lineTo(.115 * k, -.004 * k); teethShape.quadraticCurveTo(.07 * k, -.06 * k, 0, -.062 * k); teethShape.quadraticCurveTo(-.07 * k, -.06 * k, -.115 * k, -.004 * k);
  const teeth = new THREE.Mesh(new THREE.ShapeGeometry(teethShape, 24), shiny(0xffffff, { emissive: 0x555555 })); teeth.position.set(0, -.045 * k, .266 * k); teeth.rotation.x = -.32; head.add(teeth);
  const gapM = mat(0xd9dde4); for (const gx of [-.05, 0, .05]) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(.006 * k, .045 * k), gapM); ln.position.set(gx * k, -.068 * k, .2665 * k); ln.rotation.x = -.32; head.add(ln); }
  for (const s of [-1, 1]) { const bl = new THREE.Mesh(new THREE.SphereGeometry(.045 * k, 16, 12), mat(0xe8828c, { transparent: true, opacity: .45 })); bl.position.set(s * .17 * k, -.05 * k, .2 * k); bl.scale.z = .3; head.add(bl); }
  shadowAll(g); g.userData = { arms, head }; return g;
}
export function makeOrnament(color, r = .22) { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), shiny(color, { metalness: .5, roughness: .15 })); g.add(s); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * .25, r * .25, r * .3, 16), mat(0xc9a063, { metalness: .8, roughness: .3 })); c.position.y = r; g.add(c); shadowAll(g); return g; }

export function makeSnow(n = 900, spread = 14) {
  const pos = new Float32Array(n * 3), seed = []; for (let i = 0; i < n; i++) { seed.push([Math.random() * spread - spread / 2, Math.random() * 10, Math.random() * spread - spread / 2 - 2, Math.random() * 6.28, .4 + Math.random() * .8]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .09, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .85 }));
  pts.userData.update = t => { for (let i = 0; i < n; i++) { const s = seed[i]; pos[i * 3] = s[0] + Math.sin(t * .7 + s[3]) * .25; pos[i * 3 + 1] = ((s[1] - t * s[4]) % 10 + 10) % 10 - .2; pos[i * 3 + 2] = s[2]; } geo.attributes.position.needsUpdate = true; };
  return pts;
}
// детерминированный Math.random для сцены
export function seedRandom(seed = 1) { let s = seed; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function sparkleSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(.25, 'rgba(230,197,143,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(64, 4); x.lineTo(70, 58); x.lineTo(124, 64); x.lineTo(70, 70); x.lineTo(64, 124); x.lineTo(58, 70); x.lineTo(4, 64); x.lineTo(58, 58); x.closePath(); x.fill();
  return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
}
export function textCard(lines, { w = 900, h = 260, bg = '#fdfaf5', icon = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, h, 48); x.fill();
  let y = 0; for (const [s, size, color, weight, fam] of lines) { y += size * 1.25; }
  let cy = (h - y) / 2;
  for (const [s, size, color, weight = 700, fam = 'Inter'] of lines) { cy += size * 1.05; x.font = `${weight} ${size}px ${fam}`; x.fillStyle = color; x.textAlign = 'left'; x.fillText(s, icon ? 190 : 60, cy); cy += size * .2; }
  if (icon) icon(x, 100, h / 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
