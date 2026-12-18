// Ролик 5 · человечки · «Больно? Долго? Дорого?» — три мифа
import { W, H, C, SERIF, SANS, seg, ease, lerp, clamp, text, kz, pill, bg, vignette, glow, snow, bokeh, sparkle, endCard, wipe, flash, titleBlock, kinetic, toothChar, shake, ribbon, priceHit, endCard2, photo, headline } from './lib.js';
import { person, dentalChair } from './people.js';
export const dur = 14;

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
  g.save(); g.translate(W / 2, 480); g.scale(a, a);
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
  if (t < 2) { // три вопроса
    bg(g, C.navy2, C.deep); bokeh(g, t, .2); snow(g, t, .4, 60);
    ['Больно?', 'Долго?', 'Дорого?'].forEach((w, i) => {
      const a = ease.back(seg(t, .1 + i * .22, .45 + i * .22));
      g.save(); g.translate(W / 2 + (i - 1) * 40, 520 + i * 160); g.rotate((i - 1) * -.04); g.scale(a, a);
      text(g, w, 0, 0, { size: 140, fam: SERIF, color: i === 1 ? C.y1 : '#fff' }); g.restore();
    });
    kz(g, 'Ауырта ма? Ұзаққа созыла ма? Қымбат па?', W / 2, 950, t - .8, { size: 38 });
    person(g, W / 2 + Math.sin(t * 50) * 4, 1700, 1.3, guy({ mood: 'scared', sweat: seg(t, .3, .7), armL: .6, armR: .6, lean: Math.sin(t * 40) * .03 }));
  } else if (t < 5) { // миф 1
    const lt = t - 2; paper(g);
    mythTag(g, 'Больно?', 'Ауырта ма?', 1, lt, seg(lt, .6, 1));
    dentalChair(g, 420, 1680, 1.15);
    const relax = seg(lt, .8, 1.2);
    g.save(); g.translate(360, 1570); person(g, 0, 0, 1.05, guy({ mood: relax > .5 ? 'smile' : 'scared', sweat: 1 - relax, legL: -1.4, legR: -1.5, armL: .4, armR: .4 })); g.restore();
    person(g, 800, 1680, 1.25, doc({ armL: 1.1 + Math.sin(t * 3) * .1, look: -.6 }));
    cloud(g, 330, 1080, .75, seg(lt, .2, .5) * (1 - seg(lt, .8, 1)), g => bolt(g));
    cloud(g, 330, 1080, .75, seg(lt, 1, 1.3), g => heart(g));
    if (lt > 1.1) answer(g, 'Анестезия и бережная методика —\nкак для детей', 'Анестезия және ұқыпты әдістеме', 660, lt - 1.1);
  } else if (t < 8) { // миф 2
    const lt = t - 5; paper(g);
    mythTag(g, 'Долго?', 'Ұзаққа созыла ма?', 2, lt, seg(lt, .6, 1));
    pill(g, 110, 950, W - 220, 300, '#fff', { r: 36, shadow: 30 });
    text(g, 'План лечения · Емдеу жоспары', W / 2, 1015, { size: 34, weight: 700, color: C.ink });
    for (let i = 0; i < 6; i++) { const x = 200 + i * 136, y = 1130; const done = seg(lt, .4 + i * .15, .6 + i * .15); g.fillStyle = done > 0 ? C.gold : '#efe7db'; g.beginPath(); g.arc(x, y, 50 * (.8 + .2 * ease.back(done)), 0, 7); g.fill(); text(g, done > .5 ? '✓' : String(i + 1), x, y + 16, { size: 44, weight: 800, color: done > .5 ? C.navy : '#a59c8f' }); }
    text(g, 'визиты', W / 2, 1228, { size: 28, weight: 600, color: '#6b6a72' });
    const cyc = (lt * .9) % 1, x = lerp(140, 700, cyc), st = Math.sin(lt * 12) * .5;
    g.fillStyle = C.navy2; g.beginPath(); g.roundRect(800, 1330, 200, 350, [100, 100, 0, 0]); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.arc(970, 1520, 12, 0, 7); g.fill();
    person(g, x, 1680, 1.1, guy({ mood: 'smile', legL: st, legR: -st, armL: -st * .6, armR: st * .6, shirt: '#a8637a' }));
    if (lt > 1.1) answer(g, '4–6 визитов по плану —\nи всё вылечено', 'Жоспар бойынша 4–6 келу', 660, lt - 1.1);
  } else if (t < 11) { // миф 3 + цена
    const lt = t - 8; bg(g, C.navy2, C.deep); bokeh(g, t, .25); snow(g, t, .4, 60);
    g.save(); g.translate(W / 2, 480); const a = ease.back(seg(lt, 0, .3)); g.scale(a, a);
    text(g, 'МИФ 3', 0, -60, { size: 34, weight: 800, color: C.y1, track: 6 }); text(g, 'Дорого?', 0, 50, { size: 130, fam: SERIF, color: '#fff' });
    const b = seg(lt, .45, .8); g.strokeStyle = C.hot; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(-260, 20); g.lineTo(-260 + 520 * ease.out(b), 0); g.stroke();
    const sn = ease.back(seg(lt, .6, .9)); g.save(); g.translate(240, -20); g.rotate(-.2); g.scale(sn, sn); pill(g, -110, -44, 220, 88, C.hot, { r: 18 }); text(g, 'НЕТ', 0, 18, { size: 54, weight: 900, color: '#fff' }); g.restore();
    g.restore();
    if (lt > .8) priceHit(g, lt - .8, { y: 1100 });
  } else { endCard2(g, t - 11, { code: 'ЗУБЫ', extra: 'не больно · по плану · одна цена', extraKz: 'ауыртпай · жоспармен · бір баға' }); flash(g, t, 11, .25); }
  if (t < 11) ribbon(g, t, .2);
  vignette(g, .3);
}
