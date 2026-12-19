// Рилс 12 — миф «Молочные зубы всё равно выпадут» (11 с)
import { W, H, seg, ease, win, clamp, lerp, text, toothChar } from './lib.js';
import { K, kbg, ktag, khead, kcard, kidEnd } from './kids.js';
export const dur = 11;
function stamp(g, x, y, s, p, str, col) { if (p <= 0) return; const e = ease.back(clamp(p)); g.save(); g.translate(x, y); g.rotate(-.15); g.scale(s * (1.9 - .9 * e), s * (1.9 - .9 * e)); g.globalAlpha = clamp(p * 2); g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.roundRect(-170, -75, 340, 150, 24); g.stroke(); text(g, str, 0, 34, { size: 100, weight: 900, color: col }); g.restore(); }
export function draw(g, t) {
  if (t >= 8.1) return kidEnd(g, t - 8.1, { line: 'Молочные зубы тоже лечим', sub: 'Сүт тістерін де емдейміз' });
  kbg(g, t); ktag(g, 'МИФ ИЛИ ПРАВДА?', t, .05);
  if (t < 2.6) { g.save(); g.globalAlpha = 1 - seg(t, 2.4, 2.6);
    khead(g, '«Молочные зубы *всё равно выпадут* — зачем их лечить?»', 'Сүт тістері бәрібір түседі — емдеу керек пе?', 520, t - .1, { size: 80 });
    toothChar(g, 540, 1220, 2.0, { mood: 'happy', look: Math.sin(t * 3) * .5 });
    stamp(g, 540, 1660, 1, seg(t, 1.5, 1.9), 'МИФ', K.coral); g.restore(); return; }
  const lt = t - 2.6, a = Math.min(seg(lt, 0, .25), 1 - seg(t, 7.85, 8.1)); g.save(); g.globalAlpha = a;
  khead(g, 'Кариес молочного зуба может навредить *постоянному*', 'Сүт тісінің тісжегісі тұрақты тіске зиян келтіруі мүмкін', 320, lt, { size: 66 });
  // разрез десны
  const gy = 900; g.fillStyle = '#f5a5ad'; g.beginPath(); g.roundRect(170, gy, 740, 520, 80); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.roundRect(200, gy + 20, 680, 40, 20); g.fill();
  const bad = seg(lt, .8, 2.2), spread = seg(lt, 2.0, 3.2);
  toothChar(g, 540, gy + 40, 1.6, { mood: bad > .5 ? 'sad' : 'happy' });
  // кариес
  if (bad > 0) { g.fillStyle = `rgba(110,70,40,${.85 * bad})`; g.beginPath(); g.ellipse(500, gy - 120, 30 + 40 * bad, 22 + 26 * bad, .3, 0, 7); g.fill(); }
  // зачаток постоянного зуба
  g.save(); g.globalAlpha *= .9; toothChar(g, 540, gy + 440, 1.0, { mood: spread > .6 ? 'sad' : 'ok', color: '#fffaf0' }); g.restore();
  text(g, 'будущий', 650, gy + 400, { size: 32, weight: 800, color: '#8a3a46', align: 'left', alpha: seg(lt, .6, 1) }); text(g, 'постоянный зуб', 650, gy + 440, { size: 32, weight: 800, color: '#8a3a46', align: 'left', alpha: seg(lt, .6, 1) });
  // «инфекция» ползёт вниз
  for (let k = 0; k < 9; k++) { const q = clamp(spread * 1.3 - k * .05); if (q <= 0) continue; g.fillStyle = K.coral; g.globalAlpha = .8 * a; g.beginPath(); g.arc(520 + Math.sin(k * 1.7) * 30, gy + 80 + q * 200 * (k / 8 + .2), 12, 0, 7); g.fill(); }
  g.globalAlpha = a;
  const facts = [['боль и воспаление', K.coral], ['проблемы с прикусом', K.sun], ['страх стоматолога на годы', K.lilac]];
  facts.forEach(([s, c], k) => { const p = ease.back(seg(lt, 2.4 + k * .5, 2.8 + k * .5)); if (p <= 0) return; g.save(); g.globalAlpha *= clamp(p * 2); g.translate(0, (1 - p) * 30); kcard(g, 140, 1520 + k * 115, W - 280, 95, '#fff', { r: 48, shadow: 14 }); g.fillStyle = c; g.beginPath(); g.arc(205, 1567 + k * 115, 20, 0, 7); g.fill(); text(g, s, 250, 1582 + k * 115, { size: 42, weight: 800, color: K.ink, align: 'left' }); g.restore(); });
  g.restore();
}
