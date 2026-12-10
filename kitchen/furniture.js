// Корпусная мебель: шкафы распашные и купе, комоды, тумбы, стеллажи, прихожие, мебель для ванной.
// Изделие собирается из вертикальных секций (колонок), каждая секция — стопка ячеек снизу вверх:
// дверь, ящики, открытая ниша, стекло, зеркало, откидная створка, штанга…
// Отсюда же — деталировка, цена, закупка и себестоимость в тех же форматах, что у кухни,
// поэтому раскрой, листы и PDF работают без отдельного кода.
import { BODIES, EDGES, BACKS, FACADES, FINISHES, DECORS, HINGES, RUNNERS, HANDLES, HANDLE_FINISHES, RADII, PRICES, COST } from './config.js';
import { find, handleUnitPrice, hingesFor } from './model.js';
import { DS_DEF, normDS, DOOR_LIMITS, STAIR_LIMITS, doorCutList, stairCutList, doorPrice, stairPrice, doorPurchase, stairPurchase, dsCost, doorChecks, stairChecks, doorText, stairText } from './doorstair.js';

// ── Справочники ─────────────────────────────────────────────
// Ячейки секции. front — какой фасад: door / glass / mirror / drawer / flap / lift / shoe / null (открыто)
export const CELLS = {
  door:    { name: 'Дверь, полки',        short: 'Дверь',    front: 'door',   n: [0, 6, 2], nName: 'полок' },
  rod:     { name: 'Дверь, штанга',       short: 'Штанга',   front: 'door',   rod: true },
  glass:   { name: 'Стеклянная дверь',    short: 'Стекло',   front: 'glass',  n: [0, 6, 2], nName: 'полок' },
  mirror:  { name: 'Зеркальная дверь',    short: 'Зеркало',  front: 'mirror', n: [0, 6, 2], nName: 'полок' },
  drawers: { name: 'Ящики',               short: 'Ящики',    front: 'drawer', n: [1, 8, 2], nName: 'ящиков' },
  flap:    { name: 'Откидная вниз',       short: 'Откидная', front: 'flap' },
  lift:    { name: 'Подъёмная вверх',     short: 'Подъёмн.', front: 'lift' },
  shoe:    { name: 'Обувница откидная',   short: 'Обувь',    front: 'shoe' },
  shelf:   { name: 'Открытая ниша',       short: 'Ниша',     front: null,     n: [0, 6, 1], nName: 'полок' },
  hang:    { name: 'Открытая штанга',     short: 'Вешала',   front: null,     rod: true },
  hooks:   { name: 'Крючки',              short: 'Крючки',   front: null },
  seat:    { name: 'Сиденье с подушкой',  short: 'Сиденье',  front: null },
  // наполнение Blum / Hettich и хозяйственные ниши
  trash:   { name: 'Мусорная корзина с сортировкой', short: 'Мусор',   front: 'drawer', grp: 'fit', fit: 'trash' },
  laundry: { name: 'Корзина для белья выдвижная',     short: 'Бельё',   front: 'drawer', grp: 'fit', fit: 'laundry' },
  iron:    { name: 'Гладильная доска выдвижная',      short: 'Гладил.', front: 'drawer', grp: 'fit', fit: 'iron' },
  trousers:{ name: 'Брючница выдвижная',              short: 'Брюки',   front: 'door',   grp: 'fit', fit: 'trousers' },
  panto:   { name: 'Пантограф (лифт для одежды)',     short: 'Пантогр.', front: 'door',  grp: 'fit', fit: 'panto', rod: true },
  baskets: { name: 'Сетчатые корзины выдвижные',      short: 'Корзины', front: 'door',   grp: 'fit', fit: 'basket', n: [1, 6, 3], nName: 'корзин' },
  shoerack:{ name: 'Выдвижные полки для обуви',       short: 'Обувь',   front: 'door',   grp: 'fit', fit: 'shoerack', n: [1, 8, 4], nName: 'полок' },
  stemware:{ name: 'Витрина с держателями бокалов',   short: 'Бокалы',  front: 'glass',  grp: 'fit', fit: 'stemware', n: [0, 4, 1], nName: 'полок' },
  wine:    { name: 'Винные ячейки',                   short: 'Вино',    front: null,     grp: 'fit', fit: 'wine' },
  safe:    { name: 'Встроенный сейф',                 short: 'Сейф',    front: 'door',   grp: 'fit', fit: 'safe' },
  vacuum:  { name: 'Ниша для пылесоса и швабр',       short: 'Пылесос', front: 'door',   grp: 'fit', fit: 'vacuum' },
  washer:  { name: 'Ниша под стиральную машину',      short: 'Стирка',  front: null,     grp: 'tech', fit: 'washer' },
  dryer:   { name: 'Ниша под сушильную машину',       short: 'Сушка',   front: null,     grp: 'tech', fit: 'dryer' },
};
// Вставки в ящики (органайзеры Blum Ambia-Line / Hettich OrgaTray)
export const INSERTS = [
  { id: 'none',    name: 'Без вставки',                 price: 0 },
  { id: 'socks',   name: 'Соты для носков и белья',      price: 9000 },
  { id: 'jewelry', name: 'Бархат для украшений',         price: 16000 },
  { id: 'belts',   name: 'Ремни и галстуки',             price: 12000 },
  { id: 'watch',   name: 'Часы и очки (подушечки)',      price: 18000 },
  { id: 'cutlery', name: 'Лоток для приборов',           price: 8000 },
];
// Наполнение: цена за единицу и что пишем в закупку
export const FITS = {
  trash:    { name: 'Мусорная система Hettich Sorto, 2–3 ведра', price: 38000, unit: 'компл.' },
  laundry:  { name: 'Выдвижная корзина для белья Hailo Laundry', price: 28000, unit: 'компл.' },
  iron:     { name: 'Выдвижная гладильная доска Hettich Ironfix', price: 65000, unit: 'шт.' },
  trousers: { name: 'Брючница выдвижная Hettich, с доводчиком',  price: 26000, unit: 'шт.' },
  panto:    { name: 'Пантограф (лифт для одежды) с доводчиком',  price: 32000, unit: 'шт.' },
  basket:   { name: 'Корзина сетчатая выдвижная с направляющими', price: 9000, unit: 'шт.' },
  shoerack: { name: 'Полка для обуви выдвижная, наклонная',      price: 6500, unit: 'шт.' },
  stemware: { name: 'Держатель для бокалов подвесной',           price: 9000, unit: 'шт.' },
  wine:     { name: 'Винные ячейки (решётка из ЛДСП)',           price: 6000, unit: 'компл.' },
  safe:     { name: 'Мебельный сейф с электронным замком',       price: 120000, unit: 'шт.' },
  vacuum:   { name: 'Хоз. ниша: розетка, держатели пылесоса и швабр', price: 15000, unit: 'компл.' },
  washer:   { name: 'Ниша под машину: поддон, вентиляция, розетка', price: 9000, unit: 'компл.' },
  dryer:    { name: 'Ниша под машину: поддон, вентиляция, розетка', price: 9000, unit: 'компл.' },
};
// Где ручка на конкретной ячейке
export const HPOS = [
  { id: 'auto',   name: 'Как у всех' },
  { id: 'top',    name: 'Сверху' },
  { id: 'mid',    name: 'По центру' },
  { id: 'bottom', name: 'Снизу' },
  { id: 'none',   name: 'Без ручки (нажатием)' },
];
export const HPOS_G = [
  { id: 'auto',   name: 'Авто: на уровне руки' },
  { id: 'top',    name: 'Сверху' },
  { id: 'mid',    name: 'По центру' },
  { id: 'bottom', name: 'Снизу' },
];

// Основание
export const BASES = [
  { id: 'plinth',  name: 'Цоколь',                 note: 'Классика, скрывает ножки',    price: 4500, unit: 'м', h: [60, 150, 80] },
  { id: 'cone',    name: 'Ножки деревянные',       note: 'Конусные, мид-сенчури',       price: 3800, unit: 'шт.', h: [100, 300, 160] },
  { id: 'hairpin', name: 'Ножки «шпилька»',        note: 'Металл, лофт',                price: 4200, unit: 'шт.', h: [100, 400, 200] },
  { id: 'square',  name: 'Ножки квадратные',       note: 'Чёрный металл, минимализм',   price: 2600, unit: 'шт.', h: [60, 250, 120] },
  { id: 'brass',   name: 'Ножки латунные',         note: 'Тонкие, ар-деко',             price: 6500, unit: 'шт.', h: [100, 300, 180] },
  { id: 'frame',   name: 'Рама-подстолье',         note: 'Металлический каркас по контуру', price: 26000, unit: 'компл.', h: [60, 400, 150] },
  { id: 'hung',    name: 'Подвесная',              note: 'На скрытых креплениях к стене', price: 3500, unit: 'шт.', h: [100, 1600, 400] },
];
// Крышка / столешница сверху
export const FTOPS = [
  { id: 'body',   name: 'Из ЛДСП корпуса',        price: 0,      t: 0,  decor: null,       note: 'Крышка накладная' },
  { id: 'facade', name: 'В цвет фасадов',         price: 22000,  t: 19, decor: 'facade',   note: 'МДФ, кромка в цвет' },
  { id: 'oak',    name: 'Массив дуба 40 мм',      price: 95000,  t: 40, decor: 'oak',      note: 'Масло-воск' },
  { id: 'walnut', name: 'Шпон ореха 30 мм',       price: 78000,  t: 30, decor: 'walnut',   note: 'Лак матовый' },
  { id: 'stone',  name: 'Искусственный камень',   price: 120000, t: 12, decor: 'white',    note: 'Бесшовный, для ванной' },
  { id: 'marble', name: 'Кварц под мрамор',       price: 180000, t: 20, decor: 'marble',   note: 'Премиум' },
  { id: 'concrete', name: 'Микроцемент',          price: 65000,  t: 20, decor: 'concrete', note: 'Лофт' },
];
// Фрезеровки и отделки фасада для мебели (добавка к цене фасада, за м²)
export const FSTYLES = [
  { id: 'flat',   name: 'Гладкий',               add: 0 },
  { id: 'shaker', name: 'Рамочный (шейкер)',     add: 12000 },
  { id: 'fluted', name: 'Рифлёный',              add: 18000 },
  { id: 'slats',  name: 'Рейки',                 add: 26000 },
  { id: 'cane',   name: 'Венский ротанг',        add: 32000 },
  { id: 'lines',  name: 'Фрезеровка линиями',    add: 9000 },
  { id: 'arch',   name: 'Арка',                  add: 16000 },
  { id: 'vent',   name: 'Рейки с продухом',      add: 30000 },
  { id: 'louver', name: 'Жалюзи (вентиляция)',   add: 34000 },
];
// Двери шкафа-купе
export const SLIDES = [
  { id: 'facade', name: 'В цвет фасадов' },
  { id: 'mirror', name: 'Зеркало' },
  { id: 'combo',  name: 'Фасад + зеркало' },
  { id: 'grid',   name: 'Со вставками 3 части' },
  { id: 'glass',  name: 'Тонированное стекло' },
];
export const FPRICES = {
  slideDoor: 32000,    // система купе: профиль, ролики, направляющие, за дверь
  mirror: 26000,       // зеркало 4 мм с плёнкой, за м²
  tint: 34000,         // тонированное стекло, за м²
  flap: 9000,          // механизм откидной / подъёмной створки
  rod: 3500,           // штанга с держателями
  hooks: 4800,         // планка с крючками
  seat: 18000,         // подушка сиденья с обивкой
  led: 12000,          // подсветка ниш: профиль + лента, за метр
  shoe: 7000,          // механизм обувницы
  labour: 9000,        // сборка корпуса в цеху, за секцию
  lock: 5500,          // мебельный замок (ключ или кодовый)
  tipon: 3800,         // толкатель Blum TIP-ON для фасада без ручки
};

// ── Готовые стили (дизайн одним нажатием) ───────────────────
export const FPRESETS = [
  { id: 'scandi',  name: 'Скандинавский', colors: ['#f2f0ea', '#dcbf93', '#dcbf93'], set: { facadeMat: 'paint', facadeDecor: 'ral9010', style: 'flat', finishF: 'matte', bodyDecor: 'oak-light', top: 'oak', handle: 'knob', handleFinish: 'white', baseLegs: 'cone', radius: 3 } },
  { id: 'japandi', name: 'Japandi',       colors: ['#c49866', '#d9ccba', '#242424'], set: { facadeMat: 'veneer', facadeDecor: 'oak', style: 'fluted', finishF: 'matte', bodyDecor: 'oak', top: 'body', handle: 'het-push', handleFinish: 'black', baseLegs: 'square', radius: 0 } },
  { id: 'minimal', name: 'Минимализм',    colors: ['#4a4b4e', '#4a4b4e', '#c9ccd0'], set: { facadeMat: 'paint', facadeDecor: 'ral7016', style: 'flat', finishF: 'soft', bodyDecor: 'graphite', top: 'body', handle: 'blum-tip', handleFinish: 'black', baseLegs: 'hung', radius: 0 } },
  { id: 'mid',     name: 'Мид-сенчури',   colors: ['#6e4a33', '#b38d3d', '#efa94a'], set: { facadeMat: 'veneer', facadeDecor: 'walnut', style: 'flat', finishF: 'matte', bodyDecor: 'walnut', top: 'walnut', handle: 'edge', handleFinish: 'brass', baseLegs: 'cone', radius: 20 } },
  { id: 'cane',    name: 'Ротанг ар-деко', colors: ['#a7b99e', '#c9a55a', '#dcbf93'], set: { facadeMat: 'paint', facadeDecor: 'sage', style: 'cane', finishF: 'matte', bodyDecor: 'oak-light', top: 'oak', handle: 'knob', handleFinish: 'brass', baseLegs: 'brass', radius: 3 } },
  { id: 'classic', name: 'Современная классика', colors: ['#d9ccba', '#eceae5', '#7a5a3b'], set: { facadeMat: 'paint', facadeDecor: 'ral1015', style: 'shaker', finishF: 'matte', bodyDecor: 'white', top: 'marble', handle: 'shell', handleFinish: 'bronze', baseLegs: 'plinth', radius: 0 } },
  { id: 'loft',    name: 'Лофт',          colors: ['#242424', '#7d6048', '#a9a59e'], set: { facadeMat: 'film', facadeDecor: 'oak-smoked', style: 'flat', finishF: 'matte', bodyDecor: 'black', top: 'concrete', handle: 'bracket', handleFinish: 'black', baseLegs: 'frame', radius: 0 } },
  { id: 'hotel',   name: 'Бутик-отель',   colors: ['#6e4a33', '#2f3b50', '#c9a55a'], set: { facadeMat: 'veneer', facadeDecor: 'walnut', style: 'slats', finishF: 'matte', bodyDecor: 'wenge', top: 'marble', handle: 'thin', handleFinish: 'gold', baseLegs: 'plinth', radius: 0 } },
  { id: 'terra',   name: 'Терракота',     colors: ['#b8694a', '#d9ccba', '#c9a55a'], set: { facadeMat: 'paint', facadeDecor: 'terracotta', style: 'arch', finishF: 'matte', bodyDecor: 'cashmere', top: 'oak', handle: 'knob', handleFinish: 'gold', baseLegs: 'cone', radius: 20 } },
  { id: 'navy',    name: 'Глубокий синий', colors: ['#2f3b50', '#c9a55a', '#eceae5'], set: { facadeMat: 'paint', facadeDecor: 'ral5011', style: 'lines', finishF: 'matte', bodyDecor: 'white', top: 'marble', handle: 'rail', handleFinish: 'brass', baseLegs: 'brass', radius: 3 } },
];

// ── Типы изделий с начальной конструкцией ──────────────────
// kind: cabinet — корпусная мебель из секций, door — межкомнатная дверь, stair — лестница
const c = (k, h, n, x) => ({ k, h, ...(n === undefined || n === null ? {} : { n }), ...(x || {}) });
const col = (w, ...cells) => ({ w, cells });
const SOCKS = { ins: 'socks' };
export const FTYPES = [
  // Шкафы
  { id: 'wardrobe', group: 'Шкафы', name: 'Шкаф распашной', note: 'Штанга, полки, ящики для белья, антресоль',
    f: { W: 1600, H: 2400, D: 600, base: 'plinth', cols: [col(800, c('drawers', 450, 2, SOCKS), c('rod', 1450), c('door', 400, 1)), col(800, c('door', 1850, 5), c('door', 400, 1))] } },
  { id: 'wardrobe-pro', group: 'Шкафы', name: 'Шкаф в спальню премиум', note: 'Пантограф, брючница, сейф, ящики с сотами',
    f: { W: 2400, H: 2600, D: 600, base: 'plinth', led: true, cols: [col(800, c('drawers', 500, 3, SOCKS), c('rod', 1400), c('panto', 600)), col(800, c('safe', 450), c('door', 1450, 4), c('door', 600, 1)), col(800, c('shoerack', 500, 3), c('trousers', 1400), c('door', 600, 1))] } },
  { id: 'coupe', group: 'Шкафы', name: 'Шкаф-купе', note: 'Раздвижные двери, без зазора для открывания',
    f: { W: 2000, H: 2400, D: 600, base: 'plinth', doors: 'sliding', slideN: 2, slide: 'combo', cols: [col(1000, c('drawers', 450, 2, SOCKS), c('hang', 1400), c('shelf', 450, 1)), col(1000, c('shelf', 1900, 5), c('shelf', 450, 1))] } },
  { id: 'wardrobe3', group: 'Шкафы', name: 'Шкаф с зеркалом', note: 'Три двери, центральная зеркальная',
    f: { W: 1350, H: 2200, D: 580, base: 'plinth', cols: [col(450, c('door', 1750, 5), c('door', 350, 1)), col(450, c('mirror', 1750, 0), c('door', 350, 1)), col(450, c('rod', 1750), c('door', 350, 1))] } },
  { id: 'pencil', group: 'Шкафы', name: 'Пенал', note: 'Узкий высокий шкаф',
    f: { W: 450, H: 2100, D: 400, base: 'plinth', cols: [col(450, c('drawers', 350, 1), c('door', 1300, 4), c('door', 400, 1))] } },
  // Гардеробная
  { id: 'walkin', group: 'Гардеробная', name: 'Гардеробная открытая', note: 'Система без дверей: штанги, ящики, обувь, свет',
    f: { W: 3000, H: 2600, D: 600, base: 'plinth', led: true, niche: 'oak-light', cols: [col(900, c('hang', 1050), c('hang', 1050), c('shelf', 400, 0)), col(600, c('drawers', 750, 3, SOCKS), c('shelf', 1350, 4), c('shelf', 400, 0)), col(900, c('hang', 1700), c('shelf', 800, 2)), col(600, c('shoerack', 1000, 5, { fv: 'none' }), c('trousers', 1100, null, { fv: 'none' }), c('shelf', 400, 0))] } },
  { id: 'walkin-glass', group: 'Гардеробная', name: 'Гардеробная со стеклом', note: 'Стеклянные двери, внутри свет — как бутик',
    f: { W: 2400, H: 2600, D: 600, base: 'plinth', led: true, facadeMat: 'veneer', facadeDecor: 'walnut', cols: [col(800, c('drawers', 500, 2, { ins: 'jewelry' }), c('rod', 1500, null, { fv: 'glass' }), c('door', 500, 1)), col(800, c('shoerack', 2000, 6, { fv: 'glass' }), c('door', 500, 1)), col(800, c('drawers', 500, 2, { ins: 'watch' }), c('glass', 1500, 4), c('door', 500, 1))] } },
  { id: 'wisland', group: 'Гардеробная', name: 'Остров гардеробной', note: 'Ящики для украшений и часов, каменная крышка',
    f: { W: 1400, H: 900, D: 650, base: 'plinth', top: 'marble', cols: [col(700, c('drawers', 850, 4, { ins: 'jewelry' })), col(700, c('drawers', 850, 4, { ins: 'watch' }))] } },
  // Прихожая
  { id: 'hall', group: 'Прихожая', name: 'Прихожая', note: 'Шкаф, вешалка, сиденье, обувь',
    f: { W: 1800, H: 2300, D: 450, base: 'plinth', led: true, cols: [col(700, c('rod', 1850), c('door', 400, 1)), col(1100, c('shoe', 300), c('seat', 150), c('hooks', 1350), c('lift', 400))] } },
  { id: 'hall-vac', group: 'Прихожая', name: 'Прихожая с пылесосом', note: 'Шкаф для пылесоса с розеткой, одежда, обувь',
    f: { W: 2000, H: 2400, D: 600, base: 'plinth', style: 'vent', cols: [col(600, c('vacuum', 1900), c('door', 400, 1)), col(800, c('shoerack', 500, 3), c('rod', 1400), c('door', 400, 1)), col(600, c('shoe', 330), c('seat', 150), c('hooks', 1370), c('lift', 400))] } },
  { id: 'hall-slim', group: 'Прихожая', name: 'Узкая прихожая', note: 'Глубина 350 мм: обувь, крючки, зеркало',
    f: { W: 1300, H: 2200, D: 350, base: 'plinth', cols: [col(500, c('shoe', 330), c('shoe', 330), c('mirror', 1400, 3)), col(800, c('drawers', 220, 1), c('seat', 120), c('hooks', 1450), c('lift', 400))] } },
  { id: 'shoes', group: 'Прихожая', name: 'Обувница', note: 'Откидные секции, крышка-полка',
    f: { W: 900, H: 1050, D: 300, base: 'square', top: 'oak', cols: [col(900, c('shoe', 330), c('shoe', 330), c('drawers', 300, 1))] } },
  // Комоды и тумбы
  { id: 'chest', group: 'Комоды и тумбы', name: 'Комод', note: 'Две колонки ящиков',
    f: { W: 1200, H: 850, D: 480, base: 'cone', top: 'oak', cols: [col(600, c('drawers', 800, 4)), col(600, c('drawers', 800, 4, SOCKS))] } },
  { id: 'linen', group: 'Комоды и тумбы', name: 'Комод для белья', note: 'Ящики с сотами для носков и белья',
    f: { W: 1000, H: 900, D: 480, base: 'cone', top: 'body', cols: [col(1000, c('drawers', 850, 4, SOCKS))] } },
  { id: 'tallboy', group: 'Комоды и тумбы', name: 'Комод высокий', note: 'Шесть ящиков в колонку',
    f: { W: 650, H: 1250, D: 480, base: 'cone', top: 'body', cols: [col(650, c('drawers', 1200, 6))] } },
  { id: 'night', group: 'Комоды и тумбы', name: 'Прикроватная тумба', note: 'Ящик и ниша',
    f: { W: 500, H: 550, D: 420, base: 'cone', top: 'body', cols: [col(500, c('drawers', 260, 1, { ins: 'watch' }), c('shelf', 200, 0))] } },
  // Гостиная
  { id: 'sideboard', group: 'Гостиная', name: 'Сервант-консоль', note: 'Двери и ящики, на ножках',
    f: { W: 1800, H: 800, D: 450, base: 'brass', top: 'marble', cols: [col(600, c('door', 750, 1)), col(600, c('drawers', 750, 3, { ins: 'cutlery' })), col(600, c('door', 750, 1))] } },
  { id: 'buffet', group: 'Гостиная', name: 'Сервант с бокалами', note: 'Низ закрытый, верх — витрина с держателями бокалов',
    f: { W: 1200, H: 2000, D: 450, base: 'cone', top: 'body', led: true, cols: [col(600, c('door', 700, 1), c('shelf', 250, 0), c('stemware', 900, 1)), col(600, c('drawers', 700, 3, { ins: 'cutlery' }), c('shelf', 250, 0), c('stemware', 900, 1))] } },
  { id: 'bar', group: 'Гостиная', name: 'Барный шкаф', note: 'Винные ячейки, бокалы, ящики',
    f: { W: 1600, H: 2100, D: 450, base: 'plinth', led: true, cols: [col(400, c('drawers', 700, 2), c('wine', 1300)), col(800, c('door', 700, 1), c('stemware', 1300, 1)), col(400, c('drawers', 700, 2), c('wine', 1300))] } },
  { id: 'tv', group: 'Гостиная', name: 'ТВ-тумба', note: 'Подвесная, откидные фасады',
    f: { W: 1800, H: 420, D: 420, base: 'hung', baseH: 300, cols: [col(600, c('flap', 400)), col(600, c('shelf', 400, 0)), col(600, c('flap', 400))] } },
  { id: 'wallunit', group: 'Гостиная', name: 'Навесной шкаф', note: 'Над тумбой или рабочим столом',
    f: { W: 1200, H: 400, D: 320, base: 'hung', baseH: 1300, cols: [col(400, c('lift', 380)), col(400, c('shelf', 380, 0)), col(400, c('lift', 380))] } },
  { id: 'bookcase', group: 'Гостиная', name: 'Стеллаж открытый', note: 'Книги, декор, без дверей',
    f: { W: 1200, H: 2000, D: 350, base: 'plinth', led: true, cols: [col(400, c('shelf', 1900, 4)), col(400, c('door', 700, 1), c('shelf', 1150, 2)), col(400, c('shelf', 1900, 4))] } },
  { id: 'library', group: 'Гостиная', name: 'Книжный шкаф', note: 'Ниши сверху, двери снизу',
    f: { W: 1800, H: 2300, D: 400, base: 'plinth', cols: [col(600, c('door', 800, 1), c('shelf', 1400, 3)), col(600, c('drawers', 800, 2), c('shelf', 1400, 3)), col(600, c('door', 800, 1), c('shelf', 1400, 3))] } },
  // Ванная
  { id: 'vanity', group: 'Ванная', name: 'Тумба под раковину', note: 'Подвесная, столешница из камня',
    f: { W: 800, H: 520, D: 470, base: 'hung', baseH: 330, top: 'stone', sink: true, bodyMat: 'eg18w', cols: [col(800, c('drawers', 500, 2))] } },
  { id: 'bathpen', group: 'Ванная', name: 'Пенал для ванной', note: 'Подвесной, двери и ниша',
    f: { W: 400, H: 1600, D: 300, base: 'hung', baseH: 300, bodyMat: 'eg18w', cols: [col(400, c('door', 600, 2), c('shelf', 300, 0), c('door', 650, 2))] } },
  { id: 'bath-laundry', group: 'Ванная', name: 'Пенал с корзиной для белья', note: 'Внизу выдвижная корзина, вверху полки',
    f: { W: 450, H: 1800, D: 380, base: 'hung', baseH: 200, bodyMat: 'eg18w', style: 'vent', cols: [col(450, c('laundry', 550), c('door', 650, 2), c('shelf', 250, 0), c('door', 350, 1))] } },
  { id: 'mirrorcab', group: 'Ванная', name: 'Зеркальный шкаф', note: 'Над раковиной, подсветка',
    f: { W: 800, H: 700, D: 150, base: 'hung', baseH: 1250, led: true, bodyMat: 'eg18w', cols: [col(800, c('mirror', 680, 2))] } },
  // Прачечная
  { id: 'laundry-col', group: 'Прачечная', name: 'Колонна для стирки', note: 'Стиральная + сушильная, гладильная доска, пылесос',
    f: { W: 1800, H: 2500, D: 650, base: 'plinth', bodyMat: 'eg18w', style: 'louver', cols: [col(650, c('washer', 880), c('dryer', 880), c('door', 540, 1)), col(650, c('laundry', 450), c('iron', 160), c('door', 1150, 3), c('door', 550, 1)), col(500, c('vacuum', 1800), c('door', 550, 1))] } },
  { id: 'laundry-sink', group: 'Прачечная', name: 'Тумба с раковиной', note: 'Раковина, сортировка мусора, корзина для белья',
    f: { W: 1200, H: 900, D: 600, base: 'plinth', baseH: 100, top: 'stone', sink: true, bodyMat: 'eg18w', cols: [col(600, c('door', 800, 0)), col(600, c('trash', 400), c('laundry', 400))] } },
  { id: 'utility', group: 'Прачечная', name: 'Хозяйственный шкаф', note: 'Пылесос с розеткой, швабры, корзины',
    f: { W: 1000, H: 2300, D: 600, base: 'plinth', style: 'vent', cols: [col(500, c('vacuum', 1850), c('door', 400, 1)), col(500, c('baskets', 700, 3), c('door', 1150, 3), c('door', 400, 1))] } },
  // Двери
  { id: 'door-swing', group: 'Двери', kind: 'door', name: 'Распашная дверь', note: 'Классика, скрытые петли, магнитный замок',
    f: { W: 800, H: 2100, D: 120, dLeaf: 'swing', facadeMat: 'paint', facadeDecor: 'ral9010', style: 'flat', handleFinish: 'black' } },
  { id: 'door-double', group: 'Двери', kind: 'door', name: 'Двустворчатая', note: 'Для гостиной и широких проёмов',
    f: { W: 1400, H: 2300, D: 120, dLeaf: 'double', dGlass: 'half', facadeMat: 'paint', facadeDecor: 'ral9010', style: 'shaker', handleFinish: 'brass' } },
  { id: 'door-slide', group: 'Двери', kind: 'door', name: 'Раздвижная по стене', note: 'Экономит место, механизм скрыт',
    f: { W: 900, H: 2400, D: 120, dLeaf: 'slide', facadeMat: 'veneer', facadeDecor: 'oak', style: 'slats', dHandle: 'pull', handleFinish: 'black' } },
  { id: 'door-pocket', group: 'Двери', kind: 'door', name: 'Дверь в пенал', note: 'Полотно уезжает в стену',
    f: { W: 800, H: 2100, D: 125, dLeaf: 'pocket', facadeMat: 'paint', facadeDecor: 'cashmere', style: 'lines', dHandle: 'flush', handleFinish: 'inox' } },
  { id: 'door-hidden', group: 'Двери', kind: 'door', name: 'Скрытая дверь', note: 'В плоскости стены, под покраску',
    f: { W: 800, H: 2700, D: 120, dLeaf: 'hidden', dFrame: 'hidden', facadeMat: 'paint', facadeDecor: 'ral9010', style: 'flat', dHandle: 'minimal', handleFinish: 'black' } },
  { id: 'door-loft', group: 'Двери', kind: 'door', name: 'Лофт со стеклом', note: 'Металлический переплёт, прозрачное стекло',
    f: { W: 900, H: 2300, D: 120, dLeaf: 'swing', dGlass: 'grid', facadeMat: 'paint', facadeDecor: 'black', style: 'flat', dFrame: 'flat', dHandle: 'pull', handleFinish: 'black' } },
  // Лестницы
  { id: 'stair-straight', group: 'Лестницы', kind: 'stair', name: 'Прямая лестница', note: 'Вдоль стены на металлических косоурах',
    f: { W: 900, H: 3000, D: 200, sShape: 'straight', sFrame: 'stringer', sTread: 'oak', sRail: 'glass' } },
  { id: 'stair-L', group: 'Лестницы', kind: 'stair', name: 'Г-образная', note: 'С площадкой и поворотом',
    f: { W: 900, H: 3000, D: 200, sShape: 'L', sFrame: 'mono', sTread: 'oak-light', sRail: 'bars', sMetal: 'black' } },
  { id: 'stair-U', group: 'Лестницы', kind: 'stair', name: 'П-образная', note: 'Компактная, разворот на 180°',
    f: { W: 950, H: 3200, D: 200, sShape: 'U', sFrame: 'wood', sTread: 'walnut', sRiser: 'closed', sRail: 'wood' } },
  { id: 'stair-console', group: 'Лестницы', kind: 'stair', name: 'Консольная «парящая»', note: 'Ступени выходят из стены',
    f: { W: 900, H: 3000, D: 200, sShape: 'straight', sFrame: 'console', sTread: 'oak-smoked', sRail: 'glass', sLed: true } },
];
export const FGROUPS = [...new Set(FTYPES.map(t => t.group))];

// ── Состояние ───────────────────────────────────────────────
const DEF = {
  type: 'wardrobe', W: 1600, H: 2400, D: 600, base: 'plinth', baseH: 80, doors: 'hinged', slideN: 2, slide: 'combo',
  top: 'body', sink: false, led: false, cols: [],
  facadeMat: 'paint', facadeDecor: 'ral9010', style: 'flat', finishF: 'matte',
  bodyMat: 'eg16', bodyDecor: 'oak-light', edge: 'pvc1', back: 'hdf',
  radius: 0, niche: 'same',
  hinge: 'blum-clipbm', runner: 'blum-antaro',
  handle: 'knob', handleFinish: 'brass', handleSize: 128, handleOrient: 'v', handlePos: 'auto',
  ...DS_DEF,
};
export const LIMITS = { W: [300, 4000], H: [300, 2800], D: [150, 800] };
export const kindOf = f => FTYPES.find(t => t.id === f?.type)?.kind || 'cabinet';
export const limitsOf = f => ({ door: DOOR_LIMITS, stair: STAIR_LIMITS }[kindOf(f)] || LIMITS);

export function furnFromType(id, prev = null) {
  const t = FTYPES.find(x => x.id === id) || FTYPES[0];
  const sameKind = prev && kindOf(prev) === (t.kind || 'cabinet');
  const keepDesign = prev && sameKind ? Object.fromEntries(['facadeMat', 'facadeDecor', 'style', 'finishF', 'bodyDecor', 'edge', 'back', 'radius', 'niche', 'hinge', 'runner', 'handle', 'handleFinish', 'handleSize', 'handleOrient', 'handlePos'].map(k => [k, prev[k]])) : {};
  const pt = prev && FTYPES.find(x => x.id === prev.type);
  if (pt && pt.f.style && keepDesign.style === pt.f.style) delete keepDesign.style; // стиль-пресет модели не переносим
  const base = find(BASES, t.f.base || 'plinth');
  const f = { ...DEF, ...keepDesign, ...JSON.parse(JSON.stringify(t.f)), type: t.id };
  if (prev && !t.f.bodyMat) f.bodyMat = prev.bodyMat === 'eg18w' ? 'eg16' : prev.bodyMat;
  if (t.f.baseH === undefined) f.baseH = base.h[2];
  return normFurn(f);
}
export const defaultFurn = () => furnFromType('wardrobe');

const num = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def; };
const idOk = (v, list, def) => (typeof v === 'string' && list.some(x => x.id === v) ? v : def);

// Приводит изделие к допустимому виду (числа в пределах, id из справочников)
export function normFurn(f) {
  if (!FTYPES.some(t => t.id === f.type)) f.type = 'wardrobe';
  const LM = limitsOf(f);
  f.W = num(f.W, ...LM.W, 1200); f.H = num(f.H, ...LM.H, 2000); f.D = num(f.D, ...LM.D, 500);
  normDS(f);
  f.handlePos = HPOS_G.some(x => x.id === f.handlePos) ? f.handlePos : 'auto';
  f.base = idOk(f.base, BASES, 'plinth');
  const b = find(BASES, f.base);
  f.baseH = num(f.baseH, b.h[0], b.h[1], b.h[2]);
  if (f.base !== 'hung' && kindOf(f) === 'cabinet') f.H = Math.max(f.H, f.baseH + 250);
  f.doors = f.doors === 'sliding' ? 'sliding' : 'hinged';
  f.slideN = num(f.slideN, 2, 4, 2);
  f.slide = idOk(f.slide, SLIDES, 'facade');
  f.top = idOk(f.top, FTOPS, 'body');
  f.sink = !!f.sink; f.led = !!f.led;
  f.facadeMat = idOk(f.facadeMat, FACADES, 'paint');
  const fac = find(FACADES, f.facadeMat);
  if (!fac.decors.includes(f.facadeDecor)) f.facadeDecor = fac.decors[0];
  f.style = idOk(f.style, FSTYLES, 'flat');
  if (!fac.finishes.includes(f.finishF)) f.finishF = fac.finishes[0];
  f.bodyMat = idOk(f.bodyMat, BODIES, 'eg16');
  const body = find(BODIES, f.bodyMat);
  if (!body.decors.includes(f.bodyDecor)) f.bodyDecor = body.decors[0];
  f.edge = idOk(f.edge, EDGES, 'pvc1');
  f.back = idOk(f.back, BACKS, 'hdf');
  f.radius = find(RADII, f.radius).id;
  if (f.niche !== 'same' && !DECORS.some(d => d.id === f.niche)) f.niche = 'same';
  f.hinge = idOk(f.hinge, HINGES, HINGES[0].id);
  f.runner = idOk(f.runner, RUNNERS, RUNNERS[0].id);
  f.handle = idOk(f.handle, HANDLES, 'knob');
  f.handleFinish = idOk(f.handleFinish, HANDLE_FINISHES, 'black');
  const h = find(HANDLES, f.handle);
  f.handleSize = num(f.handleSize, 32, 600, 128);
  if (h.sizes.length && !h.sizes.includes(f.handleSize)) f.handleSize = h.sizes.reduce((a, x) => (Math.abs(x - f.handleSize) < Math.abs(a - f.handleSize) ? x : a));
  f.handleOrient = f.handleOrient === 'h' ? 'h' : 'v';
  if (!Array.isArray(f.cols) || !f.cols.length) f.cols = [col(f.W, c('door', 1000, 2))];
  f.cols = f.cols.slice(0, 8).map(o => ({
    w: num(o?.w, 100, 4000, 600),
    cells: (Array.isArray(o?.cells) && o.cells.length ? o.cells : [c('door', 1000, 2)]).slice(0, 10).map(x => {
      const k = typeof x?.k === 'string' && Object.hasOwn(CELLS, x.k) ? x.k : 'door';
      const def = CELLS[k];
      const out = { k, h: num(x?.h, 80, 3000, 400) };
      if (def.n) out.n = num(x?.n, def.n[0], def.n[1], def.n[2]);
      // свои настройки ячейки: вставка в ящики, вид и стиль фасада, ручка, петли, замок
      if (k === 'drawers' && INSERTS.some(o => o.id === x?.ins) && x.ins !== 'none') out.ins = x.ins;
      const fk = def.front;
      if (['door', 'glass', 'mirror'].includes(fk) && ['door', 'glass', 'mirror', 'none'].includes(x?.fv) && x.fv !== fk) out.fv = x.fv;
      const hasFront = fk && out.fv !== 'none';
      if (hasFront) {
        if (FSTYLES.some(o => o.id === x?.fs)) out.fs = x.fs;
        if (HPOS.some(o => o.id === x?.hp) && x.hp !== 'auto') out.hp = x.hp;
        if (x?.ho === 'v' || x?.ho === 'h') out.ho = x.ho;
        if (['L', 'R', '2'].includes(x?.hs) && ['door', 'glass', 'mirror'].includes(out.fv || fk)) out.hs = x.hs;
        if (x?.lock === true || x?.lock === 1) out.lock = 1;
      }
      return out;
    }),
  }));
  return f;
}
// Чужой ввод (ссылка, файл, хранилище): только известные поля
export function sanitizeFurn(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const f = { ...defaultFurn() };
  for (const k of Object.keys(DEF)) if (k !== 'cols' && Object.hasOwn(src, k) && (typeof src[k] !== 'object' || src[k] === null)) f[k] = src[k];
  f.type = FTYPES.some(t => t.id === src.type) ? src.type : f.type;
  if (Array.isArray(src.cols)) f.cols = src.cols;
  f.radius = Number(f.radius) || 0;
  return normFurn(f);
}

// Сколько съёмных полок в ячейке (у корзин и обувных полок n — это их количество, а не полки корпуса)
const SHELVED = ['door', 'glass', 'mirror', 'shelf', 'stemware'];
export const shelvesOf = q => (SHELVED.includes(q.k) ? q.n || 0 : 0);
// Сколько единиц наполнения даёт ячейка
export function fitQty(q, w) {
  const d = CELLS[q.k];
  if (!d?.fit) return 0;
  if (q.k === 'baskets' || q.k === 'shoerack') return q.n || 1;
  if (q.k === 'stemware') return Math.max(1, Math.round(w / 280));
  return 1;
}
// Какой фасад у ячейки с учётом её настроек (null — открытая)
export function cellFront(q) {
  const k = CELLS[q.k]?.front || null;
  if (!k || !q.fv) return k;
  return q.fv === 'none' ? null : q.fv;
}

// ── Геометрия ───────────────────────────────────────────────
// Всё в мм. x — от левого края, y — от пола, z — от стены (0) к фасаду (D).
// Корпус: боковины на всю высоту, крышка и дно между ними, перегородки между секциями,
// горизонтальные разделители между ячейками, фасады накладные.
export function furnLayout(f) {
  const body = find(BODIES, f.bodyMat);
  const t = body.thickness;
  const top = find(FTOPS, f.top);
  const hung = f.base === 'hung';
  const y0 = f.baseH;                          // низ корпуса от пола
  const Htot = hung ? f.H : f.H - f.baseH;     // высота корпуса со столешницей
  const Hc = Math.max(200, Htot - top.t);      // высота корпуса
  const sliding = f.doors === 'sliding';
  const Dc = f.D - (sliding ? 0 : 20);         // глубина корпуса (без фасада), у купе двери внутри габарита
  const n = f.cols.length;
  const innerW = f.W - 2 * t - (n - 1) * t;
  const ws = f.cols.reduce((a, o) => a + o.w, 0) || 1;
  const cols = [];
  let x = t;
  f.cols.forEach((o, i) => {
    const w = i === n - 1 ? f.W - t - x : Math.round((innerW * o.w) / ws);
    const innerH = Hc - 2 * t - (o.cells.length - 1) * t;
    const hs = o.cells.reduce((a, q) => a + q.h, 0) || 1;
    let y = y0 + t;
    const cells = o.cells.map((q, j) => {
      const h = j === o.cells.length - 1 ? y0 + Hc - t - y : Math.round((innerH * q.h) / hs);
      const r = { ...q, i: j, x0: x, x1: x + w, y0: y, y1: y + h, w, h };
      y += h + t;
      return r;
    });
    cols.push({ i, x0: x, x1: x + w, w, cells });
    x += w + t;
  });
  // фасады
  const fronts = [];
  if (!sliding) {
    cols.forEach((cl, ci) => {
      const fx0 = ci === 0 ? 0 : cl.x0 - t / 2, fx1 = ci === n - 1 ? f.W : cl.x1 + t / 2;
      const hingeAuto = n === 1 ? 'L' : (cl.x0 + cl.x1) / 2 < f.W / 2 ? 'L' : 'R';
      cl.cells.forEach((q, j) => {
        const kind = cellFront(q);
        if (!kind) return;
        const fy0 = j === 0 ? y0 : q.y0 - t / 2, fy1 = j === cl.cells.length - 1 ? y0 + Hc : q.y1 + t / 2;
        const W = fx1 - fx0, H = fy1 - fy0;
        // свои настройки ячейки: стиль фасада, место и направление ручки, замок
        const ex = { st: q.fs || f.style, hp: q.hp || f.handlePos, ho: q.ho || '', lock: !!q.lock, k: q.k, ins: q.ins || '' };
        if (kind === 'drawer') {
          const k = CELLS[q.k].n ? q.n || 1 : 1;
          for (let d = 0; d < k; d++) fronts.push({ kind, col: ci, cell: j, x0: fx0, x1: fx1, y0: fy0 + (H * d) / k, y1: fy0 + (H * (d + 1)) / k, ...ex, lock: ex.lock && d === k - 1 });
        } else if (['door', 'glass', 'mirror'].includes(kind)) {
          const two = q.hs === '2' || (!q.hs && W >= 500);
          if (two) {
            fronts.push({ kind, col: ci, cell: j, x0: fx0, x1: fx0 + W / 2, y0: fy0, y1: fy1, hinge: 'L', ...ex, lock: false });
            fronts.push({ kind, col: ci, cell: j, x0: fx0 + W / 2, x1: fx1, y0: fy0, y1: fy1, hinge: 'R', ...ex });
          } else fronts.push({ kind, col: ci, cell: j, x0: fx0, x1: fx1, y0: fy0, y1: fy1, hinge: q.hs === 'L' || q.hs === 'R' ? q.hs : hingeAuto, ...ex });
        } else fronts.push({ kind, col: ci, cell: j, x0: fx0, x1: fx1, y0: fy0, y1: fy1, ...ex });
      });
    });
  }
  // двери купе: перекрываются на 30 мм, две направляющие
  const slides = [];
  if (sliding) {
    const k = f.slideN, ov = 30, dw = (f.W - 6 + ov * (k - 1)) / k;
    for (let i = 0; i < k; i++) slides.push({ i, x0: 3 + i * (dw - ov), x1: 3 + i * (dw - ov) + dw, y0: y0 + 3, y1: y0 + Hc - 3, track: i % 2 });
  }
  return { t, y0, Hc, Dc, top, hung, cols, fronts, slides, sliding, W: f.W, D: f.D, H: f.H, topY: y0 + Hc + top.t };
}

// ── Деталировка (формат как у кухни: parts/groups/edgeM/mats) ─
export function furnCutList(s) {
  const kd = kindOf(s.furn);
  if (kd === 'door') return doorCutList(s.furn);
  if (kd === 'stair') return stairCutList(s.furn);
  const f = s.furn, L = furnLayout(f), t = L.t;
  const body = find(BODIES, f.bodyMat), back = find(BACKS, f.back), fac = find(FACADES, f.facadeMat);
  const runner = find(RUNNERS, f.runner);
  const dname = id => DECORS.find(d => d.id === id)?.name || '';
  const bodyDecor = DECORS.find(d => d.id === f.bodyDecor), facDecor = DECORS.find(d => d.id === f.facadeDecor);
  const top = L.top;
  const mats = {
    body: { key: 'body', name: `${body.name}, ${dname(f.bodyDecor)}`, sheet: true, grain: bodyDecor?.kind === 'wood', price: body.sheet, edgeMain: f.edge },
    hdf: { key: 'hdf', name: 'ХДФ 3 мм', sheet: true, grain: false, price: COST.hdfSheet },
    facade: { key: 'facade', name: `Фасады: ${fac.name}, ${dname(f.facadeDecor)}`, sheet: fac.id === 'ldsp', grain: facDecor?.kind === 'wood', price: BODIES[1].sheet, edgeMain: 'abs2', order: fac.id !== 'ldsp' },
    top: { key: 'top', name: `Крышка: ${top.name}`, sheet: false },
    glass: { key: 'glass', name: 'Стекло и зеркала', sheet: false },
  };
  const map = new Map();
  const add = (mat, name, Lm, W, qty, edges, code, note = '') => {
    if (Lm <= 0 || W <= 0 || qty <= 0) return;
    Lm = Math.round(Lm); W = Math.round(W);
    const k = [mat, name, Lm, W, edges.join(','), note].join('|');
    const p = map.get(k) || { mat, name, L: Lm, W, qty: 0, edges, note, codes: new Set(), drill: [], role: '' };
    p.qty += qty; p.codes.add(code);
    map.set(k, p);
  };
  const M = 'M', E4 = fac.id === 'ldsp' ? [M, M, M, M] : [null, null, null, null];
  const D = L.Dc;
  add('body', 'Боковина', L.Hc, D, 2, [M, null, null, null], 'К');
  add('body', top.t ? 'Крышка корпуса' : 'Крышка', f.W - 2 * t, D, 1, [M, null, null, null], 'К');
  add('body', 'Дно', f.W - 2 * t, D, 1, [M, null, null, null], 'К');
  L.cols.forEach((cl, i) => {
    const code = `С${i + 1}`;
    if (i < L.cols.length - 1) add('body', 'Перегородка', L.Hc - 2 * t, D - 4, 1, [M, null, null, null], code);
    cl.cells.forEach((q, j) => {
      if (j < cl.cells.length - 1) add('body', 'Полка-разделитель', cl.w, D - 4, 1, [M, null, null, null], code);
      const def = CELLS[q.k];
      const shelves = shelvesOf(q);
      if (shelves) add('body', 'Полка съёмная', cl.w - 2, D - 24, shelves, [M, null, null, null], code);
      if (q.k === 'wine') add('body', 'Решётка винной ниши (паз на половину)', Math.round(Math.hypot(cl.w, q.h) / 2), D - 30, 2 * Math.max(2, Math.round((cl.w + q.h) / 320)), [M, null, null, null], code);
      if (q.k === 'washer' || q.k === 'dryer') add('body', 'Подставка под машину (усиленная)', cl.w, D - 4, 1, [M, null, null, null], code);
      if (q.k === 'shoe') add('body', 'Полка обувницы', cl.w - 30, Math.min(D - 60, 220), 2, [M, null, null, null], code);
      if (q.k === 'seat') add('body', 'Сиденье (основание)', cl.w, D - 4, 1, [M, null, null, null], code);
      if (q.k === 'drawers') {
        const k = q.n || 1, hb = Math.max(60, Math.min(180, q.h / k - 50)), ld = Math.min(550, Math.floor((D - 30) / 50) * 50);
        if (runner.box) {
          add('body', 'Задняя стенка ящика', cl.w - 2 * t - 26, hb - 20, k, [M, null, null, null], code);
          add('body', 'Дно ящика', cl.w - 2 * t - 26, ld - 10, k, [null, null, null, null], code);
        } else {
          add('body', 'Борт ящика', ld, hb, 2 * k, [M, null, null, null], code);
          add('body', 'Перед/зад ящика', cl.w - 2 * t - 42 - 2 * 16, hb, 2 * k, [M, null, null, null], code);
          add('hdf', 'Дно ящика', cl.w - 2 * t - 42, ld - 2, k, [null, null, null, null], code);
        }
      }
    });
  });
  if (back.price === null) add('body', 'Задняя стенка', f.W - 2 * t, L.Hc - 2 * t, 1, [null, null, null, null], 'К');
  else add('hdf', 'Задняя стенка', f.W - 4, L.Hc - 4, 1, [null, null, null, null], 'К');
  if (f.base === 'plinth') add('body', 'Цоколь', f.W - 2 * t, f.baseH, 1, [M, null, null, null], 'К');
  const G = 3;
  for (const fr of L.fronts) {
    const w = fr.x1 - fr.x0 - G, h = fr.y1 - fr.y0 - G, code = `С${fr.col + 1}`;
    if (fr.kind === 'glass') { add('glass', 'Дверь: алюминиевая рамка + стекло', h, w, 1, [null, null, null, null], code); continue; }
    if (fr.kind === 'mirror') { add('glass', 'Зеркальная дверь (зеркало на основании)', h, w, 1, [null, null, null, null], code); add('facade', 'Основание зеркальной двери', h, w, 1, E4, code); continue; }
    const name = { door: 'Фасад двери', drawer: 'Фасад ящика', flap: 'Фасад откидной', lift: 'Фасад подъёмный', shoe: 'Фасад обувницы' }[fr.kind] || 'Фасад';
    const sty = fr.st && fr.st !== f.style ? ` (${find(FSTYLES, fr.st).name.toLowerCase()})` : '';
    if (sty) { add('facade', name + sty, h, w, 1, E4, code); continue; }
    add('facade', name, h, w, 1, E4, code);
  }
  for (const sd of L.slides) {
    const w = sd.x1 - sd.x0 - 50, h = sd.y1 - sd.y0 - 60;
    if (f.slide === 'mirror' || (f.slide === 'combo' && sd.i % 2 === 1)) add('glass', 'Зеркало двери-купе', h, w, 1, [null, null, null, null], `Д${sd.i + 1}`);
    else if (f.slide === 'glass') add('glass', 'Стекло тонированное двери-купе', h, w, 1, [null, null, null, null], `Д${sd.i + 1}`);
    else if (f.slide === 'grid') add('facade', 'Вставка двери-купе (3 части)', Math.round(h / 3 - 10), w, 3, [null, null, null, null], `Д${sd.i + 1}`);
    else add('facade', 'Вставка двери-купе', h, w, 1, [null, null, null, null], `Д${sd.i + 1}`);
  }
  if (top.t) add('top', 'Столешница / крышка', f.W + (f.base === 'hung' ? 0 : 20), f.D + (L.sliding ? 0 : 10), 1, [null, null, null, null], 'К', top.name);

  const order = ['body', 'facade', 'hdf', 'glass', 'top'];
  const parts = [...map.values()].sort((a, b) => order.indexOf(a.mat) - order.indexOf(b.mat) || b.L - a.L || b.W - a.W);
  parts.forEach((p, i) => { p.n = i + 1; p.codes = [...p.codes].join(', '); });
  const edgeM = {};
  for (const p of parts) {
    const m = mats[p.mat];
    p.edges.forEach((e, i) => {
      if (!e) return;
      const type = m.edgeMain || f.edge;
      edgeM[type] = (edgeM[type] || 0) + ((i < 2 ? p.L : p.W) * p.qty) / 1000;
    });
  }
  const groups = order.filter(k => parts.some(p => p.mat === k)).map(k => {
    const list = parts.filter(p => p.mat === k);
    const area = list.reduce((a, p) => a + (p.L * p.W * p.qty) / 1e6, 0);
    return { ...mats[k], parts: list, area, count: list.reduce((a, p) => a + p.qty, 0) };
  });
  return { parts, groups, edgeM, mats, thickness: t, layout: L };
}

// ── Подсчёт фурнитуры ───────────────────────────────────────
export function furnCounts(f, L = furnLayout(f)) {
  const st = { hinges: 0, doors: 0, drawers: 0, flaps: 0, shoes: 0, rods: 0, hooks: 0, seats: 0, handles: 0, glassM2: 0, mirrorM2: 0, facadeM2: 0, legs: 0, ledM: 0, open: 0, shelves: 0, locks: 0, tipon: 0, fit: {}, ins: {}, styleM2: {} };
  const push = find(HANDLES, f.handle).push;
  const m2 = r => ((r.x1 - r.x0) * (r.y1 - r.y0)) / 1e6;
  for (const fr of L.fronts) {
    const h = fr.y1 - fr.y0;
    if (['door', 'glass', 'mirror'].includes(fr.kind)) { st.doors++; st.hinges += hingesFor(h); }
    if (fr.kind === 'drawer' && fr.k === 'drawers') st.drawers++;
    if (fr.kind === 'drawer' && fr.ins) st.ins[fr.ins] = (st.ins[fr.ins] || 0) + 1;
    if (fr.lock) st.locks++;
    if (fr.kind === 'flap' || fr.kind === 'lift') { st.flaps++; st.hinges += 2; }
    if (fr.kind === 'shoe') st.shoes++;
    if (fr.kind === 'glass') st.glassM2 += m2(fr);
    else if (fr.kind === 'mirror') { st.mirrorM2 += m2(fr); st.facadeM2 += m2(fr); }
    else { st.facadeM2 += m2(fr); st.styleM2[fr.st || f.style] = (st.styleM2[fr.st || f.style] || 0) + m2(fr); }
    if (fr.hp === 'none' && !push) st.tipon++;
    else st.handles++;
  }
  for (const cl of L.cols) for (const q of cl.cells) {
    if (CELLS[q.k].rod) st.rods++;
    if (q.k === 'hooks') st.hooks++;
    if (q.k === 'seat') st.seats++;
    if (!cellFront(q)) { st.open++; if (f.led) st.ledM += cl.w / 1000; }
    else if (f.led && ['glass', 'mirror'].includes(cellFront(q)) && ['stemware', 'glass', 'rod', 'shoerack'].includes(q.k)) st.ledM += cl.w / 1000;
    st.shelves += shelvesOf(q);
    const fq = fitQty(q, cl.w);
    if (fq) st.fit[CELLS[q.k].fit] = (st.fit[CELLS[q.k].fit] || 0) + fq;
    if (L.sliding && CELLS[q.k].front === 'drawer') { if (q.k === 'drawers') st.drawers += q.n || 1; if (q.ins) st.ins[q.ins] = (st.ins[q.ins] || 0) + (q.n || 1); }
  }
  if (L.sliding) for (const sd of L.slides) {
    const a = m2(sd);
    if (f.slide === 'mirror' || (f.slide === 'combo' && sd.i % 2 === 1)) st.mirrorM2 += a;
    else if (f.slide === 'glass') st.glassM2 += a;
    else st.facadeM2 += a;
  }
  if (f.led && !L.cols.some(cl => cl.cells.some(q => !CELLS[q.k].front))) st.ledM += f.W / 1000; // подсветка под шкафом / зеркалом
  const legsBase = ['cone', 'hairpin', 'square', 'brass'];
  if (legsBase.includes(f.base)) st.legs = f.W > 1400 ? 6 : 4;
  if (f.base === 'plinth') st.legs = Math.max(4, 2 * (L.cols.length + 1));
  if (f.base === 'hung') st.legs = f.W > 900 ? 3 : 2; // навесы
  return st;
}

// ── Цена для клиента (формат как у кухни) ──────────────────
export function furnPrice(s) {
  const kd = kindOf(s.furn);
  if (kd === 'door') return doorPrice(s, find(FSTYLES, s.furn.style).add || 0);
  if (kd === 'stair') return stairPrice(s);
  const f = s.furn;
  const cl = furnCutList(s), L = cl.layout, st = furnCounts(f, L);
  const body = find(BODIES, f.bodyMat), edge = find(EDGES, f.edge), back = find(BACKS, f.back);
  const fac = find(FACADES, f.facadeMat), fin = FINISHES[f.finishF] || FINISHES.matte, sty = find(FSTYLES, f.style);
  const hinge = find(HINGES, f.hinge), runner = find(RUNNERS, f.runner), handle = find(HANDLES, f.handle);
  const base = find(BASES, f.base), top = L.top;
  const area = k => (cl.groups.find(g => g.key === k)?.area || 0);
  const items = [];
  const add = (key, name, note, sum) => { if (sum > 0) items.push({ key, name, note, sum }); };
  const bodyArea = area('body');
  const edgeM = Object.values(cl.edgeM).reduce((a, b) => a + b, 0);
  add('carcass', 'Корпус', `${body.name}, ${DECORS.find(d => d.id === f.bodyDecor)?.name}, ${bodyArea.toFixed(2)} м²`, bodyArea * body.price);
  add('edge', 'Кромка', `${edge.name}, ${edgeM.toFixed(1)} м`, edgeM * edge.price);
  if (back.price !== null) add('back', 'Задняя стенка', `${back.name}, ${area('hdf').toFixed(2)} м²`, area('hdf') * back.price);
  const facM2 = st.facadeM2;
  add('facade', 'Фасады', `${fac.name}, ${DECORS.find(d => d.id === f.facadeDecor)?.name}, ${FINISHES[f.finishF]?.name.toLowerCase()}, ${facM2.toFixed(2)} м²`, facM2 * fac.price * fin.mult);
  const sm = { ...st.styleM2 };
  if (L.sliding) sm[f.style] = (sm[f.style] || 0) + facM2;
  for (const [id, a] of Object.entries(sm)) { const x = find(FSTYLES, id); if (x.add && a > 0.001) add('style', `Фрезеровка: ${x.name.toLowerCase()}`, `${a.toFixed(2)} м²`, a * x.add); }
  void sty;
  if (st.glassM2) add('glass', L.sliding ? 'Тонированное стекло' : 'Стеклянные двери', `${st.glassM2.toFixed(2)} м²`, st.glassM2 * (L.sliding ? FPRICES.tint : PRICES.glassFrame));
  if (st.mirrorM2) add('mirror', 'Зеркала', `${st.mirrorM2.toFixed(2)} м²`, st.mirrorM2 * FPRICES.mirror);
  if (f.radius) { const r = find(RADII, f.radius); add('radius', `Скругление ${r.name.toLowerCase()}`, `${L.fronts.length} фасадов`, L.fronts.length * r.price); }
  add('hinges', 'Петли', `${hinge.brand} ${hinge.name}, ${st.hinges} шт.`, st.hinges * hinge.price);
  add('runners', 'Направляющие ящиков', `${runner.brand} ${runner.name}, ${st.drawers} компл.`, st.drawers * runner.price);
  if (st.flaps) add('flaps', 'Механизмы откидных створок', `${st.flaps} шт.`, st.flaps * FPRICES.flap);
  if (st.shoes) add('shoes', 'Механизмы обувницы', `${st.shoes} шт.`, st.shoes * FPRICES.shoe);
  if (L.sliding) add('slide', 'Система купе', `${f.slideN} двери: профиль, ролики, направляющие`, f.slideN * FPRICES.slideDoor);
  const nh = L.sliding ? 0 : handle.perMeter ? 0 : st.handles;
  if (handle.perMeter && !L.sliding) add('handles', 'Профиль-ручка', `${handle.name}, ${(f.W / 1000 * Math.max(1, L.cols[0]?.cells.length || 1)).toFixed(1)} м`, (f.W / 1000) * Math.max(1, L.cols[0]?.cells.length || 1) * handle.price);
  else if (nh) add('handles', 'Ручки', `${handle.name}${handle.sizes.length ? ` ${f.handleSize} мм` : ''}, ${find(HANDLE_FINISHES, f.handleFinish).name.toLowerCase()}, ${nh} шт.`, nh * handleUnitPrice(f));
  if (st.tipon) add('tipon', 'Толкатели Blum TIP-ON (фасады без ручек)', `${st.tipon} шт.`, st.tipon * FPRICES.tipon);
  if (st.locks) add('locks', 'Мебельные замки', `${st.locks} шт.`, st.locks * FPRICES.lock);
  for (const [id, n] of Object.entries(st.fit)) add('fit', FITS[id].name, `${n} ${FITS[id].unit}`, n * FITS[id].price);
  for (const [id, n] of Object.entries(st.ins)) { const x = find(INSERTS, id); add('ins', `Вставка в ящик: ${x.name.toLowerCase()}`, `${n} шт.`, n * x.price); }
  if (st.rods) add('rods', 'Штанги для одежды', `${st.rods} шт.`, st.rods * FPRICES.rod);
  if (st.hooks) add('hooks', 'Крючки', `${st.hooks} планки`, st.hooks * FPRICES.hooks);
  if (st.seats) add('seat', 'Мягкое сиденье', `${st.seats} шт.`, st.seats * FPRICES.seat);
  if (f.base === 'plinth') add('base', 'Цоколь и ножки', `h ${f.baseH} мм, ${(f.W / 1000).toFixed(2)} м`, (f.W / 1000) * base.price + st.legs * PRICES.legs);
  else if (f.base === 'frame') add('base', base.name, `h ${f.baseH} мм`, base.price * Math.max(1, f.W / 1200));
  else add('base', base.name, `${st.legs} шт.${f.base === 'hung' ? '' : `, h ${f.baseH} мм`}`, st.legs * base.price);
  if (top.t) add('top', `Крышка: ${top.name}`, `${f.W}×${f.D} мм`, ((f.W + 20) * (f.D + 10)) / 1e6 * top.price);
  if (f.sink) add('sink', 'Вырез и монтаж раковины', 'раковина заказчика', PRICES.cutout * 2);
  if (st.ledM) add('led', 'Подсветка', `тёплая 3000K, ${st.ledM.toFixed(1)} м`, st.ledM * FPRICES.led);
  (s.extras || []).forEach((x, idx) => items.push({ key: 'extra', name: x.name, note: `${x.qty} × ${Math.round(x.price)}`, sum: x.qty * x.price, extra: true, idx }));
  const goods = items.reduce((a, b) => a + b.sum, 0);
  const services = [];
  if (s.services.assembly) services.push({ key: 'assembly', name: 'Сборка и установка', sum: goods * PRICES.assemblyRate });
  if (s.services.delivery) services.push({ key: 'delivery', name: 'Доставка', sum: PRICES.delivery });
  const total = goods + services.reduce((a, b) => a + b.sum, 0);
  return { items, services, goods, total, stats: st, cl };
}

// ── Закупка ─────────────────────────────────────────────────
export function furnPurchase(s) {
  const kd = kindOf(s.furn);
  if (kd === 'door') return doorPurchase(s);
  if (kd === 'stair') return stairPurchase(s);
  const f = s.furn, L = furnLayout(f), st = furnCounts(f, L);
  const hinge = find(HINGES, f.hinge), runner = find(RUNNERS, f.runner), handle = find(HANDLES, f.handle), hfin = find(HANDLE_FINISHES, f.handleFinish);
  const out = [];
  const add = (group, name, qty, unit, note = '') => { if (qty > 0) out.push({ group, name, qty: Math.round(qty * 10) / 10, unit, note }); };
  add('Петли и механизмы', `Петля ${hinge.brand} ${hinge.name}`, st.hinges, 'шт.', 'с монтажной планкой');
  add('Петли и механизмы', `Направляющие ${runner.brand} ${runner.name}`, st.drawers, 'компл.');
  add('Петли и механизмы', 'Механизм откидной / подъёмной створки', st.flaps, 'компл.');
  add('Петли и механизмы', 'Механизм обувницы', st.shoes, 'компл.');
  if (L.sliding) {
    add('Система купе', 'Профиль вертикальный (ручка)', f.slideN * 2, 'шт.', `${Math.round(L.Hc)} мм`);
    add('Система купе', 'Направляющая верхняя / нижняя', 2, 'шт.', `${f.W} мм`);
    add('Система купе', 'Ролики (комплект на дверь)', f.slideN, 'компл.');
  }
  if (!L.sliding) {
    if (handle.push) add('Ручки', `${handle.brand} ${handle.name}`, L.fronts.length, 'шт.');
    else if (handle.perMeter) add('Ручки', `${handle.name}, ${hfin.name.toLowerCase()}`, f.W / 1000 * 2, 'м');
    else add('Ручки', `${handle.name}${handle.sizes.length ? ` ${f.handleSize} мм` : ''}, ${hfin.name.toLowerCase()}`, st.handles, 'шт.');
  }
  for (const [id, n] of Object.entries(st.fit)) add('Наполнение Blum / Hettich', FITS[id].name, n, FITS[id].unit);
  for (const [id, n] of Object.entries(st.ins)) add('Наполнение Blum / Hettich', `Вставка в ящик: ${find(INSERTS, id).name.toLowerCase()}`, n, 'шт.');
  add('Петли и механизмы', 'Толкатель Blum TIP-ON', st.tipon, 'шт.', 'фасады без ручек');
  add('Петли и механизмы', 'Мебельный замок с ключом', st.locks, 'шт.');
  if (st.fit.vacuum || st.fit.washer || st.fit.dryer) add('Электрика', 'Розетка в корпусе мебели', (st.fit.vacuum || 0) + (st.fit.washer || 0) + (st.fit.dryer || 0), 'шт.', 'подвести кабель до монтажа');
  add('Наполнение', 'Штанга овальная с держателями', st.rods, 'шт.');
  add('Наполнение', 'Планка с крючками', st.hooks, 'шт.');
  add('Наполнение', 'Подушка сиденья', st.seats, 'шт.');
  add('Корпус', 'Конфирмат 7×50', 8 + L.cols.length * 6 + L.cols.reduce((a, c2) => a + (c2.cells.length - 1) * 4, 0), 'шт.');
  add('Корпус', 'Полкодержатель', st.shelves * 4, 'шт.');
  add('Корпус', 'Саморез 3,5×16 (задняя стенка)', Math.ceil(((f.W + L.Hc) * 2) / 150), 'шт.');
  const base = find(BASES, f.base);
  if (f.base === 'plinth') add('Корпус', 'Ножка регулируемая', st.legs, 'шт.');
  else if (f.base === 'hung') add('Корпус', 'Навес скрытый регулируемый', st.legs, 'шт.', '+ монтажная шина');
  else if (f.base === 'frame') add('Корпус', base.name, 1, 'компл.');
  else add('Корпус', base.name, st.legs, 'шт.');
  if (st.ledM) {
    add('Подсветка', 'Профиль алюминиевый с рассеивателем', st.ledM, 'м');
    add('Подсветка', 'Лента светодиодная 3000K', Math.ceil(st.ledM * 1.1 * 10) / 10, 'м');
    add('Подсветка', 'Блок питания 12 В', Math.ceil(st.ledM / 4), 'шт.');
  }
  if (f.sink) add('Сантехника', 'Сифон для подвесной тумбы', 1, 'шт.');
  return out;
}

// ── Себестоимость ───────────────────────────────────────────
export function furnCost(s, nest) {
  if (kindOf(s.furn) !== 'cabinet') return dsCost(furnPrice(s));
  const p = furnPrice(s), cl = p.cl;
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
  for (const [type, m] of Object.entries(cl.edgeM)) add(`Кромка ${find(EDGES, type).name}`, `${(m * 1.1).toFixed(1)} м с запасом`, m * 1.1 * (COST.edge[type] || 100));
  const edgeTotal = Object.values(cl.edgeM).reduce((a, b) => a + b, 0);
  add('Раскрой', `${cutM.toFixed(0)} м реза`, cutM * COST.cutPerM);
  add('Кромкование', `${edgeTotal.toFixed(0)} м`, edgeTotal * COST.edgingPerM);
  const by = k => p.items.filter(i => k.includes(i.key)).reduce((a, i) => a + i.sum, 0);
  if (find(FACADES, s.furn.facadeMat).id !== 'ldsp') add('Фасады (заказ на фабрике)', 'от розничной цены', by(['facade', 'style', 'radius']) * COST.facadeK);
  add('Стекло и зеркала', '', by(['glass', 'mirror']) * COST.facadeK);
  add('Крышка', '', by(['top']) * COST.topK);
  add('Фурнитура', 'петли, ящики, механизмы, ручки, основание', by(['hinges', 'runners', 'flaps', 'shoes', 'slide', 'handles', 'rods', 'hooks', 'base', 'tipon', 'locks']) * COST.hardwareK);
  add('Наполнение Blum / Hettich', 'корзины, вставки, сейф, системы', by(['fit', 'ins']) * COST.hardwareK);
  add('Прочее', 'подсветка, сиденье, раковина', by(['led', 'seat', 'sink']) * COST.extraK);
  add('Свои позиции', '', p.items.filter(i => i.extra).reduce((a, i) => a + i.sum, 0) * COST.extraK);
  add('Сборка корпуса в цеху', `${cl.layout.cols.length} секц.`, cl.layout.cols.length * FPRICES.labour);
  add('Монтаж и доставка', 'оплата монтажникам', p.services.reduce((a, x) => a + x.sum, 0) * COST.servicesK);
  const total = lines.reduce((a, l) => a + l.sum, 0);
  return { lines, total, client: p.total, profit: p.total - total, margin: p.total ? (p.total - total) / p.total : 0 };
}

// ── Проверка ────────────────────────────────────────────────
export function furnChecks(s) {
  const kd = kindOf(s.furn);
  if (kd === 'door') return doorChecks(s.furn);
  if (kd === 'stair') return stairChecks(s.furn);
  const f = s.furn, L = furnLayout(f), out = [];
  const add = (level, text) => out.push({ level, text });
  L.cols.forEach((cl, i) => {
    if (cl.w > 1100) add('warn', `Секция ${i + 1}: ширина ${cl.w} мм — полки будут прогибаться, добавьте перегородку.`);
    if (cl.w < 150) add('error', `Секция ${i + 1}: ширина ${cl.w} мм — слишком узко.`);
    cl.cells.forEach((q, j) => {
      const nm = `Секция ${i + 1}, ячейка ${j + 1} (${CELLS[q.k].short.toLowerCase()})`;
      if (q.h < 90) add('error', `${nm}: высота ${q.h} мм — слишком мало.`);
      if (q.k === 'drawers' && q.h / (q.n || 1) < 100) add('warn', `${nm}: ящики ниже 100 мм — уменьшите количество.`);
      if (CELLS[q.k].rod && q.k !== 'panto' && q.h < 900) add('warn', `${nm}: под штангу нужно от 900 мм (рубашки) и от 1400 мм (пальто).`);
      if (CELLS[q.k].rod && L.Dc < 520) add('warn', `${nm}: глубина ${L.Dc} мм — вешалки поместятся только с торцевой штангой.`);
      if (q.k === 'drawers' && L.Dc < 270) add('warn', `${nm}: неглубокий корпус — направляющие короче 250 мм.`);
      if (['flap', 'lift'].includes(q.k) && cl.w > 1200) add('warn', `${nm}: створка шире 1200 мм — тяжело для механизма.`);
      if ((q.k === 'washer' || q.k === 'dryer') && (cl.w < 600 || q.h < 850 || L.Dc < 580)) add('error', `${nm}: под машину нужна ниша от 600 × 850 × 580 мм (сейчас ${cl.w} × ${q.h} × ${L.Dc}).`);
      if (q.k === 'washer' || q.k === 'dryer') add('info', `${nm}: подвести воду, слив и розетку с УЗО до монтажа; сушилку ставят над стиральной машиной на усиленную полку.`);
      if (q.k === 'vacuum' && q.h < 1100) add('warn', `${nm}: вертикальный пылесос — нужна высота от 1100 мм.`);
      if (q.k === 'vacuum') add('info', `${nm}: розетка для зарядки внутри шкафа — электрику подвести заранее.`);
      if (q.k === 'safe') add('info', `${nm}: сейф крепится анкерами к полу или стене через корпус.`);
      if (q.k === 'iron' && (cl.w < 400 || L.Dc < 450)) add('warn', `${nm}: гладильной доске нужна секция от 400 мм шириной и 450 мм глубиной.`);
      if (q.k === 'trash' && (cl.w < 300 || L.Dc < 450)) add('warn', `${nm}: мусорной системе нужна ширина от 300 мм и глубина от 450 мм.`);
      if (q.k === 'trousers' && (cl.w < 450 || L.Dc < 450)) add('warn', `${nm}: брючнице нужна секция от 450 мм шириной.`);
      if (q.k === 'panto' && (cl.w < 600 || cl.w > 1200)) add('warn', `${nm}: пантограф ставится в секцию 600–1200 мм.`);
      if (q.k === 'stemware' && q.h < 300) add('warn', `${nm}: для бокалов нужна высота от 300 мм.`);
      if (q.ins === 'socks' && q.h / (q.n || 1) > 180) add('info', `${nm}: соты для носков удобнее в невысоком ящике (до 150 мм) — можно добавить ящиков.`);
    });
    const doorFr = L.fronts.filter(fr => fr.col === i && ['door', 'glass', 'mirror'].includes(fr.kind));
    for (const fr of doorFr) if (fr.y1 - fr.y0 > 2400) add('warn', `Секция ${i + 1}: дверь выше 2400 мм — нужен выпрямитель.`);
  });
  if (L.sliding && f.W / f.slideN > 1100) add('warn', `Двери купе по ${Math.round(f.W / f.slideN)} мм — шире 1100 мм, лучше добавить дверь.`);
  if (L.sliding && f.D < 550) add('info', 'Купе: две направляющие занимают ~90 мм глубины — учтено.');
  if (f.H > 2000 && f.base !== 'hung') add('info', 'Высокий шкаф крепится к стене анкерами от опрокидывания.');
  if (f.base === 'hung' && f.H > 1200) add('warn', 'Высокий подвесной шкаф — нужна несущая стена и монтажная шина.');
  if (f.sink && f.top !== 'stone' && f.top !== 'marble') add('warn', 'Под раковину лучше столешница из камня или кварца — влагостойко.');
  if (f.sink && f.bodyMat !== 'eg18w') add('warn', 'Для ванной выберите влагостойкую ЛДСП P3.');
  if (['vent', 'louver'].includes(f.style) || L.fronts.some(fr => ['vent', 'louver'].includes(fr.st))) add('info', 'Вентилируемые фасады: за рейками видно содержимое — заднюю стенку ниш лучше сделать тёмной.');
  if (!out.some(x => x.level === 'error' || x.level === 'warn')) add('ok', 'Критичных замечаний нет — изделие можно передавать в работу.');
  return out;
}

export function furnCSV(s) {
  const cl = furnCutList(s), f = s.furn;
  const rows = [['№', 'Материал', 'Деталь', 'Длина', 'Ширина', 'Кол-во', 'Кромка Д1', 'Кромка Д2', 'Кромка Ш1', 'Кромка Ш2', 'Текстура', 'Секции', 'Примечание']];
  for (const p of cl.parts) {
    const m = cl.mats[p.mat];
    rows.push([p.n, m.name, p.name, p.L, p.W, p.qty, ...p.edges.map(e => (e ? find(EDGES, m.edgeMain || f.edge).name : '')), m.grain ? 'да' : 'нет', p.codes, p.note]);
  }
  const cell = v => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  return '﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n');
}

// Текстовое описание для смет, постера и промптов
export function furnText(f) {
  const t = FTYPES.find(x => x.id === f.type) || FTYPES[0];
  const kd = kindOf(f);
  if (kd !== 'cabinet') return { type: t.name, size: `${f.W} × ${f.H}${kd === 'door' ? ` × ${f.D}` : ''} мм`, ...(kd === 'door' ? doorText(f) : stairText(f)) };
  const dn = id => DECORS.find(d => d.id === id)?.name || '';
  const fac = find(FACADES, f.facadeMat), sty = find(FSTYLES, f.style), base = find(BASES, f.base), top = find(FTOPS, f.top);
  const h = find(HANDLES, f.handle), hf = find(HANDLE_FINISHES, f.handleFinish);
  return {
    type: t.name,
    size: `${f.W} × ${f.H} × ${f.D} мм`,
    facade: `${fac.name}, ${dn(f.facadeDecor)}, ${sty.name.toLowerCase()}`,
    body: `${find(BODIES, f.bodyMat).name}, ${dn(f.bodyDecor)}`,
    base: `${base.name}${f.base === 'hung' ? `, низ на ${f.baseH} мм от пола` : `, ${f.baseH} мм`}`,
    top: top.name,
    handle: f.doors === 'sliding' ? 'профиль купе' : h.push ? `${h.brand} ${h.name}` : `${h.name}${h.sizes.length ? ` ${f.handleSize} мм` : ''}, ${hf.name.toLowerCase()}`,
    doors: f.doors === 'sliding' ? `купе, ${f.slideN} двери: ${find(SLIDES, f.slide).name.toLowerCase()}` : 'распашные',
  };
}
