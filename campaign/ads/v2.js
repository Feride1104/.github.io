// Ролик 2 · 2D cutout-анимация с Ильмиром · «Меня не боятся даже дети»
import { W, H, C, SERIF, SANS, seg, ease, lerp, clamp, text, kz, pill, bg, vignette, glow, snow, bokeh, sparkle, sprite, endCard, wipe, flash, titleBlock, toothChar, ribbon, priceHit, endCard2, photo, headline } from './lib.js';
import { person, dentalChair, balloon } from './people.js';
export const dur = 12;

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
  if (t < 2.4) { // крючок
    bg(g, C.navy2, C.deep); bokeh(g, t, .25);
    const z = 1 + t * .04; g.save(); g.translate(W / 2, 1920); g.scale(z, z); photo(g, 0, 0, 1300, { crop: 'head', glowC: 'rgba(242,169,59,.6)' }); g.restore();
    headline(g, 'Боитесь *стоматолога*?', 'Тіс дәрігерінен қорқасыз ба?', t, { size: 100 });
  } else if (t < 4.8) { // ребёнок
    const lt = t - 2.4;
    warm(g, t);
    balloon(g, 140, 820, 64, '#f4b9a6', t, 0); balloon(g, 940, 860, 60, C.sky, t, 2.4);
    dentalChair(g, 560, 1640, 1.25);
    const swing = Math.sin(t * 6) * .25;
    g.save(); g.translate(500, 1500); person(g, 0, 0, 1.05, { kid: true, shirt: '#f08a24', pants: C.navy3, mood: lt > .5 ? 'laugh' : 'smile', armR: lt > .7 ? -2.6 + Math.sin(t * 8) * .2 : -.3, armL: .3, legL: -1.35 + swing * .5, legR: -1.5 - swing * .5, hairStyle: 'kid' }); g.restore();
    person(g, 820, 1650, 1.25, { coat: true, mood: 'smile', armL: .9 + Math.sin(t * 3) * .1, armR: -.1, look: -.6, skin: '#e9bf9c', hair: '#2a1d16' });
    haha(g, 440, 1060, seg(lt, .5, 1.6)); haha(g, 580, 1000, seg(lt, 1.2, 2.3), .9);
    for (let i = 0; i < 4; i++) star(g, 200 + i * 230, 1210 - (i % 2) * 90, .8, ease.back(seg(lt, .6 + i * .12, 1 + i * .12)), t + i);
    headline(g, 'Меня не боятся *даже дети*', 'Менен тіпті балалар да қорықпайды', lt, { size: 92, box: 'rgba(253,250,245,.94)', color: C.navy, hi: C.wine, kzColor: C.wine });
  } else if (t < 6.8) { // и вам не больно
    const lt = t - 4.8;
    bg(g, C.navy2, C.deep); bokeh(g, t, .25); snow(g, t, .4, 60);
    const sl = ease.out(seg(lt, 0, .5)); photo(g, W / 2 + (1 - sl) * 200, 1990, 1300, { alpha: sl, glowC: 'rgba(242,169,59,.5)' });
    headline(g, '…и вам будет *не больно*', '…сізге де ауырмайды', lt, { size: 96 });
    ['премиум-материалы', 'стерильно', 'гарантия'].forEach((w, i) => { const a = ease.back(seg(lt, .6 + i * .2, .9 + i * .2)); g.save(); g.translate(W / 2, 1260 + i * 110); g.scale(a, a); pill(g, -260, -45, 520, 90, 'rgba(15,24,48,.85)', { r: 45, stroke: C.y1, lw: 3 }); text(g, '✓ ' + w, 0, 15, { size: 42, weight: 800 }); g.restore(); });
  } else if (t < 8.8) {
    bg(g, C.navy2, C.deep); bokeh(g, t, .25); snow(g, t, .5, 80);
    priceHit(g, t - 6.8, { y: 1000 }); flash(g, t, 6.8, .25);
  } else { endCard2(g, t - 8.8, { code: 'ЗУБЫ', extra: 'лечим взрослых и детей', extraKz: 'ересектер мен балаларды емдейміз' }); flash(g, t, 8.8, .25); }
  if (t < 6.8) ribbon(g, t, .25);
  vignette(g, .3);
}
