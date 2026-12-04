// Модель гарнитура: состояние, раскладка по стенам и расчёт цены.
import {
  PRICES, BODIES, EDGES, BACKS, FACADES, FINISHES, STYLES, TOPS, APRONS,
  HINGES, RUNNERS, LIFTS, HANDLES, HANDLE_FINISHES, MODULE_TYPES,
  LIGHTS, CORNICES, PLINTH_COLORS, END_PANEL_PRICE, WALL_COLORS, FLOORS,
  ISLAND_MODES, PENDANTS, ISLAND_PRICES, DECORS, RADII, COOKTOPS, HOODS, UPPER_VARIANTS,
  DRAWER_LAYOUTS, UPPER_TYPES,
} from './config.js';

let seq = 0;
export const newId = () => 'm' + Date.now().toString(36) + (seq++).toString(36);
const mod = (type, w) => ({ id: newId(), type, w });

export const find = (list, id) => list.find(x => x.id === id) || list[0];

// ── Начинка модуля (задаётся в конструкторе, иначе — по умолчанию) ──
export const drawerPlan = m => (DRAWER_LAYOUTS.find(x => x.id === m.dl) || DRAWER_LAYOUTS[0]).plan;
export const doorsOf = (m, w = m.w) => (m.doors === 1 || m.doors === 2 ? m.doors : doorCount(w));
const DEFAULT_SHELVES = { doors: 1, open: 1, corner: 1, tall: 4 };
// Число открытых полок над модулем верхнего ряда
export const openShelfN = m => (m.utype && Number.isInteger(m.shelves) && m.shelves > 0 ? Math.min(m.shelves, 5) : 3);
export const shelvesOf = m => (Number.isInteger(m.shelves) ? m.shelves : DEFAULT_SHELVES[m.type] ?? 0);
// Сторона петель одиночной двери: L/R — как смотреть на фасад; на стене B начало стены справа
export function hingeSide(key, m, auto) {
  if (m.hinge !== 'L' && m.hinge !== 'R') return auto;
  return (m.hinge === 'L') === (key !== 'B') ? 'start' : 'end';
}
// Модуль верхнего ряда → «модуль» для общих построителей (3D, детали, цена)
export const upperAsModule = u => ({
  ...u, utype: u.type,
  type: { cab: 'doors', glass: 'doors', open: 'doors', hood: 'cooktop', corner: 'corner' }[u.type] || 'doors',
  up: { glass: 'glass', open: 'open' }[u.type] || 'auto',
});
export function upperCornerAllowed(s, key, i, n) {
  if (key !== 'A' || s.layout === 'straight') return false;
  return i === 0 || (s.layout === 'U' && i === n - 1);
}
// Верхний ряд по текущим нижним модулям — стартовая точка для ручной сборки
export function upperFromLower(s, key) {
  const out = [];
  const push = (type, w) => {
    const last = out[out.length - 1];
    if (type === 'gap' && last?.type === 'gap') { last.w += w; return; }
    out.push({ id: newId(), type, w });
  };
  for (const m of s.walls[key]) {
    if (!isCounter(m.type) || m.type === 'filler') { push('gap', m.w); continue; }
    if (m.type === 'cooktop') push('hood', m.w);
    else if (m.type === 'corner') push('corner', m.w);
    else if (m.up === 'none') push('gap', m.w);
    else if (m.up === 'open' || m.type === 'radius') push('open', m.w);
    else if (m.up === 'glass') push('glass', m.w);
    else push('cab', m.w);
  }
  return out;
}
// Безопасное копирование настроек начинки из чужого ввода
const CFG_KEYS = ['dl', 'doors', 'hinge', 'shelves', 'accent', 'up'];
export function cleanCfg(src, upper = false) {
  const o = {};
  if (!src || typeof src !== 'object') return o;
  if (src.accent === true) o.accent = true;
  if (src.doors === 1 || src.doors === 2) o.doors = src.doors;
  if (src.hinge === 'L' || src.hinge === 'R') o.hinge = src.hinge;
  if (Number.isInteger(src.shelves) && src.shelves >= 0 && src.shelves <= 6) o.shelves = src.shelves;
  if (!upper && DRAWER_LAYOUTS.some(x => x.id === src.dl)) o.dl = src.dl;
  if (!upper && UPPER_VARIANTS.some(u => u.id === src.up) && src.up !== 'auto') o.up = src.up;
  return o;
}
void CFG_KEYS;

export function wallsFor(layout) {
  return layout === 'straight' ? ['A'] : layout === 'L' ? ['A', 'B'] : ['A', 'B', 'C'];
}

// Боковые стены (B, C) начинаются после глубины модулей стены A — угол занят ею.
export function wallStart(s, key) {
  return key === 'A' ? 0 : s.dims.depth;
}
export function usableLength(s, key) {
  return s.lengths[key] - wallStart(s, key);
}

export function minWidth(s, type) {
  if (type === 'corner') return s.dims.depth + 300;
  return MODULE_TYPES[type].min;
}

// Может ли модуль с индексом i на стене key быть угловым
export function cornerAllowed(s, key, i) {
  if (key !== 'A' || s.layout === 'straight') return false;
  const n = s.walls.A.length;
  return i === 0 || (s.layout === 'U' && i === n - 1);
}

const SEQ = {
  straight: {
    A: { head: [['drawers', 400], ['sink', 800], ['dishwasher', 600], ['cooktop', 600]], tail: [['fridge', 600]] },
  },
  L: {
    A: { head: [['corner', 1000], ['sink', 800], ['dishwasher', 450]], tail: [] },
    B: { head: [['drawers', 400], ['cooktop', 600]], tail: [['fridge', 600]] },
  },
  U: {
    A: { head: [['corner', 1000], ['sink', 800]], tail: [['corner', 1000]] },
    B: { head: [['cooktop', 600], ['drawers', 400]], tail: [] },
    C: { head: [['drawers', 600]], tail: [['tall', 600]] },
  },
};

export function autofillWall(s, key) {
  const plan = SEQ[s.layout][key];
  let rem = usableLength(s, key);
  const head = [], tail = [];
  const fit = (list, out) => {
    for (const [t, w0] of list) {
      const w = t === 'corner' ? Math.max(w0, minWidth(s, 'corner') + 20) : w0;
      if (w <= rem) { out.push(mod(t, w)); rem -= w; }
    }
  };
  fit(plan.head, head);
  fit(plan.tail, tail);
  const mid = [];
  let k = 0;
  while (rem >= 300) {
    let w = rem <= 600 ? rem : rem < 900 ? rem / 2 : 600;
    w = Math.floor(w / 50) * 50;
    mid.push(mod(k++ % 2 ? 'drawers' : 'doors', w));
    rem -= w;
  }
  // небольшой остаток отдаём обычному модулю, чтобы не было планки в неудачном месте
  if (rem > 0) {
    const flex = [...mid, ...head].reverse().find(m => ['doors', 'drawers', 'sink', 'open'].includes(m.type) && m.w + rem <= MODULE_TYPES[m.type].max);
    if (flex) flex.w += rem;
  }
  s.walls[key] = [...head, ...mid, ...tail];
}

export function autofillAll(s) {
  for (const key of ['A', 'B', 'C']) s.walls[key] = [];
  for (const key of wallsFor(s.layout)) autofillWall(s, key);
}

export function defaultState() {
  const s = {
    v: 1,
    name: 'Мой первый расчёт',
    step: 0,
    layout: 'L',
    lengths: { A: 2800, B: 2600, C: 2000 },
    dims: { plinth: 100, lowerH: 720, depth: 580, apron: 600, upperH: 720, upperD: 320, uppers: true, upperMode: 'standard', ceiling: 2700 },
    walls: { A: [], B: [], C: [] },
    upFree: { A: false, B: false, C: false }, // верхний ряд собран вручную
    upWalls: { A: [], B: [], C: [] },
    modulesTouched: false,
    hw: { hinge: 'blum-clipbm', runner: 'blum-antaro', lift: 'none', handle: 'bracket', handleFinish: 'black', handleSize: 160, handleOrient: 'v' },
    finish: {
      facadeMat: 'paint', facadeDecor: 'sage', facadeStyle: 'flat', facadeFinish: 'matte', glassUppers: false,
      bodyMat: 'eg16', bodyDecor: 'oak-craft', edge: 'pvc1', back: 'hdf',
      topMat: 'ldsp38', topDecor: 'walnut',
      apron: 'none',
    },
    design: {
      twoTone: false, upperDecor: 'white', light: 'none', cornice: 'none',
      endPanels: false, plinth: 'dark', wall: 'cream', floor: 'tile',
      radiusLower: 0, radiusUpper: 0,
      accentDecor: 'ral6011', customHex: '#8fa58a', decorItems: true,
    },
    tech: { cooktop: 'induction', hood: 'built', ovenUnder: true, apronExtra: 0 },
    extras: [], // свои позиции сметы: { name, qty, price }
    island: {
      on: false, length: 1800, depth: 900, gap: 1000, shift: 0, mode: 'storage',
      seating: true, waterfall: false, decor: 'same', pendants: 2, pendantStyle: 'black',
    },
    services: { assembly: true, delivery: true },
  };
  autofillAll(s);
  return s;
}

// Приводит выбор к допустимому (например, декор, которого нет у материала)
export function normalize(s) {
  const f = s.finish;
  const cd = DECORS.find(x => x.id === 'custom');
  if (cd && /^#[0-9a-f]{6}$/i.test(s.design.customHex || '')) { cd.hex = s.design.customHex.toLowerCase(); cd.name = `Свой цвет ${cd.hex.toUpperCase()}`; }
  const fix = (list, matKey, decorKey) => {
    const m = find(list, f[matKey]);
    f[matKey] = m.id;
    if (!m.decors.includes(f[decorKey])) f[decorKey] = m.decors[0];
  };
  fix(FACADES, 'facadeMat', 'facadeDecor');
  fix(BODIES, 'bodyMat', 'bodyDecor');
  fix(TOPS, 'topMat', 'topDecor');
  const fac = find(FACADES, f.facadeMat);
  if (!fac.styles.includes(f.facadeStyle)) f.facadeStyle = fac.styles[0];
  if (!fac.finishes.includes(f.facadeFinish)) f.facadeFinish = fac.finishes[0];
  f.edge = find(EDGES, f.edge).id;
  f.back = find(BACKS, f.back).id;
  f.apron = find(APRONS, f.apron).id;
  for (const [k, list] of [['hinge', HINGES], ['runner', RUNNERS], ['lift', LIFTS], ['handle', HANDLES]]) s.hw[k] = find(list, s.hw[k]).id;
  if (!['standard', 'ceiling', 'two'].includes(s.dims.upperMode)) s.dims.upperMode = 'standard';
  const h = find(HANDLES, s.hw.handle);
  s.hw.handleFinish = find(HANDLE_FINISHES, s.hw.handleFinish).id;
  if (h.sizes.length && !h.sizes.includes(s.hw.handleSize)) {
    s.hw.handleSize = h.sizes.reduce((a, b) => (Math.abs(b - s.hw.handleSize) < Math.abs(a - s.hw.handleSize) ? b : a));
  }
  if (!['v', 'h'].includes(s.hw.handleOrient)) s.hw.handleOrient = 'v';
  const g = s.design;
  for (const [k, list] of [['light', LIGHTS], ['cornice', CORNICES], ['plinth', PLINTH_COLORS], ['wall', WALL_COLORS], ['floor', FLOORS]]) g[k] = find(list, g[k]).id;
  for (const k of ['radiusLower', 'radiusUpper']) g[k] = find(RADII, g[k]).id;
  s.tech.cooktop = find(COOKTOPS, s.tech.cooktop).id;
  s.tech.hood = find(HOODS, s.tech.hood).id;
  const I = s.island;
  I.mode = find(ISLAND_MODES, I.mode).id;
  I.pendantStyle = find(PENDANTS, I.pendantStyle).id;
  if (I.decor !== 'same' && !DECORS.some(x => x.id === I.decor)) I.decor = 'same';
  if (I.decor !== 'same' && !fac.decors.includes(I.decor)) I.decor = 'same';
  I.depth = Math.max(I.depth, s.dims.depth + 20);
  if (!fac.decors.includes(g.upperDecor)) g.upperDecor = fac.decors.find(x => x !== f.facadeDecor) || fac.decors[0];
  if (!fac.decors.includes(g.accentDecor)) g.accentDecor = fac.decors.find(x => x !== f.facadeDecor && x !== g.upperDecor) || fac.decors[0];
  for (const key of ['A', 'B', 'C']) {
    s.walls[key] = (s.walls[key] || []).filter(m => Object.hasOwn(MODULE_TYPES, m.type));
    s.walls[key].forEach((m, i) => {
      if (m.type === 'corner' && !cornerAllowed(s, key, i)) m.type = 'doors';
      if (m.up && !UPPER_VARIANTS.some(u => u.id === m.up)) delete m.up;
      if (m.accent !== true) delete m.accent;
    });
    if (!s.upFree) s.upFree = { A: false, B: false, C: false };
    if (!s.upWalls) s.upWalls = { A: [], B: [], C: [] };
    s.upWalls[key] = (s.upWalls[key] || []).filter(u => Object.hasOwn(UPPER_TYPES, u.type));
    const n = s.upWalls[key].length;
    s.upWalls[key].forEach((u, i) => { if (u.type === 'corner' && !upperCornerAllowed(s, key, i, n)) u.type = 'cab'; });
    if (!wallsFor(s.layout).includes(key)) s.upFree[key] = false;
  }
}

// Все высоты в мм. upperMode: standard — обычные верхние, ceiling — верхние до потолка,
// two — обычные верхние + второй ряд (антресоли) до потолка
// ── Безопасная загрузка состояния ──────────────────────────
// Данные из ссылки «Поделиться» или из хранилища браузера — чужой ввод.
// Берём только известные поля, числа приводим к числам в допустимых пределах,
// строки-идентификаторы сверяем со справочниками, id модулей создаём заново.
const num = (v, min, max, def) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def;
};
const pick = (v, allowed, def) => (allowed.includes(v) ? v : def);
const idStr = v => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : '');
const bool = (v, def) => (typeof v === 'boolean' ? v : def);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

const DIM_LIMITS = {
  plinth: [60, 160], lowerH: [600, 900], depth: [450, 650], apron: [450, 800],
  upperH: [360, 960], upperD: [250, 400], ceiling: [2400, 3300],
};

export function sanitize(raw) {
  const s = defaultState();
  raw = obj(raw);
  if (typeof raw.name === 'string') {
    const name = raw.name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60);
    if (name) s.name = name;
  }
  s.step = num(raw.step, 0, 8, 0);
  s.layout = pick(raw.layout, ['straight', 'L', 'U'], s.layout);
  const L = obj(raw.lengths);
  for (const k of ['A', 'B', 'C']) s.lengths[k] = num(L[k], 1200, 6000, s.lengths[k]);
  const D = obj(raw.dims);
  for (const [k, [min, max]] of Object.entries(DIM_LIMITS)) s.dims[k] = num(D[k], min, max, s.dims[k]);
  s.dims.uppers = bool(D.uppers, s.dims.uppers);
  s.dims.upperMode = pick(D.upperMode, ['standard', 'ceiling', 'two'], s.dims.upperMode);

  autofillAll(s);
  const W = obj(raw.walls);
  for (const k of wallsFor(s.layout)) {
    if (!Array.isArray(W[k])) continue;
    s.walls[k] = W[k].slice(0, 40)
      .filter(m => m && typeof m.type === 'string' && Object.hasOwn(MODULE_TYPES, m.type))
      .map(m => ({ id: newId(), type: m.type, w: num(m.w, 20, 1300, 600), ...cleanCfg(m) }));
  }
  const UF = obj(raw.upFree), UW = obj(raw.upWalls);
  for (const k of wallsFor(s.layout)) {
    s.upFree[k] = bool(UF[k], false);
    if (!Array.isArray(UW[k])) continue;
    s.upWalls[k] = UW[k].slice(0, 40)
      .filter(u => u && typeof u.type === 'string' && Object.hasOwn(UPPER_TYPES, u.type))
      .map(u => ({ id: newId(), type: u.type, w: num(u.w, 50, 4000, 600), ...cleanCfg(u, true) }));
  }
  s.modulesTouched = bool(raw.modulesTouched, false);

  const hw = obj(raw.hw), f = obj(raw.finish), sv = obj(raw.services);
  for (const k of ['hinge', 'runner', 'lift', 'handle', 'handleFinish', 'handleOrient']) if (idStr(hw[k])) s.hw[k] = hw[k];
  s.hw.handleSize = num(hw.handleSize, 32, 600, s.hw.handleSize);
  const dg = obj(raw.design);
  for (const k of ['upperDecor', 'accentDecor', 'light', 'cornice', 'plinth', 'wall', 'floor']) if (idStr(dg[k])) s.design[k] = dg[k];
  if (typeof dg.customHex === 'string' && /^#[0-9a-f]{6}$/i.test(dg.customHex)) s.design.customHex = dg.customHex.toLowerCase();
  s.design.decorItems = bool(dg.decorItems, s.design.decorItems);
  s.design.twoTone = bool(dg.twoTone, s.design.twoTone);
  s.design.endPanels = bool(dg.endPanels, s.design.endPanels);
  s.design.radiusLower = num(dg.radiusLower, 0, 100, 0);
  s.design.radiusUpper = num(dg.radiusUpper, 0, 100, 0);
  const tc = obj(raw.tech);
  for (const k of ['cooktop', 'hood']) if (idStr(tc[k])) s.tech[k] = tc[k];
  s.tech.ovenUnder = bool(tc.ovenUnder, s.tech.ovenUnder);
  s.tech.apronExtra = num(tc.apronExtra, 0, 4, 0);
  if (Array.isArray(raw.extras)) {
    s.extras = raw.extras.slice(0, 30).map(obj).map(x => ({
      name: typeof x.name === 'string' ? x.name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60) : '',
      qty: num(x.qty, 1, 999, 1),
      price: num(x.price, 0, 10000000, 0),
    })).filter(x => x.name);
  }
  const isl = obj(raw.island), I = s.island;
  I.on = bool(isl.on, I.on);
  I.length = num(isl.length, 900, 4000, I.length);
  I.depth = num(isl.depth, 600, 1400, I.depth);
  I.gap = num(isl.gap, 800, 1500, I.gap);
  I.shift = num(isl.shift, -2000, 2000, I.shift);
  I.pendants = num(isl.pendants, 0, 4, I.pendants);
  for (const k of ['mode', 'decor', 'pendantStyle']) if (idStr(isl[k])) I[k] = isl[k];
  I.seating = bool(isl.seating, I.seating);
  I.waterfall = bool(isl.waterfall, I.waterfall);
  for (const k of ['facadeMat', 'facadeDecor', 'facadeStyle', 'facadeFinish', 'bodyMat', 'bodyDecor', 'edge', 'back', 'topMat', 'topDecor', 'apron']) {
    if (idStr(f[k])) s.finish[k] = f[k];
  }
  s.finish.glassUppers = bool(f.glassUppers, s.finish.glassUppers);
  s.services.assembly = bool(sv.assembly, s.services.assembly);
  s.services.delivery = bool(sv.delivery, s.services.delivery);
  normalize(s); // недопустимые id заменяются на первые из справочника
  return s;
}

export function heights(d, topThickness) {
  const lowerTop = d.plinth + d.lowerH;
  const counter = lowerTop + topThickness;
  const upperBottom = counter + d.apron;
  let upperH = d.upperH, mezzH = 0;
  if (d.uppers && d.upperMode === 'ceiling') upperH = Math.max(300, d.ceiling - upperBottom);
  if (d.uppers && d.upperMode === 'two') {
    upperH = Math.min(d.upperH, d.ceiling - upperBottom - 250);
    mezzH = Math.max(0, d.ceiling - upperBottom - upperH);
  }
  const upperTop = upperBottom + upperH;
  return { lowerTop, counter, upperBottom, upperH, upperTop, mezzH, top: upperTop + mezzH };
}

// Подъёмники ставятся на шкафы высотой до ~1040 мм
export const LIFT_MAX_H = 1040;

// Раскладка: для каждой стены — начало, направление, нормаль внутрь комнаты и модули со смещениями (мм)
export function geometry(s) {
  return wallsFor(s.layout).map(key => {
    let start, dir, n;
    if (key === 'A') { start = [0, 0]; dir = [1, 0]; n = [0, 1]; }
    if (key === 'B') { start = [0, 0]; dir = [0, 1]; n = [1, 0]; }
    if (key === 'C') { start = [s.lengths.A, 0]; dir = [0, 1]; n = [-1, 0]; }
    const offset0 = wallStart(s, key);
    let off = offset0;
    const list = s.walls[key];
    const mods = list.map((m, i) => {
      const r = { ...m, offset: off, cornerSide: m.type === 'corner' ? (i === 0 ? 'start' : 'end') : null };
      off += m.w;
      return r;
    });
    let uo = offset0;
    const upList = s.upFree?.[key] && s.dims.uppers ? s.upWalls[key] || [] : null;
    const ups = upList ? upList.map((u, i) => {
      const r = { ...u, offset: uo, cornerSide: u.type === 'corner' ? (i === 0 ? 'start' : 'end') : null };
      uo += u.w;
      return r;
    }) : null;
    return {
      key, start, dir, n, offset0,
      length: s.lengths[key],
      usable: s.lengths[key] - offset0,
      used: off - offset0,
      mods, ups, upUsed: uo - offset0,
    };
  });
}

// Открытые торцы гарнитура — сюда ставятся декоративные боковины.
// Возвращает стену, точку вдоль стены (мм) и направление наружу (-1 — к началу, 1 — к концу).
export function runEnds(s) {
  const ends = [];
  for (const w of geometry(s)) {
    const open = s.layout === 'straight' || (s.layout === 'L') || w.key !== 'A';
    if (s.layout === 'straight') ends.push({ wall: w, at: w.offset0, dir: -1 });
    if (open && w.mods.length) ends.push({ wall: w, at: w.offset0 + w.used, dir: 1 });
  }
  return ends;
}

// Цена одной ручки с учётом длины и отделки
export function handleUnitPrice(hw) {
  const h = find(HANDLES, hw.handle), fin = find(HANDLE_FINISHES, hw.handleFinish);
  const sizeK = h.sizes.length ? Math.max(0.8, 1 + (hw.handleSize - 128) / 400) : 1;
  return h.price * (h.push ? 1 : fin.mult) * sizeK;
}

// Середина свободного места между боковыми рядами — туда по умолчанию ставится остров
export function islandFree(s) {
  const side = s.dims.depth + s.island.gap;
  const x0 = s.layout === 'straight' ? 0 : side;
  const x1 = s.layout === 'U' ? s.lengths.A - side : s.lengths.A;
  return { x0, x1 };
}
const islandCenter = s => { const f = islandFree(s); return (f.x0 + f.x1) / 2; };

// Остров: модули вдоль длины, мойка или варочная по центру
export function islandLayout(s) {
  const I = s.island;
  const split = (n, startK = 0) => {
    const out = [];
    let r = n, k = startK;
    while (r >= 300) {
      let w = r <= 600 ? r : r < 900 ? r / 2 : 600;
      w = Math.floor(w / 50) * 50;
      out.push(mod(k++ % 2 ? 'doors' : 'drawers', w));
      r -= w;
    }
    if (r > 0 && out.length) out[out.length - 1].w += r;
    return out;
  };
  const center = I.mode === 'sink' ? mod('sink', 800) : I.mode === 'cooktop' ? mod('cooktop', 600) : null;
  let mods;
  if (center && I.length >= center.w + 600) {
    const rest = I.length - center.w, left = Math.floor(rest / 2 / 50) * 50;
    mods = [...split(left), center, ...split(rest - left).reverse()];
  } else mods = split(I.length);
  let off = 0;
  for (const m of mods) { m.offset = off; off += m.w; }
  const overhang = I.depth - s.dims.depth - 20;
  return {
    mods, length: off, depth: I.depth, overhang,
    x: islandCenter(s) + I.shift,                     // центр острова по оси стены A, мм
    zBack: s.dims.depth + I.gap + s.dims.depth,       // тыльная сторона модулей, мм от стены A
    seats: I.seating && overhang >= 250 ? Math.max(1, Math.floor(off / 600)) : 0,
  };
}

export const doorCount = w => (w >= 500 ? 2 : 1);
export const hingesFor = h => (h > 1600 ? 4 : h > 900 ? 3 : 2); // по высоте двери, мм
// Модули, над которыми идёт столешница (и верхние шкафы)
export const isCounter = t => !['tall', 'fridge', 'fridgeIn', 'ovenTall'].includes(t);
const hingesPerDoor = h => (h > 1.6 ? 4 : h > 0.9 ? 3 : 2);

export function price(s) {
  const f = s.finish, d = s.dims;
  const body = find(BODIES, f.bodyMat);
  const edge = find(EDGES, f.edge);
  const back = find(BACKS, f.back);
  const facade = find(FACADES, f.facadeMat);
  const finish = FINISHES[f.facadeFinish] || FINISHES.matte;
  const style = STYLES[f.facadeStyle] || STYLES.flat;
  const top = find(TOPS, f.topMat);
  const apron = find(APRONS, f.apron);
  const hinge = find(HINGES, s.hw.hinge);
  const runner = find(RUNNERS, s.hw.runner);
  const lift = find(LIFTS, s.hw.lift);
  const handle = find(HANDLES, s.hw.handle);
  const H = heights(d, top.thickness);
  const m = v => v / 1000;

  const st = { carcass: 0, back: 0, edge: 0, facade: 0, glass: 0, hinges: 0, drawers: 0, lifts: 0, fronts: 0, frontsLow: 0, frontsUp: 0, top: 0, cutouts: 0, plinth: 0, upperRun: 0, legs: 0, radius: 0 };
  let upperMode = false; // считаем фасады верхних шкафов отдельно — для скругления
  const box = (w, h, dp, shelves = 1) => {
    st.carcass += 2 * h * dp + (2 + shelves) * w * dp;
    st.edge += 2 * h + (2 + shelves) * w;
    st.back += w * h;
  };
  const doors = (w, h, n = doorCount(w)) => {
    st.facade += w * h;
    st.hinges += n * hingesPerDoor(h);
    st.fronts += n;
    if (upperMode) st.frontsUp += n; else st.frontsLow += n;
  };
  // фасад верхнего шкафа: подъёмник (одна створка) или дверцы на петлях
  const upperFront = (w, h, n, glass) => {
    if (glass) { st.glass += w * h; st.facade -= w * h; }
    if (lift.id !== 'none' && h * 1000 <= LIFT_MAX_H) {
      st.facade += w * h; st.lifts += 1; st.fronts += 1; st.frontsUp += 1;
    } else doors(w, h, n);
  };

  const addModule = (mo, withUppers = true, withTop = true, lower = true) => {
    const w = m(mo.w), D = m(d.depth), h = m(d.lowerH);
    const counterRun = isCounter(mo.type);
    const nD = doorsOf(mo);
    if (lower) switch (mo.type) {
      case 'doors': box(w, h, D, shelvesOf(mo)); doors(w, h, nD); break;
      case 'sink': box(w, h, D, 0); doors(w, h, nD); st.cutouts++; break;
      case 'drawers':
        box(w, h, D, 0);
        for (const [kind, k] of drawerPlan(mo)) {
          if (kind === 'door') doors(w, h * k, nD);
          else { st.facade += w * h * k; st.drawers += 1; st.fronts += 1; st.frontsLow += 1; }
        }
        break;
      case 'filler': st.facade += w * h; break;
      case 'cooktop':
        box(w, h, D, 0); st.cutouts++;
        if (s.tech.ovenUnder) { st.facade += w * 0.12; st.drawers += 1; st.fronts += 1; st.frontsLow += 1; }
        else { st.facade += w * h; st.drawers += 3; st.fronts += 3; st.frontsLow += 3; }
        break;
      case 'washer': st.facade += w * h; st.fronts += 1; st.frontsLow += 1; break;
      case 'wine': box(w, h, D, 0); st.glass += w * h * 0.8; st.fronts += 1; st.hinges += 2; break;
      case 'radius': box(w, h, D, 2); st.radius += 1; break;
      case 'ovenTall': {
        const th = m(H.top - d.plinth);
        box(w, th, D, 2);
        st.facade += w * 0.7; st.drawers += 2; st.fronts += 2; st.frontsLow += 2;
        const rest = th - 0.7 - 0.6 - 0.38;
        if (rest > 0.15) doors(w, rest, 1);
        break;
      }
      case 'dishwasher': st.facade += w * h; st.fronts += 1; st.frontsLow += 1; break;
      case 'open': box(w, h, D, shelvesOf(mo)); break;
      case 'corner': box(w, h, D, shelvesOf(mo)); doors(w - D, h, 1); break;
      case 'tall': {
        const th = m(H.top - d.plinth);
        box(w, th, D, shelvesOf(mo));
        doors(w, h, nD);
        doors(w, m(H.upperTop - d.plinth) - h, nD);
        if (H.mezzH) doors(w, m(H.mezzH), nD);
        break;
      }
      case 'fridge': break;
      case 'fridgeIn': {
        const th = m(H.top - d.plinth);
        box(w, th, D, 0);
        doors(w, 0.72, 1); doors(w, 1.05, 1);
        if (th - 1.77 > 0.2) doors(w, th - 1.77, 1);
        break;
      }
    }
    if (lower) {
      if (mo.type !== 'fridge' && mo.type !== 'filler') st.legs += 4;
      if (counterRun) { if (withTop) st.top += w; st.plinth += w; }
      else if (mo.type !== 'fridge') st.plinth += w;
    }

    if (withUppers && d.uppers && mo.type === 'filler') st.facade += w * m(H.upperH + H.mezzH);
    else if (withUppers && d.uppers && counterRun) {
      upperMode = true;
      const uh = m(H.upperH), UD = m(d.upperD), mh = m(H.mezzH);
      const upSh = mo.utype && Number.isInteger(mo.shelves) ? mo.shelves : 1;
      const freeHood = mo.type === 'cooktop' && ['dome', 'slanted'].includes(s.tech.hood);
      const variant = mo.up || 'auto';
      if (freeHood || variant === 'none') {
        // над плитой — купольная/наклонная вытяжка или пустая стена
      } else if (variant === 'open' && !['cooktop', 'radius', 'corner'].includes(mo.type)) {
        { const n = openShelfN(mo); st.carcass += n * w * UD; st.edge += n * w; st.openShelves = (st.openShelves || 0) + n; }
      } else if (mo.type === 'radius') {
        box(w, uh, UD, 2); st.radius += 1;
      } else if (mo.type === 'cooktop' && s.tech.hood === 'built') {
        const hh = Math.max(0.3, uh * 0.45);
        box(w, hh, UD, 0); upperFront(w, hh, 1, false);
      } else if (mo.type === 'corner') {
        box(w, uh, UD); doors(w - UD, uh, 1);
      } else {
        box(w, uh, UD, upSh); upperFront(w, uh, nD, variant === 'glass' || f.glassUppers);
      }
      if (mh > 0 && mo.type !== 'radius' && !freeHood && variant !== 'none') { box(w, mh, UD, 0); upperFront(w, mh, nD, false); }
      if (variant !== 'none' && !freeHood) st.upperRun += w;
      upperMode = false;
    }

  };
  for (const wall of geometry(s)) {
    for (const mo of wall.mods) addModule(mo, !wall.ups);
    if (wall.ups) for (const u of wall.ups) if (u.type !== 'gap') addModule(upperAsModule(u), true, false, false);
  }

  // остров: модули без верхних шкафов, столешница считается отдельно
  const isl = s.island.on ? islandLayout(s) : null;
  if (isl) for (const mo of isl.mods) addModule(mo, false, false);

  const apronM2 = apron.price ? st.top * m(d.apron) : 0;
  const facadeM2Price = facade.price * finish.mult + style.add;
  const backPrice = back.price ?? body.price;
  let handlesCost, handlesNote;
  const hFin = find(HANDLE_FINISHES, s.hw.handleFinish);
  const unit = handleUnitPrice(s.hw);
  if (handle.perMeter) {
    const run = st.top + st.upperRun * (H.mezzH ? 2 : 1);
    handlesCost = run * unit;
    handlesNote = `${handle.name}, ${hFin.name.toLowerCase()}, ${run.toFixed(1)} м`;
  } else if (handle.push) {
    handlesCost = st.fronts * unit;
    handlesNote = `${handle.brand} ${handle.name}, ${st.fronts} шт.`;
  } else {
    handlesCost = st.fronts * unit;
    handlesNote = `${handle.name}${handle.sizes.length ? ` ${s.hw.handleSize} мм` : ''}, ${hFin.name.toLowerCase()}, ${st.fronts} шт.`;
  }

  // дизайн
  const g = s.design;
  const light = find(LIGHTS, g.light), cornice = find(CORNICES, g.cornice), plinthC = find(PLINTH_COLORS, g.plinth);
  const ends = g.endPanels ? runEnds(s).length : 0;
  const endM2 = ends * (m(d.depth) * m(d.plinth + d.lowerH) + (d.uppers ? m(d.upperD) * m(H.upperH + H.mezzH) : 0));
  const design = [];
  if (light.price && d.uppers && st.upperRun) design.push({ key: 'light', name: 'Подсветка рабочей зоны', note: `${light.name}, ${st.upperRun.toFixed(1)} м`, sum: st.upperRun * light.price });
  if (cornice.price && d.uppers && st.upperRun) design.push({ key: 'cornice', name: 'Карниз', note: `${cornice.name}, ${st.upperRun.toFixed(1)} м`, sum: st.upperRun * cornice.price });
  if (ends) design.push({ key: 'ends', name: 'Декоративные боковины', note: `${ends} шт., ${endM2.toFixed(1)} м²`, sum: endM2 * (facade.price * finish.mult + style.add) * END_PANEL_PRICE });
  if (plinthC.price) design.push({ key: 'plinthC', name: 'Цоколь алюминиевый', note: `${st.plinth.toFixed(1)} м`, sum: st.plinth * plinthC.price });
  const rL = find(RADII, g.radiusLower), rU = find(RADII, g.radiusUpper);
  const radN = (rL.price ? st.frontsLow : 0) + (rU.price ? st.frontsUp : 0);
  if (radN) {
    const parts = [rL.price && `низ ${rL.name.toLowerCase()} × ${st.frontsLow}`, rU.price && `верх ${rU.name.toLowerCase()} × ${st.frontsUp}`].filter(Boolean);
    design.push({ key: 'radius', name: 'Скругление углов фасадов', note: parts.join(', '), sum: (rL.price ? st.frontsLow * rL.price : 0) + (rU.price ? st.frontsUp * rU.price : 0) });
  }
  if (st.openShelves) design.push({ key: 'openShelf', name: 'Открытые полки', note: `${st.openShelves} шт., скрытый крепёж`, sum: st.openShelves * PRICES.openShelf });
  if (st.radius) design.push({ key: 'radiusMod', name: 'Радиусные полки', note: `${st.radius} секц., гнутые торцы`, sum: st.radius * 14000 });
  const sockN = apron.price ? sockets(s).filter(x => x.kind === 'apron').length : 0;
  if (sockN) design.push({ key: 'sockCut', name: 'Вырезы под розетки в фартуке', note: `${sockN} шт.`, sum: sockN * PRICES.socketCut });
  const facadeName = `${facade.name}, ${style.name.toLowerCase()}, ${finish.name.toLowerCase()}`;

  const items = [
    { key: 'body', name: 'Корпуса', note: `${body.name}, ${st.carcass.toFixed(1)} м²`, sum: st.carcass * body.price },
    { key: 'edge', name: 'Кромка', note: `${edge.name}, ${Math.round(st.edge)} м`, sum: st.edge * edge.price },
    { key: 'back', name: 'Задние стенки', note: `${back.name}, ${st.back.toFixed(1)} м²`, sum: st.back * backPrice },
    { key: 'facade', name: 'Фасады', note: `${facadeName}, ${st.facade.toFixed(1)} м²`, sum: st.facade * facadeM2Price },
  ];
  if (st.glass) items.push({ key: 'glass', name: 'Витрины со стеклом', note: `Алюминиевая рамка, ${st.glass.toFixed(1)} м²`, sum: st.glass * PRICES.glassFrame });
  items.push(
    { key: 'top', name: 'Столешница', note: `${top.name}, ${st.top.toFixed(2)} м.п.${st.cutouts ? ` + ${st.cutouts} выреза` : ''}`, sum: st.top * top.price + st.cutouts * PRICES.cutout },
    { key: 'hinges', name: 'Петли', note: `${hinge.brand} ${hinge.name}, ${st.hinges} шт.`, sum: st.hinges * hinge.price },
    { key: 'runners', name: 'Направляющие ящиков', note: `${runner.brand} ${runner.name}, ${st.drawers} компл.`, sum: st.drawers * runner.price },
  );
  if (st.lifts) items.push({ key: 'lifts', name: 'Подъёмники', note: `${lift.brand} ${lift.name}, ${st.lifts} шт.`, sum: st.lifts * lift.price });
  items.push(
    { key: 'handles', name: handle.push ? 'Открывание без ручек' : 'Ручки', note: handlesNote, sum: handlesCost },
    { key: 'plinth', name: 'Цоколь и ножки', note: `${st.plinth.toFixed(1)} м, ${st.legs} ножек`, sum: st.plinth * PRICES.plinth + st.legs * PRICES.legs },
  );
  if (apronM2) items.push({ key: 'apron', name: 'Фартук', note: `${apron.name}, ${apronM2.toFixed(1)} м²`, sum: apronM2 * apron.price });
  items.push(...design);
  if (isl) {
    const I = s.island, L = m(isl.length), depthK = I.depth / 600;
    const decorN = I.decor === 'same' ? 'в цвет фасадов' : DECORS.find(x => x.id === I.decor)?.name;
    const pend = find(PENDANTS, I.pendantStyle);
    items.push({ key: 'islTop', name: 'Остров: столешница', note: `${top.name}, ${isl.length}×${I.depth} мм`, sum: L * depthK * top.price });
    items.push({ key: 'islBack', name: 'Остров: задняя панель', note: `Фасад ${decorN}, ${(L * m(d.plinth + d.lowerH)).toFixed(1)} м²`, sum: L * m(d.plinth + d.lowerH) * (facade.price * finish.mult + style.add) * ISLAND_PRICES.backPanelK });
    if (I.waterfall) {
      const hgt = m(d.plinth + d.lowerH + top.thickness);
      items.push({ key: 'islFall', name: 'Остров: столешница-водопад', note: '2 боковины из столешницы', sum: 2 * hgt * depthK * top.price * ISLAND_PRICES.waterfallK });
    }
    if (I.pendants) items.push({ key: 'islLight', name: 'Остров: подвесные светильники', note: `${pend.name}, ${I.pendants} шт.`, sum: I.pendants * pend.price });
  }

  (s.extras || []).forEach((x, idx) => items.push({ key: 'extra', name: x.name, note: `${x.qty} × ${Math.round(x.price)}`, sum: x.qty * x.price, extra: true, idx }));
  const goods = items.reduce((a, b) => a + b.sum, 0);
  const services = [];
  if (s.services.assembly) services.push({ key: 'assembly', name: 'Сборка и установка', sum: goods * PRICES.assemblyRate });
  if (s.services.delivery) services.push({ key: 'delivery', name: 'Доставка', sum: PRICES.delivery });
  const total = goods + services.reduce((a, b) => a + b.sum, 0);
  return { items, services, goods, total, stats: st };
}


// ── Розетки и выводы ────────────────────────────────────────
// Расставляются автоматически по модулям. at — расстояние от начала стены (угла), мм;
// y — высота от пола до центра, мм; gang — число гнёзд; kind: apron (над столешницей),
// low (за модулями), high (в верхних шкафах / над пеналами), power (силовая).
export function sockets(s) {
  const d = s.dims, out = [];
  const top = find(TOPS, s.finish.topMat);
  const H = heights(d, top.thickness);
  const yApron = d.uppers ? Math.min(H.counter + 200, H.upperBottom - 120) : H.counter + 200;
  const yHigh = Math.min(H.top - 150, 2100);
  const add = (wall, at, y, gang, kind, purpose) => out.push({ wall: wall.key, at: Math.round(at), y: Math.round(y), gang, kind, purpose });
  const neighbour = (w, i) => {
    // соседний обычный шкаф: туда выводят розетку для встроенной техники
    for (const j of [i - 1, i + 1]) {
      const n = w.mods[j];
      if (n && ['doors', 'drawers', 'sink', 'open', 'corner'].includes(n.type)) return { m: n, toward: j < i ? 1 : -1 };
    }
    return null;
  };
  for (const w of geometry(s)) {
    // над столешницей: двойные розетки над рабочими модулями, не ближе 800 мм друг к другу
    const work = w.mods.filter(m => ['doors', 'drawers', 'open', 'corner', 'dishwasher', 'washer', 'wine'].includes(m.type));
    let last = -1e9;
    const apron = [];
    for (const m of work) {
      let c = m.offset + m.w / 2;
      if (m.type === 'corner') c = m.cornerSide === 'start' ? m.offset + d.depth + (m.w - d.depth) / 2 : m.offset + (m.w - d.depth) / 2;
      if (c - last >= 800) { apron.push(c); last = c; }
    }
    // дополнительные розетки — в самые широкие промежутки рабочей зоны
    const runA = w.offset0, runB = w.offset0 + w.used;
    for (let k = 0; k < (w.key === 'A' ? s.tech.apronExtra : 0); k++) {
      const pts = [runA, ...apron.sort((a, b) => a - b), runB];
      let best = 0, at = null;
      for (let i = 1; i < pts.length; i++) if (pts[i] - pts[i - 1] > best) { best = pts[i] - pts[i - 1]; at = (pts[i] + pts[i - 1]) / 2; }
      if (at === null || best < 300) break;
      apron.push(at);
    }
    for (const at of apron) add(w, at, yApron, 2, 'apron', 'Рабочая зона');

    w.mods.forEach((m, i) => {
      const c = m.offset + m.w / 2;
      const nb = neighbour(w, i);
      const nbAt = nb ? nb.m.offset + nb.m.w / 2 + nb.toward * Math.min(150, nb.m.w / 2 - 60) : c;
      switch (m.type) {
        case 'dishwasher': add(w, nbAt, 300, 1, 'low', 'Посудомоечная машина'); break;
        case 'washer': add(w, nbAt, 300, 1, 'low', 'Стиральная машина'); break;
        case 'cooktop':
          if (s.tech.cooktop === 'induction') add(w, c, 600, 1, 'power', 'Варочная панель, силовая 32 А');
          else add(w, c, 600, 1, 'low', 'Поджиг газовой панели');
          if (s.tech.ovenUnder) add(w, nbAt, 300, 1, 'low', 'Духовой шкаф, 16 А');
          if (s.tech.hood !== 'none' && d.uppers) {
            const yh = s.tech.hood === 'built' ? H.upperTop - 150 : Math.min(d.ceiling - 200, H.upperTop + 100);
            add(w, c, yh, 1, 'high', 'Вытяжка');
          }
          break;
        case 'fridge': add(w, c + m.w / 2 - 120, 300, 1, 'low', 'Холодильник'); break;
        case 'fridgeIn': add(w, c, yHigh, 1, 'high', 'Встроенный холодильник'); break;
        case 'ovenTall': add(w, c, yHigh, 2, 'high', 'Духовой шкаф и СВЧ'); break;
        case 'wine': add(w, nbAt, 300, 1, 'low', 'Винный шкаф'); break;
        case 'sink': add(w, c, 300, 1, 'low', 'Измельчитель / фильтр'); break;
      }
    });
    // блок питания подсветки — по одному на стену с верхними шкафами
    if (d.uppers && s.design.light !== 'none') {
      const m = w.mods.find(x => isCounter(x.type) && x.type !== 'cooktop');
      if (m) add(w, m.offset + m.w / 2, H.upperTop - 120, 1, 'high', 'Блок питания подсветки');
    }
  }
  if (s.island.on && s.island.mode !== 'storage') {
    out.push({ wall: 'island', at: 0, y: 300, gang: 2, kind: 'power', purpose: s.island.mode === 'sink' ? 'Остров: ПММ / измельчитель, вывод из пола' : 'Остров: варочная 32 А, вывод из пола' });
  }
  return out.map((x, i) => ({ ...x, n: i + 1 }));
}
