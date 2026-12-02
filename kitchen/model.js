// Модель гарнитура: состояние, раскладка по стенам и расчёт цены.
import {
  PRICES, BODIES, EDGES, BACKS, FACADES, FINISHES, STYLES, TOPS, APRONS,
  HINGES, RUNNERS, LIFTS, HANDLES, HANDLE_FINISHES, MODULE_TYPES,
  LIGHTS, CORNICES, PLINTH_COLORS, END_PANEL_PRICE, WALL_COLORS, FLOORS,
  ISLAND_MODES, PENDANTS, ISLAND_PRICES, DECORS,
} from './config.js';

let seq = 0;
export const newId = () => 'm' + Date.now().toString(36) + (seq++).toString(36);
const mod = (type, w) => ({ id: newId(), type, w });

export const find = (list, id) => list.find(x => x.id === id) || list[0];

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
    lengths: { A: 2800, B: 2400, C: 2000 },
    dims: { plinth: 100, lowerH: 720, depth: 580, apron: 600, upperH: 720, upperD: 320, uppers: true, upperMode: 'standard', ceiling: 2700 },
    walls: { A: [], B: [], C: [] },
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
    },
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
  const I = s.island;
  I.mode = find(ISLAND_MODES, I.mode).id;
  I.pendantStyle = find(PENDANTS, I.pendantStyle).id;
  if (I.decor !== 'same' && !DECORS.some(x => x.id === I.decor)) I.decor = 'same';
  if (I.decor !== 'same' && !fac.decors.includes(I.decor)) I.decor = 'same';
  I.depth = Math.max(I.depth, s.dims.depth + 20);
  if (!fac.decors.includes(g.upperDecor)) g.upperDecor = fac.decors.find(x => x !== f.facadeDecor) || fac.decors[0];
  for (const key of ['A', 'B', 'C']) {
    s.walls[key] = (s.walls[key] || []).filter(m => Object.hasOwn(MODULE_TYPES, m.type));
    s.walls[key].forEach((m, i) => {
      if (m.type === 'corner' && !cornerAllowed(s, key, i)) m.type = 'doors';
    });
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
  s.step = num(raw.step, 0, 6, 0);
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
      .map(m => ({ id: newId(), type: m.type, w: num(m.w, 150, 1300, 600) }));
  }
  s.modulesTouched = bool(raw.modulesTouched, false);

  const hw = obj(raw.hw), f = obj(raw.finish), sv = obj(raw.services);
  for (const k of ['hinge', 'runner', 'lift', 'handle', 'handleFinish', 'handleOrient']) if (idStr(hw[k])) s.hw[k] = hw[k];
  s.hw.handleSize = num(hw.handleSize, 32, 600, s.hw.handleSize);
  const dg = obj(raw.design);
  for (const k of ['upperDecor', 'light', 'cornice', 'plinth', 'wall', 'floor']) if (idStr(dg[k])) s.design[k] = dg[k];
  s.design.twoTone = bool(dg.twoTone, s.design.twoTone);
  s.design.endPanels = bool(dg.endPanels, s.design.endPanels);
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
    return {
      key, start, dir, n, offset0,
      length: s.lengths[key],
      usable: s.lengths[key] - offset0,
      used: off - offset0,
      mods,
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
    x: s.lengths.A / 2 + I.shift,                     // центр острова по оси стены A, мм
    zBack: s.dims.depth + I.gap + s.dims.depth,       // тыльная сторона модулей, мм от стены A
    seats: I.seating && overhang >= 250 ? Math.max(1, Math.floor(off / 600)) : 0,
  };
}

const doorCount = w => (w >= 500 ? 2 : 1);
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

  const st = { carcass: 0, back: 0, edge: 0, facade: 0, glass: 0, hinges: 0, drawers: 0, lifts: 0, fronts: 0, top: 0, cutouts: 0, plinth: 0, upperRun: 0, legs: 0 };
  const box = (w, h, dp, shelves = 1) => {
    st.carcass += 2 * h * dp + (2 + shelves) * w * dp;
    st.edge += 2 * h + (2 + shelves) * w;
    st.back += w * h;
  };
  const doors = (w, h, n = doorCount(w)) => {
    st.facade += w * h;
    st.hinges += n * hingesPerDoor(h);
    st.fronts += n;
  };
  // фасад верхнего шкафа: подъёмник (одна створка) или дверцы на петлях
  const upperFront = (w, h, n, glass) => {
    if (glass) { st.glass += w * h; st.facade -= w * h; }
    if (lift.id !== 'none' && h * 1000 <= LIFT_MAX_H) {
      st.facade += w * h; st.lifts += 1; st.fronts += 1;
    } else doors(w, h, n);
  };

  const addModule = (mo, withUppers = true, withTop = true) => {
    const w = m(mo.w), D = m(d.depth), h = m(d.lowerH);
    const counterRun = !['tall', 'fridge', 'fridgeIn'].includes(mo.type);
    switch (mo.type) {
      case 'doors': box(w, h, D); doors(w, h); break;
      case 'sink': box(w, h, D, 0); doors(w, h); st.cutouts++; break;
      case 'drawers': box(w, h, D, 0); st.facade += w * h; st.drawers += 3; st.fronts += 3; break;
      case 'cooktop': box(w, h, D, 0); st.facade += w * 0.12; st.drawers += 1; st.fronts += 1; st.cutouts++; break;
      case 'dishwasher': st.facade += w * h; st.fronts += 1; break;
      case 'open': box(w, h, D, 1); break;
      case 'corner': box(w, h, D); doors(w - D, h, 1); break;
      case 'tall': {
        const th = m(H.top - d.plinth);
        box(w, th, D, 4);
        doors(w, h);
        doors(w, m(H.upperTop - d.plinth) - h);
        if (H.mezzH) doors(w, m(H.mezzH));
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
    if (mo.type !== 'fridge') st.legs += 4;
    if (counterRun) { if (withTop) st.top += w; st.plinth += w; }
    else if (mo.type !== 'fridge') st.plinth += w;

    if (withUppers && d.uppers && counterRun) {
      const uh = m(H.upperH), UD = m(d.upperD), mh = m(H.mezzH);
      if (mo.type === 'cooktop') {
        const hh = Math.max(0.3, uh * 0.45);
        box(w, hh, UD, 0); upperFront(w, hh, 1, false);
      } else if (mo.type === 'corner') {
        box(w, uh, UD); doors(w - UD, uh, 1);
      } else {
        box(w, uh, UD); upperFront(w, uh, doorCount(w), f.glassUppers);
      }
      if (mh > 0) { box(w, mh, UD, 0); upperFront(w, mh, doorCount(w), false); }
      st.upperRun += w;
    }

  };
  for (const wall of geometry(s)) for (const mo of wall.mods) addModule(mo);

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

  const goods = items.reduce((a, b) => a + b.sum, 0);
  const services = [];
  if (s.services.assembly) services.push({ key: 'assembly', name: 'Сборка и установка', sum: goods * PRICES.assemblyRate });
  if (s.services.delivery) services.push({ key: 'delivery', name: 'Доставка', sum: PRICES.delivery });
  const total = goods + services.reduce((a, b) => a + b.sum, 0);
  return { items, services, goods, total, stats: st };
}
