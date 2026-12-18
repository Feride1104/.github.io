// Общий 2D-движок рекламных роликов dr.ilmir (9:16, 1080×1920)
export const W = 1080, H = 1920;
export const C = {
  navy: '#18243f', navy2: '#22325a', navy3: '#2d3f6b', deep: '#0f1830',
  gold: '#c9a063', gold2: '#e6c58f', cream: '#f6f1ea', paper: '#fdfaf5',
  wine: '#7a2f45', rose: '#a8637a', ink: '#1d2333', mint: '#8fc9b5', sky: '#9fb7e0'
};
export const SERIF = 'Prata', SANS = 'Inter', HAND = 'Caveat';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ease = {
  out: x => 1 - Math.pow(1 - x, 3),
  in: x => x * x * x,
  io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  el: x => x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * (2 * Math.PI) / 3) + 1,
};
// окно видимости: появление a..a+fi, исчезновение b-fo..b
export const win = (t, a, b, fi = .35, fo = .3) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));
export function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

const imgs = {};
export function loadImages(map) {
  return Promise.all(Object.entries(map).map(([k, src]) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { imgs[k] = im; res(); }; im.onerror = rej; im.src = src;
  })));
}
export const img = k => imgs[k];

export async function loadFonts() {
  const faces = [
    ['Prata', 'fonts/Prata-cyrillic.woff2', 'U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'],
    ['Prata', 'fonts/Prata-latin.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
    ['Caveat', 'fonts/Caveat-cyrillic.woff2', 'U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'],
    ['Caveat', 'fonts/Caveat-latin.woff2', 'U+0000-00FF,U+2000-206F'],
  ];
  for (const [f, u, r] of faces) { const ff = new FontFace(f, `url(${u})`, { unicodeRange: r }); await ff.load(); document.fonts.add(ff); }
  for (const w of [400, 500, 600, 700, 800]) await document.fonts.load(`${w} 40px Inter`, 'АаӘәҚқ₸');
  await document.fonts.load('40px Prata', 'Аа'); await document.fonts.load('40px Caveat', 'Аа');
}

export function makeCtx(canvas) { canvas.width = W; canvas.height = H; return canvas.getContext('2d'); }

// ---------- текст ----------
export function font(g, size, fam = SANS, weight = 600) { g.font = `${weight} ${size}px ${fam}`; }
export function text(g, s, x, y, o = {}) {
  const { size = 60, fam = SANS, weight = 600, color = '#fff', align = 'center', base = 'alphabetic', alpha = 1, shadow = 0, track = 0 } = o;
  g.save(); g.globalAlpha *= alpha; font(g, size, fam, weight); g.textAlign = align; g.textBaseline = base; g.fillStyle = color;
  if (track) g.letterSpacing = track + 'px';
  if (shadow) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = shadow; g.shadowOffsetY = shadow / 3; }
  g.fillText(s, x, y); g.restore();
}
export function wrapLines(g, s, maxW, size, fam = SANS, weight = 600) {
  font(g, size, fam, weight); const out = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    out.push(line);
  }
  return out;
}
// Кинетический заголовок: слова по очереди выпрыгивают. *слово* — золотом.
export function kinetic(g, s, x, y, t, o = {}) {
  const { size = 92, fam = SERIF, weight = 400, color = '#fff', hi = C.gold, maxW = 920, lh = 1.12, stagger = .07, dur = .45, align = 'center', alpha = 1 } = o;
  const lines = wrapLines(g, s.replace(/\*/g, ''), maxW, size, fam, weight);
  // восстановить пометки
  const words = s.split(' ').filter(Boolean); let wi = 0, k = 0;
  g.save(); g.globalAlpha *= alpha; font(g, size, fam, weight); g.textBaseline = 'alphabetic';
  lines.forEach((ln, li) => {
    const lw = ln.split(' '); const parts = lw.map(() => { const raw = words[wi++] || ''; return { raw, hi: /\*/.test(raw), txt: raw.replace(/\*/g, '') }; });
    const sp = g.measureText(' ').width; const widths = parts.map(p => g.measureText(p.txt).width);
    const total = widths.reduce((a, b) => a + b, 0) + sp * (parts.length - 1);
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    const cy = y + li * size * lh;
    parts.forEach((p, i) => {
      const pr = seg(t, k * stagger, k * stagger + dur); k++;
      const e = ease.back(pr);
      g.save(); g.globalAlpha *= clamp(pr * 2); g.translate(cx + widths[i] / 2, cy + (1 - e) * size * .5);
      g.scale(.7 + .3 * e, .7 + .3 * e); g.fillStyle = p.hi ? hi : color; g.textAlign = 'center'; g.fillText(p.txt, 0, 0); g.restore();
      cx += widths[i] + sp;
    });
  });
  g.restore();
  return lines.length * size * lh;
}
// Казахская подпись (второй язык) — плавное появление
export function kz(g, s, x, y, t, o = {}) {
  const { size = 40, color = C.gold2, maxW = 900, alpha = 1, weight = 500, align = 'center' } = o;
  const pr = ease.out(seg(t, 0, .5));
  const lines = wrapLines(g, s, maxW, size, SANS, weight);
  lines.forEach((l, i) => text(g, l, x, y + i * size * 1.3 + (1 - pr) * 20, { size, weight, color, alpha: pr * alpha, align }));
  return lines.length * size * 1.3;
}

// ---------- формы ----------
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function pill(g, x, y, w, h, fill, o = {}) { g.save(); if (o.shadow) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = o.shadow; g.shadowOffsetY = o.shadow / 3; } rr(g, x, y, w, h, o.r ?? h / 2); g.fillStyle = fill; g.fill(); if (o.stroke) { g.lineWidth = o.lw || 3; g.strokeStyle = o.stroke; g.stroke(); } g.restore(); }
export function bg(g, top = C.navy2, bot = C.deep) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
export function vignette(g, a = .45) { const gr = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
export function glow(g, x, y, r, color, a = .5) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.globalAlpha *= a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }

// снег (детерминированный от времени)
const flakes = (() => { const r = rnd(7); return Array.from({ length: 140 }, () => ({ x: r() * W, y: r() * H, s: 2 + r() * 7, v: 40 + r() * 90, w: r() * 6.28, a: .3 + r() * .6 })); })();
export function snow(g, t, a = 1, n = 140) {
  g.save(); g.fillStyle = '#fff';
  for (let i = 0; i < n; i++) { const f = flakes[i]; const y = (f.y + t * f.v) % (H + 40) - 20; const x = f.x + Math.sin(t * .8 + f.w) * 30; g.globalAlpha = f.a * a; g.beginPath(); g.arc(x, y, f.s, 0, 7); g.fill(); }
  g.restore();
}
// боке-огоньки гирлянды
const bokehs = (() => { const r = rnd(11); const cols = ['#e6c58f', '#f2d6a2', '#c9a063', '#f4b9a6', '#9fb7e0']; return Array.from({ length: 26 }, () => ({ x: r() * W, y: r() * H, r: 30 + r() * 90, c: cols[(r() * cols.length) | 0], p: r() * 6.28 })); })();
export function bokeh(g, t, a = .35, yBand = [0, H]) {
  for (const b of bokehs) { const y = yBand[0] + (b.y / H) * (yBand[1] - yBand[0]); glow(g, b.x + Math.sin(t * .3 + b.p) * 20, y, b.r, b.c, a * (.6 + .4 * Math.sin(t * 2 + b.p))); }
}
// звёздочки-искры
export function sparkle(g, x, y, s, a = 1, color = '#fff') {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .22 : s; const an = i * Math.PI / 4; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
  g.closePath(); g.fill(); g.restore();
}

// Мультяшный зуб-персонаж (2D)
export function toothChar(g, x, y, s, o = {}) {
  const { mood = 'happy', crack = 0, blush = true, squash = 0, look = 0, color = '#ffffff', shine = 1 } = o;
  g.save(); g.translate(x, y); g.scale(s * (1 + squash * .15), s * (1 - squash * .12));
  // тень
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(0, 128, 80, 14, 0, 0, 7); g.fill();
  g.beginPath();
  g.moveTo(-95, -40);
  g.bezierCurveTo(-110, -120, -40, -135, 0, -105);
  g.bezierCurveTo(40, -135, 110, -120, 95, -40);
  g.bezierCurveTo(88, 10, 70, 40, 62, 90);
  g.bezierCurveTo(56, 125, 28, 128, 22, 95);
  g.bezierCurveTo(16, 62, -16, 62, -22, 95);
  g.bezierCurveTo(-28, 128, -56, 125, -62, 90);
  g.bezierCurveTo(-70, 40, -88, 10, -95, -40);
  g.closePath();
  const gr = g.createLinearGradient(-90, -120, 80, 120); gr.addColorStop(0, color); gr.addColorStop(1, '#dfe6f0');
  g.fillStyle = gr; g.fill(); g.lineWidth = 6; g.strokeStyle = '#1d2333'; g.stroke();
  if (shine) { g.save(); g.globalAlpha = .7 * shine; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-50, -75, 16, 26, -.5, 0, 7); g.fill(); g.restore(); }
  // глаза
  const ex = look * 10;
  g.fillStyle = '#1d2333';
  if (mood === 'sad' || mood === 'pain') {
    g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
    if (mood === 'pain') { g.moveTo(-48 + ex, -45); g.lineTo(-24 + ex, -32); g.lineTo(-48 + ex, -20); g.moveTo(48 + ex, -45); g.lineTo(24 + ex, -32); g.lineTo(48 + ex, -20); }
    else { g.arc(-34 + ex, -28, 13, Math.PI * 1.1, Math.PI * 1.9); g.moveTo(47 + ex, -34); g.arc(34 + ex, -28, 13, Math.PI * 1.1, Math.PI * 1.9); }
    g.stroke();
  } else {
    g.beginPath(); g.ellipse(-34 + ex, -32, 12, 17, 0, 0, 7); g.ellipse(34 + ex, -32, 12, 17, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-30 + ex, -38, 4.5, 0, 7); g.arc(38 + ex, -38, 4.5, 0, 7); g.fill();
  }
  // рот
  g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#1d2333'; g.beginPath();
  if (mood === 'happy') { g.arc(0, 0, 22, .15 * Math.PI, .85 * Math.PI); }
  else if (mood === 'sad') { g.arc(0, 22, 18, 1.2 * Math.PI, 1.8 * Math.PI); }
  else if (mood === 'pain') { g.ellipse(0, 12, 14, 18, 0, 0, 7); }
  else if (mood === 'ok') { g.moveTo(-14, 8); g.lineTo(14, 8); }
  g.stroke();
  if (blush) { g.fillStyle = 'rgba(232,140,150,.45)'; g.beginPath(); g.ellipse(-62, -6, 15, 9, 0, 0, 7); g.ellipse(62, -6, 15, 9, 0, 0, 7); g.fill(); }
  if (crack > 0) {
    g.strokeStyle = '#1d2333'; g.lineWidth = 5; g.beginPath(); const pts = [[20, -112], [8, -80], [26, -62], [6, -40], [18, -18]];
    const n = Math.max(1, Math.round(crack * (pts.length - 1)));
    g.moveTo(...pts[0]); for (let i = 1; i <= n; i++) g.lineTo(...pts[i]); g.stroke();
  }
  g.restore();
}

// Спрайт Ильмира
export function sprite(g, key, x, y, h, o = {}) {
  const im = img(key); if (!im) return; const { alpha = 1, flip = false, anchor = 'bottom', rot = 0, shadow = 0 } = o;
  const w = im.width * h / im.height;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1);
  if (shadow) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = shadow; g.shadowOffsetY = shadow / 4; }
  const dy = anchor === 'bottom' ? -h : anchor === 'center' ? -h / 2 : 0;
  g.drawImage(im, -w / 2, dy, w, h); g.restore();
}

// Плашка «подписи» в стиле Reels: белая карточка с тенью
export function card(g, x, y, w, h, o = {}) { pill(g, x, y, w, h, o.fill || C.paper, { r: o.r ?? 36, shadow: o.shadow ?? 40, stroke: o.stroke, lw: o.lw }); }

// Логотип-плашка dr.ilmir
export function brandTag(g, x, y, a = 1, dark = false) {
  g.save(); g.globalAlpha *= a;
  pill(g, x - 230, y - 44, 460, 88, dark ? C.navy : 'rgba(255,255,255,.12)', { stroke: C.gold, lw: 2 });
  toothIcon(g, x - 180, y, 22, C.gold);
  text(g, 'dr.ilmir', x - 145, y + 14, { size: 44, fam: SERIF, color: '#fff', align: 'left' });
  text(g, 'АСТАНА', x + 195, y + 9, { size: 22, weight: 700, color: C.gold2, track: 3, align: 'right' });
  g.restore();
}
export function toothIcon(g, x, y, s, color) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.beginPath();
  g.moveTo(-95, -40); g.bezierCurveTo(-110, -120, -40, -135, 0, -105); g.bezierCurveTo(40, -135, 110, -120, 95, -40);
  g.bezierCurveTo(88, 10, 70, 40, 62, 90); g.bezierCurveTo(56, 125, 28, 128, 22, 95); g.bezierCurveTo(16, 62, -16, 62, -22, 95);
  g.bezierCurveTo(-28, 128, -56, 125, -62, 90); g.bezierCurveTo(-70, 40, -88, 10, -95, -40); g.closePath(); g.fillStyle = color; g.fill(); g.restore();
}

// Финальная карточка (общая для всех роликов)
export function endCard(g, t, o = {}) {
  const { code = 'ЗУБЫ', sub = 'Ребёнку — знакомство с доктором в подарок', subKz = null, withIlmir = true, bgAlpha = 1 } = o;
  g.save(); g.globalAlpha = bgAlpha; bg(g, C.navy2, C.deep); bokeh(g, t, .22); g.restore();
  snow(g, t, .5, 80);
  const a = ease.out(seg(t, 0, .5));
  if (withIlmir) {
    const sl = ease.out(seg(t, 0, .7));
    glow(g, 780, 1050, 520, 'rgba(201,160,99,.55)', .5 * sl);
    sprite(g, 'coat_body', 790 + (1 - sl) * 300, 1560, 1180, { alpha: sl, shadow: 30 });
  }
  brandTag(g, 320, 300, a);
  text(g, 'Все зубы', 70, 520, { size: 104, fam: SERIF, align: 'left', alpha: a });
  text(g, 'под ключ', 70, 640, { size: 104, fam: SERIF, align: 'left', color: C.gold2, alpha: a });
  text(g, 'Барлық тіс — бір пакетте', 74, 705, { size: 36, weight: 500, align: 'left', color: C.sky, alpha: a });
  const p = ease.back(seg(t, .3, .9));
  g.save(); g.translate(70, 760); g.scale(p, p);
  pill(g, 0, 0, 560, 150, C.gold, { r: 30 });
  text(g, '300 000 ₸', 280, 102, { size: 82, weight: 800, color: C.navy });
  g.restore();
  const k = seg(t, .6, 1.1);
  text(g, 'или 25 000 ₸/мес', 74, 990, { size: 52, weight: 700, align: 'left', alpha: k });
  text(g, 'Kaspi 0-0-12', 74, 1054, { size: 44, weight: 600, align: 'left', color: C.gold2, alpha: k });
  text(g, 'немесе айына 25 000 ₸', 74, 1108, { size: 34, weight: 500, align: 'left', color: C.sky, alpha: k });
  const m = seg(t, .9, 1.4);
  text(g, '10 мест · запись до 31 декабря', 74, 1200, { size: 38, weight: 600, align: 'left', alpha: m });
  text(g, '10 орын · 31 желтоқсанға дейін', 74, 1248, { size: 32, weight: 500, align: 'left', color: C.sky, alpha: m });
  let sy = 1318;
  if (sub) { for (const l of sub.split('\n')) { text(g, l, 74, sy, { size: 32, weight: 600, align: 'left', color: C.gold2, alpha: m }); sy += 40; } if (subKz) text(g, subKz, 74, sy, { size: 27, weight: 500, align: 'left', color: C.sky, alpha: m }); }
  // кнопка WhatsApp
  const b = ease.back(seg(t, 1.2, 1.7)); const pulse = 1 + .04 * Math.sin(t * 7) * seg(t, 1.7, 2);
  g.save(); g.translate(W / 2, 1505); g.scale(b * pulse, b * pulse);
  pill(g, -440, -70, 880, 140, '#25d366', { shadow: 40 });
  text(g, `Напишите «${code}» в WhatsApp`, 0, 14, { size: 46, weight: 800, color: '#0b3d22' });
  text(g, `WhatsApp-қа «${code}» деп жазыңыз`, 0, 52, { size: 26, weight: 600, color: '#0b3d22' });
  g.restore();
  text(g, 'Имеются противопоказания, необходима консультация специалиста. Лицензия № ____', W / 2, 1645, { size: 22, weight: 500, color: 'rgba(255,255,255,.55)' });
  text(g, 'Қарсы көрсетілімдері бар, маманның кеңесі қажет', W / 2, 1677, { size: 22, weight: 500, color: 'rgba(255,255,255,.55)' });
}

// Переход-шторка (золотая волна)
export function wipe(g, t, a, dur = .5, color = C.gold) {
  const p = seg(t, a, a + dur); if (p <= 0 || p >= 1) return;
  const x = ease.io(p) * (W + 600) - 300;
  g.save(); g.fillStyle = color; g.beginPath(); g.moveTo(x - 300, 0); g.lineTo(x + 300, 0); g.lineTo(x, H); g.lineTo(x - 600, H); g.closePath(); g.fill();
  g.fillStyle = C.navy; g.globalAlpha = .9; g.beginPath(); g.moveTo(x - 420, 0); g.lineTo(x - 300, 0); g.lineTo(x - 600, H); g.lineTo(x - 720, H); g.closePath(); g.fill(); g.restore();
}
export function flash(g, t, a, d = .25) { const p = seg(t, a, a + d); if (p <= 0 || p >= 1) return; g.save(); g.globalAlpha = 1 - p; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); }

// Ручная «тряска» камеры
export function shake(g, t, a, d, amp = 14) { const p = seg(t, a, a + d); if (p <= 0 || p >= 1) return; const k = (1 - p) * amp; g.translate(Math.sin(t * 90) * k, Math.cos(t * 77) * k); }

// Заголовок RU (кинетика) + KZ под ним, опционально на подложке. Возвращает нижнюю границу.
export function titleBlock(g, ru, kzs, x, y, t, o = {}) {
  const { size = 86, maxW = 900, box = null, kzSize = 36, kzColor = C.gold2, kzDelay = .6, align = 'center', color = '#fff', hi = C.gold, lh = 1.12 } = o;
  const lines = wrapLines(g, ru.replace(/\*/g, ''), maxW, size, SERIF, 400);
  const kl = kzs ? wrapLines(g, kzs, maxW, kzSize, SANS, 500) : [];
  const hRu = lines.length * size * lh, hKz = kl.length * kzSize * 1.3;
  const top = y - size * .85, bottom = y + hRu - size * lh + size * .3 + (kzs ? 24 + hKz : 0);
  if (box) { const a = seg(t, 0, .3); g.save(); g.globalAlpha *= a; pill(g, 50, top - 50, W - 100, bottom - top + 100, box, { r: 40 }); g.restore(); }
  kinetic(g, ru, x, y, t, { size, maxW, align, color, hi, lh });
  if (kzs) kz(g, kzs, x, y + hRu - size * lh + size * .3 + 24 + kzSize, t - kzDelay, { size: kzSize, color: kzColor, maxW, align });
  return bottom + (box ? 50 : 0);
}

// ================== v2: продающие элементы ==================
C.hot = '#ff5a4e'; C.y1 = '#ffd76e'; C.y2 = '#f2a93b';
export function goldFill(g, x0, y0, x1, y1) { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, C.y1); gr.addColorStop(1, C.y2); return gr; }
// Живое фото Ильмира. crop: 'full' | 'head' (верхняя половина)
export function photo(g, x, y, h, o = {}) {
  const im = img(o.soft === false ? 'real' : 'real_soft'); if (!im) return; const { alpha = 1, crop = 'full', glowC = null } = o;
  const sh = crop === 'head' ? im.height * .52 : im.height; const w = im.width * h / sh;
  g.save(); g.globalAlpha *= alpha; if (glowC) glow(g, x, y - h * .55, h * .6, glowC, .55);
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 12;
  g.drawImage(im, 0, 0, im.width, sh, x - w / 2, y - h, w, h); g.restore();
}
// Постоянная лента с оффером сверху
export function ribbon(g, t, a0 = .3) {
  const p = ease.out(seg(t, a0, a0 + .45)); if (p <= 0) return;
  g.save(); g.translate(0, (1 - p) * -160);
  const y = 160, h = 128;
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 30; g.fillStyle = goldFill(g, 0, y, W, y + h); g.fillRect(0, y, W, h); g.shadowBlur = 0;
  // блик
  const sx = ((t * 500) % (W + 900)) - 450; const gr = g.createLinearGradient(sx - 120, 0, sx + 120, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, y, W, h);
  text(g, 'ВСЕ ЗУБЫ — 300 000 ₸', 50, y + 66, { size: 50, weight: 900, color: C.navy, align: 'left' });
  text(g, 'Барлық тіс — 300 000 ₸', 52, y + 106, { size: 26, weight: 600, color: 'rgba(24,36,63,.75)', align: 'left' });
  pill(g, W - 330, y + 22, 290, 84, C.navy, { r: 42 });
  text(g, '25 000 ₸/мес', W - 185, y + 66, { size: 38, weight: 800, color: '#fff' });
  text(g, 'Kaspi 0-0-12', W - 185, y + 95, { size: 20, weight: 600, color: C.y1 });
  g.restore();
}
function stamp(g, x, y, s, a, str, sub) {
  if (a <= 0) return; const e = ease.back(clamp(a)); g.save(); g.translate(x, y); g.rotate(-.14); g.scale(s * (2 - e), s * (2 - e)); g.globalAlpha *= clamp(a * 2);
  pill(g, -170, -62, 340, 124, C.hot, { r: 24, shadow: 20 }); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4; rr(g, -158, -50, 316, 100, 16); g.stroke();
  text(g, str, 0, sub ? 6 : 20, { size: 56, weight: 900, color: '#fff' }); if (sub) text(g, sub, 0, 40, { size: 22, weight: 700, color: '#fff' }); g.restore();
}
// Крупный момент цены (≈2 с)
export function priceHit(g, t, o = {}) {
  const { y = 1000, dark = true, withPhoto = true } = o; const col = dark ? '#fff' : C.navy;
  const a = seg(t, 0, .25);
  if (withPhoto) { const sl = ease.out(seg(t, .3, .9)); photo(g, W / 2, y + 1040 + (1 - sl) * 200, 760, { alpha: sl, glowC: 'rgba(242,169,59,.4)' }); }
  text(g, 'все зубы под ключ', W / 2, y - 210, { size: 52, weight: 800, color: col, alpha: a });
  g.save(); g.globalAlpha = seg(t, .1, .35); text(g, 'вместо 357 600 ₸', W / 2 - 60, y - 140, { size: 44, weight: 600, color: dark ? 'rgba(255,255,255,.7)' : 'rgba(24,36,63,.65)' });
  const lw = 380 * ease.out(seg(t, .35, .6)); g.strokeStyle = C.hot; g.lineWidth = 7; g.beginPath(); g.moveTo(W / 2 - 250, y - 155); g.lineTo(W / 2 - 250 + lw, y - 155); g.stroke(); g.restore();
  const p = ease.back(seg(t, .3, .7)); const pulse = 1 + .03 * Math.sin(t * 9);
  g.save(); g.translate(W / 2, y); g.scale(p * pulse, p * pulse);
  g.shadowColor = 'rgba(242,169,59,.7)'; g.shadowBlur = 60; pill(g, -440, -110, 880, 220, goldFill(g, 0, -110, 0, 110), { r: 50 }); g.shadowBlur = 0;
  text(g, '300 000 ₸', 0, 52, { size: 150, weight: 900, color: C.navy }); g.restore();
  stamp(g, W / 2 + 330, y - 115, .85, seg(t, .65, 1), '−57 600 ₸', 'выгода');
  text(g, 'или 25 000 ₸/мес · Kaspi 0-0-12', W / 2, y + 190, { size: 46, weight: 800, color: col, alpha: seg(t, .8, 1.1) });
  text(g, 'немесе айына 25 000 ₸', W / 2, y + 240, { size: 32, weight: 600, color: dark ? C.sky : C.wine, alpha: seg(t, .9, 1.2) });
}
// Финальная карточка v2 (≈3 с)
export function endCard2(g, t, o = {}) {
  const { code = 'ЗУБЫ', extra = null, extraKz = null } = o;
  bg(g, C.navy2, C.deep); bokeh(g, t, .2); snow(g, t, .45, 70);
  const sl = ease.out(seg(t, 0, .6));
  glow(g, 850, 800, 520, 'rgba(242,169,59,.55)', .45 * sl);
  photo(g, 850 + (1 - sl) * 200, 1330, 920, { alpha: sl });
  brandTag(g, 300, 330, seg(t, 0, .3));
  text(g, 'Все зубы', 70, 520, { size: 96, fam: SERIF, align: 'left', alpha: seg(t, .1, .4) });
  text(g, 'под ключ', 70, 625, { size: 96, fam: SERIF, align: 'left', color: C.y1, alpha: seg(t, .15, .45) });
  text(g, 'Барлық тіс — бір пакетте', 74, 685, { size: 32, weight: 600, align: 'left', color: C.sky, alpha: seg(t, .2, .5) });
  const p = ease.back(seg(t, .25, .65)); g.save(); g.translate(330, 820); g.scale(p, p);
  g.shadowColor = 'rgba(242,169,59,.7)'; g.shadowBlur = 50; pill(g, -270, -80, 540, 160, goldFill(g, 0, -80, 0, 80), { r: 36 }); g.shadowBlur = 0;
  text(g, '300 000 ₸', 0, 36, { size: 96, weight: 900, color: C.navy }); g.restore();
  stamp(g, 540, 725, .7, seg(t, .55, .85), '−57 600 ₸', 'выгода');
  const k = seg(t, .6, .9);
  text(g, 'или 25 000 ₸/мес', 74, 990, { size: 54, weight: 800, align: 'left', alpha: k });
  text(g, 'Kaspi 0-0-12 · айына 25 000 ₸', 74, 1040, { size: 30, weight: 600, align: 'left', color: C.y1, alpha: k });
  const m = seg(t, .8, 1.1);
  g.save(); g.globalAlpha = m; pill(g, 70, 1085, 470, 70, C.hot, { r: 35 }); g.restore();
  text(g, '10 мест · до 31 декабря', 305, 1131, { size: 32, weight: 800, alpha: m });
  if (extra) { text(g, extra, 74, 1215, { size: 34, weight: 700, align: 'left', color: C.y1, alpha: m }); if (extraKz) text(g, extraKz, 74, 1255, { size: 26, weight: 500, align: 'left', color: C.sky, alpha: m }); }
  const b = ease.back(seg(t, 1, 1.4)); const pulse = 1 + .045 * Math.sin(t * 8) * seg(t, 1.4, 1.6);
  g.save(); g.translate(W / 2, 1420); g.scale(b * pulse, b * pulse);
  pill(g, -450, -82, 900, 164, '#25d366', { shadow: 40 });
  text(g, `Напишите «${code}» в WhatsApp`, 0, 2, { size: 50, weight: 900, color: '#063b1e' });
  text(g, `ответим за 5 минут · «${code}» деп жазыңыз`, 0, 50, { size: 27, weight: 700, color: '#063b1e' });
  g.restore();
  text(g, 'Имеются противопоказания, необходима консультация специалиста. Лицензия № ____', W / 2, 1560, { size: 21, weight: 500, color: 'rgba(255,255,255,.5)' });
  text(g, 'Қарсы көрсетілімдері бар, маманның кеңесі қажет', W / 2, 1590, { size: 21, weight: 500, color: 'rgba(255,255,255,.5)' });
}
// Короткий заголовок: одна мысль, RU + KZ, на подложке, ниже ленты
export function headline(g, ru, kzs, t, o = {}) { return titleBlock(g, ru, kzs, W / 2, o.y ?? 470, t, { size: o.size ?? 88, box: o.box ?? 'rgba(15,24,48,.8)', color: o.color, hi: o.hi ?? C.y1, kzColor: o.kzColor, kzDelay: .35, maxW: o.maxW ?? 900 }); }
