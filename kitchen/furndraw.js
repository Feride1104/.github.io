// Чертёж корпусной мебели: вид спереди с фасадами и открыванием, вид без фасадов (наполнение)
// и сечение сбоку. Размеры в мм; SVG вписывается и в приложение, и в листы А4.
import { furnLayout, CELLS, cellFront, shelvesOf, kindOf } from './furniture.js';
import { doorLayout, stairLayout } from './doorstair.js';

const r1 = v => Math.round(v * 10) / 10;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function furnDrawingSVG(f) {
  const kd = kindOf(f);
  if (kd === 'door') return doorDrawingSVG(f);
  if (kd === 'stair') return stairDrawingSVG(f);
  const L = furnLayout(f);
  const W = f.W, Htop = L.topY, D = f.D;
  const S = Math.max(W, Htop, 900);
  const fs = S / 42, sw = S / 700, gap = S * 0.16;
  const Y = y => Htop - y; // вверх — по чертежу
  let g = '';
  const line = (x1, y1, x2, y2, w = sw, a = '') => { g += `<line x1="${r1(x1)}" y1="${r1(Y(y1))}" x2="${r1(x2)}" y2="${r1(Y(y2))}" stroke="#111" stroke-width="${r1(w)}" ${a}/>`; };
  const rect = (x, y, w, h, a = '', wd = sw) => { g += `<rect x="${r1(x)}" y="${r1(Y(y + h))}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}"${/fill=/.test(a) ? '' : ' fill="none"'} stroke="#111" stroke-width="${r1(wd)}" ${a}/>`; };
  const text = (x, y, t, a = '', size = fs) => { g += `<text x="${r1(x)}" y="${r1(Y(y))}" font-size="${r1(size)}" fill="#111" ${a}>${esc(t)}</text>`; };
  const dimH = (x1, x2, y, label) => {
    line(x1, y, x2, y, sw * 0.8);
    for (const x of [x1, x2]) { line(x, y - fs * 0.6, x, y + fs * 0.6, sw * 0.6); g += `<line x1="${r1(x - fs * 0.3)}" y1="${r1(Y(y) + fs * 0.3)}" x2="${r1(x + fs * 0.3)}" y2="${r1(Y(y) - fs * 0.3)}" stroke="#111" stroke-width="${r1(sw * 1.6)}"/>`; }
    if (Math.abs(x2 - x1) > fs * String(label).length * 0.5) text((x1 + x2) / 2, y + fs * 0.35, label, 'text-anchor="middle"', fs * 0.85);
  };
  const dimV = (y1, y2, x, label) => {
    line(x, y1, x, y2, sw * 0.8);
    for (const y of [y1, y2]) { line(x - fs * 0.6, y, x + fs * 0.6, y, sw * 0.6); g += `<line x1="${r1(x - fs * 0.3)}" y1="${r1(Y(y) + fs * 0.3)}" x2="${r1(x + fs * 0.3)}" y2="${r1(Y(y) - fs * 0.3)}" stroke="#111" stroke-width="${r1(sw * 1.6)}"/>`; }
    if (Math.abs(y2 - y1) > fs * String(label).length * 0.5) { const my = Y((y1 + y2) / 2); g += `<text x="${r1(x - fs * 0.35)}" y="${r1(my)}" font-size="${r1(fs * 0.85)}" fill="#111" text-anchor="middle" transform="rotate(-90 ${r1(x - fs * 0.35)} ${r1(my)})">${esc(label)}</text>`; }
  };
  const base = (ox) => {
    if (f.base === 'plinth') rect(ox + L.t, 0, W - 2 * L.t, L.y0, 'fill="#e9e6e0"');
    else if (f.base !== 'hung') for (const x of [40, W - 40, ...(W > 1400 ? [W / 2] : [])]) line(ox + x, 0, ox + x, L.y0, sw * 2.2);
    if (L.top.t) rect(ox - (f.base === 'hung' ? 0 : 10), L.y0 + L.Hc, W + (f.base === 'hung' ? 0 : 20), L.top.t, 'fill="#ece7dc"');
    if (f.base !== 'hung') line(ox - S * 0.04, 0, ox + W + S * 0.04, 0, sw * 1.4);
  };
  // ── вид А: с фасадами ──
  const oxA = 0;
  base(oxA);
  rect(oxA, L.y0, W, L.Hc, '', sw * 1.6);
  if (!L.sliding) for (const fr of L.fronts) {
    const x = oxA + fr.x0 + 1.5, y = fr.y0 + 1.5, w = fr.x1 - fr.x0 - 3, h = fr.y1 - fr.y0 - 3;
    rect(x, y, w, h, fr.kind === 'glass' || fr.kind === 'mirror' ? 'fill="#e6eef0"' : 'fill="#fff"', sw * 1.1);
    if (fr.hinge) { // открывание: вершина треугольника — у петель
      const hx = fr.hinge === 'L' ? x : x + w, ox2 = fr.hinge === 'L' ? x + w : x;
      g += `<path d="M${r1(ox2)} ${r1(Y(y + h))} L${r1(hx)} ${r1(Y(y + h / 2))} L${r1(ox2)} ${r1(Y(y))}" fill="none" stroke="#111" stroke-width="${r1(sw * 0.6)}" stroke-dasharray="${r1(fs * 0.5)} ${r1(fs * 0.3)}"/>`;
    }
    if (fr.kind === 'flap' || fr.kind === 'shoe') g += `<path d="M${r1(x)} ${r1(Y(y + h))} L${r1(x + w / 2)} ${r1(Y(y))} L${r1(x + w)} ${r1(Y(y + h))}" fill="none" stroke="#111" stroke-width="${r1(sw * 0.6)}" stroke-dasharray="${r1(fs * 0.5)} ${r1(fs * 0.3)}"/>`;
    if (fr.kind === 'lift') g += `<path d="M${r1(x)} ${r1(Y(y))} L${r1(x + w / 2)} ${r1(Y(y + h))} L${r1(x + w)} ${r1(Y(y))}" fill="none" stroke="#111" stroke-width="${r1(sw * 0.6)}" stroke-dasharray="${r1(fs * 0.5)} ${r1(fs * 0.3)}"/>`;
    if (fr.kind === 'mirror') text(x + w / 2, y + h / 2, 'зеркало', 'text-anchor="middle"', fs * 0.7);
    if (fr.kind === 'glass') text(x + w / 2, y + h / 2, 'стекло', 'text-anchor="middle"', fs * 0.7);
  }
  else for (const sd of L.slides) {
    rect(oxA + sd.x0, sd.y0, sd.x1 - sd.x0, sd.y1 - sd.y0, sd.track ? 'fill="#f1f1ef"' : 'fill="#fff"', sw * 1.2);
    text(oxA + (sd.x0 + sd.x1) / 2, (sd.y0 + sd.y1) / 2, `купе ${sd.i + 1}`, 'text-anchor="middle"', fs * 0.75);
  }
  open(oxA, true);
  dimH(oxA, oxA + W, -fs * 2.2, `${W}`);
  dimV(0, Htop, oxA - fs * 2, `${f.base === 'hung' ? L.Hc + L.top.t : f.H}`);
  if (f.base === 'hung') dimV(0, L.y0, oxA - fs * 4, `${L.y0} от пола`);
  else if (L.y0) dimV(0, L.y0, oxA - fs * 4, `${L.y0}`);
  text(oxA, Htop + fs * 1.6, 'Вид спереди', 'font-weight="700"');

  // ── вид Б: без фасадов (наполнение) ──
  const oxB = W + gap;
  base(oxB);
  rect(oxB, L.y0, W, L.Hc, '', sw * 1.6);
  rect(oxB + L.t, L.y0 + L.t, W - 2 * L.t, L.Hc - 2 * L.t, 'fill="#faf8f4"', sw * 0.8);
  L.cols.forEach((cl, i) => {
    if (i < L.cols.length - 1) rect(oxB + cl.x1, L.y0 + L.t, L.t, L.Hc - 2 * L.t, 'fill="#ddd"', sw * 0.8);
    dimH(oxB + cl.x0, oxB + cl.x1, Htop + fs * 1.0, `${cl.w}`);
    cl.cells.forEach((q, j) => {
      if (j < cl.cells.length - 1) rect(oxB + cl.x0, q.y1, cl.w, L.t, 'fill="#ddd"', sw * 0.8);
      const def = CELLS[q.k];
      const ns = shelvesOf(q);
      for (let k = 1; k <= ns; k++) line(oxB + cl.x0 + 4, q.y0 + (q.h * k) / (ns + 1), oxB + cl.x1 - 4, q.y0 + (q.h * k) / (ns + 1), sw * 1.4);
      if (def.rod) { line(oxB + cl.x0 + 10, q.y1 - 70, oxB + cl.x1 - 10, q.y1 - 70, sw * 2); }
      if (q.k === 'drawers') for (let k = 0; k < (q.n || 1); k++) rect(oxB + cl.x0 + 20, q.y0 + (q.h * k) / (q.n || 1) + 15, cl.w - 40, Math.max(10, q.h / (q.n || 1) - 40), 'stroke-dasharray="6 4"', sw * 0.7);
      text(oxB + (cl.x0 + cl.x1) / 2, q.y0 + q.h / 2 - fs * 0.3, def.short + (ns ? ` · ${ns} п.` : q.k === 'drawers' ? ` · ${q.n}` : ['baskets', 'shoerack'].includes(q.k) ? ` · ${q.n}` : ''), 'text-anchor="middle"', fs * 0.72);
      if (q.ins) text(oxB + (cl.x0 + cl.x1) / 2, q.y0 + q.h / 2 - fs * 1.2, { socks: 'соты', jewelry: 'украшения', belts: 'ремни', watch: 'часы', cutlery: 'приборы' }[q.ins] || '', 'text-anchor="middle"', fs * 0.6);
      if (q.lock) text(oxB + (cl.x0 + cl.x1) / 2, q.y0 + q.h / 2 + fs * 0.7, 'замок', 'text-anchor="middle"', fs * 0.6);
      if (i === L.cols.length - 1) dimV(q.y0, q.y1, oxB + W + fs * 1.6, `${q.h}`);
    });
  });
  text(oxB, Htop + fs * 2.8, 'Без фасадов (наполнение, размеры в свету)', 'font-weight="700"');

  // ── разрез ──
  const oxC = oxB + W + gap * 0.9;
  rect(oxC, L.y0, L.Dc, L.Hc, '', sw * 1.6);
  rect(oxC, L.y0 + L.t, 3, L.Hc - 2 * L.t, 'fill="#999"', sw * 0.4);
  const c0 = L.cols[0];
  c0.cells.forEach((q, j) => {
    if (j < c0.cells.length - 1) rect(oxC, q.y1, L.Dc, L.t, 'fill="#ddd"', sw * 0.6);
    const ns = shelvesOf(q);
    for (let k = 1; k <= ns; k++) line(oxC + 4, q.y0 + (q.h * k) / (ns + 1), oxC + L.Dc - 24, q.y0 + (q.h * k) / (ns + 1), sw * 1.4);
  });
  if (!L.sliding && L.fronts.length) line(oxC + L.Dc + 10, L.y0, oxC + L.Dc + 10, L.y0 + L.Hc, sw * 3);
  if (L.sliding) for (const k of [0, 1]) line(oxC + L.Dc - 30 - k * 40, L.y0 + L.t, oxC + L.Dc - 30 - k * 40, L.y0 + L.Hc - L.t, sw * 2.4);
  if (f.base === 'plinth') rect(oxC + 30, 0, L.Dc - 80, L.y0, 'fill="#e9e6e0"');
  else if (f.base !== 'hung') { line(oxC + 40, 0, oxC + 40, L.y0, sw * 2.2); line(oxC + L.Dc - 40, 0, oxC + L.Dc - 40, L.y0, sw * 2.2); }
  if (L.top.t) rect(oxC, L.y0 + L.Hc, D + (L.sliding ? 0 : 10), L.top.t, 'fill="#ece7dc"');
  line(oxC - fs * 0.5, -S * 0.02, oxC - fs * 0.5, Htop + S * 0.02, sw * 2.6); // стена
  dimH(oxC, oxC + D, -fs * 2.2, `${D}`);
  text(oxC, Htop + fs * 1.6, 'Разрез (секция 1)', 'font-weight="700"');

  const x0 = -fs * 6, x1 = oxC + D + fs * 3, yTop = -fs * 4.5, yBot = Htop + fs * 4;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="drw" viewBox="${r1(x0)} ${r1(yTop)} ${r1(x1 - x0)} ${r1(yBot - yTop + fs * 3)}" font-family="Manrope, Arial, sans-serif">${g}</svg>`;

  // ниши без фасадов на виде спереди
  function open(ox, front) {
    L.cols.forEach(cl => cl.cells.forEach(q => {
      const def = CELLS[q.k];
      if (cellFront(q) && !L.sliding) return;
      if (L.sliding) return;
      if (front) rect(ox + q.x0, q.y0, q.w, q.h, 'fill="#f4f1ec"', sw * 0.8);
      if (def.fit) text(ox + (q.x0 + q.x1) / 2, q.y0 + q.h / 2, def.short.toLowerCase(), 'text-anchor="middle"', fs * 0.7);
      const ns = shelvesOf(q);
      for (let k = 1; k <= ns; k++) line(ox + q.x0, q.y0 + (q.h * k) / (ns + 1), ox + q.x1, q.y0 + (q.h * k) / (ns + 1), sw * 1.2);
      if (def.rod) line(ox + q.x0 + 10, q.y1 - 70, ox + q.x1 - 10, q.y1 - 70, sw * 2);
      if (q.k === 'hooks') text(ox + (q.x0 + q.x1) / 2, q.y1 - 300, 'крючки', 'text-anchor="middle"', fs * 0.7);
      if (q.k === 'seat') rect(ox + q.x0 + 5, q.y0, q.w - 10, 60, 'fill="#ddd5c6"', sw * 0.6);
    }));
  }
}

// ── Межкомнатная дверь: вид спереди с проёмом и открыванием, разрез стены ──
function doorDrawingSVG(f) {
  const L = doorLayout(f);
  const cas = L.casing || 0, oW = L.openW, oH = L.openH;
  const S = Math.max(oW + 2 * cas, L.topY, 900);
  const fs = S / 40, sw = S / 650, gap = S * 0.28;
  const top = Math.max(L.topY, oH) + 40;
  const Y = y => top - y;
  let g = '';
  const line = (x1, y1, x2, y2, w = sw, a = '') => { g += `<line x1="${r1(x1)}" y1="${r1(Y(y1))}" x2="${r1(x2)}" y2="${r1(Y(y2))}" stroke="#111" stroke-width="${r1(w)}" ${a}/>`; };
  const rect = (x, y, w, h, a = '', wd = sw) => { g += `<rect x="${r1(x)}" y="${r1(Y(y + h))}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}"${/fill=/.test(a) ? '' : ' fill="none"'} stroke="#111" stroke-width="${r1(wd)}" ${a}/>`; };
  const text = (x, y, t, a = '', size = fs) => { g += `<text x="${r1(x)}" y="${r1(Y(y))}" font-size="${r1(size)}" fill="#111" ${a}>${esc(t)}</text>`; };
  const dimH = (x1, x2, y, label) => { line(x1, y, x2, y, sw * 0.8); for (const x of [x1, x2]) line(x, y - fs * 0.6, x, y + fs * 0.6, sw * 0.6); text((x1 + x2) / 2, y + fs * 0.35, label, 'text-anchor="middle"', fs * 0.85); };
  const dimV = (y1, y2, x, label) => { line(x, y1, x, y2, sw * 0.8); for (const y of [y1, y2]) line(x - fs * 0.6, y, x + fs * 0.6, y, sw * 0.6); const my = Y((y1 + y2) / 2); g += `<text x="${r1(x - fs * 0.35)}" y="${r1(my)}" font-size="${r1(fs * 0.85)}" fill="#111" text-anchor="middle" transform="rotate(-90 ${r1(x - fs * 0.35)} ${r1(my)})">${esc(label)}</text>`; };
  const ox = cas + 60, x0 = ox + (oW - L.W) / 2;
  // стена и проём
  rect(ox - cas - 60, 0, oW + 2 * cas + 120, top - 40, 'fill="#f4f1ec" stroke-dasharray="8 6"', sw * 0.6);
  rect(ox, 0, oW, oH, 'fill="#fff"', sw * 1.2);
  if (cas) { rect(ox - cas + (oW - L.W) / 2 - L.frame, 0, cas, L.H + L.frame + cas, 'fill="#ece7dc"'); rect(x0 + L.W + L.frame, 0, cas, L.H + L.frame + cas, 'fill="#ece7dc"'); rect(x0 - L.frame - cas, L.H + L.frame, L.W + 2 * L.frame + 2 * cas, cas, 'fill="#ece7dc"'); }
  for (const l of L.leaves) {
    const lx = x0 + l.x0, w = l.x1 - l.x0;
    rect(lx + 2, 2, w - 4, L.H - 4, 'fill="#fff"', sw * 1.4);
    if (l.glass) rect(lx + l.glass.x0, l.glass.y0, l.glass.x1 - l.glass.x0, l.glass.y1 - l.glass.y0, 'fill="#e6eef0"', sw);
    if (l.hinge) { const hx = l.hinge === 'L' ? lx : lx + w, o2 = l.hinge === 'L' ? lx + w : lx; g += `<path d="M${r1(o2)} ${r1(Y(L.H))} L${r1(hx)} ${r1(Y(L.H / 2))} L${r1(o2)} ${r1(Y(0))}" fill="none" stroke="#111" stroke-width="${r1(sw * 0.6)}" stroke-dasharray="${r1(fs * 0.5)} ${r1(fs * 0.3)}"/>`; }
    if (l.slide) { const d = f.dSide === 'R' ? 1 : -1; line(lx + w / 2, L.H / 2, lx + w / 2 + d * w * 0.4, L.H / 2, sw * 1.6); text(lx + w / 2, L.H / 2 + fs, l.pocket ? 'в пенал' : 'по стене', 'text-anchor="middle"', fs * 0.75); }
    const hx = l.hinge === 'L' ? lx + w - 65 : l.hinge === 'R' ? lx + 65 : f.dSide === 'R' ? lx + 60 : lx + w - 60;
    line(hx, 1000, hx + (l.hinge === 'R' ? 1 : -1) * 120, 1000, sw * 2.4);
  }
  dimH(x0, x0 + L.W, -fs * 2.4, `${L.W} полотно`);
  dimH(ox, ox + oW, -fs * 4.6, `${oW} проём`);
  dimV(0, L.H, ox + oW + cas + fs * 2.2, `${L.H}`);
  dimV(0, oH, ox + oW + cas + fs * 4.4, `${oH} проём`);
  text(ox - cas - 60, top + fs * 0.5, `Вид спереди${f.qty > 1 ? ` · ${f.qty} шт.` : ''}`, 'font-weight="700"');
  // разрез стены сверху
  const cx = ox + oW + cas + gap, D = f.D;
  rect(cx, top - 40 - D - 400, 300, D, 'fill="#ddd"', sw);
  rect(cx + 300 + L.W + 2 * (L.frame + 15), top - 40 - D - 400, 300, D, 'fill="#ddd"', sw);
  rect(cx + 300 + 15, top - 40 - D - 400, L.frame, D, 'fill="#ece7dc"', sw);
  rect(cx + 300 + 15 + L.frame + L.W, top - 40 - D - 400, L.frame, D, 'fill="#ece7dc"', sw);
  rect(cx + 300 + 15 + L.frame, top - 40 - D - 400 + D - 42, L.W, 40, 'fill="#fff"', sw * 1.3);
  dimV(top - 40 - D - 400, top - 40 - 400, cx - fs * 1.6, `${D}`);
  text(cx, top - 40 - 400 + fs * 1.6, 'Разрез по стене (вид сверху)', 'font-weight="700"');
  const x1 = cx + 600 + L.W + 2 * (L.frame + 15) + fs * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="drw" viewBox="${r1(-fs * 2)} ${r1(-fs * 2)} ${r1(x1 + fs * 2)} ${r1(top + fs * 9)}" font-family="Manrope, Arial, sans-serif">${g}</svg>`;
}

// ── Лестница: план и развёртка марша ──
function stairDrawingSVG(f) {
  const L = stairLayout(f);
  const S = Math.max(L.len, L.depth + L.H, 1500);
  const fs = S / 46, sw = S / 700, gap = fs * 6;
  let g = '';
  const line = (x1, y1, x2, y2, w = sw, a = '') => { g += `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="#111" stroke-width="${r1(w)}" ${a}/>`; };
  const rectP = (x, y, w, h, a = '', wd = sw) => { g += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}"${/fill=/.test(a) ? '' : ' fill="none"'} stroke="#111" stroke-width="${r1(wd)}" ${a}/>`; };
  const text = (x, y, t, a = '', size = fs) => { g += `<text x="${r1(x)}" y="${r1(y)}" font-size="${r1(size)}" fill="#111" ${a}>${esc(t)}</text>`; };
  // план: стена сверху (z = 0), к зрителю — вниз
  const py = 0;
  line(-fs, py, L.len + fs, py, sw * 3);
  rectP(L.arrive.x0, py + L.arrive.z0, L.arrive.x1 - L.arrive.x0, L.arrive.z1 - L.arrive.z0, 'fill="#ece7dc" stroke-dasharray="8 6"', sw * 0.6);
  text((L.arrive.x0 + L.arrive.x1) / 2, py + (L.arrive.z0 + L.arrive.z1) / 2, '2 этаж', 'text-anchor="middle"', fs * 0.8);
  L.steps.forEach((s2, i) => { rectP(s2.x0, py + s2.z0, s2.x1 - s2.x0, s2.z1 - s2.z0, 'fill="#fff"', sw); text((s2.x0 + s2.x1) / 2, py + (s2.z0 + s2.z1) / 2 + fs * 0.3, `${i + 1}`, 'text-anchor="middle"', fs * 0.6); });
  for (const l of L.landings) { rectP(l.x0, py + l.z0, l.x1 - l.x0, l.z1 - l.z0, 'fill="#f6f2ea"', sw * 1.2); text((l.x0 + l.x1) / 2, py + (l.z0 + l.z1) / 2, 'площадка', 'text-anchor="middle"', fs * 0.7); }
  const dimP = (x1, x2, y, label) => { line(x1, y, x2, y, sw * 0.8); for (const x of [x1, x2]) line(x, y - fs * 0.6, x, y + fs * 0.6, sw * 0.6); text((x1 + x2) / 2, y - fs * 0.35, label, 'text-anchor="middle"', fs * 0.85); };
  dimP(0, L.len, py + L.depth + fs * 2.4, `${Math.round(L.len)}`);
  text(0, -fs * 1.5, `План · ${L.n} подъёмов по ${Math.round(L.rise)} мм, проступь ${L.going} мм, ширина ${f.W} мм`, 'font-weight="700"');
  // развёртка: профиль ступеней
  const oy = L.depth + gap + L.H + fs * 4, run = L.going;
  let x = 0;
  line(0, oy, (L.n - 1) * run + 1000, oy, sw * 1.4);
  for (let i = 0; i < L.n - 1; i++) {
    const y = oy - (i + 1) * L.rise;
    line(x, y + L.rise, x, y, sw * 1.2);
    line(x, y, x + run, y, sw * 2.2);
    x += run;
  }
  line(x, oy - (L.n - 1) * L.rise, x, oy - L.H, sw * 1.2);
  line(x, oy - L.H, x + 1000, oy - L.H, sw * 3);
  line(0, oy - L.rise + 900 * -1, x, oy - L.H - 900, sw, `stroke-dasharray="${r1(fs * 0.6)} ${r1(fs * 0.4)}"`);
  text(x * 0.35, oy - L.H * 0.35 - 900 - fs, 'ограждение 900', '', fs * 0.75);
  text(0, oy - L.H - fs * 2.2, 'Развёртка марша (подъёмы и проступи)', 'font-weight="700"');
  const vx = x + 1000 + fs * 2;
  line(vx, oy, vx, oy - L.H, sw * 0.8);
  text(vx + fs * 0.6, oy - L.H / 2, `${f.H}`, '', fs * 0.9);
  const W = Math.max(L.len + fs * 4, vx + fs * 4), Hh = oy + fs * 3;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="drw" viewBox="${r1(-fs * 3)} ${r1(-fs * 4)} ${r1(W + fs * 3)} ${r1(Hh + fs * 4)}" font-family="Manrope, Arial, sans-serif">${g}</svg>`;
}
