// Анимированная карусель «Из чего состоит зуб» — 6 слайдов по 6 с (3D), рендер 9:16 → кроп 4:5
import { W, H, clamp, lerp, seg, ease } from './lib.js';
import { THREE, MAT, buildTooth, makeScene, proj } from './tooth3d.js';
import { E, M as MG } from './edit.js';
import { cbg, head, body, foot, SL, Y0, Y1 } from './car.js';
export const dur = SL * 6;
let S, T, M; const io = ease.io, out = ease.out;
export function init() { S = makeScene(); M = MAT(); T = buildTooth(M); S.scene.add(T.root); }
function hl(m, k, c) { m.emissive = m.emissive || new THREE.Color(); m.userData.base = m.userData.base || m.emissive.clone(); m.emissive.copy(m.userData.base).lerp(new THREE.Color(c), clamp(k) * .55); }
// слайды: [метка, заголовок, текст, слой для подсветки, якорь 3D]
const SLIDES = [
  ['Анатомия', 'Как устроен *зуб*', 'Снаружи — просто белый. Внутри — 5 слоёв, и у каждого своя работа. Листайте, покажу в 3D.'],
  ['Слой 1', '*Эмаль*', 'Самая твёрдая ткань в организме. Но сама не восстанавливается — кислота от сладкого её растворяет.', 'enamel', [.66, 1.78, .003]],
  ['Слой 2', '*Дентин*', 'Мягче эмали и пронизан тысячами канальцев. Поэтому кариес в дентине идёт быстрее и зуб реагирует на холодное.', 'dentin', [.5, 1.35, .003]],
  ['Слой 3', '*Пульпа*', 'Нерв и сосуды — «сердце» зуба. Когда кариес доходит сюда, появляется боль.', 'pulp', [.2, 1.12, .004]],
  ['Слои 4–5', 'Корни, *десна и кость*', 'Корни держат зуб в челюсти, внутри них — каналы с нервом. Десна и кость защищают корни.', 'roots', [.44, -.25, .003]],
  ['Итог', 'Лечить рано — *проще*', 'Кариес в эмали лечится быстро. Дошёл до пульпы — это уже лечение каналов. Осмотр раз в полгода.'],
];
export function draw(g, t) {
  const i = Math.min(5, Math.floor(t / SL)), lt = t - i * SL; const [lab, ti, tx, layer, anc] = SLIDES[i];
  cbg(g);
  // 3D-состояние
  const cut = i >= 1 && i <= 4;
  const sp = cut ? io(seg(lt, .0, .9)) : 0; // на каждом слайде разрез раскрывается заново (короткая анимация входа)
  const s0 = cut ? 1 : 0;
  T.front.position.set(-4.2 * s0, .4 * s0, 1.4 * s0); T.front.visible = !cut;
  T.jaw.visible = i === 4; T.jaw.position.y = lerp(-3, 0, io(seg(lt, .2, 1.4)));
  T.root.rotation.y = cut ? lerp(.5, 0, sp) + Math.sin(lt * .8) * .06 : lt * .55 + (i === 5 ? 1.2 : 0);
  const yaw = cut ? .22 : 0, d = cut ? (i === 4 ? 20.5 : 19.5) : 19.5, cy = cut ? 2.6 : 2.0, ty = i === 4 ? .1 : .2;
  S.cam.position.set(Math.sin(yaw) * d, cy, Math.cos(yaw) * d); S.cam.lookAt(0, ty, 0);
  const pulse = .5 + .5 * Math.sin(lt * 4), on = seg(lt, .8, 1.4);
  hl(M.enamelCut, layer === 'enamel' ? on * (.4 + .3 * pulse) : 0, 0xbfe3ff); hl(M.dentin, layer === 'dentin' || layer === 'roots' ? on * (.35 + .25 * pulse) : 0, 0xfff0c0);
  hl(M.pulp, layer === 'pulp' ? on * (.5 + .4 * pulse) : 0, 0xff5a40); hl(M.nerve, layer === 'pulp' ? on * (.6 + .4 * pulse) : 0, 0xffe080); hl(M.gum, layer === 'roots' ? on * (.25 + .2 * pulse) : 0, 0xff9aa0);
  S.R.render(S.scene, S.cam);
  // лёгкий «вход» кадра 3D
  g.save(); g.globalAlpha = out(seg(lt, 0, .5)); g.translate(0, (1 - out(seg(lt, 0, .6))) * 30); g.drawImage(S.canvas, 0, 0); g.restore();
  // выноска к слою
  if (anc) { const [sx, sy] = proj(S.cam, T.root, ...anc), p = out(seg(lt, .9, 1.4)), r = (Math.max(0, lt - .9) * .9) % 1;
    g.save(); g.globalAlpha = p * (1 - r); g.strokeStyle = E.spruce; g.lineWidth = 3; g.beginPath(); g.arc(sx, sy, 14 + r * 40, 0, 7); g.stroke();
    g.globalAlpha = p; g.fillStyle = E.spruce; g.beginPath(); g.arc(sx, sy, 11, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sx, sy, 5, 0, 7); g.fill(); g.restore(); }
  head(g, lt, i + 1, 6, lab, ti, { size: i === 0 || i === 5 || i === 4 ? 76 : 96 });
  // подложка под текст для читаемости
  g.save(); g.globalAlpha = out(seg(lt, .4, 1)); g.fillStyle = 'rgba(251,249,246,.9)'; g.beginPath(); g.roundRect(MG - 30, Y1 - 320, W - 2 * MG + 60, 220, 28); g.fill(); g.restore();
  body(g, lt, tx, { y: Y1 - 252, size: 34 });
  foot(g, lt, '@dr.ilmir · стоматолог в Астане', { swipe: i < 5 });
}
