// Премиальный визуальный язык (ролики 07–08): чёрный, шампань-золото, плёночное зерно, тонкие линии
import { W, H, C, SERIF, SANS, clamp, lerp, seg, ease, win, rnd, img, text, font, wrapLines, rr, pill } from './lib.js';
export const L = { ink: '#0a0a0c', ink2: '#141317', ch1: '#f7e8c9', ch2: '#d8b57b', ch3: '#a47a43', mute: 'rgba(247,232,201,.62)', line: 'rgba(216,181,123,.55)' };

export function champ(g, x0, y0, x1, y1) { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, L.ch1); gr.addColorStop(.5, L.ch2); gr.addColorStop(1, L.ch3); return gr; }
export function noir(g, cx = W / 2, cy = H * .45, warm = .22) {
  g.fillStyle = L.ink; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, H * .7); gr.addColorStop(0, `rgba(120,92,55,${warm})`); gr.addColorStop(.5, 'rgba(40,32,24,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
export function vig(g, a = .7) { const gr = g.createRadialGradient(W / 2, H / 2, H * .22, W / 2, H / 2, H * .72); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
// плёночное зерно (8 заранее сгенерированных тайлов)
let grainTiles = null;
export function grain(g, t, a = .06) {
  if (!grainTiles) { grainTiles = []; const r = rnd(7); for (let k = 0; k < 8; k++) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); grainTiles.push(c); } }
  const tile = grainTiles[Math.floor(t * 24) % 8]; g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay';
  for (let y = 0; y < H; y += 256) for (let x = 0; x < W; x += 256) g.drawImage(tile, x, y); g.restore();
}
// золотая пыль
export function dust(g, t, a = .8, n = 70, seed = 3) {
  const r = rnd(seed); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, y0 = r() * H, sp = 8 + r() * 26, z = .3 + r() * .9, ph = r() * 7;
    const x = (x0 + Math.sin(t * .4 + ph) * 30 * z + t * 6 * z) % W, y = ((y0 - t * sp * z) % H + H) % H;
    const tw = .5 + .5 * Math.sin(t * 2.2 + ph * 3), s = 1.2 + z * 3.2;
    const gr = g.createRadialGradient(x, y, 0, x, y, s * 4); gr.addColorStop(0, `rgba(255,226,170,${a * tw * .9 * z})`); gr.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, s * 4, 0, 7); g.fill();
  }
  g.restore();
}
// горизонтальный анаморфный блик
export function streak(g, x, y, w, a = 1, h = 6) {
  if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
  const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, 'rgba(255,210,150,0)'); gr.addColorStop(.5, 'rgba(255,236,200,.95)'); gr.addColorStop(1, 'rgba(255,210,150,0)');
  g.fillStyle = gr; g.fillRect(x - w / 2, y - h / 2, w, h); g.globalAlpha = a * .5; g.fillRect(x - w / 4, y - h * 2, w / 2, h * 4);
  const rg = g.createRadialGradient(x, y, 0, x, y, 90); rg.addColorStop(0, 'rgba(255,240,215,.9)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); g.globalAlpha = a; g.fillStyle = rg; g.beginPath(); g.arc(x, y, 90, 0, 7); g.fill(); g.restore();
}
// тонкая золотая линия, вырастающая из центра
export function hair(g, x, y, w, p, a = 1) { if (p <= 0) return; g.save(); g.globalAlpha *= a; g.fillStyle = champ(g, x - w / 2, 0, x + w / 2, 0); const ww = w * ease.io(clamp(p)); g.fillRect(x - ww / 2, y - 1, ww, 2); g.restore(); }
// разреженные капители
export function caps(g, s, x, y, o = {}) { text(g, s, x, y, { size: o.size ?? 26, weight: o.weight ?? 600, color: o.color ?? L.ch2, track: o.track ?? 9, alpha: o.alpha ?? 1, align: o.align ?? 'center' }); }
// заголовок с «проявлением» снизу вверх, слова — шампань-градиентом по *выделению*
export function reveal(g, s, x, y, t, o = {}) {
  const { size = 96, lh = 1.12, maxW = 900, align = 'center', color = L.ch1, stagger = .12, d = .9, alpha = 1 } = o;
  const lines = wrapLines(g, s.replace(/\*/g, ''), maxW, size, SERIF, 400); const raw = s.split('\n').join(' \n ').split(' ');
  let wi = 0; const hiSet = new Set(); s.replace(/\n/g, ' ').split(' ').filter(Boolean).forEach((w, i) => { if (/\*/.test(w)) hiSet.add(i); });
  g.save(); g.globalAlpha *= alpha; font(g, size, SERIF, 400);
  lines.forEach((ln, li) => {
    const p = ease.out(seg(t, li * stagger, li * stagger + d)); const cy = y + li * size * lh;
    const words = ln.split(' '); const sp = g.measureText(' ').width; const ws = words.map(w => g.measureText(w).width); const tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
    let cx = align === 'center' ? x - tot / 2 : x;
    g.save(); g.beginPath(); g.rect(0, cy - size * 1.05, W, size * 1.5); g.clip(); g.globalAlpha *= clamp(p * 1.4);
    words.forEach((w, i) => { const hi = hiSet.has(wi++); g.fillStyle = hi ? champ(g, cx, cy - size, cx + ws[i], cy) : color; g.textAlign = 'left'; g.fillText(w, cx, cy + (1 - p) * size * .9); cx += ws[i] + sp; });
    g.restore();
  });
  g.restore(); return y + (lines.length - 1) * size * lh;
}
// шиммер по тексту (световая полоса)
export function shimmer(g, x, y, w, h, t, period = 3) { const p = (t % period) / period; const sx = x - 200 + (w + 400) * p; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(sx - 120, 0, sx + 120, 0); gr.addColorStop(0, 'rgba(255,240,210,0)'); gr.addColorStop(.5, 'rgba(255,240,210,.35)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore(); }
// монограмма dr.ilmir
export function monogram(g, x, y, s = 1, a = 1) {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  g.strokeStyle = champ(g, -60, -60, 60, 60); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 50, 0, 7); g.globalAlpha *= .5; g.stroke(); g.globalAlpha /= .5;
  text(g, 'İ', 0, 26, { size: 70, fam: SERIF, color: L.ch1 }); g.restore();
}
export function letterbox(g, p, h = 150) { if (p <= 0) return; g.fillStyle = '#000'; g.fillRect(0, 0, W, h * p); g.fillRect(0, H - h * p, W, h * p); }
// Ильмир на чёрном с тёплым контровым светом
export function luxPhoto(g, x, y, h, a = 1) {
  const im = img('real_soft'); if (!im) return; const w = im.width * h / im.height;
  g.save(); g.globalAlpha *= a;
  const gr = g.createRadialGradient(x, y - h * .62, 0, x, y - h * .62, h * .62); gr.addColorStop(0, 'rgba(216,181,123,.42)'); gr.addColorStop(.6, 'rgba(120,90,50,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(x - h, y - h * 1.3, h * 2, h * 1.3);
  g.filter = 'contrast(1.05) saturate(.9)'; g.drawImage(im, x - w / 2, y - h, w, h); g.filter = 'none';
  const sh = g.createLinearGradient(0, y - h * .3, 0, y); sh.addColorStop(0, 'rgba(10,10,12,0)'); sh.addColorStop(1, 'rgba(10,10,12,1)'); g.fillStyle = sh; g.fillRect(x - w / 2 - 4, y - h * .3, w + 8, h * .3 + 2);
  g.restore();
}
// Премиальная финальная карточка (≈3,5 с)
export function luxEnd(g, t, o = {}) {
  const { code = 'ЗУБЫ', title = 'Премиум-качество.\n*Честная цена.*', kzTitle = 'Премиум сапа. Әділ баға.', line1 = 'Все зубы под ключ', price = '300 000 ₸', line2 = 'или 25 000 ₸/мес · Kaspi 0-0-12', line2kz = 'Барлық тіс — 300 000 ₸ · айына 25 000 ₸', note = 'до 31 декабря · осталось 10 мест', titleSize = 88 } = o;
  noir(g, W * .7, H * .4, .3); dust(g, t + 20, .5, 40, 11);
  const sl = ease.out(seg(t, 0, 1.1)); luxPhoto(g, 865 + (1 - sl) * 60, 1410, 700, sl);
  monogram(g, 130, 230, .8, seg(t, 0, .5)); caps(g, 'DR.ILMIR · АСТАНА', 210, 240, { align: 'left', size: 24, alpha: seg(t, .1, .6) });
  hair(g, W / 2, 330, W - 140, seg(t, .1, .9), .7);
  reveal(g, title, 70, 450, t - .2, { size: titleSize, align: 'left', maxW: 940 });
  let y = 470;
  text(g, kzTitle, 74, 600, { size: 30, weight: 500, color: L.mute, align: 'left', alpha: seg(t, .8, 1.3) });
  const k = seg(t, .9, 1.4);
  caps(g, line1.toUpperCase(), 74, y + 300, { align: 'left', size: 26, alpha: k, color: L.ch1 });
  g.save(); g.globalAlpha = k; font(g, 112, SERIF, 400); g.fillStyle = champ(g, 74, y + 330, 600, y + 430); g.textAlign = 'left'; g.fillText(price, 70, y + 430); const pw = g.measureText(price).width; g.restore();
  if (k > 0) shimmer(g, 70, y + 330, pw + 10, 120, t, 2.6);
  text(g, line2, 74, y + 495, { size: 34, weight: 600, color: L.ch1, align: 'left', alpha: seg(t, 1.1, 1.6) });
  text(g, line2kz, 74, y + 540, { size: 25, weight: 500, color: L.mute, align: 'left', alpha: seg(t, 1.2, 1.7) });
  // CTA
  const b = ease.out(seg(t, 1.5, 2.1)); const cy = 1500;
  g.save(); g.globalAlpha = b; g.translate(0, (1 - b) * 30);
  g.shadowColor = 'rgba(216,181,123,.5)'; g.shadowBlur = 40; pill(g, 70, cy - 70, W - 140, 140, champ(g, 0, cy - 70, W, cy + 70), { r: 70 }); g.shadowBlur = 0;
  g.fillStyle = '#25d366'; g.beginPath(); g.arc(150, cy, 30, 0, 7); g.fill(); text(g, '✆', 150, cy + 13, { size: 36, weight: 700, color: '#fff' });
  text(g, `WhatsApp · напишите «${code}»`, W / 2 + 35, cy + 4, { size: 44, weight: 800, color: L.ink });
  text(g, `«${code}» деп жазыңыз · ответим за 5 минут`, W / 2 + 35, cy + 44, { size: 24, weight: 600, color: 'rgba(10,10,12,.7)' });
  g.restore(); if (b >= 1) shimmer(g, 70, cy - 70, W - 140, 140, t, 2.2);
  caps(g, note.toUpperCase(), W / 2, cy + 130, { size: 22, color: L.ch2, alpha: seg(t, 1.9, 2.3), track: 6 });
  text(g, 'Имеются противопоказания, необходима консультация специалиста. Лицензия № ____', W / 2, 1700, { size: 20, weight: 500, color: 'rgba(247,232,201,.4)' });
  text(g, 'Қарсы көрсетілімдері бар, маманның кеңесі қажет', W / 2, 1728, { size: 20, weight: 500, color: 'rgba(247,232,201,.4)' });
}
