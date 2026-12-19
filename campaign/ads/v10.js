// Рилс 10 — «3 фразы, которые пугают ребёнка перед стоматологом» (13 с)
import { W, H, seg, ease, win, clamp, text, wrapLines } from './lib.js';
import { person } from './people.js';
import { K, kbg, ktag, khead, kcard, stampX, check, kidEnd } from './kids.js';
export const dur = 13;
const PH = [
  ['Не бойся, будет не больно', 'ребёнок слышит «бойся» и «больно»', 'Доктор просто посчитает твои зубки', 'Дәрігер тістеріңді санап береді'],
  ['Будешь капризничать — сделают укол', 'врач превращается в наказание', 'Доктор помогает зубкам быть сильными', 'Дәрігер тістерге күш береді'],
  ['Потерпи чуть-чуть', 'значит, будет неприятно', 'Я рядом. Ты справишься!', 'Мен қасыңдамын. Сен істей аласың!'],
];
export function draw(g, t) {
  if (t >= 10.2) return kidEnd(g, t - 10.2, { line: 'Лечим детей без страха', sub: 'Балаларды қорқынышсыз емдейміз' });
  kbg(g, t); ktag(g, 'СОВЕТ РОДИТЕЛЯМ', t, .05);
  if (t < 2.4) {
    g.save(); g.globalAlpha = 1 - seg(t, 2.15, 2.4);
    text(g, '3', W / 2, 900, { size: 520, weight: 900, color: K.coral, alpha: ease.out(seg(t, 0, .4)) });
    khead(g, 'фразы, которые *пугают* ребёнка перед стоматологом', 'Баланы стоматологтан қорқытатын 3 сөз', 1060, t - .3, { size: 76 });
    person(g, 540, 1830, 1.0, { kid: true, hairStyle: 'kid', shirt: K.sky, pants: K.ink, mood: 'scared', sweat: seg(t, .8, 1.2) });
    g.restore(); return;
  }
  const i = Math.min(2, Math.floor((t - 2.4) / 2.6)), lt = t - 2.4 - i * 2.6; const [bad, why, good, gkz] = PH[i];
  const a = Math.min(seg(lt, 0, .2), 1 - seg(lt, 2.4, 2.6)); g.save(); g.globalAlpha = a;
  text(g, `${i + 1} / 3`, W / 2, 330, { size: 44, weight: 900, color: K.coral });
  // плохо
  const p1 = ease.back(seg(lt, 0, .4)); g.save(); g.translate(0, (1 - p1) * 60); g.globalAlpha *= clamp(p1 * 2);
  kcard(g, 90, 400, W - 180, 330, '#fff'); text(g, 'НЕ ГОВОРИТЕ', 150, 475, { size: 28, weight: 900, color: K.coral, align: 'left' });
  const lines = wrapLines(g, `«${bad}»`, 700, 56, 'Inter', 800); lines.forEach((ln, k) => text(g, ln, 150, 555 + k * 66, { size: 56, weight: 800, color: K.ink, align: 'left' }));
  const sp = seg(lt, .55, .85); if (sp > 0) { g.strokeStyle = K.coral; g.lineWidth = 7; lines.forEach((ln, k) => { g.font = '800 56px Inter'; const w = g.measureText(ln).width * sp; g.beginPath(); g.moveTo(150, 537 + k * 66); g.lineTo(150 + w, 537 + k * 66); g.stroke(); }); }
  text(g, why, 150, 555 + lines.length * 66 + 6, { size: 30, weight: 600, color: K.mute, align: 'left', alpha: seg(lt, .6, .9) });
  stampX(g, W - 190, 470, .8, seg(lt, .5, .8)); g.restore();
  // хорошо
  const p2 = ease.back(seg(lt, .9, 1.3)); g.save(); g.translate(0, (1 - p2) * 60); g.globalAlpha *= clamp(p2 * 2);
  kcard(g, 90, 790, W - 180, 330, '#e3f6ef'); text(g, 'ЛУЧШЕ СКАЖИТЕ', 150, 865, { size: 28, weight: 900, color: '#1f8f6e', align: 'left' });
  const l2 = wrapLines(g, `«${good}»`, 700, 56, 'Inter', 800); l2.forEach((ln, k) => text(g, ln, 150, 945 + k * 66, { size: 56, weight: 800, color: K.ink, align: 'left' }));
  text(g, gkz, 150, 945 + l2.length * 66 + 6, { size: 30, weight: 600, color: '#1f8f6e', align: 'left' });
  check(g, W - 190, 860, .9, seg(lt, 1.1, 1.6)); g.restore();
  const happy = lt > 1.1; person(g, 540, 1830, 1.15, { kid: true, hairStyle: 'kid', shirt: K.sky, pants: K.ink, mood: happy ? 'laugh' : 'scared', armR: happy ? -2.5 + Math.sin(t * 9) * .3 : -.2, armL: happy ? -2.5 : .2, sweat: happy ? 0 : .8 });
  g.restore();
}
