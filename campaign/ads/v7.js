// Ролик 07 — «Искусство реставрации» (журнальный премиум-стиль, на макро-видео), 16 с
import { W, H, SERIF, clamp, lerp, seg, ease, text } from './lib.js';
import { E, M, eBg, eLabel, eRule, eTitle, eText, eIndex, framed, cover, clipImg, clipImages, brand, eEnd } from './edit.js';
export const dur = 16;
const NF = 240;
export const images = clipImages('r', 'sprites/rest', NF);
const V0 = 1.9, V1 = 11.1;
const src = t => clamp((t - V0) / (V1 - V0)) * 9.99;
const STEPS = [
  [0.0, 1.9, 'Диагностика', 'смотрим, что нужно именно этому зубу', 'Диагностика'],
  [1.9, 3.4, 'Изоляция', 'зуб сухой и защищён коффердамом', 'Оқшаулау'],
  [3.4, 7.0, 'Слой за слоем', 'композит премиум-класса, каждый слой — светом', 'Қабат-қабатымен'],
  [7.0, 10, 'Форма и блеск', 'как у природного зуба', 'Пішін мен жылтыр'],
];
const FX = M, FY = 300, FW = W - 2 * M, FH = 1120;
export function draw(g, t) {
  if (t >= 12.8) return eEnd(g, t - 12.8, { code: 'ЗУБЫ' });
  eBg(g, E.bone);
  brand(g, M, 170, seg(t, 0, .4)); eRule(g, M, 210, W - 2 * M, seg(t, .1, .8));
  // рамка с видео: в открытии выезжает снизу и растёт
  const op = ease.io(seg(t, 1.35, 2.15));
  const fy = lerp(1020, FY, op), fh = lerp(700, FH, op);
  const s = t < V0 ? 0 : t < V1 ? src(t) : 9.99;
  const zoom = t < V1 ? 1.02 + .05 * seg(t, V0, V1) : 1.07 + .04 * seg(t, V1, 12.8);
  framed(g, 'round', FX, fy, FW, fh, () => { g.filter = 'saturate(.88) contrast(1.04)'; cover(g, clipImg('r', s, NF), FX, fy, FW, fh, { zoom }); g.filter = 'none'; }, { r: 44 });
  // открытие
  if (t < 2.1) {
    const a = 1 - seg(t, 1.0, 1.4);
    g.save(); g.globalAlpha = a;
    eLabel(g, 'Художественная реставрация', M, 330, seg(t, .1, .5), { color: E.clay });
    eTitle(g, 'Искусство\n*реставрации*', M, 500, t - .2, { size: 132 });
    text(g, 'Қалпына келтіру өнері', M, 830, { size: 30, weight: 500, color: E.mute, align: 'left', alpha: seg(t, .7, 1.1) });
    g.restore();
  }
  // этапы
  if (t >= V0 - .2 && t < V1) {
    for (let i = 0; i < STEPS.length; i++) {
      const [a0, a1, ru, sub, kzs] = STEPS[i]; if (s < a0 || s > a1) continue;
      const w = Math.min(seg(s, a0, a0 + .3), 1 - seg(s, a1 - .25, a1)) * seg(t, V0 - .2, V0 + .2);
      eIndex(g, i + 1, 4, M, 1520, w);
      eRule(g, M + 170, 1510, W - 2 * M - 170, seg(s, a0, a1), E.clay);
      g.save(); g.globalAlpha = w; eTitle(g, ru, M, 1640, (s - a0) * 1.2, { size: 76 }); g.restore();
      text(g, sub, M, 1702, { size: 32, weight: 500, color: E.ink, align: 'left', alpha: w });
      text(g, kzs, M, 1748, { size: 26, weight: 500, color: E.mute, align: 'left', alpha: w });
    }
  }
  // результат
  if (t >= V1) {
    const lt = t - V1;
    eLabel(g, 'Результат', M, 1520, seg(lt, 0, .4), { color: E.clay });
    eTitle(g, 'Реставрацию не заметит никто.\n*Заметят улыбку.*', M, 1625, lt - .1, { size: 52 });
    text(g, 'Қалпына келтіруді ешкім байқамайды — күлкіңізді байқайды', M, 1790, { size: 24, weight: 500, color: E.mute, align: 'left', alpha: seg(lt, .6, 1) });
    const o = seg(t, 12.5, 12.8); if (o > 0) { g.fillStyle = `rgba(243,239,233,${o})`; g.fillRect(0, 0, W, H); }
  }
}
