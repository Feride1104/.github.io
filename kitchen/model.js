// Модель гарнитура: состояние, раскладка по стенам и расчёт цены.
import {
  PRICES, BODIES, FACADES, TOPS, APRONS, HINGES, RUNNERS, HANDLES, MODULE_TYPES,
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
    dims: { plinth: 100, lowerH: 720, depth: 580, apron: 600, upperH: 720, upperD: 320, uppers: true },
    walls: { A: [], B: [], C: [] },
    modulesTouched: false,
    hw: { hinge: 'soft', runner: 'hidden', handle: 'bracket' },
    finish: {
      facadeMat: 'mdf-film', facadeDecor: 'sage',
      bodyMat: 'ldsp16', bodyDecor: 'oak-craft',
      topMat: 'ldsp38', topDecor: 'walnut',
      apron: 'none',
    },
    services: { assembly: true, delivery: true },
    contact: { name: '', phone: '', comment: '' },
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
  for (const key of ['A', 'B', 'C']) {
    s.walls[key] = (s.walls[key] || []).filter(m => MODULE_TYPES[m.type]);
    s.walls[key].forEach((m, i) => {
      if (m.type === 'corner' && !cornerAllowed(s, key, i)) m.type = 'doors';
    });
  }
}

export function heights(d, topThickness) {
  const lowerTop = d.plinth + d.lowerH;
  const counter = lowerTop + topThickness;
  const upperBottom = counter + d.apron;
  const upperTop = upperBottom + d.upperH;
  return { lowerTop, counter, upperBottom, upperTop };
}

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

const doorCount = w => (w >= 500 ? 2 : 1);

export function price(s) {
  const f = s.finish, d = s.dims;
  const body = find(BODIES, f.bodyMat);
  const facade = find(FACADES, f.facadeMat);
  const top = find(TOPS, f.topMat);
  const apron = find(APRONS, f.apron);
  const hinge = find(HINGES, s.hw.hinge);
  const runner = find(RUNNERS, s.hw.runner);
  const handle = find(HANDLES, s.hw.handle);
  const H = heights(d, top.thickness);
  const m = v => v / 1000;

  const st = { carcass: 0, back: 0, facade: 0, hinges: 0, drawers: 0, fronts: 0, top: 0, cutouts: 0, plinth: 0, upperRun: 0, modules: 0, legs: 0 };
  const box = (w, h, dp, shelves = 1) => {
    st.carcass += 2 * h * dp + (2 + shelves) * w * dp;
    st.back += w * h;
  };
  const doors = (w, h, n = doorCount(w)) => {
    st.facade += w * h;
    st.hinges += n * (h > 0.9 ? 3 : 2);
    st.fronts += n;
  };

  for (const wall of geometry(s)) {
    for (const mo of wall.mods) {
      const w = m(mo.w), D = m(d.depth), h = m(d.lowerH);
      const counterRun = mo.type !== 'tall' && mo.type !== 'fridge';
      st.modules++;
      switch (mo.type) {
        case 'doors': box(w, h, D); doors(w, h); break;
        case 'sink': box(w, h, D, 0); doors(w, h); st.cutouts++; break;
        case 'drawers': box(w, h, D, 0); st.facade += w * h; st.drawers += 3; st.fronts += 3; break;
        case 'cooktop': box(w, h, D, 0); st.facade += w * 0.12; st.drawers += 1; st.fronts += 1; st.cutouts++; break;
        case 'dishwasher': st.facade += w * h; st.fronts += 1; break;
        case 'open': box(w, h, D, 1); break;
        case 'corner': box(w, h, D); doors(w - D, h, 1); break;
        case 'tall': {
          const th = m(H.upperTop - d.plinth);
          box(w, th, D, 4);
          doors(w, h); doors(w, th - h);
          break;
        }
        case 'fridge': break;
      }
      if (mo.type !== 'fridge') st.legs += 4;
      if (counterRun) { st.top += w; st.plinth += w; }
      else if (mo.type === 'tall') st.plinth += w;

      if (d.uppers && counterRun) {
        const uh = m(d.upperH), UD = m(d.upperD);
        if (mo.type === 'cooktop') {
          const hh = Math.max(0.3, uh * 0.45);
          box(w, hh, UD, 0); doors(w, hh, 1);
        } else if (mo.type === 'corner') {
          box(w, uh, UD); doors(w - UD, uh, 1);
        } else {
          box(w, uh, UD); doors(w, uh);
        }
        st.upperRun += w;
      }
    }
  }

  const apronM2 = apron.price ? st.top * m(d.apron) : 0;
  const handlesCost = handle.perMeter ? (st.top + st.upperRun) * handle.price : st.fronts * handle.price;

  const items = [
    { key: 'body', name: 'Корпуса', note: `${body.name}, ${st.carcass.toFixed(1)} м²`, sum: st.carcass * body.price + st.back * PRICES.back },
    { key: 'facade', name: 'Фасады', note: `${facade.name}, ${st.facade.toFixed(1)} м²`, sum: st.facade * facade.price },
    { key: 'top', name: 'Столешница', note: `${top.name}, ${st.top.toFixed(2)} м.п.${st.cutouts ? ` + ${st.cutouts} выреза` : ''}`, sum: st.top * top.price + st.cutouts * PRICES.cutout },
    { key: 'hw', name: 'Петли и направляющие', note: `${st.hinges} петель, ${st.drawers} ящиков`, sum: st.hinges * hinge.price + st.drawers * runner.price },
    { key: 'handles', name: 'Ручки', note: handle.perMeter ? `${handle.name}, ${(st.top + st.upperRun).toFixed(1)} м` : `${handle.name}, ${st.fronts} шт.`, sum: handlesCost },
    { key: 'plinth', name: 'Цоколь и ножки', note: `${st.plinth.toFixed(1)} м, ${st.legs} ножек`, sum: st.plinth * PRICES.plinth + st.legs * PRICES.legs },
  ];
  if (apronM2) items.push({ key: 'apron', name: 'Фартук', note: `${apron.name}, ${apronM2.toFixed(1)} м²`, sum: apronM2 * apron.price });

  const goods = items.reduce((a, b) => a + b.sum, 0);
  const services = [];
  if (s.services.assembly) services.push({ key: 'assembly', name: 'Сборка и установка', sum: goods * PRICES.assemblyRate });
  if (s.services.delivery) services.push({ key: 'delivery', name: 'Доставка', sum: PRICES.delivery });
  const total = goods + services.reduce((a, b) => a + b.sum, 0);
  return { items, services, goods, total, stats: st };
}
