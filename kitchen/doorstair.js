// Межкомнатные двери и лестницы. Те же форматы, что у корпусной мебели и кухни
// (деталировка, цена, закупка, себестоимость, проверка), поэтому PDF, раскрой и смета работают без отдельного кода.
import { FACADES, FINISHES, DECORS, HANDLE_FINISHES, COST, PRICES } from './config.js';
import { find } from './model.js';

const dn = id => DECORS.find(d => d.id === id)?.name || '';

// ── Двери ───────────────────────────────────────────────────
export const DLEAFS = [
  { id: 'swing',  name: 'Распашная',            note: 'Одно полотно на петлях' },
  { id: 'double', name: 'Двустворчатая',        note: 'Два полотна, для широких проёмов' },
  { id: 'slide',  name: 'Раздвижная по стене',  note: 'Полотно едет вдоль стены на скрытом механизме', price: 65000 },
  { id: 'pocket', name: 'Раздвижная в пенал',   note: 'Полотно уезжает внутрь стены (кассета)', price: 150000 },
  { id: 'hidden', name: 'Скрытая «инвизибл»',   note: 'Полотно в плоскости стены, под покраску', price: 0 },
];
export const DGLASS = [
  { id: 'none',  name: 'Глухая' },
  { id: 'strip', name: 'Полоса стекла' },
  { id: 'half',  name: 'Стекло сверху' },
  { id: 'full',  name: 'Стекло во всё полотно' },
  { id: 'grid',  name: 'Лофт: стекло в переплёте' },
];
export const DFRAMES = [
  { id: 'casing', name: 'Наличник 70 мм',          price: 28000, note: 'Коробка МДФ + наличники с двух сторон' },
  { id: 'flat',   name: 'Плоский наличник 90 мм',  price: 34000, note: 'Современный, без профиля' },
  { id: 'hidden', name: 'Скрытый короб',           price: 78000, note: 'Алюминий под штукатурку, без наличников' },
];
export const DLOCKS = [
  { id: 'magnet', name: 'Магнитный защёлка',   price: 9000,  note: 'Бесшумная AGB Polaris' },
  { id: 'wc',     name: 'С фиксатором (WC)',   price: 14000, note: 'Для ванной и спальни' },
  { id: 'key',    name: 'С ключом',            price: 16000, note: 'Кабинет, гардероб' },
];
export const DHINGES = [
  { id: 'hidden', name: 'Скрытые 3D-петли',     price: 14000, note: 'AGB Eclipse, невидимы снаружи' },
  { id: 'butt',   name: 'Врезные карточные',    price: 3500,  note: 'Классические, видны на торце' },
];
export const DHANDLES = [
  { id: 'lever',   name: 'Ручка-нажим на розетке',   price: 12000 },
  { id: 'minimal', name: 'Квадратная розетка, тонкая', price: 18000 },
  { id: 'pull',    name: 'Ручка-скоба 600 мм',        price: 22000 },
  { id: 'flush',   name: 'Врезная (для раздвижных)',  price: 9000 },
];
const DPRICE = { leaf: 38000, glass: 34000, grid: 52000, dobor: 14000, seal: 3000 };

// ── Лестницы ────────────────────────────────────────────────
export const SSHAPES = [
  { id: 'straight', name: 'Прямая',              note: 'Один марш вдоль стены' },
  { id: 'L',        name: 'Г-образная',          note: 'С площадкой и поворотом на 90°' },
  { id: 'U',        name: 'П-образная',          note: 'Два марша с площадкой, разворот 180°' },
];
export const SFRAMES = [
  { id: 'stringer', name: 'Два металлических косоура', price: 18000, note: 'Лофт, надёжно' },
  { id: 'mono',     name: 'Монокосоур по центру',      price: 24000, note: 'Ступени «парят» по краям' },
  { id: 'console',  name: 'Консольная (из стены)',     price: 12000, note: 'Ступени из стены, нужна несущая стена' },
  { id: 'wood',     name: 'Деревянные тетивы',         price: 15000, note: 'Классика, ступени между тетивами' },
];
export const STREADS = [
  { id: 'oak',        price: 95000 },
  { id: 'oak-light',  price: 95000 },
  { id: 'oak-smoked', price: 105000 },
  { id: 'walnut',     price: 125000 },
  { id: 'concrete',   price: 70000 },
  { id: 'white',      price: 60000 },
];
export const SRAILS = [
  { id: 'glass', name: 'Стекло 10 мм',            price: 140000, note: 'На точечном креплении, поручень сверху' },
  { id: 'bars',  name: 'Металл, вертикальные прутья', price: 65000, note: 'Шаг 110 мм' },
  { id: 'wood',  name: 'Деревянные балясины',     price: 55000, note: 'Классика' },
  { id: 'cable', name: 'Тросовое',                price: 70000, note: 'Горизонтальные тросы' },
  { id: 'none',  name: 'Без ограждения',          price: 0,     note: 'Только у стены' },
];
export const SMETALS = [
  { id: 'black', name: 'Чёрный', color: '#232323' },
  { id: 'graphite', name: 'Графит', color: '#4a4b4e' },
  { id: 'white', name: 'Белый', color: '#efeee9' },
];
const SPRICE = { riser: 45000, led: 9000, ledDriver: 12000, wallAnchor: 120000, landingK: 1.0 };

export const DOOR_LIMITS = { W: [550, 1900], H: [1900, 3000], D: [70, 300] };
export const STAIR_LIMITS = { W: [700, 1400], H: [2200, 4500], D: [100, 400] };

// поля дверей и лестниц внутри состояния изделия
export const DS_DEF = {
  dLeaf: 'swing', dGlass: 'none', dFrame: 'casing', dLock: 'magnet', dHinge: 'hidden', dSide: 'L', dHandle: 'lever', qty: 1,
  sShape: 'straight', sFrame: 'stringer', sTread: 'oak', sRiser: 'open', sRail: 'glass', sRailSide: 'one', sTurn: 'R', sLed: false, sMetal: 'black',
};
const idOk = (v, list, def) => (typeof v === 'string' && list.some(x => x.id === v) ? v : def);
export function normDS(f) {
  f.dLeaf = idOk(f.dLeaf, DLEAFS, 'swing');
  f.dGlass = idOk(f.dGlass, DGLASS, 'none');
  f.dFrame = idOk(f.dFrame, DFRAMES, 'casing');
  if (f.dLeaf === 'hidden') f.dFrame = 'hidden';
  f.dLock = idOk(f.dLock, DLOCKS, 'magnet');
  f.dHinge = idOk(f.dHinge, DHINGES, 'hidden');
  f.dSide = f.dSide === 'R' ? 'R' : 'L';
  f.dHandle = idOk(f.dHandle, DHANDLES, 'lever');
  const q = Math.round(Number(f.qty));
  f.qty = Number.isFinite(q) ? Math.max(1, Math.min(40, q)) : 1;
  f.sShape = idOk(f.sShape, SSHAPES, 'straight');
  f.sFrame = idOk(f.sFrame, SFRAMES, 'stringer');
  f.sTread = idOk(f.sTread, STREADS, 'oak');
  f.sRiser = f.sRiser === 'closed' ? 'closed' : 'open';
  f.sRail = idOk(f.sRail, SRAILS, 'glass');
  f.sRailSide = f.sRailSide === 'both' ? 'both' : 'one';
  f.sTurn = f.sTurn === 'L' ? 'L' : 'R';
  f.sLed = !!f.sLed;
  f.sMetal = idOk(f.sMetal, SMETALS, 'black');
}

// ── Геометрия двери (мм) ────────────────────────────────────
// x — вдоль стены от левого края проёма полотна, y — от пола, D — толщина стены
export function doorLayout(f) {
  const W = f.W, H = f.H, fr = f.dFrame === 'hidden' ? 0 : 30;
  const leaves = [];
  if (f.dLeaf === 'double') {
    leaves.push({ x0: 0, x1: W / 2 - 2, hinge: 'L' });
    leaves.push({ x0: W / 2 + 2, x1: W, hinge: 'R' });
  } else if (f.dLeaf === 'slide') leaves.push({ x0: -25, x1: W + 25, slide: true });
  else if (f.dLeaf === 'pocket') leaves.push({ x0: -10, x1: W + 10, slide: true, pocket: true });
  else leaves.push({ x0: 0, x1: W, hinge: f.dSide });
  for (const l of leaves) {
    const w = l.x1 - l.x0;
    const g = f.dGlass;
    if (g === 'strip') { const sx = l.hinge === 'R' ? w * 0.22 : w * 0.78 - 110; l.glass = { x0: sx, x1: sx + 110, y0: 250, y1: H - 250 }; }
    else if (g === 'half') l.glass = { x0: 110, x1: w - 110, y0: H * 0.52, y1: H - 120 };
    else if (g === 'full') l.glass = { x0: 90, x1: w - 90, y0: 90, y1: H - 90 };
    else if (g === 'grid') l.glass = { x0: 45, x1: w - 45, y0: 45, y1: H - 45, grid: true };
  }
  const casing = f.dFrame === 'casing' ? 70 : f.dFrame === 'flat' ? 90 : 0;
  return { W, H, D: f.D, frame: fr, casing, leaves, openW: W + 2 * (fr + 15), openH: H + fr + 15 + 3, topY: H + fr + casing };
}

// ── Геометрия лестницы (мм) ─────────────────────────────────
// x — вдоль стены, z — от стены к зрителю, y — вверх. Ступени: {x0,x1,z0,z1,y} — y верх ступени
export function stairLayout(f) {
  const H = f.H, W = f.W;
  const n = Math.max(4, Math.round(H / 175));
  const rise = H / n;
  const going = Math.max(240, Math.min(320, Math.round(630 - 2 * rise)));
  const T = 40; // толщина ступени
  const steps = [], landings = [], flights = [];
  let arrive;
  if (f.sShape === 'straight') {
    for (let i = 0; i < n - 1; i++) steps.push({ x0: i * going, x1: (i + 1) * going + 30, z0: 0, z1: W, y: (i + 1) * rise, dir: 'x' });
    flights.push({ a: [0, 0, W / 2], b: [(n - 1) * going, (n - 1) * rise, W / 2], k: n - 1, dir: 'x', z0: 0, z1: W, x0: 0, x1: (n - 1) * going });
    arrive = { x0: (n - 1) * going, x1: (n - 1) * going + 1200, z0: 0, z1: W + 300 };
  } else if (f.sShape === 'L') {
    const k1 = Math.ceil((n - 2) / 2), k2 = n - 2 - k1;
    // марш 1 идёт от зрителя к стене, площадка в углу, марш 2 — вдоль стены
    for (let j = 0; j < k1; j++) steps.push({ x0: 0, x1: W, z0: W + (k1 - 1 - j) * going - 30, z1: W + (k1 - j) * going, y: (j + 1) * rise, dir: 'z' });
    landings.push({ x0: 0, x1: W, z0: 0, z1: W, y: (k1 + 1) * rise });
    for (let j = 0; j < k2; j++) steps.push({ x0: W + j * going, x1: W + (j + 1) * going + 30, z0: 0, z1: W, y: (k1 + 2 + j) * rise, dir: 'x' });
    flights.push({ a: [W / 2, 0, W + k1 * going], b: [W / 2, k1 * rise, W], k: k1, dir: 'z', x0: 0, x1: W, z0: W, z1: W + k1 * going });
    flights.push({ a: [W, (k1 + 1) * rise, W / 2], b: [W + k2 * going, (n - 1) * rise, W / 2], k: k2, dir: 'x', z0: 0, z1: W, x0: W, x1: W + k2 * going });
    arrive = { x0: W + k2 * going, x1: W + k2 * going + 1200, z0: 0, z1: W + 300 };
  } else {
    const gap = 100, k1 = Math.ceil((n - 2) / 2), k2 = n - 2 - k1, Z1 = W + gap;
    // марш 1 — у зрителя вдоль стены, площадка в конце, марш 2 — обратно у стены
    for (let j = 0; j < k1; j++) steps.push({ x0: j * going, x1: (j + 1) * going + 30, z0: Z1, z1: Z1 + W, y: (j + 1) * rise, dir: 'x' });
    landings.push({ x0: k1 * going, x1: k1 * going + W, z0: 0, z1: Z1 + W, y: (k1 + 1) * rise });
    for (let j = 0; j < k2; j++) steps.push({ x0: k1 * going - (j + 1) * going - 30, x1: k1 * going - j * going, z0: 0, z1: W, y: (k1 + 2 + j) * rise, dir: '-x' });
    flights.push({ a: [0, 0, Z1 + W / 2], b: [k1 * going, k1 * rise, Z1 + W / 2], k: k1, dir: 'x', z0: Z1, z1: Z1 + W, x0: 0, x1: k1 * going });
    flights.push({ a: [k1 * going, (k1 + 1) * rise, W / 2], b: [k1 * going - k2 * going, (n - 1) * rise, W / 2], k: k2, dir: '-x', z0: 0, z1: W, x0: k1 * going - k2 * going, x1: k1 * going });
    arrive = { x0: k1 * going - k2 * going - 1200, x1: k1 * going - k2 * going, z0: 0, z1: W };
  }
  // поворот влево — зеркалим по x
  const all = [...steps, ...landings];
  let minX = Math.min(...all.map(s => s.x0), arrive.x0), maxX = Math.max(...all.map(s => s.x1), arrive.x1);
  if (f.sTurn === 'L' && f.sShape !== 'straight') {
    const mx = v => minX + maxX - v;
    for (const s of all) [s.x0, s.x1] = [mx(s.x1), mx(s.x0)];
    [arrive.x0, arrive.x1] = [mx(arrive.x1), mx(arrive.x0)];
    for (const fl of flights) { fl.a[0] = mx(fl.a[0]); fl.b[0] = mx(fl.b[0]); [fl.x0, fl.x1] = [mx(fl.x1), mx(fl.x0)]; fl.dir = fl.dir === 'x' ? '-x' : fl.dir === '-x' ? 'x' : fl.dir; }
    for (const s of steps) s.dir = s.dir === 'x' ? '-x' : s.dir === '-x' ? 'x' : s.dir;
  }
  // сдвигаем, чтобы всё начиналось с x = 0
  minX = Math.min(...all.map(s => s.x0), arrive.x0); maxX = Math.max(...all.map(s => s.x1), arrive.x1);
  const sh = -minX;
  for (const s of all) { s.x0 += sh; s.x1 += sh; }
  arrive.x0 += sh; arrive.x1 += sh;
  for (const fl of flights) { fl.a[0] += sh; fl.b[0] += sh; fl.x0 += sh; fl.x1 += sh; fl.len = Math.hypot(fl.b[0] - fl.a[0], fl.b[1] - fl.a[1], fl.b[2] - fl.a[2]); }
  const depth = Math.max(...all.map(s => s.z1), arrive.z1);
  const runLen = flights.reduce((a, fl) => a + fl.len, 0) + landings.reduce((a, l) => a + (l.x1 - l.x0), 0);
  return { n, rise, going, T, steps, landings, flights, arrive, W, H, len: maxX - minX, depth, runLen, angle: Math.atan(rise / going) * 180 / Math.PI, step2: 2 * rise + going };
}

// ── Деталировка ─────────────────────────────────────────────
function mkCut(mats, order) {
  const map = new Map();
  const add = (mat, name, L, W, qty, code, note = '') => {
    if (L <= 0 || W <= 0 || qty <= 0) return;
    L = Math.round(L); W = Math.round(W);
    const k = [mat, name, L, W, note].join('|');
    const p = map.get(k) || { mat, name, L, W, qty: 0, edges: [null, null, null, null], note, codes: new Set(), drill: [], role: '' };
    p.qty += qty; p.codes.add(code);
    map.set(k, p);
  };
  const done = (extra = {}) => {
    const parts = [...map.values()].sort((a, b) => order.indexOf(a.mat) - order.indexOf(b.mat) || b.L - a.L || b.W - a.W);
    parts.forEach((p, i) => { p.n = i + 1; p.codes = [...p.codes].join(', '); });
    const groups = order.filter(k => parts.some(p => p.mat === k)).map(k => {
      const list = parts.filter(p => p.mat === k);
      return { ...mats[k], parts: list, area: list.reduce((a, p) => a + (p.L * p.W * p.qty) / 1e6, 0), count: list.reduce((a, p) => a + p.qty, 0) };
    });
    return { parts, groups, edgeM: {}, mats, thickness: 40, ...extra };
  };
  return { add, done };
}

export function doorCutList(f) {
  const L = doorLayout(f), fac = find(FACADES, f.facadeMat), q = f.qty;
  const mats = {
    leaf: { key: 'leaf', name: `Полотна: ${fac.name}, ${dn(f.facadeDecor)}`, sheet: false, order: true },
    frame: { key: 'frame', name: `Коробка и наличники: ${find(DFRAMES, f.dFrame).name}`, sheet: false },
    glass: { key: 'glass', name: 'Стекло', sheet: false },
  };
  const { add, done } = mkCut(mats, ['leaf', 'frame', 'glass']);
  L.leaves.forEach((l, i) => {
    add('leaf', l.slide ? 'Полотно раздвижное 40 мм' : 'Полотно 40 мм', L.H, l.x1 - l.x0, q, `П${i + 1}`);
    if (l.glass) add('glass', l.glass.grid ? 'Стекло закалённое в переплёт' : 'Стекло закалённое 8 мм', l.glass.y1 - l.glass.y0 + 20, l.glass.x1 - l.glass.x0 + 20, q, `П${i + 1}`, f.dGlass === 'grid' ? 'прозрачное' : 'сатин');
  });
  if (f.dFrame === 'hidden') {
    add('frame', 'Короб скрытый алюминиевый, стойка', L.H + 30, f.D, 2 * q, 'К');
    add('frame', 'Короб скрытый алюминиевый, перемычка', L.W + 60, f.D, q, 'К');
  } else if (!['slide'].includes(f.dLeaf)) {
    add('frame', 'Брус коробки, стойка', L.H + 33, Math.min(f.D, 100), 2 * q, 'К');
    add('frame', 'Брус коробки, перемычка', L.W + 66, Math.min(f.D, 100), q, 'К');
    if (f.D > 100) { add('frame', 'Добор, стойка', L.H + 33, f.D - 90, 2 * q, 'К'); add('frame', 'Добор, перемычка', L.W + 66, f.D - 90, q, 'К'); }
    add('frame', 'Наличник, стойка', L.H + 33 + L.casing, L.casing, 4 * q, 'К');
    add('frame', 'Наличник, перемычка', L.W + 66 + 2 * L.casing, L.casing, 2 * q, 'К');
  } else {
    add('frame', 'Наличник проёма, стойка', L.openH + L.casing, L.casing || 70, 4 * q, 'К');
    add('frame', 'Наличник проёма, перемычка', L.openW + 2 * (L.casing || 70), L.casing || 70, 2 * q, 'К');
  }
  return done({ layout: L });
}

export function stairCutList(f) {
  const L = stairLayout(f), W = f.W;
  const mats = {
    tread: { key: 'tread', name: `Ступени: массив, ${dn(f.sTread)}`, sheet: false },
    riser: { key: 'riser', name: 'Подступенки МДФ под покраску', sheet: false },
    metal: { key: 'metal', name: `Металлокаркас, ${find(SMETALS, f.sMetal).name.toLowerCase()}`, sheet: false },
    rail: { key: 'rail', name: `Ограждение: ${find(SRAILS, f.sRail).name}`, sheet: false },
  };
  const { add, done } = mkCut(mats, ['tread', 'riser', 'metal', 'rail']);
  add('tread', 'Ступень 40 мм', W, L.going + 30, L.steps.length, 'Л');
  for (const l of L.landings) add('tread', 'Площадка (щит 40 мм)', l.x1 - l.x0, l.z1 - l.z0, 1, 'Л');
  if (f.sRiser === 'closed') add('riser', 'Подступенок 18 мм', W, L.rise - L.T, L.n, 'Л');
  L.flights.forEach((fl, i) => {
    if (f.sFrame === 'stringer') add('metal', 'Косоур (профиль 200×10)', fl.len + 200, 200, 2, `М${i + 1}`);
    else if (f.sFrame === 'mono') add('metal', 'Монокосоур (труба 200×100)', fl.len + 200, 200, 1, `М${i + 1}`);
    else if (f.sFrame === 'wood') add('tread', 'Тетива 50 мм', fl.len + 300, 300, 2, `М${i + 1}`);
    else add('metal', 'Закладная консоль в стену', 400, 80, fl.k, `М${i + 1}`);
  });
  const sides = f.sRailSide === 'both' ? 2 : 1;
  if (f.sRail !== 'none') L.flights.forEach((fl, i) => {
    if (f.sRail === 'glass') add('rail', 'Стекло ограждения 10 мм (параллелограмм)', fl.len, 900, sides, `М${i + 1}`);
    add('rail', 'Поручень', fl.len + 150, 50, sides, `М${i + 1}`);
  });
  return done({ layout: L });
}

// ── Цена ────────────────────────────────────────────────────
function finishPrice(s, items, total0) {
  (s.extras || []).forEach((x, idx) => items.push({ key: 'extra', name: x.name, note: `${x.qty} × ${Math.round(x.price)}`, sum: x.qty * x.price, extra: true, idx }));
  const goods = items.reduce((a, b) => a + b.sum, 0);
  const services = [];
  if (s.services.assembly) services.push({ key: 'assembly', name: 'Монтаж', sum: Math.max(total0, goods * PRICES.assemblyRate) });
  if (s.services.delivery) services.push({ key: 'delivery', name: 'Доставка', sum: PRICES.delivery });
  return { items, services, goods, total: goods + services.reduce((a, b) => a + b.sum, 0) };
}
export function doorPrice(s, styleAdd = 0) {
  const f = s.furn, L = doorLayout(f), q = f.qty, cl = doorCutList(f);
  const fac = find(FACADES, f.facadeMat), fin = FINISHES[f.finishF] || FINISHES.matte, hf = find(HANDLE_FINISHES, f.handleFinish);
  const items = [];
  const add = (key, name, note, sum) => { if (sum > 0) items.push({ key, name, note, sum }); };
  const m2 = L.leaves.reduce((a, l) => a + ((l.x1 - l.x0) * L.H) / 1e6, 0);
  const gm2 = L.leaves.reduce((a, l) => a + (l.glass ? ((l.glass.x1 - l.glass.x0) * (l.glass.y1 - l.glass.y0)) / 1e6 : 0), 0);
  const nl = L.leaves.length;
  add('leaf', 'Полотна', `${fac.name}, ${dn(f.facadeDecor)}, ${nl * q} шт., ${(m2 * q).toFixed(2)} м²`, q * (nl * DPRICE.leaf + m2 * fac.price * fin.mult));
  const sty = styleAdd;
  if (sty) add('style', 'Фрезеровка полотна', `${(m2 * q).toFixed(2)} м²`, m2 * q * sty);
  if (gm2) add('glass', f.dGlass === 'grid' ? 'Стекло в металлическом переплёте' : 'Стекло закалённое', `${(gm2 * q).toFixed(2)} м²`, gm2 * q * (f.dGlass === 'grid' ? DPRICE.grid : DPRICE.glass));
  const frame = find(DFRAMES, f.dFrame);
  if (!['slide'].includes(f.dLeaf)) add('frame', 'Коробка и наличники', `${frame.name}, ${q} компл.`, q * frame.price);
  else add('frame', 'Наличники проёма', `${q} компл.`, q * 16000);
  if (f.D > 100 && f.dFrame !== 'hidden' && f.dLeaf !== 'slide') add('dobor', 'Доборы', `стена ${f.D} мм`, q * DPRICE.dobor);
  const leafType = find(DLEAFS, f.dLeaf);
  if (leafType.price) add('mech', f.dLeaf === 'pocket' ? 'Пенал-кассета для двери' : 'Механизм раздвижной двери', `скрытый, с доводчиками, ${q} шт.`, q * leafType.price * (nl > 1 ? 1.6 : 1));
  const hingeN = L.leaves.filter(l => !l.slide).length * (L.H > 2150 ? 3 : 2);
  if (hingeN) { const h = find(DHINGES, f.dHinge); add('hinges', 'Петли', `${h.name}, ${hingeN * q} шт.`, hingeN * q * h.price); }
  const lock = find(DLOCKS, f.dLock);
  if (!L.leaves.some(l => l.slide)) add('lock', 'Замок', `${lock.name}, ${q} шт.`, q * lock.price);
  const dh = find(DHANDLES, f.dHandle);
  const handlesN = nl * (f.dLeaf === 'double' ? 1 : 1);
  add('handles', 'Ручки', `${dh.name}, ${hf.name.toLowerCase()}, ${handlesN * q} компл.`, handlesN * q * dh.price * hf.mult);
  add('seal', 'Уплотнитель и пена', `${q} компл.`, q * DPRICE.seal);
  const r = finishPrice(s, items, q * 25000);
  return { ...r, stats: { leaves: nl * q, m2: m2 * q }, cl };
}
export function stairPrice(s) {
  const f = s.furn, L = stairLayout(f), cl = stairCutList(f);
  const tr = find(STREADS, f.sTread), fr = find(SFRAMES, f.sFrame), rail = find(SRAILS, f.sRail);
  const items = [];
  const add = (key, name, note, sum) => { if (sum > 0) items.push({ key, name, note, sum }); };
  const tm2 = (L.steps.length * f.W * (L.going + 30)) / 1e6, lm2 = L.landings.reduce((a, l) => a + ((l.x1 - l.x0) * (l.z1 - l.z0)) / 1e6, 0);
  add('treads', 'Ступени', `${dn(f.sTread)}, ${L.steps.length} шт., ${tm2.toFixed(2)} м²`, tm2 * tr.price);
  if (lm2) add('landing', 'Площадка', `${lm2.toFixed(2)} м²`, lm2 * tr.price * SPRICE.landingK);
  add('frame', 'Каркас', `${fr.name}, ${L.n} подъёмов`, L.n * fr.price * (f.W / 900));
  if (f.sFrame === 'console') add('anchor', 'Усиление стены под консоли', 'закладные, химические анкеры', SPRICE.wallAnchor);
  if (f.sRiser === 'closed') add('riser', 'Подступенки', `${L.n} шт.`, (L.n * f.W * L.rise) / 1e6 * SPRICE.riser);
  const sides = f.sRailSide === 'both' ? 2 : 1;
  if (rail.price) add('rail', 'Ограждение и поручень', `${rail.name}, ${(L.runLen / 1000 * sides).toFixed(1)} м`, (L.runLen / 1000) * sides * rail.price);
  if (f.sLed) add('led', 'Подсветка ступеней', `${L.steps.length} светильников + блок`, L.steps.length * SPRICE.led + SPRICE.ledDriver);
  const r = finishPrice(s, items, Math.max(120000, L.n * 9000));
  return { ...r, stats: { steps: L.steps.length }, cl };
}

// ── Закупка ─────────────────────────────────────────────────
export function doorPurchase(s) {
  const f = s.furn, L = doorLayout(f), q = f.qty, out = [];
  const add = (group, name, qty, unit, note = '') => { if (qty > 0) out.push({ group, name, qty: Math.round(qty * 10) / 10, unit, note }); };
  const hingeN = L.leaves.filter(l => !l.slide).length * (L.H > 2150 ? 3 : 2);
  add('Фурнитура', find(DHINGES, f.dHinge).name, hingeN * q, 'шт.');
  if (!L.leaves.some(l => l.slide)) add('Фурнитура', `Замок: ${find(DLOCKS, f.dLock).name}`, q, 'шт.');
  add('Фурнитура', `${find(DHANDLES, f.dHandle).name}, ${find(HANDLE_FINISHES, f.handleFinish).name.toLowerCase()}`, L.leaves.length * q, 'компл.');
  if (f.dLeaf === 'slide') add('Механизмы', 'Скрытый механизм раздвижной двери с доводчиками', q * L.leaves.length, 'компл.');
  if (f.dLeaf === 'pocket') add('Механизмы', 'Пенал-кассета под полотно', q, 'шт.', `${L.W} × ${L.H}`);
  if (f.dLeaf === 'double') add('Фурнитура', 'Шпингалет торцевой', q, 'шт.');
  add('Монтаж', 'Пена монтажная', Math.ceil(q * 0.7), 'балл.');
  add('Монтаж', 'Уплотнитель контура', q * (2 * L.H + L.W) / 1000, 'м');
  add('Монтаж', 'Клинья, распорки', q, 'компл.');
  return out;
}
export function stairPurchase(s) {
  const f = s.furn, L = stairLayout(f), out = [];
  const add = (group, name, qty, unit, note = '') => { if (qty > 0) out.push({ group, name, qty: Math.round(qty * 10) / 10, unit, note }); };
  add('Крепёж', 'Анкер химический М12', L.flights.length * 6 + (f.sFrame === 'console' ? L.steps.length * 2 : 0), 'шт.');
  add('Крепёж', 'Болт М10 с гайкой (ступени к каркасу)', L.steps.length * 4, 'шт.');
  add('Отделка', 'Масло-воск для ступеней', Math.ceil(L.steps.length / 8), 'л');
  if (f.sRail !== 'none') add('Ограждение', 'Кронштейн поручня', Math.ceil(L.runLen / 900) * (f.sRailSide === 'both' ? 2 : 1), 'шт.');
  if (f.sRail === 'glass') add('Ограждение', 'Точечное крепление стекла', Math.ceil(L.runLen / 450) * (f.sRailSide === 'both' ? 2 : 1), 'шт.');
  if (f.sLed) { add('Подсветка', 'Светильник ступени 12 В', L.steps.length, 'шт.'); add('Подсветка', 'Блок питания + датчик движения', 1, 'компл.'); }
  return out;
}

// ── Себестоимость ───────────────────────────────────────────
export function dsCost(p) {
  const lines = [];
  const add = (name, note, sum) => { if (sum > 0) lines.push({ name, note, sum }); };
  const by = k => p.items.filter(i => k.includes(i.key)).reduce((a, i) => a + i.sum, 0);
  add('Полотна, ступени, каркас (заказ)', 'от розничной цены', by(['leaf', 'style', 'treads', 'landing', 'frame', 'riser', 'dobor']) * COST.facadeK);
  add('Стекло и ограждение', '', by(['glass', 'rail']) * COST.facadeK);
  add('Фурнитура и механизмы', '', by(['hinges', 'lock', 'handles', 'mech', 'seal', 'led', 'anchor']) * COST.hardwareK);
  add('Свои позиции', '', p.items.filter(i => i.extra).reduce((a, i) => a + i.sum, 0) * COST.extraK);
  add('Монтаж и доставка', 'оплата монтажникам', p.services.reduce((a, x) => a + x.sum, 0) * COST.servicesK);
  const total = lines.reduce((a, l) => a + l.sum, 0);
  return { lines, total, client: p.total, profit: p.total - total, margin: p.total ? (p.total - total) / p.total : 0 };
}

// ── Проверка ────────────────────────────────────────────────
export function doorChecks(f) {
  const L = doorLayout(f), out = [];
  const add = (level, text) => out.push({ level, text });
  const lw = L.leaves[0].x1 - L.leaves[0].x0;
  if (f.dLeaf !== 'double' && lw > 1000) add('warn', `Полотно ${Math.round(lw)} мм — шире 1000 мм тяжело для петель, лучше двустворчатая.`);
  if (f.dLeaf === 'double' && f.W < 1000) add('warn', 'Двустворчатая уже 1000 мм — створки по 500 мм неудобны для прохода.');
  if (f.W < 700 && f.dLeaf !== 'double') add('info', 'Полотно уже 700 мм — подходит для санузла и кладовой.');
  if (f.H > 2400) add('info', `Высокое полотно ${f.H} мм: нужен стабилизатор и 3 петли — учтено.`);
  if (f.dLeaf === 'pocket') add('info', `Пенал требует стену длиной от ${f.W * 2 + 100} мм рядом с проёмом и толщиной от 100 мм.`);
  if (f.dLeaf === 'pocket' && f.D < 100) add('error', 'Пенал не помещается в стену тоньше 100 мм.');
  if (f.dLeaf === 'hidden' && f.dHinge !== 'hidden') add('warn', 'Скрытой двери нужны скрытые петли.');
  if (f.dLock !== 'wc' && f.type === 'door-hidden') add('info', 'Для санузла выберите замок с фиксатором.');
  add('info', `Проём в стене под коробку: ${L.openW} × ${L.openH} мм (стена ${f.D} мм).`);
  if (!out.some(x => x.level === 'error' || x.level === 'warn')) add('ok', 'Критичных замечаний нет — можно заказывать.');
  return out;
}
export function stairChecks(f) {
  const L = stairLayout(f), out = [];
  const add = (level, text) => out.push({ level, text });
  add('info', `${L.n} подъёмов по ${Math.round(L.rise)} мм, проступь ${L.going} мм, уклон ${Math.round(L.angle)}°. Шаг 2h+b = ${Math.round(L.step2)} мм (удобно 600–640).`);
  if (L.rise > 190) add('warn', `Подъём ${Math.round(L.rise)} мм — круто, лучше до 180 мм.`);
  if (L.angle > 42) add('warn', `Уклон ${Math.round(L.angle)}° — крутая лестница, удобнее 30–40°.`);
  if (f.W < 800) add('warn', `Ширина марша ${f.W} мм — узко, вдвоём не разойтись (норма от 800–900 мм).`);
  if (f.sFrame === 'console' && f.sShape !== 'straight') add('warn', 'Консольная лестница держится на стене — марш, не прилегающий к стене, нужно усилить скрытым косоуром.');
  if (f.sFrame === 'console') add('info', 'Консольные ступени — только в несущую стену из бетона или кирпича.');
  if (f.sRail === 'none') add('warn', 'Без ограждения лестница опасна для детей — нормы требуют ограждение высотой 900 мм.');
  if (f.sRiser === 'open') add('info', 'Открытые подступенки: если в доме маленькие дети — просвет больше 100 мм, лучше закрыть.');
  add('info', `Длина в плане ${Math.round(L.len)} мм, глубина ${Math.round(L.depth)} мм. Проём в перекрытии — от ${Math.round(Math.min(L.len, (L.going * (L.n - 1))))} мм.`);
  if (!out.some(x => x.level === 'error' || x.level === 'warn')) add('ok', 'Критичных замечаний нет — можно делать замер.');
  return out;
}

export function doorText(f) {
  const fac = find(FACADES, f.facadeMat);
  return {
    doors: `${find(DLEAFS, f.dLeaf).name.toLowerCase()}, ${find(DGLASS, f.dGlass).name.toLowerCase()}, ${f.qty} шт.`,
    facade: `${fac.name}, ${dn(f.facadeDecor)}`,
    body: find(DFRAMES, f.dFrame).name,
    base: `стена ${f.D} мм`,
    top: `${find(DHINGES, f.dHinge).name}, замок: ${find(DLOCKS, f.dLock).name.toLowerCase()}`,
    handle: `${find(DHANDLES, f.dHandle).name}, ${find(HANDLE_FINISHES, f.handleFinish).name.toLowerCase()}`,
  };
}
export function stairText(f) {
  const L = stairLayout(f);
  return {
    doors: `${find(SSHAPES, f.sShape).name}, ${L.n} подъёмов по ${Math.round(L.rise)} мм`,
    facade: `ступени: ${dn(f.sTread)}${f.sRiser === 'closed' ? ', закрытые подступенки' : ''}`,
    body: `${find(SFRAMES, f.sFrame).name}, ${find(SMETALS, f.sMetal).name.toLowerCase()}`,
    base: `высота этажа ${f.H} мм`,
    top: `ограждение: ${find(SRAILS, f.sRail).name.toLowerCase()}${f.sRailSide === 'both' ? ', с двух сторон' : ''}`,
    handle: f.sLed ? 'подсветка ступеней' : 'без подсветки',
  };
}
