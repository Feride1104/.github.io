// «Журнальный» премиум-стиль dr.ilmir: фарфоровый фон, глубокий зелёный, терракота, строгая сетка
import { W, H, SERIF, SANS, clamp, lerp, seg, ease, img, text, font, wrapLines, pill } from './lib.js';
export const E = { bone: '#f3efe9', paper: '#fbf9f6', stone: '#e3dbd0', sand: '#cdbba6', spruce: '#22403a', spruce2: '#34574f', sage: '#a3b8ab', mist: '#dfe6e1', clay: '#bf7c5e', ink: '#1d2421', mute: 'rgba(29,36,33,.55)', line: 'rgba(29,36,33,.18)' };
export const M = 84; // поле сетки
export const io = ease.io, out = ease.out;

export function eBg(g, c = E.bone) { g.fillStyle = c; g.fillRect(0, 0, W, H); }
// маленькая подпись: линия + капители
export function eLabel(g, s, x, y, a = 1, o = {}) {
  const { color = E.spruce, size = 24, line = true, align = 'left' } = o; if (a <= 0) return;
  g.save(); g.globalAlpha *= a; let tx = x;
  if (line && align === 'left') { g.fillStyle = color; g.fillRect(x, y - size * .35, 44 * out(clamp(a)), 2); tx = x + 62; }
  text(g, s.toUpperCase(), tx, y, { size, weight: 600, color, track: 6, align }); g.restore();
}
// тонкая горизонтальная линия, растущая слева
export function eRule(g, x, y, w, p, color = E.line) { if (p <= 0) return; g.fillStyle = color; g.fillRect(x, y, w * io(clamp(p)), 2); }
// заголовок-антиква: строки проявляются из-под маски, *слово* — акцентным цветом
export function eTitle(g, s, x, y, t, o = {}) {
  const { size = 96, lh = 1.1, maxW = W - 2 * M, color = E.ink, hi = E.clay, align = 'left', stagger = .1, d = .8 } = o;
  const lines = wrapLines(g, s.replace(/\*/g, ''), maxW, size, SERIF, 400);
  const hiSet = new Set(); s.replace(/\n/g, ' ').split(' ').filter(Boolean).forEach((w, i) => { if (/\*/.test(w)) hiSet.add(i); });
  let wi = 0; font(g, size, SERIF, 400);
  lines.forEach((ln, li) => {
    const p = out(seg(t, li * stagger, li * stagger + d)), cy = y + li * size * lh;
    const words = ln.split(' '), sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
    let cx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
    g.save(); g.beginPath(); g.rect(0, cy - size * 1.05, W, size * 1.45); g.clip();
    words.forEach((w, i) => { g.fillStyle = hiSet.has(wi++) ? hi : color; g.textAlign = 'left'; g.globalAlpha = clamp(p * 1.5); g.fillText(w, cx, cy + (1 - p) * size); cx += ws[i] + sp; });
    g.restore();
  });
  return y + (lines.length - 1) * size * lh;
}
export function eText(g, s, x, y, a, o = {}) { const { size = 34, color = E.mute, weight = 500, maxW = W - 2 * M, lh = 1.35, align = 'left' } = o; if (a <= 0) return y; const ls = wrapLines(g, s, maxW, size, SANS, weight); ls.forEach((l, i) => text(g, l, x, y + i * size * lh, { size, weight, color, align, alpha: a })); return y + (ls.length - 1) * size * lh; }
export function eIndex(g, n, tot, x, y, a = 1, color = E.spruce) { text(g, String(n).padStart(2, '0'), x, y, { size: 30, weight: 700, color, align: 'left', alpha: a }); text(g, ` / ${String(tot).padStart(2, '0')}`, x + 40, y, { size: 30, weight: 500, color: E.mute, align: 'left', alpha: a }); }
// маски-рамки
export function archPath(g, x, y, w, h) { const r = w / 2; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); }
export function roundPath(g, x, y, w, h, r = 40) { g.beginPath(); g.roundRect(x, y, w, h, r); }
// нарисовать картинку «cover» в прямоугольник (с опц. кадрированием источника)
export function cover(g, im, x, y, w, h, o = {}) {
  if (!im) return; const { zoom = 1, fx = .5, fy = .5, src = null } = o;
  const [sx0, sy0, sw0, sh0] = src || [0, 0, im.width, im.height];
  const sc = Math.max(w / sw0, h / sh0) * zoom, dw = sw0 * sc, dh = sh0 * sc;
  g.drawImage(im, sx0, sy0, sw0, sh0, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh);
}
export function framed(g, shape, x, y, w, h, fn, o = {}) {
  g.save(); if (o.shadow !== false) { g.shadowColor = 'rgba(40,30,20,.16)'; g.shadowBlur = 50; g.shadowOffsetY = 18; (shape === 'arch' ? archPath : roundPath)(g, x, y, w, h, o.r); g.fillStyle = o.fill || E.stone; g.fill(); g.shadowColor = 'transparent'; }
  (shape === 'arch' ? archPath : roundPath)(g, x, y, w, h, o.r); g.clip(); fn(); g.restore();
}
// кадр клипа по секунде
export function clipImg(key, s, n, fps = 24) { return img(`${key}_${Math.max(0, Math.min(n - 1, Math.floor(s * fps)))}`); }
export function clipImages(key, dir, n) { return Object.fromEntries(Array.from({ length: n }, (_, i) => [`${key}_${i}`, `${dir}/${String(i + 1).padStart(3, '0')}.jpg`])); }
// кнопка WhatsApp
export function eCTA(g, x, y, w, code, a = 1, o = {}) {
  if (a <= 0) return; const { dark = true, h = 132 } = o; g.save(); g.globalAlpha *= a; g.translate(0, (1 - out(a)) * 24);
  pill(g, x, y, w, h, dark ? E.spruce : E.paper, { r: h / 2 });
  g.fillStyle = '#25d366'; g.beginPath(); g.arc(x + h / 2, y + h / 2, h * .3, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(x + h / 2, y + h / 2, h * .15, .3, 5.9); g.stroke();
  text(g, `Напишите «${code}» в WhatsApp`, x + h + 10, y + h / 2 + 2, { size: 42, weight: 700, color: dark ? E.paper : E.ink, align: 'left' });
  text(g, `«${code}» деп жазыңыз · ответим за 5 минут`, x + h + 10, y + h / 2 + 40, { size: 24, weight: 500, color: dark ? 'rgba(251,249,246,.7)' : E.mute, align: 'left' });
  g.restore();
}
export function eLegal(g, y = 1800, a = 1, color = E.mute) {
  text(g, 'Имеются противопоказания, необходима консультация специалиста. Лицензия № ____', W / 2, y, { size: 20, weight: 500, color, alpha: a });
  text(g, 'Қарсы көрсетілімдері бар, маманның кеңесі қажет', W / 2, y + 28, { size: 20, weight: 500, color, alpha: a });
}
export function brand(g, x, y, a = 1, color = E.ink) { text(g, 'dr.ilmir', x, y, { size: 44, fam: SERIF, color, align: 'left', alpha: a }); text(g, 'СТОМАТОЛОГИЯ · АСТАНА', x + 170, y - 4, { size: 18, weight: 600, color: E.mute, align: 'left', track: 5, alpha: a }); }
// Финальная карточка (≈3,5 с)
export function eEnd(g, t, o = {}) {
  const { code = 'ЗУБЫ', label = 'Все зубы под ключ', title = 'Премиум-\nкачество.\n*Честная\nцена.*', kzTitle = 'Премиум емдеу — әділ баға', price = '300 000 ₸', monthly = 'или 25 000 ₸/мес · Kaspi 0-0-12', monthlyKz = 'немесе айына 25 000 ₸', note = 'До 31 декабря · 10 мест', titleSize = 88, priceLabel = 'Цена' } = o;
  eBg(g, E.bone);
  // арка с фото справа
  const ap = out(seg(t, 0, .9)), ax = 600, ay = 290, aw = 396, ah = 700;
  g.save(); g.globalAlpha = ap; g.translate(0, (1 - ap) * 40);
  framed(g, 'arch', ax, ay, aw, ah, () => { g.fillStyle = E.sage; g.fillRect(ax, ay, aw, ah); const im = img('real_soft'); if (im) { const h = ah * 1.06, w = im.width * h / im.height; g.drawImage(im, ax + aw / 2 - w / 2, ay + ah - h + 40, w, h); } }, { fill: E.sage });
  g.restore();
  brand(g, M, 170, seg(t, 0, .4)); eRule(g, M, 210, W - 2 * M, seg(t, .05, .7));
  eLabel(g, label, M, 330, seg(t, .1, .5), { color: E.clay });
  const yb = eTitle(g, title, M, 450, t - .15, { size: titleSize, maxW: 500 });
  text(g, kzTitle, M, yb + 70, { size: 26, weight: 500, color: E.mute, align: 'left', alpha: seg(t, .7, 1.1) });
  // цена
  const k = seg(t, .8, 1.3); eRule(g, M, 1100, W - 2 * M, k, E.line);
  text(g, priceLabel.toUpperCase(), M, 1160, { size: 22, weight: 600, color: E.mute, track: 6, align: 'left', alpha: k });
  text(g, price, M, 1275, { size: 120, fam: SERIF, color: E.spruce, align: 'left', alpha: k });
  text(g, monthly, M + 4, 1335, { size: 34, weight: 600, color: E.ink, align: 'left', alpha: seg(t, 1, 1.4) });
  text(g, monthlyKz, M + 4, 1375, { size: 24, weight: 500, color: E.mute, align: 'left', alpha: seg(t, 1.05, 1.45) });
  // плашка «до 31 декабря»
  const n = seg(t, 1.1, 1.5); if (n > 0) { g.save(); g.globalAlpha = n; font(g, 26, SANS, 600); const nw = g.measureText(note.toUpperCase()).width + 60 + note.length * 4; pill(g, M, 1410, nw, 60, E.mist, { r: 30 }); text(g, note.toUpperCase(), M + nw / 2, 1449, { size: 22, weight: 700, color: E.spruce, track: 4 }); g.restore(); }
  eCTA(g, M, 1520, W - 2 * M, code, out(seg(t, 1.4, 1.9)));
  eLegal(g, 1760, seg(t, 1.6, 2));
}
// подпись под кадром: метка/индекс, заголовок, KZ (окно a0..a1 по времени t)
export function eCap(g, t, a0, a1, o = {}) {
  const { label = null, idx = null, tot = 4, title = '', kz = '', y = 1560, size = 72, sub = null } = o;
  if (t < a0 || t > a1) return; const w = Math.min(seg(t, a0, a0 + .3), 1 - seg(t, a1 - .25, a1));
  g.save(); g.globalAlpha = w;
  if (idx) { eIndex(g, idx, tot, M, y - 60, 1); eRule(g, M + 170, y - 70, W - 2 * M - 170, seg(t, a0, a1), E.clay); }
  else if (label) eLabel(g, label, M, y - 60, 1, { color: E.clay });
  const yb = eTitle(g, title, M, y + 40, t - a0, { size });
  let yy = yb + size * .8 + 8;
  if (sub) { text(g, sub, M, yy, { size: 32, weight: 500, color: E.ink, align: 'left' }); yy += 44; }
  if (kz) text(g, kz, M, yy, { size: 26, weight: 500, color: E.mute, align: 'left' });
  g.restore();
}
// кадр клипа в скруглённой рамке
export function eFrame(g, key, n, s, x, y, w, h, o = {}) { framed(g, 'round', x, y, w, h, () => { g.fillStyle = o.fill || '#000'; g.fillRect(x, y, w, h); g.filter = o.filter || 'saturate(.9) contrast(1.03)'; cover(g, clipImg(key, s, n), x, y, w, h, o); g.filter = 'none'; }, { r: o.r ?? 44 }); }
