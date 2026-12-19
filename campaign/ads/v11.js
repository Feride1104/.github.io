// Рилс 11 — «Как проходит первый визит ребёнка» (12 с)
import { W, H, seg, ease, win, clamp, lerp, text, toothChar, photo } from './lib.js';
import { person, dentalChair } from './people.js';
import { K, kbg, ktag, khead, kcard, star, check, kidEnd } from './kids.js';
export const dur = 12;
const ST = [
  ['Знакомимся и болтаем', 'без инструментов и без спешки', 'Танысып, сөйлесеміз', K.sky],
  ['Катаемся на кресле', 'кресло — это аттракцион', 'Креслода серуендейміз', K.mint],
  ['Считаем зубки', 'осмотр — как игра', 'Тістерді санаймыз', K.sun],
  ['Награда за смелость', 'а маме — понятный план', 'Батылдығы үшін сыйлық', K.lilac],
];
function icon(g, i, x, y, t, p) {
  g.save(); g.translate(x, y); g.scale(p, p);
  if (i === 0) { person(g, -120, 300, 1.0, { kid: true, hairStyle: 'kid', shirt: K.coral, pants: K.ink, mood: 'smile', armR: -2.5 + Math.sin(t * 9) * .3, look: .6 }); kcard(g, -20, -230, 300, 120, '#fff', { r: 60, shadow: 16 }); text(g, 'Привет!', 130, -152, { size: 50, weight: 900, color: K.ink }); }
  if (i === 1) { const up = Math.sin(t * 3) * 30; dentalChair(g, 0, 280 - up, .9); g.fillStyle = K.ink; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(330, 40 + s * 70); g.lineTo(300, 40 + s * 30); g.lineTo(360, 40 + s * 30); g.closePath(); g.fill(); } }
  if (i === 2) { toothChar(g, -40, 120, 1.5, { mood: 'happy' }); g.strokeStyle = '#9aa6bb'; g.lineWidth = 14; g.lineCap = 'round'; const a = Math.sin(t * 4) * .2; g.save(); g.translate(170, 80); g.rotate(-.7 + a); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 230); g.stroke(); g.fillStyle = '#dfe7f3'; g.strokeStyle = '#9aa6bb'; g.lineWidth = 8; g.beginPath(); g.arc(0, -40, 44, 0, 7); g.fill(); g.stroke(); g.restore();
    for (let k = 0; k < 3; k++) text(g, String(k + 1), -200 + k * 90, -150 - Math.abs(Math.sin(t * 4 + k)) * 20, { size: 60, weight: 900, color: [K.coral, K.mint, K.sky][k], alpha: seg(t % 3, k * .3, k * .3 + .2) }); }
  if (i === 3) { g.fillStyle = K.coral; g.beginPath(); g.moveTo(-60, -200); g.lineTo(-20, -40); g.lineTo(20, -40); g.lineTo(60, -200); g.closePath(); g.fill(); g.fillStyle = K.sun; g.beginPath(); g.arc(0, 60, 130, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(0, 60, 110, 0, 7); g.stroke(); star(g, 0, 60, 70, '#fff', Math.sin(t * 2) * .2); for (let k = 0; k < 5; k++) star(g, Math.cos(k * 1.25 + t) * 230, 60 + Math.sin(k * 1.25 + t) * 200, 18, [K.mint, K.sky, K.coral, K.lilac, K.sun][k], t * 3); }
  g.restore();
}
export function draw(g, t) {
  if (t >= 9.3) return kidEnd(g, t - 9.3, { line: 'Первый визит — без слёз', sub: 'Алғашқы сапар — көз жассыз' });
  kbg(g, t); ktag(g, 'ДЛЯ РОДИТЕЛЕЙ', t, .05);
  if (t < 1.8) { g.save(); g.globalAlpha = 1 - seg(t, 1.6, 1.8); khead(g, 'Как проходит *первый визит* ребёнка', 'Баланың алғашқы сапары қалай өтеді', 600, t - .1, { size: 96 }); person(g, 540, 1750, 1.3, { kid: true, hairStyle: 'kid', shirt: K.coral, pants: K.ink, mood: 'smile', look: Math.sin(t * 3) * .5 }); g.restore(); return; }
  const i = Math.min(3, Math.floor((t - 1.8) / 1.875)), lt = t - 1.8 - i * 1.875; const [ru, sub, kzs, col] = ST[i];
  // шкала шагов
  for (let k = 0; k < 4; k++) { const x = 210 + k * 220, on = k <= i; g.fillStyle = on ? ST[k][3] : 'rgba(29,42,74,.12)'; g.beginPath(); g.arc(x, 330, k === i ? 48 : 38, 0, 7); g.fill(); text(g, String(k + 1), x, 346, { size: 42, weight: 900, color: on ? K.ink : 'rgba(29,42,74,.4)' }); if (k < 3) { g.fillStyle = k < i ? ST[k][3] : 'rgba(29,42,74,.12)'; g.fillRect(x + 50, 326, 120, 8); } }
  const a = Math.min(seg(lt, 0, .2), 1 - seg(lt, 1.7, 1.875)); g.save(); g.globalAlpha = a;
  const p = ease.back(seg(lt, 0, .45));
  g.save(); g.fillStyle = col; g.globalAlpha *= .35; g.beginPath(); g.arc(W / 2, 1000, 340 * p, 0, 7); g.fill(); g.restore();
  icon(g, i, W / 2, 1000, t, p);
  text(g, ru, W / 2, 1520, { size: 76, weight: 900, color: K.ink, alpha: seg(lt, .15, .4) });
  text(g, sub, W / 2, 1590, { size: 40, weight: 700, color: K.mute, alpha: seg(lt, .25, .5) });
  text(g, kzs, W / 2, 1645, { size: 30, weight: 600, color: K.mute, alpha: seg(lt, .3, .55) });
  g.restore();
}
