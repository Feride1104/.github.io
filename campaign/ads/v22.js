// 3D-ролик «Как устроен зуб» (~26 с) — с Ильмиром в кружке
import { W, H, SERIF, SANS, clamp, lerp, seg, ease, text, img, wrapLines, font } from './lib.js';
import { THREE, MAT, buildTooth, makeScene, proj } from './tooth3d.js';
import { clipImages, clipImg, cover, eLabel, eTitle, E, M as MG } from './edit.js';
export const dur = 26;
export const images = clipImages('f', 'sprites/u3', 240);
let S, T, M;
const io = ease.io, out = ease.out;
export function init() { S = makeScene(); M = MAT(); T = buildTooth(M); S.scene.add(T.root); }
function hl(m, k, c = 0xffffff) { m.emissive = m.emissive || new THREE.Color(); m.userData.base = m.userData.base || m.emissive.clone(); m.emissive.copy(m.userData.base).lerp(new THREE.Color(c), clamp(k) * .55); }
function bg(g, t) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f5f2ed'); gr.addColorStop(1, '#dbe3dd'); g.fillStyle = gr; g.fillRect(0, 0, W, H); const rg = g.createRadialGradient(W / 2, 900, 0, W / 2, 900, 700); rg.addColorStop(0, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
// Ильмир в круге
function pip(g, t, x, y, r, a = 1) {
  if (a <= 0 || r <= 0) return; const s = (t * 1.0) % 9.5 + .3;
  g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(30,40,35,.25)'; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.fill(); g.shadowColor = 'transparent';
  g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); cover(g, clipImg('f', s, 240), x - r, y - r * 1.1, r * 2, r * 2.6, { fy: .3 }); g.restore();
}
function bubble(g, s, x, y, w, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(0, (1 - out(a)) * 20); const ls = wrapLines(g, s, w - 60, 34, SANS, 600); const h = ls.length * 46 + 44; g.shadowColor = 'rgba(30,40,35,.15)'; g.shadowBlur = 24; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y - h / 2, w, h, [28, 28, 28, 6]); g.fill(); g.shadowColor = 'transparent'; ls.forEach((l, i) => text(g, l, x + 30, y - h / 2 + 56 + i * 46, { size: 34, weight: 600, color: E.ink, align: 'left' })); g.restore(); }
// подпись слоя с выноской
function label(g, t, a0, k, side, ax, ay, n, ru, sub, active, showSub = active) {
  const p = out(seg(t, a0, a0 + .7)); if (p <= 0) return; const [sx, sy] = ax;
  const lx = 640, ly = ay; const ex = lx - 26;
  const al = active ? 1 : .55;
  g.save(); g.globalAlpha = al;
  g.strokeStyle = E.spruce; g.lineWidth = 2.5; g.beginPath(); g.moveTo(sx, sy); const mx = lerp(sx, ex, .5); const q = io(clamp(p * 1.4));
  const px = lerp(sx, ex, q), py = lerp(sy, ly - 14, q); g.lineTo(px, py); g.stroke();
  g.fillStyle = E.spruce; g.beginPath(); g.arc(sx, sy, 9 * p, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sx, sy, 4 * p, 0, 7); g.fill();
  const tp = seg(p, .4, 1); g.globalAlpha = al * tp;
  const al2 = side > 0 ? 'left' : 'left';
  text(g, String(n).padStart(2, '0'), lx, ly - 52, { size: 24, weight: 700, color: E.clay, align: al2, track: 3 });
  text(g, ru, lx, ly, { size: active ? 56 : 46, fam: SERIF, color: E.ink, align: al2 });
  if (showSub) { const ls = wrapLines(g, sub, 360, 28, SANS, 500); ls.forEach((l, i) => text(g, l, lx, ly + 44 + i * 36, { size: 28, weight: 500, color: E.mute, align: al2 })); }
  g.restore();
}
const LAYERS = [
  [8.6, 1, [.66, 1.78, .003], 540, 'Эмаль', 'самая твёрдая ткань в организме — сама не восстанавливается', 'enamelCut'],
  [10.8, 1, [.5, 1.35, .003], 740, 'Дентин', 'под эмалью: мягче и чувствительнее, в нём тысячи канальцев', 'dentin'],
  [13.0, 1, [.2, 1.12, .004], 940, 'Пульпа', 'нерв и сосуды — «сердце» зуба. Болит, когда кариес доходит сюда', 'pulp'],
  [15.2, 1, [.44, -.25, .003], 1150, 'Корни', 'держат зуб в челюсти, внутри — каналы с нервом', 'dentin'],
  [17.4, 1, [1.1, .74, .02], 1350, 'Десна и кость', 'обнимают корни и защищают их', 'gum'],
];
export function draw(g, t) {
  bg(g, t);
  // --- 3D
  const split = io(seg(t, 6.4, 8.4));
  T.front.position.set(-4.2 * split, .4 * split, 1.4 * split); T.front.rotation.set(0, -.9 * split, .25 * split); T.front.visible = split < .999;
  T.jaw.position.y = lerp(-6, 0, io(seg(t, 15.2, 16.6))); T.jaw.visible = t > 15.1;
  const spin = t < 6.4 ? (t - 3) * .55 : lerp(.55 * 3.4, 0, io(seg(t, 6.4, 8.4)));
  T.root.rotation.y = t < 8.4 ? spin : 0;
  const yaw = lerp(.0, .3, io(seg(t, 6.4, 8.6))) - .18 * io(seg(t, 19.6, 24)), d = lerp(15.5, 15.0, io(seg(t, 3, 8))) + io(seg(t, 15.2, 17)) * 1.0, cy = lerp(1.0, 2.4, io(seg(t, 6.4, 8.6)));
  const tx = 1.05 * io(seg(t, 6.8, 8.6)); S.cam.position.set(tx + Math.sin(yaw) * d, cy, Math.cos(yaw) * d); S.cam.lookAt(tx, .45 - .25 * io(seg(t, 15.2, 17)), 0);
  // подсветка активного слоя
  const act = LAYERS.findIndex(([a], i) => t >= a && (i === LAYERS.length - 1 ? t < 19.6 : t < LAYERS[i + 1][0]));
  const pulse = .5 + .5 * Math.sin(t * 5);
  hl(M.enamelCut, act === 0 ? .4 + .3 * pulse : 0, 0xbfe3ff); hl(M.dentin, act === 1 || act === 3 ? .35 + .25 * pulse : 0, 0xfff0c0); hl(M.pulp, act === 2 ? .5 + .4 * pulse : 0, 0xff5a40); hl(M.nerve, act === 2 || act === 3 ? .6 + .4 * pulse : 0, 0xffe080); hl(M.gum, act === 4 ? .3 + .2 * pulse : 0, 0xff9aa0);
  if (t > 2.4) { S.R.render(S.scene, S.cam); g.save(); g.globalAlpha = seg(t, 2.4, 3.2); g.drawImage(S.canvas, 0, 0); g.restore(); }
  // --- заголовок
  if (t > 3 && t < 25.6) {
    const a = Math.min(seg(t, 3.0, 3.4), 1 - seg(t, 25.2, 25.6));
    g.save(); g.globalAlpha = a; eLabel(g, 'Анатомия за 20 секунд', MG, 200, 1, { color: E.clay }); eTitle(g, 'Как устроен *зуб*', MG, 320, t - 3.1, { size: 96 }); g.restore();
  }
  // --- подписи
  if (t >= 8.6 && t < 25.6) {
    const fo = 1 - seg(t, 25.2, 25.6); g.save(); g.globalAlpha = fo;
    LAYERS.forEach(([a0, side, a3, ly, ru, sub], i) => { const scr = proj(S.cam, T.root, ...a3); label(g, t, a0, 0, side, scr, ly, i + 1, ru, sub, i === act || t >= 19.6, i === act); });
    g.restore();
  }
  // --- Ильмир: полный экран → кружок
  const k = io(seg(t, 2.3, 3.4));
  if (t < 3.4) { const r = lerp(Math.hypot(W, H) / 2 + 20, 120, k), x = lerp(W / 2, 170, k), y = lerp(H / 2, 1700, k); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); cover(g, clipImg('f', t + .3, 240), 0, 0, W, H, { fy: .35, zoom: 1.05 }); g.restore();
    if (t < 2.4) { const a = Math.min(seg(t, .2, .5), 1 - seg(t, 2.1, 2.4)); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.94)'; g.beginPath(); g.roundRect(MG, 1380, W - 2 * MG, 210, 34); g.fill(); text(g, 'Как устроен зуб?', MG + 44, 1462, { size: 56, fam: SERIF, color: E.ink, align: 'left' }); text(g, 'Покажу за 20 секунд — в 3D', MG + 46, 1530, { size: 34, weight: 600, color: E.mute, align: 'left' }); g.restore(); } }
  else {
    const big = io(seg(t, 23.2, 24.2)); const r = lerp(120, 170, big), x = lerp(170, W / 2, big), y = lerp(1700, 1560, big);
    pip(g, t, x, y, r, 1);
    bubble(g, 'Смотрите: эмаль снаружи, нерв — глубоко внутри', 320, 1700, 680, Math.min(seg(t, 3.6, 4.0), 1 - seg(t, 6.0, 6.4)));
    bubble(g, 'Пока кариес в эмали — не больно. Дошёл до пульпы — болит', 320, 1700, 680, Math.min(seg(t, 13.3, 13.7), 1 - seg(t, 15.0, 15.3)));
    bubble(g, 'Каждый слой лечится по-своему. Поэтому важно не тянуть', 320, 1700, 680, Math.min(seg(t, 20.0, 20.4), 1 - seg(t, 22.9, 23.2)));
    if (t > 24) { const a = seg(t, 24, 24.4); text(g, 'Сохраните и покажите ребёнку 📌', W / 2, 1810, { size: 40, weight: 700, color: E.ink, alpha: a }); text(g, '@dr.ilmir · стоматолог в Астане', W / 2, 1860, { size: 28, weight: 600, color: E.mute, alpha: a }); }
  }
}
