// Рилс 19 — «Что будет с зубом, если тянуть» (клипы 8 и 6, тёмные главы), 16,5 с
import { W, H, SERIF, seg, ease, clamp, text, lerp } from './lib.js';
import { clipImages } from './edit.js';
import { full, shade, tik, F, handle } from './rl.js';
export const dur = 16.5;
export const images = { ...clipImages('x', 'sprites/u8', 240), ...clipImages('m', 'sprites/u6', 480) };
const ST = [[0, 2.8, '1', 'Пятно на эмали', 'не болит — поэтому все и ждут'], [2.8, 5.4, '2', 'Кариес в дентине', 'ноет от сладкого и холодного'], [5.4, 8.2, '3', 'Добрался до нерва', 'болит ночью, нужен уже другой объём лечения'], [8.2, 10, '4', 'Можно было проще', 'на 1–2 этапе лечение быстрее и легче']];
function chapter(g, t, a, b, n, ru, sub) {
  const w = Math.min(seg(t, a, a + .35), 1 - seg(t, b - .3, b)); if (w <= 0) return;
  g.save(); g.globalAlpha = w;
  g.font = `400 300px ${SERIF}`; g.textAlign = 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.7)'; g.strokeText(n, 90, 1420);
  text(g, 'ЭТАП ' + n + ' / 4', 280, 1240, { size: 26, weight: 700, color: '#ff8a7a', align: 'left', track: 6 });
  text(g, ru, 280, 1320, { size: 66, fam: SERIF, color: '#fff', align: 'left' });
  text(g, sub, 282, 1380, { size: 32, weight: 500, color: 'rgba(255,255,255,.75)', align: 'left' });
  g.restore();
}
export function draw(g, t) {
  if (t < 11.6) {
    const s = clamp((t - .4) / 11.2) * 9.95;
    full(g, 'x', 240, s, { zoom: 1.0 }); shade(g, 950, H, .8);
    // вертикальная шкала этапов
    const pr = clamp(s / 9.95); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(60, 1180, 4, 260); g.fillStyle = '#ff8a7a'; g.fillRect(60, 1180, 4, 260 * pr);
    if (t < 1.8) { const a = 1 - seg(t, 1.5, 1.8); g.save(); g.globalAlpha = a; tik(g, 'Что будет с зубом, если тянуть с лечением?', W / 2, 1200, t, { size: 76, per: .09 }); g.restore(); }
    else for (const [a, b, n, ru, sub] of ST) { const ta = .4 + a / 9.95 * 11.2, tb = .4 + b / 9.95 * 11.2; chapter(g, t, Math.max(ta, 1.8), tb, n, ru, sub); }
  } else {
    const s = 5.5 + (t - 11.6) * 2.6; full(g, 'm', 480, s, { zoom: 1.0 }); shade(g, 950, H, .65);
    tik(g, 'а так выглядит лечение на 2 этапе', W / 2, 1220, t - 11.7, { size: 72, per: .1, hi: '#7ee0b8' });
    if (t > 14.6) { g.save(); g.globalAlpha = seg(t, 14.6, 14.9); g.font = F(54, 800); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('сохрани, чтобы не тянуть 📌', W / 2, 1420); g.restore(); }
    handle(g, seg(t, 15.2, 15.5), 1560);
  }
}
