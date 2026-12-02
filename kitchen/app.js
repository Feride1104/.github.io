import {
  CURRENCY, CONTACTS, PRICES, DECORS, BODIES, EDGES, BACKS, FACADES, FINISHES, STYLES, TOPS, APRONS,
  HINGES, RUNNERS, LIFTS, HANDLES, HW_PRESETS, MODULE_TYPES,
} from './config.js';
import {
  defaultState, autofillAll, autofillWall, normalize, sanitize, price, wallsFor, usableLength, heights,
  minWidth, cornerAllowed, newId, find, LIFT_MAX_H,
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
  { key: 'hardware', title: 'Фурнитура' },
  { key: 'finish', title: 'Фасады и верх' },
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
        state.layout === 'straight' ? '' : 'Стены B и C начинаются от угла — угол занят модулями стены A')}`;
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
        (state.dims.uppers ? `<label class="lbl" style="margin-top:16px">Высота верха</label>
          ${chips('dims.upperMode', [{ id: 'standard', name: 'Стандартные' }, { id: 'ceiling', name: 'До потолка' }, { id: 'two', name: 'Два ряда до потолка' }])}
          <div style="margin-top:16px">${
          (state.dims.upperMode !== 'standard' ? rangeField('Высота потолка', 'dims.ceiling', 2400, 3300, 10) : '') +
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

  hardware() {
    const preset = HW_PRESETS.find(p => Object.entries(p.hw).every(([k, v]) => state.hw[k] === v));
    return `
      <p class="step-lead">Названия — как в каталогах Blum и Hettich. Цены за единицу, количество посчитаем сами.</p>
      ${card('Готовый комплект', `<div class="types">${HW_PRESETS.map(p => `<button class="${preset?.id === p.id ? 'on' : ''}" data-act="preset" data-preset="${p.id}">${p.name}</button>`).join('')}</div>
        <p class="hint">Комплект меняет петли, направляющие и подъёмники. Дальше можно поменять любую позицию.</p>`)}
      ${card('Петли', optionList('hw.hinge', HINGES, true, 'за шт.'), 'С монтажными планками')}
      ${card('Направляющие ящиков', optionList('hw.runner', RUNNERS, true, 'за ящик'))}
      ${card('Подъёмники верхних шкафов', optionList('hw.lift', LIFTS, true, 'за шкаф'), state.dims.uppers ? 'Видно на 3D — нажмите «Открыть двери»' : 'Верхние шкафы отключены')}
      ${card('Ручки и открывание', optionList('hw.handle', HANDLES), 'Видно на 3D-модели')}`;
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
        <dt>Ручки</dt><dd>${hwName(HANDLES, 'handle')}</dd>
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
    `Фурнитура: ${hwName(HINGES, 'hinge')}; ${hwName(RUNNERS, 'runner')}${state.dims.uppers ? '; ' + hwName(LIFTS, 'lift') : ''}; ${hwName(HANDLES, 'handle')}`,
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
    hw: `${hwName(HINGES, 'hinge')}; ${hwName(RUNNERS, 'runner')}${state.dims.uppers ? '; ' + hwName(LIFTS, 'lift') : ''}; ${hwName(HANDLES, 'handle')}`,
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
    setPath(state, path, el.dataset.value);
    if (path === 'layout') { state.modulesTouched = false; ui.sel = null; }
    haptic();
    changed({ refill: path === 'layout' });
    return;
  }
  const act = el.dataset.act;
  if (act === 'send') return send();
  if (act === 'share') return share();
  if (act === 'copy') return copyCalc();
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
$('#prev').addEventListener('click', () => {
  if (state.step > 0) return goto(state.step - 1);
  if (confirm('Сбросить все параметры к начальным?')) newCalc();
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

function rename() {
  const name = prompt('Название расчёта', state.name);
  if (name && name.trim()) { state.name = name.trim().slice(0, 60); save(); renderChrome(); }
}
function newCalc() {
  state = defaultState();
  ui.sel = null;
  save();
  queueScene();
  render();
}
$('#projName').addEventListener('click', rename);
const menu = $('#menuBg');
$('#btnMenu').addEventListener('click', () => { menu.hidden = false; haptic(); });
menu.addEventListener('click', e => {
  const b = e.target.closest('[data-menu]');
  if (!b && e.target !== menu) return;
  menu.hidden = true;
  const a = b?.dataset.menu;
  if (a === 'rename') rename();
  if (a === 'share') share();
  if (a === 'view') scene?.resetView();
  if (a === 'new' && confirm('Начать новый расчёт? Текущий будет заменён.')) newCalc();
  if (a === 'wipe' && confirm('Удалить сохранённый расчёт с этого устройства?')) {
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
