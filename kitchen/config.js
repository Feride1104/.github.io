// ─────────────────────────────────────────────────────────────
//  Настройки калькулятора. Все цены — демонстрационные,
//  поменяйте их на свои (валюта задаётся в CURRENCY).
// ─────────────────────────────────────────────────────────────

export const CURRENCY = 'сум';

// Цены, которые не зависят от выбора материалов
export const PRICES = {
  back: 35000,          // задняя стенка ХДФ, за м²
  cutout: 80000,        // вырез в столешнице под мойку / варочную, за шт.
  plinth: 90000,        // цоколь, за погонный метр
  legs: 12000,          // регулируемая ножка, за шт. (4 на нижний модуль)
  assemblyRate: 0.10,   // сборка и установка — доля от стоимости гарнитура
  delivery: 300000,     // доставка, фиксированно
};

// Декоры (цвета). kind: solid — однотонный, wood — дерево, stone — камень, marble — мрамор
export const DECORS = [
  { id: 'white',      name: 'Белый',              hex: '#f2f0ea', kind: 'solid' },
  { id: 'cashmere',   name: 'Кашемир',            hex: '#d9ccba', kind: 'solid' },
  { id: 'sand',       name: 'Песочный',           hex: '#cdb99a', kind: 'solid' },
  { id: 'sage',       name: 'Шалфей',             hex: '#a7b99e', kind: 'solid' },
  { id: 'olive',      name: 'Олива',              hex: '#7b8360', kind: 'solid' },
  { id: 'terracotta', name: 'Терракот',           hex: '#b8694a', kind: 'solid' },
  { id: 'navy',       name: 'Тёмно-синий',        hex: '#2f3b50', kind: 'solid' },
  { id: 'graphite',   name: 'Графит',             hex: '#4a4b4e', kind: 'solid' },
  { id: 'black',      name: 'Чёрный матовый',     hex: '#242424', kind: 'solid' },
  { id: 'oak-light',  name: 'Дуб светлый',        hex: '#dcbf93', kind: 'wood' },
  { id: 'oak',        name: 'Дуб натуральный',    hex: '#c49866', kind: 'wood' },
  { id: 'oak-craft',  name: 'Дуб крафт золотой',  hex: '#bb8b4f', kind: 'wood' },
  { id: 'walnut',     name: 'Орех тёмный',        hex: '#6e4a33', kind: 'wood' },
  { id: 'wenge',      name: 'Венге',              hex: '#4a3428', kind: 'wood' },
  { id: 'concrete',   name: 'Бетон серый',        hex: '#a9a59e', kind: 'stone' },
  { id: 'stone-dark', name: 'Камень тёмный',      hex: '#55524e', kind: 'stone' },
  { id: 'marble',     name: 'Мрамор белый',       hex: '#eceae5', kind: 'marble' },
  { id: 'granite',    name: 'Гранит чёрный',      hex: '#2b2b2d', kind: 'stone' },
];

const ALL = DECORS.map(d => d.id);
const byKind = (...kinds) => DECORS.filter(d => kinds.includes(d.kind)).map(d => d.id);

// Материал корпуса, цена за м² плиты
export const BODIES = [
  { id: 'ldsp16', name: 'ЛДСП 16 мм', price: 120000, decors: byKind('solid', 'wood', 'stone') },
  { id: 'ldsp18', name: 'ЛДСП 18 мм', price: 145000, decors: byKind('solid', 'wood', 'stone') },
  { id: 'ldsp18w', name: 'ЛДСП 18 мм влагостойкая', price: 190000, decors: byKind('solid', 'wood') },
];

// Фасады, цена за м². rough — шероховатость для 3D (меньше — глянцевее)
export const FACADES = [
  { id: 'ldsp',       name: 'ЛДСП',               price: 160000,  rough: 0.75, decors: byKind('solid', 'wood', 'stone') },
  { id: 'mdf-film',   name: 'МДФ',                price: 420000,  rough: 0.65, decors: ALL.filter(i => i !== 'granite') },
  { id: 'mdf-enamel', name: 'МДФ эмаль',          price: 780000,  rough: 0.35, decors: byKind('solid') },
  { id: 'agt',        name: 'Пластик AGT',        price: 560000,  rough: 0.25, decors: byKind('solid', 'wood') },
  { id: 'veneer',     name: 'Шпон натуральный',   price: 1100000, rough: 0.6,  decors: byKind('wood') },
];

// Столешницы, цена за погонный метр
export const TOPS = [
  { id: 'ldsp28', name: 'ЛДСП 28 мм',             price: 280000,  thickness: 28, decors: byKind('wood', 'stone', 'marble') },
  { id: 'ldsp38', name: 'ЛДСП 38 мм',             price: 380000,  thickness: 38, decors: byKind('wood', 'stone', 'marble') },
  { id: 'acryl',  name: 'Искусственный камень',   price: 2200000, thickness: 40, decors: ['white', 'cashmere', 'concrete', 'stone-dark', 'marble', 'granite'] },
  { id: 'quartz', name: 'Кварцевый агломерат',    price: 3800000, thickness: 30, decors: ['white', 'concrete', 'stone-dark', 'marble', 'granite'] },
];

// Фартук, цена за м²
export const APRONS = [
  { id: 'none',  name: 'Без фартука',            price: 0,      note: 'Плитку кладёте сами' },
  { id: 'panel', name: 'Стеновая панель',        price: 250000, note: 'В цвет столешницы' },
  { id: 'glass', name: 'Стекло (скинали)',       price: 900000, note: 'Закалённое, белое' },
];

// Фурнитура
export const HINGES = [
  { id: 'basic', name: 'Обычные петли',          price: 18000,  note: 'Без доводчика' },
  { id: 'soft',  name: 'Петли с доводчиком',     price: 38000,  note: 'Двери закрываются плавно' },
  { id: 'prem',  name: 'Премиум с доводчиком',   price: 110000, note: 'Австрийская фурнитура, гарантия 10 лет' },
];
export const RUNNERS = [
  { id: 'ball',   name: 'Шариковые направляющие', price: 55000,  note: 'Без доводчика' },
  { id: 'hidden', name: 'Скрытые с доводчиком',   price: 220000, note: 'Полное выдвижение, тихо' },
  { id: 'box',    name: 'Метабоксы премиум',      price: 650000, note: 'Металлические борта, до 70 кг' },
];
export const HANDLES = [
  { id: 'bracket', name: 'Скоба',         price: 35000,  note: 'за ручку' },
  { id: 'rail',    name: 'Рейлинг',       price: 30000,  note: 'за ручку' },
  { id: 'knob',    name: 'Кнопка',        price: 20000,  note: 'за ручку' },
  { id: 'gola',    name: 'Профиль Gola',  price: 180000, note: 'за метр, без ручек', perMeter: true },
  { id: 'push',    name: 'Push-to-open',  price: 85000,  note: 'открытие нажатием' },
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
