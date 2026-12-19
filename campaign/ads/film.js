// «Киношный» монтаж: плавное видео (смешивание соседних кадров), медленный наезд, растворения, аккуратные субтитры
import { W, H, SERIF, SANS, clamp, lerp, seg, ease, text, img, wrapLines } from './lib.js';
import { cover, E, M } from './edit.js';
const out = ease.out, io = ease.io;
// кадр исходника в момент s (с) с подмешиванием следующего — движение без «ступенек»
export function vid(g, key, n, s, a = 1, o = {}) {
  if (a <= 0) return; const fps = o.fps || 24, f = clamp(s * fps, 0, n - 1), i = Math.floor(f), fr = f - i;
  const { zoom = 1.0, fx = .5, fy = .5, x = 0, y = 0, w = W, h = H, filter = 'saturate(1.02) contrast(1.02)' } = o;
  g.save(); g.globalAlpha = a; g.filter = filter;
  cover(g, img(`${key}_${i}`), x, y, w, h, { zoom, fx, fy });
  if (fr > .05 && i + 1 < n) { g.globalAlpha = a * fr; cover(g, img(`${key}_${i + 1}`), x, y, w, h, { zoom, fx, fy }); }
  g.filter = 'none'; g.restore();
}
// виньетка снизу/сверху для читаемости
export function grade(g, top = .35, bottom = .55) {
  let gr = g.createLinearGradient(0, 0, 0, 520); gr.addColorStop(0, `rgba(10,14,12,${top})`); gr.addColorStop(1, 'rgba(10,14,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 520);
  gr = g.createLinearGradient(0, H - 760, 0, H); gr.addColorStop(0, 'rgba(10,14,12,0)'); gr.addColorStop(1, `rgba(10,14,12,${bottom})`); g.fillStyle = gr; g.fillRect(0, H - 760, W, 760);
}
// субтитр: строки появляются мягко, без рывков
export function sub(g, t, a0, a1, s, o = {}) {
  if (t < a0 - .01 || t > a1) return; const { y = 1600, size = 46, w = 860 } = o;
  const a = Math.min(seg(t, a0, a0 + .45), 1 - seg(t, a1 - .35, a1)); if (a <= 0) return;
  const ls = wrapLines(g, s, w, size, SANS, 600); const lh = size * 1.32;
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 2;
  ls.forEach((l, i) => { const la = clamp((a * 1.6) - i * .3); text(g, l, W / 2, y + (i - (ls.length - 1)) * lh + (1 - out(la)) * 14, { size, weight: 600, color: '#fff', alpha: la }); });
  g.restore();
}
// титр главы: маленькая метка + серифный заголовок, слева
export function chapter(g, t, a0, a1, label, title, o = {}) {
  if (t < a0 || t > a1) return; const { y = 300, size = 92 } = o;
  const a = Math.min(seg(t, a0, a0 + .6), 1 - seg(t, a1 - .5, a1)); if (a <= 0) return;
  const lines = title.split('\n'); g.font = `400 ${size}px ${SERIF}`; const tw = Math.max(...lines.map((l) => g.measureText(l).width), 360);
  const px = M - 40, py = y - size - 90, pw = tw + 80, ph = size + 90 + (lines.length - 1) * size * 1.08 + size * .55;
  g.save(); g.globalAlpha = a; g.translate(0, (1 - out(a)) * 18);
  g.shadowColor = 'rgba(20,30,25,.25)'; g.shadowBlur = 40; g.shadowOffsetY = 12; g.fillStyle = 'rgba(251,249,246,.93)'; g.beginPath(); g.roundRect(px, py, pw * out(a), ph, 30); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = E.clay; const ly = y - size * .86 - 24; g.fillRect(M, ly - 10, 44 * out(a), 3);
  text(g, label.toUpperCase(), M + 60, ly, { size: 24, weight: 700, color: E.clay, align: 'left', track: 4 });
  lines.forEach((l, i) => { const la = clamp(a * 1.5 - i * .25); text(g, l, M, y + i * size * 1.08, { size, fam: SERIF, color: E.ink, align: 'left', alpha: la }); });
  g.restore();
}
// нижняя плашка «имя / роль»
export function lower(g, t, a0, a1, name, role) {
  if (t < a0 || t > a1) return; const a = Math.min(seg(t, a0, a0 + .5), 1 - seg(t, a1 - .4, a1)); const x = M, y = 1560;
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(251,249,246,.96)'; const w = 560 * out(a); g.beginPath(); g.roundRect(x, y, w, 150, 24); g.fill(); g.clip();
  text(g, name, x + 36, y + 66, { size: 46, fam: SERIF, color: E.ink, align: 'left' }); text(g, role, x + 38, y + 116, { size: 28, weight: 600, color: E.mute, align: 'left' }); g.restore();
}
// индикатор этапов сверху (как оглавление)
export function steps(g, t, list, cur, a = 1) {
  if (a <= 0) return; const x0 = M, w = W - 2 * M, n = list.length, gap = 10, sw = (w - gap * (n - 1)) / n;
  g.save(); g.globalAlpha = a;
  list.forEach((s, i) => { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(x0 + i * (sw + gap), 150, sw, 6, 3); g.fill();
    const p = clamp(cur - i); if (p > 0) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0 + i * (sw + gap), 150, sw * p, 6, 3); g.fill(); } });
  g.restore();
}
export { io, out };
