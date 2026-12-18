// Ролик 5 · человечки · «Больно? Долго? Дорого?» — три мифа
import { W, H, C, SERIF, SANS, seg, ease, lerp, clamp, text, kz, pill, bg, vignette, glow, snow, bokeh, sparkle, endCard, wipe, flash, titleBlock, kinetic, toothChar, shake } from './lib.js';
import { person, dentalChair } from './people.js';
export const dur = 20;

const doc = (o = {}) => ({ coat: true, skin: '#e9bf9c', hair: '#2a1d16', ...o });
const guy = (o = {}) => ({ shirt: '#5b8a6a', pants: '#2d3f6b', skin: '#f1c7a5', hair: '#4a3324', ...o });

function cloud(g, x, y, s, a, draw) {
  if (a <= 0) return; g.save(); g.globalAlpha *= clamp(a); g.translate(x, y); g.scale(s * (.7 + .3 * ease.back(clamp(a))), s * (.7 + .3 * ease.back(clamp(a))));
  g.fillStyle = '#fff'; g.beginPath(); for (const [cx, cy, r] of [[-80, 10, 70], [0, -30, 90], [85, 5, 70], [0, 40, 75]]) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 7); } g.fill();
  g.beginPath(); g.arc(-110, 120, 18, 0, 7); g.arc(-140, 160, 10, 0, 7); g.fill();
  draw(g); g.restore();
}
function bolt(g) { g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(10, -80); g.lineTo(-40, 10); g.lineTo(0, 10); g.lineTo(-20, 80); g.lineTo(45, -15); g.lineTo(5, -15); g.lineTo(25, -80); g.closePath(); g.fill(); g.stroke(); }
function heart(g) { g.fillStyle = '#e2647a'; g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-90, -10, -40, -80, 0, -30); g.bezierCurveTo(40, -80, 90, -10, 0, 50); g.fill(); }
function mythTag(g, word, kzw, i, t, busted) {
  const a = ease.back(seg(t, 0, .4));
  g.save(); g.translate(W / 2, 330); g.scale(a, a);
  text(g, `МИФ ${i}`, 0, -60, { size: 34, weight: 800, color: C.wine, track: 6 });
  text(g, word, 0, 50, { size: 130, fam: SERIF, color: C.navy });
  text(g, kzw, 0, 110, { size: 38, weight: 600, color: C.wine });
  if (busted > 0) { g.save(); g.strokeStyle = C.wine; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(-260, 20); g.lineTo(-260 + 520 * ease.out(busted), 0); g.stroke(); g.restore();
    const s = ease.back(seg(busted, .3, 1)); g.save(); g.translate(240, -20); g.rotate(-.2); g.scale(s, s); pill(g, -110, -44, 220, 88, C.wine, { r: 18 }); text(g, 'НЕТ', 0, 18, { size: 54, weight: 900, color: '#fff' }); g.restore(); }
  g.restore();
}
function answer(g, ru, kzs, y, t) {
  const a = seg(t, 0, .4); g.save(); g.globalAlpha = a; g.translate(0, (1 - ease.out(a)) * 60);
  pill(g, 60, y, W - 120, 240, C.navy, { r: 36, shadow: 30 });
  const lines = ru.split('\n'); lines.forEach((l, i) => text(g, l, W / 2, y + 80 + i * 56, { size: 44, weight: 700, color: '#fff' }));
  text(g, kzs, W / 2, y + 80 + lines.length * 56 + 6, { size: 30, weight: 500, color: C.gold2 });
  g.restore();
}
function paper(g) { bg(g, '#fbf6ef', '#efe5d6'); g.fillStyle = '#e6dccd'; g.fillRect(0, 1640, W, H - 1640); }

export function draw(g, t) {
  if (t < 2.8) { // три вопроса
    bg(g, C.navy2, C.deep); bokeh(g, t, .2); snow(g, t, .4, 60);
    ['Больно?', 'Долго?', 'Дорого?'].forEach((w, i) => {
      const a = ease.back(seg(t, .15 + i * .3, .55 + i * .3));
      g.save(); g.translate(W / 2 + (i - 1) * 40, 420 + i * 170); g.rotate((i - 1) * -.04); g.scale(a, a);
      text(g, w, 0, 0, { size: 140, fam: SERIF, color: i === 1 ? C.gold2 : '#fff' }); g.restore();
    });
    kz(g, 'Ауырта ма? Ұзаққа созыла ма? Қымбат па?', W / 2, 920, t - 1.2, { size: 38 });
    // человечек дрожит
    const trem = Math.sin(t * 40) * .03;
    person(g, W / 2 + Math.sin(t * 50) * 4, 1640, 1.35, guy({ mood: 'scared', sweat: seg(t, .5, 1), armL: .6, armR: .6, lean: trem }));
    text(g, '3 причины, почему взрослые откладывают зубы', W / 2, 1760, { size: 36, weight: 600, color: C.sky, alpha: seg(t, 1.5, 2) });
  } else if (t < 8) { // миф 1: больно
    const lt = t - 2.8; paper(g);
    mythTag(g, 'Больно?', 'Ауырта ма?', 1, lt, seg(lt, 2.2, 2.8));
    dentalChair(g, 420, 1640, 1.2);
    const relax = seg(lt, 2.4, 3);
    g.save(); g.translate(360, 1520); person(g, 0, 0, 1.1, guy({ mood: relax > .5 ? 'smile' : 'scared', sweat: 1 - relax, legL: -1.4, legR: -1.5, armL: .4, armR: .4 })); g.restore();
    person(g, 800, 1640, 1.3, doc({ armL: 1.1 + Math.sin(t * 3) * .1, look: -.6 }));
    cloud(g, 330, 880, .9, seg(lt, .4, .8) * (1 - seg(lt, 2.2, 2.5)), g => { g.save(); g.scale(.9, .9); bolt(g); g.restore(); });
    cloud(g, 330, 880, .9, seg(lt, 2.5, 2.9), g => { heart(g); });
    if (lt > 2.9) answer(g, 'Анестезия и бережная методика —\nта же, что для детей', 'Анестезия және балаларға арналған ұқыпты әдістеме', 520, lt - 2.9);
  } else if (t < 13) { // миф 2: долго
    const lt = t - 8; paper(g);
    mythTag(g, 'Долго?', 'Ұзаққа созыла ма?', 2, lt, seg(lt, 1.9, 2.5));
    // календарь-план 6 кружков
    const days = ['1', '2', '3', '4', '5', '6'];
    pill(g, 110, 820, W - 220, 330, '#fff', { r: 36, shadow: 30 });
    text(g, 'План лечения · Емдеу жоспары', W / 2, 890, { size: 34, weight: 700, color: C.ink });
    days.forEach((d, i) => {
      const x = 200 + i * 136, y = 1010; const done = seg(lt, .5 + i * .25, .8 + i * .25);
      g.fillStyle = done > 0 ? C.gold : '#efe7db'; g.beginPath(); g.arc(x, y, 50 * (.8 + .2 * ease.back(done)), 0, 7); g.fill();
      text(g, done > .5 ? '✓' : d, x, y + 16, { size: 44, weight: 800, color: done > .5 ? C.navy : '#a59c8f' });
    });
    text(g, 'визиты', W / 2, 1115, { size: 28, weight: 600, color: '#6b6a72' });
    // человечек ходит к двери
    const cyc = (lt * .9) % 1; const x = lerp(140, 760, cyc); const st = Math.sin(lt * 12) * .5;
    g.fillStyle = C.navy2; g.beginPath(); g.roundRect(800, 1250, 200, 390, [100, 100, 0, 0]); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.arc(970, 1460, 12, 0, 7); g.fill();
    text(g, 'dr.ilmir', 900, 1225, { size: 40, fam: SERIF, color: C.navy });
    person(g, x, 1640, 1.2, guy({ mood: 'smile', legL: st, legR: -st, armL: -st * .6, armR: st * .6, shirt: '#a8637a' }));
    if (lt > 2.5) answer(g, '4–6 визитов по плану —\nи всё вылечено', 'Жоспар бойынша 4–6 келу — бәрі емделді', 520, lt - 2.5);
  } else if (t < 16.6) { // миф 3: дорого
    const lt = t - 13; paper(g);
    mythTag(g, 'Дорого?', 'Қымбат па?', 3, lt, seg(lt, 1.6, 2.2));
    // телефон с Kaspi
    const p = ease.back(seg(lt, .3, .8));
    g.save(); g.translate(330, 1250); g.scale(p, p); g.rotate(-.06);
    pill(g, -170, -330, 340, 640, C.ink, { r: 48 }); pill(g, -150, -300, 300, 580, '#fff', { r: 32 });
    pill(g, -120, -250, 240, 80, '#f14635', { r: 20 }); text(g, 'Kaspi 0-0-12', 0, -198, { size: 34, weight: 800, color: '#fff' });
    text(g, '25 000 ₸', 0, -50, { size: 64, weight: 800, color: C.ink }); text(g, 'в месяц', 0, 0, { size: 32, weight: 600, color: '#6b6a72' });
    text(g, 'айына', 0, 40, { size: 28, weight: 500, color: C.wine });
    for (let i = 0; i < 12; i++) { const on = seg(lt, .8 + i * .07, .9 + i * .07); g.fillStyle = on > 0 ? C.gold : '#efe7db'; g.beginPath(); g.arc(-110 + (i % 6) * 44, 120 + ((i / 6) | 0) * 50, 16, 0, 7); g.fill(); }
    text(g, '12 платежей · без переплат', 0, 250, { size: 22, weight: 600, color: '#6b6a72' });
    g.restore();
    person(g, 780, 1640, 1.3, guy({ mood: lt > 1.8 ? 'laugh' : 'sad', armL: lt > 1.8 ? 2.6 + Math.sin(t * 8) * .2 : .3, armR: .3, shirt: '#c9a063' }));
    if (lt > 2.2) answer(g, 'Одна цена за всё — 300 000 ₸\nили 25 000 ₸ в месяц', 'Бәріне бір баға — немесе айына 25 000 ₸', 520, lt - 2.2);
    wipe(g, t, 16.35, .5);
  } else {
    endCard(g, t - 16.6, { code: 'ЗУБЫ', sub: 'Не больно · по плану · одна цена', subKz: 'Ауыртпай · жоспармен · бір баға' });
  }
  vignette(g, .3);
}
