// Конструкторская документация в стиле мебельных САПР (как в «Базис-Мебельщике»):
// листы А4 с рамкой и основной надписью по ГОСТ 2.104, сборочные чертежи модулей,
// чертежи деталей с присадкой и кромкой, ведомости, карты раскроя.
// Каждый лист — SVG 297×210 мм. Из них собирается PDF (pdf.js) и превью в приложении.
import { COMPANY, EDGES, MODULE_TYPES, HINGES, RUNNERS, LIFTS, HANDLES, DECORS } from './config.js';
import { find, wallsFor, hingesFor, sockets } from './model.js';
import { blocks, cutList, nest, purchase, checks } from './production.js';
import { elevationSVG, planSVG, wallKeys } from './drawings.js';
import { furnCutList, furnPurchase, furnChecks, furnText } from './furniture.js';
import { furnDrawingSVG } from './furndraw.js';

const FONT = `font-family="ISOCPEUR, 'GOST type B', 'GOST 2.304', 'Arial Narrow', Arial, sans-serif" font-style="italic"`;
const INK = '#111';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n1 = v => Math.round(v * 10) / 10;
const f2 = v => (Math.round(v * 100) / 100).toString().replace('.', ',');

// ── примитивы (единицы — мм листа) ─────────────────────────
const L = (x1, y1, x2, y2, w = 0.25, a = '') => `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${INK}" stroke-width="${w}" ${a}/>`;
const R = (x, y, w, h, sw = 0.25, a = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0, w))}" height="${n1(Math.max(0, h))}"${/fill=/.test(a) ? '' : ' fill="none"'} stroke="${INK}" stroke-width="${sw}" ${a}/>`;
const T = (x, y, t, fs = 2.5, a = '') => `<text x="${n1(x)}" y="${n1(y)}" font-size="${fs}" fill="${INK}" ${a}>${esc(t)}</text>`;
const C = (x, y, r, sw = 0.2, a = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(Math.max(0.35, r))}"${/fill=/.test(a) ? '' : ' fill="none"'} stroke="${INK}" stroke-width="${sw}" ${a}/>`;
const clip = (t, w, fs) => { t = String(t ?? ''); const max = Math.max(2, Math.floor(w / (fs * 0.47))); return t.length > max ? t.slice(0, max - 1) + '…' : t; };

// размер: горизонтальный или вертикальный, стрелки-засечки как в мебельных чертежах
function dimH(x1, x2, y, yFrom, label, fs = 2.5) {
  if (Math.abs(x2 - x1) < 0.5) return '';
  let o = L(x1, yFrom, x1, y + (y > yFrom ? 1 : -1), 0.13) + L(x2, yFrom, x2, y + (y > yFrom ? 1 : -1), 0.13) + L(x1, y, x2, y, 0.18);
  for (const x of [x1, x2]) o += L(x - 0.9, y + 0.9, x + 0.9, y - 0.9, 0.35);
  const w = String(label).length * fs * 0.5;
  o += Math.abs(x2 - x1) > w + 1 ? T((x1 + x2) / 2, y - 0.8, label, fs, 'text-anchor="middle"') : T(Math.max(x1, x2) + 1.2, y - 0.6, label, fs * 0.9);
  return o;
}
function dimV(y1, y2, x, xFrom, label, fs = 2.5) {
  if (Math.abs(y2 - y1) < 0.5) return '';
  let o = L(xFrom, y1, x + (x > xFrom ? 1 : -1), y1, 0.13) + L(xFrom, y2, x + (x > xFrom ? 1 : -1), y2, 0.13) + L(x, y1, x, y2, 0.18);
  for (const y of [y1, y2]) o += L(x - 0.9, y + 0.9, x + 0.9, y - 0.9, 0.35);
  const w = String(label).length * fs * 0.5, my = (y1 + y2) / 2;
  o += Math.abs(y2 - y1) > w + 1 ? T(x - 0.8, my, label, fs, `text-anchor="middle" transform="rotate(-90 ${n1(x - 0.8)} ${n1(my)})"`) : T(x - 1, Math.max(y1, y2) + fs + 0.3, label, fs * 0.9, 'text-anchor="middle"');
  return o;
}
// выноска с номером позиции
function balloon(x, y, tx, ty, num) {
  return L(x, y, tx, ty, 0.15) + `<circle cx="${n1(x)}" cy="${n1(y)}" r="0.5" fill="${INK}"/>` +
    `<circle cx="${n1(tx)}" cy="${n1(ty)}" r="3" fill="#fff" stroke="${INK}" stroke-width="0.25"/>` + T(tx, ty + 1.1, num, 3, 'text-anchor="middle"');
}
// таблица: cols [{t, w, a}] ; rows — массив массивов строк; возвращает { svg, h }
function table(x, y, cols, rows, o = {}) {
  const rh = o.rh || 5, fs = o.fs || 2.5, hh = o.hh || 7;
  const W = cols.reduce((a, c) => a + c.w, 0);
  let g = R(x, y, W, hh + rows.length * rh, 0.5) + L(x, y + hh, x + W, y + hh, 0.5);
  let cx = x;
  cols.forEach((c, i) => {
    if (i) g += L(cx, y, cx, y + hh + rows.length * rh, 0.35);
    g += T(cx + c.w / 2, y + hh / 2 + fs * 0.35, clip(c.t, c.w - 1, fs), fs, 'text-anchor="middle"');
    cx += c.w;
  });
  rows.forEach((r, ri) => {
    const ry = y + hh + ri * rh;
    if (ri) g += L(x, ry, x + W, ry, r.bold ? 0.35 : 0.13);
    let cx2 = x;
    cols.forEach((c, i) => {
      const v = r[i];
      if (v && typeof v === 'object' && v.svg) g += v.svg(cx2, ry, c.w, rh);
      else if (r.span && i === 0) g += T(cx2 + 1.2, ry + rh / 2 + fs * 0.35, clip(v, W - 2, fs), fs, 'font-weight="700"');
      else if (!r.span) {
        const a = c.a || 'start';
        const tx = a === 'end' ? cx2 + c.w - 1 : a === 'middle' ? cx2 + c.w / 2 : cx2 + 1;
        g += T(tx, ry + rh / 2 + fs * 0.35, clip(v, c.w - 1.5, fs), fs, `text-anchor="${a}"`);
      }
      cx2 += c.w;
    });
  });
  return { svg: g, h: hh + rows.length * rh };
}
// пиктограмма кромки: прямоугольник детали, толстая сторона — основная кромка, пунктир — 0,4 мм
function edgePic(edges) {
  return {
    svg: (x, y, w, h) => {
      const pw = Math.min(w - 3, 10), ph = Math.min(h - 1.6, 3.2), px = x + (w - pw) / 2, py = y + (h - ph) / 2;
      let o = R(px, py, pw, ph, 0.13);
      const seg = [[px, py + ph, px + pw, py + ph], [px, py, px + pw, py], [px, py, px, py + ph], [px + pw, py, px + pw, py + ph]];
      edges.forEach((e, i) => { if (e) o += L(...seg[i], e === 'M' ? 0.8 : 0.3, e === 'T' ? 'stroke-dasharray="0.8 0.5"' : ''); });
      return o;
    },
  };
}

// ── рамка и основная надпись (ГОСТ 2.104) ───────────────────
// form 1 — 185×55 (первый лист), form 2a — 185×15 (последующие)
function stamp(info, form) {
  const x = 107;
  let g = R(20, 5, 272, 200, 0.6); // рамка: поле подшивки 20 мм слева, остальное 5 мм
  const org = info.org || 'Кухонная мастерская';
  if (form === 1) {
    const y = 150;
    g += R(x, y, 185, 55, 0.6);
    // левая часть: 11 строк по 5 мм
    for (let i = 1; i < 11; i++) g += L(x, y + i * 5, x + 65, y + i * 5, i === 5 ? 0.6 : 0.18);
    for (const dx of [7, 17, 40, 55]) g += L(x + dx, y, x + dx, y + 25, 0.6) + (dx === 17 || dx === 40 || dx === 55 ? L(x + dx, y + 25, x + dx, y + 55, dx === 17 ? 0 : 0.6) : '');
    g += L(x + 17, y + 25, x + 17, y + 55, 0.18);
    g += L(x + 65, y, x + 65, y + 55, 0.6);
    const capY = y + 24;
    [['Изм.', 0, 7], ['Лист', 7, 10], ['№ докум.', 17, 23], ['Подп.', 40, 15], ['Дата', 55, 10]].forEach(([t, dx, w]) => { g += T(x + dx + w / 2, capY, t, 2.2, 'text-anchor="middle"'); });
    const roles = ['Разраб.', 'Пров.', 'Т.контр.', '', 'Н.контр.', 'Утв.'];
    roles.forEach((t, i) => { if (t) g += T(x + 1, y + 29 + i * 5, t, 2.2); });
    g += T(x + 18, y + 29, clip(info.author || 'Дизайнер', 22, 2.2), 2.2) + T(x + 56, y + 29, info.dateShort, 1.9);
    // правая часть
    g += L(x + 65, y + 15, x + 185, y + 15, 0.6);
    g += T(x + 125, y + 10, info.code, 5, 'text-anchor="middle"');
    g += L(x + 135, y + 15, x + 135, y + 55, 0.6);
    g += T(x + 100, y + 24, clip(info.title, 68, 3.5), 3.5, 'text-anchor="middle"');
    if (info.sub) g += T(x + 100, y + 30, clip(info.sub, 68, 2.5), 2.5, 'text-anchor="middle"');
    g += L(x + 65, y + 40, x + 135, y + 40, 0.6);
    g += T(x + 100, y + 46.5, clip(info.material || '', 68, 2.5), 2.5, 'text-anchor="middle"');
    // Лит. / Масса / Масштаб
    g += L(x + 135, y + 20, x + 185, y + 20, 0.6) + L(x + 135, y + 35, x + 185, y + 35, 0.6) + L(x + 135, y + 40, x + 185, y + 40, 0.6);
    for (const dx of [5, 10]) g += L(x + 135 + dx, y + 20, x + 135 + dx, y + 35, 0.18);
    g += L(x + 150, y + 15, x + 150, y + 35, 0.6) + L(x + 167, y + 15, x + 167, y + 35, 0.6);
    g += T(x + 142.5, y + 18.6, 'Лит.', 2.2, 'text-anchor="middle"') + T(x + 158.5, y + 18.6, 'Масса', 2.2, 'text-anchor="middle"') + T(x + 176, y + 18.6, 'Масштаб', 2.2, 'text-anchor="middle"');
    g += T(x + 176, y + 29, info.scale || '—', 3, 'text-anchor="middle"');
    g += L(x + 155, y + 35, x + 155, y + 40, 0.6);
    g += T(x + 136, y + 38.8, `Лист ${info.n}`, 2.2) + T(x + 156, y + 38.8, `Листов ${info.total}`, 2.2);
    g += T(x + 160, y + 48.6, clip(org, 48, 3), 3, 'text-anchor="middle"');
  } else {
    const y = 190;
    g += R(x, y, 185, 15, 0.6);
    for (let i = 1; i < 3; i++) g += L(x, y + i * 5, x + 65, y + i * 5, i === 2 ? 0.6 : 0.18);
    for (const dx of [7, 17, 40, 55, 65, 175]) g += L(x + dx, y, x + dx, y + 15, 0.6);
    [['Изм.', 0, 7], ['Лист', 7, 10], ['№ докум.', 17, 23], ['Подп.', 40, 15], ['Дата', 55, 10]].forEach(([t, dx, w]) => { g += T(x + dx + w / 2, y + 13.8, t, 2.2, 'text-anchor="middle"'); });
    g += T(x + 120, y + 7, info.code, 4.2, 'text-anchor="middle"');
    g += T(x + 120, y + 12.6, clip(info.title, 105, 2.6), 2.6, 'text-anchor="middle"');
    g += L(x + 175, y + 7, x + 185, y + 7, 0.6) + T(x + 180, y + 5, 'Лист', 2.2, 'text-anchor="middle"') + T(x + 180, y + 12.5, info.n, 3.5, 'text-anchor="middle"');
    if (info.scale) g += T(x + 64, y - 1.5, `М ${info.scale}`, 2.5, 'text-anchor="end"');
  }
  // дополнительная графа: формат
  g += T(292, 208.3, 'Формат A4', 2.2, 'text-anchor="end"');
  return g;
}
function sheet(content, info, form = 2) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 210" width="297mm" height="210mm" ${FONT}><rect width="297" height="210" fill="#fff"/>${content}${stamp(info, form)}</svg>`;
}
// вписать готовый SVG (план, развёртку, картинку) в прямоугольник листа
function embed(svgStr, x, y, w, h) {
  return svgStr.replace(/^<svg[^>]*?(viewBox="[^"]+")[^>]*>/, (m, vb) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" ${vb} preserveAspectRatio="xMidYMid meet">`);
}
const scaleName = k => {
  const std = [1, 2, 2.5, 4, 5, 10, 15, 20, 25, 40, 50, 75, 100];
  const need = 1 / k;
  const v = std.find(x => x >= need - 0.01) || Math.ceil(need);
  return { k: 1 / v, name: `1:${v}` };
};

// ── сборочный чертёж модуля ─────────────────────────────────
function moduleSheet(s, b, cl, info, t) {
  const parts = cl.parts.filter(p => p.uses[b.code]);
  const find1 = (role, L, W, nameHas) => parts.find(p => p.role === role && (L == null || Math.abs(p.L - L) < 1) && (W == null || Math.abs(p.W - W) < 1) && (!nameHas || p.name.includes(nameHas)));
  const items = [...b.boxes.map(x => ({ y: x.y, h: x.h })), ...b.fronts.map(f => ({ y: f.y, h: f.h })), ...b.apps.filter(a => a.h).map(a => ({ y: a.y, h: a.h })), ...(b.shelvesOpen ? [{ y: b.shelvesOpen.y, h: b.shelvesOpen.h }] : [])];
  const y0 = Math.min(...items.map(i => i.y)), y1 = Math.max(...items.map(i => i.y + i.h));
  const D = Math.max(...b.boxes.map(x => x.d), 300);
  const W = b.w;
  // три вида: фасады, каркас, сечение. Область 22..196 × 14..186
  const AW = 196 - 40 - 2 * 14 - 10, AH = 150;
  const sc = scaleName(Math.min(AW / (2 * W + D), AH / (y1 - y0)));
  const k = sc.k;
  const top = 22 + (AH - (y1 - y0) * k) / 2;
  const Y = y => top + (y1 - y) * k;
  const xA = 40, xB = xA + W * k + 14, xC = xB + W * k + 14;
  let g = '';
  const cap = (x, w, t1) => T(x + w / 2, 14, t1, 3, 'text-anchor="middle" text-decoration="underline"');
  g += cap(xA, W * k, 'Вид спереди') + cap(xB, W * k, 'Каркас (без фасадов)') + cap(xC, D * k, 'Разрез сбоку');

  // A: вид спереди с фасадами
  for (const x of b.boxes) g += R(xA, Y(x.y + x.h), W * k, x.h * k, 0.18, 'stroke-dasharray="1.2 0.8"');
  for (const fr of b.fronts) {
    const fx = xA + (fr.x + 1.5) * k, fy = Y(fr.y + fr.h - 1.5), fw = (fr.w - 3) * k, fh = (fr.h - 3) * k;
    g += R(fx, fy, fw, fh, 0.5, fr.kind.startsWith('glass') ? 'fill="#eef3f5"' : '');
    if (fr.kind === 'door' || fr.kind === 'glass') {
      const hx = fr.hinge === 'end' ? fx + fw : fx, ox = fr.hinge === 'end' ? fx : fx + fw;
      g += `<polyline points="${n1(ox)},${n1(fy)} ${n1(hx)},${n1(fy + fh / 2)} ${n1(ox)},${n1(fy + fh)}" fill="none" stroke="${INK}" stroke-width="0.15" stroke-dasharray="1.5 0.8"/>`;
    }
    if (fr.kind === 'lift' || fr.kind === 'glass-lift') g += `<polyline points="${n1(fx)},${n1(fy + fh)} ${n1(fx + fw / 2)},${n1(fy)} ${n1(fx + fw)},${n1(fy + fh)}" fill="none" stroke="${INK}" stroke-width="0.15" stroke-dasharray="1.5 0.8"/>`;
    if (fr.kind === 'dw') g += T(fx + fw / 2, fy + fh / 2, fr.label || '', 2.5, 'text-anchor="middle"');
  }
  for (const a of b.apps) if (a.h && ['oven', 'micro', 'fridgeIn'].includes(a.kind)) {
    g += R(xA + (a.x + 4) * k, Y(a.y + a.h - 4), (a.w - 8) * k, (a.h - 8) * k, 0.3, 'fill="#f1f1f1"');
    g += T(xA + W * k / 2, Y(a.y + a.h / 2), { oven: 'Духовой шкаф', micro: 'СВЧ', fridgeIn: 'Встр. холодильник' }[a.kind], 2.2, 'text-anchor="middle"');
  }
  // размеры фасадов справа от вида A (цепочка)
  const fy = [...new Set(b.fronts.flatMap(f => [f.y, f.y + f.h]))].sort((a, c) => a - c);
  for (let i = 1; i < fy.length; i++) g += dimV(Y(fy[i]), Y(fy[i - 1]), xA - 6, xA - 0.5, Math.round(fy[i] - fy[i - 1] - 3));
  g += dimH(xA, xA + W * k, Y(y0) + 7, Y(y0) + 0.5, W);

  // B: каркас с позициями
  let bi = 0;
  const balloons = [];
  const pos = (p, px, py) => { if (p) balloons.push({ n: p.n, px, py }); };
  for (const x of b.boxes) {
    const bx = xB, by = Y(x.y + x.h), bw = x.w * k, bh = x.h * k, tk = Math.max(0.6, t * k);
    g += R(bx, by, bw, bh, 0.5);
    if (x.kind === 'radius') { g += `<path d="M${n1(bx + tk)} ${n1(by)} v${n1(bh)}" stroke="${INK}" stroke-width="0.3"/>`; pos(find1('side', x.h, x.d), bx + tk / 2, by + bh / 2); continue; }
    g += R(bx, by, tk, bh, 0.3, 'fill="#e9e9e9"') + R(bx + bw - tk, by, tk, bh, 0.3, 'fill="#e9e9e9"');
    g += R(bx + tk, by + bh - tk, bw - 2 * tk, tk, 0.3, 'fill="#e9e9e9"');
    const sideL = find1('side', x.h, x.d, 'лев') || find1('side', x.h, x.d), sideR = find1('side', x.h, x.d, 'прав') || sideL;
    pos(sideL, bx + tk / 2, by + bh * 0.62);
    if (sideR && sideR !== sideL) pos(sideR, bx + bw - tk / 2, by + bh * 0.62);
    pos(find1('bottom', x.w - 2 * t, x.d), bx + bw * 0.35, by + bh - tk / 2);
    if (x.zone === 'low') {
      g += R(bx + tk, by, bw - 2 * tk, tk, 0.3, 'fill="#e9e9e9"');
      pos(find1('rail', x.w - 2 * t, 100), bx + bw * 0.4, by + tk / 2);
    } else {
      g += R(bx + tk, by, bw - 2 * tk, tk, 0.3, 'fill="#e9e9e9"');
      pos(find1('top', x.w - 2 * t, x.d), bx + bw * 0.4, by + tk / 2);
    }
    const nAll = (x.fixed || 0) + (x.shelves || 0);
    for (let i = 1; i <= nAll; i++) {
      const sy = by + bh - (t + (i * (x.h - 2 * t)) / (nAll + 1)) * k;
      const fixed = i <= (x.fixed || 0);
      g += R(bx + tk, sy - tk / 2, bw - 2 * tk, tk, 0.25, fixed ? 'fill="#e9e9e9"' : 'stroke-dasharray="1 0.6"');
      if (i === 1 || (fixed && i === 1)) pos(find1(fixed ? 'shelfFixed' : 'shelf', x.w - 2 * t, x.d - 20), bx + bw * 0.6, sy);
      if (!fixed && i === (x.fixed || 0) + 1) pos(find1('shelf', x.w - 2 * t, x.d - 20), bx + bw * 0.6, sy);
    }
    pos(find1('back'), bx + bw * 0.78, by + bh * 0.3);
    bi++;
  }
  // открытые полки
  if (b.shelvesOpen) {
    const o = b.shelvesOpen, ys = [o.y + 120, o.y + o.h * 0.45, o.y + o.h * 0.8];
    const tk = Math.max(0.8, 32 * k);
    for (const yy of ys) {
      g += R(xA, Y(yy) - tk / 2, W * k, tk, 0.4, 'fill="#e9e9e9"') + R(xB, Y(yy) - tk / 2, W * k, tk, 0.4, 'fill="#e9e9e9"');
      g += R(xC, Y(yy) - tk / 2, Math.min(280, D) * k, tk, 0.4, 'fill="#e9e9e9"');
    }
    pos(parts.find(p => p.role === 'shelfOpen'), xB + W * k * 0.7, Y(ys[1]));
    g += T(xA + W * k / 2, Y(ys[2]) - 3, 'открытые полки', 2.2, 'text-anchor="middle"');
  }
  // ножки и цоколь
  if (b.boxes.some(x => x.zone === 'low' || x.zone === 'tall')) {
    const P = Math.min(...b.boxes.map(x => x.y));
    for (const lx of [40, W - 40]) g += L(xB + lx * k, Y(P), xB + lx * k, Y(0), 0.5);
    g += L(xB - 3, Y(0), xB + W * k + 3, Y(0), 0.35);
  }
  // выноски: справа и слева от каркаса, без пересечений
  const uniq = [];
  for (const q of balloons) if (!uniq.some(u => u.n === q.n)) uniq.push(q);
  const leftB = uniq.filter(q => q.px < xB + (W * k) / 2).sort((a, c) => a.py - c.py);
  const rightB = uniq.filter(q => q.px >= xB + (W * k) / 2).sort((a, c) => a.py - c.py);
  const place = (list, tx) => { let last = -99; for (const q of list) { const ty = Math.max(q.py, last + 7); last = ty; g += balloon(q.px, q.py, tx, ty, q.n); } };
  place(leftB, xB - 7);
  place(rightB, xB + W * k + 7);
  // общие размеры каркаса
  for (const x of b.boxes) g += dimV(Y(x.y + x.h), Y(x.y), xA - 15, xA - 6.5, Math.round(x.h));
  if (b.boxes.length && Math.min(...b.boxes.map(x => x.y)) > 0) {
    const P = Math.min(...b.boxes.map(x => x.y));
    g += dimV(Y(P), Y(0), xA - 15, xA - 6.5, P);
  }
  g += dimH(xB, xB + W * k, Y(y0) + 7, Y(y0) + 0.5, W);
  g += dimH(xB + t * k, xB + (W - t) * k, Y(y0) + 13, Y(y0) + 7.5, W - 2 * t);

  // C: разрез сбоку
  for (const x of b.boxes) {
    const cx = xC, cy = Y(x.y + x.h), cw = x.d * k, ch = x.h * k, tk = Math.max(0.6, t * k);
    g += R(cx, cy, cw, ch, 0.5, 'fill="#f3f3f3"');
    g += L(cx + cw + 0.4, cy, cx + cw + 0.4, cy + ch, 0.6); // задняя стенка
    const nAll = (x.fixed || 0) + (x.shelves || 0);
    for (let i = 1; i <= nAll; i++) {
      const sy = cy + ch - (t + (i * (x.h - 2 * t)) / (nAll + 1)) * k;
      g += R(cx + 20 * k, sy - tk / 2, (x.d - 20) * k, tk, 0.25, 'fill="#fff"');
    }
    g += R(cx, cy + ch - tk, cw, tk, 0.25, 'fill="#fff"');
    if (x.zone !== 'low') g += R(cx, cy, cw, tk, 0.25, 'fill="#fff"');
    else { g += R(cx, cy, 100 * k, tk, 0.25, 'fill="#fff"') + R(cx + cw - 100 * k, cy, 100 * k, tk, 0.25, 'fill="#fff"'); }
    g += dimH(cx, cx + cw, cy - 3, cy - 0.5, x.d);
  }
  // фасады в разрезе (толщина 18) — слева
  for (const fr of b.fronts) g += R(xC - 18 * k - 0.4, Y(fr.y + fr.h - 1.5), Math.max(0.8, 18 * k), (fr.h - 3) * k, 0.3, 'fill="#ddd"');
  g += dimV(Y(y1), Y(y0), xC + D * k + 7, xC + D * k + 1, Math.round(y1 - y0));

  // таблица деталей модуля справа
  const rows = parts.map(p => [p.n, p.name + (p.note ? ` (${p.note})` : ''), `${p.L}×${p.W}`, p.uses[b.code], edgePic(p.edges)]);
  const tb = table(200, 9, [{ t: 'Поз.', w: 8, a: 'middle' }, { t: 'Наименование', w: 37 }, { t: 'Размер', w: 20, a: 'middle' }, { t: 'Кол.', w: 8, a: 'middle' }, { t: 'Кромка', w: 13 }], rows.slice(0, 26), { rh: 4.6, fs: 2.3 });
  g += tb.svg;
  // фурнитура модуля
  const doors = b.fronts.filter(f => f.kind === 'door' || f.kind === 'glass');
  const hinges = doors.reduce((a, f) => a + hingesFor(f.h), 0);
  const drawers = b.fronts.filter(f => f.kind === 'drawer').length;
  const lifts = b.fronts.filter(f => f.kind === 'lift' || f.kind === 'glass-lift').length;
  const hw = [];
  if (hinges) hw.push(`Петля ${find(HINGES, s.hw.hinge).name} — ${hinges} шт.`);
  if (drawers) hw.push(`Направляющие ${find(RUNNERS, s.hw.runner).name} — ${drawers} компл.`);
  if (lifts) hw.push(`${find(LIFTS, s.hw.lift).name} — ${lifts} компл.`);
  const hcount = b.fronts.filter(f => !['glass', 'glass-lift', 'dw', 'panel'].includes(f.kind)).length;
  const hd = find(HANDLES, s.hw.handle);
  if (hcount && !hd.perMeter) hw.push(`${hd.name}${hd.sizes.length ? ' ' + s.hw.handleSize : ''} — ${hcount} шт.`);
  if (b.boxes.some(x => x.zone === 'low' || x.zone === 'tall')) hw.push('Опора регулируемая 100 — 4 шт.');
  if (b.boxes.some(x => x.zone === 'up' || x.zone === 'mezz')) hw.push(`Навес регулируемый — ${b.boxes.filter(x => x.zone === 'up' || x.zone === 'mezz').length * 2} шт.`);
  if (b.shelvesOpen) hw.push(`Крепёж скрытый для полок — ${b.shelvesOpen.n} компл.`);
  const hy = 9 + tb.h + 5;
  g += T(200, hy, 'Фурнитура модуля:', 2.6, 'font-weight="700"');
  hw.forEach((h, i) => { g += T(200, hy + 4.5 + i * 4, '— ' + clip(h, 84, 2.4), 2.4); });
  // технические требования
  const ty = Math.min(186 - 18, hy + 6 + hw.length * 4 + 4);
  const req = ['1. Зазоры между фасадами 3 мм, по периметру 1,5 мм.', `2. Корпус ЛДСП ${t} мм, задняя стенка — по спецификации.`, '3. Присадка — по чертежам деталей, система 32.', '4. * Размеры для справок.'];
  g += T(200, ty, 'Технические требования', 2.6, 'font-weight="700"');
  req.forEach((r, i) => { g += T(200, ty + 4.3 + i * 3.8, r, 2.2); });
  return sheet(g, { ...info, code: `${info.proj}.${b.code} СБ`, title: `${b.name} ${b.code} · ${W} мм. Сборочный чертёж`, scale: sc.name }, 2);
}

// ── чертёж детали (ячейка) ─────────────────────────────────
function partCell(p, mat, x0, y0, cw, ch, grain) {
  let g = R(x0, y0, cw, ch, 0.25);
  g += T(x0 + 1.5, y0 + 4.5, `Поз. ${p.n}`, 3.4, 'font-weight="700"');
  g += T(x0 + 17, y0 + 4.5, clip(`${p.name}${p.note ? ' (' + p.note + ')' : ''}`, cw - 34, 3), 3);
  g += T(x0 + cw - 1.5, y0 + 4.5, `${p.qty} шт.`, 3, 'text-anchor="end" font-weight="700"');
  g += T(x0 + 1.5, y0 + 8.6, clip(`${mat.name} · ${p.codes}`, cw - 3, 2.2), 2.2);
  g += L(x0, y0 + 10, x0 + cw, y0 + 10, 0.25);
  // область чертежа
  const holesT = groupHoles(p.drill);
  const tabH = Math.min(4, holesT.length) * 3.4 + (holesT.length ? 2 : 0);
  const ax = x0 + 14, ay = y0 + 18, aw = cw - 24, ah = ch - 10 - 8 - 14 - tabH;
  const sc = scaleName(Math.min(aw / p.L, ah / p.W));
  const k = sc.k;
  const pw = p.L * k, ph = p.W * k;
  const px = ax + (aw - pw) / 2, py = ay + (ah - ph) / 2;
  // контур; Д1 — снизу (y=0), Д2 — сверху, Ш1 — слева, Ш2 — справа
  const X = v => px + v * k, Yp = v => py + ph - v * k;
  g += R(px, py, pw, ph, 0.5, 'fill="#fafafa"');
  const segs = [[px, py + ph, px + pw, py + ph, 0, -1], [px, py, px + pw, py, 0, 1], [px, py, px, py + ph, 1, 0], [px + pw, py, px + pw, py + ph, -1, 0]];
  const labels = ['Д1', 'Д2', 'Ш1', 'Ш2'];
  p.edges.forEach((e, i) => {
    if (!e) return;
    const [x1, y1, x2, y2, dx, dy] = segs[i];
    const o = 0.7;
    g += L(x1 + dx * o + (dx ? 0 : 0.7), y1 + dy * o + (dy ? 0 : 0.7), x2 + dx * o - (dx ? 0 : 0.7), y2 + dy * o - (dy ? 0 : 0.7), e === 'M' ? 0.7 : 0.25, e === 'T' ? 'stroke-dasharray="1 0.6"' : '');
  });
  // подписи сторон
  g += T(px + pw / 2, py + ph + 3.2, '', 2);
  g += T(px - 1.2, py + ph + 2.6, labels[0], 1.9, 'text-anchor="end"');
  // отверстия
  for (const h of p.drill) {
    if (h.e) {
      const ex = h.e === 'Ш1' ? px : px + pw, dir = h.e === 'Ш1' ? 1 : -1, hy = Yp(h.y), len = Math.max(1.5, h.z * k);
      g += L(ex, hy - Math.max(0.35, h.d * k / 2), ex + dir * len, hy - Math.max(0.35, h.d * k / 2), 0.2, 'stroke-dasharray="0.6 0.4"') + L(ex, hy + Math.max(0.35, h.d * k / 2), ex + dir * len, hy + Math.max(0.35, h.d * k / 2), 0.2, 'stroke-dasharray="0.6 0.4"');
    } else {
      const r = (h.d * k) / 2;
      g += C(X(h.x), Yp(h.y), r, h.z ? 0.2 : 0.3, h.z ? '' : 'fill="#ccc"');
      if (h.d >= 30) g += L(X(h.x) - r - 0.6, Yp(h.y), X(h.x) + r + 0.6, Yp(h.y), 0.1) + L(X(h.x), Yp(h.y) - r - 0.6, X(h.x), Yp(h.y) + r + 0.6, 0.1);
    }
  }
  // координаты отверстий: по X над деталью, по Y справа (ординатные размеры от угла Д1/Ш1)
  const xs = [...new Set(p.drill.filter(h => !h.e).map(h => Math.round(h.x)))].sort((a, c) => a - c);
  const ys = [...new Set(p.drill.map(h => Math.round(h.y)))].sort((a, c) => a - c);
  if (xs.length && xs.length <= 16) {
    let last = -99;
    for (const v of xs) { const tx = X(v); if (tx - last < 2.2) continue; last = tx; g += L(tx, py - 0.5, tx, py - 1.6, 0.13) + T(tx + 0.7, py - 2, v, 1.9, `transform="rotate(-90 ${n1(tx + 0.7)} ${n1(py - 2)})"`); }
  }
  if (ys.length && ys.length <= 12) {
    let last = 999;
    for (const v of ys) { const ty = Yp(v); if (last - ty < 2.2) continue; last = ty; g += L(px + pw + 0.5, ty, px + pw + 1.6, ty, 0.13) + T(px + pw + 2, ty + 0.7, v, 1.9); }
  }
  // габаритные размеры
  g += dimH(px, px + pw, py + ph + 5, py + ph + 0.6, p.L, 2.5);
  g += dimV(py, py + ph, px - 6, px - 0.6, p.W, 2.5);
  if (grain) g += `<path d="M${n1(x0 + cw - 14)} ${n1(y0 + 13)} h10 m-1.6 -1 l1.6 1 l-1.6 1" fill="none" stroke="${INK}" stroke-width="0.25"/>` + T(x0 + cw - 15, y0 + 14, 'текст.', 1.9, 'text-anchor="end"');
  g += T(x0 + 1.5, y0 + 14, `М ${sc.name}`, 2.2);
  // таблица отверстий
  holesT.slice(0, 4).forEach((r, i) => { g += T(x0 + 1.5, y0 + ch - tabH + 3 + i * 3.4, r, 2.2); });
  if (holesT.length > 4) g += T(x0 + cw - 1.5, y0 + ch - 1.5, `ещё ${holesT.length - 4}…`, 2, 'text-anchor="end"');
  return g;
}
function groupHoles(drill) {
  const m = new Map();
  for (const h of drill) {
    const key = `${h.d}|${h.z}|${h.e || 'A'}`;
    m.set(key, (m.get(key) || 0) + 1);
  }
  return [...m].map(([k, n]) => {
    const [d, z, e] = k.split('|');
    const kind = +d === 35 ? 'чашка петли' : +d === 8 ? 'шкант петли' : e !== 'A' ? 'конфирмат, торец ' + e : +z === 0 ? (+d === 7 ? 'конфирмат, насквозь' : 'под ручку, насквозь') : 'полкодержатель / планка';
    return `Ø${d}${+z ? '×' + z : ' скв.'} — ${n} шт. · ${kind}`;
  });
}

// ── карта раскроя ───────────────────────────────────────────
function cutSheet(g0, nres, sh, idx, parts, info, t) {
  const SL = nres.sheetL, SW = nres.sheetW, trim = nres.trim;
  const k = 196 / SL;
  const x0 = 30, y0 = 26;
  let g = T(24, 12, `Карта раскроя № ${idx + 1} из ${nres.sheets.length}`, 4, 'font-weight="700"');
  g += T(24, 18, clip(`${g0.name} · лист ${SL}×${SW}${t ? '×' + t : ''} · деталей ${sh.placed.length} · загрузка ${Math.round(sh.use * 100)}% · отход ${f2((SL * SW) / 1e6 - sh.area)} м²`, 260, 2.8), 2.8);
  g += `<defs><pattern id="w${idx}" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="1" y1="0" x2="1" y2="2" stroke="#888" stroke-width="0.3"/></pattern></defs>`;
  g += R(x0, y0, SL * k, SW * k, 0.6, `fill="url(#w${idx})"`);
  const byN = new Map(parts.map(p => [p.n, p]));
  for (const q of sh.placed) {
    const x = x0 + (trim + q.x) * k, y = y0 + (trim + q.y) * k, w = q.L * k, h = q.W * k;
    g += R(x, y, w, h, 0.35, 'fill="#fff"');
    const p = byN.get(q.n);
    if (p) {
      // кромки: Д — вдоль длины детали; при повороте длина детали идёт поперёк листа
      const segs = q.rot ? [[x, y, x, y + h], [x + w, y, x + w, y + h], [x, y, x + w, y], [x, y + h, x + w, y + h]] : [[x, y + h, x + w, y + h], [x, y, x + w, y], [x, y, x, y + h], [x + w, y, x + w, y + h]];
      p.edges.forEach((e, i) => { if (!e) return; const [a, b2, c, d] = segs[i]; const cx = (a + c) / 2 - x - w / 2, cy = (b2 + d) / 2 - y - h / 2; const s2 = 0.55; g += L(a - Math.sign(cx) * s2, b2 - Math.sign(cy) * s2, c - Math.sign(cx) * s2, d - Math.sign(cy) * s2, e === 'M' ? 0.55 : 0.2, e === 'T' ? 'stroke-dasharray="0.8 0.5"' : ''); });
    }
    if (w > 9 && h > 5) g += T(x + w / 2, y + h / 2 + (h > 9 ? -0.4 : 1), q.n, h > 9 ? 3.2 : 2.6, 'text-anchor="middle" font-weight="700"');
    if (w > 14 && h > 9) g += T(x + w / 2, y + h / 2 + 3.2, `${p ? p.L + '×' + p.W : q.L + '×' + q.W}`, 2, 'text-anchor="middle"');
  }
  g += dimH(x0, x0 + SL * k, y0 - 2.5, y0 - 0.4, SL);
  g += dimV(y0, y0 + SW * k, x0 - 2.5, x0 - 0.4, SW);
  g += T(x0, y0 + SW * k + 5, `Пропил ${4} мм, обрезка кромки листа ${trim} мм. ${g0.grain ? 'Текстура — вдоль длинной стороны листа.' : 'Декор без текстуры — детали можно поворачивать.'}`, 2.4);
  // список деталей листа
  const cnt = new Map();
  for (const q of sh.placed) cnt.set(q.n, (cnt.get(q.n) || 0) + 1);
  const rows = [...cnt].sort((a, c) => a[0] - c[0]).map(([n, c]) => { const p = byN.get(n); return [n, p ? `${p.L}×${p.W}` : '', c]; });
  g += table(230, 24, [{ t: 'Поз.', w: 10, a: 'middle' }, { t: 'Размер', w: 36, a: 'middle' }, { t: 'Шт', w: 14, a: 'middle' }], rows.slice(0, 30), { rh: 4.4, fs: 2.3 }).svg;
  return sheet(g, { ...info, code: `${info.proj}.РК${idx + 1}`, title: `Карта раскроя: ${g0.name}`, scale: '1:14' }, 2);
}

// ── сборка комплекта ────────────────────────────────────────
export function projCode(s) {
  const d = new Date();
  return `КХ-${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getFullYear()).slice(2)}`;
}

// kind: 'shop' — для цеха (без цен), 'client' — для клиента
// extra.poster — dataURL эскиза; extra.priceRows — строки сметы (для клиента)
export function buildSheets(s, extra = {}) {
  const cl = cutList(s);
  const bl = blocks(s);
  const t = cl.thickness;
  const proj = projCode(s);
  const date = new Date();
  const base = { proj, org: COMPANY.name || 'Кухонная мастерская', author: extra.author || 'Дизайнер', dateShort: `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getFullYear()).slice(2)}`, material: '' };
  const out = []; // { svg: (info) => string, title }
  const push = (title, fn) => out.push({ title, fn });
  const kind = extra.kind || 'shop';
  const lens = wallsFor(s.layout).map(k => s.lengths[k]).join('×');

  // 1. эскиз / общий вид
  push('Общий вид', info => {
    let g = '';
    if (extra.poster) g += `<image href="${extra.poster}" x="22" y="7" width="268" height="141" preserveAspectRatio="xMidYMid meet"/>`;
    else g += embed(planSVG(s), 22, 7, 268, 141);
    const lines = extra.specLines || [];
    g += T(23, 155, 'Основные данные', 3, 'font-weight="700"');
    lines.slice(0, 11).forEach((l, i) => { g += T(23, 160 + i * 4, clip(l, 82, 2.4), 2.4); });
    return sheet(g, { ...info, code: `${proj} ВО`, title: s.name, sub: `Кухня ${lens} мм. Общий вид`, material: '', scale: '—' }, 1);
  });
  // 1а. визуализации из студии рендера
  (extra.renders || []).forEach((url, i) => push(`Визуализация ${i + 1}`, info => sheet(
    T(24, 13, 'Визуализация', 3.5, 'font-weight="700"') + `<image href="${url}" x="22" y="16" width="268" height="170" preserveAspectRatio="xMidYMid meet"/>`,
    { ...info, code: `${proj} ВЗ${i + 1}`, title: s.name, sub: `Визуализация ${i + 1}`, scale: '—' })));
  // 2. план
  push('План', info => sheet(T(24, 13, 'План расстановки модулей', 3.5, 'font-weight="700"') + embed(planSVG(s), 22, 16, 268, 170), { ...info, code: `${proj}.00 ПЛ`, title: 'План расстановки', scale: '1:25' }));
  // 3. развёртки
  const names = { A: 'Стена A', B: 'Стена B', C: 'Стена C', I: 'Остров' };
  for (const key of wallKeys(s)) push(`Развёртка: ${names[key]}`, info => sheet(T(24, 13, `Развёртка — ${names[key]}`, 3.5, 'font-weight="700"') + embed(elevationSVG(s, key), 22, 16, 268, 172), { ...info, code: `${proj}.0${'ABCI'.indexOf(key) + 1} РВ`, title: `Развёртка: ${names[key]}`, scale: '1:20' }));
  // 4. розетки
  const sk = sockets(s);
  push('Схема розеток', info => {
    const wn = w => (w === 'island' ? 'Остров' : `Стена ${w}`);
    let g = T(24, 13, 'Схема электрических точек', 3.5, 'font-weight="700"');
    g += table(24, 18, [{ t: '№', w: 9, a: 'middle' }, { t: 'Назначение', w: 80 }, { t: 'Стена', w: 22, a: 'middle' }, { t: 'От угла, мм', w: 24, a: 'middle' }, { t: 'Высота, мм', w: 24, a: 'middle' }, { t: 'Тип', w: 40 }],
      sk.map(x => [x.n, x.purpose, wn(x.wall), x.wall === 'island' ? '—' : x.at, x.y, `${x.gang === 2 ? 'двойная' : 'одинарная'}${x.kind === 'power' ? ', силовая' : ''}`]), { rh: 5.2, fs: 2.5 }).svg;
    g += T(24, 182, 'Высота — от чистого пола до центра розетки. Расстояние — от левого угла стены (для стены B — от угла с A). Проверить по месту.', 2.4);
    return sheet(g, { ...info, code: `${proj}.00 Э`, title: 'Схема электрических точек' });
  });
  if (kind === 'client') {
    if (extra.priceRows?.length) push('Смета', info => {
      let g = T(24, 13, 'Смета', 3.5, 'font-weight="700"');
      g += table(24, 18, [{ t: 'Статья', w: 70 }, { t: 'Описание', w: 140 }, { t: 'Сумма', w: 40, a: 'end' }], extra.priceRows.slice(0, 30), { rh: 5, fs: 2.4 }).svg;
      return sheet(g, { ...info, code: `${proj} СМ`, title: 'Смета' });
    });
  } else {
    // 5. сборочные чертежи модулей
    for (const b of bl) if (b.boxes.length || b.shelvesOpen) push(`Модуль ${b.code}`, info => moduleSheet(s, b, cl, { ...info }, t));
    // 6. спецификация деталей
    const prow = [];
    for (const g of cl.groups) {
      const r = [g.name, '', '', '', '', '', '', ''];
      r.span = true; r.bold = true;
      prow.push(r);
      for (const p of g.parts) prow.push([p.n, p.name + (p.note ? ` (${p.note})` : ''), p.L, p.W, p.qty, edgePic(p.edges), f2((p.L * p.W * p.qty) / 1e6), p.codes]);
    }
    const per = 31;
    for (let i = 0; i < prow.length; i += per) {
      const chunk = prow.slice(i, i + per);
      push('Спецификация деталей', info => {
        let g = T(24, 13, `Спецификация деталей${i ? ' (продолжение)' : ''}`, 3.5, 'font-weight="700"');
        g += table(24, 16, [{ t: 'Поз.', w: 10, a: 'middle' }, { t: 'Наименование', w: 70 }, { t: 'Длина', w: 16, a: 'middle' }, { t: 'Ширина', w: 16, a: 'middle' }, { t: 'Кол.', w: 11, a: 'middle' }, { t: 'Кромка', w: 16 }, { t: 'Пл., м²', w: 15, a: 'end' }, { t: 'Модули', w: 112 }], chunk, { rh: 5.1, fs: 2.4 }).svg;
        return sheet(g, { ...info, code: `${proj}.00 СП`, title: 'Спецификация деталей' });
      });
    }
    // 7. ведомости: кромка, фурнитура, материалы
    const buy = purchase(s);
    push('Ведомость материалов', info => {
      let g = T(24, 13, 'Ведомость материалов и кромки', 3.5, 'font-weight="700"');
      const mrows = cl.groups.map(g2 => { const n = g2.sheet ? nest(g2) : null; return [g2.name, f2(g2.area), n ? `${n.sheets.length + n.over.length} л.` : '—', g2.count]; });
      let y = 16 + table(24, 16, [{ t: 'Материал', w: 76 }, { t: 'Пл., м²', w: 18, a: 'end' }, { t: 'Листов', w: 14, a: 'middle' }, { t: 'Дет.', w: 12, a: 'middle' }], mrows, { rh: 5, fs: 2.4 }).h + 6;
      const er = Object.entries(cl.edgeM).map(([tp, v]) => [find(EDGES, tp).name, f2(v), f2(v * 1.1)]);
      g += table(24, 16, [{ t: 'Материал', w: 76 }, { t: 'Пл., м²', w: 18, a: 'end' }, { t: 'Листов', w: 14, a: 'middle' }, { t: 'Дет.', w: 12, a: 'middle' }], mrows, { rh: 5, fs: 2.4 }).svg;
      g += T(24, y + 2, 'Кромка', 3, 'font-weight="700"');
      g += table(24, y + 4, [{ t: 'Кромка', w: 60 }, { t: 'Длина, м', w: 22, a: 'end' }, { t: 'С запасом 10%, м', w: 30, a: 'end' }], er, { rh: 5, fs: 2.4 }).svg;
      g += T(160, 13, 'Фурнитура и комплектующие', 3.5, 'font-weight="700"');
      g += table(160, 16, [{ t: 'Наименование', w: 100 }, { t: 'Кол.', w: 28, a: 'end' }], buy.map(x => [x.name, `${String(x.qty).replace('.', ',')} ${x.unit}`]).slice(0, 32), { rh: 5, fs: 2.3 }).svg;
      return sheet(g, { ...info, code: `${proj}.00 ВМ`, title: 'Ведомость материалов, кромки и фурнитуры' });
    });
    // 8. чертежи деталей: 6 на лист
    const detail = cl.parts.filter(p => ['body', 'facade', 'facadeUp', 'facadeAcc', 'facadeIsl'].includes(p.mat) && !(p.role === 'back' && !p.drill.length));
    for (let i = 0; i < detail.length; i += 6) {
      const chunk = detail.slice(i, i + 6);
      push('Чертежи деталей', info => {
        let g = '';
        const cw = 268 / 3, ch = 182 / 2;
        chunk.forEach((p, j) => { const m = cl.mats[p.mat]; g += partCell(p, m, 22 + (j % 3) * cw, 6.5 + Math.floor(j / 3) * ch, cw, ch, m.grain); });
        return sheet(g, { ...info, code: `${proj}.00 ЧД`, title: `Чертежи деталей, поз. ${chunk[0].n}–${chunk[chunk.length - 1].n} (вид с лицевой стороны)` });
      });
    }
    // 9. карты раскроя
    for (const g0 of cl.groups.filter(g => g.sheet)) {
      const nres = nest(g0);
      nres.sheets.forEach((sh, i) => push(`Раскрой: ${g0.name}`, info => cutSheet(g0, nres, sh, i, cl.parts, info, g0.key === 'body' ? t : 0)));
    }
    // 10. проверка
    const ch = checks(s);
    push('Проверка проекта', info => {
      let g = T(24, 13, 'Замечания по проекту', 3.5, 'font-weight="700"');
      ch.forEach((c, i) => { g += T(24, 22 + i * 6, `${{ ok: '✓', info: 'i', warn: '!', error: '✕' }[c.level]}  ${clip(c.text, 250, 2.8)}`, 2.8); });
      return sheet(g, { ...info, code: `${proj}.00 ПЗ`, title: 'Замечания по проекту' });
    });
  }
  const total = out.length;
  return out.map((o, i) => ({ title: o.title, svg: o.fn({ ...base, n: i + 1, total }) }));
}

// ── Листы для корпусной мебели: общий вид, чертёж, спецификация, ведомость, детали, раскрой ──
export function buildFurnSheets(s, extra = {}) {
  const cl = furnCutList(s), f = s.furn, t = cl.thickness;
  const date = new Date();
  const proj = `МБ-${String(date.getDate()).padStart(2, '0')}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getFullYear()).slice(2)}`;
  const base = { proj, org: COMPANY.name || 'Мебельная мастерская', author: extra.author || 'Дизайнер', dateShort: `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getFullYear()).slice(2)}`, material: '' };
  const out = [];
  const push = (title, fn) => out.push({ title, fn });
  const kind = extra.kind || 'shop';
  const tx = furnText(f);
  push('Общий вид', info => {
    let g = '';
    if (extra.poster) g += `<image href="${extra.poster}" x="22" y="7" width="268" height="141" preserveAspectRatio="xMidYMid meet"/>`;
    else g += embed(furnDrawingSVG(f), 22, 7, 268, 141);
    g += T(23, 155, 'Основные данные', 3, 'font-weight="700"');
    (extra.specLines || []).slice(0, 11).forEach((l, i) => { g += T(23, 160 + i * 4, clip(l, 82, 2.4), 2.4); });
    return sheet(g, { ...info, code: `${proj} ВО`, title: s.name, sub: `${tx.type} ${tx.size}. Общий вид`, scale: '—' }, 1);
  });
  (extra.renders || []).forEach((url, i) => push(`Визуализация ${i + 1}`, info => sheet(
    T(24, 13, 'Визуализация', 3.5, 'font-weight="700"') + `<image href="${url}" x="22" y="16" width="268" height="170" preserveAspectRatio="xMidYMid meet"/>`,
    { ...info, code: `${proj} ВЗ${i + 1}`, title: s.name, sub: `Визуализация ${i + 1}`, scale: '—' })));
  push('Сборочный чертёж', info => sheet(T(24, 13, `${tx.type}: вид спереди, наполнение, разрез`, 3.5, 'font-weight="700"') + embed(furnDrawingSVG(f), 22, 16, 268, 170),
    { ...info, code: `${proj}.01 СБ`, title: 'Сборочный чертёж', scale: '—' }));
  if (kind === 'client') {
    if (extra.priceRows?.length) push('Смета', info => {
      let g = T(24, 13, 'Смета', 3.5, 'font-weight="700"');
      g += table(24, 18, [{ t: 'Статья', w: 70 }, { t: 'Описание', w: 140 }, { t: 'Сумма', w: 40, a: 'end' }], extra.priceRows.slice(0, 30), { rh: 5, fs: 2.4 }).svg;
      return sheet(g, { ...info, code: `${proj} СМ`, title: 'Смета' });
    });
  } else {
    const prow = [];
    for (const g0 of cl.groups) {
      const r = [g0.name, '', '', '', '', '', '', ''];
      r.span = true; r.bold = true;
      prow.push(r);
      for (const p of g0.parts) prow.push([p.n, p.name + (p.note ? ` (${p.note})` : ''), p.L, p.W, p.qty, edgePic(p.edges), f2((p.L * p.W * p.qty) / 1e6), p.codes]);
    }
    for (let i = 0; i < prow.length; i += 31) {
      const chunk = prow.slice(i, i + 31);
      push('Спецификация деталей', info => {
        let g = T(24, 13, `Спецификация деталей${i ? ' (продолжение)' : ''}`, 3.5, 'font-weight="700"');
        g += table(24, 16, [{ t: 'Поз.', w: 10, a: 'middle' }, { t: 'Наименование', w: 80 }, { t: 'Длина', w: 16, a: 'middle' }, { t: 'Ширина', w: 16, a: 'middle' }, { t: 'Кол.', w: 11, a: 'middle' }, { t: 'Кромка', w: 16 }, { t: 'Пл., м²', w: 15, a: 'end' }, { t: 'Секции', w: 102 }], chunk, { rh: 5.1, fs: 2.4 }).svg;
        return sheet(g, { ...info, code: `${proj}.00 СП`, title: 'Спецификация деталей' });
      });
    }
    const buy = furnPurchase(s);
    push('Ведомость материалов', info => {
      let g = T(24, 13, 'Ведомость материалов и кромки', 3.5, 'font-weight="700"');
      const mrows = cl.groups.map(g2 => { const n = g2.sheet ? nest(g2) : null; return [g2.name, f2(g2.area), n ? `${n.sheets.length + n.over.length} л.` : '—', g2.count]; });
      const tb = table(24, 16, [{ t: 'Материал', w: 76 }, { t: 'Пл., м²', w: 18, a: 'end' }, { t: 'Листов', w: 14, a: 'middle' }, { t: 'Дет.', w: 12, a: 'middle' }], mrows, { rh: 5, fs: 2.4 });
      g += tb.svg;
      const y = 16 + tb.h + 6;
      g += T(24, y + 2, 'Кромка', 3, 'font-weight="700"');
      g += table(24, y + 4, [{ t: 'Кромка', w: 60 }, { t: 'Длина, м', w: 22, a: 'end' }, { t: 'С запасом 10%, м', w: 30, a: 'end' }], Object.entries(cl.edgeM).map(([tp, v]) => [find(EDGES, tp).name, f2(v), f2(v * 1.1)]), { rh: 5, fs: 2.4 }).svg;
      g += T(160, 13, 'Фурнитура и комплектующие', 3.5, 'font-weight="700"');
      g += table(160, 16, [{ t: 'Наименование', w: 100 }, { t: 'Кол.', w: 28, a: 'end' }], buy.map(x => [x.name, `${String(x.qty).replace('.', ',')} ${x.unit}`]).slice(0, 32), { rh: 5, fs: 2.3 }).svg;
      return sheet(g, { ...info, code: `${proj}.00 ВМ`, title: 'Ведомость материалов, кромки и фурнитуры' });
    });
    const detail = cl.parts.filter(p => p.mat === 'body' || p.mat === 'facade');
    for (let i = 0; i < detail.length; i += 6) {
      const chunk = detail.slice(i, i + 6);
      push('Чертежи деталей', info => {
        let g = '';
        const cw = 268 / 3, ch = 182 / 2;
        chunk.forEach((p, j) => { const m = cl.mats[p.mat]; g += partCell(p, m, 22 + (j % 3) * cw, 6.5 + Math.floor(j / 3) * ch, cw, ch, m.grain); });
        return sheet(g, { ...info, code: `${proj}.00 ЧД`, title: `Чертежи деталей, поз. ${chunk[0].n}–${chunk[chunk.length - 1].n} (вид с лицевой стороны)` });
      });
    }
    for (const g0 of cl.groups.filter(g => g.sheet)) {
      const nres = nest(g0);
      nres.sheets.forEach((sh, i) => push(`Раскрой: ${g0.name}`, info => cutSheet(g0, nres, sh, i, cl.parts, info, g0.key === 'body' ? t : 0)));
    }
    const ch = furnChecks(s);
    push('Проверка проекта', info => {
      let g = T(24, 13, 'Замечания по проекту', 3.5, 'font-weight="700"');
      ch.forEach((c, i) => { g += T(24, 22 + i * 6, `${{ ok: '✓', info: 'i', warn: '!', error: '✕' }[c.level]}  ${clip(c.text, 250, 2.8)}`, 2.8); });
      return sheet(g, { ...info, code: `${proj}.00 ПЗ`, title: 'Замечания по проекту' });
    });
  }
  const total = out.length;
  return out.map((o, i) => ({ title: o.title, svg: o.fn({ ...base, n: i + 1, total }) }));
}

export { DECORS, MODULE_TYPES };
