// Рилс 20 — «Почему дети меня не боятся» (клипы 3 и 2, CapCut-блоки), 13 с
import { W, H, seg, ease, clamp } from './lib.js';
import { clipImages } from './edit.js';
import { full, shade, boxes, sticker, handle } from './rl.js';
export const dur = 13;
export const images = { ...clipImages('f', 'sprites/u3', 240), ...clipImages('d', 'sprites/u2', 240) };
export function draw(g, t) {
  if (t < 3) { full(g, 'f', 240, t, { zoom: 1.08, fy: .35 }); boxes(g, 'Почему дети\n*меня не боятся?*', W / 2, 1250, t - .15, { size: 76 }); }
  else if (t < 5.6) { full(g, 'd', 240, (t - 3), { fy: .4 }); boxes(g, '1. Я никогда\n*не спешу*', W / 2, 1300, t - 3.1, { size: 70 }); }
  else if (t < 8.2) { full(g, 'd', 240, 3.3 + (t - 5.6), { fy: .4 }); boxes(g, '2. Объясняю всё\nна языке *ребёнка*', W / 2, 1300, t - 5.7, { size: 66, hiBg: '#2fbf8f' }); }
  else if (t < 10.6) { full(g, 'd', 240, 6.8 + (t - 8.2) * 1.2, { fy: .4 }); boxes(g, '3. Не обманываю:\n*«не больно» — значит не больно*', W / 2, 1300, t - 8.3, { size: 58, hiBg: '#4a7cff' }); }
  else { full(g, 'f', 240, 1.2 + (t - 10.6), { zoom: 1.08, fy: .35 }); boxes(g, 'А ваш ребёнок\nбоится стоматолога?\n*Пишите в комментариях 👇*', W / 2, 1220, t - 10.7, { size: 58 }); handle(g, seg(t, 11.6, 11.9), 1560); }
}
