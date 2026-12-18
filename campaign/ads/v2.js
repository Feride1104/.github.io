// Ролик 2 · 2D cutout-анимация с Ильмиром · «Меня не боятся даже дети»
import { W, H, C, SERIF, SANS, seg, ease, lerp, clamp, text, kz, pill, bg, vignette, glow, snow, bokeh, sparkle, sprite, endCard, wipe, flash, titleBlock, toothChar } from './lib.js';
import { person, dentalChair, balloon } from './people.js';
export const dur = 18;

function warm(g, t) {
  bg(g, '#fbf6ef', '#f1e6d6');
  g.fillStyle = 'rgba(201,160,99,.16)'; g.beginPath(); g.arc(540 + Math.sin(t * .5) * 30, 1100, 520, 0, 7); g.fill();
  g.fillStyle = 'rgba(122,47,69,.07)'; g.beginPath(); g.arc(150, 400, 260, 0, 7); g.fill();
}
function star(g, x, y, s, a, rot = 0) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 42; const an = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fillStyle = C.gold; g.fill(); g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke(); g.restore(); }
function haha(g, x, y, a, s = 1) { if (a <= 0) return; g.save(); g.globalAlpha *= clamp(a * 3) * (1 - seg(a, .75, 1)); g.translate(x, y - a * 80); g.scale(s, s); text(g, 'ха-ха!', 0, 0, { size: 58, fam: 'Caveat', weight: 700, color: C.wine }); g.restore(); }

const ICONS = [
  ['Премиальные материалы', 'Премиум материалдар', 'mat'],
  ['Стерильные наборы на каждого', 'Әр пациентке стерильді жиынтық', 'ster'],
  ['Бережная методика, как для детей', 'Балаларға арналған ұқыпты әдістеме', 'care'],
  ['Гарантия на лечение', 'Емге кепілдік', 'guar'],
];
function icon(g, kind, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = C.navy; g.fillStyle = C.navy; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'mat') { g.beginPath(); g.moveTo(-30, 30); g.lineTo(-30, -10); g.lineTo(0, -35); g.lineTo(30, -10); g.lineTo(30, 30); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-14, 6); g.lineTo(-2, 18); g.lineTo(18, -6); g.stroke(); }
  if (kind === 'ster') { g.beginPath(); g.roundRect(-34, -24, 68, 52, 10); g.stroke(); g.beginPath(); g.moveTo(-20, -38); g.lineTo(20, -38); g.stroke(); g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 16); g.moveTo(-14, 2); g.lineTo(14, 2); g.stroke(); }
  if (kind === 'care') { g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-50, -4, -30, -44, 0, -18); g.bezierCurveTo(30, -44, 50, -4, 0, 30); g.stroke(); }
  if (kind === 'guar') { g.beginPath(); g.moveTo(0, -38); g.lineTo(32, -24); g.lineTo(28, 10); g.quadraticCurveTo(20, 30, 0, 40); g.quadraticCurveTo(-20, 30, -28, 10); g.lineTo(-32, -24); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-12, 2); g.lineTo(-2, 12); g.lineTo(14, -8); g.stroke(); }
  g.restore();
}

export function draw(g, t) {
  if (t < 3.6) { // крупный план Ильмира
    warm(g, t);
    const z = 1 + t * .03; const sl = ease.out(seg(t, 0, .7));
    g.save(); g.translate(W / 2, 2010); g.scale(z, z); sprite(g, 'coat_happy', 0, 0, 1350 * (.92 + .08 * sl), { alpha: sl, shadow: 30 }); g.restore();
    titleBlock(g, 'Я — *детский* стоматолог', 'Мен — балалар тіс дәрігерімін', W / 2, 330, t - .3, { size: 96, color: C.navy, hi: C.wine, kzColor: C.wine, box: 'rgba(253,250,245,.88)' });
    pill(g, W / 2 - 300, 1530, 600, 100, C.navy, { r: 50 }); text(g, 'Ильмир Ильдарович', W / 2, 1596, { size: 46, fam: SERIF, color: '#fff', alpha: seg(t, .6, 1) });
  } else if (t < 7.6) { // ребёнок в кресле
    const lt = t - 3.6;
    warm(g, t);
    balloon(g, 170, 700, 70, '#f4b9a6', t, 0); balloon(g, 300, 640, 60, C.gold, t, 1.4); balloon(g, 900, 720, 66, C.sky, t, 2.4);
    dentalChair(g, 560, 1640, 1.25);
    // ребёнок сидит: рисуем стоящего, повернув
    const swing = Math.sin(t * 6) * .25;
    g.save(); g.translate(500, 1500); person(g, 0, 0, 1.05, { kid: true, shirt: '#f08a24', pants: C.navy3, mood: lt > 1 ? 'laugh' : 'smile', armR: lt > 1.4 ? -2.6 + Math.sin(t * 8) * .2 : -.3, armL: .3, legL: -1.35 + swing * .5, legR: -1.5 - swing * .5, hairStyle: 'kid' }); g.restore();
    // доктор-человечек
    person(g, 820, 1650, 1.25, { coat: true, mood: 'smile', armL: .9 + Math.sin(t * 3) * .1, armR: -.1, look: -.6, skin: '#e9bf9c', hair: '#2a1d16' });
    haha(g, 440, 1000, seg(lt, 1, 2.2)); haha(g, 560, 940, seg(lt, 2.1, 3.3), .9);
    for (let i = 0; i < 4; i++) star(g, 200 + i * 230, 1180 - (i % 2) * 90, .8, ease.back(seg(lt, 1.2 + i * .15, 1.6 + i * .15)), t + i);
    titleBlock(g, 'Если со мной *не плачут* дети…', 'Менімен балалар жыламаса…', W / 2, 330, lt, { size: 90, color: C.navy, hi: C.wine, kzColor: C.wine, box: 'rgba(253,250,245,.9)' });
  } else if (t < 10.6) { // ухмылка
    const lt = t - 7.6;
    bg(g, C.navy2, C.deep); bokeh(g, t, .25); snow(g, t, .4, 60);
    glow(g, W / 2, 1150, 600, 'rgba(201,160,99,.5)', .5);
    const z = 1.02 + lt * .03; g.save(); g.translate(W / 2 + 60, 2020); g.scale(z, z); sprite(g, 'coat_three4', 0, 0, 1380, { shadow: 40 }); g.restore();
    titleBlock(g, '…вам точно будет *не больно*', '…сізге де ауырмайды', W / 2, 330, lt, { size: 96, box: 'rgba(15,24,48,.78)' });
    wipe(g, t, 7.35, .5);
  } else if (t < 14.6) { // качество
    const lt = t - 10.6;
    bg(g, '#fbf6ef', '#efe5d6');
    const tb = titleBlock(g, 'Мы не делаем дёшево — *делаем один раз*', 'Арзан емес — бір рет және сапалы', W / 2, 330, lt, { size: 84, color: C.navy, hi: C.wine, kzColor: C.wine });
    ICONS.forEach(([ru, k, kind], i) => {
      const a = ease.back(seg(lt, .6 + i * .35, 1.1 + i * .35)); const col = i % 2, row = (i / 2) | 0;
      const x = 70 + col * 480, y = tb + 60 + row * 400;
      g.save(); g.translate(x + 220, y + 175); g.scale(a, a); g.translate(-(x + 220), -(y + 175));
      pill(g, x, y, 440, 350, '#fff', { r: 36, shadow: 30 });
      g.fillStyle = 'rgba(201,160,99,.25)'; g.beginPath(); g.arc(x + 220, y + 105, 66, 0, 7); g.fill(); icon(g, kind, x + 220, y + 105, 1.25);
      const lines = ru.split(' '); // перенос
      const words = ru.length > 20 ? [ru.slice(0, ru.lastIndexOf(' ', 20) > 0 ? ru.lastIndexOf(' ', 20) : 20), ru.slice((ru.lastIndexOf(' ', 20) > 0 ? ru.lastIndexOf(' ', 20) : 20) + 1)] : [ru];
      words.forEach((w, j) => text(g, w, x + 220, y + 225 + j * 44, { size: 36, weight: 700, color: C.ink }));
      text(g, k, x + 220, y + 225 + words.length * 44 + 4, { size: 22, weight: 500, color: C.wine });
      g.restore();
    });
    toothChar(g, W / 2, 1640 + Math.sin(t * 4) * 10, .7, { mood: 'happy' });
    for (let i = 0; i < 3; i++) sparkle(g, W / 2 - 110 + i * 110, 1500 - (i % 2) * 40, 22, .5 + .5 * Math.sin(t * 5 + i), C.gold);
  } else {
    endCard(g, t - 14.6, { code: 'ЗУБЫ', sub: 'Лечим взрослых и детей', subKz: 'Ересектер мен балаларды емдейміз' });
    flash(g, t, 14.6, .3);
  }
  vignette(g, .3);
}
