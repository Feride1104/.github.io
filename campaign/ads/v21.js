// Рилс 21 — «Как устроен зуб за 10 секунд» (клипы 5 и 4, рукописные подписи), 12,5 с
import { W, H, HAND, seg, ease, clamp, text } from './lib.js';
import { clipImages } from './edit.js';
import { full, shade, note, F, handle } from './rl.js';
export const dur = 12.5;
export const images = { ...clipImages('p', 'sprites/u5', 192), ...clipImages('q', 'sprites/u4', 192) };
function strip(g, s, p) { if (p <= 0) return; g.save(); g.globalAlpha = clamp(p * 2); g.translate(W / 2, 230); g.rotate(-.02); g.fillStyle = '#fff8e8'; g.shadowColor = 'rgba(80,50,20,.25)'; g.shadowBlur = 20; g.shadowOffsetY = 6; g.fillRect(-420, -70, 840, 140); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(200,170,120,.35)'; g.fillRect(-60, -86, 120, 32); g.font = `700 78px ${HAND}, "Noto Color Emoji"`; g.fillStyle = '#3a2a20'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 6); g.restore(); }
export function draw(g, t) {
  if (t < 4.6) { full(g, 'p', 192, t * .95, { fy: .4 }); strip(g, 'Как устроен зуб ✏️', seg(t, .2, .6)); note(g, 'это зуб в разрезе', 620, 1580, 430, 1380, seg(t, 1.6, 2.4), { size: 70 }); }
  else if (t < 8.2) { full(g, 'p', 192, 4.6 + (t - 4.6) * .95, { fy: .4 }); strip(g, 'Как устроен зуб ✏️', 1);
    note(g, 'эмаль — самая твёрдая\nткань в организме', 520, 760, 240, 930, seg(t, 4.8, 5.6), { size: 56 });
    note(g, 'дентин', 640, 1130, 160, 1210, seg(t, 5.8, 6.5), { size: 64 });
    note(g, 'пульпа — здесь нерв', 560, 1480, 310, 1340, seg(t, 6.8, 7.5), { size: 60 }); }
  else { const s = 2.6 + (t - 8.2) * .95; full(g, 'q', 192, Math.min(s, 6.4), { fy: .5 }); strip(g, 'А внутри — нерв 🚪', seg(t, 8.3, 8.7));
    note(g, 'когда кариес «стучится»\nсюда — зуб болит', 300, 1450, 540, 1000, seg(t, 9.3, 10.2), { size: 60, color: '#3a2a20' });
    if (t > 11) { g.save(); g.globalAlpha = seg(t, 11, 11.3); g.font = `700 64px ${HAND}, "Noto Color Emoji"`; g.fillStyle = '#3a2a20'; g.textAlign = 'center'; g.fillText('сохрани и покажи ребёнку 📌', W / 2, 1660); g.restore(); } }
}
