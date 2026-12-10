/* ДентКарта — приложение стоматолога. Все данные хранятся локально на устройстве (IndexedDB). */
'use strict';

// =================== Утилиты ===================
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS1 = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const WDL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const fmtD = s => { if (!s) return ''; const d = parseD(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`; };
const fmtDShort = s => { const d = parseD(s); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`; };
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const money = n => (Math.round(n || 0)).toLocaleString('ru-RU') + ' ' + (S.settings.currency || '₽');
const age = b => { if (!b) return null; const d = parseD(b), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a; };
const ageStr = a => a == null ? '' : `${a} ${a % 10 === 1 && a % 100 !== 11 ? 'год' : [2, 3, 4].includes(a % 10) && ![12, 13, 14].includes(a % 100) ? 'года' : 'лет'}`;
const fio = p => [p.lastName, p.firstName, p.middleName].filter(Boolean).join(' ') || 'Без имени';
const shortName = p => [p.lastName, p.firstName && p.firstName[0] + '.', p.middleName && p.middleName[0] + '.'].filter(Boolean).join(' ');
const initials = p => ((p.lastName || '')[0] || '') + ((p.firstName || '')[0] || '');
const PAL = ['#0FB5A5', '#3E7BFA', '#7A6FF0', '#F08C2E', '#E5484D', '#2EB872', '#D9A520', '#E8659A', '#4BB3FD'];
const colorFor = s => { let h = 0; for (const c of s || '') h = (h * 31 + c.charCodeAt(0)) | 0; return PAL[Math.abs(h) % PAL.length]; };
const digits = s => String(s || '').replace(/\D/g, '');
const waPhone = s => { let d = digits(s); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10) d = '7' + d; return d; };
const sum = (arr, f) => arr.reduce((a, x) => a + (f ? f(x) : x), 0);
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
const hashPin = async s => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dk:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };

// =================== Иконки ===================
const I = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${p}</svg>`;
const IC = {
  cal: I('<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  users: I('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
  wallet: I('<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M16 12h2M2 9h20"/>'),
  more: I('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'),
  grid: I('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  right: I('<path d="M9 18l6-6-6-6"/>'),
  left: I('<path d="M15 18l-6-6 6-6"/>'),
  back: I('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
  phone: I('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  msg: I('<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>'),
  search: I('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
  tooth: I('<path d="M7 3c-2.5 0-4 2-4 4.5 0 2 .8 3.4 1.3 5.4.6 2.6.8 8.1 2.7 8.1 1.6 0 1.5-4.5 3-6 .6-.6 1.4-.6 2 0 1.5 1.5 1.4 6 3 6 1.9 0 2.1-5.5 2.7-8.1.5-2 1.3-3.4 1.3-5.4C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z"/>'),
  edit: I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  trash: I('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'),
  check: I('<path d="M20 6L9 17l-5-5"/>'),
  x: I('<path d="M18 6L6 18M6 6l12 12"/>'),
  clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  alert: I('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
  file: I('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
  image: I('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>'),
  share: I('<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/>'),
  download: I('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
  upload: I('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
  gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  book: I('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M20 17v5H6.5A2.5 2.5 0 0 1 4 19.5"/>'),
  list: I('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  lock: I('<rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  clip: I('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  plan: I('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>'),
  cake: I('<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s1.5-1 4-1 4 2 6 2 4-1 4-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01"/>'),
  copy: I('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  print: I('<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'),
  heart: I('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
};

// =================== Состояние ===================
const S = {
  ready: false, tab: 'schedule', stack: [], date: today(), sheet: null, draft: null,
  patients: [], services: [], appts: [], visits: [], payments: [], plans: [], settings: {},
  q: '', pFilter: 'all', fPeriod: 'month', fAnchor: today(), unlocked: false, pin: '', fileUrls: {},
};
const DEFAULT_SETTINGS = {
  id: 'main', doctor: 'Ильмир Ильдарович', clinic: '', phone: '', address: '', workStart: '09:00', workEnd: '20:00', slot: 30,
  currency: '₽', theme: 'system', pinHash: '',
  reminder: 'Здравствуйте, {имя}! Напоминаем о записи к стоматологу {врач} {дата} в {время}. Если планы изменились — пожалуйста, сообщите.',
};
const APPT_ST = {
  planned: { name: 'Записан', color: '#3E7BFA', bg: 'var(--blueSoft)' },
  confirmed: { name: 'Подтвердил', color: '#0FB5A5', bg: 'var(--accentSoft)' },
  arrived: { name: 'Пришёл', color: '#7A6FF0', bg: 'rgba(122,111,240,.14)' },
  done: { name: 'Завершён', color: '#2EB872', bg: 'var(--okSoft)' },
  noshow: { name: 'Не пришёл', color: '#E5484D', bg: 'var(--dangerSoft)' },
  cancelled: { name: 'Отменён', color: '#9AA4AE', bg: 'var(--bg2)' },
};
const PAY_METHODS = { cash: 'Наличные', card: 'Карта', transfer: 'Перевод', other: 'Другое' };
const PURPOSES = ['Консультация', 'Лечение кариеса', 'Лечение каналов', 'Профгигиена', 'Удаление', 'Имплантация', 'Протезирование', 'Контроль'];

async function loadAll() {
  [S.patients, S.services, S.appts, S.visits, S.payments, S.plans] = await Promise.all(['patients', 'services', 'appointments', 'visits', 'payments', 'plans'].map(s => DB.all(s)));
  S.settings = Object.assign({}, DEFAULT_SETTINGS, await DB.get('settings', 'main') || {});
  if (!S.services.length && !S.settings.seeded) {
    for (const [category, name, price, sets] of DEFAULT_SERVICES) await DB.put('services', { id: DB.uid(), category, name, price, sets: sets || '' });
    S.settings.seeded = true; await DB.put('settings', S.settings);
    S.services = await DB.all('services');
  }
  S.patients.sort((a, b) => fio(a).localeCompare(fio(b), 'ru'));
  applyTheme();
}
const P = id => S.patients.find(p => p.id === id);
const svcById = id => S.services.find(s => s.id === id);
function balance(pid) {
  const charged = sum(S.visits.filter(v => v.patientId === pid), v => v.total || 0);
  const paid = sum(S.payments.filter(x => x.patientId === pid), x => x.amount || 0);
  return { charged, paid, bal: paid - charged };
}
function lastVisit(pid) { const v = S.visits.filter(v => v.patientId === pid).sort((a, b) => b.date.localeCompare(a.date))[0]; return v && v.date; }
function applyTheme() { const t = S.settings.theme; if (t === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); }

// =================== Навигация ===================
function go(view, params = {}) { S.stack.push({ view, params }); S.sheet = null; render(true); window.scrollTo(0, 0); }
function back() { S.stack.pop(); S.draft = null; S.sheet = null; render(); }
function setTab(t) { S.tab = t; S.stack = []; S.sheet = null; S.draft = null; render(); window.scrollTo(0, 0); }
function openSheet(kind, params = {}) { S.sheet = { kind, params }; renderSheet(); }
function closeSheet() { S.sheet = null; renderSheet(); }
let toastT;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hide'), 2200); }

// =================== Рендер ===================
function render(push) {
  if (!S.ready) return;
  if (S.settings.pinHash && !S.unlocked) { $('#app').innerHTML = lockView(); $('#tabbar').innerHTML = ''; return; }
  const top = S.stack[S.stack.length - 1];
  const html = top ? (VIEWS[top.view] || (() => ''))(top.params) : VIEWS[S.tab]();
  $('#app').innerHTML = `<div class="screen ${push ? 'push' : ''}">${html}</div>`;
  $('#tabbar').innerHTML = tabbar();
  renderSheet();
}
function renderSheet() {
  const el = $('#sheet');
  if (!S.sheet) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="overlay" data-a="closeSheet"></div><div class="sheet"><div class="grab"></div>${SHEETS[S.sheet.kind](S.sheet.params)}</div>`;
}
function tabbar() {
  const t = [['schedule', 'Расписание', IC.cal], ['patients', 'Пациенты', IC.users], ['finance', 'Финансы', IC.wallet], ['more', 'Ещё', IC.grid]];
  return `<nav>${t.map(([id, n, ic]) => `<button class="${S.tab === id && !S.stack.length ? 'on' : S.tab === id ? 'on' : ''}" data-a="tab" data-v="${id}">${ic}<span>${n}</span></button>`).join('')}</nav>`;
}
const header = (title, opts = {}) => `<div class="top">${opts.noBack ? '' : `<button class="iconbtn" data-a="back" aria-label="Назад">${IC.back}</button>`}<h2>${esc(title)}</h2>${opts.right || '<span style="width:40px"></span>'}</div>`;
const avatar = (p, size = 44) => `<div class="avatar" style="background:${colorFor(fio(p))};width:${size}px;height:${size}px;font-size:${size * .36}px">${esc(initials(p).toUpperCase())}</div>`;
const empty = (icon, text) => `<div class="empty">${icon}<div>${text}</div></div>`;

// =================== Экраны ===================
const VIEWS = {};

// ---------- Расписание ----------
VIEWS.schedule = () => {
  const d = S.date, dd = parseD(d);
  const monday = addDays(d, -((dd.getDay() + 6) % 7));
  const days = [...Array(7)].map((_, i) => addDays(monday, i));
  const dayAppts = S.appts.filter(a => a.date === d).sort((a, b) => a.start.localeCompare(b.start));
  const active = dayAppts.filter(a => a.status !== 'cancelled');
  const paidToday = sum(S.payments.filter(x => x.date === d), x => x.amount);
  const ws = toMin(S.settings.workStart || '09:00'), we = toMin(S.settings.workEnd || '20:00');
  const minS = Math.min(ws, ...dayAppts.map(a => toMin(a.start))), maxE = Math.max(we, ...dayAppts.map(a => toMin(a.start) + (+a.duration || 30)));
  const start = Math.floor(minS / 60) * 60, end = Math.ceil(maxE / 60) * 60, H = 54;
  const slots = []; for (let m = start; m < end; m += 60) slots.push(m);
  const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
  const isToday = d === today();
  const greet = now.getHours() < 12 ? 'Доброе утро' : now.getHours() < 18 ? 'Добрый день' : 'Добрый вечер';
  return `
  <div class="top"><div class="grow"><div class="sub">${greet}, ${esc((S.settings.doctor || '').split(' ')[0])}</div><h1 style="font-size:24px">${isToday ? 'Сегодня' : WDL[dd.getDay()][0].toUpperCase() + WDL[dd.getDay()].slice(1)}, ${dd.getDate()} ${MONTHS[dd.getMonth()]}</h1></div>
    <button class="iconbtn" data-a="today" aria-label="Сегодня">${IC.cal}</button></div>
  <div class="row between mb8"><button class="iconbtn ghost" data-a="week" data-v="-7">${IC.left}</button><b>${MONTHS1[parseD(monday).getMonth()]} ${parseD(monday).getFullYear()}</b><button class="iconbtn ghost" data-a="week" data-v="7">${IC.right}</button></div>
  <div class="week">${days.map(x => { const xd = parseD(x), has = S.appts.some(a => a.date === x && a.status !== 'cancelled'); return `<button class="day ${x === d ? 'on' : ''} ${x === today() ? 'today' : ''}" data-a="pickDay" data-v="${x}"><div class="dw">${WD[xd.getDay()]}</div><div class="dn">${xd.getDate()}</div>${has ? '<i class="dot"></i>' : ''}</button>`; }).join('')}</div>
  <div class="stats mb8">
    <div class="stat"><div class="v">${active.length}</div><div class="l">${plural(active.length, 'запись', 'записи', 'записей')} на день</div></div>
    <div class="stat"><div class="v">${money(paidToday)}</div><div class="l">получено за день</div></div>
  </div>
  <div class="timeline" style="margin-top:12px">
    ${slots.map(m => `<div class="slot"><div class="h">${fromMin(m)}</div><button class="z" data-a="newAppt" data-v="${fromMin(m)}" aria-label="Записать на ${fromMin(m)}"></button></div>`).join('')}
    ${isToday && nowM >= start && nowM <= end ? `<div class="nowline" style="top:${6 + (nowM - start) / 60 * H}px"></div>` : ''}
    ${dayAppts.map(a => { const p = P(a.patientId) || {}; const st = APPT_ST[a.status] || APPT_ST.planned; const top = 6 + (toMin(a.start) - start) / 60 * H, h = Math.max(30, (+a.duration || 30) / 60 * H - 3);
      return `<button class="appt" style="top:${top}px;height:${h}px;background:${st.bg};border-color:${st.color};${a.status === 'cancelled' ? 'opacity:.55;text-decoration:line-through' : ''}" data-a="apptSheet" data-v="${a.id}">
        <div class="t">${a.start} · ${esc(p.id ? shortName(p) : 'Пациент')}</div>${h > 40 ? `<div class="s">${esc(a.purpose || '')}${a.purpose ? ' · ' : ''}${st.name}</div>` : ''}</button>`; }).join('')}
  </div>
  <button class="fab" data-a="newAppt" aria-label="Новая запись">${IC.plus}</button>`;
};

// ---------- Пациенты ----------
VIEWS.patients = () => `
  <div class="top"><h1>Пациенты</h1><button class="iconbtn" data-a="newPatient" aria-label="Новый пациент">${IC.plus}</button></div>
  <div class="search mb8">${IC.search}<input class="inp" type="search" placeholder="Поиск по ФИО или телефону" value="${esc(S.q)}" data-input="q"></div>
  <div class="chips">${[['all', 'Все'], ['debt', 'Должники'], ['bday', 'Дни рождения'], ['recent', 'Недавние'], ['kids', 'Дети']].map(([v, n]) => `<button class="chip ${S.pFilter === v ? 'on' : ''}" data-a="pFilter" data-v="${v}">${n}</button>`).join('')}</div>
  <div id="plist" class="mt8">${patientList()}</div>
  <button class="fab" data-a="newPatient" aria-label="Новый пациент">${IC.plus}</button>`;
function patientList() {
  const q = S.q.trim().toLowerCase(), qd = digits(q);
  let list = S.patients.filter(p => !q || fio(p).toLowerCase().includes(q) || (qd.length >= 3 && digits(p.phone).includes(qd)));
  const m = new Date().getMonth() + 1;
  if (S.pFilter === 'debt') list = list.filter(p => balance(p.id).bal < 0);
  if (S.pFilter === 'bday') list = list.filter(p => p.birth && +p.birth.split('-')[1] === m).sort((a, b) => a.birth.slice(8).localeCompare(b.birth.slice(8)));
  if (S.pFilter === 'kids') list = list.filter(p => age(p.birth) != null && age(p.birth) < 18);
  if (S.pFilter === 'recent') list = list.map(p => [p, lastVisit(p.id) || p.createdAt || '']).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 30).map(x => x[0]);
  if (!list.length) return empty(IC.users, S.patients.length ? 'Никого не нашлось' : 'Пока нет пациентов.<br>Нажмите «+», чтобы добавить первого.');
  return `<div class="list">${list.map(p => { const b = balance(p.id).bal, lv = lastVisit(p.id), a = age(p.birth);
    return `<button class="item" data-a="openPatient" data-v="${p.id}">${avatar(p)}<div class="grow"><div class="t">${esc(fio(p))}</div><div class="s">${[a != null ? ageStr(a) : '', p.phone, lv ? 'был(а) ' + fmtDShort(lv) : ''].filter(Boolean).map(esc).join(' · ')}</div></div>${b < 0 ? `<span class="badge b-red">${money(b)}</span>` : (p.allergies ? `<span class="badge b-warn">${IC.alert.replace('<svg', '<svg width="12" height="12"')}</span>` : '')}<span class="chev">${IC.right}</span></button>`; }).join('')}</div>
    <div class="small muted" style="text-align:center;margin-top:10px">${list.length} ${plural(list.length, 'пациент', 'пациента', 'пациентов')}</div>`;
}

// ---------- Карта пациента ----------
VIEWS.patient = ({ id, tab = 'chart' }) => {
  const p = P(id); if (!p) return header('Пациент') + empty(IC.users, 'Пациент не найден');
  const a = age(p.birth), b = balance(id);
  const tabs = [['chart', 'Формула'], ['visits', 'Приёмы'], ['plans', 'Планы'], ['money', 'Оплаты'], ['files', 'Снимки'], ['info', 'Анкета']];
  const warn = [p.allergies && `Аллергия: ${p.allergies}`, p.chronic && `Заболевания: ${p.chronic}`, p.pregnant && 'Беременность'].filter(Boolean);
  return header('', { right: `<button class="iconbtn" data-a="editPatient" data-v="${id}" aria-label="Редактировать">${IC.edit}</button>` }) + `
  <div class="row" style="margin-top:-6px">${avatar(p, 60)}<div class="grow"><div style="font-size:21px;font-weight:800;line-height:1.2">${esc(fio(p))}</div>
    <div class="sub">${[a != null ? ageStr(a) : '', p.birth ? 'д.р. ' + fmtDShort(p.birth) : ''].filter(Boolean).join(' · ')}</div></div></div>
  <div class="row wrap mt8">${b.bal < 0 ? `<span class="badge b-red">Долг ${money(-b.bal)}</span>` : b.bal > 0 ? `<span class="badge b-ok">Аванс ${money(b.bal)}</span>` : '<span class="badge b-gray">Без долгов</span>'}
    <span class="badge b-acc">${S.visits.filter(v => v.patientId === id).length} ${plural(S.visits.filter(v => v.patientId === id).length, 'приём', 'приёма', 'приёмов')}</span></div>
  ${warn.length ? `<div class="alert mt">${IC.alert}<div>${warn.map(esc).join('<br>')}</div></div>` : ''}
  <div class="qa mt">
    <button data-a="call" data-v="${esc(p.phone || '')}">${IC.phone}Позвонить</button>
    <button data-a="wa" data-v="${id}">${IC.msg}WhatsApp</button>
    <button data-a="newAppt" data-p="${id}">${IC.cal}Записать</button>
    <button data-a="newVisit" data-p="${id}">${IC.clip}Приём</button>
  </div>
  <div class="tabs mt">${tabs.map(([t, n]) => `<button class="${tab === t ? 'on' : ''}" data-a="ptab" data-v="${t}">${n}</button>`).join('')}</div>
  ${PTABS[tab](p)}`;
};
const PTABS = {};

// --- зубная формула
function toothSVG(n, st) {
  const ti = toothInfo(n), s = st || {}, codes = s.statuses || [];
  const main = codes.map(c => STATUS_BY_ID[c]).filter(Boolean)[0];
  const missing = codes.includes('O'), root = codes.includes('R'), implant = codes.includes('IM'), crown = codes.includes('K') || codes.includes('B');
  const shapes = {
    incisor: ['M10 4 Q20 0 30 4 L32 24 Q20 28 8 24 Z', 'M11 24 Q20 27 29 24 L23 56 Q20 59 17 56 Z'],
    canine: ['M10 9 L20 0 L30 9 L31 24 Q20 28 9 24 Z', 'M11 24 Q20 27 29 24 L22 58 Q20 60 18 58 Z'],
    premolar: ['M6 9 Q13 0 20 6 Q27 0 34 9 L33 24 Q20 28 7 24 Z', 'M10 24 Q20 27 30 24 L24 56 Q20 59 16 56 Z'],
    molar: ['M3 9 Q8 1 14 6 Q20 0 26 6 Q32 1 37 9 L36 24 Q20 29 4 24 Z', 'M6 24 L10 52 Q12 56 14 52 L18 27 L22 27 L26 52 Q28 56 30 52 L34 24 Q20 29 6 24 Z'],
  }[ti.type];
  const crownFill = missing ? 'none' : root ? 'none' : crown ? '#F3D27A' : main && !['E', 'PA', 'OB', 'BR'].includes(main.id) ? main.color : 'var(--card)';
  const crownStroke = missing ? 'var(--ink3)' : crown ? '#C99712' : 'var(--ink3)';
  const rootFill = missing || implant ? 'none' : codes.includes('E') ? '#0E9F8E' : codes.includes('Pt') ? '#8E4EC6' : 'var(--bg2)';
  const tr = ti.upper ? 'translate(0 60) scale(1 -1)' : '';
  let extra = '';
  if (implant) extra += '<path d="M14 26 L26 26 M13 31 L27 31 M14 36 L26 36 M15 41 L25 41 M16 46 L24 46 M17 51 L23 51" stroke="#6B7A8F" stroke-width="2.4"/><path d="M14 25 L26 25 L20 56 Z" fill="none" stroke="#6B7A8F" stroke-width="1.5"/>';
  if (codes.includes('PA')) extra += '<path d="M2 24 Q20 34 38 24" stroke="#F08C2E" stroke-width="3" fill="none"/>';
  if (codes.includes('BR')) extra += '<rect x="13" y="10" width="14" height="7" rx="2" fill="#4BB3FD"/>';
  if (missing) extra += '<path d="M8 8 L32 52 M32 8 L8 52" stroke="var(--ink3)" stroke-width="2"/>';
  return `<svg viewBox="0 0 40 60"><g transform="${tr}">
    <path d="${shapes[1]}" fill="${rootFill}" stroke="${missing ? 'var(--line)' : 'var(--ink3)'}" stroke-width="1.4" ${missing ? 'stroke-dasharray="3 3"' : ''}/>
    ${root ? '' : `<path d="${shapes[0]}" fill="${crownFill}" stroke="${crownStroke}" stroke-width="1.6" ${missing ? 'stroke-dasharray="3 3"' : ''}/>`}
    ${extra}</g></svg>`;
}
function toothLabel(st) {
  const s = st || {}; const codes = (s.statuses || []).map(c => STATUS_BY_ID[c]).filter(Boolean);
  const mob = s.mobility ? ['', 'I', 'II', 'III'][s.mobility] : '';
  if (!codes.length && !mob) return '';
  const c = codes[0];
  return `<span style="color:${c ? c.color : 'var(--ink2)'}">${esc(codes.map(x => x.code).slice(0, 2).join(',') + (mob ? (codes.length ? ' ' : '') + mob : ''))}</span>`;
}
PTABS.chart = p => {
  const child = isChild(p);
  const rows = child ? CHILD_ROWS : ADULT_ROWS, ch = p.chart || {};
  const used = [...new Set(Object.values(ch).flatMap(x => x.statuses || []))].map(c => STATUS_BY_ID[c]).filter(Boolean);
  const row = arr => `<div class="jaw ${child ? 'child' : 'adult'}">${arr.map(n => `<button class="tooth" data-a="tooth" data-v="${n}" aria-label="Зуб ${n}">${toothInfo(n).upper ? `<span class="cd">${toothLabel(ch[n])}</span>${toothSVG(n, ch[n])}<span class="no">${n}</span>` : `<span class="no">${n}</span>${toothSVG(n, ch[n])}<span class="cd">${toothLabel(ch[n])}</span>`}</button>`).join('')}</div>`;
  const formula = Object.entries(ch).filter(([, v]) => (v.statuses && v.statuses.length) || v.mobility || v.note).sort((a, b) => a[0] - b[0]);
  return `<div class="card">
    <div class="row between mb8"><div class="seg" style="width:220px"><button class="${!child ? 'on' : ''}" data-a="chartMode" data-v="adult">Постоянные</button><button class="${child ? 'on' : ''}" data-a="chartMode" data-v="child">Молочные</button></div><span class="small muted">нажмите на зуб</span></div>
    <div class="row between small muted" style="font-weight:700;margin:6px 2px 2px"><span>Правая сторона</span><span>Левая сторона</span></div>
    ${row(rows.upper)}<div class="midline">верхняя · нижняя челюсть</div>${row(rows.lower)}
    ${used.length ? `<div class="legend mt">${used.map(s => `<span><i style="background:${s.color}"></i>${s.code} — ${s.name}</span>`).join('')}</div>` : ''}
  </div>
  <div class="section">Зубная формула</div>
  ${formula.length ? `<div class="list">${formula.map(([n, v]) => `<button class="item" data-a="tooth" data-v="${n}"><div class="avatar" style="background:var(--accentSoft);color:var(--accent2);width:40px;height:40px">${n}</div><div class="grow"><div class="t">${(v.statuses || []).map(c => STATUS_BY_ID[c] && STATUS_BY_ID[c].name).filter(Boolean).join(', ') || 'Отметка'}${v.mobility ? ` · подвижность ${['', 'I', 'II', 'III'][v.mobility]}` : ''}</div><div class="s">${esc([toothInfo(+n).name, surfText(v), v.note].filter(Boolean).join(' · '))}</div></div><span class="chev">${IC.right}</span></button>`).join('')}</div>` : `<div class="card muted small">Все зубы без отметок. Отметьте состояние зубов на схеме — так формула будет видна на каждом приёме.</div>`}`;
};
function isChild(p) { return p.chartMode === 'child' || (p.chartMode == null && age(p.birth) != null && age(p.birth) < 6); }
function surfText(v) { const out = []; if (v.cariesS && v.cariesS.length) out.push('кариес ' + v.cariesS.map(s => SURFACES.find(x => x.id === s).code).join('')); if (v.fillS && v.fillS.length) out.push('пломба ' + v.fillS.map(s => SURFACES.find(x => x.id === s).code).join('')); return out.join(', '); }

// --- приёмы
PTABS.visits = p => {
  const vs = S.visits.filter(v => v.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  return `<button class="btn mb8" data-a="newVisit" data-p="${p.id}">${IC.plus}Новый приём</button>
  ${vs.length ? `<div class="list mt8">${vs.map(v => visitItem(v)).join('')}</div>` : empty(IC.clip, 'Приёмов ещё не было')}`;
};
function visitItem(v, showPatient) {
  const p = P(v.patientId) || {};
  const dx = (v.dx || []).map(d => d.name).join(', ');
  return `<button class="item" data-a="openVisit" data-v="${v.id}"><div class="avatar" style="background:var(--accentSoft);color:var(--accent2);width:44px;height:44px;font-size:12px;line-height:1.1;text-align:center">${parseD(v.date).getDate()}<br>${MONTHS[parseD(v.date).getMonth()].slice(0, 3)}</div>
    <div class="grow"><div class="t">${esc(showPatient ? fio(p) : (dx || v.title || 'Приём'))}</div><div class="s">${esc([showPatient ? dx : '', (v.teeth || []).length ? 'зубы ' + v.teeth.join(', ') : '', (v.services || []).length + ' ' + plural((v.services || []).length, 'услуга', 'услуги', 'услуг')].filter(Boolean).join(' · '))}</div></div>
    <div style="text-align:right"><div class="money">${money(v.total)}</div></div></button>`;
}

// --- планы
PTABS.plans = p => {
  const pl = S.plans.filter(x => x.patientId === p.id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return `<button class="btn mb8" data-a="newPlan" data-p="${p.id}">${IC.plus}Новый план лечения</button>
  ${pl.length ? `<div class="list mt8">${pl.map(x => { const tot = sum(x.items || [], i => i.price * i.qty), done = (x.items || []).filter(i => i.done).length;
    return `<button class="item" data-a="openPlan" data-v="${x.id}"><div class="avatar" style="background:var(--blueSoft);color:var(--blue)">${IC.plan.replace('<svg', '<svg width="22" height="22"')}</div><div class="grow"><div class="t">${esc(x.title || 'План лечения')}</div><div class="s">${done}/${(x.items || []).length} выполнено · ${fmtDShort(x.createdAt.slice(0, 10))}</div></div><div class="money">${money(tot)}</div></button>`; }).join('')}</div>` : empty(IC.plan, 'Планов лечения нет')}`;
};

// --- оплаты
PTABS.money = p => {
  const b = balance(p.id);
  const rows = [...S.visits.filter(v => v.patientId === p.id).map(v => ({ date: v.date, t: 'Приём', s: (v.services || []).map(x => x.name).join(', '), amt: -(v.total || 0), id: v.id, kind: 'visit' })),
    ...S.payments.filter(x => x.patientId === p.id).map(x => ({ date: x.date, t: 'Оплата · ' + (PAY_METHODS[x.method] || ''), s: x.note || '', amt: x.amount, id: x.id, kind: 'pay' }))].sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="card"><div class="line"><span>Начислено за лечение</span><span class="money">${money(b.charged)}</span></div><div class="line"><span>Оплачено</span><span class="money pos">${money(b.paid)}</span></div>
    <div class="line total"><span>${b.bal < 0 ? 'Долг' : b.bal > 0 ? 'Аванс' : 'Баланс'}</span><span class="money ${b.bal < 0 ? 'neg' : 'pos'}">${money(Math.abs(b.bal))}</span></div></div>
  <button class="btn mt" data-a="payment" data-p="${p.id}" data-amt="${b.bal < 0 ? -b.bal : ''}">${IC.wallet}Принять оплату</button>
  <div class="section">История</div>
  ${rows.length ? `<div class="list">${rows.map(r => `<button class="item" data-a="${r.kind === 'visit' ? 'openVisit' : 'payEdit'}" data-v="${r.id}"><div class="grow"><div class="t">${esc(r.t)}</div><div class="s">${fmtD(r.date)}${r.s ? ' · ' + esc(r.s) : ''}</div></div><span class="money ${r.amt > 0 ? 'pos' : ''}">${r.amt > 0 ? '+' : ''}${money(r.amt)}</span></button>`).join('')}</div>` : empty(IC.wallet, 'Операций нет')}`;
};

// --- файлы
PTABS.files = p => `<label class="btn" style="cursor:pointer">${IC.image}Добавить снимок или фото<input type="file" accept="image/*" multiple hidden data-file="${p.id}"></label>
  <div id="files" class="mt">${empty(IC.image, 'Загрузка…')}</div>`;
async function loadFiles(pid) {
  const el = $('#files'); if (!el) return;
  const fs = (await DB.byPatient('files', pid)).sort((a, b) => b.date.localeCompare(a.date));
  if (!fs.length) { el.innerHTML = empty(IC.image, 'Здесь будут рентгеновские снимки (RVG, ОПТГ, КТ) и фото'); return; }
  el.innerHTML = `<div class="thumbs">${fs.map(f => { if (!S.fileUrls[f.id]) S.fileUrls[f.id] = URL.createObjectURL(f.blob); return `<button data-a="viewFile" data-v="${f.id}"><img src="${S.fileUrls[f.id]}" alt=""><span class="cap">${fmtDShort(f.date)}${f.note ? ' · ' + esc(f.note) : ''}</span></button>`; }).join('')}</div>`;
}

// --- анкета
PTABS.info = p => `<div class="card"><dl class="kv">
  ${[['ФИО', fio(p)], ['Дата рождения', p.birth ? fmtD(p.birth) + ` (${ageStr(age(p.birth))})` : ''], ['Пол', { m: 'Мужской', f: 'Женский' }[p.gender]], ['Телефон', p.phone], ['Доп. телефон', p.phone2], ['E-mail', p.email], ['Адрес', p.address], ['Откуда узнал', p.source], ['Пациент с', p.createdAt ? fmtD(p.createdAt.slice(0, 10)) : '']].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}
  </dl></div>
  <div class="section">Анамнез</div>
  <div class="card"><dl class="kv">
  ${[['Аллергии', p.allergies || 'нет'], ['Заболевания', p.chronic || 'нет'], ['Принимает препараты', p.meds || 'нет'], ['Беременность', p.pregnant ? 'да' : ''], ['Перенесённые операции', p.surgeries], ['Курение', p.smoking ? 'да' : '']].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}
  </dl></div>
  ${p.notes ? `<div class="section">Заметки</div><div class="card" style="white-space:pre-wrap">${esc(p.notes)}</div>` : ''}
  <button class="btn sec mt" data-a="editPatient" data-v="${p.id}">${IC.edit}Редактировать анкету</button>
  <button class="btn danger mt" data-a="delPatient" data-v="${p.id}">${IC.trash}Удалить пациента</button>`;

// ---------- Форма пациента ----------
VIEWS.patientForm = ({ id }) => {
  if (!S.draft) S.draft = id ? JSON.parse(JSON.stringify(P(id))) : { id: DB.uid(), createdAt: new Date().toISOString(), chart: {}, gender: '' };
  const d = S.draft;
  const f = (k, label, type = 'text', extra = '') => `<label class="field"><span>${label}</span><input class="inp" type="${type}" value="${esc(d[k] || '')}" data-bind="${k}" ${extra}></label>`;
  const t = (k, label, ph = '') => `<label class="field"><span>${label}</span><textarea class="inp" data-bind="${k}" placeholder="${ph}">${esc(d[k] || '')}</textarea></label>`;
  return header(id ? 'Редактирование' : 'Новый пациент') + `
  <div class="card">${f('lastName', 'Фамилия', 'text', 'autocomplete="off" autocapitalize="words"')}${f('firstName', 'Имя', 'text', 'autocapitalize="words"')}${f('middleName', 'Отчество', 'text', 'autocapitalize="words"')}
    <div class="grid2">${f('birth', 'Дата рождения', 'date')}<label class="field"><span>Пол</span><select class="inp" data-bind="gender"><option value="">—</option><option value="f" ${d.gender === 'f' ? 'selected' : ''}>Женский</option><option value="m" ${d.gender === 'm' ? 'selected' : ''}>Мужской</option></select></label></div>
    ${f('phone', 'Телефон', 'tel', 'placeholder="+7 900 000-00-00"')}${f('phone2', 'Доп. телефон (родитель)', 'tel')}${f('email', 'E-mail', 'email')}${f('address', 'Адрес')}${f('source', 'Откуда узнал о клинике', 'text', 'placeholder="Instagram, рекомендация…"')}</div>
  <div class="section">Анамнез (важно для лечения)</div>
  <div class="card">${t('allergies', 'Аллергии', 'Например: лидокаин, пенициллин, латекс')}${t('chronic', 'Хронические заболевания', 'Сердце, давление, диабет, гепатит…')}${t('meds', 'Постоянно принимает препараты', 'Антикоагулянты, гормоны…')}${t('surgeries', 'Перенесённые операции')}
    <label class="row" style="gap:10px;margin:4px 4px 12px"><input type="checkbox" ${d.pregnant ? 'checked' : ''} data-bind="pregnant" style="width:22px;height:22px;accent-color:var(--accent)">Беременность / лактация</label>
    <label class="row" style="gap:10px;margin:4px"><input type="checkbox" ${d.smoking ? 'checked' : ''} data-bind="smoking" style="width:22px;height:22px;accent-color:var(--accent)">Курит</label></div>
  <div class="section">Заметки</div>
  <div class="card">${t('notes', 'Комментарий', 'Боится уколов, удобное время — вечер…')}</div>
  <button class="btn mt" data-a="savePatient">${IC.check}Сохранить</button>`;
};

// ---------- Приём (протокол) ----------
VIEWS.visit = ({ id }) => {
  const v = S.visits.find(x => x.id === id); if (!v) return header('Приём') + empty(IC.clip, 'Приём не найден');
  const p = P(v.patientId) || {};
  const pays = S.payments.filter(x => x.visitId === v.id);
  const block = (t, txt) => txt ? `<div class="section">${t}</div><div class="card" style="white-space:pre-wrap">${esc(txt)}</div>` : '';
  return header('Приём ' + fmtDShort(v.date), { right: `<button class="iconbtn" data-a="editVisit" data-v="${v.id}" aria-label="Изменить">${IC.edit}</button>` }) + `
  <button class="item card" style="padding:12px" data-a="openPatient" data-v="${p.id}">${avatar(p, 40)}<div class="grow"><div class="t">${esc(fio(p))}</div><div class="s">${fmtD(v.date)}${v.time ? ' · ' + v.time : ''}</div></div><span class="chev">${IC.right}</span></button>
  ${(v.teeth || []).length ? `<div class="row wrap mt">${v.teeth.map(n => `<span class="badge b-acc">зуб ${n}</span>`).join('')}</div>` : ''}
  ${(v.dx || []).length ? `<div class="section">Диагноз</div><div class="card">${v.dx.map(d => `<div class="line"><span>${esc(d.name)}</span><span class="muted small">${esc(d.code)}</span></div>`).join('')}</div>` : ''}
  ${block('Жалобы', v.complaints)}${block('Анамнез заболевания', v.anamnesis)}${block('Объективно', v.objective)}${block('Лечение', v.treatment)}${block('Рекомендации', v.recommendations)}
  <div class="section">Услуги и оплата</div>
  <div class="card">${(v.services || []).map(s => `<div class="line"><span>${esc(s.name)}${s.tooth ? ` <span class="muted">· ${s.tooth}</span>` : ''}${s.qty > 1 ? ` ×${s.qty}` : ''}</span><span class="money">${money(s.price * s.qty)}</span></div>`).join('') || '<div class="muted small">Услуги не указаны</div>'}
    ${v.discount ? `<div class="line"><span>Скидка</span><span>${v.discount}%</span></div>` : ''}
    <div class="line total"><span>Итого</span><span class="money">${money(v.total)}</span></div>
    ${pays.map(x => `<div class="line"><span class="sub">Оплата ${fmtDShort(x.date)} · ${PAY_METHODS[x.method]}</span><span class="money pos">${money(x.amount)}</span></div>`).join('')}</div>
  <div class="btns mt"><button class="btn sec" data-a="shareVisit" data-v="${v.id}">${IC.share}Поделиться</button><button class="btn sec" data-a="printVisit" data-v="${v.id}">${IC.print}Печать</button></div>
  <button class="btn mt" data-a="payment" data-p="${p.id}" data-visit="${v.id}">${IC.wallet}Принять оплату</button>
  <button class="btn danger mt" data-a="delVisit" data-v="${v.id}">${IC.trash}Удалить приём</button>`;
};

VIEWS.visitForm = ({ id, patientId, apptId, teeth }) => {
  if (!S.draft) {
    if (id) S.draft = JSON.parse(JSON.stringify(S.visits.find(x => x.id === id)));
    else { const ap = apptId && S.appts.find(a => a.id === apptId);
      S.draft = { id: DB.uid(), patientId, appointmentId: apptId || '', date: ap ? ap.date : today(), time: ap ? ap.start : fromMin(new Date().getHours() * 60 + new Date().getMinutes()), teeth: teeth || [], dx: [], services: [], discount: 0, complaints: '', anamnesis: '', objective: '', treatment: '', recommendations: '', payNow: '', payMethod: 'card', updateChart: true }; }
  }
  const d = S.draft, p = P(d.patientId) || {};
  const subtotal = sum(d.services, s => s.price * s.qty), total = Math.round(subtotal * (1 - (+d.discount || 0) / 100));
  const ta = (k, label, ph) => `<label class="field"><span>${label}</span><textarea class="inp" data-bind="${k}" placeholder="${ph}">${esc(d[k] || '')}</textarea></label>`;
  return header(id ? 'Редактирование приёма' : 'Новый приём') + `
  <div class="card row" style="padding:12px">${avatar(p, 40)}<div class="grow"><div class="t" style="font-weight:800">${esc(fio(p))}</div><div class="s small">${p.allergies ? '⚠ Аллергия: ' + esc(p.allergies) : 'Аллергий не указано'}</div></div></div>
  <div class="grid2 mt"><label class="field"><span>Дата</span><input class="inp" type="date" value="${d.date}" data-bind="date"></label><label class="field"><span>Время</span><input class="inp" type="time" value="${d.time || ''}" data-bind="time"></label></div>
  <div class="section">Зубы <button data-a="pickTeeth">${d.teeth.length ? 'Изменить' : 'Выбрать'}</button></div>
  <div class="card">${d.teeth.length ? `<div class="row wrap">${d.teeth.map(n => `<span class="badge b-acc">${n} · ${esc(toothInfo(n).name.toLowerCase())}</span>`).join('')}</div>` : '<button class="small" style="color:var(--accent2);font-weight:700" data-a="pickTeeth">+ Отметить зубы на схеме</button>'}</div>
  <div class="section">Диагноз (МКБ-10) <button data-a="pickDx">Добавить</button></div>
  <div class="card">${d.dx.length ? d.dx.map((x, i) => `<div class="svc"><div class="grow"><b>${esc(x.name)}</b><div class="small muted">${esc(x.code)}</div></div><button class="iconbtn ghost" data-a="rmDx" data-v="${i}">${IC.x}</button></div>`).join('') : '<button class="small" style="color:var(--accent2);font-weight:700" data-a="pickDx">+ Выбрать диагноз</button>'}</div>
  <div class="section">Протокол <button data-a="pickTpl">Шаблон</button></div>
  <div class="card">${ta('complaints', 'Жалобы', 'На что жалуется пациент')}${ta('anamnesis', 'Анамнез заболевания', 'Когда началось, лечился ли ранее')}${ta('objective', 'Объективно', 'Осмотр, зондирование, перкуссия, снимки')}${ta('treatment', 'Проведённое лечение', 'Анестезия, материалы, этапы')}${ta('recommendations', 'Рекомендации', 'Назначения и рекомендации пациенту')}</div>
  <div class="section">Услуги <button data-a="pickSvc">Добавить</button></div>
  <div class="card">${d.services.length ? d.services.map((s, i) => `<div class="svc"><div class="grow"><b style="font-size:15px">${esc(s.name)}</b><div class="row small muted" style="gap:6px;margin-top:4px">зуб <select class="inp" style="width:auto;padding:4px 8px;font-size:13px;border-radius:9px" data-a2="svcTooth" data-v="${i}"><option value="">—</option>${(d.teeth.length ? d.teeth : []).map(n => `<option ${+s.tooth === n ? 'selected' : ''}>${n}</option>`).join('')}</select> · ${money(s.price)}</div></div>
    <div class="qty"><button data-a="svcQty" data-v="${i}" data-d="-1">−</button><b>${s.qty}</b><button data-a="svcQty" data-v="${i}" data-d="1">+</button></div></div>`).join('') : '<button class="small" style="color:var(--accent2);font-weight:700" data-a="pickSvc">+ Добавить услуги из прайса</button>'}
    <div class="line mt8"><span>Скидка, %</span><input class="inp" type="number" min="0" max="100" inputmode="numeric" value="${d.discount || ''}" placeholder="0" data-bind="discount" data-rerender="1" style="width:90px;padding:8px 10px;text-align:right"></div>
    <div class="line total"><span>Итого</span><span class="money">${money(total)}</span></div></div>
  ${!id ? `<div class="section">Оплата сейчас</div>
  <div class="card"><div class="grid2"><label class="field"><span>Сумма</span><input class="inp" type="number" inputmode="numeric" placeholder="0 — в долг" value="${d.payNow}" data-bind="payNow"></label>
    <label class="field"><span>Способ</span><select class="inp" data-bind="payMethod">${Object.entries(PAY_METHODS).map(([k, n]) => `<option value="${k}" ${d.payMethod === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <button class="btn sec sm" data-a="payFull">Оплачено полностью: ${money(total)}</button></div>` : ''}
  <label class="row card mt" style="gap:12px"><input type="checkbox" ${d.updateChart ? 'checked' : ''} data-bind="updateChart" style="width:22px;height:22px;accent-color:var(--accent)"><div><b>Обновить зубную формулу</b><div class="small muted">Диагнозы и выполненные услуги отметятся на зубах</div></div></label>
  <button class="btn mt" data-a="saveVisit">${IC.check}Сохранить приём</button>`;
};

// ---------- Запись (форма) ----------
VIEWS.apptForm = ({ id, date, time, patientId }) => {
  if (!S.draft) S.draft = id ? { ...S.appts.find(a => a.id === id) } : { id: DB.uid(), patientId: patientId || '', date: date || S.date, start: time || nextFreeTime(date || S.date), duration: 60, purpose: '', status: 'planned', note: '', newName: '', newPhone: '' };
  const d = S.draft, p = d.patientId && P(d.patientId);
  const conflict = S.appts.find(a => a.id !== d.id && a.date === d.date && a.status !== 'cancelled' && toMin(a.start) < toMin(d.start || '00:00') + +d.duration && toMin(d.start || '00:00') < toMin(a.start) + +a.duration);
  return header(id ? 'Изменить запись' : 'Новая запись') + `
  <div class="section">Пациент</div>
  ${p ? `<button class="item card" style="padding:12px" data-a="pickPatient">${avatar(p, 40)}<div class="grow"><div class="t">${esc(fio(p))}</div><div class="s">${esc(p.phone || '')}</div></div><span class="small" style="color:var(--accent2);font-weight:700">Сменить</span></button>`
    : `<div class="card"><button class="btn sec sm" data-a="pickPatient">${IC.search}Выбрать из базы</button><div class="small muted" style="margin:12px 4px 8px">или новый пациент:</div>
      <label class="field"><span>Фамилия Имя</span><input class="inp" value="${esc(d.newName)}" data-bind="newName" placeholder="Иванова Мария" autocapitalize="words"></label>
      <label class="field" style="margin:0"><span>Телефон</span><input class="inp" type="tel" value="${esc(d.newPhone)}" data-bind="newPhone" placeholder="+7"></label></div>`}
  <div class="section">Когда</div>
  <div class="card"><div class="grid2"><label class="field"><span>Дата</span><input class="inp" type="date" value="${d.date}" data-bind="date" data-rerender="1"></label><label class="field"><span>Время</span><input class="inp" type="time" step="300" value="${d.start}" data-bind="start" data-rerender="1"></label></div>
    <div class="field"><span>Длительность</span><div class="seg">${[30, 45, 60, 90, 120].map(m => `<button class="${+d.duration === m ? 'on' : ''}" data-a="dur" data-v="${m}">${m < 60 ? m + ' мин' : m / 60 + ' ч'}</button>`).join('')}</div></div>
    ${conflict ? `<div class="alert" style="background:var(--warnSoft);color:#B5730F">${IC.alert}<div>Пересекается с записью ${conflict.start} — ${esc(fio(P(conflict.patientId) || {}))}</div></div>` : ''}</div>
  <div class="section">Цель визита</div>
  <div class="chips">${PURPOSES.map(x => `<button class="chip ${d.purpose === x ? 'on' : ''}" data-a="purpose" data-v="${esc(x)}">${x}</button>`).join('')}</div>
  <div class="card mt8"><label class="field"><span>Комментарий</span><textarea class="inp" data-bind="note" placeholder="Например: болит 36, просит вечер">${esc(d.note || '')}</textarea></label>
    <div class="field" style="margin:0"><span>Статус</span><div class="row wrap" style="gap:6px">${Object.entries(APPT_ST).map(([k, st]) => `<button class="badge" style="padding:7px 11px;font-size:13px;background:${d.status === k ? st.color : 'var(--bg2)'};color:${d.status === k ? '#fff' : 'var(--ink2)'}" data-a="apStatus" data-v="${k}">${st.name}</button>`).join('')}</div></div></div>
  <button class="btn mt" data-a="saveAppt">${IC.check}Сохранить запись</button>
  ${id ? `<button class="btn danger mt" data-a="delAppt" data-v="${id}">${IC.trash}Удалить запись</button>` : ''}`;
};
function nextFreeTime(date) {
  const ws = toMin(S.settings.workStart || '09:00'), we = toMin(S.settings.workEnd || '20:00'), step = +S.settings.slot || 30;
  let m = ws; if (date === today()) { const n = new Date(); m = Math.max(ws, Math.ceil((n.getHours() * 60 + n.getMinutes()) / step) * step); }
  const busy = S.appts.filter(a => a.date === date && a.status !== 'cancelled');
  for (; m < we; m += step) if (!busy.some(a => toMin(a.start) <= m && m < toMin(a.start) + +a.duration)) return fromMin(m);
  return fromMin(ws);
}

// ---------- План лечения ----------
VIEWS.planForm = ({ id, patientId }) => {
  if (!S.draft) S.draft = id ? JSON.parse(JSON.stringify(S.plans.find(x => x.id === id))) : { id: DB.uid(), patientId, title: 'План лечения', createdAt: new Date().toISOString(), items: [], note: '' };
  const d = S.draft, p = P(d.patientId) || {};
  const tot = sum(d.items, i => i.price * i.qty), done = sum(d.items.filter(i => i.done), i => i.price * i.qty);
  return header(id ? 'План лечения' : 'Новый план') + `
  <div class="card"><label class="field"><span>Название</span><input class="inp" value="${esc(d.title)}" data-bind="title"></label><div class="small muted">Пациент: <b>${esc(fio(p))}</b></div></div>
  <div class="section">Этапы и услуги <button data-a="pickSvc" data-plan="1">Добавить</button></div>
  <div class="card">${d.items.length ? d.items.map((it, i) => `<div class="svc"><input type="checkbox" ${it.done ? 'checked' : ''} data-a2="planDone" data-v="${i}" style="width:22px;height:22px;accent-color:var(--ok)"><div class="grow" style="${it.done ? 'opacity:.55;text-decoration:line-through' : ''}"><b style="font-size:15px">${esc(it.name)}</b><div class="small muted row" style="gap:6px">зуб <input class="inp" style="width:64px;padding:3px 8px;font-size:13px;border-radius:8px" inputmode="numeric" value="${esc(it.tooth || '')}" data-a2="planTooth" data-v="${i}"> · ${money(it.price)}</div></div>
    <div class="qty"><button data-a="planQty" data-v="${i}" data-d="-1">−</button><b>${it.qty}</b><button data-a="planQty" data-v="${i}" data-d="1">+</button></div></div>`).join('') : '<button class="small" style="color:var(--accent2);font-weight:700" data-a="pickSvc" data-plan="1">+ Добавить услуги из прайса</button>'}
    <div class="line mt8"><span>Выполнено</span><span class="money pos">${money(done)}</span></div><div class="line total"><span>Стоимость плана</span><span class="money">${money(tot)}</span></div></div>
  <div class="card mt"><label class="field" style="margin:0"><span>Комментарий для пациента</span><textarea class="inp" data-bind="note" placeholder="Сроки, этапы, гарантия…">${esc(d.note || '')}</textarea></label></div>
  <div class="btns mt"><button class="btn sec" data-a="sharePlan">${IC.share}Отправить</button><button class="btn" data-a="savePlan">${IC.check}Сохранить</button></div>
  ${id ? `<button class="btn danger mt" data-a="delPlan" data-v="${id}">${IC.trash}Удалить план</button>` : ''}`;
};

// ---------- Финансы ----------
function periodRange() {
  const a = parseD(S.fAnchor), p = S.fPeriod;
  if (p === 'day') return [S.fAnchor, S.fAnchor, fmtD(S.fAnchor)];
  if (p === 'week') { const s = addDays(S.fAnchor, -((a.getDay() + 6) % 7)); return [s, addDays(s, 6), `${fmtDShort(s)} – ${fmtDShort(addDays(s, 6))}`]; }
  if (p === 'month') return [ymd(new Date(a.getFullYear(), a.getMonth(), 1)), ymd(new Date(a.getFullYear(), a.getMonth() + 1, 0)), `${MONTHS1[a.getMonth()]} ${a.getFullYear()}`];
  return [`${a.getFullYear()}-01-01`, `${a.getFullYear()}-12-31`, `${a.getFullYear()} год`];
}
VIEWS.finance = () => {
  const [from, to, label] = periodRange(), inR = d => d >= from && d <= to;
  const pays = S.payments.filter(x => inR(x.date)), vis = S.visits.filter(v => inR(v.date));
  const got = sum(pays, x => x.amount), charged = sum(vis, v => v.total || 0);
  const newP = S.patients.filter(p => p.createdAt && inR(p.createdAt.slice(0, 10))).length;
  const methods = Object.keys(PAY_METHODS).map(k => [k, sum(pays.filter(x => x.method === k), x => x.amount)]).filter(x => x[1]);
  // bars
  let buckets = [];
  if (S.fPeriod === 'year') buckets = [...Array(12)].map((_, i) => { const m = `${from.slice(0, 4)}-${pad(i + 1)}`; return [MONTHS1[i].slice(0, 3), sum(pays.filter(x => x.date.startsWith(m)), x => x.amount)]; });
  else if (S.fPeriod !== 'day') { for (let d = from; d <= to; d = addDays(d, 1)) buckets.push([S.fPeriod === 'week' ? WD[parseD(d).getDay()] : parseD(d).getDate(), sum(pays.filter(x => x.date === d), x => x.amount)]); }
  const mx = Math.max(1, ...buckets.map(b => b[1]));
  const cat = {}; vis.forEach(v => (v.services || []).forEach(s => { const c = (svcById(s.sid) || {}).category || 'Прочее'; cat[c] = (cat[c] || 0) + s.price * s.qty * (1 - (+v.discount || 0) / 100); }));
  const top = {}; vis.forEach(v => (v.services || []).forEach(s => { top[s.name] = (top[s.name] || 0) + s.qty; }));
  const debtors = S.patients.map(p => [p, balance(p.id).bal]).filter(x => x[1] < 0).sort((a, b) => a[1] - b[1]);
  const totalDebt = -sum(debtors, x => x[1]);
  return `<div class="top"><h1>Финансы</h1></div>
  <div class="seg mb8">${[['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц'], ['year', 'Год']].map(([k, n]) => `<button class="${S.fPeriod === k ? 'on' : ''}" data-a="fPeriod" data-v="${k}">${n}</button>`).join('')}</div>
  <div class="row between mb8"><button class="iconbtn ghost" data-a="fShift" data-v="-1">${IC.left}</button><b>${label}</b><button class="iconbtn ghost" data-a="fShift" data-v="1">${IC.right}</button></div>
  <div class="hero"><div class="lbl">Получено</div><div class="big">${money(got)}</div><div class="lbl" style="margin-top:6px">Начислено за лечение: ${money(charged)}</div></div>
  <div class="stats mt"><div class="stat"><div class="v">${vis.length}</div><div class="l">${plural(vis.length, 'приём', 'приёма', 'приёмов')}</div></div><div class="stat"><div class="v">${money(vis.length ? charged / vis.length : 0)}</div><div class="l">средний чек</div></div>
    <div class="stat"><div class="v">${newP}</div><div class="l">${plural(newP, 'новый пациент', 'новых пациента', 'новых пациентов')}</div></div><div class="stat"><div class="v neg">${money(totalDebt)}</div><div class="l">долги пациентов</div></div></div>
  ${buckets.length ? `<div class="section">Поступления</div><div class="card"><div class="bars">${buckets.map(b => `<div class="${b[1] ? '' : 'z'}" style="height:${Math.max(2, b[1] / mx * 100)}%" title="${money(b[1])}"></div>`).join('')}</div><div class="blabels">${buckets.map((b, i) => `<span>${buckets.length > 16 && i % 5 && i !== buckets.length - 1 ? '' : b[0]}</span>`).join('')}</div></div>` : ''}
  ${methods.length ? `<div class="section">Способы оплаты</div><div class="card">${methods.map(([k, v]) => `<div class="line"><span>${PAY_METHODS[k]}</span><span class="money">${money(v)}</span></div>`).join('')}</div>` : ''}
  ${Object.keys(cat).length ? `<div class="section">По направлениям</div><div class="card">${Object.entries(cat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="line"><span>${esc(k)}</span><span class="money">${money(v)}</span></div>`).join('')}</div>` : ''}
  ${Object.keys(top).length ? `<div class="section">Популярные услуги</div><div class="card">${Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `<div class="line"><span>${esc(k)}</span><span class="muted">×${v}</span></div>`).join('')}</div>` : ''}
  <div class="section">Должники</div>
  ${debtors.length ? `<div class="list">${debtors.map(([p, b]) => `<button class="item" data-a="openPatient" data-v="${p.id}" data-t="money">${avatar(p, 40)}<div class="grow"><div class="t">${esc(fio(p))}</div><div class="s">${esc(p.phone || '')}</div></div><span class="money neg">${money(-b)}</span></button>`).join('')}</div>` : `<div class="card muted small">Должников нет 🎉</div>`}
  <div class="section">Последние оплаты</div>
  ${pays.length ? `<div class="list">${pays.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15).map(x => { const p = P(x.patientId) || {}; return `<button class="item" data-a="payEdit" data-v="${x.id}"><div class="grow"><div class="t">${esc(fio(p))}</div><div class="s">${fmtD(x.date)} · ${PAY_METHODS[x.method]}</div></div><span class="money pos">+${money(x.amount)}</span></button>`; }).join('')}</div>` : `<div class="card muted small">За период оплат нет</div>`}`;
};

// ---------- Ещё ----------
VIEWS.more = () => {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return `<div class="top"><h1>Ещё</h1></div>
  <div class="card row">${`<div class="logo" style="margin:0;width:56px;height:56px;border-radius:18px">${IC.tooth}</div>`}<div class="grow"><div style="font-weight:800;font-size:18px">${esc(S.settings.doctor || 'Врач-стоматолог')}</div><div class="sub">${esc(S.settings.clinic || 'Стоматологический кабинет')}</div></div></div>
  ${!standalone ? `<div class="card mt" style="background:var(--accentSoft)"><b>Установите на телефон</b><div class="small" style="margin-top:4px;color:var(--ink2)">iPhone: Safari → кнопка «Поделиться» → «На экран „Домой“». Android: меню Chrome → «Установить приложение». Приложение будет открываться как обычное и работать без интернета.</div></div>` : ''}
  <div class="section">Работа</div>
  <div class="list">
    ${[['services', IC.list, 'Прайс-лист', S.services.length + ' ' + plural(S.services.length, 'услуга', 'услуги', 'услуг')], ['templates', IC.file, 'Шаблоны протоколов', TEMPLATES.length + ' шаблонов приёма'], ['glossary', IC.book, 'Справочник стоматолога', 'Нумерация зубов, обозначения, термины']].map(([v, ic, t, s]) => `<button class="item" data-a="go" data-v="${v}"><div class="avatar" style="background:var(--accentSoft);color:var(--accent2);width:40px;height:40px">${ic.replace('<svg', '<svg width="20" height="20"')}</div><div class="grow"><div class="t">${t}</div><div class="s">${s}</div></div><span class="chev">${IC.right}</span></button>`).join('')}
  </div>
  <div class="section">Приложение</div>
  <div class="list">
    ${[['settings', IC.gear, 'Настройки', 'Врач, часы работы, тема, PIN-код'], ['backup', IC.download, 'Резервная копия', 'Сохранить и восстановить все данные']].map(([v, ic, t, s]) => `<button class="item" data-a="go" data-v="${v}"><div class="avatar" style="background:var(--blueSoft);color:var(--blue);width:40px;height:40px">${ic.replace('<svg', '<svg width="20" height="20"')}</div><div class="grow"><div class="t">${t}</div><div class="s">${s}</div></div><span class="chev">${IC.right}</span></button>`).join('')}
    ${S.settings.pinHash ? `<button class="item" data-a="lockNow"><div class="avatar" style="background:var(--bg2);color:var(--ink2);width:40px;height:40px">${IC.lock.replace('<svg', '<svg width="20" height="20"')}</div><div class="grow"><div class="t">Заблокировать</div><div class="s">Потребуется PIN-код</div></div></button>` : ''}
  </div>
  <div class="small muted" style="text-align:center;margin-top:24px;line-height:1.6">ДентКарта · данные хранятся только на этом устройстве<br>Делайте резервную копию раз в неделю</div>`;
};

VIEWS.services = () => {
  const cats = [...new Set(S.services.map(s => s.category))];
  const q = (S.sq || '').toLowerCase();
  return header('Прайс-лист', { right: `<button class="iconbtn" data-a="svcEdit" aria-label="Добавить">${IC.plus}</button>` }) + `
  <div class="search mb8">${IC.search}<input class="inp" type="search" placeholder="Поиск услуги" value="${esc(S.sq || '')}" data-input="sq"></div>
  <div id="slist">${cats.map(c => { const items = S.services.filter(s => s.category === c && (!q || s.name.toLowerCase().includes(q))); if (!items.length) return '';
    return `<div class="section">${esc(c)}</div><div class="list">${items.map(s => `<button class="item" data-a="svcEdit" data-v="${s.id}"><div class="grow"><div class="t" style="white-space:normal">${esc(s.name)}</div>${s.sets ? `<div class="s">на зуб: ${STATUS_BY_ID[s.sets].name.toLowerCase()}</div>` : ''}</div><span class="money">${money(s.price)}</span></button>`).join('')}</div>`; }).join('')}</div>`;
};
VIEWS.templates = () => header('Шаблоны протоколов') + `<div class="small muted mb8">Шаблон заполняет жалобы, осмотр, лечение и рекомендации в приёме. {t} заменяется на номера зубов.</div>` + TEMPLATES.map(t => `<div class="card"><b>${esc(t.title)}</b> <span class="badge b-acc">${t.dx}</span>${[['Жалобы', t.complaints], ['Объективно', t.objective], ['Лечение', t.treatment], ['Рекомендации', t.recommendations]].map(([k, v]) => `<div class="small" style="margin-top:8px"><b class="muted">${k}:</b> ${esc(v)}</div>`).join('')}</div>`).join('');
VIEWS.glossary = () => header('Справочник') + `
  <div class="card mb8"><b>Схема нумерации зубов (FDI)</b><div class="small muted" style="margin:4px 0 10px">Взгляд на пациента: его правая сторона — слева на схеме</div>
    <div class="jaw adult">${ADULT_ROWS.upper.map(n => `<div class="tooth">${toothSVG(n, {})}<span class="no">${n}</span></div>`).join('')}</div><div class="midline">1 · 2 — верх · 4 · 3 — низ</div>
    <div class="jaw adult">${ADULT_ROWS.lower.map(n => `<div class="tooth"><span class="no">${n}</span>${toothSVG(n, {})}</div>`).join('')}</div></div>
  <div class="section">Обозначения на формуле</div><div class="card"><div class="legend">${STATUSES.map(s => `<span><i style="background:${s.color}"></i><b>${s.code}</b> — ${s.name}</span>`).join('')}</div></div>
  <div class="section">Термины</div>
  <div class="list">${GLOSSARY.map(g => `<details class="gl"><summary>${esc(g.t)}<span class="chev">${IC.right}</span></summary><p>${esc(g.d)}</p></details>`).join('')}</div>`;

VIEWS.settings = () => {
  if (!S.draft) S.draft = { ...S.settings };
  const d = S.draft, f = (k, l, t = 'text', ex = '') => `<label class="field"><span>${l}</span><input class="inp" type="${t}" value="${esc(d[k] ?? '')}" data-bind="${k}" ${ex}></label>`;
  return header('Настройки') + `
  <div class="section">Врач и кабинет</div><div class="card">${f('doctor', 'Врач (как обращаться)')}${f('clinic', 'Название клиники')}${f('phone', 'Телефон клиники', 'tel')}${f('address', 'Адрес')}</div>
  <div class="section">Расписание</div><div class="card"><div class="grid2">${f('workStart', 'Начало дня', 'time')}${f('workEnd', 'Конец дня', 'time')}</div>
    <label class="field"><span>Шаг записи</span><select class="inp" data-bind="slot">${[15, 30, 60].map(m => `<option value="${m}" ${+d.slot === m ? 'selected' : ''}>${m} минут</option>`).join('')}</select></label>${f('currency', 'Валюта', 'text', 'maxlength="4"')}</div>
  <div class="section">Напоминание пациенту (WhatsApp)</div><div class="card"><label class="field"><span>Текст: {имя}, {врач}, {дата}, {время}</span><textarea class="inp" data-bind="reminder">${esc(d.reminder)}</textarea></label></div>
  <div class="section">Оформление</div><div class="card"><div class="seg">${[['system', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([k, n]) => `<button class="${d.theme === k ? 'on' : ''}" data-a="theme" data-v="${k}">${n}</button>`).join('')}</div></div>
  <div class="section">Защита</div><div class="card"><div class="small muted mb8">PIN-код закрывает приложение, чтобы посторонние не увидели медицинские данные пациентов.</div>
    ${S.settings.pinHash ? `<button class="btn danger sm" data-a="pinOff">Отключить PIN-код</button>` : `<div class="row"><input class="inp" type="password" inputmode="numeric" maxlength="4" placeholder="4 цифры" id="newpin" style="width:140px"><button class="btn sm" data-a="pinOn">Включить</button></div>`}</div>
  <button class="btn mt" data-a="saveSettings">${IC.check}Сохранить</button>`;
};
VIEWS.backup = () => header('Резервная копия') + `
  <div class="card"><b>Все данные хранятся только на этом телефоне.</b><div class="small muted" style="margin-top:6px">Если удалить приложение или очистить данные браузера — пациенты пропадут. Раз в неделю сохраняйте копию в «Файлы», iCloud или Telegram «Избранное».</div></div>
  <button class="btn mt" data-a="export">${IC.download}Сохранить резервную копию</button>
  <label class="btn sec mt" style="cursor:pointer">${IC.upload}Восстановить из копии<input type="file" accept=".json,application/json" hidden data-import="1"></label>
  <div class="section">Ещё</div>
  <button class="btn sec" data-a="demo">Загрузить демо-пациентов</button>
  <button class="btn danger mt" data-a="wipe">${IC.trash}Удалить все данные</button>
  <div class="small muted mt" style="text-align:center">Пациентов: ${S.patients.length} · приёмов: ${S.visits.length} · записей: ${S.appts.length}</div>`;

function lockView() {
  return `<div class="lock"><div><div class="logo">${IC.tooth}</div><div style="font-weight:800;font-size:20px">ДентКарта</div><div class="sub">Введите PIN-код</div>
  <div class="pin">${[0, 1, 2, 3].map(i => `<i class="${S.pin.length > i ? 'on' : ''}"></i>`).join('')}</div>
  <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-a="pinKey" data-v="${k}">${k}</button>`).join('')}</div></div></div>`;
}

// =================== Шторки ===================
const SHEETS = {};
SHEETS.appt = ({ id }) => {
  const a = S.appts.find(x => x.id === id); if (!a) return '';
  const p = P(a.patientId) || {}, st = APPT_ST[a.status];
  return `<div class="row">${avatar(p, 48)}<div class="grow"><h3>${esc(fio(p))}</h3><div class="sub">${fmtD(a.date)}, ${a.start}–${fromMin(toMin(a.start) + +a.duration)} · <span style="color:${st.color};font-weight:800">${st.name}</span></div></div></div>
  ${a.purpose || a.note ? `<div class="card mt small">${esc([a.purpose, a.note].filter(Boolean).join(' · '))}</div>` : ''}
  ${p.allergies ? `<div class="alert mt">${IC.alert}<div>Аллергия: ${esc(p.allergies)}</div></div>` : ''}
  <div class="qa mt"><button data-a="call" data-v="${esc(p.phone || '')}">${IC.phone}Позвонить</button><button data-a="remind" data-v="${a.id}">${IC.msg}Напомнить</button><button data-a="openPatient" data-v="${p.id}">${IC.users}Карта</button><button data-a="editAppt" data-v="${a.id}">${IC.edit}Изменить</button></div>
  <div class="section">Статус</div>
  <div class="stgrid">${['confirmed', 'arrived', 'noshow', 'cancelled'].map(k => `<button class="stbtn ${a.status === k ? 'on' : ''}" data-a="setApSt" data-v="${a.id}" data-s="${k}"><span class="statusdot" style="background:${APPT_ST[k].color}"></span>${APPT_ST[k].name}</button>`).join('')}</div>
  <button class="btn mt" data-a="startVisit" data-v="${a.id}">${IC.clip}Начать приём</button>`;
};
SHEETS.tooth = ({ pid, n }) => {
  const p = P(pid), ti = toothInfo(n), st = S.tdraft || {};
  const codes = st.statuses || [], cs = st.cariesS || [], fs = st.fillS || [];
  const hist = S.visits.filter(v => v.patientId === pid && ((v.teeth || []).includes(n) || (v.services || []).some(s => +s.tooth === n))).sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="row"><div class="avatar" style="background:var(--accent);width:52px;height:52px;font-size:20px">${n}</div><div class="grow"><h3>${esc(ti.name)}</h3><div class="sub">${esc(ti.quad)}</div></div></div>
  <div class="section">Состояние</div>
  <div class="stgrid">${STATUSES.map(s => `<button class="stbtn ${codes.includes(s.id) ? 'on' : ''}" data-a="tSt" data-v="${s.id}"><b style="background:${s.color}">${s.code}</b>${s.name}</button>`).join('')}</div>
  ${codes.includes('C') ? `<div class="section">Поверхности кариеса</div><div class="surf">${SURFACES.map(s => `<button class="${cs.includes(s.id) ? 'on' : ''}" data-a="tSurf" data-k="cariesS" data-v="${s.id}" title="${s.name}">${s.code}</button>`).join('')}</div>` : ''}
  ${codes.includes('F') ? `<div class="section">Поверхности пломбы</div><div class="surf">${SURFACES.map(s => `<button class="${fs.includes(s.id) ? 'on f' : ''}" data-a="tSurf" data-k="fillS" data-v="${s.id}" title="${s.name}">${s.code}</button>`).join('')}</div>` : ''}
  ${codes.includes('C') || codes.includes('F') ? `<div class="small muted mt8">${SURFACES.map(s => `${s.code} — ${s.name.split(' (')[0].toLowerCase()}`).join(' · ')}</div>` : ''}
  <div class="section">Подвижность</div><div class="seg">${MOBILITY.map(m => `<button class="${(st.mobility || 0) === m.id ? 'on' : ''}" data-a="tMob" data-v="${m.id}">${m.name}</button>`).join('')}</div>
  <label class="field mt"><span>Заметка по зубу</span><textarea class="inp" id="tnote" placeholder="Например: трещина эмали, наблюдать">${esc(st.note || '')}</textarea></label>
  <div class="btns"><button class="btn sec" data-a="toothVisit" data-v="${n}">${IC.clip}Приём по зубу</button><button class="btn" data-a="tSave">${IC.check}Готово</button></div>
  ${hist.length ? `<div class="section">История лечения зуба</div><div class="list">${hist.map(v => visitItem(v)).join('')}</div>` : ''}`;
};
SHEETS.pickPatient = () => `<h3>Выбор пациента</h3><div class="search mt8 mb8">${IC.search}<input class="inp" type="search" placeholder="ФИО или телефон" data-input="pq" autofocus></div><div id="pqlist">${pickPatientList('')}</div>`;
function pickPatientList(q) {
  q = q.toLowerCase(); const qd = digits(q);
  const list = S.patients.filter(p => !q || fio(p).toLowerCase().includes(q) || (qd.length >= 3 && digits(p.phone).includes(qd))).slice(0, 40);
  return list.length ? `<div class="list">${list.map(p => `<button class="item" data-a="pickedPatient" data-v="${p.id}">${avatar(p, 38)}<div class="grow"><div class="t">${esc(fio(p))}</div><div class="s">${esc(p.phone || '')}</div></div></button>`).join('')}</div>` : empty(IC.users, 'Не найдено');
}
SHEETS.pickSvc = ({ plan }) => `<h3>Услуги из прайса</h3><div class="search mt8 mb8">${IC.search}<input class="inp" type="search" placeholder="Поиск" data-input="svq"></div><div id="svlist">${pickSvcList('', plan)}</div>`;
function pickSvcList(q, plan) {
  q = q.toLowerCase();
  const cats = [...new Set(S.services.map(s => s.category))];
  return cats.map(c => { const it = S.services.filter(s => s.category === c && (!q || s.name.toLowerCase().includes(q))); if (!it.length) return '';
    return `<div class="section">${esc(c)}</div><div class="list">${it.map(s => `<button class="item" data-a="addSvc" data-v="${s.id}" data-plan="${plan ? 1 : ''}"><div class="grow"><div class="t" style="white-space:normal">${esc(s.name)}</div></div><span class="money">${money(s.price)}</span><span style="color:var(--accent2)">${IC.plus.replace('<svg', '<svg width="20" height="20"')}</span></button>`).join('')}</div>`; }).join('');
}
SHEETS.pickDx = () => `<h3>Диагноз по МКБ-10</h3><div class="search mt8 mb8">${IC.search}<input class="inp" type="search" placeholder="Кариес, K04…" data-input="dxq"></div><div id="dxlist">${pickDxList('')}</div>`;
function pickDxList(q) { q = q.toLowerCase(); const l = DIAGNOSES.filter(([c, n]) => !q || n.toLowerCase().includes(q) || c.toLowerCase().includes(q));
  return `<div class="list">${l.map(([c, n]) => `<button class="item" data-a="addDx" data-v="${c}"><div class="grow"><div class="t" style="white-space:normal">${esc(n)}</div><div class="s">${c}</div></div></button>`).join('')}</div>`; }
SHEETS.pickTpl = () => `<h3>Шаблон протокола</h3><div class="small muted mb8">Заполнит пустые поля приёма</div><div class="list">${TEMPLATES.map(t => `<button class="item" data-a="useTpl" data-v="${t.id}"><div class="grow"><div class="t">${esc(t.title)}</div><div class="s">${t.dx}</div></div></button>`).join('')}</div>`;
SHEETS.pickTeeth = () => {
  const d = S.draft, p = P(d.patientId) || {}, child = isChild(p), rows = child ? CHILD_ROWS : ADULT_ROWS, ch = p.chart || {};
  const row = arr => `<div class="jaw ${child ? 'child' : 'adult'}">${arr.map(n => `<button class="tooth ${d.teeth.includes(n) ? 'sel' : ''}" data-a="togTooth" data-v="${n}">${toothInfo(n).upper ? `${toothSVG(n, ch[n])}<span class="no">${n}</span>` : `<span class="no">${n}</span>${toothSVG(n, ch[n])}`}</button>`).join('')}</div>`;
  return `<h3>Выберите зубы</h3><div class="small muted mb8">Можно несколько</div><div class="card">${row(rows.upper)}<div class="midline">верх · низ</div>${row(rows.lower)}</div><button class="btn mt" data-a="closeSheet">Готово${d.teeth.length ? ' · ' + d.teeth.join(', ') : ''}</button>`;
};
SHEETS.payment = ({ pid, visit, amt, id }) => {
  const x = id ? S.payments.find(y => y.id === id) : null;
  return `<h3>${x ? 'Оплата' : 'Принять оплату'}</h3><div class="sub mb8">${esc(fio(P(x ? x.patientId : pid) || {}))}</div>
  <form data-form="payment" data-pid="${x ? x.patientId : pid}" data-visit="${x ? x.visitId || '' : visit || ''}" data-id="${id || ''}">
  <label class="field"><span>Сумма</span><input class="inp" name="amount" type="number" inputmode="decimal" required value="${x ? x.amount : amt || ''}" style="font-size:24px;font-weight:800"></label>
  <div class="grid2"><label class="field"><span>Дата</span><input class="inp" type="date" name="date" value="${x ? x.date : today()}"></label><label class="field"><span>Способ</span><select class="inp" name="method">${Object.entries(PAY_METHODS).map(([k, n]) => `<option value="${k}" ${(x ? x.method : 'card') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <label class="field"><span>Комментарий</span><input class="inp" name="note" value="${esc(x ? x.note || '' : '')}" placeholder="Например: предоплата за коронку"></label>
  <button class="btn" type="submit">${IC.check}${x ? 'Сохранить' : 'Принять'}</button>${x ? `<button class="btn danger mt" type="button" data-a="delPay" data-v="${x.id}">${IC.trash}Удалить оплату</button>` : ''}</form>`;
};
SHEETS.svcEdit = ({ id }) => {
  const s = id ? svcById(id) : { category: 'Терапия', name: '', price: '', sets: '' };
  const cats = [...new Set(S.services.map(x => x.category))];
  return `<h3>${id ? 'Услуга' : 'Новая услуга'}</h3><form data-form="svc" data-id="${id || ''}" class="mt8">
  <label class="field"><span>Название</span><input class="inp" name="name" required value="${esc(s.name)}"></label>
  <div class="grid2"><label class="field"><span>Цена</span><input class="inp" name="price" type="number" inputmode="numeric" required value="${s.price}"></label>
  <label class="field"><span>Раздел</span><input class="inp" name="category" list="cats" value="${esc(s.category)}"><datalist id="cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label></div>
  <label class="field"><span>После выполнения на зубе отметить</span><select class="inp" name="sets"><option value="">— ничего —</option>${STATUSES.map(x => `<option value="${x.id}" ${s.sets === x.id ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>
  <button class="btn" type="submit">${IC.check}Сохранить</button>${id ? `<button class="btn danger mt" type="button" data-a="delSvc" data-v="${id}">${IC.trash}Удалить</button>` : ''}</form>`;
};
SHEETS.file = ({ id }) => `<div id="fileview">Загрузка…</div>`;

// =================== Действия ===================
const A = {
  tab: e => setTab(e.dataset.v), back: () => back(), go: e => go(e.dataset.v), closeSheet: () => { closeSheet(); render(); },
  today: () => { S.date = today(); render(); }, week: e => { S.date = addDays(S.date, +e.dataset.v); render(); }, pickDay: e => { S.date = e.dataset.v; render(); },
  newAppt: e => { S.draft = null; go('apptForm', { date: S.date, time: e.dataset.v && e.dataset.v.includes(':') ? e.dataset.v : '', patientId: e.dataset.p || '' }); },
  apptSheet: e => openSheet('appt', { id: e.dataset.v }),
  editAppt: e => { S.draft = null; go('apptForm', { id: e.dataset.v }); },
  dur: e => { S.draft.duration = +e.dataset.v; render(); }, purpose: e => { S.draft.purpose = S.draft.purpose === e.dataset.v ? '' : e.dataset.v; render(); },
  apStatus: e => { S.draft.status = e.dataset.v; render(); },
  pickPatient: () => openSheet('pickPatient'),
  pickedPatient: e => { const top = S.stack.at(-1); S.draft.patientId = e.dataset.v; closeSheet(); render(); },
  async saveAppt() {
    const d = S.draft;
    if (!d.patientId) {
      if (!d.newName.trim()) return toast('Выберите или введите пациента');
      const [last, first, mid] = d.newName.trim().split(/\s+/);
      const p = { id: DB.uid(), lastName: last || '', firstName: first || '', middleName: mid || '', phone: d.newPhone, createdAt: new Date().toISOString(), chart: {} };
      await DB.put('patients', p); S.patients.push(p); S.patients.sort((a, b) => fio(a).localeCompare(fio(b), 'ru')); d.patientId = p.id;
    }
    const a = { id: d.id, patientId: d.patientId, date: d.date, start: d.start, duration: +d.duration, purpose: d.purpose, status: d.status, note: d.note };
    await DB.put('appointments', a); S.appts = S.appts.filter(x => x.id !== a.id).concat(a);
    S.date = a.date; toast('Запись сохранена'); S.draft = null; S.stack = []; S.tab = 'schedule'; render();
  },
  async delAppt(e) { if (!confirm('Удалить запись?')) return; await DB.del('appointments', e.dataset.v); S.appts = S.appts.filter(x => x.id !== e.dataset.v); S.draft = null; S.stack = []; render(); toast('Запись удалена'); },
  async setApSt(e) { const a = S.appts.find(x => x.id === e.dataset.v); a.status = e.dataset.s; await DB.put('appointments', a); closeSheet(); render(); toast(APPT_ST[a.status].name); },
  startVisit(e) { const a = S.appts.find(x => x.id === e.dataset.v); if (a.status !== 'done') { a.status = 'arrived'; DB.put('appointments', a); } S.draft = null; go('visitForm', { patientId: a.patientId, apptId: a.id }); },
  call: e => { if (!e.dataset.v) return toast('Телефон не указан'); location.href = 'tel:' + e.dataset.v.replace(/[^\d+]/g, ''); },
  wa: e => { const p = P(e.dataset.v); if (!p || !p.phone) return toast('Телефон не указан'); window.open('https://wa.me/' + waPhone(p.phone), '_blank'); },
  remind: e => { const a = S.appts.find(x => x.id === e.dataset.v), p = P(a.patientId) || {}; if (!p.phone) return toast('Телефон не указан');
    const txt = (S.settings.reminder || '').replace('{имя}', [p.firstName, p.middleName].filter(Boolean).join(' ') || fio(p)).replace('{врач}', S.settings.doctor || '').replace('{дата}', fmtD(a.date)).replace('{время}', a.start);
    window.open('https://wa.me/' + waPhone(p.phone) + '?text=' + encodeURIComponent(txt), '_blank'); },
  // пациенты
  newPatient: () => { S.draft = null; go('patientForm', {}); },
  editPatient: e => { S.draft = null; go('patientForm', { id: e.dataset.v }); },
  openPatient: e => { if (!e.dataset.v) return; S.draft = null; closeSheet(); go('patient', { id: e.dataset.v, tab: e.dataset.t || 'chart' }); },
  pFilter: e => { S.pFilter = e.dataset.v; render(); },
  ptab: e => { S.stack.at(-1).params.tab = e.dataset.v; render(); },
  async savePatient() {
    const d = S.draft; if (!(d.lastName || '').trim() && !(d.firstName || '').trim()) return toast('Укажите фамилию или имя');
    ['lastName', 'firstName', 'middleName'].forEach(k => { if (d[k]) d[k] = d[k].trim().replace(/^./, c => c.toUpperCase()); });
    await DB.put('patients', d); S.patients = S.patients.filter(p => p.id !== d.id).concat(d); S.patients.sort((a, b) => fio(a).localeCompare(fio(b), 'ru'));
    const isNew = S.stack.at(-1).params.id == null; S.draft = null; S.stack.pop();
    if (isNew) go('patient', { id: d.id, tab: 'chart' }); else render(); toast('Сохранено');
  },
  async delPatient(e) {
    const id = e.dataset.v; if (!confirm('Удалить пациента и всю его историю (приёмы, оплаты, снимки)? Это нельзя отменить.')) return;
    for (const st of ['appointments', 'visits', 'payments', 'plans', 'files']) for (const r of await DB.byPatient(st, id)) await DB.del(st, r.id);
    await DB.del('patients', id); await loadAll(); S.stack = []; S.tab = 'patients'; render(); toast('Пациент удалён');
  },
  chartMode: async e => { const p = P(S.stack.at(-1).params.id); p.chartMode = e.dataset.v; await DB.put('patients', p); render(); },
  tooth: e => { const pid = S.stack.at(-1).params.id; const p = P(pid); S.tdraft = JSON.parse(JSON.stringify((p.chart || {})[e.dataset.v] || { statuses: [] })); S.tdraft.statuses = S.tdraft.statuses || []; openSheet('tooth', { pid, n: +e.dataset.v }); applyTDraft(); },
  tSt: e => { const s = S.tdraft, id = e.dataset.v; saveNote();
    if (s.statuses.includes(id)) s.statuses = s.statuses.filter(x => x !== id); else { if (['O', 'IM'].includes(id)) s.statuses = [id]; else s.statuses = s.statuses.filter(x => !['O', 'IM'].includes(x)).concat(id); }
    renderSheet(); applyTDraft(); },
  tSurf: e => { const s = S.tdraft, k = e.dataset.k; saveNote(); s[k] = s[k] || []; s[k] = s[k].includes(e.dataset.v) ? s[k].filter(x => x !== e.dataset.v) : s[k].concat(e.dataset.v); renderSheet(); applyTDraft(); },
  tMob: e => { saveNote(); S.tdraft.mobility = +e.dataset.v; renderSheet(); applyTDraft(); },
  async tSave() { saveNote(); const { pid, n } = S.sheet.params, p = P(pid); p.chart = p.chart || {};
    const s = S.tdraft; if (!s.statuses.length && !s.mobility && !s.note) delete p.chart[n]; else p.chart[n] = s;
    await DB.put('patients', p); closeSheet(); render(); },
  toothVisit: async e => { await A.tSave(); S.draft = null; go('visitForm', { patientId: S.stack.at(-1).params.id, teeth: [+e.dataset.v] }); },
  // приёмы
  newVisit: e => { S.draft = null; go('visitForm', { patientId: e.dataset.p }); },
  openVisit: e => { closeSheet(); S.draft = null; go('visit', { id: e.dataset.v }); },
  editVisit: e => { S.draft = null; go('visitForm', { id: e.dataset.v }); },
  pickTeeth: () => openSheet('pickTeeth'),
  togTooth: e => { const n = +e.dataset.v, d = S.draft; d.teeth = d.teeth.includes(n) ? d.teeth.filter(x => x !== n) : d.teeth.concat(n).sort((a, b) => a - b); renderSheet(); },
  pickDx: () => openSheet('pickDx'),
  addDx: e => { const [code, name] = DIAGNOSES.find(x => x[0] === e.dataset.v); if (!S.draft.dx.some(x => x.code === code)) S.draft.dx.push({ code, name }); closeSheet(); render(); },
  rmDx: e => { S.draft.dx.splice(+e.dataset.v, 1); render(); },
  pickTpl: () => openSheet('pickTpl'),
  useTpl: e => { const t = TEMPLATES.find(x => x.id === e.dataset.v), d = S.draft, teeth = d.teeth.join(', ') || '…';
    for (const k of ['complaints', 'objective', 'treatment', 'recommendations']) if (!d[k]) d[k] = t[k].replaceAll('{t}', teeth);
    if (!d.dx.some(x => x.code === t.dx)) { const dx = DIAGNOSES.find(x => x[0] === t.dx); if (dx) d.dx.push({ code: dx[0], name: dx[1] }); }
    closeSheet(); render(); toast('Шаблон применён'); },
  pickSvc: e => openSheet('pickSvc', { plan: !!e.dataset.plan }),
  addSvc: e => { const s = svcById(e.dataset.v), d = S.draft;
    if (e.dataset.plan) d.items.push({ sid: s.id, name: s.name, price: s.price, qty: 1, tooth: '', done: false });
    else d.services.push({ sid: s.id, name: s.name, price: s.price, qty: 1, tooth: d.teeth.length === 1 ? d.teeth[0] : (d.teeth[0] || '') });
    toast('Добавлено: ' + s.name); },
  svcQty: e => { const s = S.draft.services[+e.dataset.v]; s.qty += +e.dataset.d; if (s.qty <= 0) S.draft.services.splice(+e.dataset.v, 1); render(); },
  payFull: () => { const d = S.draft; d.payNow = Math.round(sum(d.services, s => s.price * s.qty) * (1 - (+d.discount || 0) / 100)); render(); },
  async saveVisit() {
    const d = S.draft; if (!d.services.length && !d.dx.length && !d.treatment && !d.complaints) return toast('Заполните протокол или добавьте услуги');
    const total = Math.round(sum(d.services, s => s.price * s.qty) * (1 - (+d.discount || 0) / 100));
    const v = { id: d.id, patientId: d.patientId, appointmentId: d.appointmentId, date: d.date, time: d.time, teeth: d.teeth, dx: d.dx, services: d.services, discount: +d.discount || 0, total,
      complaints: d.complaints, anamnesis: d.anamnesis, objective: d.objective, treatment: d.treatment, recommendations: d.recommendations };
    await DB.put('visits', v); S.visits = S.visits.filter(x => x.id !== v.id).concat(v);
    if (+d.payNow > 0) { const pay = { id: DB.uid(), patientId: v.patientId, visitId: v.id, date: v.date, amount: +d.payNow, method: d.payMethod, note: '' }; await DB.put('payments', pay); S.payments.push(pay); }
    if (d.updateChart) await updateChartFromVisit(v);
    if (d.appointmentId) { const a = S.appts.find(x => x.id === d.appointmentId); if (a) { a.status = 'done'; await DB.put('appointments', a); } }
    S.draft = null; S.stack.pop(); if (!S.stack.length || S.stack.at(-1).view !== 'patient') go('patient', { id: v.patientId, tab: 'visits' }); else { S.stack.at(-1).params.tab = 'visits'; render(); }
    toast('Приём сохранён');
  },
  async delVisit(e) { if (!confirm('Удалить приём? Оплаты по нему тоже удалятся.')) return; const id = e.dataset.v;
    for (const x of S.payments.filter(y => y.visitId === id)) await DB.del('payments', x.id);
    await DB.del('visits', id); S.visits = S.visits.filter(x => x.id !== id); S.payments = S.payments.filter(x => x.visitId !== id); back(); toast('Приём удалён'); },
  shareVisit: e => shareText(visitText(S.visits.find(x => x.id === e.dataset.v))),
  printVisit: e => printVisit(S.visits.find(x => x.id === e.dataset.v)),
  // оплаты
  payment: e => openSheet('payment', { pid: e.dataset.p, visit: e.dataset.visit, amt: e.dataset.amt }),
  payEdit: e => openSheet('payment', { id: e.dataset.v }),
  async delPay(e) { if (!confirm('Удалить оплату?')) return; await DB.del('payments', e.dataset.v); S.payments = S.payments.filter(x => x.id !== e.dataset.v); closeSheet(); render(); },
  // планы
  newPlan: e => { S.draft = null; go('planForm', { patientId: e.dataset.p }); },
  openPlan: e => { S.draft = null; go('planForm', { id: e.dataset.v }); },
  planQty: e => { const it = S.draft.items[+e.dataset.v]; it.qty += +e.dataset.d; if (it.qty <= 0) S.draft.items.splice(+e.dataset.v, 1); render(); },
  async savePlan() { const d = S.draft; await DB.put('plans', d); S.plans = S.plans.filter(x => x.id !== d.id).concat(d); S.draft = null; S.stack.pop(); if (S.stack.at(-1)) S.stack.at(-1).params.tab = 'plans'; render(); toast('План сохранён'); },
  async delPlan(e) { if (!confirm('Удалить план?')) return; await DB.del('plans', e.dataset.v); S.plans = S.plans.filter(x => x.id !== e.dataset.v); S.draft = null; back(); },
  sharePlan: () => { const d = S.draft, p = P(d.patientId) || {}; shareText(`${S.settings.clinic || 'Стоматология'} · ${S.settings.doctor}\n${d.title} — ${fio(p)}\n\n${d.items.map((i, k) => `${k + 1}. ${i.name}${i.tooth ? ' (зуб ' + i.tooth + ')' : ''}${i.qty > 1 ? ' ×' + i.qty : ''} — ${money(i.price * i.qty)}`).join('\n')}\n\nИтого: ${money(sum(d.items, i => i.price * i.qty))}${d.note ? '\n\n' + d.note : ''}`); },
  // финансы
  fPeriod: e => { S.fPeriod = e.dataset.v; render(); },
  fShift: e => { const n = +e.dataset.v, a = parseD(S.fAnchor);
    if (S.fPeriod === 'day') S.fAnchor = addDays(S.fAnchor, n); else if (S.fPeriod === 'week') S.fAnchor = addDays(S.fAnchor, 7 * n);
    else if (S.fPeriod === 'month') S.fAnchor = ymd(new Date(a.getFullYear(), a.getMonth() + n, 1)); else S.fAnchor = ymd(new Date(a.getFullYear() + n, 0, 1)); render(); },
  // прайс
  svcEdit: e => openSheet('svcEdit', { id: e.dataset.v }),
  async delSvc(e) { if (!confirm('Удалить услугу из прайса?')) return; await DB.del('services', e.dataset.v); S.services = S.services.filter(x => x.id !== e.dataset.v); closeSheet(); render(); },
  // файлы
  async viewFile(e) { const f = await DB.get('files', e.dataset.v); const url = S.fileUrls[f.id] || URL.createObjectURL(f.blob);
    const v = document.createElement('div'); v.className = 'viewer'; v.innerHTML = `<img src="${url}" alt=""><button class="iconbtn" aria-label="Закрыть">${IC.x}</button><button class="iconbtn" style="right:64px" aria-label="Удалить" data-del="1">${IC.trash}</button>`;
    v.addEventListener('click', async ev => { if (ev.target.closest('[data-del]')) { if (!confirm('Удалить снимок?')) return; await DB.del('files', f.id); v.remove(); loadFiles(f.patientId); return; } v.remove(); });
    document.body.appendChild(v); },
  // настройки
  theme: e => { S.draft.theme = e.dataset.v; S.settings.theme = e.dataset.v; applyTheme(); render(); },
  async saveSettings() { S.settings = { ...S.settings, ...S.draft, slot: +S.draft.slot || 30, id: 'main' }; await DB.put('settings', S.settings); S.draft = null; back(); toast('Настройки сохранены'); },
  async pinOn() { const v = $('#newpin').value; if (!/^\d{4}$/.test(v)) return toast('PIN — 4 цифры'); S.settings.pinHash = await hashPin(v); await DB.put('settings', S.settings); S.unlocked = true; if (S.draft) S.draft.pinHash = S.settings.pinHash; render(); toast('PIN-код включён'); },
  async pinOff() { S.settings.pinHash = ''; if (S.draft) S.draft.pinHash = ''; await DB.put('settings', S.settings); render(); toast('PIN-код отключён'); },
  lockNow: () => { S.unlocked = false; S.pin = ''; render(); },
  async pinKey(e) { const k = e.dataset.v; if (k === '⌫') S.pin = S.pin.slice(0, -1); else if (S.pin.length < 4) S.pin += k; render();
    if (S.pin.length === 4) { if (await hashPin(S.pin) === S.settings.pinHash) { S.unlocked = true; S.pin = ''; render(); } else { S.pin = ''; setTimeout(() => { render(); toast('Неверный PIN'); }, 150); } } },
  // резерв
  async export() { const data = await DB.exportAll(); const blob = new Blob([JSON.stringify(data)], { type: 'application/json' }); const name = `dentkarta-${today()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Резервная копия ДентКарты' }); return; } catch (err) { if (err.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); toast('Файл сохранён'); },
  async demo() { if (!confirm('Добавить демо-пациентов, записи и приёмы?')) return; await loadDemo(); await loadAll(); render(); toast('Демо-данные добавлены'); },
  async wipe() { if (!confirm('Удалить ВСЕ данные приложения? Сначала сделайте резервную копию!')) return; if (!confirm('Точно удалить всё безвозвратно?')) return;
    for (const s of DB.STORES) await DB.clear(s); await loadAll(); S.stack = []; S.tab = 'schedule'; render(); toast('Данные удалены'); },
};
const A2 = { // change-события у select/checkbox/input внутри списков
  svcTooth: e => { S.draft.services[+e.dataset.v].tooth = e.value ? +e.value : ''; },
  planDone: e => { S.draft.items[+e.dataset.v].done = e.checked; render(); },
  planTooth: e => { S.draft.items[+e.dataset.v].tooth = e.value; },
};
function saveNote() { const n = $('#tnote'); if (n && S.tdraft) S.tdraft.note = n.value; }
function applyTDraft() { /* предпросмотр уже отражён в шторке */ }

async function updateChartFromVisit(v) {
  const p = P(v.patientId); if (!p) return; p.chart = p.chart || {};
  const DX_ST = { 'K02': 'C', 'K04.0': 'P', 'K04.1': 'P', 'K04.4': 'Pt', 'K04.5': 'Pt', 'K04.6': 'Pt', 'K04.7': 'Pt', 'K04.8': 'Pt', 'K08.3': 'R', 'K05.2': 'PA', 'K05.3': 'PA', 'S02.5': 'CR', 'K01.1': 'RT' };
  const setSt = (n, id) => { const t = p.chart[n] = p.chart[n] || { statuses: [] }; t.statuses = t.statuses || [];
    if (['O', 'IM', 'B'].includes(id)) { t.statuses = [id]; return; }
    t.statuses = t.statuses.filter(x => !['O', 'IM', 'B'].includes(x)); if (!t.statuses.includes(id)) t.statuses.push(id); };
  const cure = (n, id) => { const t = p.chart[n] = p.chart[n] || { statuses: [] }; t.statuses = t.statuses || [];
    if (['O', 'IM', 'B'].includes(id)) { t.statuses = [id]; t.cariesS = []; t.fillS = []; return; }
    t.statuses = t.statuses.filter(x => !['C', 'P', 'Pt', 'CR', ...(id === 'TF' ? [] : ['TF'])].includes(x));
    if (id === 'F' && t.cariesS && t.cariesS.length) { t.fillS = [...new Set([...(t.fillS || []), ...t.cariesS])]; t.cariesS = []; }
    if (!t.statuses.includes(id)) t.statuses.push(id); if (id === 'E' && !t.statuses.includes('F')) t.statuses.push('F'); };
  for (const d of v.dx || []) { const st = DX_ST[d.code] || DX_ST[d.code.slice(0, 3)]; if (st) for (const n of v.teeth || []) setSt(n, st); }
  for (const s of v.services || []) { const sv = svcById(s.sid); if (sv && sv.sets && s.tooth) cure(+s.tooth, sv.sets); }
  await DB.put('patients', p);
}
function visitText(v) {
  const p = P(v.patientId) || {};
  return [`${S.settings.clinic || 'Стоматологический приём'}${S.settings.doctor ? ' · врач ' + S.settings.doctor : ''}`, `Пациент: ${fio(p)}`, `Дата: ${fmtD(v.date)}`,
    (v.teeth || []).length ? `Зубы: ${v.teeth.join(', ')}` : '', (v.dx || []).length ? `Диагноз: ${v.dx.map(d => `${d.name} (${d.code})`).join('; ')}` : '',
    v.treatment ? `\nЛечение: ${v.treatment}` : '', v.recommendations ? `\nРекомендации: ${v.recommendations}` : '',
    (v.services || []).length ? `\nУслуги:\n${v.services.map(s => `— ${s.name}${s.tooth ? ' (' + s.tooth + ')' : ''}${s.qty > 1 ? ' ×' + s.qty : ''}: ${money(s.price * s.qty)}`).join('\n')}\nИтого: ${money(v.total)}` : ''].filter(Boolean).join('\n');
}
async function shareText(t) { if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(t); toast('Текст скопирован'); } catch { prompt('Скопируйте текст', t); } }
function printVisit(v) {
  const p = P(v.patientId) || {}, w = window.open('', '_blank'); if (!w) return toast('Разрешите всплывающие окна');
  const row = (k, val) => val ? `<h4>${k}</h4><p>${esc(val).replace(/\n/g, '<br>')}</p>` : '';
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Приём ${fmtDShort(v.date)} — ${esc(fio(p))}</title><style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:720px;margin:30px auto;padding:0 20px;color:#111;line-height:1.45}h1{font-size:20px;margin:0}h4{margin:16px 0 4px;font-size:13px;text-transform:uppercase;color:#555}p{margin:0}table{width:100%;border-collapse:collapse;margin-top:6px}td{border-bottom:1px solid #ddd;padding:6px 0}td:last-child{text-align:right}.muted{color:#666;font-size:14px}</style></head><body>
  <h1>${esc(S.settings.clinic || 'Медицинская карта стоматологического пациента')}</h1><div class="muted">${esc([S.settings.address, S.settings.phone].filter(Boolean).join(' · '))}</div><hr>
  <p><b>Пациент:</b> ${esc(fio(p))}${p.birth ? ', ' + fmtD(p.birth) + ' г.р.' : ''}</p><p><b>Дата приёма:</b> ${fmtD(v.date)} ${v.time || ''}</p><p><b>Врач:</b> ${esc(S.settings.doctor || '')}</p>
  ${p.allergies ? `<p><b>Аллергоанамнез:</b> ${esc(p.allergies)}</p>` : ''}${(v.teeth || []).length ? `<p><b>Зубы:</b> ${v.teeth.join(', ')}</p>` : ''}
  ${(v.dx || []).length ? `<h4>Диагноз</h4><p>${v.dx.map(d => esc(d.name) + ' (' + d.code + ')').join('<br>')}</p>` : ''}
  ${row('Жалобы', v.complaints)}${row('Анамнез заболевания', v.anamnesis)}${row('Объективно', v.objective)}${row('Лечение', v.treatment)}${row('Рекомендации', v.recommendations)}
  ${(v.services || []).length ? `<h4>Оказанные услуги</h4><table>${v.services.map(s => `<tr><td>${esc(s.name)}${s.tooth ? ' (' + s.tooth + ')' : ''}${s.qty > 1 ? ' ×' + s.qty : ''}</td><td>${money(s.price * s.qty)}</td></tr>`).join('')}${v.discount ? `<tr><td>Скидка</td><td>${v.discount}%</td></tr>` : ''}<tr><td><b>Итого</b></td><td><b>${money(v.total)}</b></td></tr></table>` : ''}
  <p style="margin-top:40px">Врач ______________ ${esc(S.settings.doctor || '')}</p><script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}

// =================== Формы (submit) ===================
const F = {
  async payment(fd, form) {
    const id = form.dataset.id;
    const x = { id: id || DB.uid(), patientId: form.dataset.pid, visitId: form.dataset.visit || '', date: fd.get('date') || today(), amount: +fd.get('amount'), method: fd.get('method'), note: fd.get('note') };
    if (!(x.amount > 0)) return toast('Введите сумму');
    await DB.put('payments', x); S.payments = S.payments.filter(y => y.id !== x.id).concat(x); closeSheet(); render(); toast('Оплата ' + money(x.amount) + ' принята');
  },
  async svc(fd, form) {
    const id = form.dataset.id, s = { ...(id ? svcById(id) : { id: DB.uid() }), name: fd.get('name').trim(), price: +fd.get('price'), category: fd.get('category').trim() || 'Прочее', sets: fd.get('sets') };
    await DB.put('services', s); S.services = S.services.filter(x => x.id !== s.id).concat(s); closeSheet(); render(); toast('Сохранено');
  },
};

// =================== События ===================
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const fn = A[el.dataset.a]; if (fn) { e.preventDefault(); fn(el); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.bind && S.draft) {
    const v = el.type === 'checkbox' ? el.checked : el.value;
    S.draft[el.dataset.bind] = v;
    if (el.dataset.rerender) { clearTimeout(el._t); el._t = setTimeout(() => { const pos = el.selectionStart; render(); }, 600); }
  }
  if (el.dataset.input === 'q') { S.q = el.value; $('#plist').innerHTML = patientList(); }
  if (el.dataset.input === 'sq') { S.sq = el.value; const y = window.scrollY; const keep = el.value; render(); const i = document.querySelector('[data-input="sq"]'); i.focus(); i.setSelectionRange(keep.length, keep.length); window.scrollTo(0, y); }
  if (el.dataset.input === 'pq') $('#pqlist').innerHTML = pickPatientList(el.value);
  if (el.dataset.input === 'svq') $('#svlist').innerHTML = pickSvcList(el.value, S.sheet.params.plan);
  if (el.dataset.input === 'dxq') $('#dxlist').innerHTML = pickDxList(el.value);
  if (el.dataset.a2 === 'planTooth') A2.planTooth(el);
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.a2 && A2[el.dataset.a2]) A2[el.dataset.a2](el);
  if (el.dataset.bind && S.draft && el.tagName === 'SELECT') S.draft[el.dataset.bind] = el.value;
  if (el.dataset.file) {
    const pid = el.dataset.file;
    for (const file of el.files) {
      const blob = await shrinkImage(file);
      await DB.put('files', { id: DB.uid(), patientId: pid, name: file.name, date: today(), note: prompt('Подпись к снимку (например: RVG 36, ОПТГ)', '') || '', blob });
    }
    loadFiles(pid); toast('Снимки добавлены');
  }
  if (el.dataset.import && el.files[0]) {
    try { const json = JSON.parse(await el.files[0].text()); if (!confirm(`Восстановить копию от ${json.exportedAt ? fmtD(json.exportedAt.slice(0, 10)) : '?'}? Текущие данные будут заменены.`)) return;
      await DB.importAll(json); await loadAll(); S.stack = []; S.tab = 'patients'; render(); toast('Данные восстановлены'); }
    catch (err) { toast('Не удалось: ' + err.message); }
  }
});
document.addEventListener('submit', e => {
  const form = e.target.closest('[data-form]'); if (!form) return; e.preventDefault();
  F[form.dataset.form](new FormData(form), form);
});
// после рендера карточки пациента — подгружаем снимки
const _render = render;
render = function (push) { _render(push); const top = S.stack.at(-1); if (top && top.view === 'patient' && top.params.tab === 'files') loadFiles(top.params.id); };

async function shrinkImage(file) {
  try {
    const bmp = await createImageBitmap(file); const max = 2000, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', .88));
  } catch { return file; }
}

// =================== Демо-данные ===================
async function loadDemo() {
  const ppl = [
    ['Сафина', 'Алия', 'Ринатовна', '1991-03-14', 'f', '+7 917 245-11-02', 'Лидокаин', ''],
    ['Гарипов', 'Тимур', 'Айратович', '1985-11-02', 'm', '+7 927 410-33-87', '', 'Гипертония'],
    ['Иванова', 'Мария', 'Сергеевна', '1998-07-21', 'f', '+7 903 118-90-45', '', ''],
    ['Хасанов', 'Амир', 'Ильдарович', '2016-05-09', 'm', '+7 917 300-12-12', '', ''],
    ['Петров', 'Дмитрий', 'Олегович', '1972-01-30', 'm', '+7 960 555-21-90', 'Пенициллин', 'Сахарный диабет 2 типа'],
    ['Закирова', 'Лейсан', 'Маратовна', '1994-12-05', 'f', '+7 987 222-44-10', '', ''],
  ];
  const svc = n => S.services.find(s => s.name.startsWith(n)) || S.services[0];
  const ids = [];
  for (const [l, f, m, b, g, ph, al, ch] of ppl) { const p = { id: DB.uid(), lastName: l, firstName: f, middleName: m, birth: b, gender: g, phone: ph, allergies: al, chronic: ch, createdAt: addDays(today(), -60) + 'T10:00:00', chart: {} }; await DB.put('patients', p); ids.push(p); }
  ids[0].chart = { 16: { statuses: ['F'], fillS: ['O', 'M'] }, 26: { statuses: ['C'], cariesS: ['O'] }, 36: { statuses: ['E', 'F', 'K'] }, 46: { statuses: ['O'] }, 18: { statuses: ['RT'] } };
  ids[1].chart = { 11: { statuses: ['K'] }, 21: { statuses: ['K'] }, 37: { statuses: ['Pt'] }, 47: { statuses: ['IM'] }, 31: { statuses: ['PA'], mobility: 1 }, 41: { statuses: ['PA'], mobility: 1 } };
  ids[3].chartMode = 'child'; ids[3].chart = { 74: { statuses: ['C'] }, 84: { statuses: ['F'] } };
  for (const p of ids) await DB.put('patients', p);
  const visits = [
    [0, -20, ['K02.1'], [16], [['Инфильтрационная', 16], ['Лечение среднего кариеса', 16]], 'caries'],
    [1, -14, ['K04.5'], [37], [['Проводниковая', 37], ['Лечение периодонтита', 37]], 'periodontitis'],
    [2, -10, ['K03.6'], [], [['Профессиональная гигиена', '']], 'hygiene'],
    [4, -5, ['K08.3'], [46], [['Инфильтрационная', 46], ['Удаление зуба сложное', 46]], 'extraction'],
    [5, -2, ['K02.1'], [24], [['Лечение глубокого кариеса', 24]], 'caries'],
  ];
  for (const [pi, dd, dx, teeth, ss, tpl] of visits) {
    const t = TEMPLATES.find(x => x.id === tpl), services = ss.map(([n, tooth]) => { const s = svc(n); return { sid: s.id, name: s.name, price: s.price, qty: 1, tooth }; });
    const total = sum(services, s => s.price), date = addDays(today(), dd), v = { id: DB.uid(), patientId: ids[pi].id, date, time: '11:00', teeth, dx: dx.map(c => ({ code: c, name: DIAGNOSES.find(x => x[0] === c)[1] })), services, discount: 0, total,
      complaints: t.complaints.replaceAll('{t}', teeth.join(', ')), anamnesis: '', objective: t.objective.replaceAll('{t}', teeth.join(', ')), treatment: t.treatment.replaceAll('{t}', teeth.join(', ')), recommendations: t.recommendations };
    await DB.put('visits', v);
    await DB.put('payments', { id: DB.uid(), patientId: v.patientId, visitId: v.id, date, amount: pi === 1 ? total - 3000 : total, method: pi % 2 ? 'cash' : 'card', note: '' });
  }
  const ap = [[0, 0, '10:00', 60, 'Лечение кариеса', 'confirmed'], [2, 0, '11:30', 30, 'Контроль', 'planned'], [1, 0, '14:00', 90, 'Лечение каналов', 'planned'], [3, 0, '16:00', 30, 'Консультация', 'planned'],
    [5, 1, '09:30', 60, 'Профгигиена', 'planned'], [4, 1, '12:00', 60, 'Имплантация', 'planned'], [0, 2, '17:00', 45, 'Лечение кариеса', 'planned']];
  for (const [pi, dd, st, du, pu, sts] of ap) await DB.put('appointments', { id: DB.uid(), patientId: ids[pi].id, date: addDays(today(), dd), start: st, duration: du, purpose: pu, status: sts, note: '' });
  await DB.put('plans', { id: DB.uid(), patientId: ids[1].id, title: 'Комплексное лечение', createdAt: new Date().toISOString(), note: 'Этапы по 2–3 недели.', items: [
    { sid: svc('Лечение периодонтита').id, name: svc('Лечение периодонтита').name, price: svc('Лечение периодонтита').price, qty: 1, tooth: '37', done: true },
    { sid: svc('Коронка из диоксида').id, name: svc('Коронка из диоксида').name, price: svc('Коронка из диоксида').price, qty: 1, tooth: '37', done: false },
    { sid: svc('Закрытый кюретаж').id, name: svc('Закрытый кюретаж').name, price: svc('Закрытый кюретаж').price, qty: 6, tooth: '31-43', done: false }] });
}

// =================== Запуск ===================
(async () => {
  try { await loadAll(); } catch (err) { $('#app').innerHTML = `<div class="screen"><div class="card">Не удалось открыть базу данных: ${esc(err.message)}. Откройте приложение не в режиме «Инкогнито».</div></div>`; return; }
  S.ready = true; render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.settings.pinHash) { S.hiddenAt = Date.now(); } else if (S.hiddenAt && Date.now() - S.hiddenAt > 5 * 60 * 1000) { S.unlocked = false; S.hiddenAt = 0; render(); } });
})();
