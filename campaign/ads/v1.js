// Ролик 1 · 2D-анимация · «Откладываете зубы с прошлого Нового года?»
import { W, H, C, SERIF, SANS, seg, ease, win, lerp, clamp, text, kinetic, kz, pill, rr, bg, vignette, glow, snow, bokeh, sparkle, toothChar, sprite, card, brandTag, endCard, wipe, flash, shake, toothIcon, titleBlock, ribbon, priceHit, endCard2, photo, headline } from './lib.js';
export const dur = 12;

function calendar(g, x, y, s, year, flip) {
  g.save(); g.translate(x, y); g.scale(s, s);
  pill(g, -210, -250, 420, 500, C.paper, { r: 26, shadow: 40 });
  rr(g, -210, -250, 420, 140, [26, 26, 0, 0]); g.fillStyle = C.wine; g.fill();
  for (const dx of [-120, 120]) { pill(g, dx - 12, -280, 24, 70, '#c8c8c8', { r: 12 }); }
  text(g, 'ДЕКАБРЬ', 0, -160, { size: 44, weight: 800, color: '#fff', track: 4 });
  text(g, '31', 0, 70, { size: 230, fam: SERIF, color: C.ink });
  text(g, String(year), 0, 180, { size: 56, weight: 700, color: C.wine });
  if (flip > 0 && flip < 1) { // отрывающийся листок
    g.save(); g.translate(0, -110); g.rotate(-flip * 1.2); g.translate(flip * 260, flip * 500); g.globalAlpha = 1 - flip;
    pill(g, -210, 0, 420, 360, '#efe7db', { r: 10 }); text(g, '31', 0, 240, { size: 200, fam: SERIF, color: '#bbb' }); g.restore();
  }
  g.restore();
}
function bubble(g, x, y, s, a, str) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(.6 + .4 * ease.back(a), .6 + .4 * ease.back(a));
  pill(g, -170, -60, 340, 110, '#fff', { r: 55, shadow: 20 }); g.beginPath(); g.moveTo(-40, 45); g.lineTo(-80, 95); g.lineTo(0, 48); g.fillStyle = '#fff'; g.fill();
  text(g, str, 0, 14, { size: 40, fam: 'Caveat', weight: 700, color: C.ink }); g.restore();
}
function nut(g, x, y, s, broken = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const side of [-1, 1]) {
    g.save(); g.translate(side * broken * 60, -broken * 30 + broken * broken * 120); g.rotate(side * broken * 1.4);
    g.beginPath(); g.ellipse(side * 2, 0, 44, 52, 0, side < 0 ? Math.PI / 2 : -Math.PI / 2, side < 0 ? Math.PI * 1.5 : Math.PI / 2); g.closePath();
    g.fillStyle = '#b07a45'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#6b4424'; g.stroke();
    g.strokeStyle = 'rgba(80,45,20,.6)'; g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(side * 6, i * 16); g.quadraticCurveTo(side * 30, i * 16 + 8, side * 38, i * 14); g.stroke(); }
    g.restore();
  }
  g.restore();
}
function burst(g, x, y, s, a, str) {
  if (a <= 0) return; g.save(); g.globalAlpha *= clamp(a * 3) * (1 - seg(a, .7, 1)); g.translate(x, y); const sc = ease.back(clamp(a * 2)) * s; g.scale(sc, sc); g.rotate(-.12);
  g.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? 120 : 190; const an = i / 24 * Math.PI * 2; g.lineTo(Math.cos(an) * r * 1.3, Math.sin(an) * r); } g.closePath();
  g.fillStyle = C.gold; g.fill(); g.lineWidth = 8; g.strokeStyle = C.ink; g.stroke();
  text(g, str, 0, 30, { size: 96, weight: 900, color: C.ink }); g.restore();
}
function table(g, t) {
  // скатерть и стол
  const gr = g.createLinearGradient(0, 1150, 0, H); gr.addColorStop(0, '#8a3a52'); gr.addColorStop(1, '#5a1f33'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, 1250); g.quadraticCurveTo(W / 2, 1180, W, 1250); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  // тарелка
  g.fillStyle = '#f4efe6'; g.beginPath(); g.ellipse(560, 1420, 330, 90, 0, 0, 7); g.fill(); g.fillStyle = '#e6dccd'; g.beginPath(); g.ellipse(560, 1420, 240, 60, 0, 0, 7); g.fill();
  // бокал
  g.save(); g.globalAlpha = .85; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(170, 1080); g.quadraticCurveTo(150, 1220, 220, 1250); g.quadraticCurveTo(290, 1220, 270, 1080); g.closePath(); g.stroke();
  g.fillStyle = 'rgba(230,197,143,.55)'; g.beginPath(); g.moveTo(160, 1150); g.quadraticCurveTo(155, 1225, 220, 1245); g.quadraticCurveTo(285, 1225, 280, 1150); g.fill();
  g.beginPath(); g.moveTo(220, 1250); g.lineTo(220, 1370); g.moveTo(170, 1375); g.lineTo(270, 1375); g.stroke(); g.restore();
  // мандарины
  for (const [x, y] of [[880, 1360], [950, 1400], [860, 1430]]) { g.fillStyle = '#f08a24'; g.beginPath(); g.arc(x, y, 46, 0, 7); g.fill(); g.fillStyle = '#4f8a3a'; g.beginPath(); g.ellipse(x + 8, y - 44, 16, 7, -.5, 0, 7); g.fill(); }
  // гирлянда сверху
  g.strokeStyle = '#2a3a60'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 820); g.quadraticCurveTo(W / 2, 960, W, 820); g.stroke();
  for (let i = 0; i < 9; i++) { const x = 60 + i * 120; const yy = 820 + Math.sin(i / 8 * Math.PI) * 70; const on = .5 + .5 * Math.sin(t * 5 + i * 1.7); glow(g, x, yy + 20, 60, ['#e6c58f', '#f4b9a6', '#9fb7e0'][i % 3], .5 * on + .2); g.fillStyle = ['#e6c58f', '#f4b9a6', '#9fb7e0'][i % 3]; g.beginPath(); g.ellipse(x, yy + 18, 11, 16, 0, 0, 7); g.fill(); }
}
function clinic(g) {
  bg(g, '#fbf6ef', '#efe5d6');
  g.fillStyle = 'rgba(201,160,99,.18)'; g.beginPath(); g.arc(860, 700, 420, 0, 7); g.fill();
  // окно
  pill(g, 600, 260, 380, 520, '#dde7f5', { r: 30 }); g.fillStyle = '#fff'; g.fillRect(785, 260, 10, 520); g.fillRect(600, 515, 380, 10);
  // пол
  g.fillStyle = '#e6dccd'; g.fillRect(0, 1500, W, H - 1500);
}
function check(g, x, y, p) {
  pill(g, x - 30, y - 30, 60, 60, p > 0 ? C.gold : 'rgba(255,255,255,.15)', { r: 18 });
  if (p > 0) { g.save(); g.strokeStyle = C.navy; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); const e = ease.out(p); g.moveTo(x - 15, y); g.lineTo(x - 15 + 12 * Math.min(1, e * 2), y + 12 * Math.min(1, e * 2)); if (e > .5) g.lineTo(x - 3 + 22 * (e - .5) * 2, y + 12 - 30 * (e - .5) * 2); g.stroke(); g.restore(); }
}

export function draw(g, t) {
  if (t < 2.4) { // крючок: годы летят
    bg(g, '#1d2b4d', C.deep); bokeh(g, t, .2); snow(g, t, .6);
    const flips = [.5, 1.0, 1.5]; let year = 2023; let flip = 0;
    for (const f of flips) { if (t > f) year++; const p = seg(t, f - .3, f); if (p > 0 && p < 1) flip = p; }
    calendar(g, 360, 1130, 1, flip > 0 ? year + 1 : year, flip);
    const sad = clamp((year - 2023) / 3);
    toothChar(g, 800, 1380, 1.15 - .05 * sad, { mood: sad > .3 ? 'sad' : 'ok', crack: sad, squash: Math.sin(t * 6) * .1 });
    bubble(g, 780, 1110, 1, seg(t, .3, .6), 'после праздников…');
    headline(g, 'Зубы «после праздников» *уже 3 года*?', 'Тістер «мерекеден кейін» — 3 жыл бойы ма?', t, { size: 84 });
  } else if (t < 4.3) { // орех
    const lt = t - 2.4;
    g.save(); shake(g, t, 3.3, .45, 22);
    bg(g, '#22325a', '#141e38'); bokeh(g, t, .3, [400, 1000]); table(g, t);
    const bite = seg(lt, .5, .85), after = seg(lt, .85, 1.4);
    nut(g, 560, 1370, 1.1, ease.out(seg(lt, .85, 1.3)));
    const ty = lt < .5 ? 1120 + Math.sin(lt * 9) * 12 : lt < .85 ? lerp(1120, 1250, ease.in(bite)) : lerp(1250, 1110, ease.out(after));
    toothChar(g, 560, ty, 1.05, { mood: lt > .85 ? 'pain' : 'happy', crack: lt > .85 ? 1 : .2, squash: lt > .8 && lt < 1 ? .8 : 0 });
    burst(g, 820, 1000, .9, seg(lt, .85, 2), 'ХРУСЬ!');
    g.restore();
    headline(g, '*Хватит* откладывать', 'Кейінге қалдыруды доғарыңыз', lt, { size: 96 });
  } else if (t < 6.6) { // Ильмир
    const lt = t - 4.3;
    clinic(g);
    const sl = ease.out(seg(lt, 0, .5));
    photo(g, 660 + (1 - sl) * 300, 1990, 1220, { alpha: sl });
    toothChar(g, 190, 1500 - ease.back(seg(lt, .3, .8)) * 50, .8, { mood: 'happy', shine: 1 });
    for (let i = 0; i < 4; i++) sparkle(g, 190 + Math.cos(i * 1.6) * 120, 1390 + Math.sin(i * 2.1) * 100, 24, seg(lt, .6 + i * .1, .9 + i * .1), C.gold);
    const tb = headline(g, 'Вылечим *все* зубы до Нового года', 'Жаңа жылға дейін барлық тісті емдейміз', lt, { size: 84, box: 'rgba(253,250,245,.94)', color: C.navy, hi: C.wine, kzColor: C.wine });
    ['за 4–6 визитов', 'одна цена за всё'].forEach((s, i) => { const a = seg(lt, .7 + i * .2, 1 + i * .2); g.save(); g.globalAlpha = a; pill(g, 60, tb + 20 + i * 96, 430, 80, C.navy, { r: 40 }); text(g, s, 275, tb + 74 + i * 96, { size: 38, weight: 800 }); g.restore(); });
    ribbon(g, t, -1);
  } else if (t < 8.8) { // цена
    const lt = t - 6.6;
    bg(g, C.navy2, C.deep); bokeh(g, t, .25); snow(g, t, .5, 80);
    priceHit(g, lt, { y: 1000 });
    flash(g, t, 6.6, .25);
  } else {
    endCard2(g, t - 8.8, { code: 'ЗУБЫ', extra: 'премиум-материалы · гарантия', extraKz: 'премиум материалдар · кепілдік' });
    flash(g, t, 8.8, .25);
  }
  if (t < 4.3) ribbon(g, t, .25);
  vignette(g, .3);
}
