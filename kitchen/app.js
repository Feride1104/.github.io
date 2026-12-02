import {
  CURRENCY, CONTACTS, PRICES, DECORS, BODIES, EDGES, BACKS, FACADES, FINISHES, STYLES, TOPS, APRONS,
  HINGES, RUNNERS, LIFTS, HANDLES, HANDLE_FINISHES, HW_PRESETS, MODULE_TYPES,
  LIGHTS, CORNICES, PLINTH_COLORS, WALL_COLORS, FLOORS, ISLAND_MODES, PENDANTS,
} from './config.js';
import {
  defaultState, autofillAll, autofillWall, normalize, sanitize, price, wallsFor, usableLength, heights,
  minWidth, cornerAllowed, newId, find, LIFT_MAX_H, handleUnitPrice, islandLayout,
} from './model.js';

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

const STEPS = [
  { key: 'layout', title: 'Планировка' },
  { key: 'dims', title: 'Высоты и глубины' },
  { key: 'modules', title: 'Модули по стенам' },
  { key: 'island', title: 'Остров' },
  { key: 'hardware', title: 'Фурнитура' },
  { key: 'finish', title: 'Фасады и верх' },
  { key: 'design', title: 'Дизайн' },
  { key: 'total', title: 'Итог' },
];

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
function toHash(s) {
  return btoa(unescape(encodeURIComponent(JSON.stringify({ ...s, step: 0 })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function load() {
  const shared = fromHash();
  if (shared) {
    if (!launchedInTelegram) history.replaceState(null, '', location.pathname + location.search);
    return sanitize(shared);
  }
  try {
    localStorage.removeItem('kitchen-calc-v1'); // старая версия хранила контакты — удаляем
    const raw = localStorage.getItem(STORE);
    if (raw) return sanitize(JSON.parse(raw));
  } catch { /* нет хранилища */ }
  return defaultState();
}
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* нет хранилища */ } }, 250);
}

let state = load();
const ui = { wall: 'A', sel: null, search: { facade: '', body: '', top: '' }, doors: false, dims: false, consent: false };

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
    <input type="range" data-range="${path}" min="${min}" max="${max}" step="${step}" value="${v}">
  </div>`;
}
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
  straight: '<svg viewBox="0 0 56 56"><rect x="6" y="10" width="44" height="12" rx="3" class="sh" fill="#cdbfae"/><rect x="4" y="6" width="48" height="3" rx="1.5" fill="#2b211b"/></svg>',
  L: '<svg viewBox="0 0 56 56"><path class="sh" fill="#cdbfae" d="M10 10h40v12H22v26H10z"/><path fill="#2b211b" d="M6 6h46v3H9v43H6z"/></svg>',
  U: '<svg viewBox="0 0 56 56"><path class="sh" fill="#cdbfae" d="M10 10h36v38H34V22H22v26H10z"/><path fill="#2b211b" d="M6 6h44v46h-3V9H9v43H6z"/></svg>',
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
  standard: '<svg viewBox="0 0 56 56"><rect x="4" y="4" width="48" height="2" fill="#2b211b"/><rect x="8" y="14" width="40" height="12" rx="2" class="sh" fill="#cdbfae"/><rect x="8" y="36" width="40" height="16" rx="2" fill="#cdbfae"/></svg>',
  ceiling: '<svg viewBox="0 0 56 56"><rect x="4" y="4" width="48" height="2" fill="#2b211b"/><rect x="8" y="6" width="40" height="20" rx="2" class="sh" fill="#cdbfae"/><rect x="8" y="36" width="40" height="16" rx="2" fill="#cdbfae"/></svg>',
  two: '<svg viewBox="0 0 56 56"><rect x="4" y="4" width="48" height="2" fill="#2b211b"/><rect x="8" y="6" width="40" height="7" rx="2" class="sh" fill="#cdbfae"/><rect x="8" y="14" width="40" height="12" rx="2" class="sh" fill="#cdbfae"/><rect x="8" y="36" width="40" height="16" rx="2" fill="#cdbfae"/></svg>',
  none: '<svg viewBox="0 0 56 56"><rect x="4" y="4" width="48" height="2" fill="#2b211b"/><rect x="8" y="36" width="40" height="16" rx="2" class="sh" fill="#cdbfae"/></svg>',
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
  return parts.join(', ');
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
    return `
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
    const list = state.walls[key];
    const usable = usableLength(state, key);
    const used = list.reduce((a, m) => a + m.w, 0);
    const rem = usable - used;
    const scale = Math.max(usable, used);
    let acc = 0;
    const segs = list.map(m => {
      acc += m.w;
      const over = acc > usable;
      return `<button class="seg t-${m.type} ${ui.sel === m.id ? 'on' : ''} ${over ? 'over' : ''}" style="flex:0 0 ${(m.w / scale) * 100}%" data-act="sel" data-id="${m.id}">
        <b>${m.w}</b><span>${MODULE_TYPES[m.type].short}</span></button>`;
    }).join('');

    let status;
    if (rem < 0) status = `<p class="hint warn">Перебор ${-rem} мм — уменьшите или удалите модуль</p>`;
    else if (rem === 0) status = `<p class="hint ok">Стена заполнена ровно: ${used} из ${usable} мм</p>`;
    else if (rem < 300) status = `<p class="hint">Занято ${used} из ${usable} мм · остаток ${rem} мм закроем планкой</p>`;
    else status = `<p class="hint">Занято ${used} из ${usable} мм · свободно ${rem} мм</p>`;

    const idx = list.findIndex(m => m.id === ui.sel);
    const sel = list[idx];
    let editor = `<p class="hint">Нажмите на модуль, чтобы изменить тип или ширину.</p>`;
    if (sel) {
      const types = Object.entries(MODULE_TYPES).filter(([t]) => t !== 'corner' || cornerAllowed(state, key, idx));
      editor = `<label class="lbl">Тип модуля</label>
        <div class="types">${types.map(([t, v]) => `<button class="${t === sel.type ? 'on' : ''}" data-act="type" data-type="${t}">${v.name}</button>`).join('')}</div>
        <label class="lbl">Ширина, мм</label>
        <div class="stepper">
          <button data-act="w" data-d="-50" aria-label="Уже">−</button>
          <input type="number" inputmode="numeric" data-act-input="w" value="${sel.w}" step="50">
          <button data-act="w" data-d="50" aria-label="Шире">+</button>
        </div>
        <div class="row">
          <button class="btn soft small" data-act="move" data-d="-1" ${idx === 0 ? 'disabled' : ''}>← Левее</button>
          <button class="btn soft small" data-act="move" data-d="1" ${idx === list.length - 1 ? 'disabled' : ''}>Правее →</button>
          <button class="btn soft small danger" data-act="del">Удалить</button>
        </div>`;
    }

    return `
      ${walls.length > 1 ? `<div class="tabs">${walls.map(k => `<button class="${k === key ? 'on' : ''}" data-act="wall" data-wall="${k}">Стена ${k} · ${state.lengths[k]}</button>`).join('')}</div>` : ''}
      ${card(`Стена ${key}`, `<div class="wallbar">${segs}</div>${status}<div class="editor">${editor}</div>
        <div class="row">
          <button class="btn ghost small" data-act="add" ${rem < 150 ? 'disabled' : ''}>+ Добавить модуль</button>
          <button class="btn ghost small" data-act="auto">Заполнить заново</button>
        </div>`, `${list.length} модулей, порядок ${key === 'A' ? 'слева направо' : 'от угла'}`)}
      <p class="hint" style="margin:0 4px 14px">Над мойкой, ящиками и дверцами автоматически ставятся верхние шкафы, над плитой — укороченный шкаф и вытяжка.</p>`;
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

  design() {
    const g = state.design;
    const fac = find(FACADES, state.finish.facadeMat);
    return `
      <p class="step-lead">Детали, которые делают кухню дизайнерской. Всё видно на 3D-модели.</p>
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
    const modules = wallsFor(state.layout).map(k => `${k}: ${state.walls[k].length}`).join(', ');
    return `
      <section class="card total-card">
        <div class="card-h"><div class="grow">Стоимость гарнитура</div></div>
        <div class="total-sum">${money(p.total)}</div>
        <p>Предварительный расчёт. Точную цену назовёт менеджер после замера.</p>
      </section>
      ${card('Из чего складывается', `<ul class="lines">
        ${p.items.map(i => `<li><div>${i.name}<small>${esc(i.note)}</small></div><b>${money(i.sum)}</b></li>`).join('')}
        <li class="sum"><div>Гарнитур</div><b>${money(p.goods)}</b></li>
        ${p.services.map(i => `<li><div>${i.name}</div><b>${money(i.sum)}</b></li>`).join('')}
      </ul>`)}
      ${card('Услуги', toggle('services.assembly', 'Сборка и установка', 'Мастера соберут и выставят по уровню') + toggle('services.delivery', 'Доставка', 'До подъезда, подъём — по договорённости'))}
      ${card('Ваш проект', `<dl class="kv">
        <dt>Форма</dt><dd>${{ straight: 'Прямая', L: 'Угловая', U: 'П-образная' }[state.layout]}, ${wallsFor(state.layout).map(k => state.lengths[k]).join(' × ')} мм</dd>
        <dt>Модули</dt><dd>${modules}</dd>
        <dt>Верх</dt><dd>${!state.dims.uppers ? 'без верхних шкафов' : { standard: 'стандартные шкафы', ceiling: `до потолка ${state.dims.ceiling} мм`, two: `два ряда до потолка ${state.dims.ceiling} мм` }[state.dims.upperMode]}</dd>
        <dt>Фасады</dt><dd>${facadeText()}</dd>
        <dt>Корпус</dt><dd>${bodyText()}</dd>
        <dt>Столешница</dt><dd>${find(TOPS, f.topMat).name}, ${dn(f.topDecor)}</dd>
        <dt>Петли</dt><dd>${hwName(HINGES, 'hinge')}</dd>
        <dt>Ящики</dt><dd>${hwName(RUNNERS, 'runner')}</dd>
        ${state.dims.uppers ? `<dt>Подъёмники</dt><dd>${hwName(LIFTS, 'lift')}</dd>` : ''}
        <dt>Ручки</dt><dd>${handleText()}</dd>
        <dt>Высота</dt><dd>${KMODES.find(k => k.id === kmode()).name}, потолок ${state.dims.ceiling} мм</dd>
        ${state.island.on ? `<dt>Остров</dt><dd>${islandText()}</dd>` : ''}
        ${designText() ? `<dt>Дизайн</dt><dd>${designText()}</dd>` : ''}
      </dl>`)}
      ${contactCard()}`;
  },
};

// ── отрисовка ───────────────────────────────────────────────
function renderChrome() {
  const i = state.step;
  $('#projName').textContent = state.name;
  $('#subtitle').textContent = `Кухонный гарнитур · шаг ${i + 1} из ${STEPS.length}`;
  $('#chips').innerHTML = STEPS.map((s, k) => `
    <button class="chip ${k < i ? 'done' : ''} ${k === i ? 'cur' : ''}" data-step="${k}">
      <i>${k < i ? '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : k + 1}</i>${s.title}</button>`).join('');
  const cur = $('#chips .cur');
  cur?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  $('#prev').textContent = i === 0 ? 'Сброс' : 'Назад';
  $('#next').textContent = i === STEPS.length - 1 ? (canSendToBot ? 'Отправить' : 'Связаться') : 'Далее';
  if (tg?.BackButton) i > 0 ? tg.BackButton.show() : tg.BackButton.hide();
  updatePrice();
}
function updatePrice() {
  $('#price').textContent = money(price(state).total);
}
function renderPanel() {
  const step = STEPS[state.step];
  $('#panel').innerHTML = `<h2 class="step-title">${step.title}</h2>${RENDER[step.key]()}`;
}
function render() { renderChrome(); renderPanel(); }

function goto(i) {
  state.step = Math.max(0, Math.min(STEPS.length - 1, i));
  save();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Любое изменение данных
function changed({ panel = true, refill = false } = {}) {
  if (refill && !state.modulesTouched) autofillAll(state);
  normalize(state);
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

// ── модули ──────────────────────────────────────────────────
function moduleAction(act, el) {
  const key = ui.wall;
  const list = state.walls[key];
  const idx = list.findIndex(m => m.id === ui.sel);
  const sel = list[idx];
  const clampW = (m, w) => Math.max(minWidth(state, m.type), Math.min(MODULE_TYPES[m.type].max, Math.round(w / 10) * 10));
  switch (act) {
    case 'wall': ui.wall = el.dataset.wall; ui.sel = null; renderPanel(); return;
    case 'sel': ui.sel = ui.sel === el.dataset.id ? null : el.dataset.id; haptic(); renderPanel(); return;
    case 'type': sel.type = el.dataset.type; sel.w = clampW(sel, sel.w); break;
    case 'w': sel.w = clampW(sel, sel.w + Number(el.dataset.d)); break;
    case 'move': {
      const j = idx + Number(el.dataset.d);
      [list[idx], list[j]] = [list[j], list[idx]];
      break;
    }
    case 'del': list.splice(idx, 1); ui.sel = null; break;
    case 'add': {
      const rem = usableLength(state, key) - list.reduce((a, m) => a + m.w, 0);
      const m = { id: newId(), type: 'doors', w: 0 };
      m.w = Math.max(300, Math.min(600, Math.floor(rem / 50) * 50));
      list.push(m);
      ui.sel = m.id;
      break;
    }
    case 'auto': autofillWall(state, key); ui.sel = null; break;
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
    ...(state.island.on ? [`Остров: ${islandText()}`] : []),
    ...(designText() ? [`Дизайн: ${designText()}`] : []),
    `Итого: ${money(p.total)}`,
  ].join('\n');
}
function payload() {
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

// ── события ─────────────────────────────────────────────────
const panel = $('#panel');

panel.addEventListener('click', e => {
  const el = e.target.closest('[data-set],[data-act]');
  if (!el || el.disabled) return;
  if (el.dataset.set) {
    const path = el.dataset.set;
    const NUMERIC = ['island.pendants', 'hw.handleSize'];
    setPath(state, path, NUMERIC.includes(path) ? Number(el.dataset.value) : el.dataset.value);
    if (path === 'layout') { state.modulesTouched = false; ui.sel = null; }
    haptic();
    changed({ refill: path === 'layout' });
    return;
  }
  const act = el.dataset.act;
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
  if (act === 'preset') {
    Object.assign(state.hw, HW_PRESETS.find(p => p.id === el.dataset.preset).hw);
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
    changed({ panel: false, refill: path.startsWith('lengths') || path === 'dims.depth' });
  } else if (el.dataset.search) {
    const key = el.dataset.search;
    ui.search[key] = el.value;
    const grid = panel.querySelector(`[data-swatches="${key}"]`);
    const mats = { facade: [FACADES, 'finish.facadeMat'], body: [BODIES, 'finish.bodyMat'], top: [TOPS, 'finish.topMat'] }[key];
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
    const sel = state.walls[ui.wall].find(m => m.id === ui.sel);
    if (!sel) return;
    sel.w = Math.max(minWidth(state, sel.type), Math.min(MODULE_TYPES[sel.type].max, Math.round((Number(el.value) || 0) / 10) * 10));
    state.modulesTouched = true;
    changed();
  }
});

$('#chips').addEventListener('click', e => {
  const el = e.target.closest('[data-step]');
  if (el) { haptic(); goto(Number(el.dataset.step)); }
});
$('#next').addEventListener('click', () => {
  haptic('medium');
  if (state.step === STEPS.length - 1) send();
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
  if (state.step > 0) goto(state.step - 1);
  else if (inTelegram) tg.close();
});
tg?.BackButton?.onClick(() => goto(state.step - 1));

$('#btnDoors').addEventListener('click', e => {
  ui.doors = !ui.doors;
  scene?.setOpen(ui.doors);
  e.currentTarget.classList.toggle('on', ui.doors);
  e.currentTarget.textContent = ui.doors ? 'Закрыть двери' : 'Открыть двери';
  haptic();
});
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
  state = defaultState();
  ui.sel = null;
  ui.wall = 'A';
  ui.doors = false;
  scene?.setOpen(false);
  $('#btnDoors').classList.remove('on');
  $('#btnDoors').textContent = 'Открыть двери';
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
  if (a === 'share') share();
  if (a === 'view') scene?.resetView();
  if (a === 'new' && await ask({ title: 'Начать новый расчёт?', text: 'Текущий расчёт будет заменён.', ok: 'Начать', danger: true })) newCalc();
  if (a === 'wipe' && await ask({ title: 'Удалить данные?', text: 'Сохранённый расчёт будет удалён с этого устройства.', ok: 'Удалить', danger: true })) {
    try { localStorage.removeItem(STORE); } catch { /* нет хранилища */ }
    state = defaultState();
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
    tg.setHeaderColor('#f7f3ee');
    tg.setBackgroundColor('#f7f3ee');
    tg.disableVerticalSwipes?.(); // чтобы вращение 3D не сворачивало приложение
  } catch { /* старый клиент */ }
}

render();
