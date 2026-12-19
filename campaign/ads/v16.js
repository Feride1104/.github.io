// Ролик 16 — «Как дырочка становится болью» (клипы 5, 8, 4), 17,5 с
import { W, H, seg, ease, lerp } from './lib.js';
import { E, M, eBg, eRule, brand, eFrame, eCap, clipImages, eEnd } from './edit.js';
export const dur = 17.5;
export const images = { ...clipImages('p', 'sprites/u5', 192), ...clipImages('x', 'sprites/u8', 240), ...clipImages('q', 'sprites/u4', 192) };
const FW = W - 2 * M, FH = 1160, A1 = 3.5, A2 = 10.5, A3 = 14;
export function draw(g, t) {
  if (t >= A3) return eEnd(g, t - A3, { code: 'ЗУБЫ', title: 'Лечим,\nпока ещё\n*не больно*', kzTitle: 'Ауырмай тұрып емдейміз' });
  eBg(g); brand(g, M, 170, seg(t, 0, .4)); eRule(g, M, 210, W - 2 * M, seg(t, .1, .8));
  const p = ease.out(seg(t, 0, .7)), y0 = 270 + (1 - p) * 60;
  if (t < A1) eFrame(g, 'p', 192, t, M, y0, FW, FH, { fy: .4 });
  else if (t < A2) { const s = (t - A1) / (A2 - A1) * 9.95; eFrame(g, 'x', 240, s, M, y0, FW, FH, { zoom: 1.0, filter: 'none' }); }
  else eFrame(g, 'q', 192, (t - A2) * 1.0, M, y0, FW, FH, { fy: .4 });
  eCap(g, t, .2, A1, { label: 'Важно знать', title: 'Как дырочка\nстановится *болью*?', kz: 'Кішкентай тесік қалай ауруға айналады?', size: 70 });
  const s = (t - A1) / (A2 - A1) * 9.95;
  const ST = [[0, 3, 'Кариес начинается *незаметно*', 'Тісжегі білінбей басталады'], [3, 5.5, 'Проходит эмаль *и* *дентин*', 'Кіреукеден өтеді'], [5.5, 8, 'Дошёл до нерва — *боль*', 'Нервке жетсе — ауырады'], [8, 9.96, 'Чем раньше — *тем* *проще*', 'Неғұрлым ерте — соғұрлым оңай']];
  if (t >= A1 && t < A2) ST.forEach(([a, b, ru, kz], i) => { if (s >= a && s < b) eCap(g, t, A1 + a / 9.95 * (A2 - A1), A1 + b / 9.95 * (A2 - A1), { idx: i + 1, tot: 4, title: ru, kz, size: 64 }); });
  eCap(g, t, A2, A3 + .05, { label: 'Совет dr.ilmir', title: 'Пришли вовремя —\n*быстрее и дешевле*', kz: 'Уақытында келсеңіз — тезірек әрі арзанырақ', size: 66 });
  const o = seg(t, A3 - .25, A3); if (o > 0) { g.fillStyle = `rgba(243,239,233,${o})`; g.fillRect(0, 0, W, H); }
}
