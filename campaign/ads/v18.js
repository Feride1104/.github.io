// Рилс 18 — «POV: первый визит в 4 года» (клип 1, стикеры), 8,7 с
import { W, H, seg, ease } from './lib.js';
import { clipImages } from './edit.js';
import { full, shade, bubble, sticker, handle } from './rl.js';
export const dur = 8.7; const N = 240;
export const images = clipImages('b', 'sprites/u1', N);
export function draw(g, t) {
  full(g, 'b', N, t, { zoom: 1.03 }); shade(g, 0, 520, .3, true);
  bubble(g, 'POV: первый визит к стоматологу в 4 года', W / 2, 180, 900, t, { size: 52 });
  const S = [[2.2, 4.4, 'мама рядом 🤍', 760, 1250, '#fff', '#111', -.05], [4.4, 6.5, 'смотрим зубки в зеркальце 🪞', 520, 1380, '#7ee0b8', '#0d2b22', .04], [6.5, 7.7, 'дай пять! ✋', 330, 1150, '#ffe14d', '#111', -.06], [7.5, 8.7, 'сундук с сюрпризами 🎁', 600, 1430, '#ff8fa3', '#fff', .03]];
  for (const [a, b, s, x, y, bg, c, r] of S) { const p = Math.min(seg(t, a, a + .3), 1 - seg(t, b - .15, b)); sticker(g, s, x, y, p, { bg, color: c, rot: r, size: 54 }); }
  handle(g, seg(t, 7.9, 8.2), 1600);
}
