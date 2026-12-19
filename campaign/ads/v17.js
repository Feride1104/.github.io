// Рилс 17 — «Я не сяду!» (клип 7, TikTok-субтитры), 10 с
import { W, H, seg, ease } from './lib.js';
import { clipImages } from './edit.js';
import { full, shade, tik, sticker, handle } from './rl.js';
export const dur = 10; const N = 240;
export const images = clipImages('a', 'sprites/u7', N);
export function draw(g, t) {
  const sh = t > 1.1 && t < 1.5 ? Math.sin(t * 80) * 8 : 0; g.save(); g.translate(sh, 0); full(g, 'a', N, t, { zoom: 1.0 + .04 * Math.sin(t * .3) }); g.restore();
  shade(g, 800, H, .55); shade(g, 0, 500, .35, true);
  if (t < 3.0) { tik(g, 'Когда ребёнок заявил:', W / 2, 1180, t - .1, { size: 64, per: .12 }); tik(g, '«Я не сяду!»', W / 2, 1300, t - .9, { size: 110, hi: '#ff6b5b' }); }
  else if (t < 6.4) tik(g, 'а доктор достал вот это 👀', W / 2, 1240, t - 3.1, { size: 92 });
  else if (t < 8.5) tik(g, 'секрет: сначала удивить', W / 2, 1240, t - 6.5, { size: 92, hi: '#7ee0b8' });
  else { tik(g, 'через минуту:', W / 2, 1180, t - 8.5, { size: 72 }); sticker(g, 'сел сам 🙌', W / 2, 1320, seg(t, 9.0, 9.3), { bg: '#ffe14d', size: 70, rot: -.05 }); }
  handle(g, seg(t, 9.2, 9.5), 1560);
}
