// Детские рилсы (09–12): светлый «молочный» стиль, мягкие формы, Ильмир на фото
import { W, H, C, SERIF, SANS, HAND, clamp, lerp, seg, ease, win, rnd, img, text, kz, pill, rr, wrapLines, font, photo, sparkle, kinetic } from './lib.js';
export const K = { bg: '#fdf6ec', bg2: '#f6e9d8', ink: '#1d2a4a', coral: '#ff7a6b', mint: '#6fcfb3', sky: '#8cc4ff', sun: '#ffc94d', lilac: '#b9a6ff', mute: 'rgba(29,42,74,.6)' };
export function kbg(g, t, o = {}) {
  const { top = K.bg, bot = K.bg2 } = o; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // мягкие плавающие пятна
  const blobs = [[160, 380, 220, K.sky], [930, 620, 260, K.sun], [120, 1500, 280, K.mint], [960, 1700, 240, K.lilac]];
  g.save(); g.globalAlpha = .18; for (const [x, y, r, c] of blobs) { g.fillStyle = c; g.beginPath(); g.arc(x + Math.sin(t * .6 + x) * 25, y + Math.cos(t * .5 + y) * 25, r, 0, 7); g.fill(); } g.restore();
  // конфетти-точки
  const rr_ = rnd(4); g.save(); for (let i = 0; i < 26; i++) { const x = rr_() * W, y = (rr_() * H + t * 20 * (rr_() + .3)) % H, c = [K.coral, K.mint, K.sky, K.sun, K.lilac][i % 5]; g.globalAlpha = .35; g.fillStyle = c; g.beginPath(); g.arc(x, y, 6 + rr_() * 6, 0, 7); g.fill(); } g.restore();
}
// верхняя плашка рилса
export function ktag(g, s, t, a0 = 0) { const p = ease.back(seg(t, a0, a0 + .4)); if (p <= 0) return; g.save(); g.translate(W / 2, 170); g.scale(p, p); font(g, 30, SANS, 800); const w = g.measureText(s).width + 80; pill(g, -w / 2, -36, w, 72, K.ink, { r: 36 }); text(g, s, 0, 11, { size: 30, weight: 800, color: '#fff' }); g.restore(); }
// заголовок: крупный, тёмный, *выделение* коралловым маркером
export function khead(g, ru, kzs, y, t, o = {}) {
  const { size = 90, maxW = 940 } = o;
  const lines = wrapLines(g, ru.replace(/\*/g, ''), maxW, size, SANS, 900);
  // маркер под выделенными словами
  const hiWords = new Set((ru.match(/\*([^*]+)\*/g) || []).flatMap(m => m.replace(/\*/g, '').split(' ')));
  lines.forEach((ln, i) => {
    const p = ease.back(seg(t, i * .12, i * .12 + .45)); const cy = y + i * size * 1.08;
    font(g, size, SANS, 900); const words = ln.split(' '); const sp = g.measureText(' ').width; const ws = words.map(w => g.measureText(w).width); const tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
    let cx = W / 2 - tot / 2;
    g.save(); g.globalAlpha = clamp(p * 2); g.translate(0, (1 - p) * 40);
    words.forEach((w, j) => { if (hiWords.has(w)) { const m = ease.out(seg(t, .5 + i * .12, .9 + i * .12)); g.fillStyle = K.sun; g.beginPath(); g.roundRect(cx - 10, cy - size * .42, (ws[j] + 20) * m, size * .5, 12); g.fill(); } cx += ws[j] + sp; });
    text(g, ln, W / 2, cy, { size, weight: 900, color: K.ink }); g.restore();
  });
  const bottom = y + (lines.length - 1) * size * 1.08;
  if (kzs) text(g, kzs, W / 2, bottom + 70, { size: 32, weight: 600, color: K.mute, alpha: seg(t, .5, .9) });
  return bottom + 70;
}
export function kcard(g, x, y, w, h, fill = '#fff', o = {}) { pill(g, x, y, w, h, fill, { r: o.r ?? 40, shadow: o.shadow ?? 30 }); }
export function stampX(g, x, y, s, p, color = K.coral) {
  if (p <= 0) return; const e = ease.back(clamp(p)); g.save(); g.translate(x, y); g.scale(s * (1.8 - .8 * e), s * (1.8 - .8 * e)); g.globalAlpha = clamp(p * 2); g.rotate(-.12);
  g.strokeStyle = color; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(-40, -40); g.lineTo(40, 40); g.moveTo(40, -40); g.lineTo(-40, 40); g.stroke(); g.restore();
}
export function check(g, x, y, s, p, color = K.mint) {
  if (p <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = color; g.beginPath(); g.arc(0, 0, 44 * ease.back(clamp(p * 1.5)), 0, 7); g.fill();
  const q = seg(p, .3, 1); g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-18, 0); if (q > 0) g.lineTo(-18 + 12 * Math.min(1, q * 2), 14 * Math.min(1, q * 2)); if (q > .5) g.lineTo(-6 + 26 * (q - .5) * 2, 14 - 34 * (q - .5) * 2); g.stroke(); g.restore();
}
export function star(g, x, y, r, color, rot = 0, a = 1) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.fillStyle = color; g.beginPath(); for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? r * .45 : r; g.lineTo(Math.cos(i * Math.PI / 5 - Math.PI / 2) * rr2, Math.sin(i * Math.PI / 5 - Math.PI / 2) * rr2); } g.closePath(); g.fill(); g.restore(); }
// финал рилса (≈3 с)
export function kidEnd(g, t, o = {}) {
  const { line = 'Детский стоматолог в Астане', sub = 'Астанадағы балалар стоматологы' } = o;
  kbg(g, t + 5, { top: '#fff8ef', bot: '#f3e3cf' });
  const sl = ease.out(seg(t, 0, .6));
  g.save(); g.globalAlpha = sl; g.fillStyle = K.sun; g.beginPath(); g.arc(W / 2, 1080, 380, 0, 7); g.globalAlpha = .35 * sl; g.fill(); g.restore();
  photo(g, W / 2, 1420 + (1 - sl) * 120, 860, { alpha: sl });
  for (let i = 0; i < 6; i++) star(g, W / 2 + Math.cos(i * 1.05 + t) * 430, 1050 + Math.sin(i * 1.05 + t) * 300, 20 + (i % 3) * 8, [K.coral, K.mint, K.sky, K.sun, K.lilac, K.coral][i], t * (i % 2 ? 1 : -1), sl);
  text(g, 'dr.ilmir', W / 2, 260, { size: 64, fam: SERIF, color: K.ink, alpha: seg(t, 0, .3) });
  text(g, line, W / 2, 360, { size: 54, weight: 900, color: K.ink, alpha: seg(t, .1, .4) });
  text(g, sub, W / 2, 415, { size: 30, weight: 600, color: K.mute, alpha: seg(t, .15, .45) });
  const b = ease.back(seg(t, .5, .9)); const pulse = 1 + .04 * Math.sin(t * 8) * seg(t, 1, 1.2);
  g.save(); g.translate(W / 2, 1530); g.scale(b * pulse, b * pulse); pill(g, -440, -80, 880, 160, '#25d366', { shadow: 30, r: 80 });
  text(g, 'Напишите «ДЕТИ» в WhatsApp', 0, 0, { size: 50, weight: 900, color: '#063b1e' }); text(g, '«ДЕТИ» деп жазыңыз · подберём время', 0, 48, { size: 27, weight: 700, color: '#063b1e' }); g.restore();
  text(g, 'Имеются противопоказания, необходима консультация специалиста. Лицензия № ____', W / 2, 1680, { size: 21, weight: 500, color: K.mute });
  text(g, 'Қарсы көрсетілімдері бар, маманның кеңесі қажет', W / 2, 1710, { size: 21, weight: 500, color: K.mute });
}
export { photo, text, kz, pill, sparkle };
