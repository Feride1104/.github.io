// Ролик 3 · 3D-анимация · «Подарок семье на Новый год»
import { W, H, C, seg, ease, lerp, clamp, text, pill, vignette, glow, sparkle, endCard, flash, titleBlock, snow } from './lib.js';
import { THREE, makeStage, makeGift, makeFigure, makeTooth, makeOrnament, makeSnow, seedRandom, sparkleSprite } from './lib3d.js';
export const dur = 16;
let S, gift, fam = [], tooth, snowP, orns = [], sparks = [], light;

export function init() {
  seedRandom(5);
  S = makeStage({ bg: 0x18243f });
  gift = makeGift(); S.scene.add(gift);
  const specs = [
    { height: 1.75, shirt: 0x2d3f6b, pants: 0x1d2333, hair: 0x2a1d16, x: -.55 },
    { height: 1.6, shirt: 0xa8637a, pants: 0x22325a, hair: 0x4a2a1a, long: true, x: .55 },
    { height: 1.05, shirt: 0xf08a24, pants: 0x2d3f6b, hair: 0x3b2a20, x: 0 },
  ];
  for (const s of specs) { const f = makeFigure(s); f.userData.x = s.x; f.visible = false; S.scene.add(f); fam.push(f); }
  tooth = makeTooth(); tooth.visible = false; S.scene.add(tooth);
  snowP = makeSnow(1100); S.scene.add(snowP);
  const cols = [0xc9a063, 0x7a2f45, 0xfdfaf5, 0x9fb7e0, 0xc9a063, 0x7a2f45];
  const opos = [[-2.6, -1.2], [2.5, -1.6], [-1.9, 1.3], [2.2, 1.1], [-3.4, -3], [3.6, -2.6]];
  cols.forEach((c, i) => { const o = makeOrnament(c, .26 + (i % 3) * .06); o.position.set(opos[i][0], .3, opos[i][1]); S.scene.add(o); orns.push(o); });
  const sm = sparkleSprite(); for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(sm); s.userData.seed = [Math.random() * 6.28, Math.random(), Math.random()]; s.visible = false; S.scene.add(s); sparks.push(s); }
  light = new THREE.PointLight(0xffd9a0, 0, 8, 1.2); light.position.set(0, 2, 0); S.scene.add(light);
}

function render3d(t) {
  snowP.userData.update(t);
  // камера: наезд, потом подъём
  const a = ease.io(seg(t, 0, 4)), b = ease.io(seg(t, 4, 8.5)), c = ease.io(seg(t, 8.5, 12));
  const camZ = lerp(lerp(16, 11.5, a), 12.6, b) + c * .6, camY = lerp(lerp(5.0, 3.4, a), 3.6, b) + c * .6, ang = lerp(-.3, .1, a) + b * -.1 + c * .08;
  S.camera.position.set(Math.sin(ang) * camZ, camY, Math.cos(ang) * camZ); S.camera.lookAt(0, lerp(1.25, 2.75, b) - c * .55, 0);
  gift.rotation.y = Math.sin(t * .5) * .12 + lerp(-.4, 0, a);
  const lidP = seg(t, 4, 4.9); const lid = gift.userData.lid;
  const shakeP = seg(t, 3.2, 4) * (1 - seg(t, 4, 4.05));
  gift.position.x = Math.sin(t * 60) * .03 * shakeP; gift.scale.setScalar(1 + Math.sin(t * 30) * .02 * shakeP);
  lid.position.set(lidP * 1.6, 1.5 + ease.out(lidP) * 2.2 - Math.pow(seg(t, 4.6, 5.6), 2) * 3.6, lidP * .8); lid.rotation.set(lidP * 1.2, 0, -lidP * 2.4);
  lid.visible = t < 5.6;
  light.intensity = 18 * seg(t, 4, 4.5) * (1 - .6 * seg(t, 5, 6));
  fam.forEach((f, i) => {
    const p = ease.back(seg(t, 4.5 + i * .25, 5.3 + i * .25)); f.visible = p > 0;
    f.position.set(lerp(0, f.userData.x, p), lerp(.3, 1.5, p), i === 2 ? .55 : -.2);
    if (t > 5.6) f.position.y = 1.5 + Math.abs(Math.sin((t - 5.6) * 4 + i)) * .12 * (1 - seg(t, 8, 9));
    f.scale.setScalar(Math.max(.001, p));
    const wave = t > 5.5 ? Math.sin(t * 9 + i) * .4 : 0; f.userData.arms[i === 1 ? 0 : 1].rotation.z = (i === 1 ? -1 : 1) * (2.4 + wave) * seg(t, 5.2, 5.8);
    f.rotation.y = Math.sin(t * 1.5 + i) * .15;
  });
  const tp = ease.out(seg(t, 8.3, 9.4)); tooth.visible = tp > 0;
  tooth.position.set(0, lerp(1.6, 4.6, tp), .2); tooth.scale.setScalar(.85 * tp + .001); tooth.rotation.y = t * 1.3; tooth.rotation.z = Math.sin(t * 2) * .08;
  sparks.forEach((s, i) => {
    const [ph, r1, r2] = s.userData.seed; const p = seg(t, 4.1 + r1 * .4, 6.5 + r2); s.visible = p > 0 && p < 1 || t > 8.5;
    if (t < 8.5) { s.position.set(Math.cos(ph) * p * 2.4, 2 + p * 3 * (r1 + .3), Math.sin(ph) * p * 1.4); s.scale.setScalar(.5 * (1 - p) + .1); }
    else { const q = t * .8 + ph; s.position.set(Math.cos(q) * 1.1, 4.6 + Math.sin(q * 1.3) * .6, Math.sin(q) * 1.1); s.scale.setScalar(.25 + .15 * Math.sin(t * 6 + ph)); }
    s.material.opacity = 1;
  });
  orns.forEach((o, i) => { o.position.y = .3 + Math.abs(Math.sin(t * 1.2 + i)) * .04; o.rotation.y = t * .5 + i; });
  S.render();
}

export function draw(g, t) {
  if (t < 12.2) {
    render3d(t);
    g.drawImage(S.canvas, 0, 0);
    if (t > 4 && t < 4.6) glow(g, W / 2, 1150, 700, 'rgba(255,220,160,.9)', (1 - seg(t, 4, 4.6)) * .8);
    if (t < 4.2) titleBlock(g, 'Что подарить *семье* на Новый год?', 'Отбасыңызға жаңа жылға не сыйлайсыз?', W / 2, 330, t - .2, { size: 88, box: 'rgba(15,24,48,.7)' });
    else if (t < 8.4) titleBlock(g, '*Здоровые улыбки* всей семьи', 'Бүкіл отбасының сау күлкісі', W / 2, 330, t - 4.7, { size: 92, box: 'rgba(15,24,48,.7)' });
    else {
      const lt = t - 8.6; const a = seg(lt, 0, .4);
      g.save(); g.globalAlpha = a; pill(g, 60, 1330, W - 120, 330, 'rgba(15,24,48,.82)', { r: 40 }); g.restore();
      text(g, 'Вам — «Все зубы под ключ»', W / 2, 1420, { size: 50, weight: 800, alpha: a });
      text(g, 'Ребёнку — знакомство', W / 2, 1495, { size: 50, weight: 800, color: C.gold2, alpha: seg(lt, .4, .8) });
      text(g, 'с доктором в подарок', W / 2, 1560, { size: 50, weight: 800, color: C.gold2, alpha: seg(lt, .4, .8) });
      text(g, 'Сізге — толық пакет, балаңызға — дәрігермен танысу сыйлыққа', W / 2, 1620, { size: 27, weight: 500, color: C.sky, alpha: seg(lt, .8, 1.2) });
    }
    vignette(g, .4);
    flash(g, t, 12.05, .3);
  } else {
    endCard(g, t - 12.2, { code: 'СЕМЬЯ', sub: 'Ребёнку — чистка и знакомство\nс доктором в подарок', subKz: 'Балаңызға — тазалау мен танысу сыйлыққа' });
    vignette(g, .3);
  }
}
