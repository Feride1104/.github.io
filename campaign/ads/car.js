// Общая вёрстка анимированных каруселей 4:5: рендерим 1080×1920, полезная зона y 285…1635 (потом кроп)
import { W, H, SERIF, SANS, clamp, seg, ease, text, wrapLines } from './lib.js';
import { E, M } from './edit.js';
export const Y0 = 285, Y1 = 1635, SL = 6; // длительность слайда, с
const out = ease.out;
export function cbg(g, c0 = '#f5f2ed', c1 = '#dfe6e1') { const gr = g.createLinearGradient(0, Y0, 0, Y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, W, H); const rg = g.createRadialGradient(W / 2, 960, 0, W / 2, 960, 640); rg.addColorStop(0, 'rgba(255,255,255,.7)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
// шапка слайда: индекс, метка, заголовок (с *акцентом*)
export function head(g, lt, i, n, label, title, o = {}) {
  const a = out(seg(lt, .1, .7)), { size = 84, color = E.ink, acc = E.clay } = o;
  g.save(); g.globalAlpha = a;
  text(g, `${String(i).padStart(2, '0')} / ${String(n).padStart(2, '0')}`, W - M, Y0 + 96, { size: 24, weight: 700, color: o.mute || E.mute, align: 'right', track: 3 });
  g.fillStyle = acc; g.fillRect(M, Y0 + 86, 40 * a, 3); text(g, label.toUpperCase(), M + 56, Y0 + 96, { size: 24, weight: 700, color: acc, align: 'left', track: 4 });
  // заголовок: части *…* — акцентным цветом
  const parts = title.split('*'); let x = M; g.font = `400 ${size}px ${SERIF}`;
  parts.forEach((p, k) => { if (!p) return; text(g, p, x, Y0 + 96 + size * 1.25 + (1 - a) * 20, { size, fam: SERIF, color: k % 2 ? acc : color, align: 'left' }); x += g.measureText(p).width; });
  g.restore();
}
// текстовый блок снизу
export function body(g, lt, s, o = {}) {
  const { y = Y1 - 250, size = 36, color = E.ink, w = W - 2 * M } = o; const a = out(seg(lt, .5, 1.1)); if (a <= 0) return;
  const ls = wrapLines(g, s, w, size, SANS, 500); g.save(); g.globalAlpha = a;
  ls.forEach((l, i) => text(g, l, M, y + i * size * 1.38 + (1 - a) * 16, { size, weight: 500, color, align: 'left' })); g.restore();
}
export function foot(g, lt, s = '@dr.ilmir', o = {}) {
  const a = seg(lt, .8, 1.2); g.save(); g.globalAlpha = a; text(g, s, M, Y1 - 60, { size: 26, weight: 700, color: o.color || E.mute, align: 'left' });
  if (o.swipe) { const dx = Math.sin(lt * 4) * 8; text(g, 'Листайте →', W - M + dx, Y1 - 60, { size: 30, weight: 700, color: o.acc || E.clay, align: 'right' }); }
  g.restore();
}
export { out };
