// 3D-ролик «Откуда берётся дырка в зубе и как её лечат» (~30 с) — Ильмир в начале, в кружке и в финале
import { W, H, SERIF, SANS, clamp, lerp, seg, ease, text, wrapLines } from './lib.js';
import { THREE, MAT, buildTooth, makeScene, proj, setShape } from './tooth3d.js';
import { clipImages, clipImg, cover, eLabel, eTitle, E, M as MG } from './edit.js';
export const dur = 30;
export const images = { ...clipImages('f', 'sprites/u3', 240), ...clipImages('c', 'sprites/u2', 240) };
let S, T, M, bur, burHead, lamp, beam, spot, bugs = [], sugar = [], clipPlane;
const io = ease.io, out = ease.out;
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export function init() {
  S = makeScene(); M = MAT(); T = buildTooth(M); S.scene.add(T.root);
  S.R.localClippingEnabled = true;
  // цвета стадий
  M.caries.color.set(0x5a3520); M.cavity.color.set(0xd9b48c); M.fill.color.set(0xf3f1ea);
  clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); M.fill.clippingPlanes = [clipPlane];
  T.carEdge = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xa4794f, roughness: .8 })); T.carEdge.position.z = .0043; T.back.add(T.carEdge);
  T.fillEdge = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xc9b089, roughness: .6, transparent: true, clippingPlanes: [clipPlane] })); T.fillEdge.position.z = .0047; T.back.add(T.fillEdge);
  // пятно кариеса снаружи (видно на целом зубе)
  spot = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: .7 })); spot.position.set(.07, 1.745, 0); spot.scale.set(.001, .001, .001); T.root.add(spot);
  // бактерии — маленькие «капсулы», сахар — кубики
  const bm = new THREE.MeshStandardMaterial({ color: 0x8fbf72, roughness: .5, emissive: 0x23401a, emissiveIntensity: .4 });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.022, .05, 4, 10), bm); b.userData = { a: rnd() * 6.28, r: .05 + rnd() * .22, z: -.03 - rnd() * .3, ph: rnd() * 6 }; T.root.add(b); bugs.push(b); }
  const sm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .25, transmission: .3, thickness: .1 });
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .07), sm); c.userData = { x: -.25 + rnd() * .55, z: -.05 - rnd() * .25, d: rnd() * .6, r: rnd() * 3 }; T.root.add(c); sugar.push(c); }
  // бор: хвостовик + алмазная головка
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xd8dde3, metalness: 1, roughness: .22 });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xc9a46a, metalness: 1, roughness: .45 });
  bur = new THREE.Group(); const shank = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.6, 24), metal); shank.position.y = .95; const neck = new THREE.Mesh(new THREE.CylinderGeometry(.035, .02, .12, 24), metal); neck.position.y = .1;
  burHead = new THREE.Mesh(new THREE.SphereGeometry(.055, 24, 16), gold); const hand = new THREE.Mesh(new THREE.CylinderGeometry(.16, .13, 1.4, 32), new THREE.MeshPhysicalMaterial({ color: 0xeef1f4, metalness: .6, roughness: .3, clearcoat: 1 })); hand.position.y = 2.2;
  bur.add(shank, neck, burHead, hand); bur.visible = false; T.root.add(bur);
  // лампа полимеризации
  lamp = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 1.6, 32), new THREE.MeshPhysicalMaterial({ color: 0xf3f5f7, roughness: .3, clearcoat: 1 })); body.position.y = 1.0;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .12, 32), new THREE.MeshBasicMaterial({ color: 0x6f8dff })); tip.position.y = .14;
  beam = new THREE.Mesh(new THREE.CylinderGeometry(.11, .24, .5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x7b93ff, transparent: true, opacity: .0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.y = -.15;
  lamp.add(body, tip, beam); lamp.visible = false; T.root.add(lamp);
}
function bg(g) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f5f2ed'); gr.addColorStop(1, '#e2e6df'); g.fillStyle = gr; g.fillRect(0, 0, W, H); const rg = g.createRadialGradient(W / 2, 900, 0, W / 2, 900, 700); rg.addColorStop(0, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
function pip(g, t, x, y, r, key = 'f', s = (t % 9.5) + .3) {
  g.save(); g.shadowColor = 'rgba(30,40,35,.25)'; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.fill(); g.shadowColor = 'transparent';
  g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); cover(g, clipImg(key, s, 240), x - r, y - r * 1.1, r * 2, r * 2.6, { fy: .3 }); g.restore();
}
function bubble(g, s, x, y, w, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(0, (1 - out(a)) * 20); const ls = wrapLines(g, s, w - 60, 34, SANS, 600); const h = ls.length * 46 + 44; g.shadowColor = 'rgba(30,40,35,.15)'; g.shadowBlur = 24; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y - h / 2, w, h, [28, 28, 28, 6]); g.fill(); g.shadowColor = 'transparent'; ls.forEach((l, i) => text(g, l, x + 30, y - h / 2 + 56 + i * 46, { size: 34, weight: 600, color: E.ink, align: 'left' })); g.restore(); }
// шаги
const STEPS = [
  [5.6, 9.0, 'Налёт + сахар', 'бактерии едят сладкое и выделяют кислоту — она растворяет эмаль', 'Причина'],
  [9.0, 11.8, 'Кариес в эмали', 'белое или тёмное пятно. Не болит — поэтому его часто пропускают', 'Стадия 1'],
  [11.8, 14.6, 'Кариес в дентине', 'дентин мягче — кариес идёт быстрее. Реагирует на холодное и сладкое', 'Стадия 2'],
  [14.6, 17.4, 'Дошёл до пульпы', 'нерв воспаляется — болит. Тут уже лечение каналов', 'Стадия 3'],
  [18.4, 20.6, 'Убираем кариес', 'аккуратно, только поражённые ткани — здоровое сохраняем', 'Лечение · 1'],
  [20.6, 22.6, 'Пломба слоями', 'композит по цвету зуба, слой за слоем', 'Лечение · 2'],
  [22.6, 24.0, 'Засвечиваем', 'лампа делает материал твёрдым за секунды', 'Лечение · 3'],
  [24.0, 25.6, 'Шлифуем', 'форма и блеск — как родной зуб', 'Лечение · 4'],
];
function step(g, t, [a0, a1, ru, sub, tag], y = 560) {
  const a = Math.min(seg(t, a0, a0 + .45), 1 - seg(t, a1 - .3, a1)); if (a <= 0) return; const lx = 640, dy = (1 - out(a)) * 26;
  g.save(); g.globalAlpha = a; g.translate(0, dy);
  text(g, tag.toUpperCase(), lx, y - 56, { size: 24, weight: 700, color: E.clay, align: 'left', track: 3 });
  const tl = wrapLines(g, ru, 380, 58, SERIF, 400); tl.forEach((l, i) => text(g, l, lx, y + i * 64, { size: 58, fam: SERIF, color: E.ink, align: 'left' }));
  const ls = wrapLines(g, sub, 370, 30, SANS, 500); ls.forEach((l, i) => text(g, l, lx, y + (tl.length - 1) * 64 + 50 + i * 40, { size: 30, weight: 500, color: E.mute, align: 'left' }));
  g.restore();
}
// шкала глубины: эмаль → дентин → пульпа
function meter(g, t, depth, a) {
  if (a <= 0) return; const x = 640, y = 900, w = 360; g.save(); g.globalAlpha = a;
  const segs = [['эмаль', '#d9e4ec'], ['дентин', '#ecd2a6'], ['пульпа', '#ef8f84']];
  segs.forEach(([n, c], i) => { g.fillStyle = c; g.beginPath(); g.roundRect(x + i * (w / 3 + 6), y, w / 3 - 6, 14, 7); g.fill(); text(g, n, x + i * (w / 3 + 6), y + 50, { size: 24, weight: 600, color: E.mute, align: 'left' }); });
  const px = x + clamp(depth) * (w + 6) - 8; g.fillStyle = E.ink; g.beginPath(); g.moveTo(px, y - 8); g.lineTo(px - 12, y - 28); g.lineTo(px + 12, y - 28); g.closePath(); g.fill();
  g.restore();
}
function pain(g, t, x, y, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = '#e0483a'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 6; i++) { const an = -Math.PI * .95 + i * Math.PI * .38 + Math.sin(t * 3 + i) * .05, p = (t * 1.6 + i * .37) % 1, r0 = 60 + p * 40, r1 = r0 + 46; g.globalAlpha = a * (1 - p);
    g.beginPath(); for (let j = 0; j <= 4; j++) { const r = lerp(r0, r1, j / 4), o = (j % 2 ? 10 : -10); g.lineTo(x + Math.cos(an) * r - Math.sin(an) * o, y + Math.sin(an) * r + Math.cos(an) * o); } g.stroke(); }
  g.restore(); }
function sparkle(g, x, y, s, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 20; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .22 : s, an = i * Math.PI / 4; g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } g.closePath(); g.fill(); g.restore(); }

export function draw(g, t) {
  bg(g);
  // ---- стадия кариеса k(t): 0 → 1.3, затем «перемотка» к 1 (приходим вовремя), затем лечение
  let k = 0;
  if (t < 9) k = .22 * io(seg(t, 6.6, 9));
  else if (t < 11.8) k = lerp(.22, .5, io(seg(t, 9, 11.4)));
  else if (t < 14.6) k = lerp(.5, 1, io(seg(t, 11.8, 14.2)));
  else if (t < 17.4) k = lerp(1, 1.32, io(seg(t, 14.6, 16)));
  else k = lerp(1.32, 1, io(seg(t, 17.4, 18.2)));
  const drill = io(seg(t, 18.8, 20.4)); // доля удалённого кариеса
  // кариес: тёмное ядро + светлый ореол (размягчённый дентин)
  const showCar = t > 5 && drill < .999;
  T.caries.visible = T.carEdge.visible = showCar && k > .01;
  if (showCar) { const kc = k * (1 - drill); setShape(T.caries, T, Math.max(.02, kc * .82)); setShape(T.carEdge, T, Math.max(.02, kc));
    T.carEdge.material.color.set(k < .3 ? 0xf6f1e6 : 0xb08356).lerp(new THREE.Color(0xf6f1e6), 0); T.caries.material.color.set(k < .2 ? 0xe9e1d0 : 0x5a3520); T.caries.visible = k > .15; }
  // полость
  T.cavity.visible = t > 18.6 && t < 24.2; if (T.cavity.visible) { setShape(T.cavity, T, 1.06 * Math.max(.05, drill), 0); }
  // пломба растёт снизу вверх (клиппинг)
  const fk = io(seg(t, 20.8, 22.4)); T.fill.visible = t > 20.8; if (T.fill.visible) { setShape(T.fill, T, 1.08, 0); clipPlane.constant = lerp(1.15, 1.9, fk); }
  T.fillEdge.visible = T.fill.visible && t < 25.4; if (T.fillEdge.visible) { setShape(T.fillEdge, T, 1.13, 0); T.fillEdge.material.opacity = 1 - seg(t, 24.4, 25.4); }
  const cure = seg(t, 22.6, 24); M.fill.color.set(0xf3e6cc).lerp(new THREE.Color(0xf7efe0), io(seg(t, 23.2, 25)));
  M.fill.emissive.set(0x3046ff); M.fill.emissiveIntensity = .5 * Math.sin(Math.PI * cure);
  // пятно снаружи на целом зубе
  const sp = io(seg(t, 3.6, 5.2)) * (1 - seg(t, 5.6, 6.0)); spot.visible = sp > .01; spot.scale.set(.09 * sp, .025 * sp, .09 * sp);
  // бактерии и сахар
  const bugA = seg(t, 5.0, 5.8) * (1 - seg(t, 10.5, 11.5));
  bugs.forEach((b, i) => { const u = b.userData; b.visible = bugA > .01; const an = u.a + t * .6 * (i % 2 ? 1 : -1); const x = .07 + Math.cos(an) * u.r * .6, z = Math.min(-.02, u.z + Math.sin(an) * .05);
    b.position.set(x, 1.79 + .02 * Math.sin(t * 4 + u.ph) + (1 - out(bugA)) * .4, z); b.rotation.set(Math.sin(t * 2 + u.ph) * .6, an, Math.PI / 2 + Math.sin(t * 3 + u.ph) * .4); b.scale.setScalar(Math.max(.01, bugA)); });
  sugar.forEach((c, i) => { const u = c.userData, f = seg(t, 5.6 + u.d, 6.6 + u.d); c.visible = f > 0 && t < 8.6; const y = lerp(3.2, 1.82, ease.inOut ? io(f) : f); const melt = 1 - seg(t, 7.2 + u.d * .5, 8.4); c.position.set(u.x, y, u.z); c.rotation.set(u.r + t, u.r * 2 + t * .7, 0); c.scale.setScalar(Math.max(.01, melt)); });
  // ---- разрез и вращение
  const split = io(seg(t, 5.4, 7.0)), close = io(seg(t, 25.6, 27.0)), sp2 = split * (1 - close);
  T.front.position.set(-4.2 * sp2, .4 * sp2, 1.4 * sp2); T.front.rotation.set(0, -.9 * sp2, .25 * sp2); T.front.visible = sp2 < .999;
  T.jaw.visible = false;
  const spin = t < 5.4 ? (t - 2.4) * .5 - .3 : lerp((5.4 - 2.4) * .5 - .3, 0, io(seg(t, 5.4, 7))); T.root.rotation.y = t < 7 ? spin : (t > 25.6 ? (t - 25.6) * .7 * close : 0);
  // камера: общий план → ближе к коронке во время лечения → общий
  const zin = io(seg(t, 11.8, 13.4)) * (1 - io(seg(t, 14.6, 15.6))) * .35 + io(seg(t, 17.6, 18.6)) * (1 - io(seg(t, 25.2, 26.4)));
  const yaw = lerp(0, .3, io(seg(t, 5.4, 7.2))) * (1 - close) + .05 * Math.sin(t * .4);
  const d = lerp(lerp(14.5, 13.8, io(seg(t, 2.4, 6))), 9.8, zin), cy = lerp(lerp(2.3, 2.6, io(seg(t, 5.4, 7.2))), 2.7, zin), ty = lerp(.5, 1.2, zin);
  const tx = lerp(1.05 * io(seg(t, 5.6, 7.2)) * (1 - close), .75, zin * (1 - close));
  S.cam.position.set(tx + Math.sin(yaw) * d, cy, Math.cos(yaw) * d); S.cam.lookAt(tx, ty, 0);
  // подсветка пульпы при боли
  const painA = seg(t, 15.2, 15.8) * (1 - seg(t, 17.2, 17.6)); const pl = .5 + .5 * Math.sin(t * 9);
  M.pulp.emissive = M.pulp.emissive || new THREE.Color(); M.pulp.emissive.set(0xff3020).multiplyScalar(painA * (.4 + .5 * pl)); M.nerve.emissive.set(0xffd060).multiplyScalar(painA * (.5 + .5 * pl));
  // бор
  const bIn = seg(t, 18.2, 18.8), bOut = seg(t, 20.4, 20.9); bur.visible = bIn > 0 && bOut < 1;
  if (bur.visible) { const dep = lerp(1.95, 1.33, io(seg(t, 18.8, 20.3))), wob = Math.sin(t * 7) * .05 * (1 - bOut); bur.position.set(.07 + wob + lerp(.6, 0, out(bIn)) + bOut * .5, lerp(dep + 1.4, dep, out(bIn)) + io(bOut) * 1.6, .07); bur.rotation.set(0, t * 40, lerp(.25, .08, out(bIn))); }
  // лампа
  const lIn = seg(t, 22.4, 22.8), lOut = seg(t, 23.9, 24.3); lamp.visible = lIn > 0 && lOut < 1;
  if (lamp.visible) { lamp.position.set(.07 + lOut * .6, lerp(3.4, 2.25, out(lIn)) + io(lOut) * 1.5, .05); lamp.rotation.z = .12; beam.material.opacity = .35 * seg(t, 22.8, 23.0) * (1 - lOut) * (.85 + .15 * Math.sin(t * 30)); }
  if (t > 2.3) { S.R.render(S.scene, S.cam); g.save(); g.globalAlpha = seg(t, 2.3, 3.0); g.drawImage(S.canvas, 0, 0); g.restore(); }
  // синий отсвет на всём кадре во время засветки
  const glow = seg(t, 22.8, 23.0) * (1 - seg(t, 23.8, 24.1)); if (glow > 0) { const [gx, gy] = proj(S.cam, T.root, .07, 1.7, 0); const rg = g.createRadialGradient(gx, gy, 0, gx, gy, 520); rg.addColorStop(0, `rgba(110,135,255,${.32 * glow})`); rg.addColorStop(1, 'rgba(110,135,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
  // боль
  if (painA > 0) { const [px, py] = proj(S.cam, T.root, 0, 1.15, 0); pain(g, t, px, py, painA); }
  // блеск после шлифовки
  if (t > 24.1 && t < 26.4) { const [sx, sy] = proj(S.cam, T.root, .2, 1.8, 0); const a = Math.sin(Math.PI * seg(t, 24.2, 25.4)); sparkle(g, sx + 40, sy - 30, 46 * a, a); sparkle(g, sx - 70, sy + 10, 26 * a, a * .8); const a2 = Math.sin(Math.PI * seg(t, 25.6, 26.6)); sparkle(g, sx - 120, sy - 80, 34 * a2, a2); }
  // ---- заголовок
  if (t > 2.6 && t < 27.4) { const a = Math.min(seg(t, 2.6, 3.0), 1 - seg(t, 27, 27.4)); g.save(); g.globalAlpha = a; eLabel(g, t < 18 ? 'Кариес · в 3D' : 'Лечение · в 3D', MG, 200, 1, { color: E.clay }); eTitle(g, t < 18 ? 'Как появляется *дырка*' : 'Как мы её *лечим*', MG, 320, t < 18 ? t - 2.7 : t - 18, { size: 74 }); g.restore(); }
  // шаги и шкала
  STEPS.forEach((s) => step(g, t, s));
  const mA = Math.min(seg(t, 9, 9.4), 1 - seg(t, 17.2, 17.6)); meter(g, t, k < .22 ? 0 : k < .5 ? lerp(.05, .3, (k - .22) / .28) : k <= 1 ? lerp(.36, .62, (k - .5) / .5) : lerp(.7, .86, (k - 1) / .32), mA);
  // «перемотка»: если прийти раньше
  const rw = Math.min(seg(t, 17.3, 17.6), 1 - seg(t, 18.2, 18.5)); if (rw > 0) { g.save(); g.globalAlpha = rw; g.fillStyle = E.spruce; g.beginPath(); g.roundRect(640, 520, 380, 150, 26); g.fill(); text(g, '⏪ Если прийти', 670, 584, { size: 40, weight: 700, color: '#fff', align: 'left' }); text(g, 'на стадии 2 —', 670, 636, { size: 40, weight: 700, color: '#fff', align: 'left' }); g.restore(); }
  // ---- Ильмир
  if (t < 3.2) { // вступление: clip2, поворачивается и машет
    const k2 = io(seg(t, 2.2, 3.2)); const r = lerp(Math.hypot(W, H) / 2 + 20, 120, k2), x = lerp(W / 2, 170, k2), y = lerp(H / 2, 1700, k2);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); cover(g, clipImg('c', 3.2 + t * .95, 240), 0, 0, W, H, { fy: .3, zoom: 1.04 }); g.restore();
    if (t < 2.3) { const a = Math.min(seg(t, .2, .5), 1 - seg(t, 2.0, 2.3)); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.94)'; g.beginPath(); g.roundRect(MG, 1380, W - 2 * MG, 210, 34); g.fill(); text(g, 'Откуда берётся дырка?', MG + 44, 1462, { size: 56, fam: SERIF, color: E.ink, align: 'left' }); text(g, 'И как её лечат — покажу в 3D', MG + 46, 1530, { size: 34, weight: 600, color: E.mute, align: 'left' }); g.restore(); }
  } else if (t < 27.2) {
    pip(g, t, 170, 1700, 120);
    bubble(g, 'Всё начинается с маленького пятнышка', 320, 1700, 680, Math.min(seg(t, 3.4, 3.8), 1 - seg(t, 5.2, 5.5)));
    bubble(g, 'Пока не болит — это лучший момент, чтобы прийти', 320, 1700, 680, Math.min(seg(t, 9.6, 10), 1 - seg(t, 11.4, 11.7)));
    bubble(g, 'Ждать боли — значит дать кариесу дойти до нерва', 320, 1700, 680, Math.min(seg(t, 15.6, 16), 1 - seg(t, 17.1, 17.4)));
    bubble(g, 'Детям объясняю каждый шаг — и они не боятся', 320, 1700, 680, Math.min(seg(t, 21, 21.4), 1 - seg(t, 23.4, 23.7)));
  }
  // ---- финал: clip2 POV «откройте рот»
  if (t > 26.6) { const a = io(seg(t, 26.6, 27.4)); const r = lerp(120, Math.hypot(W, H) / 2 + 20, a), x = lerp(170, W / 2, a), y = lerp(1700, H / 2, a);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); cover(g, clipImg('c', 7.0 + (t - 26.6) * .9, 240), 0, 0, W, H, { fy: .3, zoom: 1.04 }); g.restore();
    const b = seg(t, 27.4, 27.9); g.save(); g.globalAlpha = b; g.translate(0, (1 - out(b)) * 30); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(MG, 1300, W - 2 * MG, 330, 34); g.fill();
    text(g, 'ОСМОТР РАЗ В ПОЛГОДА', MG + 44, 1372, { size: 26, weight: 700, color: E.clay, align: 'left', track: 3 });
    text(g, 'и кариес не успеет', MG + 44, 1446, { size: 58, fam: SERIF, color: E.ink, align: 'left' }); text(g, 'дойти до нерва', MG + 44, 1512, { size: 58, fam: SERIF, color: E.ink, align: 'left' });
    text(g, '@dr.ilmir · стоматолог в Астане', MG + 46, 1584, { size: 30, weight: 600, color: E.mute, align: 'left' }); g.restore(); }
}
