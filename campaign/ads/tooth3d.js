// 3D-зуб в разрезе для обучающих роликов: эмаль, дентин, пульпа, каналы, корни, десна, кость
import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';
import { W, H } from './lib.js';
export { THREE };

const V = (x, y) => new THREE.Vector2(x, y);
const lerpN = (a, b, f) => a + (b - a) * f;
// профили (r, y)
const P = {
  enamel: [[0, 1.74], [.18, 1.76], [.38, 1.86], [.52, 1.97], [.64, 1.95], [.76, 1.8], [.83, 1.58], [.82, 1.36], [.75, 1.13], [.64, .96], [.57, .86]],
  dentin: [[0, 1.6], [.2, 1.63], [.4, 1.74], [.52, 1.8], [.64, 1.72], [.7, 1.52], [.68, 1.3], [.62, 1.1], [.56, .95], [.55, .78], [.5, .66], [.34, .62], [0, .6]],
  pulp: [[0, 1.12], [.16, 1.22], [.3, 1.38], [.38, 1.36], [.42, 1.18], [.38, .98], [.28, .82], [.12, .76], [0, .75]],
  root: [[.3, .82], [.29, .5], [.26, .15], [.21, -.3], [.15, -.72], [.08, -1.0], [0, -1.08]],
  trunk: [[.58, .9], [.56, .72], [.5, .6], [.34, .52], [.15, .5], [0, .5]],
  canal: [[.085, .86], [.075, .4], [.06, -.15], [.04, -.7], [.022, -.95], [0, -1.0]],
};
const ROOTS = [{ x: -.3, rot: -.13 }, { x: .3, rot: .13 }];
function lathe(pts, phi0, phiLen, seg = 72) { return new THREE.LatheGeometry(pts.map(([r, y]) => V(Math.max(r, 1e-4), y)), seg, phi0, phiLen); }
// плоский срез: симметричная фигура из профиля
function capShape(pts, xo = 0, rot = 0, pivotY = .82) {
  const tr = ([x, y]) => { const dy = y - pivotY, c = Math.cos(rot), s = Math.sin(rot); return V(xo + x * c - dy * s, pivotY + x * s + dy * c); };
  const right = pts.map(([r, y]) => tr([r, y])), left = pts.slice().reverse().map(([r, y]) => tr([-r, y]));
  return new THREE.Shape([...right, ...left]);
}
export function makeEnv(R) { return new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; }
function boneTex() { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 380; i++) { x.fillStyle = `rgba(190,160,120,${.12 + r() * .18})`; x.beginPath(); x.ellipse(r() * 512, r() * 512, 4 + r() * 14, 3 + r() * 9, r() * 3, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.6, .6); t.colorSpace = THREE.SRGBColorSpace; return t; }
export const MAT = () => ({
  enamel: new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, color: 0xfbf8f2, roughness: .14, clearcoat: 1, clearcoatRoughness: .06, sheen: .3, sheenColor: new THREE.Color(0xdfeaff), envMapIntensity: 1.1 }),
  enamelCut: new THREE.MeshStandardMaterial({ color: 0xfdfdff, roughness: .35, envMapIntensity: .6 }),
  dentin: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, color: 0xe9c48f, roughness: .55, envMapIntensity: .5 }),
  pulp: new THREE.MeshStandardMaterial({ color: 0xe5605a, roughness: .5, emissive: 0x5a1410, envMapIntensity: .4 }),
  canal: new THREE.MeshStandardMaterial({ color: 0xd9544c, roughness: .5, emissive: 0x4a0f0c }),
  nerve: new THREE.MeshStandardMaterial({ color: 0xffe0a8, roughness: .4, emissive: 0x7a5520 }),
  vesselR: new THREE.MeshStandardMaterial({ color: 0xc0302c, roughness: .45, emissive: 0x300808 }),
  vesselB: new THREE.MeshStandardMaterial({ color: 0x4a62c8, roughness: .45, emissive: 0x0a1030 }),
  gum: new THREE.MeshPhysicalMaterial({ color: 0xe07c84, roughness: .5, sheen: .8, sheenColor: new THREE.Color(0xffd6d6), clearcoat: .3, envMapIntensity: .5 }),
  bone: new THREE.MeshStandardMaterial({ color: 0xe8d6b4, roughness: .9, envMapIntensity: .4, map: boneTex() }),
  caries: new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: .8 }),
  cavity: new THREE.MeshStandardMaterial({ color: 0xb98a66, roughness: .7 }),
  fill: new THREE.MeshPhysicalMaterial({ color: 0xf4f6ff, roughness: .3, clearcoat: .6, emissive: 0x000000 }),
});
const mesh = (geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; return o; };
function halfTooth(M, phi0) {
  const g = new THREE.Group();
  g.add(mesh(lathe(P.enamel, phi0, Math.PI), M.enamel));
  const tr = mesh(lathe(P.trunk, phi0, Math.PI), M.dentin); g.add(tr);
  const zs = phi0 > 0 ? -1 : 1; for (const x of [-.3, .3]) { const c = mesh(new THREE.SphereGeometry(.25, 40, 24), M.enamel); c.scale.set(1, .55, 1); c.position.set(x, 1.86, zs * .27); g.add(c); }
  for (const r of ROOTS) { const rg = new THREE.Group(); const m = mesh(lathe(P.root, phi0, Math.PI, 48), M.enamel); m.position.y = -.82; rg.add(m); rg.position.set(r.x, .82, 0); rg.rotation.z = r.rot; g.add(rg); }
  // корни красим в «цемент» (чуть теплее эмали)
  g.children.forEach(rg => { if (rg.isGroup) rg.children[0].material = M.dentin; });
  return g;
}
export function buildTooth(M) {
  const T = { root: new THREE.Group() };
  // задняя половина (остаётся) + срезы
  const back = halfTooth(M, Math.PI / 2); T.back = back;
  const cap = (shape, m, z) => { const o = mesh(new THREE.ShapeGeometry(shape, 24), m, false); o.position.z = z; return o; };
  T.capEnamel = cap(capShape(P.enamel), M.enamelCut, .001);
  T.capDentin = new THREE.Group(); T.capDentin.add(cap(capShape(P.dentin), M.dentin, .002)); for (const r of ROOTS) T.capDentin.add(cap(capShape(P.root, r.x, r.rot), M.dentin, .002));
  T.capPulp = new THREE.Group(); T.capPulp.add(cap(capShape(P.pulp), M.pulp, .003)); for (const r of ROOTS) T.capPulp.add(cap(capShape(P.canal, r.x, r.rot), M.canal, .003));
  back.add(T.capEnamel, T.capDentin, T.capPulp);
  // нерв и сосуды в пульпе/каналах (тонкие трубки, слегка над срезом)
  T.nerves = new THREE.Group();
  const tube = (pts, r, m) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, r, 8), m, false);
  for (const rr of ROOTS) {
    const s = Math.sign(rr.x), c = Math.cos(rr.rot), sn = Math.sin(rr.rot);
    const along = (y, dx = 0) => { const dy = y - .82; return new THREE.Vector3(rr.x + dx * c - dy * sn, .82 + dx * sn + dy * c, .02); };
    T.nerves.add(tube([along(-1.02), along(-.5, .005), along(.1, -.01), along(.6), new THREE.Vector3(s * .12, 1.0, .02), new THREE.Vector3(s * .22, 1.25, .02)], .013, M.nerve));
    T.nerves.add(tube([along(-.98, .02), along(-.4, .03), along(.3, .025), new THREE.Vector3(s * .2, .95, .02), new THREE.Vector3(s * .3, 1.28, .02)], .008, M.vesselR));
    T.nerves.add(tube([along(-.98, -.02), along(-.4, -.025), along(.3, -.03), new THREE.Vector3(s * .05, .95, .02), new THREE.Vector3(s * .1, 1.2, .02)], .008, M.vesselB));
  }
  back.add(T.nerves);
  // передняя половина (уезжает)
  T.front = halfTooth(M, -Math.PI / 2);
  T.root.add(back, T.front);
  // десна и кость: выдавленные срезы челюсти (задняя половина)
  const gumShape = new THREE.Shape(); gumShape.moveTo(-6, .3); gumShape.lineTo(-6, .72); gumShape.bezierCurveTo(-1.5, .74, -.95, .98, -.6, .96); gumShape.bezierCurveTo(-.55, .9, -.55, .7, -.6, .45); gumShape.lineTo(-.7, .3); gumShape.closePath();
  const gumShape2 = new THREE.Shape(); gumShape2.moveTo(6, .3); gumShape2.lineTo(6, .72); gumShape2.bezierCurveTo(1.5, .74, .95, .98, .6, .96); gumShape2.bezierCurveTo(.55, .9, .55, .7, .6, .45); gumShape2.lineTo(.7, .3); gumShape2.closePath();
  const ex = (sh, m, d = 1.5) => { const o = mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 3, curveSegments: 32 }), m); o.position.z = -d - .03; return o; };
  const boneShape = new THREE.Shape(); boneShape.moveTo(-6, -4.6); boneShape.lineTo(6, -4.6); boneShape.lineTo(6, .36); boneShape.bezierCurveTo(1.5, .4, 1.0, .5, .75, .5); boneShape.lineTo(-.75, .5); boneShape.bezierCurveTo(-1.0, .5, -1.5, .4, -4, .36); boneShape.closePath();
  // «лунки» под корни вырезаем отверстиями
  for (const r of ROOTS) boneShape.holes.push(new THREE.Path(capShape([[.34, .46], ...P.root.slice(2).map(([x, y]) => [x + .035, y - .03])], r.x, r.rot).getPoints(40)));
  T.jaw = new THREE.Group(); T.gum = new THREE.Group(); T.gum.add(ex(gumShape, M.gum), ex(gumShape2, M.gum)); T.bone = ex(boneShape, M.bone);
  T.jaw.add(T.bone, T.gum); T.root.add(T.jaw);
  // кариес / полость / пломба — плоские фигуры на срезе
  const blob = (pts) => new THREE.Shape(pts.map(([x, y]) => V(x, y)));
  // кариес из фиссуры: «бутон», который уходит вглубь через эмаль в дентин (k=1) и до пульпы (k≈1.3)
  const surf = (x) => { const e = P.enamel, r = Math.abs(x); for (let i = 1; i < e.length; i++) if (e[i][0] >= r) { const f = (r - e[i - 1][0]) / (e[i][0] - e[i - 1][0]); return lerpN(e[i - 1][1], e[i][1], f); } return e[e.length - 1][1]; };
  const cariesPts = (k, wob = 1, x0 = .07) => { const kk = Math.min(k, 1), wT = .035 + .09 * kk, wM = .03 + .17 * kk + .05 * Math.max(0, k - 1), bot = 1.73 - (.03 + .5 * k), out = [];
    for (let i = 0; i <= 10; i++) { const x = x0 - wT + 2 * wT * i / 10; out.push([x, surf(x) + .01]); }
    const N = 26; for (let i = 1; i < N; i++) { const f = i / N, a = Math.PI * f; const y = lerpN(surf(x0 + wT), bot, (1 - Math.cos(a)) / 2), hw = lerpN(wT, 0, f) + wM * Math.pow(Math.sin(a), .9);
      const w = 1 + wob * .09 * Math.sin(f * 17 + 1.7) * Math.sin(a); out.push([x0 + hw * w, y]); }
    for (let i = N - 1; i > 0; i--) { const f = i / N, a = Math.PI * f; const y = lerpN(surf(x0 - wT), bot, (1 - Math.cos(a)) / 2), hw = lerpN(wT, 0, f) + wM * Math.pow(Math.sin(a), .9);
      const w = 1 + wob * .09 * Math.sin(f * 13 + .4) * Math.sin(a); out.push([x0 - hw * w, y]); }
    return out.reverse(); };
  T.cariesPts = cariesPts;
  T.caries = mesh(new THREE.ShapeGeometry(blob(cariesPts(1)), 1), M.caries, false); T.caries.position.z = .0045; back.add(T.caries);
  T.cavity = mesh(new THREE.ShapeGeometry(blob(cariesPts(1)), 1), M.cavity, false); T.cavity.position.z = .0042; back.add(T.cavity);
  T.fill = mesh(new THREE.ShapeGeometry(blob(cariesPts(1)), 1), M.fill, false); T.fill.position.z = .005; back.add(T.fill);
  T.caries.visible = T.cavity.visible = T.fill.visible = false;
  return T;
}
// сцена: прозрачный фон (рисуем градиент в 2D), мягкие тени
export function makeScene() {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.setPixelRatio(1); R.setClearColor(0x000000, 0);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.environment = makeEnv(R);
  const cam = new THREE.PerspectiveCamera(28, W / H, .1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c8, .9));
  const key = new THREE.DirectionalLight(0xfff4e8, 2.4); key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 20 }); key.shadow.radius = 10; key.shadow.bias = -.0004; scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe9ff, 1.4); rim.position.set(-4, 3, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xfff0e0, .6); fill.position.set(-3, 1, 4); scene.add(fill);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: .16 })); sh.rotation.x = -Math.PI / 2; sh.position.y = -1.6; sh.receiveShadow = true; scene.add(sh);
  return { R, scene, cam, key, shadow: sh, canvas };
}
// проекция 3D-точки в пиксели кадра
export function proj(cam, obj, x, y, z) { const v = new THREE.Vector3(x, y, z); obj.localToWorld(v); v.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
export function setCaries(T, k) { T.caries.geometry.dispose(); T.caries.geometry = new THREE.ShapeGeometry(new THREE.Shape(T.cariesPts(Math.max(.02, k)).map(([x, y]) => V(x, y))), 1); }
export function setShape(m, T, k, wob = 1) { m.geometry.dispose(); m.geometry = new THREE.ShapeGeometry(new THREE.Shape(T.cariesPts(Math.max(.02, k), wob).map(([x, y]) => V(x, y))), 1); }
