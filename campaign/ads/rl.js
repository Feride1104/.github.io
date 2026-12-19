// Нативные рилсы: видео на весь экран + разные стили подписей
import { W, H, SANS, SERIF, HAND, clamp, lerp, seg, ease, img, text, font, wrapLines, pill } from './lib.js';
import { cover, clipImg } from './edit.js';
export const EMO = '"Noto Color Emoji"';
export function full(g, key, n, s, o = {}) { cover(g, clipImg(key, s, n), 0, 0, W, H, o); }
export function shade(g, y0, y1, a = .55, top = false) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(top ? 1 : 0, 'rgba(0,0,0,0)'); gr.addColorStop(top ? 0 : 1, `rgba(0,0,0,${a})`); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); }
const F = (size, w = 900, fam = SANS) => `${w} ${size}px ${fam}, ${EMO}`;
// 1) TikTok-субтитры: слова появляются по одному, текущее — жёлтым, белый с обводкой
export function tik(g, s, x, y, t, o = {}) {
  const { size = 86, maxW = 900, per = .16, hi = '#ffe14d', lh = 1.12, upper = true } = o;
  const str = upper ? s.toUpperCase() : s; g.font = F(size); const words = str.split(' ');
  const lines = []; let line = []; for (const w of words) { const tt = [...line, w].join(' '); if (g.measureText(tt).width > maxW && line.length) { lines.push(line); line = [w]; } else line.push(w); } lines.push(line);
  let k = 0; g.save(); g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  lines.forEach((ln, li) => {
    const sp = g.measureText(' ').width, ws = ln.map(w => g.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1); let cx = x - tot / 2; const cy = y + li * size * lh;
    ln.forEach((w, i) => { const a0 = k * per, p = seg(t, a0, a0 + .12); const cur = t >= a0 && t < a0 + per * 1.4; k++; if (p <= 0) { cx += ws[i] + sp; return; }
      const sc = .7 + .3 * ease.back(p); g.save(); g.translate(cx + ws[i] / 2, cy); g.scale(sc, sc); g.font = F(size);
      g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = size * .16; g.strokeText(w, -ws[i] / 2, 0); g.fillStyle = cur ? hi : '#fff'; g.fillText(w, -ws[i] / 2, 0); g.restore(); cx += ws[i] + sp; });
  }); g.restore();
}
// 2) Instagram-стикер: плашка с текстом, лёгкий наклон и «поп»
export function sticker(g, s, x, y, p, o = {}) {
  if (p <= 0) return; const { bg = '#fff', color = '#111', size = 54, rot = -.04, pad = 28, r = 22, weight = 800 } = o;
  g.save(); g.font = F(size, weight); const w = g.measureText(s).width + pad * 2, h = size * 1.5; const e = ease.back(clamp(p));
  g.translate(x, y); g.rotate(rot); g.scale(e, e); g.globalAlpha = clamp(p * 2);
  g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, size * .06); g.restore();
}
// печатная машинка внутри «пузыря»
export function bubble(g, s, x, y, w, t, o = {}) {
  const { size = 50, cps = 22, bg = '#fff', color = '#111' } = o; const n = Math.floor(t * cps); const shown = s.slice(0, n);
  const lines = wrapLines(g, s, w - 80, size, SANS, 800); const h = lines.length * size * 1.25 + 60; const p = ease.back(seg(t, 0, .35));
  g.save(); g.translate(x, y); g.scale(p, p); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 30; g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2, 0, w, h, 34); g.fill(); g.shadowColor = 'transparent';
  let left = shown; g.font = F(size, 800); g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  lines.forEach((ln, i) => { const part = left.slice(0, ln.length); left = left.slice(ln.length + 1); g.fillText(part, -w / 2 + 40, 30 + size + i * size * 1.25); });
  if (n < s.length && Math.floor(t * 3) % 2 === 0) { g.fillRect(-w / 2 + 40 + g.measureText(lines[Math.min(lines.length - 1, 0)]).width * 0, 0, 0, 0); }
  g.restore(); return h;
}
// 3) CapCut-блоки: каждая строка — на своей плашке
export function boxes(g, s, x, y, t, o = {}) {
  const { size = 64, bg = '#fff', color = '#111', hiBg = '#ff5a4e', hiColor = '#fff', maxW = 880, stagger = .12 } = o;
  const hiSet = new Set((s.match(/\*([^*]+)\*/g) || []).map(m => m.replace(/\*/g, '')));
  const lines = s.split('\n'); g.save(); g.font = F(size, 900);
  lines.forEach((raw, i) => { const isHi = /^\*.*\*$/.test(raw); const ln = raw.replace(/\*/g, ''); const p = ease.back(seg(t, i * stagger, i * stagger + .3)); if (p <= 0) return; const w = g.measureText(ln).width + 44, h = size * 1.32, cy = y + i * (h + 6);
    g.save(); g.translate(x, cy); g.scale(p, 1); g.fillStyle = isHi ? hiBg : bg; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill(); g.restore();
    g.save(); g.globalAlpha = clamp(p * 1.5); g.fillStyle = isHi ? hiColor : color; g.font = F(size, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ln, x, cy + size * .06); g.restore(); });
  g.restore();
}
// 4) рукописная подпись со стрелкой
export function note(g, s, x, y, tx, ty, p, o = {}) {
  if (p <= 0) return; const { size = 64, color = '#2a2a2a', align = 'left' } = o;
  const a = clamp(p * 2); g.save(); g.globalAlpha = a; g.font = `700 ${size}px ${HAND}, ${EMO}`; g.textAlign = align;
  const lines = s.split('\n');
  if (o.tag !== false) { const tw = Math.max(...lines.map(l => g.measureText(l).width)) + 44, th = lines.length * size + 26, tx0 = align === 'left' ? x - 22 : x - tw / 2; g.save(); g.translate(tx0 + tw / 2, y - size * .8 + th / 2); g.rotate(o.rot ?? -.02); g.shadowColor = 'rgba(80,50,20,.25)'; g.shadowBlur = 16; g.shadowOffsetY = 5; g.fillStyle = '#fff8e8'; g.fillRect(-tw / 2, -th / 2, tw, th); g.restore(); }
  g.fillStyle = color; lines.forEach((l, i) => g.fillText(l, x, y + i * size * 1.0)); g.restore();
  // стрелка рисуется
  const q = ease.out(seg(p, .3, 1)); if (q <= 0) return; const sx = x + (align === 'left' ? -26 : 26), sy = y - size * .35; const mx = (sx + tx) / 2 + (ty - sy) * .25, my = (sy + ty) / 2 - (tx - sx) * .25;
  g.save(); g.strokeStyle = color; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); const N = 30; for (let i = 0; i <= N * q; i++) { const u = i / N; const px = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * tx, py = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ty; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
  if (q >= 1) { const ang = Math.atan2(ty - my, tx - mx); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - 28 * Math.cos(ang - .45), ty - 28 * Math.sin(ang - .45)); g.moveTo(tx, ty); g.lineTo(tx - 28 * Math.cos(ang + .45), ty - 28 * Math.sin(ang + .45)); g.stroke(); }
  g.restore();
}
export function handle(g, a = 1, y = 1520, dark = false) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = F(34, 700); const s = '@dr.ilmir · стоматолог в Астане'; const w = g.measureText(s).width + 50; g.fillStyle = dark ? 'rgba(255,255,255,.85)' : 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(W / 2 - w / 2, y - 32, w, 64, 32); g.fill(); g.fillStyle = dark ? '#111' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, W / 2, y + 2); g.restore(); }
export function bar(g, p, color = '#fff') { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(40, 60, W - 80, 6); g.fillStyle = color; g.fillRect(40, 60, (W - 80) * clamp(p), 6); }
export { F };
