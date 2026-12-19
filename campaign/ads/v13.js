// Ролик 13 — «Не садится в кресло? Сначала удивим» (клип 7), 13,5 с
import { W, H, seg, ease, lerp } from './lib.js';
import { E, M, eBg, eRule, brand, eFrame, eCap, clipImages, eEnd } from './edit.js';
export const dur = 13.5; const N = 240;
export const images = clipImages('a', 'sprites/u7', N);
const KIDS = { code: 'ДЕТИ', label: 'Детская стоматология', title: 'Детям —\nбез страха.\n*Взрослым*\n*под* *ключ.*', kzTitle: 'Балаларға — қорқынышсыз', note: 'Запись детей на декабрь', priceLabel: 'Взрослым: все зубы под ключ', titleSize: 78 };
export function draw(g, t) {
  if (t >= 10) return eEnd(g, t - 10, KIDS);
  eBg(g); brand(g, M, 170, seg(t, 0, .4)); eRule(g, M, 210, W - 2 * M, seg(t, .1, .8));
  const p = ease.out(seg(t, 0, .7));
  eFrame(g, 'a', N, t, M, 270 + (1 - p) * 60, W - 2 * M, 1160, { zoom: 1.02 + .03 * seg(t, 0, 10) });
  eCap(g, t, .2, 3.0, { label: 'Детская стоматология', title: 'Не садится *в кресло?*', kz: 'Бала креслоға отырмай ма?' });
  eCap(g, t, 3.0, 5.8, { label: 'Подход dr.ilmir', title: 'У нас — *свой подход*', kz: 'Бізде — өз тәсіліміз' });
  eCap(g, t, 5.8, 8.4, { label: 'Секрет', title: 'Сначала удивим —\n*потом полечим*', kz: 'Алдымен таңғалдырамыз, содан кейін емдейміз', size: 66 });
  eCap(g, t, 8.4, 10.05, { label: 'Результат', title: 'И страха — *нет*', kz: 'Қорқыныш — жоқ' });
  const o = seg(t, 9.75, 10); if (o > 0) { g.fillStyle = `rgba(243,239,233,${o})`; g.fillRect(0, 0, W, H); }
}
export { KIDS };
