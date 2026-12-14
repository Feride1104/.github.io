(() => {
'use strict';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const isFine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* =========================================================
   Маршрут полёта: сцены = папки с кадрами f/<id>/NN.webp
   ========================================================= */
const SCENES = [
  { id: 'a', n: 56, room: 0 }, { id: 'b', n: 46, room: 0 },
  { id: 'c', n: 34, room: 1 }, { id: 'd', n: 40, room: 1 },
  { id: 'e', n: 50, room: 2 }, { id: 'f', n: 40, room: 2 },
  { id: 'g', n: 50, room: 3 },
];
const ROOMS = ['Гардеробная', 'Детали', 'Кухня', 'Гостиная'];
const N = SCENES.length, TAIL = 0.9, T = 0.26;   // T — доля сцены на «пролёт» в следующую

const url = (s, i) => `f/${s.id}/${String(i + 1).padStart(2, '0')}.webp`;
/* Все кадры держим сжатыми (Blob ~30 КБ). Распакованными — только окно вокруг
   текущего места (~40 кадров), иначе телефон выгружает их и тормозит. */
const OFF = []; let TOTAL = 0;
SCENES.forEach(s => { OFF.push(TOTAL); TOTAL += s.n; });
const blobs = new Array(TOTAL), bmps = new Array(TOTAL), pending = new Set();
const WIN_AHEAD = 22, WIN_BACK = 10, KEEP = 34;
let center = 0, dirty = true, lastGood = null;

/* ---------- загрузка: сначала первая сцена и стыки, потом остальное ---------- */
const order = [], critical = new Set();
for (let i = 0; i < SCENES[0].n; i++) { order.push(i); critical.add(i); }
SCENES.forEach((s, k) => { if (k) for (let i = 0; i < Math.min(6, s.n); i++) { order.push(OFF[k] + i); critical.add(OFF[k] + i); } });
for (let g = 0; g < TOTAL; g++) if (!critical.has(g)) order.push(g);

let critLoaded = 0, started = false;
const bar = $('#loadbar'), pct = $('#loadpct'), loader = $('#loader');
function finishLoad() { if (started) return; started = true; loader.classList.add('done'); }
const sceneOf = g => { let k = 0; while (k + 1 < N && OFF[k + 1] <= g) k++; return k; };
(function fetchAll() {
  let active = 0, q = order.slice();
  const next = () => {
    while (active < 6 && q.length) {
      const g = q.shift(), k = sceneOf(g); active++;
      fetch(url(SCENES[k], g - OFF[k])).then(r => r.ok ? r.blob() : null).catch(() => null).then(b => {
        active--; blobs[g] = b;
        if (critical.has(g)) {
          critLoaded++;
          const p = critLoaded / critical.size;
          bar.style.width = (p * 100) + '%'; pct.textContent = Math.round(p * 100);
          if (critLoaded >= critical.size) setTimeout(finishLoad, 200);
        }
        manage(); next();
      });
    }
  };
  next();
})();
setTimeout(finishLoad, 9000);

function decode(g) {
  if (bmps[g] || pending.has(g) || !blobs[g]) return;
  pending.add(g);
  const done = bm => { pending.delete(g);
    if (bm && Math.abs(g - center) <= KEEP) { bmps[g] = bm; dirty = true; } else if (bm && bm.close) bm.close(); };
  if (window.createImageBitmap) createImageBitmap(blobs[g]).then(done, () => done(null));
  else { const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = URL.createObjectURL(blobs[g]); }
}
function manage() {
  // по ходу движения: ближние кадры первыми
  for (let d = 0; d <= WIN_AHEAD; d++) {
    if (pending.size > 4) break;
    const a = center + d, b = center - d;
    if (a < TOTAL) decode(a);
    if (d <= WIN_BACK && b >= 0) decode(b);
  }
  for (let g = 0; g < TOTAL; g++) if (bmps[g] && Math.abs(g - center) > KEEP) { if (bmps[g] !== lastGood && bmps[g].close) bmps[g].close(); bmps[g] = null; }
}
function frameOf(k, i) {
  const s = SCENES[k], g0 = OFF[k] + Math.round(clamp(i, 0, s.n - 1));
  for (let d = 0; d < 12; d++) {
    if (bmps[g0 - d] && g0 - d >= OFF[k]) return bmps[g0 - d];
    if (bmps[g0 + d] && g0 + d < OFF[k] + s.n) return bmps[g0 + d];
  }
  return null;
}

/* =========================================================
   Канвас полёта
   ========================================================= */
const fly = $('#fly'), cv = $('#flycanvas'), ctx = cv.getContext('2d');
const tiny = $('#flybg'), tctx = tiny.getContext('2d');
let W = 0, H = 0, DPR = 1, desktop = true;

let lastW = 0, lastH = 0;
function resize() {
  const w = cv.clientWidth, h = cv.clientHeight;
  // на iPhone строка адреса прячется при скролле — не пересоздаём канвас из-за пары десятков пикселей
  if (w === lastW && Math.abs(h - lastH) < 140 && lastW) return;
  lastW = w; lastH = h;
  DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  desktop = W / H > 0.82;
  dirty = true;
}

function restRect() {
  if (desktop) {
    const h = H * 0.8, w = h * 9 / 16;
    return { x: (W - w) / 2, y: H * 0.13, w, h, r: w / 2 };
  }
  return { x: 0, y: 0, w: W, h: H, r: 0 };
}

function archPath(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + r);
  if (r > 0) ctx.arcTo(x, y, x + r, y, r); else ctx.lineTo(x, y);
  ctx.lineTo(x + w - r, y);
  if (r > 0) ctx.arcTo(x + w, y, x + w, y + r, r); else ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h); ctx.closePath();
}

function cover(img, x, y, w, h) {
  const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

function backdrop(img, alpha) {
  // крошечный канвас, растянутый CSS-ом на весь экран: размытие «бесплатно», рисует видеокарта
  if (!img || alpha <= 0) return;
  tctx.globalAlpha = alpha;
  tctx.drawImage(img, 0, 0, tiny.width, tiny.height);
  tctx.globalAlpha = 1;
}

let mx = 0, my = 0, pmx = 0, pmy = 0, introShift = 1;
function portal(img, scale, alpha, approach) {
  if (!img || alpha <= 0.002) return;
  const R = restRect();
  const cx = R.x + R.w / 2 + (desktop ? pmx * 14 + W * 0.2 * introShift : 0), cy = R.y + R.h / 2 + (desktop ? pmy * 10 : 0);
  const w = R.w * scale, h = R.h * scale, x = cx - w / 2, y = cy - h / 2;
  // на телефоне, пока портал «вдали», у него форма арки; подлетая — становится экраном
  const r = desktop ? R.r * scale : (w / 2) * (1 - smooth(0.55, 1, scale)) * (approach ? 1 : 0);
  ctx.save();
  ctx.globalAlpha = alpha;
  archPath(x, y, w, h, r); ctx.clip();
  cover(img, x, y, w, h);
  ctx.restore();
  if (desktop || (approach && scale < 0.98)) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.55;
    archPath(x, y, w, h, r);
    ctx.strokeStyle = 'rgba(243,242,238,.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#2fbf5c';
    ctx.beginPath(); ctx.arc(cx, y - 16 * Math.min(scale, 1.5), 3.5 * Math.min(scale, 1.5), 0, 7); ctx.fill();
    ctx.restore();
  }
}

/* ---------- пыль в луче света: частицы летят навстречу ---------- */
const desktopGuess = () => innerWidth / innerHeight > 0.82;
const P = Array.from({ length: desktopGuess() ? 90 : 50 }, () => spawn(Math.random()));
function spawn(z) { return { x: (Math.random() * 2 - 1) * 1.4, y: (Math.random() * 2 - 1) * 1.1, z: z || 1, px: null, py: null, g: Math.random() < 0.14 }; }
function particles(speed, dt) {
  ctx.save();
  const f = Math.min(W, H) * 0.42, cx = W / 2 + pmx * 20, cy = H / 2 + pmy * 14;
  for (const p of P) {
    p.z -= speed * dt;
    if (p.z <= 0.03) { Object.assign(p, spawn(1)); continue; }
    const sx = cx + (p.x / p.z) * f, sy = cy + (p.y / p.z) * f;
    if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) { Object.assign(p, spawn(1)); continue; }
    const a = smooth(1, 0.6, p.z) * smooth(0.03, 0.15, p.z) * 0.75, size = (1 - p.z) * 2.2 + 0.3;
    const col = p.g ? `rgba(47,191,92,${a})` : `rgba(255,240,215,${a})`;
    ctx.fillStyle = col; ctx.fillRect(sx - size / 2, sy - size / 2, size, size);
    p.px = sx; p.py = sy;
  }
  ctx.restore();
}

/* ---------- DOM-слои полёта ---------- */
const tags = $$('.tag').map(el => ({ el, z: +el.dataset.z, x: +el.dataset.x, y: +el.dataset.y,
  kind: el.classList.contains('big') ? 'big' : el.classList.contains('card') ? 'card' : 'chip' }));
const intro = $('#intro'), outro = $('#outro'), hud = $('#hud'), route = $('#route');
const hudno = $('#hudno'), hudname = $('#hudname'), hudbar = $('#hudbar');
const roomStart = ROOMS.map((_, r) => SCENES.findIndex(s => s.room === r));
route.innerHTML = ROOMS.map((r, i) => `<li data-i="${i}"><span>${r}</span><i></i></li>`).join('');
const routeLis = [...route.children];
routeLis.forEach(li => li.addEventListener('click', () => {
  const target = roomStart[+li.dataset.i] + 0.08;
  window.scrollTo({ top: flyTop() + target / (N + TAIL) * (fly.offsetHeight - innerHeight), behavior: 'smooth' });
}));
const flyTop = () => fly.getBoundingClientRect().top + scrollY;

let sCur = 0, sTarget = 0, vel = 0, lastRoom = -1, last = performance.now();

function renderFly(dt) {
  const s = sCur;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low';

  const i = Math.min(N - 1, Math.floor(s)), u = s - i, sc = SCENES[i], nx = SCENES[i + 1];
  const tr = smooth(1 - T, 1, u);
  const fi = Math.round(clamp(u) * (sc.n - 1));
  const c2 = OFF[i] + fi;
  if (c2 !== center) { center = c2; manage(); }
  let cur = frameOf(i, fi);
  if (!cur) cur = lastGood; else { if (lastGood && lastGood !== cur && !bmps.includes(lastGood) && lastGood.close) lastGood.close(); lastGood = cur; }
  const nxt = nx ? frameOf(i + 1, 0) : null;

  if (s < N) {
    if (desktop || tr > 0) {
      backdrop(cur, 1);
      if (nx) backdrop(nxt, tr);
    }

    if (nx && tr > 0) portal(nxt, lerp(0.16, 1, Math.pow(tr, 1.6)), smooth(0, 0.3, tr), true);

    const drift = 1 + 0.05 * clamp(u / (1 - T));
    const zoom = drift * (1 + 2.6 * tr * tr), a = 1 - smooth(0.2, 0.85, tr);
    portal(cur, zoom, a, false);
  }

  const speed = reduced ? 0 : 0.00008 + Math.min(Math.abs(vel) * 0.06, 0.004) + (s < N ? tr * 0.0012 : 0);
  particles(speed, dt);

  // метки, пролетающие мимо
  const g = smooth(0.18, 0.4, s) * (1 - smooth(N - 0.1, N + 0.1, s));
  for (const t of tags) {
    const d = t.z - s;
    if (d > 1.4 || d < -0.12 || g <= 0) { if (t.el.style.opacity !== '0') t.el.style.opacity = '0'; continue; }
    let x = t.x * W, y = t.y * H;
    if (!desktop) { x = Math.sign(t.x) * W * 0.06; y = (t.kind === 'big' ? -0.26 : t.kind === 'card' ? 0.2 : -0.08) * H; }
    const depth = d * 1500;
    const o = (1 - smooth(0.85, 1.35, d)) * smooth(-0.1, 0.05, d) * g;
    t.el.style.opacity = o.toFixed(3);
    t.el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${(-depth).toFixed(1)}px)`;
  }

  // интро / финал / HUD
  const io = 1 - smooth(0.04, 0.3, s);
  introShift = 1 - smooth(0.02, 0.45, s);
  intro.style.opacity = io; intro.style.visibility = io > 0 ? 'visible' : 'hidden';
  intro.style.translate = `0 ${(-(1 - io) * 60).toFixed(1)}px`;
  tiny.style.opacity = (1 - smooth(N - 0.25, N + 0.05, s)).toFixed(3);
  const oo = smooth(N - 0.12, N + 0.25, s);
  outro.style.opacity = oo; outro.style.transform = `scale(${lerp(0.86, 1, oo)})`;
  const inFlight = s > 0.3 && s < N - 0.1;
  hud.style.opacity = route.style.opacity = inFlight ? 1 : 0;
  hudbar.style.transform = `scaleX(${clamp(s / N)})`;
  const room = sc.room;
  if (room !== lastRoom) {
    lastRoom = room;
    hudno.textContent = String(room + 1).padStart(2, '0'); hudname.textContent = ROOMS[room];
    routeLis.forEach((li, k) => li.classList.toggle('on', k === room));
  }
}

/* =========================================================
   Остальные секции
   ========================================================= */
const top = $('#top');

// манифест — слова проявляются
const st = $('.statement');
st.innerHTML = st.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
const words = [...st.querySelectorAll('.w')];

// 3D-карусель
const works = $('#works'), figs = $$('#flow figure'), wcur = $('#wcur');
// бегущие строки
const mqs = $$('.mq').map(el => { el.innerHTML += el.innerHTML; return { el, dir: +el.dataset.dir }; });
// параллакс видео
const pars = $$('.par');
// таймлайн
const tl = $('#timeline'), tlfill = $('#tlfill'), tldot = $('#tldot'), tlsteps = $$('.tl-step');

function secProg(el) { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); }

function renderPage() {
  const vh = innerHeight, y = scrollY;
  top.classList.toggle('solid', y > fly.offsetHeight - vh * 1.1);

  const r = st.getBoundingClientRect();
  const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
  const n = Math.round(p * words.length);
  words.forEach((w, i) => w.classList.toggle('on', i < n));

  const wr = works.getBoundingClientRect();
  if (wr.bottom > 0 && wr.top < vh) {
    const f = secProg(works) * (figs.length - 1), ww = innerWidth, mob = ww < 900;
    figs.forEach((fig, k) => {
      const o = k - f, a = Math.abs(o);
      const x = o * (mob ? ww * 0.66 : Math.min(ww * 0.25, 380));
      fig.style.transform = `translateX(-50%) translate3d(${x.toFixed(1)}px,0,${(-a * 260).toFixed(1)}px) rotateY(${(-o * 32).toFixed(2)}deg)`;
      fig.style.opacity = (1 - smooth(1.6, 2.8, a)).toFixed(3);
      fig.style.zIndex = 100 - Math.round(a * 10);
      fig.classList.toggle('on', a < 0.5);
    });
    wcur.textContent = String(Math.round(f) + 1).padStart(2, '0');
  }

  mqs.forEach(m => {
    const half = m.el.scrollWidth / 2, off = ((y * 0.45 * m.dir) % half + half) % half;
    m.el.style.transform = `translate3d(${-off}px,0,0)`;
  });

  pars.forEach(v => {
    const b = v.getBoundingClientRect(), c = b.top + b.height / 2 - vh / 2;
    v.style.transform = `translate3d(0,${(c * +v.dataset.speed).toFixed(1)}px,0)`;
  });

  const tr = tl.getBoundingClientRect();
  const tp = clamp((vh * 0.55 - tr.top) / tr.height);
  tlfill.style.transform = `scaleY(${tp})`;
  tldot.style.transform = `translateY(${(tp * tr.height).toFixed(1)}px)`;
  tlsteps.forEach(s => s.classList.toggle('on', s.getBoundingClientRect().top < vh * 0.62));
}

/* ---------- курсор и магнитные кнопки ---------- */
const cursor = $('#cursor');
let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
addEventListener('pointermove', e => {
  tx = e.clientX; ty = e.clientY;
  mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
  dirty = true;
}, { passive: true });
if (isFine) {
  $$('a, .route li').forEach(el => {
    el.addEventListener('pointerenter', () => cursor.classList.add('hover'));
    el.addEventListener('pointerleave', () => cursor.classList.remove('hover'));
  });
  $$('.magnet').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}

/* ---------- главный цикл ---------- */
let lastY = -1, idle = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(64, now - last); last = now;
  const fr = fly.getBoundingClientRect();
  sTarget = clamp(-fr.top / (fr.height - innerHeight)) * (N + TAIL);
  const k = 1 - Math.pow(1 - 0.16, dt / 16.7);
  const prev = sCur;
  sCur += (sTarget - sCur) * k;
  if (Math.abs(sTarget - sCur) < 0.0005) sCur = sTarget;
  vel = (sCur - prev) / Math.max(dt, 1) * 16.7;
  const pm = Math.abs(mx - pmx) + Math.abs(my - pmy) > 0.002;
  pmx += (mx - pmx) * 0.06; pmy += (my - pmy) * 0.06;

  const moving = sCur !== prev || pm || dirty;
  idle = moving ? 0 : idle + 1;
  // в покое докручиваем пыль ещё ~1 с, затем не рисуем вовсе
  if (fr.bottom > 0 && fr.top < innerHeight && (moving || idle < 60)) { try { renderFly(dt); } catch (e) { lastGood = null; } dirty = false; }
  if (scrollY !== lastY) { lastY = scrollY; renderPage(); }

  if (isFine) { cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2; cursor.style.transform = `translate(${cx}px,${cy}px)`; }
}

addEventListener('resize', () => { resize(); lastY = -1; });
resize();
requestAnimationFrame(loop);
})();
