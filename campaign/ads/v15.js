// Ролик 15 — «Лечение по плану» (клипы 2 и 6), 18,5 с
import { W, H, seg, ease, lerp, clamp } from './lib.js';
import { E, M, eBg, eRule, brand, eFrame, eCap, clipImages, eEnd } from './edit.js';
export const dur = 18.5;
export const images = { ...clipImages('d', 'sprites/u2', 240), ...clipImages('m', 'sprites/u6', 480) };
const FW = W - 2 * M, TALL = 1160, BAND = Math.round(FW * 548 / 720);
const A1 = 3.3, A2 = 12.3, A3 = 15.0;
export function draw(g, t) {
  if (t >= A3) return eEnd(g, t - A3, { code: 'ЗУБЫ' });
  eBg(g); brand(g, M, 170, seg(t, 0, .4)); eRule(g, M, 210, W - 2 * M, seg(t, .1, .8));
  const p = ease.out(seg(t, 0, .7)), y0 = 270 + (1 - p) * 60;
  // высота рамки: высокая → «кино» → высокая
  const k = ease.io(seg(t, A1 - .25, A1 + .35)) * (1 - ease.io(seg(t, A2 - .25, A2 + .35))), fh = lerp(TALL, BAND, k);
  if (t < A1) eFrame(g, 'd', 240, t, M, y0, FW, fh, { fy: .3 });
  else if (t < A2) { const s = (t - A1) / (A2 - A1) * 19.9; eFrame(g, 'm', 480, s, M, y0, FW, fh, { src: [0, 366, 720, 548] }); }
  else eFrame(g, 'd', 240, 6.6 + (t - A2), M, y0, FW, fh, { fy: .3 });
  const capY = t >= A1 + .2 && t < A2 - .2 ? 270 + BAND + 300 : 1560;
  eCap(g, t, .2, A1, { label: 'Стоматолог Ильмир', title: 'Лечение, которому\n*доверяют*', kz: 'Сенім артатын емдеу', size: 70 });
  const s = (t - A1) / (A2 - A1) * 19.9;
  const ST = [[0, 3.2, 'Диагностика', 'видим каждую проблему заранее', 'Диагностика'], [3.2, 5.6, 'Изоляция', 'зуб защищён и сухой', 'Оқшаулау'], [5.6, 12.6, 'Лечение кариеса', 'убираем поражённое, бережём здоровое', 'Тісжегіні емдеу'], [12.6, 17.2, 'Пломба и полировка', 'не отличить от своего зуба', 'Пломба және жылтырату'], [17.2, 19.95, 'Результат', 'ровно, гладко, естественно', 'Нәтиже']];
  if (t >= A1 && t < A2) ST.forEach(([a, b, ru, sub, kz], i) => { if (s >= a && s < b) { const lt = A1 + a / 19.9 * (A2 - A1), le = A1 + b / 19.9 * (A2 - A1); eCap(g, t, lt, le, { idx: i + 1, tot: 5, title: ru, sub, kz, y: capY, size: 80 }); } });
  eCap(g, t, A2, A3 + .05, { label: 'Наш принцип', title: 'Без боли.\n*По плану.*', sub: 'одна цена за всё лечение', kz: 'Ауыртпай · жоспармен · бір баға', size: 80 });
  const o = seg(t, A3 - .25, A3); if (o > 0) { g.fillStyle = `rgba(243,239,233,${o})`; g.fillRect(0, 0, W, H); }
}
