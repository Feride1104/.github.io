// Производство: модули с фасадами в мм, деталировка, карты раскроя, закупка,
// себестоимость и проверка проекта. Всё считается из того же состояния, что и 3D.
import {
  BODIES, EDGES, BACKS, FACADES, TOPS, HINGES, RUNNERS, LIFTS, HANDLES, HANDLE_FINISHES,
  DECORS, LIGHTS, CORNICES, PLINTH_COLORS, RADII, COST, MODULE_TYPES, COOKTOPS, HOODS, PENDANTS,
} from './config.js';
import {
  geometry, heights, find, LIFT_MAX_H, runEnds, islandLayout, price, doorCount, hingesFor, isCounter,
  sockets, wallsFor, islandFree,
} from './model.js';

const decorOf = id => DECORS.find(d => d.id === id) || DECORS[0];
const r0 = v => Math.round(v);

// ── Модули с корпусами и фасадами (мм) ─────────────────────
// x — от левого края модуля вдоль стены (от начала стены), y — от пола.
export function blocks(s) {
  const d = s.dims, f = s.finish;
  const top = find(TOPS, f.topMat);
  const H = heights(d, top.thickness);
  const lift = find(LIFTS, s.hw.lift);
  const gola = s.hw.handle === 'gola';
  const P = d.plinth, LH = d.lowerH, CD = d.depth - 20, UCD = d.upperD - 20;
  const fh = LH - (gola ? 35 : 0);
  const TH = H.top - P;
  const out = [];

  const pushDoors = (fr, x, w, y, h, zone, kind = 'door', single = false, hingeAt = 'start') => {
    const n = single ? 1 : doorCount(w);
    for (let i = 0; i < n; i++) {
      fr.push({ x: x + (i * w) / n, y, w: w / n, h, kind, zone, hinge: n === 2 ? (i === 0 ? 'start' : 'end') : hingeAt });
    }
  };
  const upperFront = (fr, x, w, y, h, zone, glass, single, hingeAt) => {
    if (lift.id !== 'none' && h <= LIFT_MAX_H) fr.push({ x, y, w, h, kind: glass ? 'glass-lift' : 'lift', zone, hinge: 'top' });
    else pushDoors(fr, x, w, y, h, zone, glass ? 'glass' : 'door', single, hingeAt);
  };

  const build = (m, wallKey, code, withUppers, hingeAt) => {
    const w = m.w, b = { code, wall: wallKey, type: m.type, name: MODULE_TYPES[m.type].name, at: m.offset, w, boxes: [], fronts: [], apps: [], cornerSide: m.cornerSide };
    const fr = b.fronts;
    const base = (kind, shelves) => b.boxes.push({ zone: 'low', kind, y: P, h: LH, d: CD, w, shelves });
    switch (m.type) {
      case 'doors': base('base', 1); pushDoors(fr, 0, w, P, fh, 'low', 'door', false, hingeAt); break;
      case 'sink': base('sink', 0); pushDoors(fr, 0, w, P, fh, 'low', 'door', false, hingeAt); b.apps.push({ kind: 'sink', x: w / 2 }); break;
      case 'drawers': {
        base('base', 0);
        let y = P;
        for (const k of [0.375, 0.375, 0.25]) { fr.push({ x: 0, y, w, h: fh * k, kind: 'drawer', zone: 'low' }); y += fh * k; }
        break;
      }
      case 'cooktop': {
        base('base', 0);
        b.apps.push({ kind: s.tech.cooktop === 'gas' ? 'gas' : 'hob', x: w / 2 });
        if (s.tech.ovenUnder) {
          const ov = Math.min(595, fh - 100);
          fr.push({ x: 0, y: P, w, h: fh - ov, kind: 'drawer', zone: 'low' });
          b.apps.push({ kind: 'oven', x: 0, y: P + fh - ov, w, h: ov });
        } else {
          let y = P;
          for (const k of [0.375, 0.375, 0.25]) { fr.push({ x: 0, y, w, h: fh * k, kind: 'drawer', zone: 'low' }); y += fh * k; }
        }
        break;
      }
      case 'dishwasher': fr.push({ x: 0, y: P, w, h: fh, kind: 'dw', zone: 'low', label: 'ПММ' }); break;
      case 'washer': fr.push({ x: 0, y: P, w, h: fh, kind: 'dw', zone: 'low', label: 'СМА' }); break;
      case 'wine': base('base', 0); fr.push({ x: 0, y: P, w, h: fh, kind: 'glass', zone: 'low', hinge: hingeAt }); break;
      case 'open': base('open', 1); break;
      case 'radius': base('radius', 2); break;
      case 'corner': {
        base('base', 1);
        const len = w - d.depth, x = m.cornerSide === 'start' ? d.depth : 0;
        pushDoors(fr, x, len, P, fh, 'low', 'door', true, m.cornerSide === 'start' ? 'end' : 'start');
        b.filler = { x: m.cornerSide === 'start' ? d.depth - 70 : len, w: 70 };
        break;
      }
      case 'tall':
        b.boxes.push({ zone: 'tall', kind: 'tall', y: P, h: TH, d: CD, w, shelves: 4 });
        pushDoors(fr, 0, w, P, LH, 'tall', 'door', false, hingeAt);
        pushDoors(fr, 0, w, P + LH, H.upperBottom + H.upperH - P - LH, 'tall', 'door', false, hingeAt);
        if (H.mezzH > 50) pushDoors(fr, 0, w, H.upperBottom + H.upperH, H.mezzH, 'tall', 'door', false, hingeAt);
        break;
      case 'ovenTall': {
        b.boxes.push({ zone: 'tall', kind: 'tall', y: P, h: TH, d: CD, w, shelves: 2, fixed: 2 });
        fr.push({ x: 0, y: P, w, h: 350, kind: 'drawer', zone: 'tall' }, { x: 0, y: P + 350, w, h: 350, kind: 'drawer', zone: 'tall' });
        b.apps.push({ kind: 'oven', x: 0, y: P + 700, w, h: 600 }, { kind: 'micro', x: 0, y: P + 1300, w, h: 380 });
        if (TH - 1680 > 150) pushDoors(fr, 0, w, P + 1680, TH - 1680, 'tall', 'door', true, hingeAt);
        break;
      }
      case 'fridgeIn': {
        b.boxes.push({ zone: 'tall', kind: 'tall', y: P, h: TH, d: CD, w, shelves: 0, fixed: 1 });
        pushDoors(fr, 0, w, P, 720, 'tall', 'door', true, hingeAt);
        pushDoors(fr, 0, w, P + 720, Math.min(1050, TH - 720), 'tall', 'door', true, hingeAt);
        if (TH - 1770 > 200) pushDoors(fr, 0, w, P + 1770, TH - 1770, 'tall', 'door', true, hingeAt);
        b.apps.push({ kind: 'fridgeIn', x: 0, y: P, w, h: Math.min(1770, TH) });
        break;
      }
      case 'fridge': b.apps.push({ kind: 'fridge', x: 10, y: 0, w: w - 20, h: Math.min(H.upperBottom + H.upperH, 1900) }); break;
    }

    if (withUppers && d.uppers && isCounter(m.type)) {
      const UB = H.upperBottom, UH = H.upperH;
      const up = (kind, y, h, shelves) => b.boxes.push({ zone: 'up', kind, y, h, d: UCD, w, shelves });
      const shelvesFor = h => (h > 500 ? Math.max(1, Math.round(h / 400) - 1) : 0);
      if (m.type === 'cooktop' && ['dome', 'slanted'].includes(s.tech.hood)) {
        b.apps.push({ kind: s.tech.hood, x: w / 2, y: H.counter + 650 });
      } else if (m.type === 'cooktop' && s.tech.hood === 'built') {
        const hh = Math.max(300, UH * 0.45);
        up('upper', UB + UH - hh, hh, 0);
        upperFront(fr, 0, w, UB + UH - hh, hh, 'up', false, true, hingeAt);
        b.apps.push({ kind: 'hoodBuilt', x: 0, y: UB + UH - hh - 80, w, h: 80 });
      } else if (m.type === 'corner') {
        up('upper', UB, UH, shelvesFor(UH));
        const len = w - d.upperD, x = m.cornerSide === 'start' ? d.upperD : 0;
        pushDoors(fr, x, len, UB, UH, 'up', 'door', true, m.cornerSide === 'start' ? 'end' : 'start');
      } else if (m.type === 'radius') {
        up('radius', UB, UH, 2);
      } else {
        up('upper', UB, UH, shelvesFor(UH));
        upperFront(fr, 0, w, UB, UH, 'up', f.glassUppers, false, hingeAt);
      }
      if (H.mezzH > 50 && m.type !== 'radius' && !(m.type === 'cooktop' && ['dome', 'slanted'].includes(s.tech.hood))) {
        b.boxes.push({ zone: 'mezz', kind: 'upper', y: UB + UH, h: H.mezzH, d: UCD, w, shelves: 0 });
        upperFront(fr, 0, w, UB + UH, H.mezzH, 'mezz', false, false, hingeAt);
      }
    }
    return b;
  };

  for (const wall of geometry(s)) {
    wall.mods.forEach((m, i) => {
      // одиночная дверь открывается от ближайшего края стены
      const hingeAt = m.offset + m.w / 2 < wall.offset0 + wall.used / 2 ? 'start' : 'end';
      out.push(build(m, wall.key, `${wall.key}${i + 1}`, true, hingeAt));
    });
  }
  if (s.island.on) {
    islandLayout(s).mods.forEach((m, i) => out.push(build(m, 'I', `О${i + 1}`, false, 'start')));
  }
  return out;
}

// ── Деталировка ─────────────────────────────────────────────
// Деталь: L — длина (по текстуре), W — ширина, edges — [Д1, Д2, Ш1, Ш2]: 'M' основная кромка,
// 'T' тонкая 0,4 мм, null — без кромки.
export function cutList(s) {
  const d = s.dims, f = s.finish;
  const body = find(BODIES, f.bodyMat), back = find(BACKS, f.back), fac = find(FACADES, f.facadeMat);
  const top = find(TOPS, f.topMat), runner = find(RUNNERS, s.hw.runner);
  const H = heights(d, top.thickness);
  const t = body.thickness;
  const bodyDecor = decorOf(f.bodyDecor), facDecor = decorOf(f.facadeDecor);
  const mats = {
    body: { key: 'body', name: `${body.name}, ${bodyDecor.name}`, sheet: true, grain: bodyDecor.kind === 'wood', price: body.sheet, edgeMain: f.edge },
    hdf: { key: 'hdf', name: 'ХДФ 3 мм', sheet: true, grain: false, price: COST.hdfSheet },
    facade: { key: 'facade', name: `Фасады: ${fac.name}, ${facDecor.name}`, sheet: fac.id === 'ldsp', grain: facDecor.kind === 'wood', price: BODIES[1].sheet, edgeMain: 'abs2', order: fac.id !== 'ldsp' },
    top: { key: 'top', name: `Столешница: ${top.name}, ${decorOf(f.topDecor).name}`, sheet: false },
    glass: { key: 'glass', name: 'Витрины: алюминиевая рамка + стекло', sheet: false },
  };
  if (s.design.twoTone && d.uppers) {
    const ud = decorOf(s.design.upperDecor);
    mats.facadeUp = { ...mats.facade, key: 'facadeUp', name: `Фасады верх: ${fac.name}, ${ud.name}`, grain: ud.kind === 'wood' };
  }
  const isl = s.island.on ? s.island : null;
  if (isl && isl.decor !== 'same') {
    const idc = decorOf(isl.decor);
    mats.facadeIsl = { ...mats.facade, key: 'facadeIsl', name: `Фасады острова: ${fac.name}, ${idc.name}`, grain: idc.kind === 'wood' };
  }
  const facEdge = fac.id === 'ldsp' ? 'M' : null;
  const E4 = [facEdge, facEdge, facEdge, facEdge];
  const map = new Map();
  const add = (mat, name, L, W, qty, edges, code, note = '') => {
    if (L <= 0 || W <= 0 || qty <= 0) return;
    L = r0(L); W = r0(W);
    const k = [mat, name, L, W, edges.join(','), note].join('|');
    const p = map.get(k) || { mat, name, L, W, qty: 0, edges, note, codes: new Set() };
    p.qty += qty;
    p.codes.add(code);
    map.set(k, p);
  };
  const backMat = back.price === null ? 'body' : 'hdf';
  const facMatFor = (b, zone) => (b.wall === 'I' && mats.facadeIsl ? 'facadeIsl' : (zone === 'up' || zone === 'mezz') && mats.facadeUp ? 'facadeUp' : 'facade');

  for (const b of blocks(s)) {
    for (const x of b.boxes) {
      const iw = x.w - 2 * t;
      const sideEdges = x.zone === 'up' || x.zone === 'mezz' ? ['M', null, 'T', null] : ['M', null, null, null];
      if (x.kind === 'radius') {
        add('body', 'Боковина', x.h, x.d, 1, sideEdges, b.code);
        add('body', 'Полка радиусная', x.w - t, x.d, 2 + x.shelves, ['M', null, null, null], b.code, `R${Math.min(x.w - t, x.d)}`);
        continue;
      }
      add('body', 'Боковина', x.h, x.d, 2, sideEdges, b.code);
      if (x.zone === 'low') {
        add('body', 'Дно', iw, x.d, 1, ['M', null, null, null], b.code);
        add('body', 'Царга', iw, 100, 2, ['T', null, null, null], b.code);
      } else {
        add('body', 'Дно', iw, x.d, 1, ['M', null, null, null], b.code);
        add('body', 'Крыша', iw, x.d, 1, [x.zone === 'tall' ? 'M' : 'T', null, null, null], b.code);
      }
      if (x.fixed) add('body', 'Полка неподвижная', iw, x.d - 20, x.fixed, ['M', null, null, null], b.code);
      if (x.shelves) add('body', 'Полка', iw, x.d - 20, x.shelves, ['M', null, null, null], b.code);
      if (backMat === 'hdf') add('hdf', 'Задняя стенка', x.h - 2, x.w - 2, 1, [null, null, null, null], b.code);
      else add('body', 'Задняя стенка', x.h - 2 * t, iw, 1, [null, null, null, null], b.code);
    }
    for (const fr of b.fronts) {
      const fm = facMatFor(b, fr.zone);
      if (fr.kind === 'glass' || fr.kind === 'glass-lift') { add('glass', 'Витрина', fr.h - 3, fr.w - 3, 1, [null, null, null, null], b.code); continue; }
      const name = { door: 'Фасад', drawer: 'Фасад ящика', lift: 'Фасад подъёмника', dw: `Фасад ${fr.label || ''}`.trim() }[fr.kind] || 'Фасад';
      add(fm, name, fr.h - 3, fr.w - 3, 1, E4, b.code);
      // корпус ящика
      if (fr.kind === 'drawer') {
        const box = b.boxes[0];
        const innerW = box ? box.w - 2 * t : fr.w - 2 * t;
        const NL = box && box.d >= 550 ? 500 : box && box.d >= 500 ? 450 : 400;
        if (runner.box) {
          add('body', 'Дно ящика', innerW - 75, NL - 24, 1, [null, null, null, null], b.code, 'метабокс');
          add('body', 'Задняя стенка ящика', innerW - 87, fr.h >= 250 ? 167 : 84, 1, ['T', null, null, null], b.code, 'метабокс');
        } else {
          const hb = Math.max(80, Math.min(200, fr.h - 70));
          const bw = innerW - 42;
          add('body', 'Бок ящика', NL - 10, hb, 2, ['T', null, null, null], b.code);
          add('body', 'Перед/зад ящика', bw - 2 * 16, hb, 2, ['T', null, null, null], b.code);
          add('hdf', 'Дно ящика', bw - 6, NL - 16, 1, [null, null, null, null], b.code);
        }
      }
    }
    if (b.filler) {
      add(facMatFor(b, 'low'), 'Фальш-планка угловая', d.lowerH, b.filler.w, 1, E4, b.code);
      if (d.uppers) add(facMatFor(b, 'up'), 'Фальш-планка угловая', H.upperH, 70, 1, E4, b.code);
    }
  }
  // доборные планки в остатке стены
  for (const w of geometry(s)) {
    const rem = w.usable - w.used;
    if (rem > 0 && rem < 300) {
      add('facade', 'Планка доборная', d.lowerH, rem, 1, E4, w.key);
      if (d.uppers) add(mats.facadeUp ? 'facadeUp' : 'facade', 'Планка доборная', H.upperH + H.mezzH, rem, 1, E4, w.key);
    }
  }
  // декоративные боковины
  if (s.design.endPanels) {
    for (const e of runEnds(s)) {
      const last = e.dir > 0 ? e.wall.mods[e.wall.mods.length - 1] : e.wall.mods[0];
      if (!last || last.type === 'fridge') continue;
      if (['tall', 'fridgeIn', 'ovenTall'].includes(last.type)) add('facade', 'Боковина декоративная', H.top, d.depth + 5, 1, E4, e.wall.key);
      else {
        add('facade', 'Боковина декоративная', d.plinth + d.lowerH, d.depth + 20, 1, E4, e.wall.key);
        if (d.uppers) add(mats.facadeUp ? 'facadeUp' : 'facade', 'Боковина декоративная', H.upperH + H.mezzH, d.upperD + 3, 1, E4, e.wall.key);
      }
    }
  }
  // столешница: куски по стенам
  const TD = d.depth + 20;
  for (const w of geometry(s)) {
    let a = null, len = 0;
    const flush = () => { if (len > 0) add('top', 'Столешница', len, TD, 1, [null, null, null, null], w.key, `от ${a} мм`); len = 0; a = null; };
    for (const m of w.mods) {
      if (isCounter(m.type)) { if (a === null) a = m.offset; len += m.w; } else flush();
    }
    if (w.usable - w.used > 0 && w.usable - w.used < 300) len += w.usable - w.used;
    flush();
  }
  if (isl) {
    const L = islandLayout(s);
    add('top', 'Столешница острова', L.length, isl.depth, 1, [null, null, null, null], 'О');
    if (isl.waterfall) add('top', 'Боковина-водопад', d.plinth + d.lowerH + top.thickness, isl.depth, 2, [null, null, null, null], 'О');
    const fm = mats.facadeIsl ? 'facadeIsl' : 'facade';
    add(fm, 'Задняя панель острова', L.length, d.plinth + d.lowerH, 1, E4, 'О');
    if (!isl.waterfall) add(fm, 'Боковина острова', d.plinth + d.lowerH, d.depth - 5, 2, E4, 'О');
  }

  const order = ['body', 'facade', 'facadeUp', 'facadeIsl', 'hdf', 'glass', 'top'];
  const parts = [...map.values()].sort((a, b) => order.indexOf(a.mat) - order.indexOf(b.mat) || b.L - a.L || b.W - a.W);
  parts.forEach((p, i) => { p.n = i + 1; p.codes = [...p.codes].join(', '); });
  // кромка: метры по типам
  const edgeM = {};
  for (const p of parts) {
    const m = mats[p.mat];
    p.edges.forEach((e, i) => {
      if (!e) return;
      const type = e === 'M' ? m.edgeMain || f.edge : 'pvc04';
      edgeM[type] = (edgeM[type] || 0) + ((i < 2 ? p.L : p.W) * p.qty) / 1000;
    });
  }
  const groups = order.filter(k => mats[k] && parts.some(p => p.mat === k)).map(k => {
    const list = parts.filter(p => p.mat === k);
    const area = list.reduce((a, p) => a + (p.L * p.W * p.qty) / 1e6, 0);
    return { ...mats[k], parts: list, area, count: list.reduce((a, p) => a + p.qty, 0) };
  });
  return { parts, groups, edgeM, mats, thickness: t };
}

// ── Раскрой листов (гильотинный: полосы → столбцы → детали) ─
export function nest(group) {
  const UL = COST.sheetL - 2 * COST.trim, UW = COST.sheetW - 2 * COST.trim, k = COST.kerf;
  const items = [];
  for (const p of group.parts) {
    for (let i = 0; i < p.qty; i++) {
      // для декоров без текстуры кладём длинной стороной вдоль листа
      let L = p.L, W = p.W, rot = false;
      if (!group.grain && W > L) { [L, W] = [W, L]; rot = true; }
      items.push({ n: p.n, L, W, rot, name: p.name });
    }
  }
  items.sort((a, b) => b.W - a.W || b.L - a.L);
  const sheets = [], over = [];
  const newSheet = () => { const sh = { strips: [], usedW: 0, placed: [] }; sheets.push(sh); return sh; };
  const tryPlace = (sh, it) => {
    for (const st of sh.strips) {
      for (const col of st.cols) {
        if (it.L <= col.w && col.used + k + it.W <= st.h) {
          sh.placed.push({ ...it, x: col.x, y: st.y + col.used + k });
          col.used += k + it.W;
          return true;
        }
      }
      if (it.W <= st.h && st.usedL + k + it.L <= UL) {
        const x = st.usedL ? st.usedL + k : 0;
        st.cols.push({ x, w: it.L, used: it.W });
        sh.placed.push({ ...it, x, y: st.y });
        st.usedL = x + it.L;
        return true;
      }
    }
    if (sh.usedW + (sh.strips.length ? k : 0) + it.W <= UW && it.L <= UL) {
      const y = sh.strips.length ? sh.usedW + k : 0;
      sh.strips.push({ y, h: it.W, usedL: it.L, cols: [{ x: 0, w: it.L, used: it.W }] });
      sh.placed.push({ ...it, x: 0, y });
      sh.usedW = y + it.W;
      return true;
    }
    return false;
  };
  for (const it0 of items) {
    let it = it0;
    if (it.L > UL || it.W > UW) {
      if (!group.grain && it.W <= UL && it.L <= UW) it = { ...it, L: it.W, W: it.L, rot: !it.rot };
      else { over.push(it); continue; }
    }
    let ok = sheets.some(sh => tryPlace(sh, it));
    if (!ok && !group.grain) {
      const r = { ...it, L: it.W, W: it.L, rot: !it.rot };
      if (r.L <= UL) ok = sheets.some(sh => tryPlace(sh, r));
    }
    if (!ok) tryPlace(newSheet(), it);
  }
  const sheetArea = (COST.sheetL * COST.sheetW) / 1e6;
  for (const sh of sheets) {
    sh.area = sh.placed.reduce((a, p) => a + (p.L * p.W) / 1e6, 0);
    sh.use = sh.area / sheetArea;
    sh.cutM = sh.placed.reduce((a, p) => a + (p.L + p.W) / 1000, 0); // примерно полпериметра на деталь
  }
  return { sheets, over, sheetL: COST.sheetL, sheetW: COST.sheetW, trim: COST.trim };
}

// ── Закупка фурнитуры и комплектующих ───────────────────────
export function purchase(s) {
  const p = price(s), st = p.stats, d = s.dims;
  const bl = blocks(s);
  const hinge = find(HINGES, s.hw.hinge), runner = find(RUNNERS, s.hw.runner), lift = find(LIFTS, s.hw.lift);
  const handle = find(HANDLES, s.hw.handle), hfin = find(HANDLE_FINISHES, s.hw.handleFinish);
  const light = find(LIGHTS, s.design.light), cornice = find(CORNICES, s.design.cornice);
  const boxes = bl.flatMap(b => b.boxes);
  const uppers = boxes.filter(x => x.zone === 'up' || x.zone === 'mezz').length;
  const shelves = boxes.reduce((a, x) => a + (x.shelves || 0), 0);
  const fronts = bl.flatMap(b => b.fronts);
  const handles = fronts.filter(x => !['glass', 'glass-lift'].includes(x.kind)).length;
  const sinks = bl.filter(b => b.type === 'sink' && b.wall !== 'I').length;
  const joins = s.layout === 'L' ? 1 : s.layout === 'U' ? 2 : 0;
  const L = [];
  const add = (group, name, qty, unit, note = '') => { if (qty > 0) L.push({ group, name, qty: Math.round(qty * 10) / 10, unit, note }); };
  add('Петли и механизмы', `Петля ${hinge.brand} ${hinge.name}`, st.hinges, 'шт.', 'с монтажной планкой');
  add('Петли и механизмы', `Направляющие ${runner.brand} ${runner.name}`, st.drawers, 'компл.', runner.box ? 'метабокс, длина по глубине корпуса' : 'скрытые, ящик из ЛДСП');
  if (st.lifts) add('Петли и механизмы', `Подъёмник ${lift.brand} ${lift.name}`, st.lifts, 'компл.', 'силовой механизм подобрать по весу фасада');
  if (handle.perMeter) add('Ручки', `${handle.name}, ${hfin.name.toLowerCase()}`, st.top + st.upperRun * (heights(d, 0).mezzH ? 2 : 1), 'м');
  else if (handle.push) add('Ручки', `${handle.brand} ${handle.name}`, st.fronts, 'шт.');
  else add('Ручки', `${handle.name}${handle.sizes.length ? ` ${s.hw.handleSize} мм` : ''}, ${hfin.name.toLowerCase()}`, handles, 'шт.');
  add('Корпус', 'Ножка регулируемая 100 мм', st.legs, 'шт.');
  add('Корпус', 'Клипса крепления цоколя', Math.ceil(st.legs / 2), 'шт.');
  add('Корпус', `Цоколь ${find(PLINTH_COLORS, s.design.plinth).name.toLowerCase()}, h=${d.plinth}`, Math.ceil(st.plinth * 1.05 * 10) / 10, 'м', '+ уголки и заглушки');
  add('Корпус', 'Конфирмат 7×50', boxes.length * 10 + shelves * 0, 'шт.');
  add('Корпус', 'Полкодержатель', shelves * 4, 'шт.');
  add('Корпус', 'Саморез 3,5×16 (задние стенки)', boxes.length * 18, 'шт.');
  if (uppers) {
    add('Корпус', 'Навес регулируемый для верхних шкафов', uppers * 2, 'шт.');
    add('Корпус', 'Монтажная шина', Math.ceil(st.upperRun * 10) / 10, 'м');
  }
  if (sinks && d.uppers) add('Наполнение', 'Сушилка для посуды в шкаф над мойкой', sinks, 'шт.');
  if (bl.some(b => b.fronts.some(f => f.kind === 'drawer'))) add('Наполнение', 'Лоток для столовых приборов', 1, 'шт.');
  add('Столешница', 'Плинтус столешницы', Math.ceil(st.top * 1.05 * 10) / 10, 'м', '+ заглушки и уголки');
  if (joins) add('Столешница', 'Стяжка для столешницы', joins * 3, 'шт.');
  add('Столешница', 'Герметик силиконовый санитарный', 1 + joins, 'туба');
  if (light.price && d.uppers) {
    add('Подсветка', 'Профиль алюминиевый с рассеивателем', st.upperRun, 'м');
    add('Подсветка', `Лента светодиодная ${light.name.split(' ')[1] || ''}`.trim(), Math.ceil(st.upperRun * 1.1 * 10) / 10, 'м');
    add('Подсветка', 'Блок питания 12 В 60 Вт', Math.ceil(st.upperRun / 4), 'шт.');
    if (light.id === 'sensor') add('Подсветка', 'Датчик движения для профиля', wallsFor(s.layout).length, 'шт.');
  }
  if (cornice.price && d.uppers) add('Декор', cornice.name, Math.ceil(st.upperRun * 1.05 * 10) / 10, 'м');
  if (s.island.on && s.island.pendants) add('Декор', `Подвесной светильник: ${find(PENDANTS, s.island.pendantStyle).name.toLowerCase()}`, s.island.pendants, 'шт.');
  return L;
}

// ── Себестоимость ───────────────────────────────────────────
export function cost(s) {
  const p = price(s);
  const cl = cutList(s);
  const lines = [];
  const add = (name, note, sum) => { if (sum > 0) lines.push({ name, note, sum }); };
  let cutM = 0;
  for (const g of cl.groups) {
    if (!g.sheet) continue;
    const n = nest(g);
    const sheets = n.sheets.length + n.over.length;
    cutM += n.sheets.reduce((a, sh) => a + sh.cutM, 0);
    add(g.name, `${sheets} л. (${g.area.toFixed(2)} м²)`, sheets * g.price);
  }
  for (const [type, m] of Object.entries(cl.edgeM)) {
    const e = find(EDGES, type);
    add(`Кромка ${e.name}`, `${(m * 1.1).toFixed(1)} м с запасом`, m * 1.1 * (COST.edge[type] || 100));
  }
  const edgeTotal = Object.values(cl.edgeM).reduce((a, b) => a + b, 0);
  add('Раскрой', `${cutM.toFixed(0)} м реза`, cutM * COST.cutPerM);
  add('Кромкование', `${edgeTotal.toFixed(0)} м`, edgeTotal * COST.edgingPerM);
  const by = k => p.items.filter(i => k.includes(i.key)).reduce((a, i) => a + i.sum, 0);
  if (find(FACADES, s.finish.facadeMat).id !== 'ldsp') add('Фасады (заказ на фабрике)', 'от розничной цены', (by(['facade', 'ends', 'islBack']) + by(['glass'])) * COST.facadeK);
  else add('Витрины', '', by(['glass']) * COST.facadeK);
  add('Скругление фасадов', '', by(['radius', 'radiusMod']) * COST.facadeK);
  add('Столешница', '', by(['top', 'islTop', 'islFall']) * COST.topK);
  add('Фурнитура', 'петли, ящики, подъёмники, ручки, ножки', by(['hinges', 'runners', 'lifts', 'handles', 'plinth', 'plinthC']) * COST.hardwareK);
  add('Прочее', 'фартук, подсветка, карниз, светильники', by(['apron', 'light', 'cornice', 'islLight', 'sockCut']) * COST.extraK);
  add('Свои позиции', '', p.items.filter(i => i.extra).reduce((a, i) => a + i.sum, 0) * COST.extraK);
  const modules = blocks(s).filter(b => b.boxes.length).length;
  add('Сборка корпусов в цеху', `${modules} модулей`, modules * COST.labourPerModule);
  add('Монтаж и доставка', 'оплата монтажникам', p.services.reduce((a, x) => a + x.sum, 0) * COST.servicesK);
  const total = lines.reduce((a, l) => a + l.sum, 0);
  return { lines, total, client: p.total, profit: p.total - total, margin: p.total ? (p.total - total) / p.total : 0 };
}

// ── Проверка проекта ────────────────────────────────────────
export function checks(s) {
  const out = [];
  const add = (level, text) => out.push({ level, text });
  const d = s.dims;
  const top = find(TOPS, s.finish.topMat);
  const H = heights(d, top.thickness);
  const pos = []; // центры мойки, плиты, холодильника в плане, мм
  for (const w of geometry(s)) {
    const rem = w.usable - w.used;
    if (rem < 0) add('error', `Стена ${w.key}: перебор ${-rem} мм — модули не помещаются.`);
    else if (rem > 0 && rem < 300) add('info', `Стена ${w.key}: остаток ${rem} мм закрыт доборной планкой.`);
    else if (rem >= 300) add('warn', `Стена ${w.key}: свободно ${rem} мм — добавьте модуль или оставьте нишу.`);
    const mods = w.mods;
    mods.forEach((m, i) => {
      const prev = mods[i - 1], next = mods[i + 1];
      const near = [prev, next].filter(Boolean);
      const c = m.offset + m.w / 2;
      const P = [w.start[0] + w.dir[0] * c + w.n[0] * d.depth / 2, w.start[1] + w.dir[1] * c + w.n[1] * d.depth / 2];
      if (m.type === 'sink') pos.push(['sink', P]);
      if (m.type === 'cooktop') pos.push(['cook', P]);
      if (['fridge', 'fridgeIn'].includes(m.type)) pos.push(['fridge', P]);
      if (m.type === 'dishwasher' && !near.some(n => n.type === 'sink') && !near.some(n => n.type === 'corner' && mods.some(x => x.type === 'sink'))) {
        add('warn', `${w.key}${i + 1}: посудомойку лучше ставить рядом с мойкой — короче шланги.`);
      }
      if (m.type === 'cooktop') {
        if (near.some(n => ['tall', 'fridge', 'fridgeIn', 'ovenTall'].includes(n.type))) add('warn', `${w.key}${i + 1}: рядом с плитой пенал или холодильник — оставьте не меньше 300 мм столешницы между ними.`);
        if (near.some(n => n.type === 'sink')) add('warn', `${w.key}${i + 1}: плита вплотную к мойке — нужна рабочая зона от 400 мм между ними.`);
        if (i === 0 && w.key === 'A' && s.layout === 'straight') add('warn', `${w.key}${i + 1}: плита у самой стены — отступите хотя бы 200 мм.`);
      }
      if (['fridge', 'fridgeIn'].includes(m.type) && near.some(n => n.type === 'ovenTall' || (n.type === 'cooktop' && s.tech.ovenUnder))) add('warn', `${w.key}${i + 1}: холодильник рядом с духовкой — нужна термоизоляционная боковина.`);
    });
  }
  // рабочий треугольник
  const get = k => pos.find(p => p[0] === k)?.[1];
  const a = get('sink'), b = get('cook'), c = get('fridge');
  if (a && b && c) {
    const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const sum = dist(a, b) + dist(b, c) + dist(c, a);
    if (sum < 3600) add('warn', `Рабочий треугольник мойка–плита–холодильник ${Math.round(sum)} мм — тесновато (норма 3600–7900).`);
    else if (sum > 7900) add('warn', `Рабочий треугольник ${Math.round(sum)} мм — далеко ходить (норма 3600–7900).`);
    else add('ok', `Рабочий треугольник ${Math.round(sum)} мм — в норме.`);
  }
  if (d.uppers && find(LIFTS, s.hw.lift).id !== 'none' && H.upperH > LIFT_MAX_H) add('info', `Верхние шкафы ${H.upperH} мм — выше, чем позволяет подъёмник, поставлены дверцы на петлях.`);
  if (!d.uppers && s.tech.hood === 'built') add('warn', 'Встроенная вытяжка выбрана, а верхних шкафов нет — выберите купольную или наклонную.');
  if (s.island.on && s.island.gap < 900) add('warn', `Проход до острова ${s.island.gap} мм — меньше 900 мм будет тесно.`);
  if (s.island.on) {
    const I = islandLayout(s), fr = islandFree(s);
    const a0 = I.x - I.length / 2, a1 = I.x + I.length / 2;
    if (a0 < fr.x0 - 1 || a1 > fr.x1 + 1) add('warn', `Остров ${I.length} мм не помещается между боковыми рядами с проходом ${s.island.gap} мм (свободно ${Math.max(0, fr.x1 - fr.x0)} мм) — уменьшите длину или сдвиньте.`);
    const sideLen = Math.min(...wallsFor(s.layout).filter(k => k !== 'A').map(k => s.lengths[k]), Infinity);
    if (sideLen < Infinity && I.zBack + Math.max(0, I.overhang) > sideLen) add('warn', 'Остров выходит за пределы боковых стен — проверьте размеры помещения.');
  }
  const hasCorner = geometry(s).some(w => w.mods.some(m => m.type === 'corner'));
  if (hasCorner) add('info', 'В углах добавлены фальш-планки 70 мм, чтобы ручки и фасады не бились при открывании.');
  const sk = sockets(s);
  if (sk.filter(x => x.kind === 'apron').length < 2) add('warn', 'Над столешницей меньше двух розеток — добавьте на шаге «Техника».');
  if (s.tech.cooktop === 'induction' && s.walls) add('info', 'Индукционной панели нужна отдельная силовая линия 32 А от щитка — отмечена на схеме розеток.');
  if (!out.some(x => x.level === 'error' || x.level === 'warn')) add('ok', 'Критичных замечаний нет — проект можно передавать в работу.');
  return out;
}

// ── Экспорт деталировки в CSV (для сервисов раскроя) ───────
export function cutCSV(s) {
  const cl = cutList(s);
  const edgeName = (mat, e) => (!e ? '' : e === 'M' ? find(EDGES, cl.mats[mat].edgeMain || s.finish.edge).name : find(EDGES, 'pvc04').name);
  const rows = [['№', 'Материал', 'Деталь', 'Длина', 'Ширина', 'Кол-во', 'Кромка Д1', 'Кромка Д2', 'Кромка Ш1', 'Кромка Ш2', 'Текстура', 'Модули', 'Примечание']];
  for (const p of cl.parts) {
    const m = cl.mats[p.mat];
    rows.push([p.n, m.name, p.name, p.L, p.W, p.qty, ...p.edges.map(e => edgeName(p.mat, e)), m.grain ? 'да' : 'нет', p.codes, p.note]);
  }
  const cell = v => {
    let t = String(v ?? '');
    if (/^[=+\-@]/.test(t)) t = "'" + t; // защита от формул в Excel
    return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return '﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n');
}

export { COOKTOPS, HOODS, RADII };
