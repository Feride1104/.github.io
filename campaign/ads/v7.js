// Ролик 07 — «Искусство реставрации» (премиум, на макро-видео реставрации), 15,5 с
import { W, H, SERIF, clamp, lerp, seg, ease, win, img, text, kz } from './lib.js';
import { L, noir, vig, grain, dust, streak, hair, caps, reveal, monogram, letterbox, luxEnd, champ } from './lux.js';
export const dur = 15.5;
const NF = 240;
export const images = Object.fromEntries(Array.from({ length: NF }, (_, i) => [`r${i}`, `sprites/rest/${String(i + 1).padStart(3, '0')}.jpg`]));
const V0 = 1.7, V1 = 10.9; // окно видео в ролике
const src = t => clamp((t - V0) / (V1 - V0)) * 9.99; // секунда исходника
const STEPS = [
  [0.7, 1.9, '01', 'Изоляция', 'зуб сухой и защищён', 'Оқшаулау'],
  [1.9, 3.4, '02', 'Бережная подготовка', 'убираем только поражённое', 'Ұқыпты дайындық'],
  [3.4, 7.0, '03', 'Слой за слоем', 'композит премиум-класса', 'Қабат-қабатымен'],
  [7.0, 9.4, '04', 'Форма и блеск', 'как у природного зуба', 'Пішін мен жылтыр'],
];
function frame(g, s, zoom = 1, dy = 0, grade = 1) {
  const im = img(`r${Math.min(NF - 1, Math.floor(s * 24))}`); if (!im) return;
  const sc = Math.max(W / im.width, H / im.height) * zoom; const w = im.width * sc, h = im.height * sc;
  g.save(); g.filter = `contrast(${1 + .08 * grade}) saturate(${1 - .12 * grade}) brightness(${1 - .04 * grade})`;
  g.drawImage(im, (W - w) / 2, (H - h) / 2 + dy, w, h); g.filter = 'none';
  // тёплое тонирование
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(200,150,90,${.35 * grade})`; g.fillRect(0, 0, W, H); g.restore();
}
export function draw(g, t) {
  // --- 0–1.9: открытие
  if (t < V0 + .4) {
    noir(g, W / 2, H * .46, .25); dust(g, t, .6, 50, 5);
    const a = 1 - seg(t, V0 - .1, V0 + .4);
    g.save(); g.globalAlpha = a;
    monogram(g, W / 2, 640, 1, seg(t, .05, .6));
    hair(g, W / 2, 760, 520, seg(t, .2, 1.0));
    caps(g, 'DR.ILMIR · СТОМАТОЛОГИЯ · АСТАНА', W / 2, 820, { size: 24, alpha: seg(t, .35, .9) });
    reveal(g, 'Искусство\n*реставрации*', W / 2, 1010, t - .35, { size: 116 });
    text(g, 'Қалпына келтіру өнері', W / 2, 1260, { size: 32, weight: 500, color: L.mute, alpha: seg(t, .9, 1.4) });
    streak(g, lerp(-100, W + 100, seg(t, .2, 1.4)), 760, 700, Math.sin(Math.PI * seg(t, .2, 1.4)) * .8);
    g.restore();
  }
  // --- 1.7–10.9: макро-видео в кинематографичном грейде
  if (t >= V0 && t < 12.6) {
    const a = seg(t, V0, V0 + .5); const s = src(t);
    const z = 1.04 + .06 * seg(t, V0, V1);
    g.save(); g.globalAlpha = a; frame(g, s, z, 0); vig(g, .75); g.restore();
    letterbox(g, ease.io(seg(t, V0, V0 + .6)), 170);
    // подписи этапов
    for (const [a0, a1, n, ru, sub, kzs] of STEPS) {
      if (s < a0 - .1 || s > a1 + .1) continue;
      const w = Math.min(seg(s, a0, a0 + .35), 1 - seg(s, a1 - .3, a1));
      const y0 = H - 470;
      g.save(); g.globalAlpha = w; g.translate((1 - ease.out(seg(s, a0, a0 + .5))) * -30, 0);
      text(g, n, 80, y0, { size: 120, fam: SERIF, color: 'rgba(247,232,201,.18)', align: 'left' });
      g.fillStyle = champ(g, 80, 0, 200, 0); g.fillRect(84, y0 + 30, 64 * ease.out(seg(s, a0, a0 + .6)), 2);
      text(g, ru, 80, y0 + 110, { size: 72, fam: SERIF, color: L.ch1, align: 'left', shadow: 20 });
      text(g, sub, 82, y0 + 165, { size: 34, weight: 500, color: L.ch2, align: 'left', shadow: 12 });
      text(g, kzs, 82, y0 + 210, { size: 26, weight: 500, color: L.mute, align: 'left' });
      g.restore();
    }
    // прогресс-шкала в верхней плашке
    const pr = clamp(s / 9.99); g.fillStyle = 'rgba(247,232,201,.18)'; g.fillRect(80, 118, W - 160, 2); g.fillStyle = champ(g, 80, 0, W - 80, 0); g.fillRect(80, 118, (W - 160) * pr, 2);
    caps(g, 'ХУДОЖЕСТВЕННАЯ РЕСТАВРАЦИЯ', 80, 90, { size: 22, align: 'left', alpha: a * .9 });
    caps(g, 'DR.ILMIR', W - 80, 90, { size: 22, align: 'right', alpha: a * .9 });
  }
  // --- 10.9–12.6: результат, блик по зубам, слоган
  if (t >= V1 && t < 12.6) {
    const p = seg(t, V1, 12.6);
    frame(g, 9.99, 1.1 + .05 * p, 0); vig(g, .8);
    streak(g, lerp(150, W - 150, ease.io(seg(t, V1, V1 + 1))), H * .5 + 20, 900, Math.sin(Math.PI * seg(t, V1, V1 + 1)));
    letterbox(g, 1, 170);
    g.save(); g.fillStyle = 'rgba(10,10,12,.55)'; g.fillRect(0, 1250, W, 400); g.restore();
    reveal(g, 'Реставрацию не заметит никто.\n*Заметят улыбку.*', W / 2, 1380, t - V1 - .1, { size: 56, maxW: 1000 });
    text(g, 'Қалпына келтіруді ешкім байқамайды — күлкіңізді байқайды', W / 2, 1560, { size: 26, weight: 500, color: L.mute, alpha: seg(t, V1 + .6, V1 + 1) });
    const o = seg(t, 12.25, 12.6); if (o > 0) { g.fillStyle = `rgba(10,10,12,${o})`; g.fillRect(0, 0, W, H); }
  }
  // --- 12.6–15.5: финальная карточка
  if (t >= 12.6) luxEnd(g, t - 12.6, { code: 'ЗУБЫ' });
  grain(g, t, .07);
}
