// Ролик 4 · 3D-инфографика · «Что входит в 300 000 ₸?»
import { W, H, C, seg, ease, lerp, clamp, text, pill, vignette, glow, endCard, flash, titleBlock, kz } from './lib.js';
import { THREE, makeStage, makeTooth, makeSnow, seedRandom, sparkleSprite, textCard, RB, shiny } from './lib3d.js';
export const dur = 18;
let S, tooth, cards = [], snowP, ring, sparks = [];
const ITEMS = [
  ['01', 'Консультация и план', 'Кеңес және емдеу жоспары', '3 000 ₸'],
  ['02', 'Профчистка', 'Кәсіби тазалау', '20 000 ₸'],
  ['03', 'Кариес — до 14 зубов', '14 тіске дейін тісжегі', '238 000 ₸'],
  ['04', 'Каналы — до 3 зубов', '3 тіске дейін түбір өзегі', '96 600 ₸'],
];
const T0 = 2.6, STEP = 1.9;

export function init() {
  seedRandom(9);
  S = makeStage({ bg: 0x18243f });
  S.floor.material.color.set(0x16213d);
  tooth = makeTooth(); S.scene.add(tooth);
  ITEMS.forEach(([n, ru, k, price]) => {
    const tex = textCard([[ru, 74, '#1d2333', 800], [k, 46, '#7a2f45', 600], ['по прайсу ' + price, 42, '#6b6a72', 600]], { w: 1100, h: 330, icon: (x, cx, cy) => { x.fillStyle = '#c9a063'; x.beginPath(); x.arc(cx, cy, 62, 0, 7); x.fill(); x.fillStyle = '#18243f'; x.font = '800 54px Inter'; x.textAlign = 'center'; x.fillText(n, cx, cy + 19); } });
    const grp = new THREE.Group();
    const back = new THREE.Mesh(RB(3.4, 1.02, .12, .08), shiny(0xc9a063, { metalness: .5, roughness: .3 })); grp.add(back);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.3, .99), new THREE.MeshStandardMaterial({ map: tex, roughness: .6 })); face.position.z = .065; grp.add(face);
    grp.traverse(m => { if (m.isMesh) m.castShadow = true; });
    S.scene.add(grp); cards.push(grp);
  });
  ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .045, 16, 120), shiny(0xc9a063, { metalness: .9, roughness: .2, emissive: 0x3a2a10 })); S.scene.add(ring);
  snowP = makeSnow(700); S.scene.add(snowP);
  const sm = sparkleSprite(); for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(sm); s.userData.ph = Math.random() * 6.28; S.scene.add(s); sparks.push(s); }
}

function render3d(t) {
  snowP.userData.update(t);
  const intro = ease.out(seg(t, 0, 1.4)), list = ease.io(seg(t, T0 - .4, T0 + .4)), fin = ease.io(seg(t, 10.4, 11.4));
  S.camera.position.set(0, lerp(2.2, 2.9, list), lerp(9, 12.2, list) - fin * 2.2); S.camera.lookAt(0, lerp(1.9, 2.55, list) - fin * .5, 0);
  // зуб: в центре → наверх-влево (маленький) → снова в центр
  const tx = 0, ty = lerp(1.9, 5.05, list), ts = lerp(1.35, .62, list);
  tooth.position.set(lerp(tx, 0, fin), lerp(ty, 2.25, fin), 0); tooth.scale.setScalar(lerp(ts, 1.1, fin) * (.6 + .4 * intro));
  tooth.rotation.set(.15, t * 1.2, Math.sin(t * 1.5) * .06);
  ring.position.copy(tooth.position); ring.position.y += .1; ring.rotation.set(Math.PI / 2 + Math.sin(t) * .15, 0, t * .4); ring.scale.setScalar(tooth.scale.x * (1 + .05 * Math.sin(t * 3)));
  cards.forEach((c, i) => {
    const p = ease.out(seg(t, T0 + i * STEP, T0 + i * STEP + .8));
    const y = 3.75 - i * 1.08;
    const away = ease.in(seg(t, 10.2 + i * .08, 11 + i * .08));
    c.visible = p > 0 && away < 1;
    c.position.set(lerp(5.5, 0, p) + away * (i % 2 ? 6 : -6), y, lerp(-3, .4, p));
    c.rotation.set(0, lerp(-1.3, 0, p) + Math.sin(t * 1.2 + i) * .04, lerp(.3, 0, p));
  });
  sparks.forEach((s, i) => { const q = t * .9 + s.userData.ph; const r = 1.6 * tooth.scale.x; s.position.set(tooth.position.x + Math.cos(q) * r, tooth.position.y + Math.sin(q * 1.7) * .6 * tooth.scale.x, Math.sin(q) * r); s.scale.setScalar((.18 + .12 * Math.sin(t * 5 + i)) * tooth.scale.x); });
  S.render();
}

function counter(t) {
  let sum = 0; ITEMS.forEach((it, i) => { const p = ease.out(seg(t, T0 + i * STEP + .3, T0 + i * STEP + 1.1)); sum += p * Number(it[3].replace(/\D/g, '')); });
  return Math.round(sum / 100) * 100;
}
const fmt = n => n.toLocaleString('ru-RU').replace(/,/g, ' ') + ' ₸';

export function draw(g, t) {
  if (t < 14.4) {
    render3d(t);
    g.drawImage(S.canvas, 0, 0);
    if (t < T0) titleBlock(g, 'Что входит в *300\u00a0000\u00a0₸*?', '300 000 ₸ ішіне не кіреді?', W / 2, 330, t - .2, { size: 96, box: 'rgba(15,24,48,.72)' });
    else if (t < 10.4) {
      const a = seg(t, T0, T0 + .4);
      g.save(); g.globalAlpha = a; pill(g, 60, 1615, W - 120, 150, 'rgba(15,24,48,.82)', { r: 36 });
      text(g, 'Ценность по прайсу', 110, 1685, { size: 34, weight: 600, align: 'left', color: C.sky });
      text(g, 'Прайс бойынша құны', 110, 1731, { size: 26, weight: 500, align: 'left', color: 'rgba(159,183,224,.7)' });
      text(g, fmt(counter(t)), W - 110, 1725, { size: 72, weight: 800, align: 'right', color: '#fff' });
      g.restore();
    } else {
      const lt = t - 10.6;
      titleBlock(g, 'Всё это — *одной ценой*', 'Мұның бәрі — бір бағамен', W / 2, 330, lt, { size: 92, box: 'rgba(15,24,48,.72)' });
      const p = ease.back(seg(lt, .8, 1.3));
      g.save(); g.translate(W / 2, 1420); g.scale(p, p); pill(g, -360, -95, 720, 190, C.gold, { r: 40, shadow: 40 }); text(g, '300 000 ₸', 0, 38, { size: 112, weight: 800, color: C.navy }); g.restore();
      text(g, 'вместо 357 600 ₸ по прайсу · выгода 57 600 ₸', W / 2, 1580, { size: 34, weight: 600, color: C.gold2, alpha: seg(lt, 1.3, 1.7) });
      text(g, 'или Kaspi 0-0-12 — 25 000 ₸ в месяц', W / 2, 1640, { size: 38, weight: 700, alpha: seg(lt, 1.6, 2) });
      text(g, 'немесе айына 25 000 ₸', W / 2, 1688, { size: 30, weight: 500, color: C.sky, alpha: seg(lt, 1.6, 2) });
    }
    vignette(g, .4);
    flash(g, t, 14.25, .3);
  } else {
    endCard(g, t - 14.4, { code: 'ЗУБЫ', sub: 'Цена фиксируется при записи\nлечение — до 31 марта', subKz: 'Баға жазылған кезде бекітіледі' });
    vignette(g, .3);
  }
}
