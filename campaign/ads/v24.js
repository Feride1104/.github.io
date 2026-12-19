// Видео из материалов №1: «Не сяду!» — история первого визита (clip7 → clip1), спокойный темп, ~23 с
import { W, H, SERIF, SANS, clamp, lerp, seg, text, wrapLines } from './lib.js';
import { clipImages, E, M, eLegal } from './edit.js';
import { vid, grade, sub, chapter, io, out } from './film.js';
export const dur = 23;
export const images = { ...clipImages('a', 'sprites/u7', 240), ...clipImages('b', 'sprites/u1', 240) };
export function draw(g, t) {
  g.fillStyle = '#111'; g.fillRect(0, 0, W, H);
  // часть 1: clip7 с 0 по 10 с, 1:1, медленный наезд
  const x1 = seg(t, 9.4, 10.4);
  if (t < 10.4) vid(g, 'a', 240, Math.min(t, 9.98), 1, { zoom: 1.02 + .05 * seg(t, 0, 10), fy: .45 });
  // часть 2: clip1 с 1,2 по 8,6 с — растворение
  if (t > 9.4) { const s = 1.2 + (t - 9.4) * .8; vid(g, 'b', 240, Math.min(s, 8.25), io(x1), { zoom: 1.03 + .04 * seg(t, 9.4, 18), fy: .5 }); }
  grade(g, .35, .6);
  chapter(g, t, .4, 3.6, 'История из кабинета', '«Не сяду!»', { size: 120, y: 330 });
  sub(g, t, 1.0, 3.4, 'Так начинается почти каждый первый визит');
  sub(g, t, 3.6, 5.6, 'Мы не уговариваем и не держим силой');
  sub(g, t, 5.8, 7.6, 'Сначала — удивить. Нужны время и интерес');
  sub(g, t, 7.8, 9.8, '…и страх сменяется любопытством');
  chapter(g, t, 10.2, 13.4, 'Первый визит', 'Знакомство\nвместо лечения', { size: 92, y: 330 });
  sub(g, t, 10.4, 12.0, 'Знакомимся, показываем кабинет и «волшебные» очки');
  sub(g, t, 12.2, 14.1, 'Осмотр — как игра: считаем зубки вместе');
  sub(g, t, 14.3, 15.9, '«Смотри, какие у тебя зубы!»');
  sub(g, t, 16.1, 18.3, 'А за смелость — подарок из сундука');
  // финал: кадр уходит в мягкий фон, карточка
  const e = io(seg(t, 18.4, 19.4));
  if (e > 0) {
    g.save(); g.globalAlpha = e; g.fillStyle = 'rgba(34,64,58,.78)'; g.fillRect(0, 0, W, H); g.restore();
    const a = seg(t, 19.0, 19.6), b = seg(t, 19.6, 20.2);
    g.save(); g.globalAlpha = a; g.translate(0, (1 - out(a)) * 30);
    text(g, 'ДЕТСКИЙ СТОМАТОЛОГ · АСТАНА', M, 640, { size: 26, weight: 700, color: '#f0c7a6', align: 'left', track: 4 });
    ['Ребёнок, который', 'сам садится в кресло —', 'наша главная цель'].forEach((l, i) => text(g, l, M, 760 + i * 92, { size: 74, fam: SERIF, color: '#fff', align: 'left' }));
    g.restore();
    g.save(); g.globalAlpha = b; g.translate(0, (1 - out(b)) * 24);
    text(g, 'Бала өзі креслоға отыратындай — біздің басты мақсат', M, 1110, { size: 30, weight: 500, color: 'rgba(255,255,255,.75)', align: 'left' });
    g.fillStyle = '#fbf9f6'; g.beginPath(); g.roundRect(M, 1240, W - 2 * M, 130, 65); g.fill();
    text(g, 'Записаться на знакомство → WhatsApp', W / 2, 1320, { size: 38, weight: 700, color: E.spruce });
    text(g, '@dr.ilmir', W / 2, 1460, { size: 52, fam: SERIF, color: '#fff' });
    eLegal(g, 1800, b * .9, 'rgba(255,255,255,.7)');
    g.restore();
  }
}
