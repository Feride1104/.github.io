// Чертежи в SVG: развёртки стен с размерами и розетками, план сверху, карты раскроя.
// Все координаты в мм; SVG масштабируется под ширину страницы.
import { TOPS, HANDLES, MODULE_TYPES } from './config.js';
import { geometry, heights, find, islandLayout, sockets, wallsFor, isCounter } from './model.js';
import { blocks } from './production.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const INK = '#1d2620', MUTE = '#7d877f', ACC = '#3f7a55', SOCK = '#d2562a';

function svg(minX, minY, w, h, body, cls = '') {
  return `<svg class="drw ${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${w} ${h}" font-family="Manrope, Arial, sans-serif">${body}</svg>`;
}
const rect = (x, y, w, h, a = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" ${a}/>`;
const line = (x1, y1, x2, y2, a = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${a}/>`;
const text = (x, y, t, fs, a = '') => `<text x="${x}" y="${y}" font-size="${fs}" ${a}>${esc(t)}</text>`;

// Размерная линия: горизонтальная (vert=false) или вертикальная, с засечками и подписью
function dim(x1, y1, x2, y2, label, fs, vert = false, sw = 1) {
  const t = fs * 0.35;
  let o = line(x1, y1, x2, y2, `stroke="${INK}" stroke-width="${sw}"`);
  for (const [x, y] of [[x1, y1], [x2, y2]]) o += line(x - t, y + t, x + t, y - t, `stroke="${INK}" stroke-width="${sw * 2}"`);
  if (vert) {
    const mx = x1 - fs * 0.35, my = (y1 + y2) / 2;
    if (Math.abs(y2 - y1) > fs * 1.6) o += text(mx, my, label, fs, `text-anchor="middle" transform="rotate(-90 ${mx} ${my})" fill="${INK}"`);
    else o += text(x1 - fs * 0.5, my + fs * 0.35, label, fs * 0.8, `text-anchor="end" fill="${INK}"`);
  } else {
    const mx = (x1 + x2) / 2;
    if (Math.abs(x2 - x1) > String(label).length * fs * 0.62) o += text(mx, y1 - fs * 0.3, label, fs, `text-anchor="middle" fill="${INK}"`);
    else o += text(mx, y1 + fs * 1.1, label, fs * 0.8, `text-anchor="middle" fill="${INK}"`);
  }
  return o;
}
// Выносные линии
const ext = (x1, y1, x2, y2) => line(x1, y1, x2, y2, `stroke="${MUTE}" stroke-width="0.8" stroke-dasharray="6 6"`);

// ── Развёртка стены ─────────────────────────────────────────
export function elevationSVG(s, key) {
  const d = s.dims;
  const top = find(TOPS, s.finish.topMat);
  const H = heights(d, top.thickness);
  const handle = find(HANDLES, s.hw.handle);
  const isl = key === 'I';
  const wall = isl ? null : geometry(s).find(w => w.key === key);
  const L = isl ? islandLayout(s).length : wall.length;
  const CEIL = isl ? H.counter + 250 : d.ceiling; // верх листа: потолок (у острова — над столешницей)
  const fs = Math.max(40, Math.min(70, (L + 900) / 60));
  const mirror = key === 'B';
  const X = a => (mirror ? L - a : a);
  const Y = y => CEIL - y;
  const span = (a, w) => (mirror ? [L - a - w, w] : [a, w]);
  const bl = blocks(s).filter(b => b.wall === key);
  let g = '';

  // стена и пол
  if (!isl) g += rect(0, 0, L, CEIL, `fill="#f4f5f1" stroke="${MUTE}" stroke-width="1.5"`);
  g += line(-200, Y(0), L + 200, Y(0), `stroke="${INK}" stroke-width="4"`);
  if (!isl) g += line(-200, Y(CEIL), L + 200, Y(CEIL), `stroke="${INK}" stroke-width="2.5"`);

  // фартук
  if (!isl && d.uppers) {
    const runs = bl.filter(b => isCounter(b.type) && !b.upperOnly);
    for (const b of runs) {
      const [x, w] = span(b.at - (isl ? 0 : 0), b.w);
      g += rect(x, Y(H.upperBottom), w, d.apron - 0 + 0, `fill="#eef0ea"`);
    }
  }

  const sw = 2.2;
  for (const b of bl) {
    const at = isl ? b.at : b.at;
    const [mx, mw] = span(at, b.w);
    // цоколь
    if (b.upperOnly) { /* верхний ряд: без цоколя и столешницы */ } else if (b.type !== 'fridge' && b.type !== 'dishwasher' && b.type !== 'washer') g += rect(mx, Y(d.plinth), mw, d.plinth, `fill="#3a3f3b" opacity=".85"`);
    if (b.type === 'dishwasher' || b.type === 'washer') g += rect(mx, Y(d.plinth), mw, d.plinth, `fill="#3a3f3b" opacity=".85"`);
    // корпуса
    for (const x of b.boxes) g += rect(mx, Y(x.y + x.h), mw, x.h, `fill="#fff" stroke="${INK}" stroke-width="${sw}"`);
    // столешница
    if (isCounter(b.type) && !b.upperOnly) g += rect(mx, Y(H.counter), mw, top.thickness, `fill="#c9b9a3" stroke="${INK}" stroke-width="${sw}"`);
    // техника
    for (const ap of b.apps) {
      if (ap.kind === 'oven' || ap.kind === 'micro') {
        const [ax, aw] = span(at + ap.x, ap.w);
        g += rect(ax + 8, Y(ap.y + ap.h) + 6, aw - 16, ap.h - 12, `fill="#2b2f2d" stroke="${INK}" stroke-width="${sw}"`);
        g += rect(ax + 60, Y(ap.y + ap.h) + (ap.kind === 'oven' ? 120 : 50), aw - 120, ap.h - (ap.kind === 'oven' ? 200 : 100), `fill="#4a504c"`);
        g += text(ax + aw / 2, Y(ap.y + ap.h / 2) + fs * 0.35, ap.kind === 'oven' ? 'Духовой шкаф' : 'СВЧ', fs * 0.8, `text-anchor="middle" fill="#fff"`);
      } else if (ap.kind === 'fridge') {
        const [ax, aw] = span(at + ap.x, ap.w);
        g += rect(ax, Y(ap.h), aw, ap.h, `fill="#e8eaea" stroke="${INK}" stroke-width="${sw}" rx="20"`);
        g += line(ax, Y(ap.h * 0.62), ax + aw, Y(ap.h * 0.62), `stroke="${INK}" stroke-width="${sw}"`);
        g += text(ax + aw / 2, Y(ap.h * 0.4), 'Холодильник', fs * 0.8, `text-anchor="middle" fill="${INK}"`);
      } else if (ap.kind === 'hob' || ap.kind === 'gas') {
        const [ax] = span(at + ap.x - 290, 580);
        g += rect(ax, Y(H.counter + 8), 580, 8, `fill="#111"`);
        if (ap.kind === 'gas') for (const dx of [140, 440]) g += rect(ax + dx - 40, Y(H.counter + 30), 80, 22, `fill="#111"`);
      } else if (ap.kind === 'sink') {
        const [ax] = span(at + ap.x, 0);
        g += `<path d="M${ax} ${Y(H.counter)} v${-260} q0 -40 40 -40 h110" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
        g += text(ax, Y(H.counter + 330), 'мойка', fs * 0.7, `text-anchor="middle" fill="${MUTE}"`);
      } else if (ap.kind === 'hoodBuilt') {
        const [ax, aw] = span(at + ap.x, ap.w);
        g += rect(ax + 20, Y(ap.y + ap.h), aw - 40, ap.h, `fill="#b9bec0" stroke="${INK}" stroke-width="${sw}"`);
        g += text(ax + aw / 2, Y(ap.y) + fs * 1.1, 'вытяжка', fs * 0.7, `text-anchor="middle" fill="${MUTE}"`);
      } else if (ap.kind === 'dome' || ap.kind === 'slanted') {
        const [ax] = span(at + ap.x, 0);
        const yb = ap.y, ch = Math.max(200, CEIL - yb - 380);
        if (ap.kind === 'dome') g += `<path d="M${ax - 300} ${Y(yb)} h600 l-160 -200 h-280 z" fill="#c4c8ca" stroke="${INK}" stroke-width="${sw}"/>`;
        else g += `<path d="M${ax - 300} ${Y(yb + 120)} l600 -40 v-340 l-600 40 z" fill="#2b2f2d" stroke="${INK}" stroke-width="${sw}"/>`;
        g += rect(ax - 130, Y(CEIL), 260, CEIL - yb - (ap.kind === 'dome' ? 200 : 380), `fill="#c4c8ca" stroke="${INK}" stroke-width="${sw}"`);
        g += text(ax, Y(yb) + fs * 1.1, 'вытяжка', fs * 0.7, `text-anchor="middle" fill="${MUTE}"`);
        void ch;
      } else if (ap.kind === 'fridgeIn') {
        const [ax, aw] = span(at + ap.x, ap.w);
        g += text(ax + aw / 2, Y(ap.y + ap.h / 2), 'встр. холодильник', fs * 0.7, `text-anchor="middle" fill="${MUTE}"`);
      }
    }
    // фасады
    for (const fr of b.fronts) {
      const [fx, fw] = span(at + fr.x, fr.w);
      const x0 = fx + 1.5, y0 = Y(fr.y + fr.h) + 1.5, w = fw - 3, h = fr.h - 3;
      const glass = fr.kind.startsWith('glass');
      g += rect(x0, y0, w, h, `fill="${glass ? '#dfeceb' : '#f7f8f4'}" stroke="${INK}" stroke-width="${sw}" ${s.design.radiusLower && fr.zone === 'low' || s.design.radiusUpper && fr.zone !== 'low' ? `rx="${Math.min(fr.zone === 'low' ? s.design.radiusLower : s.design.radiusUpper, w / 2, h / 2)}"` : ''}`);
      if (glass) g += rect(x0 + 22, y0 + 22, w - 44, h - 44, `fill="none" stroke="${MUTE}" stroke-width="1.2"`);
      // направление открывания: вершина треугольника — сторона петель
      let hs = fr.hinge;
      if (hs === 'start' || hs === 'end') {
        const left = (hs === 'start') !== mirror;
        const xa = left ? x0 : x0 + w, xb = left ? x0 + w : x0;
        g += `<path d="M${xb} ${y0} L${xa} ${y0 + h / 2} L${xb} ${y0 + h}" fill="none" stroke="${MUTE}" stroke-width="1.4" stroke-dasharray="14 10"/>`;
      } else if (hs === 'top') {
        g += `<path d="M${x0} ${y0 + h} L${x0 + w / 2} ${y0} L${x0 + w} ${y0 + h}" fill="none" stroke="${MUTE}" stroke-width="1.4" stroke-dasharray="14 10"/>`;
      }
      if (fr.label) g += text(x0 + w / 2, y0 + h / 2 + fs * 0.35, fr.label, fs * 0.8, `text-anchor="middle" fill="${MUTE}"`);
      // ручки
      if (fr.kind !== 'panel' && !handle.push && !handle.perMeter) {
        const len = Math.min(handle.sizes.length ? s.hw.handleSize : 40, w - 80);
        const up = fr.zone === 'up' || fr.zone === 'mezz';
        let hx, hy, hw2, hh2;
        if (fr.kind === 'door' || fr.kind === 'glass') {
          const left = (hs === 'start') !== mirror;
          const vertical = s.hw.handleOrient === 'v' && !['knob', 'edge'].includes(handle.id);
          const ex = left ? x0 + w - 45 : x0 + 45;
          if (vertical) { hw2 = 14; hh2 = len; hx = ex - 7; hy = up ? y0 + h - 60 - len : y0 + 60; }
          else { hw2 = len; hh2 = 14; hx = left ? x0 + w - 50 - len : x0 + 50; hy = up ? y0 + h - 60 : y0 + 50; }
        } else {
          hw2 = len; hh2 = 14; hx = x0 + w / 2 - len / 2; hy = up ? y0 + h - 60 : y0 + Math.min(50, h / 2 - 7);
        }
        g += rect(hx, hy, hw2, hh2, `fill="${INK}" rx="6"`);
      }
    }
    if (b.shelvesOpen) {
      const so = b.shelvesOpen;
      for (let i = 0; i < so.n; i++) {
        const y = so.y + 120 + (i * (so.h * 0.8 - 120)) / Math.max(1, so.n - 1);
        g += rect(mx, Y(y + 16), mw, 32, `fill="#c9b9a3" stroke="${INK}" stroke-width="${sw}"`);
      }
    }
    if (b.filler) {
      const [fx, fw] = span(at + b.filler.x, b.filler.w);
      g += rect(fx, Y(d.plinth + d.lowerH), fw, d.lowerH, `fill="url(#hatch)" stroke="${INK}" stroke-width="1"`);
    }
    // номер модуля
    const yTag = b.boxes.length ? Math.max(...b.boxes.map(x => x.y + x.h)) : b.shelvesOpen ? b.shelvesOpen.y + b.shelvesOpen.h : (b.apps[0]?.h || d.lowerH);
    const cx = mx + mw / 2, cy = Y(yTag) - fs * 1.4;
    g += `<circle cx="${cx}" cy="${cy}" r="${fs * 0.95}" fill="${ACC}"/>` + text(cx, cy + fs * 0.33, b.code, fs * 0.85, `text-anchor="middle" fill="#fff" font-weight="700"`);
  }

  // розетки
  const sk = sockets(s).filter(x => x.wall === key);
  for (const x of sk) {
    const cx = X(x.at), cy = Y(x.y);
    const pw = x.gang === 2 ? 150 : 80;
    g += rect(cx - pw / 2, cy - 40, pw, 80, `fill="#fff" stroke="${SOCK}" stroke-width="4" rx="10"`);
    for (let i = 0; i < x.gang; i++) g += `<circle cx="${cx - pw / 2 + (pw / x.gang) * (i + 0.5)}" cy="${cy}" r="22" fill="none" stroke="${SOCK}" stroke-width="3"/>`;
    g += `<circle cx="${cx + pw / 2 + fs * 0.7}" cy="${cy - fs * 0.6}" r="${fs * 0.62}" fill="${SOCK}"/>` + text(cx + pw / 2 + fs * 0.7, cy - fs * 0.6 + fs * 0.28, x.n, fs * 0.7, `text-anchor="middle" fill="#fff" font-weight="700"`);
    g += text(cx + pw / 2 + fs * 0.1, cy + fs * 0.95, `h ${x.y}`, fs * 0.62, `fill="${SOCK}" font-weight="700"`);
  }

  // размеры по горизонтали: модули и общая длина
  const y1 = Y(0) + fs * 2.2, y2 = y1 + fs * 2.2, y3 = y2 + fs * 2.2;
  const cuts = new Set([0, L]);
  for (const b of bl) if (!b.upperOnly) { cuts.add(b.at); cuts.add(b.at + b.w); }
  // верхний ряд, собранный вручную, — своя размерная цепочка над потолком
  let yU = null;
  if (!isl && wall.ups && wall.ups.length) {
    yU = Y(CEIL) - fs * 1.6;
    const uc = [...new Set([wall.offset0, ...wall.ups.flatMap(u => [u.offset, u.offset + u.w])])].map(X).sort((a, b) => a - b);
    for (let i = 1; i < uc.length; i++) g += ext(uc[i - 1], Y(H.upperTop), uc[i - 1], yU - fs * 0.3) + dim(uc[i - 1], yU, uc[i], yU, Math.round(uc[i] - uc[i - 1]), fs * 0.85);
    g += ext(uc[uc.length - 1], Y(H.upperTop), uc[uc.length - 1], yU - fs * 0.3);
    g += text(uc[0], yU - fs * 1.1, 'верхний ряд', fs * 0.65, `fill="${MUTE}"`);
  }
  if (!isl && wall.offset0) cuts.add(wall.offset0);
  const cs = [...cuts].map(X).sort((a, b) => a - b);
  for (let i = 1; i < cs.length; i++) {
    g += ext(cs[i - 1], Y(0), cs[i - 1], y1 + fs * 0.3) + dim(cs[i - 1], y1, cs[i], y1, Math.round(cs[i] - cs[i - 1]), fs);
  }
  g += ext(cs[cs.length - 1], Y(0), cs[cs.length - 1], y1 + fs * 0.3);
  // розетки — ординатные размеры от угла
  if (sk.length) {
    const base = mirror ? L : 0;
    g += text(mirror ? L : 0, y2 + fs * 0.3, `розетки от ${mirror ? 'правого' : 'левого'} угла:`, fs * 0.6, `fill="${SOCK}" ${mirror ? 'text-anchor="end"' : ''}`);
    const byX = new Map();
    for (const x of sk) { const cx = X(x.at); byX.set(cx, [...(byX.get(cx) || []), x.n]); }
    let lastX = -1e9, row = 0;
    for (const [cx, ns] of [...byX].sort((a, b) => a[0] - b[0])) {
      row = cx - lastX < fs * 3 ? 1 - row : 0;
      lastX = cx;
      g += line(cx, Y(0), cx, y2 + fs * 0.6 + row * fs * 0.9, `stroke="${SOCK}" stroke-width="0.8" stroke-dasharray="4 8"`);
      g += text(cx, y2 + fs * 1.6 + row * fs * 0.9, `${ns.join(', ')}: ${Math.abs(cx - base)}`, fs * 0.6, `text-anchor="middle" fill="${SOCK}" font-weight="700"`);
    }
  }
  g += dim(0, y3 + fs * (sk.length ? 1.4 : 0), L, y3 + fs * (sk.length ? 1.4 : 0), `${isl ? 'Остров' : 'Стена ' + key} — ${L}`, fs * 1.1);

  // размеры по вертикали
  const vx = -fs * 2.4;
  const marks = [0, d.plinth, d.plinth + d.lowerH, H.counter];
  if (!isl) {
    if (d.uppers) marks.push(H.upperBottom, H.upperTop, H.top);
    marks.push(CEIL);
  }
  const ms = [...new Set(marks.map(Math.round))].sort((a, b) => a - b);
  for (let i = 1; i < ms.length; i++) g += dim(vx, Y(ms[i - 1]), vx, Y(ms[i]), ms[i] - ms[i - 1], fs * 0.85, true);
  g += dim(vx - fs * 2.4, Y(0), vx - fs * 2.4, Y(isl ? H.counter : CEIL), isl ? H.counter : CEIL, fs * 0.95, true);
  for (const m of ms) g += ext(vx, Y(m), 0, Y(m));

  const defs = `<defs><pattern id="hatch" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="40" stroke="${MUTE}" stroke-width="3"/></pattern></defs>`;
  const minX = vx - fs * 4.2, minY = Math.min(Y(CEIL) - fs * 2.6, yU === null ? Infinity : yU - fs * 2.2);
  return svg(minX, minY, L - minX + fs * 3.5, y3 + fs * (sk.length ? 2.8 : 1.4) - minY, defs + g, 'elev');
}

// ── План сверху ─────────────────────────────────────────────
export function planSVG(s) {
  const d = s.dims;
  const geo = geometry(s);
  const A = s.lengths.A;
  const depthRoom = Math.max(d.depth + 1600, ...geo.filter(w => w.key !== 'A').map(w => w.length), s.island.on ? islandLayout(s).zBack + 400 : 0);
  const fs = Math.max(40, Math.min(70, A / 55));
  const WT = 120;
  const bl = blocks(s);
  let g = '';
  // стены
  g += rect(-WT, -WT, A + 2 * WT, WT, `fill="${INK}"`);
  if (s.layout !== 'straight') g += rect(-WT, 0, WT, s.lengths.B, `fill="${INK}"`);
  if (s.layout === 'U') g += rect(A, 0, WT, s.lengths.C, `fill="${INK}"`);
  g += rect(0, 0, A, depthRoom, `fill="#f4f5f1"`);
  const P = (w, a, n) => [w.start[0] + w.dir[0] * a + w.n[0] * n, w.start[1] + w.dir[1] * a + w.n[1] * n];
  const quad = (w, a, len, dep, attr) => {
    const p = [P(w, a, 0), P(w, a + len, 0), P(w, a + len, dep), P(w, a, dep)];
    return `<polygon points="${p.map(q => q.join(',')).join(' ')}" ${attr}/>`;
  };
  for (const w of geo) {
    // столешница по прогонам
    for (const m of w.mods) {
      if (isCounter(m.type)) g += quad(w, m.offset, m.w, d.depth + 20, `fill="#e3d7c6" stroke="${INK}" stroke-width="2"`);
      else g += quad(w, m.offset, m.w, d.depth, `fill="${m.type === 'fridge' ? '#e3e6e6' : '#fff'}" stroke="${INK}" stroke-width="2.5"`);
      if (d.uppers && !w.ups && isCounter(m.type) && m.type !== 'filler' && !(m.type === 'cooktop' && ['dome', 'slanted'].includes(s.tech.hood))) g += quad(w, m.offset, m.w, d.upperD, `fill="none" stroke="${MUTE}" stroke-width="1.5" stroke-dasharray="16 10"`);
      const c = P(w, m.offset + m.w / 2, d.depth / 2);
      const b = bl.find(x => x.wall === w.key && x.at === m.offset);
      if (m.type === 'sink') g += `<rect x="${c[0] - 230}" y="${c[1] - 200}" width="460" height="400" rx="60" fill="#d5dadc" stroke="${INK}" stroke-width="2" transform="rotate(${w.key === 'A' ? 0 : 90} ${c[0]} ${c[1]})"/>`;
      if (m.type === 'cooktop') for (const [dx, dy] of [[-140, -120], [140, -120], [-140, 120], [140, 120]]) g += `<circle cx="${c[0] + dx}" cy="${c[1] + dy}" r="85" fill="none" stroke="${INK}" stroke-width="3"/>`;
      if (m.type === 'fridge') { const q = [P(w, m.offset, 0), P(w, m.offset + m.w, d.depth)]; g += line(q[0][0], q[0][1], q[1][0], q[1][1], `stroke="${MUTE}" stroke-width="2"`); }
      if (b) g += text(c[0], c[1] + fs * 1.6, `${b.code} · ${m.w}`, fs * 0.8, `text-anchor="middle" fill="${INK}" font-weight="700"`);
      g += text(c[0], c[1] + fs * 0.35, MODULE_TYPES[m.type].short, fs * 0.8, `text-anchor="middle" fill="${MUTE}"`);
    }
    // размеры вдоль стены: снаружи комнаты
    const off = -WT - fs * 1.8;
    const a1 = P(w, 0, off), a2 = P(w, w.length, off);
    const vert = w.key !== 'A';
    g += dim(a1[0], a1[1], a2[0], a2[1], `${w.key}: ${w.length}`, fs, vert);
  }
  // остров
  if (s.island.on) {
    const I = islandLayout(s);
    const x0 = I.x - I.length / 2, z0 = I.zBack - d.depth;
    g += rect(x0, z0 - 20, I.length, s.island.depth, `fill="#e3d7c6" stroke="${INK}" stroke-width="2"`);
    for (const m of I.mods) {
      const mx = x0 + (I.length - m.offset - m.w);
      g += rect(mx, z0, m.w, d.depth, `fill="#fff" stroke="${INK}" stroke-width="2.5"`);
      g += text(mx + m.w / 2, z0 + d.depth / 2, MODULE_TYPES[m.type].short, fs * 0.75, `text-anchor="middle" fill="${MUTE}"`);
    }
    g += dim(x0, z0 + s.island.depth + fs * 1.6, x0 + I.length, z0 + s.island.depth + fs * 1.6, `Остров ${I.length}×${s.island.depth}`, fs);
    g += dim(x0 - fs * 1.4, d.depth + 20, x0 - fs * 1.4, z0 - 20, `проход ${z0 - 20 - d.depth - 20}`, fs * 0.8, true);
  }
  const minX = -WT - fs * 5, minY = -WT - fs * 4;
  return svg(minX, minY, A + 2 * WT + fs * 9, depthRoom + WT + fs * 7, g, 'plan');
}

// ── Карта раскроя одного листа ──────────────────────────────
export function sheetSVG(sheet, nestRes, grain) {
  const { sheetL: SL, sheetW: SW, trim } = nestRes;
  const fs = 46;
  let g = rect(0, 0, SL, SW, `fill="url(#waste)" stroke="${INK}" stroke-width="4"`);
  for (const p of sheet.placed) {
    const x = trim + p.x, y = trim + p.y;
    g += rect(x, y, p.L, p.W, `fill="#e8efe6" stroke="${INK}" stroke-width="2.5"`);
    const big = p.L > 260 && p.W > 110;
    if (big) {
      g += text(x + p.L / 2, y + p.W / 2 - (p.W > 200 ? fs * 0.25 : -fs * 0.35), `№${p.n}`, fs, `text-anchor="middle" font-weight="800" fill="${INK}"`);
      if (p.W > 200) g += text(x + p.L / 2, y + p.W / 2 + fs * 0.95, `${p.rot ? p.W + '×' + p.L : p.L + '×' + p.W}`, fs * 0.8, `text-anchor="middle" fill="${MUTE}"`);
    } else if (p.L > 120 && p.W > 60) {
      g += text(x + p.L / 2, y + p.W / 2 + fs * 0.3, p.n, fs * 0.8, `text-anchor="middle" font-weight="800" fill="${INK}"`);
    }
  }
  if (grain) g += `<path d="M${SL - 420} ${SW + 60} h340 m-60 -30 l60 30 l-60 30" fill="none" stroke="${MUTE}" stroke-width="5"/>` + text(SL - 440, SW + 75, 'текстура', fs * 0.8, `text-anchor="end" fill="${MUTE}"`);
  g += text(0, SW + 80, `${SL}×${SW} мм · пропил ${4} мм · обрезка ${trim} мм`, fs * 0.8, `fill="${MUTE}"`);
  const defs = `<defs><pattern id="waste" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="60" height="60" fill="#f6f2ec"/><line x1="0" y1="0" x2="0" y2="60" stroke="#e1d6c8" stroke-width="10"/></pattern></defs>`;
  return svg(-20, -20, SL + 40, SW + 140, defs + g, 'sheet');
}

export function wallKeys(s) {
  return [...wallsFor(s.layout), ...(s.island.on ? ['I'] : [])];
}
