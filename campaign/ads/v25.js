// Видео из материалов №2: «Реставрация передних зубов — этап за этапом» (clip2 → restavraciya → clip3), ~25 с
import { W, H, SERIF, SANS, clamp, lerp, seg, text } from './lib.js';
import { clipImages, E, M, eLegal } from './edit.js';
import { vid, grade, sub, chapter, lower, steps, io, out } from './film.js';
export const dur = 25;
export const images = { ...clipImages('c', 'sprites/u2', 240), ...clipImages('r', 'sprites/rest', 240), ...clipImages('f', 'sprites/u3', 240) };
const SP = .75, R0 = 3.4; // реставрация замедлена до 0,75×
const ST = [
  [0, 1.1, 'Осмотр', 'смотрим, насколько глубоко кариес'],
  [1.1, 2.1, 'Изоляция', 'коффердам — зуб сухой и защищён'],
  [2.1, 4.1, 'Убираем кариес', 'бережно, сохраняя здоровую эмаль'],
  [4.1, 6.1, 'Композит слоями', 'подбираем оттенок под ваши зубы'],
  [6.1, 8.1, 'Засветка и полировка', 'материал твердеет, поверхность — гладкая'],
  [8.1, 9.3, 'Проверка прикуса', 'чтобы было удобно жевать и говорить'],
];
function card(g, t, a0, a1, i, title, subt) {
  if (t < a0 || t > a1) return; const a = Math.min(seg(t, a0, a0 + .4), 1 - seg(t, a1 - .3, a1)); const x = M, y = 1470, w = W - 2 * M;
  g.save(); g.globalAlpha = a; g.translate(0, (1 - out(a)) * 22);
  g.shadowColor = 'rgba(20,30,25,.25)'; g.shadowBlur = 40; g.shadowOffsetY = 12; g.fillStyle = 'rgba(251,249,246,.95)'; g.beginPath(); g.roundRect(x, y, w, 220, 32); g.fill(); g.shadowColor = 'transparent';
  text(g, `ЭТАП ${i + 1} / ${ST.length}`, x + 40, y + 58, { size: 24, weight: 700, color: E.clay, align: 'left', track: 4 });
  text(g, title, x + 40, y + 130, { size: 62, fam: SERIF, color: E.ink, align: 'left' });
  text(g, subt, x + 42, y + 184, { size: 30, weight: 500, color: E.mute, align: 'left' });
  g.restore();
}
export function draw(g, t) {
  g.fillStyle = '#111'; g.fillRect(0, 0, W, H);
  // 1) Ильмир в кабинете
  if (t < 3.9) vid(g, 'c', 240, 2.3 + t, 1, { zoom: 1.03 + .03 * seg(t, 0, 4), fy: .35 });
  // 2) реставрация
  const rs = clamp((t - R0) * SP, 0, 9.9);
  if (t > 3.2 && t < 19.4) { const a = io(seg(t, 3.2, 3.9)); const z = 1.02 + .05 * seg(t, 15.6, 18.6); vid(g, 'r', 240, rs, a, { zoom: z, fy: .45 }); }
  // 3) Ильмир говорит
  if (t > 18.6) vid(g, 'f', 240, 1 + (t - 18.6), io(seg(t, 18.6, 19.4)), { zoom: 1.04, fy: .35 });
  grade(g, .4, .55);
  // титры
  chapter(g, t, .5, 3.4, 'Как проходит лечение', 'Реставрация\nпередних зубов', { size: 92, y: 330 });
  lower(g, t, .9, 3.5, 'Ильмир Ильдарович', 'стоматолог · Астана');
  // этапы
  const cur = ST.findIndex(([a, b]) => rs >= a && rs < b); const prog = cur < 0 ? (rs >= 9.3 ? ST.length : 0) : cur + (rs - ST[cur][0]) / (ST[cur][1] - ST[cur][0]);
  steps(g, t, ST, prog, Math.min(seg(t, 3.6, 4.0), 1 - seg(t, 16.4, 16.8)));
  ST.forEach(([a, b, ti, su], i) => card(g, t, R0 + a / SP + (i ? 0 : .3), R0 + b / SP, i, ti, su));
  // результат
  chapter(g, t, 16.0, 18.6, 'Результат', 'Ровно, гладко,\nв цвет зубов', { size: 84, y: 330 });
  if (t > 16 && t < 18.8) text(g, 'Иллюстрация этапов лечения', W / 2, 1840, { size: 24, weight: 500, color: 'rgba(255,255,255,.75)', alpha: Math.min(seg(t, 16, 16.4), 1 - seg(t, 18.4, 18.8)) });
  // Ильмир — финальные слова
  sub(g, t, 19.4, 21.2, 'Каждый этап — без спешки');
  sub(g, t, 21.3, 23.0, 'И всегда объясняю, что делаю и зачем');
  const e = seg(t, 22.8, 23.4);
  if (e > 0) {
    g.save(); g.globalAlpha = io(e) * .8; g.fillStyle = '#22403a'; g.fillRect(0, 0, W, H); g.restore();
    const a = seg(t, 23.1, 23.6); g.save(); g.globalAlpha = a; g.translate(0, (1 - out(a)) * 26);
    text(g, 'СТОМАТОЛОГ · АСТАНА', M, 700, { size: 26, weight: 700, color: '#f0c7a6', align: 'left', track: 4 });
    ['Красивая улыбка', 'начинается', 'с консультации'].forEach((l, i) => text(g, l, M, 820 + i * 96, { size: 80, fam: SERIF, color: '#fff', align: 'left' }));
    text(g, 'Әдемі күлкі кеңесуден басталады', M, 1150, { size: 30, weight: 500, color: 'rgba(255,255,255,.75)', align: 'left' });
    g.fillStyle = '#fbf9f6'; g.beginPath(); g.roundRect(M, 1260, W - 2 * M, 130, 65); g.fill();
    text(g, 'Записаться → WhatsApp', W / 2, 1340, { size: 40, weight: 700, color: E.spruce });
    text(g, '@dr.ilmir', W / 2, 1480, { size: 52, fam: SERIF, color: '#fff' });
    eLegal(g, 1800, .9, 'rgba(255,255,255,.7)'); g.restore();
  }
}
