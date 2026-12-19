// Ролик 14 — «Первый визит — как праздник» (клип 1), 12 с
import { W, H, seg, ease } from './lib.js';
import { E, M, eBg, eRule, brand, eFrame, eCap, clipImages, eEnd } from './edit.js';
import { KIDS } from './v13.js';
export const dur = 12.2; const N = 240;
export const images = clipImages('b', 'sprites/u1', N);
export function draw(g, t) {
  if (t >= 8.7) return eEnd(g, t - 8.7, { ...KIDS, title: 'Здоровые\nулыбки\n*с детства*', kzTitle: 'Балалық шақтан сау күлкі' });
  eBg(g); brand(g, M, 170, seg(t, 0, .4)); eRule(g, M, 210, W - 2 * M, seg(t, .1, .8));
  const p = ease.out(seg(t, 0, .7));
  eFrame(g, 'b', N, t, M, 270 + (1 - p) * 60, W - 2 * M, 1160, { zoom: 1.02 });
  eCap(g, t, .2, 2.3, { idx: 1, title: 'Первый визит *без слёз*', kz: 'Алғашқы сапар — көз жассыз' });
  eCap(g, t, 2.3, 4.4, { idx: 2, title: 'Мама рядом — *спокойно*', kz: 'Анасы қасында — тыныш' });
  eCap(g, t, 4.4, 6.6, { idx: 3, title: 'Смотрим зубки *вместе*', kz: 'Тістерді бірге қараймыз' });
  eCap(g, t, 6.6, 8.75, { idx: 4, title: 'За смелость — *приз*', kz: 'Батылдығы үшін — сыйлық' });
  const o = seg(t, 8.45, 8.7); if (o > 0) { g.fillStyle = `rgba(243,239,233,${o})`; g.fillRect(0, 0, W, H); }
}
