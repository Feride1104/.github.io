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
  socketCut: 2500,      // вырез под розетку в стеновой панели / стекле фартука, за шт.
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
// thickness — толщина, мм; sheet — закупочная цена листа 2800×2070 (для себестоимости)
  { id: 'kr16',  name: 'ЛДСП Kronospan 16 мм',             price: 6500,  thickness: 16, sheet: 24000, decors: byKind('solid', 'wood', 'stone'), note: 'Эконом' },
  { id: 'eg16',  name: 'ЛДСП Egger 16 мм',                 price: 8500,  thickness: 16, sheet: 32000, decors: byKind('solid', 'wood', 'stone'), note: 'Стандарт' },
  { id: 'eg18',  name: 'ЛДСП Egger 18 мм',                 price: 9500,  thickness: 18, sheet: 36000, decors: byKind('solid', 'wood', 'stone'), note: 'Жёстче, держит больше нагрузки' },
  { id: 'eg18w', name: 'ЛДСП Egger 18 мм влагостойкая P3', price: 13000, thickness: 18, sheet: 48000, decors: byKind('solid', 'wood'),          note: 'Для мойки и посудомойки' },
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
// Ручки: тип, длина (межосевое, мм), отделка. Цена — за ручку длиной 128 мм в чёрном цвете,
// для других длин и отделок пересчитывается автоматически.
export const HANDLES = [
  { id: 'rail',    brand: '',        name: 'Рейлинг Ø12',          price: 1500, sizes: [96, 128, 160, 192, 256, 320], note: 'Круглая трубка на опорах' },
  { id: 'bracket', brand: '',        name: 'Скоба',                price: 1800, sizes: [96, 128, 160, 192, 320],      note: 'Плоская П-образная' },
  { id: 'thin',    brand: '',        name: 'Скоба тонкая',         price: 2400, sizes: [128, 160, 192, 320, 448],     note: 'Минимализм, сечение 6 мм' },
  { id: 'knob',    brand: '',        name: 'Кнопка',               price: 900,  sizes: [],                            note: 'Круглая, Ø25' },
  { id: 'shell',   brand: '',        name: 'Ракушка',              price: 1600, sizes: [64, 96],                      note: 'Классика, для рамочных фасадов' },
  { id: 'edge',    brand: '',        name: 'Торцевая',             price: 2600, sizes: [96, 160, 256, 320, 500],      note: 'Крепится на верхний торец фасада' },
  { id: 'inset',   brand: '',        name: 'Врезная',              price: 3500, sizes: [96, 160, 256],                note: 'Утоплена в фасад, не выступает' },
  { id: 'gola',    brand: '',        name: 'Профиль Gola',         price: 9000, sizes: [],                            note: 'Без ручек, цена за метр', perMeter: true },
  { id: 'het-push', brand: 'Hettich', name: 'Push to open Silent', price: 3200, sizes: [],                            note: 'Без ручек, за механизм', push: true },
  { id: 'blum-tip', brand: 'Blum',   name: 'TIP-ON BLUMOTION',     price: 5200, sizes: [],                            note: 'Без ручек, за механизм', push: true },
];
// Отделка ручек: mult — множитель цены, color/metal/rough — для 3D
export const HANDLE_FINISHES = [
  { id: 'black',  name: 'Чёрный матовый', mult: 1,    color: '#232323', metal: 0.4, rough: 0.45 },
  { id: 'inox',   name: 'Нержавейка',     mult: 1.1,  color: '#b9bcc0', metal: 0.85, rough: 0.32 },
  { id: 'chrome', name: 'Хром',           mult: 1,    color: '#e2e5e8', metal: 1,   rough: 0.08 },
  { id: 'gold',   name: 'Золото матовое', mult: 1.4,  color: '#c9a55a', metal: 0.9, rough: 0.35 },
  { id: 'brass',  name: 'Латунь',         mult: 1.5,  color: '#b38d3d', metal: 0.9, rough: 0.25 },
  { id: 'bronze', name: 'Бронза',         mult: 1.3,  color: '#7a5a3b', metal: 0.8, rough: 0.4 },
  { id: 'white',  name: 'Белый',          mult: 1,    color: '#efeee9', metal: 0,   rough: 0.4 },
];

// ── Дизайн ──────────────────────────────────────────────────
export const LIGHTS = [ // подсветка рабочей зоны под верхними шкафами, цена за метр
  { id: 'none',    name: 'Без подсветки',          price: 0 },
  { id: 'warm',    name: 'Тёплая 3000K',           price: 12000, color: '#ffd8a0', note: 'Алюминиевый профиль, лента, блок питания' },
  { id: 'neutral', name: 'Нейтральная 4000K',      price: 12000, color: '#fff3e0', note: 'Алюминиевый профиль, лента, блок питания' },
  { id: 'sensor',  name: 'Тёплая с датчиком движения', price: 16000, color: '#ffd8a0', note: 'Включается, когда подходите' },
];
export const CORNICES = [ // верхняя планка / карниз, цена за метр
  { id: 'none',   name: 'Без карниза',               price: 0 },
  { id: 'plank',  name: 'Прямая планка',             price: 6000,  note: 'В цвет фасадов, закрывает зазор до потолка' },
  { id: 'crown',  name: 'Карниз классический',       price: 11000, note: 'С профилем, для рамочных фасадов' },
];
export const PLINTH_COLORS = [ // цоколь
  { id: 'dark',   name: 'Тёмный',        price: 0 },
  { id: 'facade', name: 'В цвет фасадов', price: 0 },
  { id: 'body',   name: 'В цвет корпуса', price: 0 },
  { id: 'alu',    name: 'Алюминий',      price: 2500, note: '+ за метр' },
];
export const END_PANEL_PRICE = 1.15; // декоративная боковина: цена фасада за м² × коэффициент
export const WALL_COLORS = [ // только для 3D, на цену не влияют
  { id: 'cream',  name: 'Крем',        hex: '#f1e8dc' },
  { id: 'white',  name: 'Белые',       hex: '#f6f5f2' },
  { id: 'grey',   name: 'Серые',       hex: '#d7d6d2' },
  { id: 'sage',   name: 'Оливковые',   hex: '#c9cdb8' },
  { id: 'clay',   name: 'Глина',       hex: '#d9b9a3' },
  { id: 'dark',   name: 'Графит',      hex: '#5b5c5e' },
];
export const FLOORS = [
  { id: 'tile',     name: 'Плитка светлая' },
  { id: 'wood',     name: 'Паркет' },
  { id: 'concrete', name: 'Бетон' },
  { id: 'dark',     name: 'Плитка тёмная' },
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
  fridgeIn:   { name: 'Встроенный холодильник', short: 'Встр.х', min: 600, max: 650 },
  corner:     { name: 'Угловой',           short: 'Угол',   min: 0,   max: 1300 },
  ovenTall:   { name: 'Пенал под духовку и СВЧ', short: 'Дух.', min: 600, max: 600 },
  washer:     { name: 'Стиральная машина', short: 'СМА',    min: 600, max: 600 },
  wine:       { name: 'Винный шкаф',       short: 'Вино',   min: 300, max: 600 },
  radius:     { name: 'Радиусные полки',   short: 'R-полки', min: 250, max: 450 },
};

// ── Скругление фасадов (фрезеровка радиуса углов), цена за фасад ──
export const RADII = [
  { id: 0,  name: 'Прямые углы',   price: 0,    note: 'Классика' },
  { id: 3,  name: 'Мягкий край R3', price: 600,  note: 'Едва заметное скругление' },
  { id: 20, name: 'Скругление R20', price: 2500, note: 'Мягкие современные углы' },
  { id: 50, name: 'Крупное R50',   price: 4500, note: 'Трендовые «овальные» фасады' },
];

// ── Встроенная техника (техника заказчика — в смету не входит, нужна для ниш и розеток) ──
export const COOKTOPS = [
  { id: 'induction', name: 'Индукционная',  note: 'Нужна силовая линия 32 А' },
  { id: 'gas',       name: 'Газовая',       note: 'Подвод газа, розетка для поджига' },
];
export const HOODS = [
  { id: 'built',   name: 'Встроенная в шкаф', note: 'Выдвижной козырёк под укороченным шкафом' },
  { id: 'dome',    name: 'Купольная',         note: 'Короб до потолка, шкафа над плитой нет' },
  { id: 'slanted', name: 'Наклонная',         note: 'Чёрное стекло, короб до потолка' },
  { id: 'none',    name: 'Без вытяжки',       note: 'Над плитой обычный шкаф' },
];

// ── Себестоимость (для мастера / дизайнера). Клиент эти цифры не видит. ──
export const COST = {
  sheetL: 2800, sheetW: 2070,  // формат листа ЛДСП / ХДФ / МДФ, мм
  kerf: 4,                     // пропил, мм
  trim: 10,                    // обрезка кромки листа с каждой стороны, мм
  hdfSheet: 6500,              // лист ХДФ 3 мм
  edge: { pvc04: 60, pvc1: 140, abs2: 260 }, // кромка, за метр
  cutPerM: 180,                // раскрой, за метр реза
  edgingPerM: 150,             // кромкование, за метр
  facadeK: 0.62,               // фасады от фабрики: доля от розничной цены
  topK: 0.7,                   // столешница: доля от розничной цены
  hardwareK: 0.8,              // фурнитура: доля от розничной цены
  extraK: 0.75,                // прочие позиции (подсветка, карниз, светильники)
  labourPerModule: 6000,       // сборка корпуса в цеху, за модуль
  servicesK: 0.6,              // монтаж и доставка: доля, которую платите монтажникам / водителю
};

// ── Остров ──────────────────────────────────────────────────
export const ISLAND_MODES = [
  { id: 'storage', name: 'Хранение',        note: 'Ящики и дверцы' },
  { id: 'sink',    name: 'С мойкой',        note: 'Мойка по центру' },
  { id: 'cooktop', name: 'С варочной',      note: 'Варочная и духовка по центру' },
];
export const PENDANTS = [ // подвесные светильники над островом, цена за шт.
  { id: 'black', name: 'Чёрные металлические', price: 25000, color: '#262626' },
  { id: 'brass', name: 'Латунные',             price: 38000, color: '#b38d3d' },
  { id: 'glass', name: 'Стеклянные шары',      price: 32000, color: '#e9eef0' },
];
export const ISLAND_PRICES = {
  waterfallK: 1.3,  // столешница-водопад: боковины из столешницы, × к цене за метр
  backPanelK: 1,    // задняя панель острова: цена фасада за м² × коэффициент
};
