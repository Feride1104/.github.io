// Рилс 09 — «Ребёнок не садится в кресло?» (11 с)
import { W, H, seg, ease, win, lerp, clamp, text, photo, toothChar } from './lib.js';
import { person, dentalChair } from './people.js';
import { K, kbg, ktag, khead, stampX, star, kidEnd, kcard } from './kids.js';
export const dur = 11;
function sitKid(g, cx, cy, s, t, mood) { // ребёнок сидит в кресле (кресло: cx,cy — основание)
  const seatY = cy - 190 * 1.0; person(g, cx - 40, seatY + 95 * s - 6, s, { kid: true, hairStyle: 'kid', shirt: K.coral, pants: K.ink, mood, legL: -1.35, legR: -1.25, armL: .6 + Math.sin(t * 6) * .3, armR: -2.4 + Math.sin(t * 7) * .25, lean: -.12 });
}
export function draw(g, t) {
  if (t >= 8.3) return kidEnd(g, t - 8.3);
  kbg(g, t);
  ktag(g, 'ДЕТСКАЯ СТОМАТОЛОГИЯ', t, .05);
  if (t < 3.1) {
    const a = 1 - seg(t, 2.85, 3.1); g.save(); g.globalAlpha = a;
    khead(g, 'Ребёнок *не садится* в кресло?', 'Бала стоматолог креслосына отырмай ма?', 340, t - .1, { size: 96 });
    for (const [x, lab, a0] of [[270, 'у одного врача', 1.0], [810, 'у другого', 1.5]]) {
      const p = ease.back(seg(t, a0 - .5, a0)); g.save(); g.globalAlpha *= clamp(p * 2); dentalChair(g, x, 1420, .62); g.restore();
      stampX(g, x - 20, 1230, 1.2, seg(t, a0, a0 + .35)); text(g, lab, x, 1510, { size: 34, weight: 800, color: K.coral, alpha: seg(t, a0, a0 + .3) });
    }
    const sh = Math.sin(t * 14) * .35 * seg(t, 1.3, 1.5);
    person(g, 540, 1800, 1.25, { kid: true, hairStyle: 'kid', shirt: K.coral, pants: K.ink, mood: 'scared', look: sh, sweat: seg(t, 1.6, 2), armL: .9, armR: -.9 });
    g.restore(); return;
  }
  if (t < 6.1) {
    const lt = t - 3.1, a = Math.min(seg(lt, 0, .25), 1 - seg(t, 5.85, 6.1)); g.save(); g.globalAlpha = a;
    khead(g, 'У меня садятся даже те, кто *плакал* у других', 'Басқа дәрігерде жылаған балалар маған отырады', 320, lt, { size: 82 });
    const sl = ease.out(seg(lt, .2, .9)); g.save(); g.fillStyle = K.sun; g.globalAlpha *= .4 * sl; g.beginPath(); g.arc(760, 1300, 330, 0, 7); g.fill(); g.restore();
    photo(g, 760 + (1 - sl) * 400, 1920, 1080, { alpha: sl });
    const happy = lt > 1.4; const wave = happy ? Math.sin(t * 10) * .35 : 0;
    person(g, 270, 1800, 1.25, { kid: true, hairStyle: 'kid', shirt: K.coral, pants: K.ink, mood: happy ? 'laugh' : 'sad', armR: happy ? -2.6 + wave : -.2, look: .8 });
    if (happy) for (let i = 0; i < 4; i++) star(g, 270 + Math.cos(i * 1.6 + t * 2) * 140, 1270 + Math.sin(i * 1.6 + t * 2) * 60, 20, [K.sun, K.mint, K.sky, K.lilac][i], t * 2, seg(lt, 1.4, 1.7));
    g.restore(); return;
  }
  const lt = t - 6.1, a = Math.min(seg(lt, 0, .25), 1 - seg(t, 8.05, 8.3)); g.save(); g.globalAlpha = a;
  khead(g, 'Секрет — *не спешить*', 'Құпиясы — асықпау', 330, lt, { size: 96 });
  kcard(g, 120, 520, W - 240, 150, '#fff', { r: 75 }); text(g, 'сначала знакомство — потом лечение', W / 2, 610, { size: 42, weight: 800, color: K.ink, alpha: seg(lt, .4, .7) });
  dentalChair(g, 560, 1560, 1.1); sitKid(g, 560, 1560, 1.1, t, 'laugh');
  for (let i = 0; i < 7; i++) { const p = seg(lt, .5, 1.3); star(g, 520 + Math.cos(i * .9) * 380 * ease.out(p), 1150 + Math.sin(i * .9) * 200 * ease.out(p) - p * 80, 18 + (i % 3) * 8, [K.coral, K.mint, K.sky, K.sun, K.lilac][i % 5], t * 3, 1 - seg(lt, 1.3, 2)); }
  const b = ease.back(seg(lt, .9, 1.3)); g.save(); g.translate(860, 900); g.rotate(.12); g.scale(b, b); g.fillStyle = K.sun; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 104, 0, 7); g.stroke();
  text(g, 'Я — ГЕРОЙ', 0, -4, { size: 38, weight: 900, color: K.ink }); text(g, 'кресла!', 0, 38, { size: 30, weight: 800, color: K.ink }); g.restore();
  g.restore();
}
