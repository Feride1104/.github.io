// Плоские «человечки» для роликов
import { C, clamp } from './lib.js';

// person: x,y — точка между ступнями; s — масштаб (рост ≈ 360*s)
export function person(g, x, y, s, o = {}) {
  const { shirt = C.sky, pants = C.navy2, skin = '#f1c7a5', hair = '#3b2a20', coat = false, kid = false, mood = 'smile',
    armL = .2, armR = -.2, legL = 0, legR = 0, lean = 0, look = 0, sweat = 0, mouthOpen = 0, hairStyle = 'short', blink = false } = o;
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(lean);
  const legLen = kid ? 95 : 140, bodyH = kid ? 120 : 165, headR = kid ? 58 : 52;
  const hipY = -legLen, neckY = hipY - bodyH;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // ноги
  for (const [ang, dx] of [[legL, -18], [legR, 18]]) {
    g.save(); g.translate(dx, hipY); g.rotate(ang); g.strokeStyle = pants; g.lineWidth = 34; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, legLen - 12); g.stroke();
    g.fillStyle = '#1d2333'; g.beginPath(); g.ellipse(8, legLen - 6, 24, 13, 0, 0, 7); g.fill(); g.restore();
  }
  // тело
  g.fillStyle = coat ? '#ffffff' : shirt; g.beginPath(); g.roundRect(-48, neckY, 96, bodyH + 10, [40, 40, 18, 18]); g.fill();
  if (coat) { g.fillStyle = C.navy2; g.beginPath(); g.moveTo(-18, neckY + 2); g.lineTo(0, neckY + 50); g.lineTo(18, neckY + 2); g.fill(); g.strokeStyle = '#d8dde6'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, neckY + 50); g.lineTo(0, hipY + 10); g.stroke(); g.fillStyle = C.gold; g.beginPath(); g.arc(-26, neckY + 60, 6, 0, 7); g.fill(); }
  // руки
  for (const [ang, dx, side] of [[armL, -44, -1], [armR, 44, 1]]) {
    g.save(); g.translate(dx, neckY + 22); g.rotate(ang * side + side * .15); g.strokeStyle = coat ? '#f2f2f2' : shirt; g.lineWidth = 26; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, kid ? 85 : 120); g.stroke();
    g.fillStyle = skin; g.beginPath(); g.arc(0, kid ? 92 : 128, 15, 0, 7); g.fill(); g.restore();
  }
  // голова
  const hy = neckY - headR + 6;
  g.fillStyle = skin; g.beginPath(); g.arc(0, hy, headR, 0, 7); g.fill();
  g.fillStyle = hair; g.beginPath();
  if (hairStyle === 'long') { g.arc(0, hy - 6, headR + 6, Math.PI, 0); g.lineTo(headR + 6, hy + 50); g.lineTo(headR - 10, hy + 50); g.lineTo(headR - 12, hy - 10); g.lineTo(-headR + 12, hy - 10); g.lineTo(-headR + 10, hy + 50); g.lineTo(-headR - 6, hy + 50); g.closePath(); }
  else if (hairStyle === 'bun') { g.arc(0, hy - 8, headR + 2, Math.PI * 1.05, -.05 * Math.PI); g.closePath(); g.moveTo(0, hy - headR - 20); g.arc(0, hy - headR - 18, 24, 0, 7); }
  else if (hairStyle === 'kid') { g.arc(0, hy - 10, headR + 2, Math.PI * 1.02, -.02 * Math.PI); g.closePath(); g.moveTo(-10, hy - headR); g.quadraticCurveTo(10, hy - headR - 40, 22, hy - headR + 4); }
  else { g.arc(0, hy - 10, headR + 2, Math.PI * 1.08, -.08 * Math.PI); g.closePath(); }
  g.fill();
  // лицо
  const ex = look * 12; g.fillStyle = '#1d2333';
  if (blink || mood === 'laugh') { g.strokeStyle = '#1d2333'; g.lineWidth = 6; g.beginPath(); g.arc(-18 + ex, hy + 2, 9, 1.1 * Math.PI, 1.9 * Math.PI); g.moveTo(27 + ex, hy - 2); g.arc(18 + ex, hy + 2, 9, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); }
  else if (mood === 'scared') { g.fillStyle = '#fff'; g.beginPath(); g.arc(-18 + ex, hy - 2, 12, 0, 7); g.arc(18 + ex, hy - 2, 12, 0, 7); g.fill(); g.fillStyle = '#1d2333'; g.beginPath(); g.arc(-18 + ex, hy - 2, 5, 0, 7); g.arc(18 + ex, hy - 2, 5, 0, 7); g.fill(); }
  else { g.beginPath(); g.arc(-18 + ex, hy - 2, 7, 0, 7); g.arc(18 + ex, hy - 2, 7, 0, 7); g.fill(); }
  g.strokeStyle = '#1d2333'; g.lineWidth = 5;
  if (mood === 'scared') { g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(-18 + i * 6 + ex, hy + 26 + (i % 2 ? 5 : -2)); g.stroke(); }
  else if (mood === 'laugh' || mouthOpen > 0) { g.fillStyle = '#7a2f45'; g.beginPath(); g.arc(ex, hy + 18, 17, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(-11 + ex, hy + 18, 22, 6); }
  else if (mood === 'sad') { g.beginPath(); g.arc(ex, hy + 34, 14, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else { g.beginPath(); g.arc(ex, hy + 12, 15, .2 * Math.PI, .8 * Math.PI); g.stroke(); }
  g.fillStyle = 'rgba(232,130,140,.35)'; g.beginPath(); g.ellipse(-32, hy + 14, 10, 6, 0, 0, 7); g.ellipse(32, hy + 14, 10, 6, 0, 0, 7); g.fill();
  if (sweat > 0) { g.fillStyle = `rgba(150,200,255,${clamp(sweat)})`; for (const [sx, sy] of [[headR - 2, hy - 28], [-headR + 4, hy - 20]]) { g.beginPath(); g.moveTo(sx, sy - 14); g.quadraticCurveTo(sx + 10, sy + 4, sx, sy + 8); g.quadraticCurveTo(sx - 10, sy + 4, sx, sy - 14); g.fill(); } }
  if (coat) { g.strokeStyle = '#8a93a5'; g.lineWidth = 4; g.beginPath(); g.moveTo(-22, neckY + 4); g.quadraticCurveTo(-30, neckY + 60, -6, neckY + 70); g.stroke(); g.fillStyle = '#8a93a5'; g.beginPath(); g.arc(-6, neckY + 72, 8, 0, 7); g.fill(); }
  g.restore();
}

// Стоматологическое кресло (сбоку)
export function dentalChair(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#c9d3e3'; g.beginPath(); g.roundRect(-30, -120, 60, 120, 10); g.fill(); // ножка
  g.fillStyle = '#9fb0c8'; g.beginPath(); g.ellipse(0, 0, 140, 22, 0, 0, 7); g.fill();
  g.fillStyle = C.mint; g.beginPath(); g.roundRect(-200, -190, 330, 80, 40); g.fill(); // сиденье
  g.save(); g.translate(-170, -170); g.rotate(-1.15); g.beginPath(); g.roundRect(0, -40, 300, 80, 40); g.fill(); g.restore(); // спинка
  g.beginPath(); g.roundRect(100, -175, 170, 60, 30); g.fill(); // ноги
  // лампа
  g.strokeStyle = '#c9d3e3'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, -120); g.lineTo(60, -560); g.lineTo(-120, -620); g.stroke();
  g.fillStyle = '#e8edf5'; g.beginPath(); g.ellipse(-140, -600, 70, 36, -.3, 0, 7); g.fill();
  g.restore();
}

export function balloon(g, x, y, r, color, t, ph = 0) {
  const yy = y + Math.sin(t * 1.6 + ph) * 16, xx = x + Math.sin(t * 1.1 + ph) * 8;
  g.strokeStyle = 'rgba(29,35,51,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(xx, yy + r * 1.15); g.quadraticCurveTo(xx + 20, yy + r * 2, xx, yy + r * 3); g.stroke();
  g.fillStyle = color; g.beginPath(); g.ellipse(xx, yy, r * .88, r * 1.05, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(xx - r * .3, yy - r * .35, r * .16, r * .28, -.5, 0, 7); g.fill();
}
