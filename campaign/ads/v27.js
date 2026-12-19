// Анимированная карусель «Как появляется кариес» — 6 слайдов по 6 с (3D), рендер 9:16 → кроп 4:5
import { W, H, clamp, lerp, seg, ease } from './lib.js';
import { THREE, MAT, buildTooth, makeScene, proj, setShape } from './tooth3d.js';
import { E, M as MG } from './edit.js';
import { cbg, head, body, foot, SL, Y1 } from './car.js';
export const dur = SL * 6;
let S, T, M, edge, clip; const io = ease.io, out = ease.out;
export function init() {
  S = makeScene(); M = MAT(); T = buildTooth(M); S.scene.add(T.root); S.R.localClippingEnabled = true;
  M.caries.color.set(0x5a3520); M.cavity.color.set(0xd9b48c); M.fill.color.set(0xf5ecd9);
  clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); M.fill.clippingPlanes = [clip];
  edge = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xb08356, roughness: .8 })); edge.position.z = .0052; T.back.add(edge); T.caries.position.z = .0068; T.fill.position.z = .0075;
}
const SLIDES = [
  ['Кариес', 'Как появляется *дырка*', '4 шага — от незаметного пятна до боли. Листайте: покажу, на каком этапе лучше всего прийти.'],
  ['Стадия 1', 'Пятно в *эмали*', 'Белое или тёмное пятнышко. Не болит — поэтому его часто пропускают. Лечится быстрее всего.'],
  ['Стадия 2', 'Кариес в *дентине*', 'Дентин мягче эмали — кариес идёт быстрее. Зуб реагирует на холодное и сладкое. Нужна пломба.'],
  ['Стадия 3', 'Дошёл до *пульпы*', 'Воспаляется нерв — болит, часто ночью. Это уже лечение каналов: дольше и сложнее.'],
  ['Лечение', 'Как ставим *пломбу*', 'Убираем только поражённые ткани, восстанавливаем композитом в цвет зуба и засвечиваем лампой.'],
  ['Совет', 'Лучше — *пока не болит*', 'Осмотр раз в полгода — и кариес не успеет дойти до нерва. Запись в директ или WhatsApp.'],
];
function pain(g, t, x, y, a) { if (a <= 0) return; g.save(); g.strokeStyle = '#e0483a'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 6; i++) { const an = -Math.PI * .95 + i * Math.PI * .38, p = (t * 1.4 + i * .37) % 1, r0 = 70 + p * 40, r1 = r0 + 46; g.globalAlpha = a * (1 - p);
    g.beginPath(); for (let j = 0; j <= 4; j++) { const r = lerp(r0, r1, j / 4), o = (j % 2 ? 10 : -10); g.lineTo(x + Math.cos(an) * r - Math.sin(an) * o, y + Math.sin(an) * r + Math.cos(an) * o); } g.stroke(); }
  g.restore(); }
export function draw(g, t) {
  const i = Math.min(5, Math.floor(t / SL)), lt = t - i * SL; const [lab, ti, tx] = SLIDES[i];
  cbg(g);
  const cut = i <= 4;
  if (cut) T.front.position.set(-4.2, .4, 1.4); else T.front.position.set(0, 0, 0); T.front.rotation.set(0, 0, 0); T.front.visible = !cut; T.jaw.visible = false;
  T.root.rotation.y = cut ? lerp(.45, 0, io(seg(lt, 0, 1))) + Math.sin(lt * .8) * .05 : lt * .55;
  // стадия кариеса на слайде
  let k = 0; if (i === 0) k = 1.0 * io(seg(lt, .6, 4.6)); if (i === 1) k = .22 * io(seg(lt, .5, 1.6)); if (i === 2) k = lerp(.4, 1, io(seg(lt, .5, 2.2))); if (i === 3) k = lerp(1, 1.32, io(seg(lt, .5, 1.8)));
  T.caries.visible = edge.visible = cut && i < 4 && k > .02;
  if (edge.visible) { setShape(T.caries, T, Math.max(.02, k * .82)); setShape(edge, T, k); edge.material.color.set(k < .3 ? 0xf6f1e6 : 0xb08356); T.caries.material.color.set(k < .2 ? 0xe9e1d0 : 0x5a3520); T.caries.visible = k > .12; }
  // лечение: полость → пломба растёт снизу вверх
  T.cavity.visible = i === 4; T.fill.visible = i === 4;
  if (i === 4) { setShape(T.cavity, T, 1.06, 0); setShape(T.fill, T, 1.08, 0); clip.constant = lerp(1.15, 1.92, io(seg(lt, 1.2, 3.6))); M.fill.emissive.set(0x3046ff); M.fill.emissiveIntensity = .5 * Math.sin(Math.PI * seg(lt, 3.8, 4.8)); }
  // пульпа «болит»
  const painA = i === 3 ? seg(lt, 1.2, 1.8) : 0, pl = .5 + .5 * Math.sin(lt * 9);
  M.pulp.emissive.set(0xff3020).multiplyScalar(painA * (.4 + .5 * pl)); M.nerve.emissive.set(0xffd060).multiplyScalar(painA * (.5 + .5 * pl));
  // камера: на стадиях — ближе к коронке
  const near = i >= 1 && i <= 4, d = near ? 13 : 19.5, cy = near ? 2.6 : 2.4, ty = near ? 1.0 : .2;
  S.cam.position.set(Math.sin(.18) * d, cy, Math.cos(.18) * d); S.cam.lookAt(0, ty, 0);
  S.R.render(S.scene, S.cam);
  g.save(); g.globalAlpha = out(seg(lt, 0, .5)); g.translate(0, (1 - out(seg(lt, 0, .6))) * 30); g.drawImage(S.canvas, 0, 0); g.restore();
  if (painA > 0) { const [px, py] = proj(S.cam, T.root, 0, 1.15, 0); pain(g, lt, px, py, painA); }
  // синий отсвет лампы
  if (i === 4) { const gl = Math.sin(Math.PI * seg(lt, 3.8, 4.8)); if (gl > 0) { const [gx, gy] = proj(S.cam, T.root, .07, 1.7, 0); const rg = g.createRadialGradient(gx, gy, 0, gx, gy, 420); rg.addColorStop(0, `rgba(110,135,255,${.35 * gl})`); rg.addColorStop(1, 'rgba(110,135,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); } }
  head(g, lt, i + 1, 6, lab, ti, { size: 80 });
  g.save(); g.globalAlpha = out(seg(lt, .4, 1)); g.fillStyle = 'rgba(251,249,246,.92)'; g.beginPath(); g.roundRect(MG - 30, Y1 - 320, W - 2 * MG + 60, 220, 28); g.fill(); g.restore();
  body(g, lt, tx, { y: Y1 - 252, size: 34 });
  foot(g, lt, '@dr.ilmir · стоматолог в Астане', { swipe: i < 5 });
}
