import {
  CURRENCY, CONTACTS, PRICES, DECORS, BODIES, EDGES, BACKS, FACADES, FINISHES, STYLES, TOPS, APRONS,
  HINGES, RUNNERS, LIFTS, HANDLES, HANDLE_FINISHES, HW_PRESETS, MODULE_TYPES,
  LIGHTS, CORNICES, PLINTH_COLORS, WALL_COLORS, FLOORS, ISLAND_MODES, PENDANTS, RADII, COOKTOPS, HOODS,
  STYLE_PRESETS, UPPER_VARIANTS, DRAWER_LAYOUTS, UPPER_TYPES,
} from './config.js';
import {
  defaultState, autofillAll, autofillWall, normalize, sanitize, price, wallsFor, usableLength, heights,
  minWidth, cornerAllowed, newId, find, LIFT_MAX_H, handleUnitPrice, islandLayout, sockets, isCounter,
  doorsOf, shelvesOf, drawerPlan, upperFromLower, upperCornerAllowed, geometry, openShelfN,
} from './model.js';
import { blocks } from './production.js';
import {
  FTYPES, FGROUPS, CELLS, BASES, FTOPS, FSTYLES, SLIDES, FPRESETS, FPRICES, LIMITS,
  furnFromType, defaultFurn, normFurn, sanitizeFurn, furnLayout, furnPrice, furnText,
  kindOf, limitsOf, INSERTS, HPOS, HPOS_G, FITS, cellFront, shelvesOf as fShelves,
} from './furniture.js';
import { DLEAFS, DGLASS, DFRAMES, DLOCKS, DHINGES, DHANDLES, SSHAPES, SFRAMES, STREADS, SRAILS, SMETALS, doorLayout, stairLayout } from './doorstair.js';

// Скрипт Telegram подгружаем только внутри Telegram: обычный посетитель сайта
// не обращается ни к каким сторонним серверам.
const launchedInTelegram = /tgWebApp/.test(location.hash + location.search) || 'TelegramWebviewProxy' in window;
if (launchedInTelegram) {
  await new Promise(resolve => {
    const sc = document.createElement('script');
    sc.src = 'https://telegram.org/js/telegram-web-app.js';
    sc.onload = sc.onerror = resolve;
    document.head.append(sc);
  });
}
const tg = window.Telegram?.WebApp;
const inTelegram = !!(tg && tg.initData);
// Заявку через бота можно отправить, только если приложение открыто кнопкой клавиатуры бота
const canSendToBot = inTelegram && !tg.initDataUnsafe?.query_id;
const STORE = 'kitchen-calc-v2';

const KSTEPS = [
  { key: 'layout', title: 'Планировка' },
  { key: 'dims', title: 'Высоты и глубины' },
  { key: 'modules', title: 'Модули по стенам' },
  { key: 'tech', title: 'Техника и розетки' },
  { key: 'island', title: 'Остров' },
  { key: 'hardware', title: 'Фурнитура' },
  { key: 'finish', title: 'Фасады и верх' },
  { key: 'design', title: 'Дизайн' },
  { key: 'total', title: 'Итог' },
];
const FSTEPS = [
  { key: 'ftype', title: 'Изделие и размеры' },
  { key: 'fbuild', title: 'Секции и наполнение' },
  { key: 'fdesign', title: 'Фасады и материалы' },
  { key: 'fstyle', title: 'Ручки, фурнитура, свет' },
  { key: 'total', title: 'Итог' },
];
const DSTEPS = [
  { key: 'ftype', title: 'Дверь и проём' },
  { key: 'dbuild', title: 'Конструкция' },
  { key: 'ddesign', title: 'Полотно и цвет' },
  { key: 'dhw', title: 'Ручка и фурнитура' },
  { key: 'total', title: 'Итог' },
];
const SSTEPS = [
  { key: 'ftype', title: 'Лестница и высота' },
  { key: 'sbuild', title: 'Конструкция' },
  { key: 'sdesign', title: 'Ступени и ограждение' },
  { key: 'total', title: 'Итог' },
];
let STEPS = KSTEPS;
function syncSteps() {
  STEPS = state.product === 'furniture' ? ({ door: DSTEPS, stair: SSTEPS }[kindOf(state.furn)] || FSTEPS) : KSTEPS;
  state.step = Math.max(0, Math.min(STEPS.length - 1, state.step));
}

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => new Intl.NumberFormat('ru-RU').format(Math.round(n / 10) * 10) + '\u00a0' + CURRENCY;
const getPath = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };
const haptic = (t = 'light') => { try { tg?.HapticFeedback?.impactOccurred(t); } catch { /* вне Telegram */ } };

// ── состояние ───────────────────────────────────────────────
function fromHash() {
  const m = location.hash.match(/(?:^#|&)s=([\w-]{1,8000})/);
  if (!m) return null;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(b64))));
  } catch { return null; }
}
// Полное состояние: кухня + корпусная мебель (что считаем — state.product)
function fullDefault(product = 'kitchen') {
  const s = defaultState();
  s.product = product;
  s.furn = defaultFurn();
  return s;
}
function fullSanitize(raw) {
  const s = sanitize(raw);
  s.product = raw?.product === 'furniture' ? 'furniture' : 'kitchen';
  s.furn = sanitizeFurn(raw?.furn);
  return s;
}
function toHash(s) {
  // в ссылку кладём только то, что считаем сейчас, — чтобы она была короче
  const src = s.product === 'furniture' ? { ...s, walls: undefined, upWalls: undefined, island: undefined } : { ...s, furn: undefined };
  return btoa(unescape(encodeURIComponent(JSON.stringify({ ...src, step: 0 })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
let startedShared = false;
function load() {
  const shared = fromHash();
  if (shared) {
    startedShared = true;
    if (!launchedInTelegram) history.replaceState(null, '', location.pathname + location.search);
    return fullSanitize(shared);
  }
  try {
    localStorage.removeItem('kitchen-calc-v1'); // старая версия хранила контакты — удаляем
    const raw = localStorage.getItem(STORE);
    if (raw) return fullSanitize(JSON.parse(raw));
  } catch { /* нет хранилища */ }
  return fullDefault();
}
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* нет хранилища */ } }, 250);
}

let state = load();
const ui = { home: !startedShared, cat: '', wall: 'A', row: 'low', sel: null, fsel: { c: 0, j: 0 }, search: { facade: '', body: '', top: '', ffacade: '', fbody: '' }, doors: false, dims: false, sockets: false, consent: false, extra: { name: '', qty: 1, price: '' } };

// ── 3D ──────────────────────────────────────────────────────
let scene = null, sceneQueued = false;
function queueScene() {
  if (!scene || sceneQueued) return;
  sceneQueued = true;
  requestAnimationFrame(() => { sceneQueued = false; scene.build(state); });
}
import('./scene.js')
  .then(({ KitchenScene }) => {
    scene = new KitchenScene($('#canvas'));
    scene.build(state);
    // касание модуля в 3D открывает его в конструкторе
    scene.onPick = p => {
      if (state.product === 'furniture') {
        if (!p?.furn) return;
        const fi = STEPS.findIndex(x => x.key === 'fbuild');
        ui.fsel = { c: p.col, j: 0 };
        haptic();
        if (state.step !== fi) goto(fi); else renderPanel();
        return;
      }
      const si = STEPS.findIndex(x => x.key === 'modules');
      if (!p) { if (state.step === si && ui.sel) { ui.sel = null; renderPanel(); } return; }
      ui.wall = p.wall; ui.row = p.row; ui.sel = p.id;
      haptic();
      if (state.step !== si) goto(si); else renderPanel();
      document.querySelector('.editor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    scene.setSockets(ui.sockets);
    $('#viewerHint').textContent = 'Крутите пальцем, щипок — масштаб';
    setTimeout(() => $('#viewerHint').classList.add('hide'), 3500);
  })
  .catch(err => {
    console.error(err);
    $('#viewerHint').textContent = 'Не удалось загрузить 3D — проверьте интернет';
  });

// ── мелкие элементы разметки ───────────────────────────────
function card(title, body, sub = '', extra = '') {
  return `<section class="card"><div class="card-h"><div class="grow">${title}${sub ? `<small>${sub}</small>` : ''}</div>${extra}</div>${body}</section>`;
}
function rangeField(label, path, min, max, step, unit = 'мм') {
  const v = getPath(state, path);
  return `<div class="range">
    <div class="range-top"><span>${label}</span>
      <b><input type="number" inputmode="numeric" data-num="${path}" min="${min}" max="${max}" step="${step}" value="${v}"> ${unit}</b></div>
    <input type="range" data-range="${path}" min="${min}" max="${max}" step="${step}" value="${v}" style="--p:${rangeP(v, min, max)}%">
  </div>`;
}
function rangeP(v, min, max) { return Math.round(((v - min) / (max - min)) * 100); }
function selectField(label, path, list) {
  const v = getPath(state, path);
  return `<label class="lbl">${label}</label><div class="select"><select data-select="${path}">
    ${list.map(o => `<option value="${o.id}" ${o.id === v ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}
  </select></div>`;
}
function optionList(path, list, showPrice = true, unit = '') {
  const v = getPath(state, path);
  return `<div class="opts">${list.map(o => `
    <button class="opt ${o.id === v ? 'on' : ''}" data-set="${path}" data-value="${o.id}">
      <span class="dot"></span>
      <span>${o.brand ? `<span class="brand b-${o.brand.toLowerCase()}">${o.brand}</span>` : ''}<span class="t">${esc(o.name)}</span>${o.note ? `<span class="n">${esc(o.note)}</span>` : ''}</span>
      ${showPrice && o.price ? `<span class="p">${money(o.price)}${unit ? `<small>${unit}</small>` : ''}</span>` : ''}
    </button>`).join('')}</div>`;
}
function chips(path, list) {
  const v = getPath(state, path);
  return `<div class="types">${list.map(o => `<button class="${o.id === v ? 'on' : ''}" data-set="${path}" data-value="${o.id}">${esc(o.name)}</button>`).join('')}</div>`;
}
function toggle(path, title, note = '') {
  return `<label class="switch"><span><b>${title}</b>${note ? `<small>${note}</small>` : ''}</span>
    <input type="checkbox" data-check="${path}" ${getPath(state, path) ? 'checked' : ''}></label>`;
}

function swatchStyle(d) {
  if (d.kind === 'wood') return `background:${d.hex} repeating-linear-gradient(93deg, rgba(60,30,10,.13) 0 2px, transparent 2px 7px, rgba(255,240,210,.12) 7px 8px, transparent 8px 13px)`;
  if (d.kind === 'stone') return `background:${d.hex} radial-gradient(rgba(0,0,0,.15) 1px, transparent 1.5px) 0 0/7px 7px`;
  if (d.kind === 'marble') return `background:${d.hex} linear-gradient(120deg, transparent 40%, rgba(110,110,118,.35) 42%, transparent 46%, transparent 70%, rgba(110,110,118,.25) 71%, transparent 74%)`;
  return `background:${d.hex}`;
}
function swatchGrid(key, path, allowed) {
  const q = ui.search[key].trim().toLowerCase();
  const v = getPath(state, path);
  const list = DECORS.filter(d => allowed.includes(d.id) && (!q || d.name.toLowerCase().includes(q)));
  if (!list.length) return `<div class="empty">Ничего не нашлось</div>`;
  return list.map(d => `<button class="sw ${d.id === v ? 'on' : ''}" data-set="${path}" data-value="${d.id}">
    <span style="${swatchStyle(d)}"></span>${esc(d.name)}</button>`).join('');
}
function decorPicker(key, title, matPath, decorPath, mats, extra = '') {
  const mat = find(mats, getPath(state, matPath));
  const decor = DECORS.find(d => d.id === getPath(state, decorPath));
  return card(`${title} · ${esc(decor?.name || '')}`,
    `${selectField('Материал', matPath, mats)}${extra}
     <label class="lbl">Цвет и декор</label>
     <input class="search" type="search" data-search="${key}" placeholder="Поиск: дуб, белый, мрамор…" value="${esc(ui.search[key])}">
     <div class="swatches" data-swatches="${key}" data-path="${decorPath}">${swatchGrid(key, decorPath, mat.decors)}</div>`,
    `${money(mat.price)} ${mats === TOPS ? 'за метр' : 'за м²'}`);
}

const ICONS = {
  straight: '<svg viewBox="0 0 56 56"><rect x="6" y="10" width="44" height="12" rx="3" class="sh" /><rect x="4" y="6" width="48" height="3" rx="1.5" class="ln"/></svg>',
  L: '<svg viewBox="0 0 56 56"><path class="sh"  d="M10 10h40v12H22v26H10z"/><path class="ln" d="M6 6h46v3H9v43H6z"/></svg>',
  U: '<svg viewBox="0 0 56 56"><path class="sh"  d="M10 10h36v38H34V22H22v26H10z"/><path class="ln" d="M6 6h44v46h-3V9H9v43H6z"/></svg>',
};

const decorName = id => DECORS.find(d => d.id === id)?.name || '';
const hwName = (list, key) => { const o = find(list, state.hw[key]); return `${o.brand ? o.brand + ' ' : ''}${o.name}`; };
function facadeText() {
  const f = state.finish;
  return `${find(FACADES, f.facadeMat).name}, ${STYLES[f.facadeStyle].name.toLowerCase()}, ${FINISHES[f.facadeFinish].name.toLowerCase()}, ${decorName(f.facadeDecor)}${f.glassUppers && state.dims.uppers ? ' + витрины со стеклом' : ''}`;
}
function bodyText() {
  const f = state.finish;
  return `${find(BODIES, f.bodyMat).name}, ${decorName(f.bodyDecor)}, кромка ${find(EDGES, f.edge).name}, задняя стенка ${find(BACKS, f.back).name}`;
}

// Высота кухни: режим верхних шкафов
const KMODES = [
  { id: 'standard', name: 'Стандартная', note: 'Верх на высоте ~2,2 м' },
  { id: 'ceiling', name: 'Под потолок', note: 'Верхние шкафы до потолка' },
  { id: 'two', name: 'Два ряда под потолок', note: 'Шкафы + антресоли' },
  { id: 'none', name: 'Без верхних', note: 'Только нижние модули' },
];
const kmode = () => (state.dims.uppers ? state.dims.upperMode : 'none');
const KICONS = {
  standard: '<svg viewBox="0 0 56 56"><rect x="4" y="4" width="48" height="2" class="ln"/><rect x="8" y="14" width="40" height="12" rx="2" class="sh" /><rect x="8" y="36" width="40" height="16" rx="2" class="sh"/></svg>',
  ceiling: '<svg viewBox="0 0 56 56"><rect x="4" y="4" width="48" height="2" class="ln"/><rect x="8" y="6" width="40" height="20" rx="2" class="sh" /><rect x="8" y="36" width="40" height="16" rx="2" class="sh"/></svg>',
  two: '<svg viewBox="0 0 56 56"><rect x="4" y="4" width="48" height="2" class="ln"/><rect x="8" y="6" width="40" height="7" rx="2" class="sh" /><rect x="8" y="14" width="40" height="12" rx="2" class="sh" /><rect x="8" y="36" width="40" height="16" rx="2" class="sh"/></svg>',
  none: '<svg viewBox="0 0 56 56"><rect x="4" y="4" width="48" height="2" class="ln"/><rect x="8" y="36" width="40" height="16" rx="2" class="sh" /></svg>',
};
function heightCard() {
  const top = find(TOPS, state.finish.topMat);
  const H = heights(state.dims, top.thickness);
  const km = kmode();
  const hint = {
    standard: `Верх кухни на высоте <b>${H.top} мм</b>, до потолка остаётся ${state.dims.ceiling - H.top} мм. Можно закрыть карнизом на шаге «Дизайн».`,
    ceiling: `Верхние шкафы <b>${H.upperH} мм</b> — от фартука до самого потолка, без пыльной полки сверху.${H.upperH > LIFT_MAX_H ? ' Для такой высоты подъёмники не ставятся — будут дверцы.' : ''}`,
    two: `Нижний ряд ${H.upperH} мм + антресоли <b>${H.mezzH} мм</b> до потолка.`,
    none: 'Только нижние модули — подойдёт под окно или открытые полки.',
  }[km];
  return card('Высота кухни', `
    ${rangeField('Высота потолка', 'dims.ceiling', 2400, 3300, 10)}
    <div class="opts four" style="margin-top:16px">${KMODES.map(k => `
      <button class="opt col ${km === k.id ? 'on' : ''}" data-act="kmode" data-mode="${k.id}">
        ${KICONS[k.id]}<span><span class="t">${k.name}</span><span class="n">${k.note}</span></span></button>`).join('')}</div>
    <p class="hint">${hint}</p>`, 'Меряйте от пола до потолка в самой низкой точке');
}

function handlesCard() {
  const h = find(HANDLES, state.hw.handle);
  const fin = find(HANDLE_FINISHES, state.hw.handleFinish);
  const types = HANDLES.map(o => ({ ...o, price: handleUnitPrice({ ...state.hw, handle: o.id, handleSize: o.sizes.includes(state.hw.handleSize) ? state.hw.handleSize : (o.sizes[1] || o.sizes[0] || 128) }) }));
  const orientable = ['rail', 'bracket', 'thin', 'shell', 'inset'].includes(h.id);
  return card('Ручки', `
    ${optionList('hw.handle', types, true, h.perMeter ? '' : 'за шт.')}
    ${h.push ? '' : `
      ${h.sizes.length ? `<label class="lbl" style="margin-top:16px">Длина (межосевое расстояние)</label>
        ${chips('hw.handleSize', h.sizes.map(v => ({ id: v, name: `${v} мм` })))}` : ''}
      <label class="lbl" style="margin-top:16px">Цвет и покрытие</label>
      <div class="swatches small">${HANDLE_FINISHES.map(f => `<button class="sw ${f.id === fin.id ? 'on' : ''}" data-set="hw.handleFinish" data-value="${f.id}"><span class="metal" style="--c:${f.color}"></span>${f.name}</button>`).join('')}</div>
      ${orientable ? `<label class="lbl" style="margin-top:16px">На дверцах</label>
        ${chips('hw.handleOrient', [{ id: 'v', name: 'Вертикально' }, { id: 'h', name: 'Горизонтально' }])}` : ''}
      <p class="hint">Цена одной ручки: <b>${money(handleUnitPrice(state.hw))}</b>${h.perMeter ? ' за метр' : ''}. На ящиках ручки всегда горизонтальные.</p>`}`,
    'Видно на 3D-модели');
}
function handleText() {
  const h = find(HANDLES, state.hw.handle), f = find(HANDLE_FINISHES, state.hw.handleFinish);
  if (h.push) return `${h.brand} ${h.name}`;
  return `${h.name}${h.sizes.length ? ` ${state.hw.handleSize} мм` : ''}, ${f.name.toLowerCase()}`;
}
function islandText() {
  const I = state.island;
  const parts = [`${I.length}×${I.depth} мм`, find(ISLAND_MODES, I.mode).name.toLowerCase()];
  if (I.seating && islandLayout(state).seats) parts.push('барная зона');
  if (I.waterfall) parts.push('водопад');
  if (I.decor !== 'same') parts.push(decorName(I.decor));
  if (I.pendants) parts.push(`${I.pendants} светильника`);
  return parts.join(', ');
}
function designText() {
  const g = state.design, parts = [];
  if (g.twoTone && state.dims.uppers) parts.push(`верх ${decorName(g.upperDecor)}`);
  if (g.light !== 'none' && state.dims.uppers) parts.push(`подсветка ${find(LIGHTS, g.light).name.toLowerCase()}`);
  if (g.cornice !== 'none' && state.dims.uppers) parts.push(find(CORNICES, g.cornice).name.toLowerCase());
  if (g.endPanels) parts.push('боковины');
  if (g.plinth !== 'dark') parts.push(`цоколь ${find(PLINTH_COLORS, g.plinth).name.toLowerCase()}`);
  const acc = wallsFor(state.layout).flatMap(k => state.walls[k]).filter(m => m.accent).length;
  if (acc) parts.push(`акцент ${decorName(g.accentDecor)} (${acc} мод.)`);
  const ups = wallsFor(state.layout).flatMap(k => state.walls[k]).filter(m => m.up === 'open').length;
  if (ups && state.dims.uppers) parts.push(`открытые полки (${ups})`);
  if (g.radiusLower) parts.push(`низ ${find(RADII, g.radiusLower).name.toLowerCase()}`);
  if (g.radiusUpper && state.dims.uppers) parts.push(`верх ${find(RADII, g.radiusUpper).name.toLowerCase()}`);
  return parts.join(', ');
}
function techText() {
  const t = state.tech;
  return [`${find(COOKTOPS, t.cooktop).name.toLowerCase()} панель`, t.ovenUnder ? 'духовка под плитой' : 'духовка в пенале', `вытяжка: ${find(HOODS, t.hood).name.toLowerCase()}`].join(', ');
}

// ── шаги ────────────────────────────────────────────────────
const WALL_NAMES = { A: 'Стена A — основная', B: 'Стена B — слева', C: 'Стена C — справа' };

const RENDER = {
  layout() {
    const forms = [
      { id: 'straight', name: 'Прямая', note: 'одна стена' },
      { id: 'L', name: 'Угловая', note: 'две стены' },
      { id: 'U', name: 'П-образная', note: 'три стены' },
    ];
    return `${productCard()}
      ${card('Форма кухни', `<div class="opts three">${forms.map(f => `
        <button class="opt col ${state.layout === f.id ? 'on' : ''}" data-set="layout" data-value="${f.id}">
          ${ICONS[f.id]}<span><span class="t">${f.name}</span><span class="n">${f.note}</span></span></button>`).join('')}</div>`)}
      ${card('Длины стен', wallsFor(state.layout).map(k => rangeField(WALL_NAMES[k], `lengths.${k}`, 1200, 6000, 50)).join('') +
        `<p class="hint">Меряйте по стене от угла до угла (или до двери/окна, где гарнитур заканчивается).</p>`,
        state.layout === 'straight' ? '' : 'Стены B и C начинаются от угла — угол занят модулями стены A')}
      ${heightCard()}`;
  },

  dims() {
    const top = find(TOPS, state.finish.topMat);
    const H = heights(state.dims, top.thickness);
    return `
      ${card('Нижние модули',
        rangeField('Высота цоколя', 'dims.plinth', 60, 160, 10) +
        rangeField('Высота корпуса', 'dims.lowerH', 600, 900, 10) +
        rangeField('Глубина с фасадом', 'dims.depth', 450, 650, 10) +
        `<p class="hint">Столешница ${top.thickness} мм → рабочая поверхность на высоте <b>${H.counter} мм</b>. Удобно, когда она на 10–15 см ниже локтя.</p>`)}
      ${card('Верхние модули',
        toggle('dims.uppers', 'Верхние шкафы', 'Отключите, если нужны только полки или окно') +
        (state.dims.uppers ? `<p class="hint">Высота кухни: <b>${KMODES.find(k => k.id === kmode()).name.toLowerCase()}</b>, потолок ${state.dims.ceiling} мм — меняется на шаге «Планировка».</p>
          <div style="margin-top:16px">${
          rangeField('Высота фартука', 'dims.apron', 450, 800, 10) +
          (state.dims.upperMode !== 'ceiling' ? rangeField(state.dims.upperMode === 'two' ? 'Высота нижнего ряда' : 'Высота верхних шкафов', 'dims.upperH', 360, 960, 10) : '') +
          rangeField('Глубина верхних', 'dims.upperD', 250, 400, 10)}</div>
          <p class="hint">${{
            standard: `Верх гарнитура на высоте <b>${H.upperTop} мм</b>.`,
            ceiling: `Верхние шкафы <b>${H.upperH} мм</b> — от фартука до потолка, без пыльной полки сверху.${H.upperH > LIFT_MAX_H ? ' Для такой высоты подъёмники не ставятся — будут дверцы на петлях.' : ''}`,
            two: `Нижний ряд ${H.upperH} мм + антресоли <b>${H.mezzH} мм</b> до потолка ${state.dims.ceiling} мм.`,
          }[state.dims.upperMode]}</p>` : ''))}`;
  },

  modules() {
    const walls = wallsFor(state.layout);
    if (!walls.includes(ui.wall)) ui.wall = 'A';
    const key = ui.wall;
    const upRow = ui.row === 'up' && state.dims.uppers;
    const tabs = walls.length > 1 ? `<div class="tabs">${walls.map(k => `<button class="${k === key ? 'on' : ''}" data-act="wall" data-wall="${k}">Стена ${k} · ${state.lengths[k]}</button>`).join('')}</div>` : '';
    const rows = state.dims.uppers ? `<div class="tabs rows"><button class="${upRow ? '' : 'on'}" data-act="row" data-row="low">Нижний ряд и пеналы</button><button class="${upRow ? 'on' : ''}" data-act="row" data-row="up">Верхний ряд${state.upFree[key] ? ' · свой' : ''}</button></div>` : '';
    const preview = card('Вид спереди', `<div class="wallview">${wallPreview(key)}</div>`, 'Нажмите на модуль на развёртке или прямо в 3D');
    return `${tabs}${rows}${preview}${upRow ? upperRowView(key) : lowerRowView(key)}`;
  },

  island() {
    const I = state.island;
    if (!I.on) {
      return `${card('Кухонный остров', `
        <p class="hint" style="margin-top:0">Остров ставится напротив основной стены: дополнительная рабочая поверхность, хранение, барная стойка. Нужно минимум 90–100 см прохода с каждой стороны.</p>
        <div class="row"><button class="btn primary block" data-act="island-on">Добавить остров</button></div>`)}`;
    }
    const L = islandLayout(state);
    const fac = find(FACADES, state.finish.facadeMat);
    const roomDepth = state.layout === 'straight' ? null : Math.min(...wallsFor(state.layout).filter(k => k !== 'A').map(k => state.lengths[k]));
    const need = L.zBack + Math.max(0, L.overhang) + (L.seats ? 600 : 900);
    return `
      ${card('Остров', `
        ${toggle('island.on', 'Остров в проекте', 'Отключите, чтобы убрать остров')}
        <label class="lbl" style="margin-top:16px">Что внутри</label>
        ${chips('island.mode', ISLAND_MODES)}
        <div style="margin-top:16px">
        ${rangeField('Длина острова', 'island.length', 900, 4000, 50)}
        ${rangeField('Глубина столешницы', 'island.depth', 600, 1400, 10)}
        ${rangeField('Проход до основной кухни', 'island.gap', 800, 1500, 10)}
        ${rangeField('Сдвиг вдоль стены', 'island.shift', -1500, 1500, 10)}
        </div>
        <p class="hint">Модули: ${L.mods.map(m => `${MODULE_TYPES[m.type].short} ${m.w}`).join(' · ')}</p>
        ${roomDepth && need > roomDepth ? `<p class="hint warn">Острову может не хватить места: от стены A до края острова ${need} мм, а стены B/C — ${roomDepth} мм.</p>` : ''}
        ${state.island.gap < 900 ? '<p class="hint warn">Проход меньше 90 см — будет тесно открывать ящики.</p>' : ''}`)}
      ${card('Дизайн острова', `
        ${toggle('island.seating', 'Барная зона со стульями', L.overhang >= 250 ? `Свес ${L.overhang} мм, мест: ${L.seats}` : 'Нужна глубина столешницы от ' + (state.dims.depth + 270) + ' мм')}
        ${toggle('island.waterfall', 'Столешница-водопад', 'Столешница переходит на боковины до пола')}
        <label class="lbl" style="margin-top:16px">Цвет фасадов острова</label>
        <div class="swatches">
          <button class="sw ${I.decor === 'same' ? 'on' : ''}" data-set="island.decor" data-value="same"><span style="${swatchStyle(DECORS.find(d => d.id === state.finish.facadeDecor))}"></span>Как у кухни</button>
          ${DECORS.filter(d => fac.decors.includes(d.id) && d.id !== state.finish.facadeDecor).map(d => `<button class="sw ${d.id === I.decor ? 'on' : ''}" data-set="island.decor" data-value="${d.id}"><span style="${swatchStyle(d)}"></span>${esc(d.name)}</button>`).join('')}
        </div>
        <label class="lbl" style="margin-top:16px">Подвесные светильники</label>
        ${chips('island.pendants', [0, 1, 2, 3, 4].map(n => ({ id: n, name: n ? `${n} шт.` : 'Без светильников' })))}
        ${I.pendants ? `<div style="margin-top:12px">${optionList('island.pendantStyle', PENDANTS, true, 'за шт.')}</div>` : ''}`, 'Контрастный остров — популярный приём')}`;
  },

  tech() {
    const t = state.tech;
    const list = sockets(state);
    const wallName = k => (k === 'island' ? 'Остров' : `Стена ${k}`);
    const kindName = { apron: 'над столешницей', low: 'за модулями', high: 'вверху', power: 'силовая' };
    return `
      <p class="step-lead">Техника заказчика в смету не входит, но от неё зависят ниши, фасады и розетки. Розетки расставляются автоматически — электрику отдадите схему из раздела «Производство».</p>
      ${card('Варочная панель', `${chips('tech.cooktop', COOKTOPS)}<p class="hint">${esc(find(COOKTOPS, t.cooktop).note)}</p>
        <div style="margin-top:16px">${toggle('tech.ovenUnder', 'Духовой шкаф под варочной', 'Выключите, если духовка в пенале — под плитой будут ящики')}</div>
        ${!t.ovenUnder && !Object.values(state.walls).flat().some(m => m.type === 'ovenTall') ? '<p class="hint warn">Добавьте модуль «Пенал под духовку и СВЧ» на шаге «Модули».</p>' : ''}`)}
      ${card('Вытяжка', optionList('tech.hood', HOODS, false), 'Видно на 3D')}
      ${card(`Розетки · ${list.length} шт.`, `
        <ul class="sock-list">${list.map(x => `<li><i>${x.n}</i><div>${esc(x.purpose)}<small>${wallName(x.wall)}${x.wall !== 'island' ? `, ${x.at} мм от угла` : ''} · ${kindName[x.kind]}${x.gang === 2 ? ' · двойная' : ''}</small></div><b>h ${x.y}</b></li>`).join('')}</ul>
        <label class="lbl" style="margin-top:16px">Дополнительные розетки над столешницей</label>
        <div class="stepper"><button data-act="sock" data-d="-1" aria-label="Меньше">−</button><input type="number" readonly value="${t.apronExtra}"><button data-act="sock" data-d="1" aria-label="Больше">+</button></div>
        <div class="row"><button class="btn ${ui.sockets ? 'dark' : 'ghost'} block" data-act="show-sockets">${ui.sockets ? 'Скрыть метки на 3D' : 'Показать розетки на 3D'}</button></div>
        <p class="hint">Высота — от чистого пола до центра розетки. Розетки «за модулями» ставятся в соседний шкаф, а не за технику.</p>`, 'Номера совпадают с чертежами')}`;
  },

  design() {
    const g = state.design;
    const fac = find(FACADES, state.finish.facadeMat);
    const rIcon = r => `<svg viewBox="0 0 56 56"><rect x="13" y="5" width="30" height="46" rx="${[0, 1.5, 6, 13][RADII.findIndex(x => x.id === r)] || 0}" class="sh"/><rect x="37" y="20" width="2.5" height="14" rx="1.2" class="ln"/></svg>`;
    const radius = path => `<div class="opts four">${RADII.map(r => `
      <button class="opt col ${getPath(state, path) === r.id ? 'on' : ''}" data-set="${path}" data-value="${r.id}">${rIcon(r.id)}
        <span><span class="t">${r.name}</span><span class="n">${r.price ? '+' + money(r.price) + ' за фасад' : r.note}</span></span></button>`).join('')}</div>`;
    return `
      <p class="step-lead">Детали, которые делают кухню дизайнерской. Всё видно на 3D-модели и на чертежах.</p>
      ${card('Готовые стили', `<div class="styles">${STYLE_PRESETS.map(p => `<button class="style-card" data-act="style" data-style="${p.id}">
          <span class="dots">${p.colors.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${p.name}</b></button>`).join('')}</div>
        <p class="hint">Стиль меняет фасады, столешницу, фартук, ручки, подсветку, стены и пол. Дальше можно поменять любую деталь.</p>`, 'Начните с настроения — потом доведите до идеала')}
      ${card('Свой цвет', `<div class="color-row">
          <input type="color" data-color="design.customHex" value="${esc(g.customHex)}" aria-label="Выбрать цвет">
          <input type="text" class="search" data-hex="design.customHex" value="${esc(g.customHex.toUpperCase())}" maxlength="7" spellcheck="false" aria-label="Код цвета">
        </div>
        <div class="row">
          <button class="btn soft small" data-act="custom-to" data-to="facade">На фасады</button>
          ${state.dims.uppers ? '<button class="btn soft small" data-act="custom-to" data-to="upper">На верх</button>' : ''}
          <button class="btn soft small" data-act="custom-to" data-to="accent">На акцент</button>
        </div>
        <p class="hint">Любой цвет по коду или пипеткой: эмаль, плёнка, акрил, AGT, тонированный шпон. 16 популярных цветов RAL — в палитре крашеного МДФ на шаге «Фасады».</p>`, 'HEX / RAL / NCS')}
      ${card('Акцентные модули', `<div class="swatches small">${DECORS.filter(d => fac.decors.includes(d.id)).map(d => `<button class="sw ${d.id === g.accentDecor ? 'on' : ''}" data-set="design.accentDecor" data-value="${d.id}"><span style="${swatchStyle(d)}"></span>${esc(d.name)}</button>`).join('')}</div>
        <label class="lbl" style="margin-top:14px">Какие модули выделить</label>
        <div class="types">${wallsFor(state.layout).flatMap(k => state.walls[k].map((m, i) => ({ k, m, i }))).filter(x => x.m.type !== 'fridge').map(({ k, m, i }) => `<button class="${m.accent ? 'on' : ''}" data-act="acc" data-wall="${k}" data-id="${m.id}">${k}${i + 1} · ${MODULE_TYPES[m.type].short}</button>`).join('')}</div>
        <p class="hint">Например, пенал или остров другим цветом. В деталировке акцентные фасады идут отдельной группой.</p>`, 'Отдельный цвет для выбранных модулей')}
      ${card('Скругление нижних фасадов', radius('design.radiusLower'), 'Фрезеровка радиуса на углах фасада')}
      ${state.dims.uppers ? card('Скругление верхних фасадов', radius('design.radiusUpper'), 'Можно сделать отличным от нижних') : ''}
      ${state.dims.uppers ? card('Двухцветная кухня', `
        ${toggle('design.twoTone', 'Верхние фасады другого цвета', 'Например, светлый верх и тёмный низ')}
        ${g.twoTone ? `<div class="swatches">${DECORS.filter(d => fac.decors.includes(d.id)).map(d => `<button class="sw ${d.id === g.upperDecor ? 'on' : ''}" data-set="design.upperDecor" data-value="${d.id}"><span style="${swatchStyle(d)}"></span>${esc(d.name)}</button>`).join('')}</div>` : ''}`) : ''}
      ${state.dims.uppers ? card('Подсветка рабочей зоны', optionList('design.light', LIGHTS, true, 'за метр'), 'Светодиодная лента под верхними шкафами') : ''}
      ${state.dims.uppers ? card('Карниз', optionList('design.cornice', CORNICES, true, 'за метр'), kmode() === 'standard' ? 'Над верхними шкафами' : 'Закрывает стык с потолком') : ''}
      ${card('Боковины и цоколь', `
        ${toggle('design.endPanels', 'Декоративные боковины', 'Панели в цвет фасадов на открытых торцах кухни')}
        <label class="lbl" style="margin-top:16px">Цоколь</label>
        ${chips('design.plinth', PLINTH_COLORS)}`)}
      ${card('Интерьер для визуализации', `
        <label class="lbl">Цвет стен</label>
        <div class="swatches small">${WALL_COLORS.map(w => `<button class="sw ${w.id === g.wall ? 'on' : ''}" data-set="design.wall" data-value="${w.id}"><span style="background:${w.hex}"></span>${w.name}</button>`).join('')}</div>
        <label class="lbl" style="margin-top:16px">Пол</label>
        ${chips('design.floor', FLOORS)}
        <div style="margin-top:16px">${toggle('design.decorItems', 'Декор на 3D', 'Посуда на полках, доски, растения — для красивой картинки клиенту')}</div>
        <p class="hint">Стены и пол на цену не влияют — только чтобы примерить кухню к интерьеру.</p>`)}`;
  },

  hardware() {
    const preset = HW_PRESETS.find(p => Object.entries(p.hw).every(([k, v]) => state.hw[k] === v));
    return `
      <p class="step-lead">Названия — как в каталогах Blum и Hettich. Цены за единицу, количество посчитаем сами.</p>
      ${card('Готовый комплект', `<div class="types">${HW_PRESETS.map(p => `<button class="${preset?.id === p.id ? 'on' : ''}" data-act="preset" data-preset="${p.id}">${p.name}</button>`).join('')}</div>
        <p class="hint">Комплект меняет петли, направляющие и подъёмники. Дальше можно поменять любую позицию.</p>`)}
      ${card('Петли', optionList('hw.hinge', HINGES, true, 'за шт.'), 'С монтажными планками')}
      ${card('Направляющие ящиков', optionList('hw.runner', RUNNERS, true, 'за ящик'))}
      ${card('Подъёмники верхних шкафов', optionList('hw.lift', LIFTS, true, 'за шкаф'), state.dims.uppers ? 'Видно на 3D — нажмите «Открыть двери»' : 'Верхние шкафы отключены')}
      ${handlesCard()}`;
  },

  finish() {
    const f = state.finish;
    const fac = find(FACADES, f.facadeMat);
    const facExtra = `
      <label class="lbl">Фрезеровка</label>
      ${chips('finish.facadeStyle', fac.styles.map(id => ({ id, name: STYLES[id].name + (STYLES[id].add ? ` +${money(STYLES[id].add)}/м²` : '') })))}
      <label class="lbl">Покрытие</label>
      ${chips('finish.facadeFinish', fac.finishes.map(id => ({ id, name: FINISHES[id].name + (FINISHES[id].mult > 1 ? ` +${Math.round((FINISHES[id].mult - 1) * 100)}%` : '') })))}
      ${state.dims.uppers ? `<div style="margin-top:16px">${toggle('finish.glassUppers', 'Верхние фасады со стеклом', `Алюминиевая рамка, ${money(PRICES.glassFrame)} за м²`)}</div>` : ''}`;
    const bodyExtra = `
      <label class="lbl">Кромка</label>
      ${chips('finish.edge', EDGES.map(e => ({ id: e.id, name: `${e.name} · ${money(e.price)}/м` })))}
      <label class="lbl">Задняя стенка</label>
      ${chips('finish.back', BACKS)}`;
    return `
      ${decorPicker('facade', 'Фасады', 'finish.facadeMat', 'finish.facadeDecor', FACADES, facExtra)}
      ${decorPicker('body', 'Корпус', 'finish.bodyMat', 'finish.bodyDecor', BODIES, bodyExtra)}
      ${decorPicker('top', 'Столешница', 'finish.topMat', 'finish.topDecor', TOPS)}
      ${card('Фартук', optionList('finish.apron', APRONS, true, 'за м²'))}`;
  },

  total() {
    const p = price(state);
    const f = state.finish;
    const dn = id => DECORS.find(d => d.id === id)?.name || '';
    const mods = wallsFor(state.layout).reduce((a, k) => a + state.walls[k].length, 0) + (state.island.on ? islandLayout(state).mods.length : 0);
    const run = wallsFor(state.layout).reduce((a, k) => a + state.walls[k].reduce((b, m) => b + m.w, 0), 0);
    const ex = ui.extra;
    return `
      <section class="hero">
        <small>Цена для клиента</small>
        <div class="big">${money(p.total)}</div>
        <p>Предварительный расчёт до замера. Себестоимость и прибыль — в разделе «Производство».</p>
        <div class="tiles">
          <div><b>${mods}</b><span>модулей</span></div>
          <div><b>${(run / 1000).toFixed(1)} м</b><span>по стенам</span></div>
          <div><b>${sockets(state).length}</b><span>розеток</span></div>
        </div>
      </section>
      <button class="cta" data-act="prod"><div><b>В производство</b><span>Эскиз, чертежи, деталировка, раскрой, закупка</span></div>
        <i><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button>
      ${card('Из чего складывается цена', `<ul class="lines">
        ${p.items.map((i, k) => `<li><div>${esc(i.name)}<small>${esc(i.note)}</small></div><b>${money(i.sum)}</b>${i.extra ? `<button class="x" data-act="extra-del" data-i="${i.idx}" aria-label="Удалить">✕</button>` : ''}</li>`).join('')}
        <li class="sum"><div>Гарнитур</div><b>${money(p.goods)}</b></li>
        ${p.services.map(i => `<li><div>${i.name}</div><b>${money(i.sum)}</b></li>`).join('')}
        <li class="sum"><div>Итого</div><b>${money(p.total)}</b></li>
      </ul>`)}
      ${card('Свои позиции', `
        <p class="hint" style="margin-top:0">Добавьте то, чего нет в расчёте: мойку, смеситель, доставку на этаж, демонтаж…</p>
        <div class="add-row">
          <input class="field" data-extra="name" placeholder="Название" maxlength="60" value="${esc(ex.name)}">
          <input class="field" data-extra="qty" type="number" inputmode="numeric" min="1" placeholder="Шт" value="${esc(ex.qty)}">
          <input class="field" data-extra="price" type="number" inputmode="numeric" min="0" placeholder="Цена" value="${esc(ex.price)}">
        </div>
        <div class="row"><button class="btn ghost block" data-act="extra-add">+ Позиция</button></div>`)}
      ${card('Услуги', toggle('services.assembly', 'Сборка и установка', 'Мастера соберут и выставят по уровню') + toggle('services.delivery', 'Доставка', 'До подъезда, подъём — по договорённости'))}
      ${card('Проект', `<dl class="kv">
        <dt>Форма</dt><dd>${{ straight: 'Прямая', L: 'Угловая', U: 'П-образная' }[state.layout]}, ${wallsFor(state.layout).map(k => state.lengths[k]).join(' × ')} мм</dd>
        <dt>Верх</dt><dd>${!state.dims.uppers ? 'без верхних шкафов' : { standard: 'стандартные шкафы', ceiling: `до потолка ${state.dims.ceiling} мм`, two: `два ряда до потолка ${state.dims.ceiling} мм` }[state.dims.upperMode]}</dd>
        <dt>Фасады</dt><dd>${facadeText()}</dd>
        <dt>Корпус</dt><dd>${bodyText()}</dd>
        <dt>Столешница</dt><dd>${find(TOPS, f.topMat).name}, ${dn(f.topDecor)}</dd>
        <dt>Петли</dt><dd>${hwName(HINGES, 'hinge')}</dd>
        <dt>Ящики</dt><dd>${hwName(RUNNERS, 'runner')}</dd>
        ${state.dims.uppers ? `<dt>Подъёмники</dt><dd>${hwName(LIFTS, 'lift')}</dd>` : ''}
        <dt>Ручки</dt><dd>${handleText()}</dd>
        <dt>Техника</dt><dd>${techText()}</dd>
        ${state.island.on ? `<dt>Остров</dt><dd>${islandText()}</dd>` : ''}
        ${designText() ? `<dt>Дизайн</dt><dd>${designText()}</dd>` : ''}
      </dl>`)}
      ${contactCard()}`;
  },
};

// ── Корпусная мебель ────────────────────────────────────────
const isFurn = () => state.product === 'furniture';
const priceOf = s => (s.product === 'furniture' ? furnPrice(s) : price(s));
// ── Каталог: сначала категория, потом модель ───────────────
const CATS = [
  { id: 'kitchen', name: 'Кухня', note: 'Прямая, угловая, П-образная, с островом',
    ic: '<rect x="6" y="24" width="44" height="24" rx="2" class="sh"/><rect x="6" y="7" width="44" height="11" rx="2" class="sh"/><path d="M20 24v24M35 24v24M25 31h5M40 31h5" class="ln"/>' },
  { id: 'Шкафы', name: 'Шкафы и купе', note: 'Распашные, купе, с зеркалом, сейф',
    ic: '<rect x="10" y="5" width="36" height="44" rx="2" class="sh"/><path d="M28 5v44M10 38h36M24 22v6M32 22v6" class="ln"/><path d="M14 52h4M38 52h4" class="ln"/>' },
  { id: 'Гардеробная', name: 'Гардеробная', note: 'Открытые системы, остров, стекло',
    ic: '<rect x="6" y="6" width="44" height="44" rx="2" class="sh"/><path d="M10 13h36M18 13v3l-6 7h12l-6-7M36 13v3l-6 7h12l-6-7M10 36h36M10 43h36" class="ln"/>' },
  { id: 'Прихожая', name: 'Прихожая', note: 'Шкаф, крючки, обувь, пылесос',
    ic: '<rect x="8" y="34" width="40" height="14" rx="2" class="sh"/><path d="M10 12h36M16 12v6M28 12v6M40 12v6M8 41h40" class="ln"/><circle cx="16" cy="20" r="2" class="ln"/><circle cx="28" cy="20" r="2" class="ln"/><circle cx="40" cy="20" r="2" class="ln"/>' },
  { id: 'Комоды и тумбы', name: 'Комоды и тумбы', note: 'Комоды, бельё и носки, тумбы',
    ic: '<rect x="8" y="12" width="40" height="32" rx="2" class="sh"/><path d="M8 23h40M8 33h40M25 17h6M25 28h6M25 38h6M12 44v6M44 44v6" class="ln"/>' },
  { id: 'Гостиная', name: 'Гостиная и сервант', note: 'Бокалы, вино, ТВ, стеллажи',
    ic: '<rect x="6" y="20" width="44" height="26" rx="2" class="sh"/><path d="M28 20v26M6 33h22" class="ln"/><path d="M36 6c0 6 3 8 5 8s5-2 5-8zM41 14v4M38 18h6" class="ln"/>' },
  { id: 'Ванная', name: 'Ванная', note: 'Тумбы, пеналы, корзина для белья',
    ic: '<rect x="8" y="26" width="40" height="18" rx="2" class="sh"/><path d="M8 26h40M16 20h24a2 2 0 0 1 0 6H16a2 2 0 0 1 0-6zM28 10v10M28 10h5M8 35h40" class="ln"/>' },
  { id: 'Прачечная', name: 'Прачечная и хоз. шкафы', note: 'Стирка, сушка, гладильная, пылесос',
    ic: '<rect x="10" y="6" width="36" height="44" rx="3" class="sh"/><circle cx="28" cy="31" r="10" class="ln"/><circle cx="28" cy="31" r="6" class="ln"/><path d="M14 13h12M38 13h2" class="ln"/>' },
  { id: 'Двери', name: 'Межкомнатные двери', note: 'Распашные, купе, скрытые, лофт',
    ic: '<path d="M14 50V6h28v44" class="ln"/><rect x="17" y="9" width="22" height="41" class="sh"/><path d="M34 29h4M8 50h40" class="ln"/>' },
  { id: 'Лестницы', name: 'Лестницы', note: 'Прямые, Г и П-образные, консольные',
    ic: '<path d="M6 48h10v-8h9v-8h9v-8h9v-8h7" class="ln"/><path d="M8 48L46 14" class="ln" stroke-dasharray="2 3"/>' },
];
const catIcon = id => `<svg viewBox="0 0 56 56" aria-hidden="true">${(CATS.find(c => c.id === id) || CATS[1]).ic}</svg>`;
const KMODELS = [
  { id: 'straight', name: 'Прямая', note: 'Вдоль одной стены' },
  { id: 'L', name: 'Угловая', note: 'Г-образная, две стены' },
  { id: 'U', name: 'П-образная', note: 'Три стены' },
  { id: 'island', name: 'С островом', note: 'Угловая + остров' },
];
function curCat() { return isFurn() ? (FTYPES.find(t => t.id === state.furn.type) || FTYPES[0]).group : 'kitchen'; }
function productCard() {
  const cur = isFurn() ? FTYPES.find(t => t.id === state.furn.type) || FTYPES[0] : null;
  return `<button class="catbar" data-act="home">${catIcon(curCat())}<span class="grow"><small>Изделие</small><b>${esc(cur ? cur.name : 'Кухня')}</b></span><span class="chg">Сменить</span></button>`;
}
const plModels = n => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? 'модель' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'модели' : 'моделей'}`; };
function homeHtml() {
  const cat = CATS.find(c => c.id === ui.cat);
  if (!cat) {
    return `<section class="home">
      <h2 class="step-title">Что будем считать?</h2>
      <p class="step-lead">Выберите категорию — дальше покажем модели, а потом откроется конструктор с 3D.</p>
      <button class="cont" data-act="home-continue"><span class="grow"><small>Продолжить расчёт</small><b>${esc(state.name)} · ${esc(isFurn() ? furnTypeName() : 'Кухня')}</b></span><b class="pr">${money(priceOf(state).total)}</b></button>
      <div class="cats">${CATS.map(c => `<button class="cat" data-act="cat" data-v="${esc(c.id)}">${catIcon(c.id)}<b>${esc(c.name)}</b><span>${esc(c.note)}</span><i>${plModels(c.id === 'kitchen' ? KMODELS.length : FTYPES.filter(t => t.group === c.id).length)}</i></button>`).join('')}</div>
    </section>`;
  }
  const models = cat.id === 'kitchen'
    ? KMODELS.map(m => `<button class="ftype" data-act="kmodel" data-v="${m.id}">${kitchenThumb(m.id)}<b>${esc(m.name)}</b><span>${esc(m.note)}</span></button>`).join('')
    : FTYPES.filter(t => t.group === cat.id).map(t => `<button class="ftype ${isFurn() && state.furn.type === t.id ? 'on' : ''}" data-act="model" data-v="${t.id}">${typeThumb(t.id)}<b>${esc(t.name)}</b><span>${esc(t.note)}</span></button>`).join('');
  return `<section class="home">
    <button class="backlink" data-act="cat" data-v="">← Все категории</button>
    <div class="cat-h">${catIcon(cat.id)}<div><h2 class="step-title">${esc(cat.name)}</h2><p class="step-lead">Выберите модель — размеры, наполнение и дизайн настроите дальше.</p></div></div>
    <div class="ftypes big">${models}</div>
  </section>`;
}
function kitchenThumb(id) {
  const P = { straight: '<rect x="8" y="14" width="62" height="16" class="fc"/>', L: '<rect x="8" y="14" width="62" height="16" class="fc"/><rect x="8" y="30" width="16" height="32" class="fc"/>',
    U: '<rect x="8" y="14" width="62" height="16" class="fc"/><rect x="8" y="30" width="16" height="32" class="fc"/><rect x="54" y="30" width="16" height="32" class="fc"/>',
    island: '<rect x="8" y="14" width="62" height="16" class="fc"/><rect x="8" y="30" width="16" height="32" class="fc"/><rect x="34" y="44" width="30" height="14" class="fi"/>' };
  return `<svg class="fsvg" viewBox="0 0 78 70" width="78" height="70">${P[id]}</svg>`;
}
// мини-чертёж изделия (фасад) — для галереи типов и конструктора
function dsSVG(f, w, h) {
  let o = '';
  if (kindOf(f) === 'door') {
    const L = doorLayout(f), cas = L.casing || 40, tw = L.openW + 2 * cas, th = L.topY + cas;
    const k = Math.min((w - 8) / tw, (h - 6) / th), ox = (w - tw * k) / 2 + cas * k, oy = h - 3;
    const X = v => (ox + v * k).toFixed(1), Y = v => (oy - v * k).toFixed(1), S = v => (v * k).toFixed(1);
    o += `<rect x="${X(-cas)}" y="${Y(L.H + cas)}" width="${S(L.openW + 2 * cas - 60)}" height="${S(L.H + cas)}" class="fb"/>`;
    for (const l of L.leaves) {
      o += `<rect x="${X(l.x0)}" y="${Y(L.H)}" width="${S(l.x1 - l.x0)}" height="${S(L.H)}" class="ff"/>`;
      if (l.glass) o += `<rect x="${X(l.x0 + l.glass.x0)}" y="${Y(l.glass.y1)}" width="${S(l.glass.x1 - l.glass.x0)}" height="${S(l.glass.y1 - l.glass.y0)}" class="fg"/>`;
      const hx = l.hinge === 'L' ? l.x1 - 90 : l.hinge === 'R' ? l.x0 + 60 : (l.x0 + l.x1) / 2;
      o += `<line x1="${X(hx)}" y1="${Y(1000)}" x2="${X(hx + 60)}" y2="${Y(1000)}" class="fr"/>`;
    }
  } else {
    const L = stairLayout(f);
    const tw = (L.n - 1) * L.going + 600, k = Math.min((w - 6) / tw, (h - 6) / L.H), ox = (w - tw * k) / 2, oy = h - 3;
    let d = `M${ox.toFixed(1)} ${oy}`;
    for (let i = 0; i < L.n - 1; i++) d += ` v${(-L.rise * k).toFixed(1)} h${(L.going * k).toFixed(1)}`;
    d += ` v${(-L.rise * k).toFixed(1)} h${(600 * k).toFixed(1)}`;
    o += `<path d="${d} V${oy} Z" class="fc"/>`;
  }
  return `<svg class="fsvg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${o}</svg>`;
}
function furnSVG(f, { w = 84, h = 84, sel = null, pick = false } = {}) {
  if (kindOf(f) !== 'cabinet') return dsSVG(f, w, h);
  const L = furnLayout(f);
  const totH = Math.max(L.topY, f.H, 400);
  const k = Math.min((w - 6) / f.W, (h - 6) / totH);
  const ox = (w - f.W * k) / 2, oy = h - 3;
  const X = v => (ox + v * k).toFixed(1), Y = v => (oy - v * k).toFixed(1), S = v => (v * k).toFixed(1);
  let o = '';
  // основание
  if (f.base === 'plinth') o += `<rect x="${X(L.t)}" y="${Y(L.y0)}" width="${S(f.W - 2 * L.t)}" height="${S(L.y0)}" class="fb"/>`;
  else if (f.base !== 'hung') for (const x of [40, f.W - 40]) o += `<line x1="${X(x)}" y1="${Y(L.y0)}" x2="${X(x)}" y2="${Y(0)}" class="fl"/>`;
  o += `<rect x="${X(0)}" y="${Y(L.y0 + L.Hc)}" width="${S(f.W)}" height="${S(L.Hc)}" class="fc"/>`;
  if (L.top.t) o += `<rect x="${X(-10)}" y="${Y(L.topY)}" width="${S(f.W + 20)}" height="${S(L.top.t)}" class="ft"/>`;
  L.cols.forEach((cl, i) => cl.cells.forEach((q, j) => {
    const def = CELLS[q.k];
    const on = sel && sel.c === i && sel.j === j;
    const open = !cellFront(q) || L.sliding;
    o += `<rect x="${X(q.x0)}" y="${Y(q.y1)}" width="${S(q.w)}" height="${S(q.h)}" class="${open ? 'fo' : 'fi'}${on ? ' on' : ''}"${pick ? ` data-act="fcell" data-c="${i}" data-j="${j}"` : ''}/>`;
    const ns = fShelves(q);
    for (let s2 = 1; s2 <= ns; s2++) { const yy = q.y0 + (q.h * s2) / (ns + 1); o += `<line x1="${X(q.x0)}" y1="${Y(yy)}" x2="${X(q.x1)}" y2="${Y(yy)}" class="fs"/>`; }
    if (def.rod) o += `<line x1="${X(q.x0 + 10)}" y1="${Y(q.y1 - 60)}" x2="${X(q.x1 - 10)}" y2="${Y(q.y1 - 60)}" class="fr"/>`;
    if (pick && q.h * k > 22 && q.w * k > 34) o += `<text x="${X((q.x0 + q.x1) / 2)}" y="${(Number(Y((q.y0 + q.y1) / 2)) + 4).toFixed(1)}" class="fx">${esc(def.short)}</text>`;
  }));
  if (!L.sliding) for (const fr of L.fronts) {
    const cls = fr.kind === 'glass' ? 'fg' : fr.kind === 'mirror' ? 'fm' : 'ff';
    o += `<rect x="${(Number(X(fr.x0)) + 0.8).toFixed(1)}" y="${(Number(Y(fr.y1)) + 0.8).toFixed(1)}" width="${Math.max(0, fr.x1 - fr.x0) * k - 1.6}" height="${Math.max(0, fr.y1 - fr.y0) * k - 1.6}" class="${cls}" pointer-events="none"/>`;
    if (fr.hinge) { const hx = fr.hinge === 'L' ? fr.x0 : fr.x1, ox2 = fr.hinge === 'L' ? fr.x1 : fr.x0; o += `<path d="M${X(ox2)} ${Y(fr.y1)} L${X(hx)} ${Y((fr.y0 + fr.y1) / 2)} L${X(ox2)} ${Y(fr.y0)}" class="fh" pointer-events="none"/>`; }
  }
  else for (const sd of L.slides) o += `<rect x="${X(sd.x0)}" y="${Y(sd.y1)}" width="${S(sd.x1 - sd.x0)}" height="${S(sd.y1 - sd.y0)}" class="${sd.track ? 'fsl2' : 'fsl'}" pointer-events="none"/>`;
  return `<svg class="fsvg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${o}</svg>`;
}
const TYPE_THUMBS = new Map();
function typeThumb(id) {
  if (!TYPE_THUMBS.has(id)) TYPE_THUMBS.set(id, furnSVG(furnFromType(id), { w: 78, h: 70 }));
  return TYPE_THUMBS.get(id);
}
// шаблоны наполнения секции
const COL_TPL = [
  ['Полки', [['door', 1600, 4], ['door', 400, 1]]],
  ['Штанга + ящики', [['drawers', 450, 2], ['rod', 1400], ['door', 400, 1]]],
  ['Штанга двойная', [['rod', 950], ['rod', 950], ['door', 400, 1]]],
  ['Ящики', [['drawers', 900, 4]]],
  ['Ниши', [['shelf', 1000, 3]]],
  ['Витрина', [['door', 700, 1], ['glass', 1200, 3]]],
  ['Двери + ниша', [['door', 700, 1], ['shelf', 300, 0], ['door', 700, 1]]],
  ['Откидная', [['flap', 400]]],
  ['Бельё и носки', [['drawers', 600, 4, { ins: 'socks' }], ['door', 1300, 3], ['door', 400, 1]]],
  ['Пылесос', [['vacuum', 1900], ['door', 400, 1]]],
  ['Стирка + сушка', [['washer', 880], ['dryer', 880], ['door', 540, 1]]],
  ['Бокалы', [['door', 700, 1], ['stemware', 1100, 1]]],
  ['Вино', [['drawers', 700, 2], ['wine', 1300]]],
  ['Сейф + полки', [['safe', 450], ['door', 1450, 4], ['door', 400, 1]]],
  ['Брючница', [['shoerack', 500, 3], ['trousers', 1400], ['door', 400, 1]]],
  ['Пантограф', [['drawers', 500, 3, { ins: 'socks' }], ['rod', 1300], ['panto', 600]]],
  ['Хоз. корзины', [['baskets', 800, 3], ['iron', 160], ['door', 1000, 3]]],
  ['Мусор + бельё', [['trash', 420], ['laundry', 420]]],
];
function fcell() { const f = state.furn, s = ui.fsel; const cl = f.cols[s.c]; return cl ? { cl, q: cl.cells[s.j] } : {}; }
function fixSel() {
  const f = state.furn;
  ui.fsel ||= { c: 0, j: 0 };
  ui.fsel.c = Math.max(0, Math.min(f.cols.length - 1, ui.fsel.c));
  ui.fsel.j = Math.max(0, Math.min(f.cols[ui.fsel.c].cells.length - 1, ui.fsel.j));
}
function furnHandlesCard() {
  const f = state.furn, h = find(HANDLES, f.handle), fin = find(HANDLE_FINISHES, f.handleFinish);
  if (f.doors === 'sliding' && !furnLayout(f).fronts.length) return card('Ручки', '<p class="hint" style="margin-top:0">У дверей-купе ручка — вертикальный профиль. Ручки нужны только на распашных фасадах.</p>');
  const types = HANDLES.map(o => ({ ...o, price: handleUnitPrice({ ...f, handle: o.id, handleSize: o.sizes.includes(f.handleSize) ? f.handleSize : (o.sizes[1] || o.sizes[0] || 128) }) }));
  const orientable = ['rail', 'bracket', 'thin', 'shell', 'inset'].includes(h.id);
  return card('Ручки', `
    ${optionList('furn.handle', types, true, h.perMeter ? '' : 'за шт.')}
    ${h.push ? '' : `
      ${h.sizes.length ? `<label class="lbl" style="margin-top:16px">Длина (межосевое расстояние)</label>${chips('furn.handleSize', h.sizes.map(v => ({ id: v, name: `${v} мм` })))}` : ''}
      <label class="lbl" style="margin-top:16px">Цвет и покрытие</label>
      <div class="swatches small">${HANDLE_FINISHES.map(x => `<button class="sw ${x.id === fin.id ? 'on' : ''}" data-set="furn.handleFinish" data-value="${x.id}"><span class="metal" style="--c:${x.color}"></span>${x.name}</button>`).join('')}</div>
      ${orientable ? `<label class="lbl" style="margin-top:16px">На дверях</label>${chips('furn.handleOrient', [{ id: 'v', name: 'Вертикально' }, { id: 'h', name: 'Горизонтально' }])}` : ''}
      <label class="lbl" style="margin-top:16px">Где ручка на фасадах</label>${chips('furn.handlePos', HPOS_G)}
      <p class="hint">Для любой ячейки можно поставить ручку отдельно — сверху, по центру, снизу или убрать её совсем (открывание нажатием). Это на шаге «Секции и наполнение».</p>
      <p class="hint">Цена одной ручки: <b>${money(handleUnitPrice(f))}</b>. На высоких дверях ручка ставится на уровне руки — около 1 м от пола.</p>`}`, 'Видно на 3D-модели');
}
function roomCard() {
  const g = state.design;
  return card('Интерьер для визуализации', `
    <label class="lbl">Цвет стен</label>
    <div class="swatches small">${WALL_COLORS.map(w => `<button class="sw ${w.id === g.wall ? 'on' : ''}" data-set="design.wall" data-value="${w.id}"><span style="background:${w.hex}"></span>${w.name}</button>`).join('')}</div>
    <label class="lbl" style="margin-top:16px">Пол</label>${chips('design.floor', FLOORS)}
    <div style="margin-top:16px">${toggle('design.decorItems', 'Декор на 3D', 'Вазы, книги, одежда — для красивой картинки')}</div>`);
}
function ftextRows(tx, kd) {
  if (kd === 'door') return [['Изделие', `${tx.type}, ${tx.size}`], ['Двери', tx.doors], ['Полотно', tx.facade], ['Коробка', tx.body], ['Фурнитура', tx.top], ['Ручки', tx.handle]];
  if (kd === 'stair') return [['Изделие', `${tx.type}, ${tx.size}`], ['Конструкция', tx.doors], ['Ступени', tx.facade], ['Каркас', tx.body], ['Ограждение', tx.top], ['Высота', tx.base], ['Свет', tx.handle]];
  return [['Изделие', `${tx.type}, ${tx.size}`], ['Двери', tx.doors], ['Фасады', tx.facade], ['Корпус', tx.body], ['Крышка', tx.top], ['Основание', tx.base], ['Ручки', tx.handle]];
}
function dsTotal(p, f, kd, tx) {
  const ex = ui.extra;
  const tiles = kd === 'door'
    ? [[f.qty, 'шт.'], [p.stats.leaves, 'полотен'], [`${p.stats.m2.toFixed(1)}`, 'м²']]
    : (() => { const L = stairLayout(f); return [[L.n, 'подъёмов'], [L.steps.length, 'ступеней'], [`${(L.runLen / 1000).toFixed(1)}`, 'м марша']]; })();
  return `
    <section class="hero">
      <small>Цена для клиента</small>
      <div class="big">${money(p.total)}</div>
      <p>${esc(tx.type)} ${esc(tx.size)}. Предварительный расчёт до замера.</p>
      <div class="tiles">${tiles.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
    </section>
    <button class="cta" data-act="prod"><div><b>В производство</b><span>Чертёж, спецификация, закупка, себестоимость</span></div>
      <i><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button>
    ${card('Из чего складывается цена', `<ul class="lines">
      ${p.items.map(i => `<li><div>${esc(i.name)}<small>${esc(i.note)}</small></div><b>${money(i.sum)}</b>${i.extra ? `<button class="x" data-act="extra-del" data-i="${i.idx}" aria-label="Удалить">✕</button>` : ''}</li>`).join('')}
      <li class="sum"><div>Изделие</div><b>${money(p.goods)}</b></li>
      ${p.services.map(i => `<li><div>${i.name}</div><b>${money(i.sum)}</b></li>`).join('')}
      <li class="sum"><div>Итого</div><b>${money(p.total)}</b></li>
    </ul>`)}
    ${card('Свои позиции', `
      <p class="hint" style="margin-top:0">Добавьте то, чего нет в расчёте: демонтаж, вынос мусора, подъём на этаж…</p>
      <div class="add-row">
        <input class="field" data-extra="name" placeholder="Название" maxlength="60" value="${esc(ex.name)}">
        <input class="field" data-extra="qty" type="number" inputmode="numeric" min="1" placeholder="Шт" value="${esc(ex.qty)}">
        <input class="field" data-extra="price" type="number" inputmode="numeric" min="0" placeholder="Цена" value="${esc(ex.price)}">
      </div>
      <div class="row"><button class="btn ghost block" data-act="extra-add">+ Позиция</button></div>`)}
    ${card('Услуги', toggle('services.assembly', 'Монтаж', 'Установка мастерами') + toggle('services.delivery', 'Доставка', 'До подъезда, подъём — по договорённости'))}
    ${card('Проект', `<dl class="kv">${ftextRows(tx, kd).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`)}
    ${contactCard()}`;
}
function furnTypeName() { return (FTYPES.find(t => t.id === state.furn.type) || FTYPES[0]).name; }

const FRENDER = {
  ftype() {
    const f = state.furn, b = find(BASES, f.base), kd = kindOf(f), LM = limitsOf(f), gr = curCat();
    const same = card(`Модели: ${(CATS.find(c => c.id === gr) || {}).name || gr}`, `<div class="ftypes">${FTYPES.filter(t => t.group === gr).map(t => `
        <button class="ftype ${f.type === t.id ? 'on' : ''}" data-act="ftype" data-v="${t.id}">${typeThumb(t.id)}<b>${esc(t.name)}</b><span>${esc(t.note)}</span></button>`).join('')}</div>`);
    if (kd === 'door') {
      const L = doorLayout(f);
      return `${productCard()}${same}
        ${card('Размеры', `${rangeField(f.dLeaf === 'double' ? 'Ширина двух полотен' : 'Ширина полотна', 'furn.W', LM.W[0], LM.W[1], 10)}${rangeField('Высота полотна', 'furn.H', LM.H[0], LM.H[1], 10)}${rangeField('Толщина стены', 'furn.D', LM.D[0], LM.D[1], 5)}
          <div class="stepper"><span>Сколько таких дверей</span><button data-act="dqty" data-d="-1" aria-label="Меньше">−</button><b>${f.qty} шт.</b><button data-act="dqty" data-d="1" aria-label="Больше">+</button></div>
          <p class="hint">Проём в стене под коробку: <b>${L.openW} × ${L.openH} мм</b>. Стандартные полотна — 600, 700, 800, 900 мм; высота 2000–2100, «под потолок» — до 3000 мм.</p>`, `${f.W} × ${f.H} мм`)}`;
    }
    if (kd === 'stair') {
      const L = stairLayout(f);
      return `${productCard()}${same}
        ${card('Размеры', `${rangeField('Высота этажа (от пола до пола)', 'furn.H', LM.H[0], LM.H[1], 10)}${rangeField('Ширина марша', 'furn.W', LM.W[0], LM.W[1], 10)}
          <dl class="kv" style="margin-top:12px"><dt>Подъёмов</dt><dd>${L.n} по ${Math.round(L.rise)} мм</dd><dt>Проступь</dt><dd>${L.going} мм</dd><dt>Уклон</dt><dd>${Math.round(L.angle)}°</dd><dt>Длина в плане</dt><dd>${Math.round(L.len)} мм</dd><dt>Глубина в плане</dt><dd>${Math.round(L.depth)} мм</dd></dl>
          <p class="hint">Ступени считаются автоматически по формуле удобного шага 2h + b ≈ 630 мм.</p>`, `${f.H} мм`)}`;
    }
    return `${productCard()}${same}
      ${card('Габариты', `${rangeField('Ширина', 'furn.W', LIMITS.W[0], LIMITS.W[1], 10)}${rangeField(f.base === 'hung' ? 'Высота корпуса' : 'Высота', 'furn.H', LIMITS.H[0], LIMITS.H[1], 10)}${rangeField('Глубина', 'furn.D', LIMITS.D[0], LIMITS.D[1], 10)}
        <p class="hint">Секции и ячейки пересчитываются пропорционально — пропорции наполнения сохраняются.</p>`, `${f.W} × ${f.H} × ${f.D} мм`)}
      ${card('Основание', `${optionList('furn.base', BASES.map(x => ({ ...x, price: x.price })), true, '')}
        ${rangeField(f.base === 'hung' ? 'Низ корпуса от пола' : f.base === 'plinth' ? 'Высота цоколя' : 'Высота ножек', 'furn.baseH', b.h[0], b.h[1], 10)}`, 'Ножки, цоколь или подвес на стену')}
      ${f.H >= 1200 ? card('Двери', `${chips('furn.doors', [{ id: 'hinged', name: 'Распашные' }, { id: 'sliding', name: 'Купе (раздвижные)' }])}
        ${f.doors === 'sliding' ? `<label class="lbl" style="margin-top:16px">Количество дверей</label>${chips('furn.slideN', [2, 3, 4].map(n => ({ id: n, name: `${n} двери` })))}
          <label class="lbl" style="margin-top:16px">Заполнение дверей</label>${chips('furn.slide', SLIDES)}
          <p class="hint">Система купе — ${money(FPRICES.slideDoor)} за дверь: профиль, ролики, направляющие. Ящики и полки остаются внутри.</p>` : '<p class="hint">Двери шире 500 мм делаются двустворчатыми автоматически.</p>'}`) : ''}
      ${card('Крышка', `${optionList('furn.top', FTOPS, true, 'за м²')}
        ${f.H < 1100 ? `<div style="margin-top:12px">${toggle('furn.sink', 'Раковина в столешнице', 'Вырез и монтаж раковины заказчика — для ванной')}</div>` : ''}`, 'Верх изделия')}`;
  },
  fbuild() {
    fixSel();
    const f = state.furn, L = furnLayout(f), { cl, q } = fcell();
    const lc = L.cols[ui.fsel.c], lq = lc.cells[ui.fsel.j];
    const def = CELLS[q.k];
    const kinds = Object.entries(CELLS).filter(([k]) => !(L.sliding && ['flap', 'lift', 'shoe', 'glass', 'mirror', 'stemware'].includes(k)));
    const kbtn = list => `<div class="types">${list.map(([k, d]) => `<button class="${q.k === k ? 'on' : ''}" data-act="fcell-k" data-v="${k}">${d.name}</button>`).join('')}</div>`;
    const ofront = def.front, fk = cellFront(q), doorish = ['door', 'glass', 'mirror'].includes(fk);
    const opt = (o, list, cur) => `<div class="types">${list.map(x => `<button class="${String(cur) === String(x.id) ? 'on' : ''}" data-act="fcell-opt" data-o="${o}" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>`;
    const opts = `
      ${q.k === 'drawers' ? `<label class="lbl" style="margin-top:14px">Вставка в ящики (Blum / Hettich)</label>${opt('ins', INSERTS.map(x => ({ id: x.id, name: x.name + (x.price ? ` +${money(x.price)}` : '') })), q.ins || 'none')}` : ''}
      ${['door', 'glass', 'mirror'].includes(ofront) && !L.sliding ? `<label class="lbl" style="margin-top:14px">Фасад ячейки</label>${opt('fv', [{ id: 'door', name: 'Глухая дверь' }, { id: 'glass', name: 'Стекло' }, { id: 'mirror', name: 'Зеркало' }, { id: 'none', name: 'Без двери' }], q.fv || ofront)}` : ''}
      ${fk && !L.sliding ? `
        ${fk !== 'glass' && fk !== 'mirror' ? `<label class="lbl" style="margin-top:14px">Отделка фасада этой ячейки</label>${opt('fs', [{ id: '', name: 'Как у всех' }, ...FSTYLES.map(x => ({ id: x.id, name: x.name }))], q.fs || '')}` : ''}
        <label class="lbl" style="margin-top:14px">Ручка</label>${opt('hp', HPOS, q.hp || 'auto')}
        ${q.hp !== 'none' ? `<label class="lbl" style="margin-top:14px">Положение ручки</label>${opt('ho', [{ id: '', name: 'Авто' }, { id: 'v', name: 'Вертикально' }, { id: 'h', name: 'Горизонтально' }], q.ho || '')}` : ''}
        ${doorish ? `<label class="lbl" style="margin-top:14px">Открывание</label>${opt('hs', [{ id: '', name: 'Авто' }, { id: 'L', name: 'Петли слева' }, { id: 'R', name: 'Петли справа' }, { id: '2', name: 'Две створки' }], q.hs || '')}` : ''}
        <label class="lbl" style="margin-top:14px">Замок</label>${opt('lock', [{ id: '0', name: 'Без замка' }, { id: '1', name: `С ключом +${money(FPRICES.lock)}` }], q.lock ? '1' : '0')}` : ''}`;
    return `
      <p class="step-lead">Нажмите на ячейку на схеме — и выберите, что в ней: дверь, ящики, ниша, штанга, стекло, зеркало. Всё сразу видно в 3D.</p>
      <section class="card fbuild"><div class="fbig">${furnSVG(f, { w: 320, h: 260, sel: ui.fsel, pick: true })}</div>
        <div class="row"><button class="btn soft small" data-act="fcol-add">+ Секция</button>${f.cols.length > 1 ? '<button class="btn soft small" data-act="fcol-del">− Секция</button>' : ''}<button class="btn soft small" data-act="fcol-even">Выровнять ширины</button></div></section>
      ${card(`Секция ${ui.fsel.c + 1} из ${f.cols.length}`, `
        <div class="stepper"><span>Ширина секции</span><button data-act="fcol-w" data-d="-50" aria-label="Уже">−</button><b>${lc.w} мм</b><button data-act="fcol-w" data-d="50" aria-label="Шире">+</button></div>
        <label class="lbl" style="margin-top:14px">Готовое наполнение</label>
        <div class="types">${COL_TPL.map(([n], i) => `<button data-act="fcol-tpl" data-i="${i}">${n}</button>`).join('')}</div>
        <div class="row"><button class="btn soft small" data-act="fcell-add">+ Ячейка сверху</button>${cl.cells.length > 1 ? '<button class="btn soft small" data-act="fcell-del">Удалить ячейку</button>' : ''}</div>`,
        `Внутри ${lc.w} мм, ${cl.cells.length} ${cl.cells.length === 1 ? 'ячейка' : cl.cells.length < 5 ? 'ячейки' : 'ячеек'}`)}
      ${card(`Ячейка ${ui.fsel.j + 1} · ${esc(def.name)}`, `
        <label class="lbl">Основное</label>${kbtn(kinds.filter(([, d]) => !d.grp))}
        <label class="lbl" style="margin-top:14px">Наполнение Blum и Hettich</label>${kbtn(kinds.filter(([, d]) => d.grp === 'fit'))}
        <label class="lbl" style="margin-top:14px">Техника</label>${kbtn(kinds.filter(([, d]) => d.grp === 'tech'))}
        <div class="stepper" style="margin-top:14px"><span>Высота</span><button data-act="fcell-h" data-d="-50" aria-label="Ниже">−</button><b>${lq.h} мм</b><button data-act="fcell-h" data-d="50" aria-label="Выше">+</button></div>
        ${def.n ? `<div class="stepper"><span>${q.k === 'drawers' ? 'Ящиков' : q.k === 'baskets' ? 'Корзин' : 'Полок'}</span><button data-act="fcell-n" data-d="-1">−</button><b>${q.n}</b><button data-act="fcell-n" data-d="1">+</button></div>` : ''}
        ${opts}
        <p class="hint">${{ rod: 'Штанга для одежды на плечиках: рубашки — от 900 мм, пальто и платья — от 1400 мм.', hang: 'Открытая штанга — для прихожей и гардеробной.', drawers: 'Ящики на направляющих полного выдвижения, ручки — горизонтально.', shoe: 'Откидная секция для обуви: 2 ряда, глубина от 250 мм.', seat: 'Мягкая подушка на крышке ниши — присесть и обуться.', hooks: 'Планка с крючками для верхней одежды и сумок.', flap: 'Створка откидывается вниз — для ТВ-тумб и секретеров.', lift: 'Створка поднимается вверх на газлифте.', glass: 'Алюминиевая рамка и стекло, внутри подсветка — если включить на шаге «Дизайн».', mirror: 'Зеркало на фасаде: удобно в прихожей и спальне.',
          trash: 'Выдвижная система Hettich Sorto: 2–3 ведра для сортировки, открывается фасадом. Ставят под мойку или в прачечную.',
          laundry: 'Выдвижная корзина для грязного белья на направляющих — в ванной, прачечной, гардеробной.',
          iron: 'Гладильная доска выезжает из узкого ящика и раскладывается. Ставят на высоте 850–900 мм.',
          trousers: 'Брючница на выдвижных направляющих: брюки висят без заломов.',
          panto: 'Пантограф: штанга опускается за ручку — удобно использовать верх шкафа до потолка.',
          baskets: 'Сетчатые корзины на направляющих: бельё, полотенца, бытовая химия.',
          shoerack: 'Наклонные полки для обуви выдвигаются — видно каждую пару.',
          stemware: 'Витрина: бокалы висят вверх ножкой на держателях под полкой, на полках — стаканы. Включите подсветку.',
          wine: 'Ячейки под бутылки: бутылка лежит, пробка не пересыхает.',
          safe: 'Мебельный сейф с электронным замком прячется за обычной дверцей. Крепится анкерами.',
          vacuum: 'Шкаф для пылесоса: розетка для зарядки внутри, держатели для швабры и насадок.',
          washer: 'Ниша под стиральную машину: усиленная полка, вентиляция, розетка, доступ к шлангам.',
          dryer: 'Ниша под сушильную машину — ставят колонной над стиральной.' }[q.k] || 'Соседние ячейки уменьшаются или растут — общая высота не меняется.'}</p>`)}`;
  },
  fdesign() {
    const f = state.furn, fac = find(FACADES, f.facadeMat);
    const facExtra = `
      <label class="lbl">Фрезеровка и отделка</label>
      ${chips('furn.style', FSTYLES.map(x => ({ id: x.id, name: x.name + (x.add ? ` +${money(x.add)}/м²` : '') })))}
      <label class="lbl">Покрытие</label>
      ${chips('furn.finishF', fac.finishes.map(id => ({ id, name: FINISHES[id].name + (FINISHES[id].mult > 1 ? ` +${Math.round((FINISHES[id].mult - 1) * 100)}%` : '') })))}`;
    const bodyExtra = `<label class="lbl">Кромка</label>${chips('furn.edge', EDGES.map(e => ({ id: e.id, name: `${e.name} · ${money(e.price)}/м` })))}
      <label class="lbl">Задняя стенка</label>${chips('furn.back', BACKS)}`;
    return `
      <p class="step-lead">Начните с готового стиля — он подберёт фасады, корпус, крышку, ручки и ножки. Потом поменяйте любую деталь.</p>
      ${card('Готовые стили', `<div class="styles">${FPRESETS.map(p => `<button class="style-card" data-act="fpreset" data-v="${p.id}">
          <span class="dots">${p.colors.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${p.name}</b></button>`).join('')}</div>`, `${FPRESETS.length} стилей`)}
      ${decorPicker('ffacade', 'Фасады', 'furn.facadeMat', 'furn.facadeDecor', FACADES, facExtra)}
      ${card('Свой цвет фасадов', `<div class="color-row">
          <input type="color" data-color="design.customHex" value="${esc(state.design.customHex)}" aria-label="Выбрать цвет">
          <input type="text" class="search" data-hex="design.customHex" value="${esc(state.design.customHex.toUpperCase())}" maxlength="7" spellcheck="false" aria-label="Код цвета">
        </div><div class="row"><button class="btn soft small" data-act="fcustom">Покрасить фасады</button></div>`, 'Любой цвет по коду RAL / NCS / HEX')}
      ${decorPicker('fbody', 'Корпус', 'furn.bodyMat', 'furn.bodyDecor', BODIES, bodyExtra)}
      ${card('Цвет открытых ниш', `<div class="swatches small"><button class="sw ${f.niche === 'same' ? 'on' : ''}" data-set="furn.niche" data-value="same"><span style="${swatchStyle(DECORS.find(d => d.id === f.bodyDecor))}"></span>Как корпус</button>
        ${DECORS.filter(d => !d.paint || d.id !== 'custom').slice(0, 30).map(d => `<button class="sw ${d.id === f.niche ? 'on' : ''}" data-set="furn.niche" data-value="${d.id}"><span style="${swatchStyle(d)}"></span>${esc(d.name)}</button>`).join('')}</div>
        <p class="hint">Контрастная задняя стенка ниш — приём дизайнеров: например, терракота внутри белого стеллажа.</p>`, 'Акцент внутри стеллажа')}`;
  },
  fstyle() {
    const f = state.furn;
    const rIcon = r => `<svg viewBox="0 0 56 56"><rect x="13" y="5" width="30" height="46" rx="${[0, 1.5, 6, 13][RADII.findIndex(x => x.id === r)] || 0}" class="sh"/><rect x="37" y="20" width="2.5" height="14" rx="1.2" class="ln"/></svg>`;
    const g = state.design;
    return `
      ${furnHandlesCard()}
      ${card('Петли', optionList('furn.hinge', HINGES, true, 'за шт.'), 'Blum и Hettich')}
      ${card('Направляющие ящиков', optionList('furn.runner', RUNNERS, true, 'за ящик'))}
      ${card('Скругление фасадов', `<div class="opts four">${RADII.map(r => `<button class="opt col ${f.radius === r.id ? 'on' : ''}" data-set="furn.radius" data-value="${r.id}">${rIcon(r.id)}<span><span class="t">${r.name}</span><span class="n">${r.price ? '+' + money(r.price) + ' за фасад' : r.note}</span></span></button>`).join('')}</div>`)}
      ${card('Подсветка', toggle('furn.led', 'Подсветка ниш и полок', `Тёплая 3000K, ${money(FPRICES.led)} за метр`))}
      ${card('Интерьер для визуализации', `
        <label class="lbl">Цвет стен</label>
        <div class="swatches small">${WALL_COLORS.map(w => `<button class="sw ${w.id === g.wall ? 'on' : ''}" data-set="design.wall" data-value="${w.id}"><span style="background:${w.hex}"></span>${w.name}</button>`).join('')}</div>
        <label class="lbl" style="margin-top:16px">Пол</label>${chips('design.floor', FLOORS)}
        <div style="margin-top:16px">${toggle('design.decorItems', 'Декор на 3D', 'Книги, вазы, одежда на штанге — для красивой картинки')}</div>`)}`;
  },
  // ── Двери ──
  dbuild() {
    const f = state.furn, L = doorLayout(f);
    return `
      ${card('Тип двери', optionList('furn.dLeaf', DLEAFS, true, 'механизм'))}
      ${card('Остекление', `${chips('furn.dGlass', DGLASS)}<p class="hint">Стекло закалённое: сатин (матовое) или прозрачное в лофт-переплёте.</p>`)}
      ${f.dLeaf !== 'hidden' ? card('Коробка и наличники', optionList('furn.dFrame', DFRAMES, true, 'компл.')) : ''}
      ${['swing', 'hidden', 'slide', 'pocket'].includes(f.dLeaf) ? card(f.dLeaf === 'slide' || f.dLeaf === 'pocket' ? 'Куда уезжает полотно' : 'Открывание', chips('furn.dSide', f.dLeaf === 'slide' || f.dLeaf === 'pocket' ? [{ id: 'L', name: 'Влево' }, { id: 'R', name: 'Вправо' }] : [{ id: 'L', name: 'Петли слева' }, { id: 'R', name: 'Петли справа' }])) : ''}
      ${card('Размер проёма', `<dl class="kv"><dt>Полотно</dt><dd>${L.leaves.map(l => Math.round(l.x1 - l.x0)).join(' + ')} × ${L.H} мм</dd><dt>Проём в стене</dt><dd>${L.openW} × ${L.openH} мм</dd><dt>Стена</dt><dd>${f.D} мм${f.D > 100 && f.dFrame !== 'hidden' ? ' — нужны доборы' : ''}</dd></dl>`)}`;
  },
  ddesign() {
    const f = state.furn, fac = find(FACADES, f.facadeMat);
    const facExtra = `
      <label class="lbl">Рисунок полотна</label>
      ${chips('furn.style', FSTYLES.filter(x => ['flat', 'shaker', 'lines', 'slats', 'fluted', 'arch', 'cane'].includes(x.id)).map(x => ({ id: x.id, name: x.name + (x.add ? ` +${money(x.add)}/м²` : '') })))}
      <label class="lbl">Покрытие</label>
      ${chips('furn.finishF', fac.finishes.map(id => ({ id, name: FINISHES[id].name })))}`;
    return `
      <p class="step-lead">Полотно, коробка и наличники делаются в одном цвете. Скрытую дверь обычно красят в цвет стены.</p>
      ${decorPicker('ffacade', 'Полотно', 'furn.facadeMat', 'furn.facadeDecor', FACADES, facExtra)}
      ${card('Свой цвет', `<div class="color-row">
          <input type="color" data-color="design.customHex" value="${esc(state.design.customHex)}" aria-label="Выбрать цвет">
          <input type="text" class="search" data-hex="design.customHex" value="${esc(state.design.customHex.toUpperCase())}" maxlength="7" spellcheck="false" aria-label="Код цвета">
        </div><div class="row"><button class="btn soft small" data-act="fcustom">Покрасить полотно</button></div>`, 'Любой цвет по коду RAL / NCS / HEX')}
      ${roomCard()}`;
  },
  dhw() {
    const f = state.furn, fin = find(HANDLE_FINISHES, f.handleFinish);
    return `
      ${card('Ручка', `${optionList('furn.dHandle', DHANDLES, true, 'компл.')}
        <label class="lbl" style="margin-top:16px">Цвет и покрытие</label>
        <div class="swatches small">${HANDLE_FINISHES.map(x => `<button class="sw ${x.id === fin.id ? 'on' : ''}" data-set="furn.handleFinish" data-value="${x.id}"><span class="metal" style="--c:${x.color}"></span>${x.name}</button>`).join('')}</div>`)}
      ${!['slide', 'pocket'].includes(f.dLeaf) ? card('Петли', optionList('furn.dHinge', DHINGES, true, 'за шт.')) + card('Замок', optionList('furn.dLock', DLOCKS, true, 'за шт.')) : ''}`;
  },
  // ── Лестницы ──
  sbuild() {
    const f = state.furn, L = stairLayout(f);
    return `
      ${card('Форма', optionList('furn.sShape', SSHAPES, false))}
      ${f.sShape !== 'straight' ? card('Поворот', chips('furn.sTurn', [{ id: 'R', name: 'Направо' }, { id: 'L', name: 'Налево' }])) : ''}
      ${card('Каркас', `${optionList('furn.sFrame', SFRAMES, true, 'за подъём')}
        <label class="lbl" style="margin-top:16px">Цвет металла</label>${chips('furn.sMetal', SMETALS)}`)}
      ${card('Подступенки', chips('furn.sRiser', [{ id: 'open', name: 'Открытые (воздух)' }, { id: 'closed', name: 'Закрытые' }]))}
      ${card('Расчёт ступеней', `<dl class="kv"><dt>Подъёмов</dt><dd>${L.n} по ${Math.round(L.rise)} мм</dd><dt>Ступеней</dt><dd>${L.steps.length}${L.landings.length ? ' + площадка' : ''}</dd><dt>Проступь</dt><dd>${L.going} мм</dd><dt>Уклон</dt><dd>${Math.round(L.angle)}°</dd><dt>В плане</dt><dd>${Math.round(L.len)} × ${Math.round(L.depth)} мм</dd></dl>`)}`;
  },
  sdesign() {
    const f = state.furn;
    return `
      ${card('Ступени', `<div class="swatches">${STREADS.map(t => { const d = DECORS.find(x => x.id === t.id); return `<button class="sw ${f.sTread === t.id ? 'on' : ''}" data-set="furn.sTread" data-value="${t.id}"><span style="${swatchStyle(d)}"></span>${esc(d.name)}<small>${money(t.price)}/м²</small></button>`; }).join('')}</div>`, 'Массив 40 мм')}
      ${card('Ограждение', `${optionList('furn.sRail', SRAILS, true, 'за м')}
        ${f.sRail !== 'none' ? `<label class="lbl" style="margin-top:16px">С какой стороны</label>${chips('furn.sRailSide', [{ id: 'one', name: 'С открытой стороны' }, { id: 'both', name: 'С двух сторон' }])}` : ''}`)}
      ${card('Подсветка', toggle('furn.sLed', 'Подсветка ступеней', 'Тёплый свет у стены, с датчиком движения'))}
      ${roomCard()}`;
  },
  total() {
    const p = furnPrice(state), f = state.furn, kd = kindOf(f), st = p.stats, tx = furnText(f);
    if (kd !== 'cabinet') return dsTotal(p, f, kd, tx);
    const L = furnLayout(f);
    const ex = ui.extra;
    return `
      <section class="hero">
        <small>Цена для клиента</small>
        <div class="big">${money(p.total)}</div>
        <p>${esc(furnTypeName())} ${f.W}×${f.H}×${f.D} мм. Предварительный расчёт до замера.</p>
        <div class="tiles">
          <div><b>${L.cols.length}</b><span>секц.</span></div>
          <div><b>${L.fronts.length + L.slides.length}</b><span>фасадов</span></div>
          <div><b>${p.cl.parts.reduce((a, x) => a + x.qty, 0)}</b><span>деталей</span></div>
        </div>
      </section>
      <button class="cta" data-act="prod"><div><b>В производство</b><span>Эскиз, чертёж, деталировка, раскрой, закупка</span></div>
        <i><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button>
      ${card('Из чего складывается цена', `<ul class="lines">
        ${p.items.map(i => `<li><div>${esc(i.name)}<small>${esc(i.note)}</small></div><b>${money(i.sum)}</b>${i.extra ? `<button class="x" data-act="extra-del" data-i="${i.idx}" aria-label="Удалить">✕</button>` : ''}</li>`).join('')}
        <li class="sum"><div>Изделие</div><b>${money(p.goods)}</b></li>
        ${p.services.map(i => `<li><div>${i.name}</div><b>${money(i.sum)}</b></li>`).join('')}
        <li class="sum"><div>Итого</div><b>${money(p.total)}</b></li>
      </ul>`)}
      ${card('Свои позиции', `
        <p class="hint" style="margin-top:0">Добавьте то, чего нет в расчёте: раковину, зеркало, подъём на этаж…</p>
        <div class="add-row">
          <input class="field" data-extra="name" placeholder="Название" maxlength="60" value="${esc(ex.name)}">
          <input class="field" data-extra="qty" type="number" inputmode="numeric" min="1" placeholder="Шт" value="${esc(ex.qty)}">
          <input class="field" data-extra="price" type="number" inputmode="numeric" min="0" placeholder="Цена" value="${esc(ex.price)}">
        </div>
        <div class="row"><button class="btn ghost block" data-act="extra-add">+ Позиция</button></div>`)}
      ${card('Услуги', toggle('services.assembly', 'Сборка и установка', 'Мастера соберут и закрепят') + toggle('services.delivery', 'Доставка', 'До подъезда, подъём — по договорённости'))}
      ${card('Проект', `<dl class="kv">
        <dt>Изделие</dt><dd>${esc(tx.type)}, ${tx.size}</dd>
        <dt>Двери</dt><dd>${esc(tx.doors)}</dd>
        <dt>Фасады</dt><dd>${esc(tx.facade)}</dd>
        <dt>Корпус</dt><dd>${esc(tx.body)}</dd>
        <dt>Крышка</dt><dd>${esc(tx.top)}</dd>
        <dt>Основание</dt><dd>${esc(tx.base)}</dd>
        <dt>Ручки</dt><dd>${esc(tx.handle)}</dd>
        <dt>Фурнитура</dt><dd>${esc(find(HINGES, f.hinge).brand)} ${esc(find(HINGES, f.hinge).name)}${st.drawers ? `; ${esc(find(RUNNERS, f.runner).brand)} ${esc(find(RUNNERS, f.runner).name)}` : ''}</dd>
      </dl>`)}
      ${contactCard()}`;
  },
};
function furnAction(act, el) {
  const f = state.furn;
  fixSel();
  const { cl, q } = fcell();
  const L = furnLayout(f);
  const resizeCell = (cells, j, dmm, innerH) => { // изменить высоту ячейки j на dmm, остальные — пропорционально
    const hs = cells.reduce((a, x) => a + x.h, 0), real = cells.map(x => (x.h / hs) * innerH);
    const nh = Math.max(90, Math.min(innerH - 90 * (cells.length - 1), real[j] + dmm));
    const rest = innerH - real[j], nrest = innerH - nh;
    cells.forEach((x, i) => { x.h = Math.round(i === j ? nh : rest > 0 ? (real[i] * nrest) / rest : nrest / (cells.length - 1)); });
  };
  const innerH = L.Hc - 2 * L.t - (cl.cells.length - 1) * L.t;
  switch (act) {
    case 'product': {
      state.product = el.dataset.v === 'furniture' ? 'furniture' : 'kitchen';
      state.step = 0; ui.sel = null;
      haptic('medium');
      syncSteps();
      changed();
      render();
      return true;
    }
    case 'ftype': state.furn = furnFromType(el.dataset.v, f); ui.fsel = { c: 0, j: 0 }; haptic(); changed({ panel: false }); render(); return true;
    case 'home': ui.home = true; ui.cat = curCat(); haptic(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return true;
    case 'cat': ui.cat = el.dataset.v || ''; haptic(); renderPanel(); window.scrollTo({ top: 0, behavior: 'smooth' }); return true;
    case 'home-continue': ui.home = false; haptic(); render(); return true;
    case 'model': {
      state.furn = furnFromType(el.dataset.v, state.product === 'furniture' ? f : null);
      state.product = 'furniture';
      state.step = 0; ui.home = false; ui.fsel = { c: 0, j: 0 }; ui.sel = null;
      haptic('medium');
      changed({ panel: false });
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    }
    case 'kmodel': {
      const v = el.dataset.v, lay = v === 'island' ? 'L' : v;
      const refill = state.layout !== lay;
      state.product = 'kitchen';
      state.layout = lay;
      state.island.on = v === 'island';
      if (refill) { state.modulesTouched = false; ui.sel = null; }
      state.step = 0; ui.home = false;
      haptic('medium');
      changed({ refill, panel: false });
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    }
    case 'dqty': f.qty = Math.max(1, Math.min(40, (f.qty || 1) + Number(el.dataset.d))); break;
    case 'fcell-opt': {
      const o = el.dataset.o, v = el.dataset.v;
      if (!['ins', 'fv', 'fs', 'hp', 'ho', 'hs', 'lock'].includes(o)) return true;
      if (o === 'lock') { if (v === '1') q.lock = 1; else delete q.lock; }
      else if (v === '' || v === 'auto' || (o === 'ins' && v === 'none')) delete q[o];
      else q[o] = v;
      break;
    }
    case 'fcell': ui.fsel = { c: Number(el.dataset.c), j: Number(el.dataset.j) }; haptic(); scene?.highlight(`fc${ui.fsel.c}`); return renderPanel();
    case 'fcol-add': {
      const src = f.cols[ui.fsel.c];
      f.cols.splice(ui.fsel.c + 1, 0, JSON.parse(JSON.stringify(src)));
      f.W = Math.min(LIMITS.W[1], f.W + Math.round(L.cols[ui.fsel.c].w + L.t));
      ui.fsel = { c: ui.fsel.c + 1, j: 0 };
      if (f.doors === 'sliding' && f.W / f.slideN > 1100) f.slideN = Math.min(4, Math.ceil(f.W / 1000));
      toast(`Секция добавлена, ширина ${f.W} мм`);
      break;
    }
    case 'fcol-del': {
      if (f.cols.length < 2) return;
      const w = L.cols[ui.fsel.c].w;
      f.cols.splice(ui.fsel.c, 1);
      f.W = Math.max(LIMITS.W[0], f.W - Math.round(w + L.t));
      ui.fsel = { c: Math.max(0, ui.fsel.c - 1), j: 0 };
      toast(`Секция удалена, ширина ${f.W} мм`);
      break;
    }
    case 'fcol-even': f.cols.forEach(x => { x.w = 600; }); break;
    case 'fcol-w': {
      const d = Number(el.dataset.d), n = f.cols.length;
      if (n === 1) { f.W = Math.max(LIMITS.W[0], Math.min(LIMITS.W[1], f.W + d)); break; }
      const inner = L.cols.reduce((a, x) => a + x.w, 0);
      const real = L.cols.map(x => x.w), i = ui.fsel.c;
      const nw = Math.max(150, Math.min(inner - 150 * (n - 1), real[i] + d));
      const rest = inner - real[i], nrest = inner - nw;
      f.cols.forEach((x, k) => { x.w = Math.round(k === i ? nw : (real[k] * nrest) / rest); });
      break;
    }
    case 'fcol-tpl': {
      const tpl = COL_TPL[Number(el.dataset.i)][1];
      cl.cells = tpl.map(([k, h, n, x]) => ({ k, h, ...(n === undefined ? {} : { n }), ...(x || {}) }));
      ui.fsel.j = 0;
      break;
    }
    case 'fcell-add': cl.cells.push({ k: 'shelf', h: 350, n: 0 }); ui.fsel.j = cl.cells.length - 1; break;
    case 'fcell-del': if (cl.cells.length > 1) { cl.cells.splice(ui.fsel.j, 1); ui.fsel.j = Math.max(0, ui.fsel.j - 1); } break;
    case 'fcell-k': {
      const k = el.dataset.v, d = CELLS[k];
      q.k = k;
      if (d.n) q.n = Math.max(d.n[0], Math.min(d.n[1], q.n ?? d.n[2])); else delete q.n;
      if (k === 'drawers') q.n = Math.max(1, Math.min(d.n[1], Math.round(L.cols[ui.fsel.c].cells[ui.fsel.j].h / 180) || 1));
      break;
    }
    case 'fcell-h': resizeCell(cl.cells, ui.fsel.j, Number(el.dataset.d), innerH); break;
    case 'fcell-n': { const d = CELLS[q.k]; if (d.n) q.n = Math.max(d.n[0], Math.min(d.n[1], (q.n || 0) + Number(el.dataset.d))); break; }
    case 'fpreset': {
      const p = FPRESETS.find(x => x.id === el.dataset.v);
      const { baseLegs, ...rest } = p.set;
      Object.assign(f, rest);
      // ножки по стилю, но подвесное остаётся подвесным, а шкаф до потолка — на цоколе
      const hungType = FTYPES.find(t => t.id === f.type)?.f.base === 'hung';
      if (!hungType && !(baseLegs === 'hung' && f.H > 1400) && !(f.H > 1800 && baseLegs !== 'plinth')) { f.base = baseLegs; f.baseH = find(BASES, baseLegs).h[2]; }
      if (rest.top && f.H > 1800) f.top = 'body';
      toast(`Стиль «${p.name}» применён`);
      break;
    }
    case 'fcustom': {
      if (!find(FACADES, f.facadeMat).decors.includes('custom')) f.facadeMat = 'paint';
      f.facadeDecor = 'custom';
      break;
    }
    default: return false;
  }
  haptic();
  changed();
  return true;
}

// ── отрисовка ───────────────────────────────────────────────
const ARROW = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function renderChrome() {
  const i = state.step;
  $('#projName').textContent = state.name;
  document.body.classList.toggle('at-home', ui.home);
  $('#chips').hidden = ui.home;
  if (ui.home) {
    $('#subtitle').textContent = 'Каталог изделий';
    $('#nextText').textContent = 'Продолжить';
    $('#prev').hidden = true;
    $('#btnSock').hidden = true;
    if (tg?.BackButton) tg.BackButton.hide();
    updatePrice();
    return;
  }
  $('#prev').hidden = false;
  $('#subtitle').textContent = `${isFurn() ? furnTypeName() : 'Кухня'} · шаг ${i + 1} из ${STEPS.length}`;
  $('#chips').innerHTML = `
    <div class="p-top"><span class="num">${i + 1}</span>
      <div class="p-t"><b>${STEPS[i].title}</b><span>${i < STEPS.length - 1 ? `Дальше: ${STEPS[i + 1].title.toLowerCase()}` : 'Последний шаг — дальше производство'}</span></div>
      <button class="all" data-steps>Все шаги</button></div>
    <div class="bars">${STEPS.map((s, k) => `<button class="${k < i ? 'done' : ''} ${k === i ? 'cur' : ''}" data-step="${k}" data-n="${k + 1}" aria-label="${s.title}"></button>`).join('')}</div>`;
  $('#stepsList').innerHTML = STEPS.map((s, k) => `<button class="step-item ${k < i ? 'done' : ''} ${k === i ? 'cur' : ''}" data-step="${k}"><i>${k < i ? '✓' : k + 1}</i>${s.title}</button>`).join('')
    + '<button class="step-item" data-act="prod"><i>⚙</i>Производство и документы</button>';
  $('#prev').setAttribute('aria-label', i === 0 ? 'Сброс' : 'Назад');
  $('#prev').innerHTML = i === 0
    ? '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  $('#nextText').textContent = i === STEPS.length - 1 ? 'Производство' : 'Далее';
  $('#btnSock').hidden = isFurn();
  tg?.BackButton?.show(); // на первом шаге «назад» ведёт в каталог
  updatePrice();
}
function updatePrice() {
  $('#price').textContent = money(priceOf(state).total);
}
function renderPanel() {
  if (ui.home) { $('#panel').innerHTML = homeHtml(); scene?.highlight(null); return; }
  const step = STEPS[state.step];
  $('#panel').innerHTML = `<h2 class="step-title">${step.title}</h2>${(isFurn() ? FRENDER : RENDER)[step.key]()}`;
  scene?.highlight(step.key === 'modules' ? ui.sel : step.key === 'fbuild' ? `fc${ui.fsel.c}` : null);
}
function render() { syncSteps(); renderChrome(); renderPanel(); }

function goto(i) {
  state.step = Math.max(0, Math.min(STEPS.length - 1, i));
  save();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Любое изменение данных
function changed({ panel = true, refill = false } = {}) {
  if (refill && !state.modulesTouched && !isFurn()) autofillAll(state);
  normalize(state);
  if (isFurn()) normFurn(state.furn);
  save();
  queueScene();
  updatePrice();
  if (panel) renderPanel();
}

function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}

// ── конструктор модулей ─────────────────────────────────────
const svgEsc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Живая развёртка стены: корпуса, фасады, ящики, открывание; модули кликабельны
function wallPreview(key) {
  const geo = geometry(state).find(w => w.key === key);
  if (!geo) return '';
  const H = heights(state.dims, find(TOPS, state.finish.topMat).thickness);
  const L = geo.length, C = state.dims.ceiling;
  const mirror = key === 'B';
  const X = (a, w) => (mirror ? L - a - w : a);
  const Y = y => C - y;
  const hexOf = id => DECORS.find(d => d.id === id)?.hex || '#ddd';
  const fac = hexOf(state.finish.facadeDecor), facUp = state.design.twoTone ? hexOf(state.design.upperDecor) : fac, acc = hexOf(state.design.accentDecor);
  let g = `<rect x="0" y="0" width="${L}" height="${C}" fill="#f3f4ef"/>`;
  if (state.dims.uppers) g += `<rect x="0" y="${Y(H.upperBottom)}" width="${L}" height="${state.dims.apron}" fill="#e9ebe4"/>`;
  for (const b of blocks(state).filter(x => x.wall === key)) {
    const on = b.id === ui.sel;
    const row = b.upperOnly ? 'up' : 'low';
    let q = '';
    if (!b.upperOnly && !['fridge', 'filler'].includes(b.type)) q += `<rect x="${X(b.at, b.w)}" y="${Y(state.dims.plinth)}" width="${b.w}" height="${state.dims.plinth}" fill="#3c423e"/>`;
    for (const x of b.boxes) q += `<rect x="${X(b.at, b.w)}" y="${Y(x.y + x.h)}" width="${b.w}" height="${x.h}" fill="#fff" stroke="#2a302c" stroke-width="6"/>`;
    if (isCounter(b.type) && !b.upperOnly) q += `<rect x="${X(b.at, b.w)}" y="${Y(H.counter)}" width="${b.w}" height="${H.counter - H.lowerTop}" fill="#b9a68d"/>`;
    for (const a of b.apps) {
      if (a.kind === 'fridge') q += `<rect x="${X(b.at + a.x, a.w)}" y="${Y(a.h)}" width="${a.w}" height="${a.h}" rx="30" fill="#e4e7e8" stroke="#2a302c" stroke-width="6"/>`;
      if (['oven', 'micro'].includes(a.kind)) q += `<rect x="${X(b.at + a.x, a.w) + 15}" y="${Y(a.y + a.h) + 10}" width="${a.w - 30}" height="${a.h - 20}" fill="#2d322f"/>`;
      if (a.kind === 'dome' || a.kind === 'slanted') q += `<path d="M${X(b.at, 0) + (mirror ? -b.w / 2 : b.w / 2) - 300} ${Y(a.y)} h600 l-170 -220 h-260 z" fill="#c6cacc"/><rect x="${X(b.at, 0) + (mirror ? -b.w / 2 : b.w / 2) - 120}" y="0" width="240" height="${Y(a.y) - 220}" fill="#c6cacc"/>`;
    }
    for (const fr of b.fronts) {
      const fx = X(b.at + fr.x, fr.w) + 6, fy = Y(fr.y + fr.h) + 6, fw = fr.w - 12, fh = fr.h - 12;
      const col = fr.accent ? acc : fr.zone === 'up' || fr.zone === 'mezz' ? facUp : fac;
      const glass = fr.kind.startsWith('glass');
      q += `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="8" fill="${glass ? '#cfe1e4' : col}" stroke="#2a302c" stroke-width="5"/>`;
      if (fr.hinge === 'start' || fr.hinge === 'end') {
        const left = (fr.hinge === 'start') !== mirror;
        const xa = left ? fx : fx + fw, xb = left ? fx + fw : fx;
        q += `<path d="M${xb} ${fy} L${xa} ${fy + fh / 2} L${xb} ${fy + fh}" fill="none" stroke="#2a302c" stroke-opacity=".45" stroke-width="5" stroke-dasharray="26 18"/>`;
      } else if (fr.hinge === 'top') q += `<path d="M${fx} ${fy + fh} L${fx + fw / 2} ${fy} L${fx + fw} ${fy + fh}" fill="none" stroke="#2a302c" stroke-opacity=".45" stroke-width="5" stroke-dasharray="26 18"/>`;
      if (fr.kind === 'drawer') q += `<rect x="${fx + fw / 2 - Math.min(80, fw / 4)}" y="${fy + Math.min(50, fh / 3)}" width="${Math.min(160, fw / 2)}" height="16" rx="8" fill="#2a302c" opacity=".55"/>`;
      if (fr.label) q += `<text x="${fx + fw / 2}" y="${fy + fh / 2 + 30}" font-size="90" text-anchor="middle" fill="#2a302c" opacity=".6">${svgEsc(fr.label)}</text>`;
    }
    if (b.shelvesOpen) for (let i = 0; i < b.shelvesOpen.n; i++) q += `<rect x="${X(b.at, b.w)}" y="${Y(b.shelvesOpen.y + 120 + (i * (b.shelvesOpen.h * 0.8 - 120)) / Math.max(1, b.shelvesOpen.n - 1))}" width="${b.w}" height="32" fill="#9b8466"/>`;
    // рамка выбора по всей высоте модуля
    const ys = [...b.boxes.map(x => [x.y, x.y + x.h]), ...b.fronts.map(f => [f.y, f.y + f.h]), ...b.apps.filter(a => a.h).map(a => [a.y || 0, (a.y || 0) + a.h]), ...(b.shelvesOpen ? [[b.shelvesOpen.y, b.shelvesOpen.y + b.shelvesOpen.h]] : [])].flat();
    const y0 = ys.length ? Math.min(...ys) : 0, y1 = ys.length ? Math.max(...ys) : state.dims.lowerH;
    const hit = `<rect x="${X(b.at, b.w)}" y="${Y(y1)}" width="${b.w}" height="${y1 - y0}" fill="${on ? 'rgba(255,122,26,.16)' : 'transparent'}" stroke="${on ? '#ff7a1a' : 'none'}" stroke-width="22"/>`;
    g += `<g class="wv-m" data-act="pick" data-id="${svgEsc(b.id)}" data-row="${row}">${q}${hit}<text x="${X(b.at, b.w) + b.w / 2}" y="${Y(y1) - 40}" font-size="88" font-weight="800" text-anchor="middle" fill="${on ? '#ff7a1a' : '#5d675f'}">${svgEsc(b.code)}</text></g>`;
  }
  g += `<line x1="0" y1="${C}" x2="${L}" y2="${C}" stroke="#2a302c" stroke-width="14"/>`;
  return `<svg viewBox="-20 -140 ${L + 40} ${C + 160}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Развёртка стены ${key}">${g}</svg>`;
}

// мини-иконка раскладки ящиков
function dlIcon(id) {
  const plan = (DRAWER_LAYOUTS.find(x => x.id === id) || DRAWER_LAYOUTS[0]).plan;
  let y = 30, out = '';
  for (const [kind, k] of plan) {
    const h = 28 * k;
    y -= h;
    out += `<rect x="2" y="${y + 1}" width="20" height="${h - 2}" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
    out += kind === 'door' ? `<path d="M12 ${y + 1} v${h - 2}" stroke="currentColor" stroke-width="1.2"/>` : `<path d="M9 ${y + Math.min(4, h / 3)} h6" stroke="currentColor" stroke-width="1.6"/>`;
  }
  return `<svg viewBox="0 0 24 32" width="20" height="26">${out}</svg>`;
}
const cfgChips = (label, k, cur, opts) => `<label class="lbl">${label}</label><div class="types">${opts.map(([v, name]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-act="cfg" data-k="${k}" data-v="${v}">${name}</button>`).join('')}</div>`;

// Начинка выбранного модуля: двери, петли, полки, ящики
function fillEditor(sel, upper) {
  let h = '';
  const t = upper ? sel.type : sel.type;
  const nD = doorsOf(upper ? { ...sel } : sel);
  const hasDoors = upper ? ['cab', 'glass'].includes(t) : ['doors', 'sink', 'tall'].includes(t) || (t === 'drawers' && drawerPlan(sel).some(p => p[0] === 'door'));
  if (!upper && t === 'drawers') {
    h += `<label class="lbl">Раскладка ящиков</label><div class="types dl">${DRAWER_LAYOUTS.map(d => `<button class="${(sel.dl || '3') === d.id ? 'on' : ''}" data-act="cfg" data-k="dl" data-v="${d.id}">${dlIcon(d.id)}<span>${d.name}</span></button>`).join('')}</div>`;
  }
  if (hasDoors) {
    h += cfgChips('Дверей', 'doors', sel.doors || 'auto', [['auto', `Авто (${nD})`], [1, 'Одна'], [2, 'Две']]);
    if (nD === 1) h += cfgChips('Петли', 'hinge', sel.hinge || 'auto', [['auto', 'Авто'], ['L', 'Слева'], ['R', 'Справа']]);
  }
  if (upper && ['cab', 'glass'].includes(t)) h += cfgChips('Полок внутри', 'shelves', Number.isInteger(sel.shelves) ? sel.shelves : 'auto', [['auto', 'Авто'], [0, '0'], [1, '1'], [2, '2'], [3, '3']]);
  if (upper && t === 'open') h += cfgChips('Полок', 'shelves', openShelfN({ ...sel, utype: 'open' }), [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']]);
  if (!upper && ['doors', 'open', 'corner'].includes(t)) h += cfgChips('Полок внутри', 'shelves', shelvesOf(sel), [[0, '0'], [1, '1'], [2, '2'], [3, '3']]);
  if (!upper && t === 'tall') h += cfgChips('Полок внутри', 'shelves', shelvesOf(sel), [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']]);
  if (t !== 'gap' && t !== 'filler') h += `<label class="lbl">Цвет фасадов модуля</label>
    <div class="types"><button class="${sel.accent ? '' : 'on'}" data-act="accent" data-v="0">Основной</button><button class="${sel.accent ? 'on' : ''}" data-act="accent" data-v="1">Акцент · ${esc(decorName(state.design.accentDecor))}</button></div>`;
  return h ? `<div class="fill"><b class="fill-h">Начинка</b>${h}</div>` : '';
}

function rowStatus(usable, used) {
  const rem = usable - used;
  if (rem < 0) return `<p class="hint warn">Перебор ${-rem} мм — уменьшите или удалите модуль</p>`;
  if (rem === 0) return `<p class="hint ok">Заполнено ровно: ${used} из ${usable} мм</p>`;
  return `<p class="hint">Занято ${used} из ${usable} мм · свободно <b>${rem} мм</b></p>`;
}
function segsHtml(list, usable, names, cls = '') {
  const used = list.reduce((a, m) => a + m.w, 0);
  const scale = Math.max(usable, used);
  let acc = 0;
  return list.map(m => {
    acc += m.w;
    return `<button class="seg ${cls}t-${m.type} ${ui.sel === m.id ? 'on' : ''} ${acc > usable ? 'over' : ''} ${m.accent ? 'acc' : ''}" style="flex:0 0 ${(m.w / scale) * 100}%" data-act="sel" data-id="${m.id}">
      <b>${m.w}</b><span>${names[m.type].short}</span></button>`;
  }).join('');
}
function widthEditor(sel, idx, n, rem, max) {
  return `<label class="lbl">Ширина, мм</label>
    <div class="stepper">
      <button data-act="w" data-d="-50" aria-label="Уже на 50">−50</button>
      <button data-act="w" data-d="-10" aria-label="Уже на 10">−10</button>
      <input type="number" inputmode="numeric" data-act-input="w" value="${sel.w}" step="10">
      <button data-act="w" data-d="10" aria-label="Шире на 10">+10</button>
      <button data-act="w" data-d="50" aria-label="Шире на 50">+50</button>
    </div>
    <div class="row">
      ${rem > 0 && sel.w < max ? `<button class="btn soft small" data-act="fill-rest">Занять остаток +${Math.min(rem, max - sel.w)}</button>` : ''}
      <button class="btn soft small" data-act="move" data-d="-1" ${idx === 0 ? 'disabled' : ''}>← Левее</button>
      <button class="btn soft small" data-act="move" data-d="1" ${idx === n - 1 ? 'disabled' : ''}>Правее →</button>
      <button class="btn soft small" data-act="dup">Копия</button>
      <button class="btn soft small danger" data-act="del">Удалить</button>
    </div>`;
}

function lowerRowView(key) {
  const list = state.walls[key];
  const usable = usableLength(state, key);
  const used = list.reduce((a, m) => a + m.w, 0);
  const rem = usable - used;
  const idx = list.findIndex(m => m.id === ui.sel);
  const sel = list[idx];
  let editor = `<p class="hint">Выберите модуль на полосе, на развёртке или касанием в 3D. Новый модуль встаёт справа от выбранного.</p>`;
  if (sel) {
    const types = Object.entries(MODULE_TYPES).filter(([t]) => t !== 'corner' || cornerAllowed(state, key, idx));
    editor = `<label class="lbl">Тип модуля</label>
      <div class="types">${types.map(([t, v]) => `<button class="${t === sel.type ? 'on' : ''}" data-act="type" data-type="${t}">${v.name}</button>`).join('')}</div>
      ${widthEditor(sel, idx, list.length, rem, MODULE_TYPES[sel.type].max)}
      ${fillEditor(sel, false)}
      ${state.dims.uppers && !state.upFree[key] && isCounter(sel.type) && !['cooktop', 'radius', 'corner', 'filler'].includes(sel.type) ? `<label class="lbl">Над модулем</label>
      <div class="types">${UPPER_VARIANTS.map(u => `<button class="${(sel.up || 'auto') === u.id ? 'on' : ''}" data-act="up" data-up="${u.id}">${u.name}</button>`).join('')}</div>` : ''}`;
  }
  return card(`Стена ${key} · низ`, `<div class="wallbar">${segsHtml(list, usable, MODULE_TYPES)}</div>${rowStatus(usable, used)}<div class="editor">${editor}</div>
      <div class="row">
        <button class="btn ghost small" data-act="add" ${rem < 150 ? 'disabled' : ''}>+ Модуль</button>
        <button class="btn ghost small" data-act="add-filler" ${rem < 20 ? 'disabled' : ''}>+ Планка</button>
        <button class="btn ghost small" data-act="auto">Заполнить заново</button>
        <button class="btn ghost small" data-act="clear" ${list.length ? '' : 'disabled'}>Очистить стену</button>
      </div>`, `${list.length} модулей, порядок ${key === 'B' ? 'от угла (справа налево на развёртке)' : 'слева направо'}`);
}

function upperRowView(key) {
  if (!state.upFree[key]) {
    return card(`Стена ${key} · верх`, `<p class="hint" style="margin-top:0">Сейчас верхние шкафы ставятся над нижними модулями той же ширины. Соберите верхний ряд вручную, чтобы задать свои ширины и порядок: например, 400 + 800 над двумя модулями по 600, витрину посередине или полки в углу.</p>
      <div class="row"><button class="btn primary block" data-act="up-free">Собрать верхний ряд вручную</button></div>`);
  }
  const list = state.upWalls[key];
  const usable = usableLength(state, key);
  const used = list.reduce((a, m) => a + m.w, 0);
  const rem = usable - used;
  const idx = list.findIndex(m => m.id === ui.sel);
  const sel = list[idx];
  let editor = `<p class="hint">Над пеналами и холодильником ставьте «Пусто» той же ширины.</p>`;
  if (sel) {
    const types = Object.entries(UPPER_TYPES).filter(([t]) => t !== 'corner' || upperCornerAllowed(state, key, idx, list.length));
    editor = `<label class="lbl">Что сверху</label>
      <div class="types">${types.map(([t, v]) => `<button class="${t === sel.type ? 'on' : ''}" data-act="type" data-type="${t}">${v.name}</button>`).join('')}</div>
      ${widthEditor(sel, idx, list.length, rem, UPPER_TYPES[sel.type].max)}
      ${fillEditor(sel, true)}`;
  }
  return card(`Стена ${key} · верх`, `<div class="wallbar up">${segsHtml(list, usable, UPPER_TYPES, 'u-')}</div>${rowStatus(usable, used)}<div class="editor">${editor}</div>
      <div class="row">
        <button class="btn ghost small" data-act="add" ${rem < 150 ? 'disabled' : ''}>+ Шкаф</button>
        <button class="btn ghost small" data-act="add-gap" ${rem < 50 ? 'disabled' : ''}>+ Пусто</button>
        <button class="btn ghost small" data-act="up-reset">По нижнему ряду</button>
        <button class="btn ghost small" data-act="up-auto">Вернуть авто-верх</button>
      </div>`, `${list.length} элементов, свой верхний ряд`);
}

// ── модули ──────────────────────────────────────────────────
function moduleAction(act, el) {
  const key = ui.wall;
  const upper = ui.row === 'up' && state.dims.uppers;
  const list = upper ? state.upWalls[key] : state.walls[key];
  const TYPES = upper ? UPPER_TYPES : MODULE_TYPES;
  const idx = list.findIndex(m => m.id === ui.sel);
  const sel = list[idx];
  const minW = m => (upper ? (m.type === 'corner' ? state.dims.upperD + 300 : TYPES[m.type].min) : minWidth(state, m.type));
  const clampW = (m, w) => Math.max(minW(m), Math.min(TYPES[m.type].max, Math.round(w / 10) * 10));
  const rem = () => usableLength(state, key) - list.reduce((a, m) => a + m.w, 0);
  const insert = m => { list.splice(idx >= 0 ? idx + 1 : list.length, 0, m); ui.sel = m.id; };
  switch (act) {
    case 'wall': ui.wall = el.dataset.wall; ui.sel = null; renderPanel(); return;
    case 'row': ui.row = el.dataset.row; ui.sel = null; haptic(); renderPanel(); return;
    case 'sel': ui.sel = ui.sel === el.dataset.id ? null : el.dataset.id; haptic(); renderPanel(); return;
    case 'pick': ui.row = el.dataset.row; ui.sel = ui.sel === el.dataset.id ? null : el.dataset.id; haptic(); renderPanel(); return;
    case 'type':
      sel.type = el.dataset.type; sel.w = clampW(sel, sel.w);
      if (sel.type === 'filler' || sel.type === 'gap') for (const k of ['dl', 'doors', 'hinge', 'shelves', 'accent', 'up']) delete sel[k];
      break;
    case 'w': sel.w = clampW(sel, sel.w + Number(el.dataset.d)); break;
    case 'fill-rest': sel.w = clampW(sel, sel.w + Math.max(0, rem())); break;
    case 'move': {
      const j = idx + Number(el.dataset.d);
      [list[idx], list[j]] = [list[j], list[idx]];
      break;
    }
    case 'dup': {
      const m = { ...sel, id: newId() };
      if (m.type === 'corner') m.type = upper ? 'cab' : 'doors';
      if (rem() < m.w) toast('Копия не помещается — уменьшите ширину или освободите место');
      insert(m);
      break;
    }
    case 'del': list.splice(idx, 1); ui.sel = null; break;
    case 'add': {
      const r = rem();
      const m = { id: newId(), type: upper ? 'cab' : 'doors', w: Math.max(300, Math.min(600, Math.floor(r / 50) * 50)) };
      insert(m);
      break;
    }
    case 'add-filler': insert({ id: newId(), type: 'filler', w: Math.max(20, Math.min(100, rem())) }); break;
    case 'add-gap': insert({ id: newId(), type: 'gap', w: Math.max(50, Math.min(600, rem())) }); break;
    case 'clear': list.splice(0, list.length); ui.sel = null; break;
    case 'auto': autofillWall(state, key); ui.sel = null; break;
    case 'up-free':
      state.upFree[key] = true;
      if (!state.upWalls[key].length) state.upWalls[key] = upperFromLower(state, key);
      ui.sel = null;
      toast('Верхний ряд теперь свой — меняйте ширины и порядок');
      break;
    case 'up-reset': state.upWalls[key] = upperFromLower(state, key); ui.sel = null; break;
    case 'up-auto': state.upFree[key] = false; ui.sel = null; break;
    case 'up': if (el.dataset.up === 'auto') delete sel.up; else sel.up = el.dataset.up; break;
    case 'accent': if (el.dataset.v === '1') sel.accent = true; else delete sel.accent; break;
    case 'cfg': {
      const k = el.dataset.k, v = el.dataset.v;
      if (v === 'auto') delete sel[k];
      else sel[k] = ['doors', 'shelves'].includes(k) ? Number(v) : v;
      if (k === 'doors' && sel.doors === 2) delete sel.hinge;
      break;
    }
    default: return;
  }
  haptic();
  state.modulesTouched = act !== 'auto' || state.modulesTouched;
  changed();
}

// ── заявка и «поделиться» ───────────────────────────────────
function shareLink() {
  return `${location.origin}${location.pathname}#s=${toHash(state)}`;
}
function summary() {
  if (isFurn()) {
    const p = furnPrice(state), t = furnText(state.furn);
    return [`${t.type} «${state.name}»`, ...ftextRows(t, kindOf(state.furn)).slice(1).map(([a, b]) => `${a}: ${b}`), `Размер: ${t.size}`, `Итого: ${money(p.total)}`].join('\n');
  }
  const p = price(state);
  const f = state.finish;
  const dn = id => DECORS.find(d => d.id === id)?.name || '';
  return [
    `Кухня «${state.name}»`,
    `${{ straight: 'Прямая', L: 'Угловая', U: 'П-образная' }[state.layout]}: ${wallsFor(state.layout).map(k => state.lengths[k]).join(' × ')} мм`,
    `Фасады: ${facadeText()}`,
    `Корпус: ${bodyText()}`,
    `Столешница: ${find(TOPS, f.topMat).name}, ${dn(f.topDecor)}`,
    `Высота: ${KMODES.find(k => k.id === kmode()).name}, потолок ${state.dims.ceiling} мм`,
    `Фурнитура: ${hwName(HINGES, 'hinge')}; ${hwName(RUNNERS, 'runner')}${state.dims.uppers ? '; ' + hwName(LIFTS, 'lift') : ''}`,
    `Ручки: ${handleText()}`,
    `Техника: ${techText()}`,
    ...(state.island.on ? [`Остров: ${islandText()}`] : []),
    ...(designText() ? [`Дизайн: ${designText()}`] : []),
    `Итого: ${money(p.total)}`,
  ].join('\n');
}
function payload() {
  if (isFurn()) {
    const p = furnPrice(state), t = furnText(state.furn), f = state.furn;
    return {
      t: 'furniture', project: state.name.slice(0, 80), type: t.type, size: t.size, doors: t.doors,
      sections: kindOf(f) === 'cabinet' ? f.cols.map(c => c.cells.map(q => CELLS[q.k].short).join('+')).join(' | ').slice(0, 300) : '—',
      facade: t.facade, body: t.body, top: t.top, base: t.base, hw: t.handle, total: Math.round(p.total), currency: CURRENCY,
    };
  }
  const p = price(state);
  const f = state.finish;
  return {
    t: 'kitchen',
    project: state.name.slice(0, 80),
    layout: state.layout,
    lengths: wallsFor(state.layout).map(k => state.lengths[k]),
    walls: Object.fromEntries(wallsFor(state.layout).map(k => [k, state.walls[k].map(m => `${MODULE_TYPES[m.type].short} ${m.w}`).join(', ')])),
    upper: state.dims.uppers ? { standard: 'стандарт', ceiling: `до потолка ${state.dims.ceiling}`, two: `2 ряда до потолка ${state.dims.ceiling}` }[state.dims.upperMode] : 'нет',
    facade: facadeText(),
    body: bodyText(),
    hw: `${hwName(HINGES, 'hinge')}; ${hwName(RUNNERS, 'runner')}${state.dims.uppers ? '; ' + hwName(LIFTS, 'lift') : ''}; ${handleText()}`,
    tech: techText().slice(0, 200),
    island: state.island.on ? islandText() : 'нет',
    design: designText() || '—',
    top: `${find(TOPS, f.topMat).name}, ${DECORS.find(d => d.id === f.topDecor)?.name}`,
    total: Math.round(p.total),
    currency: CURRENCY,
  };
}
// Связь с менеджером. Сайт не собирает контакты: клиент сам пишет из своего мессенджера,
// а внутри Telegram — отправляет заявку боту только после согласия.
const POLICY_URL = 'privacy.html';
const extLink = (href, cls, text) => `<a class="btn ${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
function contactCard() {
  const text = summary();
  const wa = String(CONTACTS.whatsapp || '').replace(/\D/g, '');
  const tgUser = String(CONTACTS.telegram || '').replace(/[^\w]/g, '');
  const phone = String(CONTACTS.phone || '').replace(/[^\d+]/g, '');
  const tgShare = `https://t.me/share/url?url=${encodeURIComponent(shareLink())}&text=${encodeURIComponent(text)}`;
  if (canSendToBot) {
    return card('Заявка менеджеру', `
      <label class="consent"><input type="checkbox" id="consent" data-consent ${ui.consent ? 'checked' : ''}>
        <span>Согласен(на) на передачу моего имени и username в Telegram вместе с расчётом менеджеру, чтобы со мной связались. <a href="${POLICY_URL}" target="_blank" rel="noopener">Политика конфиденциальности</a></span></label>
      <div class="row"><button class="btn primary block" data-act="send" ${ui.consent ? '' : 'disabled'}>Отправить заявку</button></div>
      <p class="hint">Телефон и другие данные мы не запрашиваем: менеджер напишет вам в Telegram.</p>`);
  }
  const buttons = [
    wa && extLink(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, 'primary block', 'Написать в WhatsApp'),
    extLink(tgShare, wa ? 'ghost block' : 'primary block', tgUser ? `Отправить в Telegram @${esc(tgUser)}` : 'Отправить в Telegram'),
  ].filter(Boolean).map(b => `<div class="row">${b}</div>`).join('');
  return card('Связаться с менеджером', `
    ${buttons}
    ${phone ? `<p class="hint">Или позвоните: <a href="tel:${esc(phone)}">${esc(CONTACTS.phone)}</a></p>` : ''}
    <div class="row"><button class="btn ghost small" data-act="share">Поделиться ссылкой</button><button class="btn ghost small" data-act="copy">Скопировать расчёт</button></div>
    <p class="hint">Сайт не собирает и не хранит ваши имя и телефон. Расчёт вы отправляете сами из своего мессенджера. <a href="${POLICY_URL}" target="_blank" rel="noopener">Политика конфиденциальности</a></p>`,
    'В сообщение уже вставлен ваш расчёт');
}
function send() {
  if (!canSendToBot) return $('.card:last-of-type')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (!ui.consent) { toast('Отметьте согласие на передачу данных'); return; }
  let data = JSON.stringify(payload());
  if (new Blob([data]).size > 4096) { const p = payload(); delete p.walls; data = JSON.stringify(p); }
  tg.sendData(data);
}
async function copyCalc() {
  try { await navigator.clipboard.writeText(`${summary()}\n${shareLink()}`); toast('Расчёт скопирован'); } catch { toast('Не удалось скопировать'); }
}
async function share() {
  const link = shareLink();
  if (inTelegram) {
    tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(summary())}`);
    return;
  }
  try {
    if (navigator.share) await navigator.share({ title: state.name, text: summary(), url: link });
    else { await navigator.clipboard.writeText(link); toast('Ссылка на расчёт скопирована'); }
  } catch { /* отменили */ }
}

// ── файлы ───────────────────────────────────────────────────
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', і: 'i', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', ә: 'a' };
// латиница в имени файла: кириллицу часть браузеров и мессенджеров превращает в «download»
const fileName = () => [...(state.name || 'kitchen').toLowerCase()].map(c => TR[c] ?? c).join('')
  .replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'kitchen';
// Скачивание файлов. Три пути:
// 1) страница открыта как артефакт Claude — файл отдаёт сам просмотрщик (обычная загрузка там запрещена);
// 2) Telegram — системное меню «Поделиться/Сохранить» (WebView Telegram не умеет скачивать blob);
// 3) обычный браузер — ссылка с атрибутом download.
let claudeDl = null;
const claudeDownloads = () => (claudeDl ??= (window.claude?.use ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : Promise.resolve(null)));
claudeDownloads();
const MIME = { jpg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf', csv: 'text/csv', json: 'application/json', html: 'text/html' };
function toBlob(data, type) {
  if (data instanceof Blob) return data;
  if (typeof data === 'string' && data.startsWith('data:')) {
    const [head, b64] = data.split(',');
    const bin = atob(b64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: head.slice(5).split(';')[0] });
  }
  return new Blob([data], { type });
}
async function download(name, data, type) {
  const ext = name.split('.').pop().toLowerCase();
  const blob = toBlob(data, type || MIME[ext] || 'application/octet-stream');
  const dl = await Promise.race([claudeDownloads(), new Promise(r => setTimeout(() => r(null), 1500))]);
  if (dl) {
    try {
      await dl.save({ filename: name, data: blob });
      toast('Файл сохранён');
    } catch (err) {
      if (err?.code !== 'declined') toast(err?.code === 'host_unavailable' ? 'Здесь нельзя сохранять файлы — откройте в браузере' : 'Не удалось сохранить файл');
    }
    return;
  }
  if (inTelegram || /iPhone|iPad|Android/i.test(navigator.userAgent)) {
    try {
      const file = new File([blob], name, { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
    } catch (err) { if (err?.name === 'AbortError') return; }
  }
  if (inTelegram && ['android', 'ios'].includes(tg.platform)) {
    // мобильный Telegram не сохраняет файлы из мини-приложения — открываем расчёт в браузере
    toast('Telegram не даёт сохранить файл — открываем расчёт в браузере');
    setTimeout(() => { try { tg.openLink(shareLink()); } catch { /* старый Telegram */ } }, 1200);
    return;
  }
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 20000);
  toast('Файл сохранён');
}
function exportProject() {
  const data = JSON.stringify({ app: 'kitchen-3d', v: 1, project: { ...state, step: 0 } }, null, 1);
  download(`${fileName()}.kitchen.json`, data, 'application/json');
}
$('#fileIn').addEventListener('change', async e => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  if (f.size > 300000) { toast('Файл слишком большой'); return; }
  try {
    const raw = JSON.parse(await f.text());
    state = fullSanitize(raw?.project ?? raw); // чужой файл проверяется так же, как ссылка «Поделиться»
    ui.sel = null;
    save();
    queueScene();
    render();
    toast('Проект открыт');
  } catch { toast('Не удалось прочитать файл проекта'); }
});

// ── производство ────────────────────────────────────────────
let prodMod = null;
async function openProd() {
  haptic('medium');
  try {
    prodMod = prodMod || await import('./prodview.js');
    prodMod.openProd({ state, scene, renders: () => studio.gallery, money, esc, toast, download, fileName, inTelegram, facadeText, bodyText, handleText, techText, designText, hwName, kmodeName: () => KMODES.find(k => k.id === kmode()).name });
  } catch (err) {
    console.error(err);
    toast('Не удалось открыть раздел');
  }
}

// ── события ─────────────────────────────────────────────────
const panel = $('#panel');
const FACTS = new Set(['home', 'cat', 'home-continue', 'model', 'kmodel', 'dqty', 'fcell-opt', 'product', 'ftype', 'fcell', 'fcol-add', 'fcol-del', 'fcol-even', 'fcol-w', 'fcol-tpl', 'fcell-add', 'fcell-del', 'fcell-k', 'fcell-h', 'fcell-n', 'fpreset', 'fcustom']);

panel.addEventListener('click', e => {
  const el = e.target.closest('[data-set],[data-act]');
  if (!el || el.disabled) return;
  if (el.dataset.set) {
    const path = el.dataset.set;
    const NUMERIC = ['island.pendants', 'hw.handleSize', 'design.radiusLower', 'design.radiusUpper', 'furn.radius', 'furn.handleSize', 'furn.slideN'];
    setPath(state, path, NUMERIC.includes(path) ? Number(el.dataset.value) : el.dataset.value);
    if (path === 'furn.base') state.furn.baseH = find(BASES, state.furn.base).h[2];
    if (path === 'layout') { state.modulesTouched = false; ui.sel = null; }
    haptic();
    changed({ refill: path === 'layout' });
    return;
  }
  const act = el.dataset.act;
  if (FACTS.has(act)) return furnAction(act, el);
  if (act === 'send') return send();
  if (act === 'share') return share();
  if (act === 'copy') return copyCalc();
  if (act === 'kmode') {
    const mode = el.dataset.mode;
    state.dims.uppers = mode !== 'none';
    if (mode !== 'none') state.dims.upperMode = mode;
    haptic();
    return changed();
  }
  if (act === 'island-on') { state.island.on = true; haptic(); return changed(); }
  if (act === 'prod') return openProd();
  if (act === 'sock') {
    state.tech.apronExtra = Math.max(0, Math.min(4, state.tech.apronExtra + Number(el.dataset.d)));
    haptic();
    return changed();
  }
  if (act === 'show-sockets') { setSocketsView(!ui.sockets); return renderPanel(); }
  if (act === 'extra-add') {
    const name = ui.extra.name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
    const qty = Math.max(1, Math.min(999, Math.round(Number(ui.extra.qty) || 1)));
    const pr = Math.max(0, Math.min(1e7, Math.round(Number(ui.extra.price) || 0)));
    if (!name || !pr) { toast('Введите название и цену'); return; }
    state.extras.push({ name, qty, price: pr });
    ui.extra = { name: '', qty: 1, price: '' };
    haptic();
    return changed();
  }
  if (act === 'extra-del') { state.extras.splice(Number(el.dataset.i), 1); haptic(); return changed(); }
  if (act === 'preset') {
    Object.assign(state.hw, HW_PRESETS.find(p => p.id === el.dataset.preset).hw);
    haptic();
    return changed();
  }
  if (act === 'style') {
    const p = STYLE_PRESETS.find(x => x.id === el.dataset.style);
    for (const [k, v] of Object.entries(p.set)) setPath(state, k, v);
    if (state.finish.facadeMat === 'veneer' && state.finish.facadeStyle === 'fluted') state.finish.facadeStyle = 'fluted';
    haptic();
    toast(`Стиль «${p.name}» применён`);
    return changed();
  }
  if (act === 'custom-to') {
    const to = el.dataset.to;
    if (!find(FACADES, state.finish.facadeMat).decors.includes('custom')) state.finish.facadeMat = 'paint';
    if (to === 'facade') state.finish.facadeDecor = 'custom';
    if (to === 'upper') { state.design.twoTone = true; state.design.upperDecor = 'custom'; }
    if (to === 'accent') state.design.accentDecor = 'custom';
    haptic();
    return changed();
  }
  if (act === 'acc') {
    const m = state.walls[el.dataset.wall].find(x => x.id === el.dataset.id);
    if (m) { if (m.accent) delete m.accent; else m.accent = true; }
    haptic();
    return changed();
  }
  moduleAction(act, el);
});

panel.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.range) {
    const path = el.dataset.range;
    setPath(state, path, Number(el.value));
    const num = el.closest('.range').querySelector('[data-num]');
    if (num) num.value = el.value;
    el.style.setProperty('--p', rangeP(Number(el.value), Number(el.min), Number(el.max)) + '%');
    changed({ panel: false, refill: path.startsWith('lengths') || path === 'dims.depth' });
  } else if (el.dataset.color) {
    state.design.customHex = el.value.toLowerCase();
    const t = panel.querySelector('[data-hex]');
    if (t) t.value = el.value.toUpperCase();
    normalize(state); save(); queueScene(); updatePrice();
  } else if (el.dataset.hex) {
    const v = el.value.trim();
    if (/^#[0-9a-f]{6}$/i.test(v)) {
      state.design.customHex = v.toLowerCase();
      const c = panel.querySelector('[data-color]');
      if (c) c.value = v.toLowerCase();
      normalize(state); save(); queueScene(); updatePrice();
    }
  } else if (el.dataset.extra) {
    ui.extra[el.dataset.extra] = el.value;
  } else if (el.dataset.search) {
    const key = el.dataset.search;
    ui.search[key] = el.value;
    const grid = panel.querySelector(`[data-swatches="${key}"]`);
    const mats = { facade: [FACADES, 'finish.facadeMat'], body: [BODIES, 'finish.bodyMat'], top: [TOPS, 'finish.topMat'], ffacade: [FACADES, 'furn.facadeMat'], fbody: [BODIES, 'furn.bodyMat'] }[key];
    grid.innerHTML = swatchGrid(key, grid.dataset.path, find(mats[0], getPath(state, mats[1])).decors);
  }
});

panel.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.num) {
    const v = Math.max(Number(el.min), Math.min(Number(el.max), Number(el.value) || Number(el.min)));
    setPath(state, el.dataset.num, v);
    changed({ refill: el.dataset.num.startsWith('lengths') || el.dataset.num === 'dims.depth' });
  } else if (el.dataset.range) {
    renderPanel(); // обновить подсказки с высотами
  } else if (el.dataset.select) {
    setPath(state, el.dataset.select, el.value);
    changed();
  } else if (el.dataset.consent !== undefined) {
    ui.consent = el.checked;
    renderPanel();
  } else if (el.dataset.check) {
    setPath(state, el.dataset.check, el.checked);
    haptic();
    changed();
  } else if (el.dataset.actInput === 'w') {
    const upper = ui.row === 'up' && state.dims.uppers;
    const sel = (upper ? state.upWalls : state.walls)[ui.wall].find(m => m.id === ui.sel);
    if (!sel) return;
    const T = upper ? UPPER_TYPES : MODULE_TYPES;
    const min = upper ? (sel.type === 'corner' ? state.dims.upperD + 300 : T[sel.type].min) : minWidth(state, sel.type);
    sel.w = Math.max(min, Math.min(T[sel.type].max, Math.round((Number(el.value) || 0) / 10) * 10));
    state.modulesTouched = true;
    changed();
  }
});

$('#chips').addEventListener('click', e => {
  if (e.target.closest('[data-steps]')) { $('#stepsBg').hidden = false; haptic(); return; }
  const el = e.target.closest('[data-step]');
  if (el) { haptic(); goto(Number(el.dataset.step)); }
});
$('#stepsBg').addEventListener('click', e => {
  const el = e.target.closest('[data-step],[data-act]');
  if (!el && e.target !== $('#stepsBg')) return;
  $('#stepsBg').hidden = true;
  if (el?.dataset.act === 'prod') openProd();
  else if (el) goto(Number(el.dataset.step));
});
$('#next').addEventListener('click', () => {
  haptic('medium');
  if (ui.home) { ui.home = false; return render(); }
  if (state.step === STEPS.length - 1) openProd();
  else goto(state.step + 1);
});
$('#prev').addEventListener('click', async () => {
  if (state.step > 0) return goto(state.step - 1);
  if (await ask({ title: 'Сбросить расчёт?', text: 'Все параметры вернутся к начальным.', ok: 'Сбросить', danger: true })) {
    newCalc();
    toast('Расчёт сброшен');
  }
});
$('#btnBack').addEventListener('click', () => {
  if (ui.home) { if (ui.cat) { ui.cat = ''; renderPanel(); } else { ui.home = false; render(); } return; }
  if (state.step > 0) goto(state.step - 1);
  else toHome();
});
const toHome = () => { ui.home = true; ui.cat = curCat(); render(); };
tg?.BackButton?.onClick(() => (!$("#studio").hidden ? closeStudio() : prodMod?.isOpen() ? prodMod.closeProd() : ui.home ? (ui.cat ? (ui.cat = '', renderPanel()) : tg.close()) : state.step > 0 ? goto(state.step - 1) : toHome()));

$('#btnDoors').addEventListener('click', e => {
  ui.doors = !ui.doors;
  scene?.setOpen(ui.doors);
  e.currentTarget.classList.toggle('on', ui.doors);
  e.currentTarget.querySelector('span').textContent = ui.doors ? 'Закрыть' : 'Открыть';
  haptic();
});
function setSocketsView(on) {
  ui.sockets = on;
  scene?.setSockets(on);
  $('#btnSock').classList.toggle('on', on);
  haptic();
}
$('#btnSock').addEventListener('click', () => {
  setSocketsView(!ui.sockets);
  if (STEPS[state.step].key === 'tech') renderPanel();
});
$('#btnMood').addEventListener('click', e => {
  ui.evening = !ui.evening;
  scene?.setMood(ui.evening);
  e.currentTarget.classList.toggle('on', ui.evening);
  haptic();
});
// ── Студия рендера ──────────────────────────────────────────
const RSTYLES = [
  { id: 'photo', name: 'Фото', note: 'Комната, солнце из окна, свечение, цветокоррекция' },
  { id: 'sketch', name: 'Скетч', note: 'Цвет и контуры, как в SketchUp' },
  { id: 'clay', name: 'Макет', note: 'Белая модель, архитектурная подача' },
];
const RVIEWS = [['room', 'Интерьер'], ['now', 'Как сейчас'], ['persp', 'Общий'], ['eye', 'Глаза 1,6 м'], ['corner', 'В угол'], ['front', 'Фронт'], ['top', 'Сверху']];
const RFMT = [['16:9', 16, 9], ['3:2', 3, 2], ['1:1', 1, 1], ['4:5', 4, 5], ['9:16', 9, 16]];
const touchDevice = matchMedia('(pointer: coarse)').matches;
const RQ = [
  { id: 'draft', name: 'Черновик', long: 1600, samples: 16 },
  { id: 'good', name: 'Хорошо', long: 2560, samples: 48 },
  { id: 'max', name: 'Максимум', long: touchDevice ? 3000 : 3840, samples: 128 },
];
const studio = { style: 'photo', view: 'room', room: true, fov: 52, fmt: '16:9', q: 'good', busy: false, p: 0, ac: null, gallery: [], cur: 0 };
const sChips = (key, list) => `<div class="types">${list.map(([id, name]) => `<button class="${studio[key] === id ? 'on' : ''}" data-st="${key}" data-v="${id}">${name}</button>`).join('')}</div>`;
// ── Аниматик: промпты на английском для видеонейросетей (Kling, Runway, Veo, Sora) ──
function colorEN(hex) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), [r, g, b] = v;
  const mx = Math.max(...v), mn = Math.min(...v), l = (mx + mn) / 2, d = mx - mn;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  if (s < 0.12 || (l > 0.88 && s < 0.35)) return l > 0.86 ? 'warm white' : l > 0.68 ? 'light grey' : l > 0.4 ? 'grey' : l > 0.2 ? 'graphite' : 'black';
  if (s < 0.32 && h > 18 && h < 60) return l > 0.65 ? 'beige' : l > 0.4 ? 'taupe' : 'dark brown';
  const tone = l < 0.25 ? 'deep ' : l < 0.42 ? 'dark ' : l > 0.72 ? 'pale ' : '';
  const name = h < 18 ? 'brick red' : h < 38 ? 'terracotta' : h < 52 ? 'ochre' : h < 63 && s > 0.45 ? 'mustard' : h < 160 ? (l > 0.6 ? 'sage green' : 'olive green')
    : h < 185 ? 'emerald green' : h < 215 ? 'teal blue' : h < 255 ? 'blue' : h < 300 ? 'violet' : h < 345 ? 'dusty rose' : 'red';
  return tone + name;
}
const WOOD_EN = { 'oak-light': 'light oak', oak: 'natural oak', 'oak-craft': 'golden oak', 'oak-smoked': 'smoked oak', walnut: 'dark American walnut', wenge: 'wenge' };
const STONE_EN = { concrete: 'grey concrete-look', 'stone-dark': 'dark stone', granite: 'black granite', marble: 'white Calacatta marble' };
function decorEN(id) {
  const d = find(DECORS, id);
  if (d.kind === 'wood') return WOOD_EN[d.id] || 'wood veneer';
  if (d.kind === 'stone' || d.kind === 'marble') return STONE_EN[d.id] || 'natural stone';
  return colorEN(d.hex);
}
function kitchenEN() {
  const f = state.finish, dg = state.design, hw = state.hw, I = state.island;
  const style = { fluted: 'fluted (reeded)', shaker: 'shaker', flat: 'flat slab' }[f.facadeStyle] || 'flat';
  const fin = { matte: 'matte', soft: 'soft-touch matte', gloss: 'high-gloss' }[f.facadeFinish] || 'matte';
  const parts = [`${fin} ${decorEN(f.facadeDecor)} ${style} cabinet fronts`];
  if (dg.twoTone) parts.push(`upper cabinets in ${decorEN(dg.upperDecor)}`);
  if (state.dims.uppers && state.dims.upperMode !== 'standard') parts.push('cabinets run floor-to-ceiling');
  if (f.glassUppers || /"(up|type)":"glass"/.test(JSON.stringify(state))) parts.push('glass-front display cabinets with warm interior lighting and neatly arranged ceramics');
  const top = find(TOPS, f.topMat);
  parts.push(`${decorEN(f.topDecor)} ${top.id === 'quartz' ? 'quartz' : top.id === 'acryl' ? 'solid-surface' : top.id === 'compact' ? 'thin compact' : ''} countertop`.replace(/\s+/g, ' '));
  parts.push({ none: 'plastered wall above the counter', panel: 'backsplash panel matching the countertop', glass: 'white glass backsplash', subway: 'white subway tile backsplash',
    herring: 'sage herringbone tile backsplash', zellige: 'emerald zellige tile backsplash', slab: 'large-format marble-look slab backsplash', terrazzo: 'terrazzo backsplash' }[f.apron] || 'tiled backsplash');
  const hf = { black: 'matte black', inox: 'brushed steel', chrome: 'chrome', gold: 'brushed gold', brass: 'brushed brass', bronze: 'bronze', white: 'white' }[hw.handleFinish] || '';
  const h = { gola: 'handleless gola profiles', 'het-push': 'handleless push-to-open fronts', 'blum-tip': 'handleless push-to-open fronts', rail: `slim ${hf} rail handles`, bracket: `${hf} bar pulls`,
    thin: `slim ${hf} bar pulls`, knob: `${hf} round knobs`, shell: `${hf} cup pulls`, edge: `${hf} edge pulls`, inset: `${hf} recessed pulls` }[hw.handle];
  if (h) parts.push(h);
  if (find(LIGHTS, dg.light).price) parts.push('warm LED strip under the upper cabinets');
  if (state.tech?.hood && state.tech.hood !== 'none') parts.push({ dome: 'chimney range hood', slanted: 'slanted black glass range hood', built: 'hidden built-in hood' }[state.tech.hood] || 'range hood');
  parts.push('integrated appliances');
  if (I.on) {
    const p = find(PENDANTS, I.pendantStyle);
    parts.push(`kitchen island${I.waterfall ? ' with waterfall stone sides' : ''}${I.seating ? ' and upholstered bar stools' : ''}${I.pendants ? `, ${I.pendants} ${{ black: 'black metal cone', brass: 'brushed brass cone', glass: 'glass globe' }[p.id] || ''} pendant lights above` : ''}`);
  }
  parts.push({ tile: 'light stone tile floor', wood: 'oak plank floor', concrete: 'microcement floor', dark: 'dark stone tile floor', herring: 'oak herringbone parquet',
    checker: 'black-and-white checkerboard marble floor', terrazzo: 'terrazzo floor', oakLight: 'light oak plank floor' }[dg.floor] || 'stone floor');
  return parts.join(', ');
}
const SHOT_EN = {
  establish: 'Slow cinematic dolly-in from the far side of the room toward the kitchen. Wide establishing shot.',
  slider: 'Smooth lateral slider shot moving left to right along the cabinet fronts at waist height, revealing fronts, handles and appliances one by one.',
  detail: 'Close-up detail shot: slow crane down toward the countertop and sink, shallow depth of field, focus on stone texture, faucet and styling.',
  tilt: 'Slow tilt up from the cooktop and countertop to the upper cabinets, the range hood and the under-cabinet lighting.',
  orbit: 'Smooth arc shot orbiting around the kitchen island at eye level, bar stools and pendant lights in the foreground, parallax on the cabinets behind.',
  orbitNo: 'Smooth arc shot slowly orbiting around the kitchen at eye level, parallax between the cabinets and the room.',
  hero: 'Low-angle crane shot rising from floor level to eye level and revealing the whole kitchen. Final hero shot, slow and elegant.',
};
const ROOM_EN = 'The kitchen is fully built-in and custom-made: wall-to-wall, no gaps to the ceiling, side panels and fillers, inside a real lived-in apartment with smooth plastered walls, crown molding, a tall window with linen curtains, wool rug, olive tree in a clay pot, framed art and cozy styling (cookbooks, ceramics, bread board, fresh herbs, bowl of lemons, linen towel).';
const MOOD_EN = { day: 'Soft natural daylight through the window, gentle sun patches and long soft shadows, warm golden-hour tones.', eve: 'Evening atmosphere: warm 2700K under-cabinet glow, lit glass cabinets, pendant lights on, soft pools of light and cozy shadows.' };
const LOOK_EN = 'Luxury furniture commercial, cinematic 24 fps, smooth stabilized gimbal motion, natural motion blur, shallow depth of field, photorealistic, high-end interior magazine look. Keep the exact cabinet layout, sizes, doors and materials from the start frame. No people, no text, no logos. 10 seconds.';
const NEG_EN = 'empty room, sterile showroom, kitchen floating in void, black background, gap above cabinets, empty wall beside the kitchen, warped or bending cabinets, morphing furniture, extra doors, flickering, jitter, fast camera, cartoon, 3D render look, plastic textures, oversaturated, people, text, watermark';
const FTYPE_EN = { wardrobe: 'built-in hinged wardrobe', coupe: 'sliding-door wardrobe', wardrobe3: 'three-door wardrobe with a mirrored door', pencil: 'tall narrow cabinet', buffet: 'sideboard with glass display cabinet on top',
  bookcase: 'open bookcase', library: 'library bookcase with lower cupboards', chest: 'chest of drawers', tallboy: 'tall chest of drawers', night: 'bedside table', sideboard: 'low sideboard credenza',
  tv: 'floating TV console', wallunit: 'wall-mounted cabinet', hall: 'entryway wardrobe with bench, coat hooks and shoe storage', shoes: 'shoe cabinet', vanity: 'floating bathroom vanity with vessel basin',
  bathpen: 'tall bathroom cabinet', mirrorcab: 'mirrored bathroom cabinet',
  'wardrobe-pro': 'floor-to-ceiling bedroom wardrobe with pull-down rail, trouser rack and hidden safe', walkin: 'open walk-in closet system with hanging rails, drawers and shoe shelves',
  'walkin-glass': 'boutique-style walk-in wardrobe with glass doors and lit interior', wisland: 'walk-in closet island with jewellery drawers and stone top',
  'hall-vac': 'entryway wardrobe with a vacuum cleaner cupboard, bench and coat hooks', 'hall-slim': 'slim entryway unit with shoe cabinets, mirror and coat hooks', linen: 'chest of drawers with sock and lingerie organisers',
  bar: 'home bar cabinet with wine cubbies and stemware display', 'bath-laundry': 'tall bathroom cabinet with pull-out laundry basket',
  'laundry-col': 'laundry room tall units with stacked washer and dryer, ironing board drawer and utility cupboard', 'laundry-sink': 'laundry room base unit with utility sink, recycling bins and laundry basket',
  utility: 'utility cupboard with vacuum storage and wire baskets' };
function dsEN(f) {
  const hf = { black: 'matte black', inox: 'brushed steel', chrome: 'chrome', gold: 'brushed gold', brass: 'brushed brass', bronze: 'bronze', white: 'white' }[f.handleFinish] || '';
  if (kindOf(f) === 'door') {
    const leaf = { swing: 'hinged interior door', double: 'double interior doors', slide: 'barn-style sliding door on a concealed track', pocket: 'pocket sliding door disappearing into the wall', hidden: 'flush invisible door painted like the wall' }[f.dLeaf];
    const gl = { none: '', strip: 'with a vertical frosted glass strip', half: 'with frosted glass upper panel', full: 'with full-height frosted glass', grid: 'with clear glass in a slim black steel grid' }[f.dGlass];
    const st = { flat: 'flat', shaker: 'shaker-panel', lines: 'vertically grooved', slats: 'wood-slat', fluted: 'fluted', arch: 'arched-panel', cane: 'cane-panel' }[f.style] || 'flat';
    return [`${st} ${decorEN(f.facadeDecor)} ${leaf} ${gl}`.replace(/\s+/g, ' ').trim(), `${f.W} mm wide, ${f.H} mm high`, f.dFrame === 'hidden' ? 'frameless flush jamb' : 'slim architraves', `${hf} ${{ lever: 'lever handle on a round rose', minimal: 'minimal lever on a square rose', pull: 'long bar pull', flush: 'flush recessed pull' }[f.dHandle]}`,
      { tile: 'light stone tile floor', wood: 'oak plank floor', concrete: 'microcement floor', dark: 'dark stone tile floor', herring: 'oak herringbone parquet', checker: 'black-and-white checkerboard marble floor', terrazzo: 'terrazzo floor', oakLight: 'light oak plank floor' }[state.design.floor] || 'oak floor'].join(', ');
  }
  const L = stairLayout(f);
  return [`${{ straight: 'straight', L: 'L-shaped quarter-landing', U: 'U-shaped half-landing' }[f.sShape]} staircase, ${L.n} risers, ${f.W} mm wide`, `${decorEN(f.sTread)} 40 mm solid treads`,
    { stringer: `${f.sMetal} steel double stringers`, mono: `single ${f.sMetal} steel mono-stringer`, console: 'floating cantilevered treads anchored into the wall', wood: 'solid wood side stringers' }[f.sFrame],
    f.sRiser === 'closed' ? 'closed white risers' : 'open risers', { glass: 'frameless glass balustrade with wooden handrail', bars: `${f.sMetal} vertical metal balusters`, wood: 'wooden balusters', cable: 'horizontal steel cable railing', none: 'no balustrade' }[f.sRail],
    f.sLed ? 'warm LED step lights' : '', 'double-height hall with a mezzanine'].filter(Boolean).join(', ');
}
function furnEN() {
  const f = state.furn;
  if (kindOf(f) !== 'cabinet') return dsEN(f);
  const style = { fluted: 'fluted (reeded)', shaker: 'shaker', flat: 'flat slab', slats: 'vertical wood-slat', cane: 'Vienna cane (rattan) panel', lines: 'vertically grooved', arch: 'arched-panel', vent: 'open-slatted ventilated', louver: 'louvered' }[f.style] || 'flat';
  const fin = { matte: 'matte', soft: 'soft-touch matte', gloss: 'high-gloss' }[f.finishF] || 'matte';
  const parts = [`${FTYPE_EN[f.type] || 'cabinet'}, ${f.W} mm wide and ${f.H} mm high`, `${fin} ${decorEN(f.facadeDecor)} ${style} fronts`, `${decorEN(f.bodyDecor)} carcass`];
  if (f.doors === 'sliding') parts.push({ mirror: 'full-height mirrored sliding doors', combo: 'sliding doors alternating mirror and solid panels', glass: 'tinted glass sliding doors', grid: 'sliding doors with three-panel inserts' }[f.slide] || 'solid sliding doors with slim black aluminium frames');
  const top = { oak: 'solid oak top', walnut: 'walnut veneer top', stone: 'white solid-surface top', marble: 'white marble-look quartz top', concrete: 'microcement top', facade: 'top matching the fronts' }[f.top];
  if (top) parts.push(top);
  parts.push({ plinth: 'recessed plinth', cone: 'tapered solid-oak legs', hairpin: 'black hairpin legs', square: 'slim black metal legs', brass: 'thin brushed brass legs', frame: 'black steel frame base', hung: 'wall-mounted, floating above the floor' }[f.base]);
  const hf = { black: 'matte black', inox: 'brushed steel', chrome: 'chrome', gold: 'brushed gold', brass: 'brushed brass', bronze: 'bronze', white: 'white' }[f.handleFinish] || '';
  const h = { gola: 'handleless', 'het-push': 'handleless push-to-open fronts', 'blum-tip': 'handleless push-to-open fronts', rail: `slim ${hf} rail handles`, bracket: `${hf} bar pulls`,
    thin: `slim ${hf} bar pulls`, knob: `${hf} round knobs`, shell: `${hf} cup pulls`, edge: `${hf} edge pulls`, inset: `${hf} recessed pulls` }[f.handle];
  if (h && f.doors !== 'sliding') parts.push(h);
  if (f.led) parts.push('warm LED lighting inside the open shelves');
  if (f.niche !== 'same') parts.push(`open niches backed in ${decorEN(f.niche)}`);
  parts.push({ tile: 'light stone tile floor', wood: 'oak plank floor', concrete: 'microcement floor', dark: 'dark stone tile floor', herring: 'oak herringbone parquet',
    checker: 'black-and-white checkerboard marble floor', terrazzo: 'terrazzo floor', oakLight: 'light oak plank floor' }[state.design.floor] || 'oak floor');
  return parts.join(', ');
}
const FSHOT_EN = {
  establish: 'Slow cinematic dolly-in from the far side of the room toward the furniture piece. Wide establishing shot.',
  slider: 'Smooth lateral slider shot along the fronts at waist height, revealing doors, drawers, handles and open shelves one by one.',
  detail: 'Close-up detail shot: slow push-in to the fronts, shallow depth of field, focus on the facade texture, edges and hardware.',
  tilt: 'Slow tilt up along the furniture from the base or legs to the top, showing proportions and styling.',
  orbit: 'Smooth arc shot slowly orbiting around the furniture at eye level, parallax between the furniture and the room.',
  orbitNo: 'Smooth arc shot slowly orbiting around the furniture at eye level, parallax between the furniture and the room.',
  hero: 'Low-angle crane shot rising from floor level to eye level and revealing the whole piece in the room. Final hero shot, slow and elegant.',
};
const FROOM_EN = 'Custom-made furniture styled inside a real lived-in apartment with smooth plastered walls, crown molding, a tall window with linen curtains, wool rug, a plant in a clay pot, framed art, books and ceramics.';
function shotPrompt(sh) {
  if (isFurn()) return `${FSHOT_EN[sh.id]} Furniture: ${furnEN()}. ${FROOM_EN} ${ui.evening ? MOOD_EN.eve.replace('under-cabinet glow, lit glass cabinets, pendant lights on', 'shelf lighting glow, table lamp on') : MOOD_EN.day} ${LOOK_EN.replace('cabinet layout', 'furniture layout')}`;
  const cam = sh.id === 'orbit' && !state.island.on ? SHOT_EN.orbitNo : SHOT_EN[sh.id];
  return `${cam} Kitchen: ${kitchenEN()}. ${ROOM_EN} ${ui.evening ? MOOD_EN.eve : MOOD_EN.day} ${LOOK_EN}`;
}
const anim = { busy: '', shot: 0, p: 0, ac: null, video: null, frames: [] };
const tc = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function animHtml() {
  const shots = scene?.animaticShots() || [];
  if (!shots.length) return '';
  const fr = anim.frames;
  return `<div class="st-anim">
    <label class="lbl">Аниматик · ${shots.length} планов по 10 секунд</label>
    <p class="hint">Камера сама проедет по ${isFurn() ? 'интерьеру вокруг мебели' : 'кухне'}, как на дорогой съёмке. Запишите видео-черновик, сохраните кадры начала и конца каждого плана и оживите их в видеонейросети (Kling, Runway, Veo) с промптом этого плана.</p>
    ${anim.busy ? `<div class="st-prog a-prog"><i style="width:${Math.round(anim.p * 100)}%"></i><span>${esc(anim.busy)}</span></div><button class="btn soft block" data-st="astop">Остановить</button>`
      : `<div class="row"><button class="btn soft" data-st="aplay">▶ Просмотр</button><button class="btn primary" data-st="arec">● Записать видео</button></div>
         <button class="btn soft block" data-st="aframes">Кадры для нейросети (${shots.length * 2} шт.)</button>`}
    ${anim.video ? `<video class="st-video" src="${anim.video.url}" controls playsinline></video><button class="btn primary block" data-st="asave">Сохранить видео</button>` : ''}
    <ol class="shots">${shots.map((sh, i) => `<li>
      <div class="sh-h"><b>${i + 1}. ${esc(sh.title)}</b><span>${tc(i * 10)}–${tc(i * 10 + 10)}</span></div>
      <p>${esc(sh.note)}</p>
      ${fr[i] ? `<div class="sh-fr">${['s', 'e'].map(k => fr[i][k] ? `<button data-st="fsave" data-v="${i}:${k}"><img src="${fr[i][k].url}" alt="${k === 's' ? 'Начало' : 'Конец'} плана ${i + 1}"><span>${k === 's' ? 'Начало' : 'Конец'} · сохранить</span></button>` : '').join('')}</div>` : ''}
      <details><summary>Промпт для видео</summary><pre>${esc(shotPrompt(sh))}</pre></details>
      <button class="btn soft" data-st="copy" data-v="${i}">Копировать промпт</button>
    </li>`).join('')}</ol>
    <details class="neg"><summary>Негативный промпт (для всех планов)</summary><pre>${esc(NEG_EN)}</pre></details>
  </div>`;
}
function animBar() {
  const i = $('#studio .a-prog i'), t = $('#studio .a-prog span');
  if (i) i.style.width = `${Math.round(anim.p * 100)}%`;
  if (t) t.textContent = anim.busy;
}
async function animRun(kind) {
  if (anim.busy || studio.busy || !scene) return;
  const shots = scene.animaticShots();
  if (!shots.length) return;
  const f = RFMT.find(x => x[0] === studio.fmt), k = 1280 / Math.max(f[1], f[2]);
  const w = Math.round((f[1] * k) / 2) * 2, h = Math.round((f[2] * k) / 2) * 2;
  anim.ac = new AbortController();
  anim.busy = 'Готовлю…'; anim.p = 0;
  renderStudio();
  try {
    if (kind === 'frames') {
      const q = RQ.find(x => x.id === studio.q), kk = q.long / Math.max(f[1], f[2]);
      for (const x of anim.frames) for (const v of Object.values(x || {})) URL.revokeObjectURL(v.url);
      anim.frames = [];
      let n = 0;
      for (let i = 0; i < shots.length; i++) {
        anim.frames[i] = {};
        for (const [key, t] of [['s', 0], ['e', 1]]) {
          anim.busy = `Кадр ${++n} из ${shots.length * 2} · ${shots[i].title}`; animBar();
          scene.shotView(shots[i], t);
          const res = await scene.render({ w: Math.round(f[1] * kk), h: Math.round(f[2] * kk), style: 'photo', room: true, samples: q.samples, signal: anim.ac.signal,
            onProgress: p => { anim.p = (n - 1 + p) / (shots.length * 2); animBar(); } });
          anim.frames[i][key] = { blob: res.blob, url: URL.createObjectURL(res.blob) };
        }
      }
      haptic('medium');
    } else {
      const rec = kind === 'rec';
      const blob = await scene.playAnimatic(shots, { record: rec, w, h, signal: anim.ac.signal,
        onProgress: (i, p) => { anim.p = p; const t = `${rec ? 'Запись' : 'Просмотр'} · ${i + 1}/${shots.length} · ${shots[i].title}`; if (t !== anim.busy) anim.busy = t; animBar(); } });
      if (blob) {
        if (anim.video) URL.revokeObjectURL(anim.video.url);
        anim.video = { blob, url: URL.createObjectURL(blob), ext: blob.type.includes('mp4') ? 'mp4' : 'webm' };
        haptic('medium');
      }
    }
  } catch (err) {
    if (err?.name !== 'AbortError') { console.error(err); toast(err?.message === 'norecord' ? 'Это устройство не умеет записывать видео — используйте «Кадры для нейросети»' : 'Не получилось — попробуйте ещё раз'); }
  } finally {
    anim.busy = ''; anim.ac = null;
    scene.setFov(studio.fov);
    if (studio.view !== 'now') { scene.setView(studio.view, f[1] / f[2]); }
    if (!$('#studio').hidden) renderStudio();
  }
}

function renderStudio() {
  const el = $('#studio');
  const g = studio.gallery, cur = g[studio.cur];
  el.innerHTML = `<div class="st-h"><b>Студия рендера</b><button class="ic" data-st="close" aria-label="Закрыть">✕</button></div>
    <div class="st-body">
      ${cur ? `<figure class="st-res"><img src="${cur.url}" alt="Рендер кухни"><figcaption>${cur.w}×${cur.h} · ${esc(RSTYLES.find(x => x.id === cur.style).name)} · ${cur.samples} проходов</figcaption>
        <div class="row"><button class="btn primary" data-st="save">Сохранить JPG</button><button class="btn soft" data-st="del">Убрать</button></div></figure>
        ${g.length > 1 ? `<div class="st-gal">${g.map((r, i) => `<button class="${i === studio.cur ? 'on' : ''}" data-st="pick" data-v="${i}"><img src="${r.url}" alt="Рендер ${i + 1}"></button>`).join('')}</div>` : ''}` : ''}
      <label class="lbl">Стиль</label>
      <div class="st-styles">${RSTYLES.map(x => `<button class="${studio.style === x.id ? 'on' : ''} s-${x.id}" data-st="style" data-v="${x.id}"><b>${x.name}</b><span>${x.note}</span></button>`).join('')}</div>
      <label class="lbl">Ракурс</label>${sChips('view', RVIEWS)}
      <p class="hint">«Интерьер» — как снимает дизайнер: из угла комнаты, вертикали ровные. «Как сейчас» снимет вид, который вы покрутили пальцем.</p>
      <label class="lbl">Сцена</label><div class="types"><button class="${studio.room ? 'on' : ''}" data-st="room" data-v="1">Интерьер с окном</button><button class="${studio.room ? '' : 'on'}" data-st="room" data-v="0">Только ${isFurn() ? 'мебель' : 'кухня'}</button></div>
      <label class="lbl">Объектив</label>${sChips('fov', [[38, 'Обычный'], [52, 'Широкий'], [65, 'Сверхширокий']])}
      <label class="lbl">Формат</label>${sChips('fmt', RFMT.map(f => [f[0], f[0]]))}
      <label class="lbl">Свет</label><div class="types"><button class="${ui.evening ? '' : 'on'}" data-st="mood" data-v="0">День</button><button class="${ui.evening ? 'on' : ''}" data-st="mood" data-v="1">Вечер с подсветкой</button></div>
      <label class="lbl">Качество</label>${sChips('q', RQ.map(q => [q.id, `${q.name} · ${q.long}px`]))}
      ${studio.busy ? `<div class="st-prog"><i style="width:${Math.round(studio.p * 100)}%"></i><span>Рендер… ${Math.round(studio.p * 100)}%</span></div>
        <button class="btn soft block" data-st="stop">Остановить</button>`
        : `<button class="btn primary block st-go" data-st="go">Сделать рендер</button>`}
      <p class="hint">Рендер считается прямо на устройстве, ничего не отправляется в интернет. «Максимум» на телефоне может занять минуту. Последний рендер попадает в эскиз и в PDF для клиента.</p>
      ${animHtml()}
    </div>`;
}
function openStudio() {
  if (!scene) return toast('3D ещё загружается');
  $('#studio').hidden = false;
  document.body.classList.add('studio-on');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  scene.highlight(null);
  scene.lockView = true;
  scene.setFov(studio.fov);
  if (studio.view !== 'now') { const f = RFMT.find(x => x[0] === studio.fmt); scene.setView(studio.view, f[1] / f[2]); }
  renderStudio();
}
function closeStudio() {
  studio.ac?.abort();
  anim.ac?.abort();
  $('#studio').hidden = true;
  document.body.classList.remove('studio-on');
  if (scene) scene.lockView = false;
  scene?.setFov(38);
  if (studio.view !== 'now') scene?.resetView();
  renderPanel();
}
async function doRender() {
  if (studio.busy || !scene) return;
  const q = RQ.find(x => x.id === studio.q), f = RFMT.find(x => x[0] === studio.fmt);
  const k = q.long / Math.max(f[1], f[2]);
  const w = Math.round(f[1] * k), h = Math.round(f[2] * k);
  studio.busy = true; studio.p = 0; studio.ac = new AbortController();
  renderStudio();
  const bar = () => { const i = $('#studio .st-prog i'), t = $('#studio .st-prog span'); if (i) i.style.width = `${Math.round(studio.p * 100)}%`; if (t) t.textContent = `Рендер… ${Math.round(studio.p * 100)}%`; };
  try {
    const res = await scene.render({ w, h, style: studio.style, room: studio.room, samples: q.samples, signal: studio.ac.signal, onProgress: p => { studio.p = p; bar(); } });
    studio.gallery.unshift({ ...res, url: URL.createObjectURL(res.blob), style: studio.style });
    for (const old of studio.gallery.splice(6)) URL.revokeObjectURL(old.url);
    studio.cur = 0;
    haptic('medium');
  } catch (err) {
    if (err?.name !== 'AbortError') { console.error(err); toast('Не получилось — попробуйте качество пониже'); }
  } finally {
    studio.busy = false; studio.ac = null;
    if (!$('#studio').hidden) renderStudio();
  }
}
$('#studio').addEventListener('click', e => {
  const el = e.target.closest('[data-st]');
  if (!el) return;
  const a = el.dataset.st, v = el.dataset.v;
  if (a === 'close') return closeStudio();
  if (a === 'go') return doRender();
  if (a === 'stop') { studio.ac?.abort(); return; }
  if (a === 'astop') { anim.ac?.abort(); return; }
  if (a === 'copy') {
    const sh = scene?.animaticShots()[Number(v)];
    if (sh) navigator.clipboard?.writeText(shotPrompt(sh)).then(() => toast('Промпт скопирован'), () => toast('Не получилось — выделите текст промпта вручную'));
    return;
  }
  if (studio.busy || anim.busy) return;
  if (a === 'aplay' || a === 'arec' || a === 'aframes') { haptic(); animRun(a === 'aplay' ? 'play' : a === 'arec' ? 'rec' : 'frames'); return; }
  if (a === 'asave') { if (anim.video) download(`${fileName()}-animatic.${anim.video.ext}`, anim.video.blob); return; }
  if (a === 'fsave') { const [i, k] = v.split(':'), fr = anim.frames[Number(i)]?.[k]; if (fr) download(`${fileName()}-plan${Number(i) + 1}-${k === 's' ? 'start' : 'end'}.jpg`, fr.blob); return; }
  if (a === 'save') { const r = studio.gallery[studio.cur]; if (r) download(`${fileName()}-render-${r.style}.jpg`, r.blob); return; }
  if (a === 'del') { const [r] = studio.gallery.splice(studio.cur, 1); if (r) URL.revokeObjectURL(r.url); studio.cur = 0; }
  if (a === 'pick') studio.cur = Number(v);
  if (a === 'style') studio.style = v;
  if (a === 'room') studio.room = v === '1';
  if (a === 'view') { studio.view = v; if (v === 'room' && studio.fov === 38) { studio.fov = 52; scene.setFov(52); } if (v !== 'now') { const f = RFMT.find(x => x[0] === studio.fmt); scene.setView(v, f[1] / f[2]); } }
  if (a === 'fov') { studio.fov = Number(v); scene.setFov(studio.fov); if (studio.view !== 'now') { const f = RFMT.find(x => x[0] === studio.fmt); scene.setView(studio.view, f[1] / f[2]); } }
  if (a === 'fmt') studio.fmt = v;
  if (a === 'q') studio.q = v;
  if (a === 'mood') { ui.evening = v === '1'; scene.setMood(ui.evening); $('#btnMood').classList.toggle('on', ui.evening); }
  haptic();
  renderStudio();
});
$('#btnPhoto').addEventListener('click', () => { haptic(); openStudio(); });
$('#btnDims').addEventListener('click', e => {
  ui.dims = !ui.dims;
  scene?.setDims(ui.dims);
  e.currentTarget.classList.toggle('on', ui.dims);
  haptic();
});
$('#btnCollapse').addEventListener('click', () => {
  $('#viewer').classList.toggle('collapsed');
  haptic();
});

// Окно подтверждения внутри страницы (системные confirm/prompt блокируются в Telegram и превью)
function ask({ title, text = '', ok = 'OK', danger = false, input = null }) {
  const dlg = $('#dlg'), inp = $('#dlgInput');
  $('#dlgTitle').textContent = title;
  $('#dlgText').textContent = text;
  $('#dlgText').hidden = !text;
  inp.hidden = input === null;
  inp.value = input ?? '';
  const okBtn = $('#dlgOk');
  okBtn.textContent = ok;
  okBtn.classList.toggle('danger-fill', danger);
  dlg.hidden = false;
  if (input !== null) setTimeout(() => inp.focus(), 50);
  return new Promise(resolve => {
    const done = v => {
      dlg.hidden = true;
      okBtn.onclick = $('#dlgCancel').onclick = dlg.onclick = inp.onkeydown = null;
      resolve(v);
    };
    okBtn.onclick = () => done(input !== null ? inp.value : true);
    $('#dlgCancel').onclick = () => done(input !== null ? null : false);
    dlg.onclick = e => { if (e.target === dlg) done(input !== null ? null : false); };
    inp.onkeydown = e => { if (e.key === 'Enter') okBtn.onclick(); };
  });
}

async function rename() {
  const name = await ask({ title: 'Название расчёта', ok: 'Сохранить', input: state.name });
  if (name && name.trim()) { state.name = name.trim().replace(/[\u0000-\u001f<>]/g, '').slice(0, 60); save(); renderChrome(); }
}
function newCalc() {
  state = fullDefault(state.product);
  ui.sel = null;
  ui.wall = 'A';
  ui.doors = false;
  scene?.setOpen(false);
  $('#btnDoors').classList.remove('on');
  $('#btnDoors').querySelector('span').textContent = 'Открыть';
  ui.extra = { name: '', qty: 1, price: '' };
  save();
  queueScene();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
$('#projName').addEventListener('click', rename);
const menu = $('#menuBg');
$('#btnMenu').addEventListener('click', () => { menu.hidden = false; haptic(); });
menu.addEventListener('click', async e => {
  const b = e.target.closest('[data-menu]');
  if (!b && e.target !== menu) return;
  menu.hidden = true;
  const a = b?.dataset.menu;
  if (a === 'rename') rename();
  if (a === 'home') { ui.home = true; ui.cat = ''; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  if (a === 'share') share();
  if (a === 'view') scene?.resetView();
  if (a === 'prod') openProd();
  if (a === 'export') exportProject();
  if (a === 'import') $('#fileIn').click();
  if (a === 'new' && await ask({ title: 'Начать новый расчёт?', text: 'Текущий расчёт будет заменён.', ok: 'Начать', danger: true })) newCalc();
  if (a === 'wipe' && await ask({ title: 'Удалить данные?', text: 'Сохранённый расчёт будет удалён с этого устройства.', ok: 'Удалить', danger: true })) {
    try { localStorage.removeItem(STORE); } catch { /* нет хранилища */ }
    state = fullDefault();
    ui.sel = null;
    queueScene();
    render();
    setTimeout(() => { try { localStorage.removeItem(STORE); } catch { /* нет хранилища */ } }, 400);
    toast('Данные удалены с устройства');
  }
});

// ── Telegram ────────────────────────────────────────────────
if (tg) {
  tg.ready();
  tg.expand();
  try {
    const dark = tg.colorScheme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    tg.setHeaderColor(dark ? '#0e1310' : '#eceee9');
    tg.setBackgroundColor(dark ? '#0e1310' : '#eceee9');
    tg.disableVerticalSwipes?.(); // чтобы вращение 3D не сворачивало приложение
  } catch { /* старый клиент */ }
}

render();
