// Раздел «Производство»: эскиз, чертежи, деталировка, раскрой, закупка, себестоимость, проверка.
// Экспорт: картинка-эскиз, комплект документов (печать в PDF или HTML-файл), CSV для раскроя.
import { DECORS, BODIES, TOPS, EDGES, HANDLE_FINISHES, MODULE_TYPES, HINGES } from './config.js';
import { find, price, wallsFor, sockets, heights } from './model.js';
import { cutList, nest, purchase, cost, checks, cutCSV, blocks } from './production.js';
import { elevationSVG, planSVG, sheetSVG, wallKeys } from './drawings.js';
import { buildSheets, buildFurnSheets } from './docs.js';
import { furnPrice, furnPurchase, furnCost, furnChecks, furnCSV, furnText, furnLayout, FTOPS, kindOf } from './furniture.js';
import { stairLayout } from './doorstair.js';
// строки описания изделия: свои подписи для дверей и лестниц
function fRows(t, kd) {
  if (kd === 'door') return [['Двери', t.doors], ['Полотно', t.facade], ['Коробка', t.body], ['Фурнитура', t.top], ['Ручки', t.handle]];
  if (kd === 'stair') return [['Конструкция', t.doors], ['Ступени', t.facade], ['Каркас', t.body], ['Ограждение', t.top], ['Высота', t.base], ['Свет', t.handle]];
  return [['Двери', t.doors], ['Фасады', t.facade], ['Корпус', t.body], ['Крышка', t.top], ['Основание', t.base], ['Ручки', t.handle]];
}
function fCount(f) {
  const kd = kindOf(f);
  if (kd === 'door') return `${f.qty} шт.`;
  if (kd === 'stair') return `${stairLayout(f).n} подъёмов`;
  return `${furnLayout(f).cols.length} секц.`;
}
import { furnDrawingSVG } from './furndraw.js';

let C = null;        // контекст из app.js
let tab = 'sketch';
let sheetFilter = 'all';
let cache = null;    // тяжёлые расчёты на время открытого раздела
const root = () => document.getElementById('prod');

const TABS = [
  ['sketch', 'Эскиз'], ['sheets', 'Листы'], ['draw', 'План и развёртки'], ['parts', 'Деталировка'], ['nest', 'Раскрой'],
  ['buy', 'Закупка'], ['cost', 'Себестоимость'], ['check', 'Проверка'],
];
const ICON = {
  img: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 16l5-5 4 4 3-3 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  doc: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  print: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 9V3h10v6 M7 17H4V9h16v8h-3 M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  csv: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 4h16v16H4z M4 10h16 M4 15h16 M10 4v16" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
};

const isF = () => C.state.product === 'furniture';
function compute(s) {
  if (s.product === 'furniture') {
    const p = furnPrice(s), cl = p.cl;
    const nests = cl.groups.filter(g => g.sheet).map(g => ({ g, n: nest(g) }));
    return { p, cl, nests, buy: furnPurchase(s), cost: furnCost(s, nest), checks: furnChecks(s), blocks: [], sk: [] };
  }
  const cl = cutList(s);
  const nests = cl.groups.filter(g => g.sheet).map(g => ({ g, n: nest(g) }));
  return { p: price(s), cl, nests, buy: purchase(s), cost: cost(s), checks: checks(s), blocks: blocks(s), sk: sockets(s) };
}

export function openProd(ctx) {
  C = ctx;
  cache = compute(C.state);
  posterUrl = null;
  sheetsCache = {};
  const el = root();
  el.hidden = false;
  el.scrollTop = 0;
  document.body.style.overflow = 'hidden';
  render();
  el.onclick = onClick;
}
export function closeProd() {
  root().hidden = true;
  document.body.style.overflow = '';
}
export const isOpen = () => !root().hidden;

const m = v => C.money(v);
const e = v => C.esc(v);
const r1 = v => (Math.round(v * 10) / 10).toLocaleString('ru-RU');

function render() {
  const s = C.state, k = cache;
  const sheets = k.nests.find(x => x.g.key === 'body');
  const body = k.cl.groups.find(g => g.key === 'body');
  const edge = Object.values(k.cl.edgeM).reduce((a, b) => a + b, 0);
  const parts = k.cl.parts.reduce((a, p) => a + p.qty, 0);
  const warns = k.checks.filter(x => x.level === 'warn' || x.level === 'error').length;
  root().innerHTML = `<div class="prod-in">
    <header class="prod-head">
      <div class="top">
        <button class="ic" data-p="close" aria-label="Назад к расчёту"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="title"><p>Производство</p><h1>${e(s.name)}</h1></div>
      </div>
      <h2>Документы<br>для цеха</h2>
      <p class="sub">${isF() ? `${e(furnText(s.furn).type)} ${e(furnText(s.furn).size)}` : `${{ straight: 'Прямая', L: 'Угловая', U: 'П-образная' }[s.layout]} кухня ${wallsFor(s.layout).map(x => s.lengths[x]).join(' × ')} мм`} · ${new Date().toLocaleDateString('ru-RU')}</p>
      <div class="metrics">
        <div><b>${body ? r1(body.area) : 0}<small>м²</small></b><span>ЛДСП корпуса</span></div>
        <div><b>${sheets ? sheets.n.sheets.length : 0}<small>л.</small></b><span>листов 2800×2070</span></div>
        <div><b>${Math.round(edge)}<small>м</small></b><span>кромки</span></div>
        <div><b>${parts}</b><span>деталей</span></div>
      </div>
    </header>
    <div class="money">
      <div class="m g"><small>Цена для клиента</small><b>${m(k.cost.client)}</b><span>маржа ${Math.round(k.cost.margin * 100)}%</span></div>
      <div class="split">
        <div class="m"><small>Себестоимость</small><b>${m(k.cost.total)}</b></div>
        <div class="m"><small>Ваша прибыль</small><b style="color:var(--green)">${m(k.cost.profit)}</b></div>
      </div>
    </div>
    <div class="exports">
      <button class="exp main" data-p="pdf"><i>${ICON.doc}</i><b>PDF для цеха</b><span>Сборочные чертежи, детали с присадкой, раскрой, ведомости</span></button>
      <button class="exp" data-p="pdfc"><i>${ICON.print}</i><b>PDF для клиента</b><span>${isF() ? 'Эскиз, чертёж с размерами, смета' : 'Эскиз, план, развёртки, розетки, смета'}</span></button>
      <button class="exp" data-p="poster"><i>${ICON.img}</i><b>Эскиз JPG</b><span>Картинка 2400×1600</span></button>
      <button class="exp" data-p="csv"><i>${ICON.csv}</i><b>Деталировка CSV</b><span>Для раскроя и Excel</span></button>
    </div>
    <nav class="tabs">${TABS.map(([id, t]) => [id, isF() && id === 'draw' ? 'Чертёж' : t]).map(([id, t]) => `<button class="${tab === id ? 'on' : ''}" data-tab="${id}">${t}${id === 'check' && warns ? ` · ${warns}` : ''}</button>`).join('')}</nav>
    <div id="prodTab">${TAB[tab]()}</div>
  </div>`;
  if (tab === 'sketch') fillSketch();
  if (tab === 'sheets') fillSheets();
}
const SF = { mod: t => t.startsWith('Модуль'), det: t => t.startsWith('Чертежи'), cut: t => t.startsWith('Раскрой'), doc: t => /Спецификация|Ведомость|розеток|Проверка/.test(t) };
async function fillSheets() {
  const box = document.getElementById('sheetList');
  const list = (await getSheets('shop')).filter(x => sheetFilter === 'all' || SF[sheetFilter](x.title));
  if (!box.isConnected) return;
  box.innerHTML = list.map(x => `<figure class="sheet-a4">${x.svg.replace('width="297mm" height="210mm"', '')}<figcaption>${e(x.title)}</figcaption></figure>`).join('');
}

// ── вкладки ─────────────────────────────────────────────────
const TAB = {
  sketch() {
    return `<section class="card">
      <div class="card-h"><div class="grow">Эскиз для клиента<small>Визуализация, материалы и цена на одном листе</small></div></div>
      <img class="poster" id="posterImg" alt="Эскиз кухни" width="2400" height="1600">
      <div class="views" id="views"></div>
      <div class="row"><button class="btn primary block" data-p="poster">Скачать эскиз</button></div>
    </section>`;
  },
  sheets() {
    const F = [['all', 'Все'], ['mod', 'Модули'], ['det', 'Детали'], ['cut', 'Раскрой'], ['doc', 'Ведомости']];
    return `<section class="card"><div class="card-h"><div class="grow">Листы документации<small>Как в мебельных САПР: рамка, штамп, масштаб. Эти же листы — в PDF</small></div></div>
      <div class="chips-f">${F.map(([id, t]) => `<button class="${sheetFilter === id ? 'on' : ''}" data-sf="${id}">${t}</button>`).join('')}</div>
      <div id="sheetList" class="sheet-list"><p class="hint">Рисуем листы…</p></div></section>`;
  },
  draw() {
    const s = C.state;
    if (isF()) return `<section class="card"><div class="card-h"><div class="grow">Сборочный чертёж<small>Вид спереди с открыванием (вершина треугольника — петли), наполнение в свету, разрез</small></div></div>
      <div class="drw-wrap">${furnDrawingSVG(s.furn)}</div></section>`;
    const names = { A: 'Стена A', B: 'Стена B', C: 'Стена C', I: 'Остров (вид со стороны кухни)' };
    return `<section class="card"><div class="card-h"><div class="grow">План сверху<small>Модули, столешница, остров и проходы</small></div></div>
        <div class="drw-wrap">${planSVG(s)}</div></section>
      ${wallKeys(s).map(k => `<section class="card"><div class="card-h"><div class="grow">Развёртка: ${names[k]}<small>Фасады, открывание (вершина треугольника — петли), высоты, розетки</small></div></div>
        <div class="drw-wrap">${elevationSVG(s, k)}</div></section>`).join('')}
      ${socketsCard()}`;
  },
  parts() {
    const k = cache.cl;
    const edgeName = (g, x) => (x === 'M' ? find(EDGES, g.edgeMain || C.state.finish.edge).name : 'ПВХ 0,4 мм');
    return `<section class="card">
      <div class="card-h"><div class="grow">Деталировка<small>${k.parts.length} позиций, ${k.parts.reduce((a, p) => a + p.qty, 0)} деталей · длина — вдоль текстуры</small></div></div>
      <div class="legend"><span class="ed"><i class="M"></i> основная кромка</span><span class="ed"><i class="T"></i> ПВХ 0,4 мм</span><span>Порядок: Д1 Д2 · Ш1 Ш2</span></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>№</th><th>Деталь</th><th class="num">Длина</th><th class="num">Ширина</th><th class="num">Шт</th><th>Кромка</th><th>${isF() ? 'Секции' : 'Модули'}</th></tr></thead>
        <tbody>${k.groups.map(g => {
          const n = cache.nests.find(x => x.g.key === g.key);
          const head = `${e(g.name)} · ${r1(g.area)} м²${n ? ` · ${n.n.sheets.length} л.` : ''}${g.order ? ' · заказ на фабрике' : ''}`;
          return `<tr class="grp"><td colspan="7">${head}</td></tr>` + g.parts.map(p => `<tr>
            <td class="n">${p.n}</td><td>${e(p.name)}${p.note ? `<span class="mods"> · ${e(p.note)}</span>` : ''}</td>
            <td class="num">${p.L}</td><td class="num">${p.W}</td><td class="num">${p.qty}</td>
            <td><span class="ed" title="${p.edges.map(x => (x ? edgeName(g, x) : '—')).join(', ')}">${p.edges.map(x => `<i class="${x || ''}"></i>`).join('')}</span></td>
            <td class="mods">${e(p.codes)}</td></tr>`).join('');
        }).join('')}</tbody></table></div>
      <p class="note">Кромка всего: ${Object.entries(k.edgeM).map(([t, v]) => `${find(EDGES, t).name} — ${r1(v)} м`).join(', ')} (без запаса). Толщина корпуса ${k.thickness} мм, зазор между фасадами 3 мм.</p>
    </section>`;
  },
  nest() {
    if (!cache.nests.length) return '<section class="card"><p class="hint">Нет листовых материалов.</p></section>';
    return cache.nests.map(({ g, n }) => `<section class="card">
      <div class="card-h"><div class="grow">${e(g.name)}<small>${n.sheets.length} л. · деталей ${n.sheets.reduce((a, sh) => a + sh.placed.length, 0)} · средняя загрузка ${Math.round((n.sheets.reduce((a, sh) => a + sh.use, 0) / Math.max(1, n.sheets.length)) * 100)}%${g.grain ? ' · по текстуре' : ''}</small></div></div>
      ${n.over.length ? `<p class="hint warn">Не помещаются на лист: ${n.over.map(x => `№${x.n} ${x.L}×${x.W}`).join(', ')} — нужно сращивание или другой формат.</p>` : ''}
      ${n.sheets.map((sh, i) => `<div class="sheet-card"><h4>Лист ${i + 1} из ${n.sheets.length}<span>загрузка ${Math.round(sh.use * 100)}% · ${sh.placed.length} дет.</span></h4><div class="drw-wrap">${sheetSVG(sh, n, g.grain)}</div></div>`).join('')}
    </section>`).join('') + '<p class="note">Раскрой гильотинный (полосы → столбцы), пропил 4 мм, обрезка кромки листа 10 мм. Номера деталей — как в деталировке.</p>';
  },
  buy() {
    const groups = [...new Set(cache.buy.map(x => x.group))];
    const cl = cache.cl;
    return `<div class="pgrid">${groups.map(gr => `<section class="card"><div class="card-h"><div class="grow">${e(gr)}</div></div>
      <ul class="lines">${cache.buy.filter(x => x.group === gr).map(x => `<li><div>${e(x.name)}${x.note ? `<small>${e(x.note)}</small>` : ''}</div><b>${r1(x.qty)} ${x.unit}</b></li>`).join('')}</ul></section>`).join('')}
      <section class="card"><div class="card-h"><div class="grow">Плитные материалы</div></div>
      <ul class="lines">${cl.groups.map(g => {
        const n = cache.nests.find(x => x.g.key === g.key);
        return `<li><div>${e(g.name)}<small>${g.count} дет.</small></div><b>${n ? `${n.n.sheets.length} л.` : `${r1(g.area)} м²`}</b></li>`;
      }).join('')}
      ${Object.entries(cl.edgeM).map(([t, v]) => `<li><div>Кромка ${find(EDGES, t).name}<small>+10% запас</small></div><b>${r1(v * 1.1)} м</b></li>`).join('')}</ul></section></div>`;
  },
  cost() {
    const k = cache.cost, p = cache.p;
    return `<div class="pgrid">
      <section class="card"><div class="card-h"><div class="grow">Себестоимость<small>Закупка, работа цеха, монтаж</small></div></div>
        <ul class="lines">${k.lines.map(l => `<li><div>${e(l.name)}${l.note ? `<small>${e(l.note)}</small>` : ''}</div><b>${m(l.sum)}</b></li>`).join('')}
        <li class="sum"><div>Итого себестоимость</div><b>${m(k.total)}</b></li></ul></section>
      <section class="card"><div class="card-h"><div class="grow">Цена для клиента<small>Как в смете</small></div></div>
        <ul class="lines">${p.items.map(i => `<li><div>${e(i.name)}<small>${e(i.note)}</small></div><b>${m(i.sum)}</b></li>`).join('')}
        ${p.services.map(i => `<li><div>${e(i.name)}</div><b>${m(i.sum)}</b></li>`).join('')}
        <li class="sum"><div>Итого клиенту</div><b>${m(p.total)}</b></li>
        <li class="sum"><div>Прибыль</div><b style="color:var(--green)">${m(k.profit)}</b></li></ul></section>
    </div><p class="note">Закупочные цены и коэффициенты меняются в <b>config.js</b> → COST. Клиент себестоимость не видит.</p>`;
  },
  check() {
    const icon = { ok: '✓', info: 'i', warn: '!', error: '✕' };
    return `<section class="card"><div class="card-h"><div class="grow">Проверка проекта<small>Эргономика, техника, размеры — до запуска в цех</small></div></div>
      <ul class="checks">${cache.checks.map(x => `<li class="${x.level}"><i>${icon[x.level]}</i><span>${e(x.text)}</span></li>`).join('')}</ul></section>
      ${isF() ? '' : modulesCard()}`;
  },
};

function socketsCard() {
  const wallName = k => (k === 'island' ? 'Остров' : `Стена ${k}`);
  return `<section class="card"><div class="card-h"><div class="grow">Схема розеток для электрика<small>Высота — от чистого пола до центра, расстояние — от угла стены</small></div></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>№</th><th>Назначение</th><th>Стена</th><th class="num">От угла</th><th class="num">Высота</th><th>Тип</th></tr></thead>
    <tbody>${cache.sk.map(x => `<tr><td class="n">${x.n}</td><td>${e(x.purpose)}</td><td>${wallName(x.wall)}</td><td class="num">${x.wall === 'island' ? '—' : x.at}</td><td class="num">${x.y}</td><td>${x.gang === 2 ? 'двойная' : 'одинарная'}${x.kind === 'power' ? ', силовая' : ''}</td></tr>`).join('')}</tbody></table></div></section>`;
}

function frontsText(b) {
  const map = new Map();
  for (const f of b.fronts) {
    const key = `${Math.round(f.w - 3)}×${Math.round(f.h - 3)}${f.kind.startsWith('glass') ? ' стекло' : f.kind === 'drawer' ? ' ящ.' : f.kind === 'lift' ? ' подъёмн.' : ''}`;
    map.set(key, (map.get(key) || 0) + 1);
  }
  return [...map].map(([k, n]) => `${n > 1 ? n + '× ' : ''}${k}`).join(', ');
}
function modulesCard() {
  const d = C.state.dims;
  return `<section class="card"><div class="card-h"><div class="grow">Спецификация модулей<small>Ширина × высота × глубина корпуса, фасады в размер (с зазором 3 мм)</small></div></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Модуль</th><th>Тип</th><th>Корпуса</th><th>Фасады</th></tr></thead>
    <tbody>${cache.blocks.map(b => `<tr><td class="n">${b.code}</td><td>${e(MODULE_TYPES[b.type].name)}</td>
      <td class="mods">${b.boxes.map(x => `${b.w}×${Math.round(x.h)}×${x.d}`).join('<br>') || (b.type === 'fridge' ? 'ниша ' + b.w : '—')}</td>
      <td class="mods">${frontsText(b) || '—'}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">Цоколь ${d.plinth} мм, корпус ${d.lowerH} мм, глубина с фасадом ${d.depth} мм.</p></section>`;
}

// ── эскиз-постер ────────────────────────────────────────────
let posterUrl = null;
async function fillSketch() {
  const img = document.getElementById('posterImg');
  if (!img) return;
  if (!C.scene) { img.alt = '3D ещё загружается — откройте раздел через пару секунд'; return; }
  if (!posterUrl) posterUrl = await makePoster();
  img.src = posterUrl.poster;
  document.getElementById('views').innerHTML = posterUrl.views.map(u => `<img src="${u}" alt="Вид кухни">`).join('');
}

function wrap(g, text, x, y, maxW, lh, maxLines = 3) {
  const words = String(text).split(' ');
  let line = '', n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) {
      g.fillText(line, x, y); y += lh; line = w; n++;
      if (n >= maxLines - 1) { line = words.slice(words.indexOf(w)).join(' '); break; }
    } else line = t;
  }
  while (g.measureText(line).width > maxW && line.length > 3) line = line.slice(0, -2);
  g.fillText(line, x, y);
  return y + lh;
}
const loadImg = url => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

async function makePoster() {
  const s = C.state, sc = C.scene;
  try { await document.fonts.load('800 40px Manrope'); await document.fonts.load('600 20px Manrope'); } catch { /* шрифт по умолчанию */ }
  // главный кадр — последний рендер из студии, если он есть
  const rd = C.renders?.()[0];
  const main = rd ? rd.url : sc.snapshot(1544, 1048, 'persp');
  const front = sc.snapshot(760, 432, 'front');
  const top = isF() ? sc.snapshot(760, 432, 'front', { dims: true }) : sc.snapshot(760, 432, 'top');
  const [iMain, iFront, iTop] = await Promise.all([loadImg(main), loadImg(front), loadImg(top)]);
  const cv = document.createElement('canvas');
  cv.width = 2400; cv.height = 1600;
  const g = cv.getContext('2d');
  g.fillStyle = '#eceee9'; g.fillRect(0, 0, 2400, 1600);
  // вписать картинку с обрезкой по центру (cover)
  const pic = (im, x, y, w, h, r) => {
    if (!im) return;
    const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k;
    g.save(); rr(g, x, y, w, h, r); g.clip(); g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h); g.restore();
  };
  pic(iMain, 48, 48, 1544, 1048, 40);
  pic(iFront, 48, 1120, 760, 432, 32);
  pic(iTop, 832, 1120, 760, 432, 32);
  // подписи на картинках
  const tag = (t, x, y) => {
    g.font = '700 24px Manrope, sans-serif';
    const w = g.measureText(t).width + 36;
    g.fillStyle = 'rgba(255,255,255,.8)'; rr(g, x, y, w, 46, 23); g.fill();
    g.fillStyle = '#131915'; g.fillText(t, x + 18, y + 31);
  };
  tag(rd ? 'Визуализация' : '3D-визуализация', 72, 72); tag('Фронтально', 72, 1144); tag(isF() ? 'Размеры' : 'Сверху', 856, 1144);

  // правая панель
  g.fillStyle = '#121814'; rr(g, 1616, 48, 736, 1048, 40); g.fill();
  let y = 120;
  g.fillStyle = '#a9b5ad'; g.font = '700 22px Manrope, sans-serif'; g.fillText(isF() ? 'ДИЗАЙН-ПРОЕКТ МЕБЕЛИ' : 'ДИЗАЙН-ПРОЕКТ КУХНИ', 1664, y);
  g.fillStyle = '#ffffff'; g.font = '800 56px Manrope, sans-serif'; y = wrap(g, s.name, 1664, y + 70, 640, 62, 2);
  g.fillStyle = '#a9b5ad'; g.font = '600 24px Manrope, sans-serif';
  const ft = isF() ? furnText(s.furn) : null;
  g.fillText(isF() ? `${ft.type} · ${ft.size} · ${new Date().toLocaleDateString('ru-RU')}` : `${{ straight: 'Прямая', L: 'Угловая', U: 'П-образная' }[s.layout]} · ${wallsFor(s.layout).map(k => s.lengths[k]).join(' × ')} мм · ${new Date().toLocaleDateString('ru-RU')}`, 1664, y + 4);
  y += 50;
  const H = heights(s.dims, find(TOPS, s.finish.topMat).thickness);
  const rows = isF() ? fRows(ft, kindOf(s.furn)) : [
    ['Высота', `${C.kmodeName()}, верх ${H.top} мм`],
    ['Фасады', C.facadeText()],
    ['Корпус', `${find(BODIES, s.finish.bodyMat).name}, ${DECORS.find(d => d.id === s.finish.bodyDecor)?.name}`],
    ['Столешница', `${find(TOPS, s.finish.topMat).name}, ${DECORS.find(d => d.id === s.finish.topDecor)?.name}`],
    ['Фурнитура', C.hwName(HINGES, 'hinge')],
    ['Ручки', C.handleText()],
    ['Техника', C.techText()],
  ];
  if (C.designText() && !isF()) rows.push(['Дизайн', C.designText()]);
  for (const [k, v] of rows) {
    g.strokeStyle = '#2b362f'; g.lineWidth = 2; g.beginPath(); g.moveTo(1664, y); g.lineTo(2304, y); g.stroke();
    g.fillStyle = '#a9b5ad'; g.font = '600 21px Manrope, sans-serif'; g.fillText(k, 1664, y + 36);
    g.fillStyle = '#f1f4f0'; g.font = '700 23px Manrope, sans-serif';
    y = wrap(g, v, 1830, y + 36, 474, 30, 2) + 6;
    if (y > 900) break;
  }
  // образцы материалов
  const kdF = isF() ? kindOf(s.furn) : '';
  const sw = [[kdF === 'stair' ? 'Ступени' : kdF === 'door' ? 'Полотно' : 'Фасады', isF() ? (kdF === 'stair' ? s.furn.sTread : s.furn.facadeDecor) : s.finish.facadeDecor]];
  if (kdF && kdF !== 'cabinet') { /* у дверей и лестниц — один основной материал */ } else if (isF()) {
    sw.push(['Корпус', s.furn.bodyDecor]);
    const td = find(FTOPS, s.furn.top).decor;
    if (td && td !== 'facade') sw.push(['Крышка', td]);
  } else {
    if (s.design.twoTone && s.dims.uppers) sw.push(['Верх', s.design.upperDecor]);
    sw.push(['Корпус', s.finish.bodyDecor], ['Столешница', s.finish.topDecor]);
  }
  const hf = find(HANDLE_FINISHES, isF() ? s.furn.handleFinish : s.hw.handleFinish);
  let x = 1664;
  const sy = 960;
  for (const [t, id] of [...sw, ['Ручки', null]]) {
    const d = id ? DECORS.find(q => q.id === id) : null;
    g.fillStyle = d ? d.hex : hf.color;
    g.beginPath(); g.arc(x + 42, sy, 42, 0, Math.PI * 2); g.fill();
    if (d?.kind === 'wood') { g.strokeStyle = 'rgba(60,30,10,.25)'; g.lineWidth = 3; for (let k = -30; k <= 30; k += 12) { g.beginPath(); g.moveTo(x + 42 + k, sy - 38); g.lineTo(x + 42 + k + 4, sy + 38); g.stroke(); } }
    if (d?.kind === 'marble') { g.strokeStyle = 'rgba(110,110,118,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 10, sy - 20); g.lineTo(x + 70, sy + 25); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.arc(x + 42, sy, 42, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#a9b5ad'; g.font = '600 18px Manrope, sans-serif'; g.textAlign = 'center'; g.fillText(t, x + 42, sy + 72); g.textAlign = 'left';
    x += 124;
  }
  // цена
  g.fillStyle = '#3e7451'; rr(g, 1616, 1120, 736, 432, 40); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 26px Manrope, sans-serif'; g.fillText(isF() ? 'Стоимость изделия' : 'Стоимость кухни', 1664, 1190);
  g.fillStyle = '#fff'; g.font = '800 84px Manrope, sans-serif'; g.fillText(C.money(cache.p.total).replace(/ /g, ' '), 1664, 1290);
  g.fillStyle = 'rgba(255,255,255,.78)'; g.font = '600 22px Manrope, sans-serif';
  wrap(g, isF() ? 'Предварительный расчёт. Окончательная цена — после замера. Сборка и доставка указаны в смете.' : 'Предварительный расчёт. Окончательная цена — после замера. Техника и мойка в стоимость не входят.', 1664, 1350, 640, 32, 3);
  g.font = '800 34px Manrope, sans-serif'; g.fillStyle = '#fff';
  if (isF()) { g.fillText(fCount(s.furn), 1664, 1500); g.fillText(`${cache.cl.parts.reduce((a, p) => a + p.qty, 0)} деталей`, 1964, 1500); }
  else { g.fillText(`${cache.blocks.length} модулей`, 1664, 1500); g.fillText(`${cache.sk.length} розеток`, 1964, 1500); }
  return { poster: cv.toDataURL('image/jpeg', 0.92), views: [main, front, top] };
}

// ── комплект документов (листы А4 со штампом, PDF) ──────────
function specLines() {
  const s = C.state;
  if (isF()) {
    const t = furnText(s.furn);
    return [`Изделие: ${t.type}, ${t.size}`, ...fRows(t, kindOf(s.furn)).map(([a, b]) => `${a}: ${b}`),
      `${fCount(s.furn)}, деталей: ${cache.cl.parts.reduce((a, p) => a + p.qty, 0)}`];
  }
  return [
    `Кухня: ${{ straight: 'прямая', L: 'угловая', U: 'П-образная' }[s.layout]}, ${wallsFor(s.layout).map(k => s.lengths[k]).join(' × ')} мм`,
    `Высота: ${C.kmodeName()}, потолок ${s.dims.ceiling} мм`,
    `Фасады: ${C.facadeText()}`,
    `Корпус: ${C.bodyText()}`,
    `Столешница: ${find(TOPS, s.finish.topMat).name}, ${DECORS.find(d => d.id === s.finish.topDecor)?.name || ''}`,
    `Фурнитура: ${C.hwName(HINGES, 'hinge')}`,
    `Ручки: ${C.handleText()}`,
    `Техника: ${C.techText()}`,
    ...(C.designText() ? [`Дизайн: ${C.designText()}`] : []),
    `Модулей: ${cache.blocks.length}, деталей: ${cache.cl.parts.reduce((a, p) => a + p.qty, 0)}`,
  ];
}
let sheetsCache = {};
// уменьшить картинку до max px по длинной стороне → dataURL (для вставки в лист)
async function shrink(url, max) {
  const im = await loadImg(url);
  if (!im) return null;
  const k = Math.min(1, max / Math.max(im.width, im.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.88);
}
async function getSheets(kind) {
  if (sheetsCache[kind]) return sheetsCache[kind];
  if (!posterUrl && C.scene) posterUrl = await makePoster();
  const priceRows = [...cache.p.items.map(i => [i.name, i.note, m(i.sum)]), ...cache.p.services.map(i => [i.name, '', m(i.sum)])];
  const r = [`Итого`, '', m(cache.p.total)]; r.bold = true; priceRows.push(r);
  // рендеры из студии — отдельными листами в проекте для клиента
  const renders = kind === 'client' ? await Promise.all((C.renders?.() || []).slice(0, 4).map(r => shrink(r.url, 2200))) : [];
  sheetsCache[kind] = (isF() ? buildFurnSheets : buildSheets)(C.state, { kind, poster: posterUrl?.poster, specLines: specLines(), priceRows, renders: renders.filter(Boolean) });
  return sheetsCache[kind];
}
let busy = false;
async function doPdf(kind) {
  if (busy) return;
  busy = true;
  try {
    C.toast('Готовим листы…');
    const sheets = await getSheets(kind);
    const { sheetsToPdf } = await import('./pdf.js');
    let lastT = 0;
    const blob = await sheetsToPdf(sheets, `${C.state.name} — ${kind === 'client' ? 'проект для клиента' : 'документация для цеха'}`, (i, n) => {
      if (Date.now() - lastT > 700) { lastT = Date.now(); C.toast(`PDF: лист ${i} из ${n}`); }
    });
    await C.download(`${C.fileName()}-${kind === 'client' ? 'proekt' : 'tseh'}.pdf`, blob);
  } catch (err) {
    console.error(err);
    C.toast('Не получилось собрать PDF');
  } finally { busy = false; }
}

async function onClick(ev) {
  const sf = ev.target.closest('[data-sf]');
  if (sf) { sheetFilter = sf.dataset.sf; render(); return; }
  const t = ev.target.closest('[data-tab],[data-p]');
  if (!t) return;
  if (t.dataset.tab) {
    tab = t.dataset.tab;
    render();
    document.querySelector('.prod .tabs')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    return;
  }
  const a = t.dataset.p;
  if (a === 'close') return closeProd();
  if (a === 'poster') {
    if (!C.scene) return C.toast('3D ещё загружается');
    if (!posterUrl) { C.toast('Рисуем эскиз…'); posterUrl = await makePoster(); }
    C.download(`${C.fileName()}-eskiz.jpg`, posterUrl.poster);
  }
  if (a === 'pdf') doPdf('shop');
  if (a === 'pdfc') doPdf('client');
  if (a === 'csv') C.download(`${C.fileName()}-detalirovka.csv`, isF() ? furnCSV(C.state) : cutCSV(C.state), 'text/csv;charset=utf-8');
}

