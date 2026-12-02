// ─────────────────────────────────────────────────────────────
//  Настройки калькулятора. Все цены — ориентировочные, в тенге.
//  Поменяйте их на цены своего прайса / каталога поставщика.
// ─────────────────────────────────────────────────────────────

export const CURRENCY = '₸';

// Куда клиент пишет менеджеру. Пустое значение — кнопка не показывается.
export const CONTACTS = {
  whatsapp: '',   // номер для WhatsApp, например '77011234567'
  telegram: '',   // username менеджера без @, например 'kitchen_manager'
  phone: '',      // телефон для звонка, например '+7 701 123 45 67'
};

// Реквизиты для страницы «Политика конфиденциальности» (privacy.html)
export const COMPANY = {
  name: '',       // ИП «...» или ТОО «...»
  bin: '',        // БИН / ИИН
  address: '',    // юридический адрес
  email: '',      // почта для обращений по персональным данным
  city: '',       // город
};

// Цены, которые не зависят от выбора материалов
export const PRICES = {
  cutout: 4000,         // вырез в столешнице под мойку / варочную, за шт.
  plinth: 4500,         // цоколь, за погонный метр
  legs: 500,            // регулируемая ножка, за шт. (4 на модуль)
  glassFrame: 48000,    // витрина: алюминиевая рамка + стекло, за м²
  assemblyRate: 0.10,   // сборка и установка — доля от стоимости гарнитура
  delivery: 15000,      // доставка по городу, фиксированно
};

// Декоры (цвета). kind: solid — однотонный, wood — дерево, stone — камень, marble — мрамор
export const DECORS = [
  { id: 'white',      name: 'Белый',              hex: '#f2f0ea', kind: 'solid' },
  { id: 'grey-light', name: 'Светло-серый',       hex: '#d5d4d0', kind: 'solid' },
  { id: 'cashmere',   name: 'Кашемир',            hex: '#d9ccba', kind: 'solid' },
  { id: 'sand',       name: 'Песочный',           hex: '#cdb99a', kind: 'solid' },
  { id: 'sage',       name: 'Шалфей',             hex: '#a7b99e', kind: 'solid' },
  { id: 'olive',      name: 'Олива',              hex: '#7b8360', kind: 'solid' },
  { id: 'terracotta', name: 'Терракот',           hex: '#b8694a', kind: 'solid' },
  { id: 'navy',       name: 'Тёмно-синий',        hex: '#2f3b50', kind: 'solid' },
  { id: 'graphite',   name: 'Графит',             hex: '#4a4b4e', kind: 'solid' },
  { id: 'black',      name: 'Чёрный',             hex: '#242424', kind: 'solid' },
  { id: 'oak-light',  name: 'Дуб светлый',        hex: '#dcbf93', kind: 'wood' },
  { id: 'oak',        name: 'Дуб натуральный',    hex: '#c49866', kind: 'wood' },
  { id: 'oak-craft',  name: 'Дуб крафт золотой',  hex: '#bb8b4f', kind: 'wood' },
  { id: 'oak-smoked', name: 'Дуб копчёный',       hex: '#7d6048', kind: 'wood' },
  { id: 'walnut',     name: 'Орех американский',  hex: '#6e4a33', kind: 'wood' },
  { id: 'wenge',      name: 'Венге',              hex: '#4a3428', kind: 'wood' },
  { id: 'concrete',   name: 'Бетон серый',        hex: '#a9a59e', kind: 'stone' },
  { id: 'stone-dark', name: 'Камень тёмный',      hex: '#55524e', kind: 'stone' },
  { id: 'marble',     name: 'Мрамор белый',       hex: '#eceae5', kind: 'marble' },
  { id: 'granite',    name: 'Гранит чёрный',      hex: '#2b2b2d', kind: 'stone' },
];

const byKind = (...kinds) => DECORS.filter(d => kinds.includes(d.kind)).map(d => d.id);

// ── Корпус ───────────────────────────────────────────────────
// Плита корпуса, цена за м²
export const BODIES = [
  { id: 'kr16',  name: 'ЛДСП Kronospan 16 мм',             price: 6500,  decors: byKind('solid', 'wood', 'stone'), note: 'Эконом' },
  { id: 'eg16',  name: 'ЛДСП Egger 16 мм',                 price: 8500,  decors: byKind('solid', 'wood', 'stone'), note: 'Стандарт' },
  { id: 'eg18',  name: 'ЛДСП Egger 18 мм',                 price: 9500,  decors: byKind('solid', 'wood', 'stone'), note: 'Жёстче, держит больше нагрузки' },
  { id: 'eg18w', name: 'ЛДСП Egger 18 мм влагостойкая P3', price: 13000, decors: byKind('solid', 'wood'),          note: 'Для мойки и посудомойки' },
];
// Кромка на видимые торцы корпуса, цена за погонный метр
export const EDGES = [
  { id: 'pvc04', name: 'ПВХ 0,4 мм', price: 150 },
  { id: 'pvc1',  name: 'ПВХ 1 мм',   price: 300 },
  { id: 'abs2',  name: 'ABS 2 мм',   price: 550 },
];
// Задняя стенка, цена за м² (null — из той же ЛДСП, что и корпус)
export const BACKS = [
  { id: 'hdf',  name: 'ХДФ 3 мм',             price: 1800 },
  { id: 'ldsp', name: 'ЛДСП корпуса (16/18 мм)', price: null },
];

// ── Фасады ───────────────────────────────────────────────────
export const FINISHES = {
  matte: { name: 'Матовый',    mult: 1,    rough: 0.72 },
  soft:  { name: 'Soft-touch', mult: 1.12, rough: 0.92 },
  gloss: { name: 'Глянец',     mult: 1.2,  rough: 0.12 },
};
export const STYLES = {
  flat:   { name: 'Гладкий',             add: 0 },
  shaker: { name: 'Рамочный (шейкер)',   add: 12000 },
  fluted: { name: 'Рифлёный',            add: 18000 },
};
// Цена за м²; styles — доступные фрезеровки, finishes — покрытия
export const FACADES = [
  { id: 'ldsp',   name: 'ЛДСП',                 price: 9000,  decors: byKind('solid', 'wood', 'stone'), styles: ['flat'],                     finishes: ['matte'] },
  { id: 'film',   name: 'МДФ в плёнке ПВХ',     price: 22000, decors: byKind('solid', 'wood', 'stone', 'marble'), styles: ['flat', 'shaker', 'fluted'], finishes: ['matte', 'gloss'] },
  { id: 'paint',  name: 'МДФ крашеный (эмаль)', price: 42000, decors: byKind('solid'),                  styles: ['flat', 'shaker', 'fluted'], finishes: ['matte', 'soft', 'gloss'] },
  { id: 'veneer', name: 'Шпон натуральный',     price: 68000, decors: byKind('wood'),                   styles: ['flat', 'shaker', 'fluted'], finishes: ['matte'] },
  { id: 'agt',    name: 'Пластик AGT',          price: 34000, decors: byKind('solid', 'wood'),          styles: ['flat'],                     finishes: ['matte', 'gloss'] },
  { id: 'acryl',  name: 'Акрил',                price: 38000, decors: byKind('solid'),                  styles: ['flat'],                     finishes: ['gloss', 'matte'] },
];

// ── Столешница и фартук ─────────────────────────────────────
// Цена за погонный метр
export const TOPS = [
  { id: 'ldsp28',  name: 'ЛДСП 28 мм',            price: 14000,  thickness: 28, decors: byKind('wood', 'stone', 'marble') },
  { id: 'ldsp38',  name: 'ЛДСП 38 мм',            price: 19000,  thickness: 38, decors: byKind('wood', 'stone', 'marble') },
  { id: 'compact', name: 'Компакт-плита HPL 12 мм', price: 65000, thickness: 12, decors: ['white', 'black', 'concrete', 'stone-dark', 'marble', 'oak', 'walnut'] },
  { id: 'acryl',   name: 'Искусственный камень',  price: 110000, thickness: 40, decors: ['white', 'cashmere', 'concrete', 'stone-dark', 'marble', 'granite'] },
  { id: 'quartz',  name: 'Кварцевый агломерат',   price: 190000, thickness: 30, decors: ['white', 'concrete', 'stone-dark', 'marble', 'granite'] },
];
// Цена за м²
export const APRONS = [
  { id: 'none',  name: 'Без фартука',      price: 0,     note: 'Плитку кладёте сами' },
  { id: 'panel', name: 'Стеновая панель',  price: 15000, note: 'В цвет столешницы' },
  { id: 'glass', name: 'Стекло (скинали)', price: 45000, note: 'Закалённое, белое' },
];

// ── Фурнитура (названия — как в каталогах Blum и Hettich) ───
export const HINGES = [ // цена за петлю
  { id: 'het-intermat', brand: 'Hettich', name: 'Intermat 110°',                    price: 1100, note: 'Без доводчика' },
  { id: 'het-sensys',   brand: 'Hettich', name: 'Sensys 110° Silent System',        price: 2600, note: 'Встроенный доводчик' },
  { id: 'blum-clip',    brand: 'Blum',    name: 'CLIP top 110°',                    price: 1700, note: 'Без доводчика' },
  { id: 'blum-clipbm',  brand: 'Blum',    name: 'CLIP top BLUMOTION 110°',          price: 3900, note: 'Встроенный доводчик' },
];
export const RUNNERS = [ // цена за комплект на один ящик
  { id: 'het-quadro',  brand: 'Hettich', name: 'Quadro V6 Silent System',  price: 9500,  note: 'Скрытые, ящик из ЛДСП', box: false },
  { id: 'het-atira',   brand: 'Hettich', name: 'InnoTech Atira',           price: 19000, note: 'Металлические борта', box: true },
  { id: 'het-arci',    brand: 'Hettich', name: 'ArciTech',                 price: 28000, note: 'Металлические борта, до 80 кг', box: true },
  { id: 'het-avantech', brand: 'Hettich', name: 'AvanTech YOU',            price: 42000, note: 'Тонкие борта 13 мм, премиум', box: true },
  { id: 'blum-tandem', brand: 'Blum',    name: 'TANDEM plus BLUMOTION',    price: 16000, note: 'Скрытые, ящик из ЛДСП', box: false },
  { id: 'blum-movento', brand: 'Blum',   name: 'MOVENTO',                  price: 26000, note: 'Скрытые, до 60 кг', box: false },
  { id: 'blum-antaro', brand: 'Blum',    name: 'TANDEMBOX antaro',         price: 24000, note: 'Металлические борта', box: true },
  { id: 'blum-legra',  brand: 'Blum',    name: 'LEGRABOX pure',            price: 45000, note: 'Прямые тонкие борта, премиум', box: true },
];
export const LIFTS = [ // цена за шкаф; kind — как открывается на 3D
  { id: 'none',      brand: '',        name: 'На петлях',          price: 0,     note: 'Дверцы открываются в сторону', kind: 'none' },
  { id: 'het-flap',  brand: 'Hettich', name: 'Free flap 1.7',      price: 24000, note: 'Створка поднимается вверх',   kind: 'flap' },
  { id: 'het-fold',  brand: 'Hettich', name: 'Free fold',          price: 46000, note: 'Складная створка',            kind: 'flap' },
  { id: 'blum-hk',   brand: 'Blum',    name: 'AVENTOS HK top',     price: 38000, note: 'Створка поднимается вверх',   kind: 'flap' },
  { id: 'blum-hf',   brand: 'Blum',    name: 'AVENTOS HF top',     price: 62000, note: 'Складная створка',            kind: 'flap' },
  { id: 'blum-hl',   brand: 'Blum',    name: 'AVENTOS HL top',     price: 70000, note: 'Створка уходит вверх параллельно', kind: 'lift' },
];
export const HANDLES = [ // цена за ручку / за метр профиля / за механизм
  { id: 'bracket',   brand: '',        name: 'Скоба',                     price: 1800, note: 'за ручку' },
  { id: 'rail',      brand: '',        name: 'Рейлинг',                   price: 1500, note: 'за ручку' },
  { id: 'knob',      brand: '',        name: 'Кнопка',                    price: 900,  note: 'за ручку' },
  { id: 'gola',      brand: '',        name: 'Профиль Gola',              price: 9000, note: 'за метр, без ручек', perMeter: true },
  { id: 'het-push',  brand: 'Hettich', name: 'Push to open Silent',       price: 3200, note: 'без ручек, за механизм', push: true },
  { id: 'blum-tip',  brand: 'Blum',    name: 'TIP-ON BLUMOTION',          price: 5200, note: 'без ручек, за механизм', push: true },
];

// Готовые комплекты фурнитуры для быстрого выбора
export const HW_PRESETS = [
  { id: 'eco',     name: 'Эконом',  hw: { hinge: 'het-intermat', runner: 'het-quadro', lift: 'none' } },
  { id: 'hettich', name: 'Hettich', hw: { hinge: 'het-sensys', runner: 'het-atira', lift: 'het-flap' } },
  { id: 'blum',    name: 'Blum',    hw: { hinge: 'blum-clipbm', runner: 'blum-antaro', lift: 'blum-hk' } },
];

// Типы модулей
export const MODULE_TYPES = {
  doors:      { name: 'Дверцы',            short: 'Двери',  min: 300, max: 1000 },
  drawers:    { name: 'Ящики',             short: 'Ящики',  min: 300, max: 1000 },
  sink:       { name: 'Под мойку',         short: 'Мойка',  min: 500, max: 1000 },
  cooktop:    { name: 'Духовка и варка',   short: 'Плита',  min: 600, max: 900 },
  dishwasher: { name: 'Посудомойка',       short: 'ПММ',    min: 450, max: 600 },
  open:       { name: 'Открытые полки',    short: 'Полки',  min: 150, max: 1000 },
  tall:       { name: 'Пенал',             short: 'Пенал',  min: 400, max: 800 },
  fridge:     { name: 'Холодильник',       short: 'Холод.', min: 550, max: 1000 },
  corner:     { name: 'Угловой',           short: 'Угол',   min: 0,   max: 1300 },
};
