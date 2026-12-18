// Аниматик для живой съёмки: ролики «Ситуация» и «Лицо бренда»
import { W, H, C, SERIF, SANS, HAND, seg, ease, lerp, clamp, text, pill, rr, img, wrapLines } from './lib.js';
import { person, dentalChair } from './people.js';

const SHOTS = [
  { part: 'A', title: 'Ролик «Ситуация» — живая версия', d: 3, n: 1, plan: 'Крупный план · рука и орех', cam: 'Статично, телефон на штативе', say: null, scr: '«Откладываете зубы с прошлого Нового года?»', draw: 'nut' },
  { part: 'A', d: 3, n: 2, plan: 'Средний план · человек морщится', cam: 'Медленный наезд', say: null, scr: '«И снова "после праздников"?»', draw: 'pain' },
  { part: 'A', d: 4, n: 3, plan: 'Кабинет · Ильмир показывает план', cam: 'Через плечо пациента', say: '«Посмотрим всё сразу и назовём одну цену»', scr: '«Вылечим всё до Нового года»', draw: 'plan' },
  { part: 'A', d: 3, n: 4, plan: 'Крупный · пациент улыбается в зеркало', cam: 'Статично, свет из окна', say: null, scr: '«300 000 ₸ · 25 000 ₸/мес в Kaspi»', draw: 'mirror' },
  { part: 'A', d: 4, n: 5, plan: 'Ильмир в камеру · по пояс', cam: 'Статично, глаза на уровне камеры', say: '«Напишите ЗУБЫ в WhatsApp — осталось 10 мест»', scr: 'Финальная карточка + кнопка WhatsApp', draw: 'cta' },
  { part: 'B', title: 'Ролик «Меня не боятся даже дети»', d: 3.5, n: 1, plan: 'Крупный план · Ильмир в камеру', cam: 'Статично, мягкий свет сбоку', say: '«Я — детский стоматолог»', scr: '«Я — детский стоматолог»', draw: 'face' },
  { part: 'B', d: 3.5, n: 2, plan: 'Ребёнок в кресле · «дай пять»', cam: 'С рук, плавно', say: null, scr: '«Если со мной не плачут дети…»', draw: 'kid', note: 'Только с письменного согласия родителей' },
  { part: 'B', d: 3, n: 3, plan: 'Крупный · Ильмир с полуулыбкой', cam: 'Лёгкий наезд', say: '«…вам точно будет не больно»', scr: '«…вам точно будет не больно»', draw: 'smirk' },
  { part: 'B', d: 4, n: 4, plan: 'Макро · материалы, стерильный набор, гарантия', cam: '3 коротких кадра по 1,3 с', say: null, scr: '«Мы не делаем дёшево — делаем один раз»', draw: 'macro' },
  { part: 'B', d: 4, n: 5, plan: 'Ильмир в полный рост у кресла', cam: 'Статично, широкий угол', say: '«Пакет "Все зубы под ключ" — до 31 декабря»', scr: 'Финальная карточка + кнопка WhatsApp', draw: 'full' },
];
const INTRO = 2.6, PARTCARD = 1.6;
let timeline = [], total = 0;
(() => { let t = INTRO; let part = null; for (const s of SHOTS) { if (s.part !== part) { timeline.push({ card: s, t0: t, t1: t + PARTCARD }); t += PARTCARD; part = s.part; } timeline.push({ shot: s, t0: t, t1: t + s.d }); t += s.d; } total = t + 2.4; })();
export const dur = total;

const sketches = {};
function sobel(im) {
  const w = im.width, h = im.height; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, w, h); const p = d.data; const g = new Float32Array(w * h), a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { g[i] = .3 * p[i * 4] + .59 * p[i * 4 + 1] + .11 * p[i * 4 + 2]; a[i] = p[i * 4 + 3]; }
  const o = x.createImageData(w, h); const q = o.data;
  for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
    const i = y * w + xx;
    const gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1];
    const gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
    const ag = Math.abs(a[i + 1] - a[i - 1]) + Math.abs(a[i + w] - a[i - w]);
    let e = Math.min(255, Math.hypot(gx, gy) * .9 + ag * 2);
    const shade = a[i] > 128 ? (255 - g[i]) * .25 : 0;
    const v = Math.min(255, Math.max(e > 40 ? e : 0, shade));
    q[i * 4] = 60; q[i * 4 + 1] = 58; q[i * 4 + 2] = 66; q[i * 4 + 3] = v;
  }
  x.clearRect(0, 0, w, h); x.putImageData(o, 0, 0); return c;
}
export function init() { for (const k of ['coat_body', 'coat_happy', 'coat_three4', 'coat_front']) sketches[k] = sobel(img(k)); }
function sk(g, key, x, y, h) { const c = sketches[key]; const w = c.width * h / c.height; g.drawImage(c, x - w / 2, y - h, w, h); }

// «дрожащая» карандашная линия
function jit(t, i) { const f = Math.floor(t * 8); return Math.sin(f * 12.9898 + i * 78.233) * 43758.5453 % 1; }
function line(g, pts, t, w = 4, color = '#3c3a42') { g.save(); g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; for (let pass = 0; pass < 2; pass++) { g.beginPath(); pts.forEach(([x, y], i) => { const jx = jit(t, i + pass * 17) * 5, jy = jit(t, i + 7 + pass * 23) * 5; i ? g.lineTo(x + jx, y + jy) : g.moveTo(x + jx, y + jy); }); g.globalAlpha = pass ? .45 : .9; g.stroke(); } g.restore(); }
function rect(g, x, y, w, h, t, lw = 4) { line(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], t, lw); }
function arrow(g, x1, y1, x2, y2, t, color = C.wine) { line(g, [[x1, y1], [x2, y2]], t, 6, color); const a = Math.atan2(y2 - y1, x2 - x1); line(g, [[x2 - 34 * Math.cos(a - .4), y2 - 34 * Math.sin(a - .4)], [x2, y2], [x2 - 34 * Math.cos(a + .4), y2 - 34 * Math.sin(a + .4)]], t, 6, color); }
function hand(g, s, x, y, o = {}) { text(g, s, x, y, { size: o.size || 46, fam: HAND, weight: 700, color: o.color || '#3c3a42', align: o.align || 'left', alpha: o.alpha ?? 1 }); }
function hatch(g, x, y, w, h, t, a = .25) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = `rgba(60,58,66,${a})`; g.lineWidth = 2; for (let i = -h; i < w; i += 22) { g.beginPath(); g.moveTo(x + i + jit(t, i) * 3, y + h); g.lineTo(x + i + h, y); g.stroke(); } g.restore(); }

// ---------- содержимое кадров (рисуем в координатах 1080×1920) ----------
const handP = (g, s, x, y, o = {}) => hand(g, s, x, y, { ...o, size: (o.size || 46) * 1.45 });
function panel(g, kind, p, t) {
  g.fillStyle = '#fbf8f2'; g.fillRect(0, 0, W, H);
  const z = 1 + p * .06;
  if (kind === 'nut') {
    line(g, [[0, 1300], [W, 1240]], t); hatch(g, 0, 1300, W, 620, t, .12);
    g.save(); g.translate(560, 1180); g.scale(2.2, 2.2); g.strokeStyle = '#3c3a42'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 60, 70, 0, 0, 7); g.stroke(); g.restore();
    const crack = p > .5; if (crack) { line(g, [[560, 1030], [540, 1110], [580, 1180], [550, 1330]], t, 5); handP(g, 'ХРУСЬ!', 700, 950, { size: 90, color: C.wine }); }
    // рука
    line(g, [[1080, 1500], [820, 1300], [700, 1250], [680, 1180], [760, 1150], [860, 1210]], t, 5); line(g, [[700, 1250], [640, 1270], [630, 1220], [690, 1200]], t, 4);
    handP(g, 'мандарины, гирлянда — фоном, в расфокусе', 80, 1700, { size: 40, alpha: .7 });
  }
  if (kind === 'pain') { g.save(); g.translate(W / 2, 1900); g.scale(z * 1.05, z * 1.05); g.translate(-W / 2, -1900); g.filter = 'grayscale(1) contrast(1.1) brightness(1.2)'; person(g, W / 2, 1900, 3.2, { mood: 'scared', sweat: 1, armR: -3.0, shirt: '#999', pants: '#777', skin: '#ddd', hair: '#666' }); g.filter = 'none'; g.restore(); handP(g, 'держится за щёку', 640, 700, { size: 50, color: C.wine }); arrow(g, 760, 720, 700, 860, t); }
  if (kind === 'plan') {
    rect(g, 560, 520, 420, 300, t, 5); handP(g, 'снимок / план', 610, 690, { size: 46 }); line(g, [[770, 820], [770, 900]], t);
    sk(g, 'coat_body', 360, 1820, 1250);
    g.save(); g.filter = 'grayscale(1) brightness(1.25)'; g.globalAlpha = .85; person(g, 900, 2000, 2.6, { shirt: '#aaa', pants: '#888', skin: '#ddd', hair: '#666', look: -1 }); g.restore();
    handP(g, 'пациент спиной, в расфокусе', 600, 1150, { size: 40, alpha: .7 });
  }
  if (kind === 'mirror') {
    g.save(); g.strokeStyle = '#3c3a42'; g.lineWidth = 6; g.beginPath(); g.ellipse(560, 1000, 380, 520, 0, 0, 7); g.stroke(); g.restore();
    g.save(); g.filter = 'grayscale(1) brightness(1.2)'; g.beginPath(); g.ellipse(560, 1000, 370, 510, 0, 0, 7); g.clip(); person(g, 560, 1900, 3.4, { mood: 'laugh', shirt: '#aaa', pants: '#888', skin: '#ddd', hair: '#666' }); g.restore();
    handP(g, 'улыбка крупно', 120, 1650, { size: 50, color: C.wine });
  }
  if (kind === 'cta' || kind === 'full') {
    if (kind === 'full') { g.save(); g.filter = 'grayscale(1) brightness(1.2)'; g.globalAlpha = .6; dentalChair(g, 300, 1700, 1.2); g.restore(); }
    sk(g, 'coat_body', kind === 'full' ? 720 : 560, 1880, kind === 'full' ? 1500 : 2100);
    pill(g, 90, 1440, 900, 150, 'rgba(37,211,102,.25)', { r: 65, stroke: '#3c3a42', lw: 4 }); handP(g, 'кнопка WhatsApp «ЗУБЫ»', 150, 1535, { size: 54 }); handP(g, 'цена · Kaspi · 10 мест', 100, 420, { size: 46, color: C.wine });
  }
  if (kind === 'face') { g.save(); g.translate(W / 2, 2050); g.scale(z, z); sk(g, 'coat_front', 0, 0, 1500); g.restore(); handP(g, 'смотрит прямо в объектив', 120, 1720, { size: 48, color: C.wine }); }
  if (kind === 'smirk') { g.save(); g.translate(W / 2 + 40, 2050); g.scale(z * 1.04, z * 1.04); sk(g, 'coat_three4', 0, 0, 1500); g.restore(); arrow(g, 120, 1650, 300, 1500, t); handP(g, 'наезд', 120, 1720, { size: 50, color: C.wine }); }
  if (kind === 'kid') {
    g.save(); g.filter = 'grayscale(1) contrast(1.1) brightness(1.2)'; dentalChair(g, 520, 1700, 1.4);
    person(g, 470, 1450, 1.2, { kid: true, mood: 'laugh', armR: -2.5, legL: -1.4, legR: -1.5, shirt: '#999', pants: '#777', skin: '#ddd', hair: '#555', hairStyle: 'kid' });
    g.restore(); sk(g, 'coat_three4', 870, 1500, 720);
    line(g, [[700, 1060], [760, 1010]], t, 6, C.wine); handP(g, '«дай пять!»', 600, 960, { size: 60, color: C.wine });
  }
  if (kind === 'macro') {
    const k = Math.min(2, Math.floor(p * 3));
    const labels = ['композит премиум-класса', 'вскрываем стерильный набор', 'гарантийный лист'];
    rect(g, 140, 640, 800, 800, t, 5);
    if (k === 0) { line(g, [[300, 1200], [700, 900], [760, 940], [360, 1240], [300, 1200]], t, 6); line(g, [[700, 900], [820, 820]], t, 6); }
    if (k === 1) { rect(g, 260, 820, 560, 420, t, 6); line(g, [[260, 820], [540, 700], [820, 820]], t, 5); hatch(g, 270, 830, 540, 400, t, .15); }
    if (k === 2) { rect(g, 320, 760, 440, 560, t, 6); for (let i = 0; i < 6; i++) line(g, [[370, 860 + i * 70], [710, 860 + i * 70]], t, 3); handP(g, 'ГАРАНТИЯ', 400, 840, { size: 54, color: C.wine }); }
    handP(g, `${k + 1}/3 · ${labels[k]}`, 160, 1560, { size: 52, color: C.wine });
  }
}

const NOTE_X = 80;
export function draw(g, t) {
  // бумага
  g.fillStyle = '#efe9df'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const x = (i * 197) % W, y = (i * 331) % H; g.fillStyle = 'rgba(120,100,80,.04)'; g.fillRect(x, y, 3, 3); }
  if (t < INTRO) {
    const a = seg(t, 0, .5);
    text(g, 'АНИМАТИК', W / 2, 640, { size: 46, weight: 800, color: C.wine, track: 10, alpha: a });
    text(g, 'Что снимать,', W / 2, 800, { size: 100, fam: SERIF, color: C.ink, alpha: a });
    text(g, 'где стоять и', W / 2, 910, { size: 100, fam: SERIF, color: C.ink, alpha: a });
    text(g, 'что говорить', W / 2, 1020, { size: 100, fam: SERIF, color: C.wine, alpha: a });
    hand(g, 'для съёмки Ильмира на телефон · 9:16 · 4K 30 к/с', W / 2, 1180, { size: 50, align: 'center', alpha: seg(t, .6, 1.1) });
    hand(g, 'не хочет сниматься? — берём готовые анимационные ролики 1–5', W / 2, 1270, { size: 42, align: 'center', color: C.wine, alpha: seg(t, 1.1, 1.6) });
    return;
  }
  if (t > total - 2.4) {
    const a = seg(t, total - 2.4, total - 1.9);
    text(g, 'Чек-лист съёмочного дня', W / 2, 520, { size: 72, fam: SERIF, color: C.ink, alpha: a });
    ['свет: окно сбоку или кольцевая лампа', 'звук: петличка, тишина в кабинете', 'халат выглажен, кабинет без лишнего', 'по 3 дубля каждой фразы', 'кадры 2–3 секунды, вертикально', 'согласия пациентов и родителей'].forEach((s, i) => { hand(g, '☐ ' + s, 140, 680 + i * 110, { size: 56, alpha: seg(t, total - 2.2 + i * .1, total - 1.9 + i * .1) }); });
    hand(g, 'съёмка за 1 день · ~2 часа', W / 2, 1450, { size: 54, align: 'center', color: C.wine, alpha: seg(t, total - 1.4, total - 1) });
    return;
  }
  const seg_ = timeline.find(s => t >= s.t0 && t < s.t1) || timeline[timeline.length - 1];
  if (seg_.card) {
    const a = seg(t, seg_.t0, seg_.t0 + .35);
    text(g, seg_.card.part === 'A' ? 'ЧАСТЬ 1' : 'ЧАСТЬ 2', W / 2, 820, { size: 44, weight: 800, color: C.wine, track: 8, alpha: a });
    const lines = wrapLines(g, seg_.card.title, 900, 84, SERIF, 400); lines.forEach((l, i) => text(g, l, W / 2, 950 + i * 100, { size: 84, fam: SERIF, color: C.ink, alpha: a }));
    const shots = SHOTS.filter(s => s.part === seg_.card.part); hand(g, `${shots.length} кадров · ${shots.reduce((a, s) => a + s.d, 0)} секунд`, W / 2, 1200, { size: 54, align: 'center', alpha: a });
    return;
  }
  const s = seg_.shot, p = (t - seg_.t0) / (seg_.t1 - seg_.t0);
  // шапка
  text(g, `${s.part === 'A' ? 'Ч.1 «Ситуация»' : 'Ч.2 «Меня не боятся дети»'}`, NOTE_X, 110, { size: 34, weight: 700, color: '#6b6a72', align: 'left' });
  text(g, `КАДР ${s.n}`, W - NOTE_X, 112, { size: 40, weight: 800, color: C.wine, align: 'right', track: 4 });
  // кадр
  const off = panel._c || (panel._c = (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; })()); const og = off.getContext('2d');
  og.save(); panel(og, s.draw, p, t); og.restore();
  const pw = 720, ph = pw * 16 / 9, px = (W - pw) / 2, py = 150;
  g.save(); g.shadowColor = 'rgba(0,0,0,.15)'; g.shadowBlur = 20; g.fillStyle = '#fff'; g.fillRect(px - 8, py - 8, pw + 16, ph + 16); g.restore();
  g.drawImage(off, px, py, pw, ph);
  rect(g, px, py, pw, ph, t, 5);
  // надпись на экране (что увидит зритель)
  if (s.scr) { g.save(); g.globalAlpha = .92; pill(g, px + 20, py + 30, pw - 40, 110, 'rgba(24,36,63,.85)', { r: 20 }); g.restore(); const ls = wrapLines(g, s.scr, pw - 80, 30, SANS, 700); ls.slice(0, 2).forEach((l, i) => text(g, l, W / 2, py + 76 + i * 36 - (ls.length > 1 ? 14 : 0), { size: 30, weight: 700, color: '#fff' })); }
  // таймлайн кадра
  const by = py + ph + 40; pill(g, NOTE_X, by, W - 2 * NOTE_X, 16, '#ddd3c4', { r: 8 }); pill(g, NOTE_X, by, (W - 2 * NOTE_X) * p, 16, C.wine, { r: 8 });
  text(g, `${s.d} с`, W - NOTE_X, by + 56, { size: 30, weight: 700, color: '#6b6a72', align: 'right' });
  // заметки
  let ny = by + 70;
  hand(g, '▸ ' + s.plan, NOTE_X, ny, { size: 46 }); ny += 58;
  hand(g, '▸ камера: ' + s.cam, NOTE_X, ny, { size: 42, color: '#555' }); ny += 56;
  if (s.say) { hand(g, 'Ильмир: ' + s.say, NOTE_X, ny, { size: 42, color: C.wine }); ny += 56; }
  if (s.note) { hand(g, '⚠ ' + s.note, NOTE_X, ny, { size: 40, color: C.wine }); }
}
