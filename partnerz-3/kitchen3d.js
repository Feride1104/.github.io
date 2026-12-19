import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

/* ================================================================
   PartnerZ — a ceiling-height kitchen assembled in a real interior
   units: metres. Floor y=0, back wall z=0.
   Wall composition: [text + credenza] [tall bank A] [run + uppers] [tall bank B]
   ================================================================ */
const canvas = document.getElementById('kcanvas');
const stage = canvas.parentElement;
const MOB = () => innerWidth <= 820;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#d8cdbf');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);

/* ---------- textures ---------- */
const manager = new THREE.LoadingManager();
const loader = new THREE.TextureLoader(manager);
const maxAniso = renderer.capabilities.getMaxAnisotropy();
const tex = (url, srgb = true, rep) => {
  const t = loader.load(url);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, maxAniso);
  if (rep) t.repeat.set(rep[0], rep[1]);
  return t;
};
const T_OAK = tex('img/oak2.webp');
const T_STONE = tex('img/stone.webp');
const T_FLOOR = tex('img/floor.webp', true, [3.5, 6]);
const T_PLASTER = tex('img/plaster.webp', false, [3, 2]);
// reeded (fluted) normal map: 30 flutes per 0.75 m = 25 mm reeds
const T_REED = (() => {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 4;
  const c = cv.getContext('2d'), img = c.createImageData(1024, 4), N = 30;
  for (let x = 0; x < 1024; x++) {
    const p = (x * N / 1024) % 1;
    let nx = (2 * p - 1) * .92;
    if (p < .05 || p > .95) nx = 0;                // tiny flat groove between reeds
    const nz = Math.sqrt(1 - nx * nx);
    for (let y = 0; y < 4; y++) { const i = (y * 1024 + x) * 4; img.data[i] = (nx * .5 + .5) * 255; img.data[i + 1] = 128; img.data[i + 2] = nz * 255; img.data[i + 3] = 255; }
  }
  c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, maxAniso);
  return t;
})();

/* world-scaled UVs so grain is continuous and never stretched */
function worldUV(g, su, sv, ox = 0, oy = 0, oz = 0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz;
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (az >= ax && az >= ay) uv.setXY(i, x / su, y / sv);
    else if (ax >= ay) uv.setXY(i, z / su, y / sv);
    else uv.setXY(i, x / su, z / sv);
  }
  uv.needsUpdate = true;
  return g;
}

/* ---------- materials ---------- */
const M = {
  wall: new THREE.MeshStandardMaterial({ color: '#d6c8b6', roughness: .95, bumpMap: T_PLASTER, bumpScale: .9, envMapIntensity: .35 }),
  wallL: new THREE.MeshStandardMaterial({ color: '#cdbfab', roughness: .95, bumpMap: T_PLASTER, bumpScale: .9, envMapIntensity: .35 }),
  wallR: new THREE.MeshStandardMaterial({ color: '#c7b8a4', roughness: .95, envMapIntensity: .3 }),
  ceil: new THREE.MeshStandardMaterial({ color: '#efe9e0', emissive: '#efe9e0', emissiveIntensity: .22, roughness: 1, envMapIntensity: .3 }),
  skirt: new THREE.MeshStandardMaterial({ color: '#e9e3d9', roughness: .6 }),
  floor: new THREE.MeshStandardMaterial({ map: T_FLOOR, roughness: .45, envMapIntensity: .55 }),
  oak: new THREE.MeshStandardMaterial({ map: T_OAK, roughness: .5, envMapIntensity: .5 }),
  reed: new THREE.MeshStandardMaterial({ map: T_OAK, normalMap: T_REED, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .5, envMapIntensity: .55 }),
  green: new THREE.MeshPhysicalMaterial({ color: '#2c4537', roughness: .5, clearcoat: .2, clearcoatRoughness: .6, envMapIntensity: .5 }),
  cream: new THREE.MeshPhysicalMaterial({ color: '#e7dfd2', roughness: .45, clearcoat: .15, clearcoatRoughness: .6, envMapIntensity: .5 }),
  carcass: new THREE.MeshStandardMaterial({ color: '#2d2a26', roughness: .75, envMapIntensity: .3 }),
  inner: new THREE.MeshStandardMaterial({ color: '#3a3530', roughness: .8 }),
  stone: new THREE.MeshPhysicalMaterial({ map: T_STONE, roughness: .18, clearcoat: .5, clearcoatRoughness: .12, envMapIntensity: .85 }),
  brass: new THREE.MeshStandardMaterial({ color: '#c3a06a', metalness: 1, roughness: .3, envMapIntensity: 1.1 }),
  bronze: new THREE.MeshStandardMaterial({ color: '#7a5a3c', metalness: 1, roughness: .38, envMapIntensity: 1 }),
  steel: new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 1, roughness: .22, envMapIntensity: 1 }),
  black: new THREE.MeshStandardMaterial({ color: '#1a1b1a', roughness: .55, envMapIntensity: .4 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0b0d0e', roughness: .05, metalness: .2, clearcoat: 1, envMapIntensity: 1.3 }),
  vitGlass: new THREE.MeshPhysicalMaterial({ color: '#d7dcd6', roughness: .04, metalness: 0, transparent: true, opacity: .22, envMapIntensity: 1.4, depthWrite: false }),
  vitBack: new THREE.MeshStandardMaterial({ color: '#5a4a3a', emissive: '#ffcf94', emissiveIntensity: .05, roughness: .8 }),
  leather: new THREE.MeshStandardMaterial({ color: '#8b5633', roughness: .55, envMapIntensity: .5 }),
  ceramic: new THREE.MeshStandardMaterial({ color: '#efe9df', roughness: .35, envMapIntensity: .7 }),
  clay: new THREE.MeshStandardMaterial({ color: '#b5673f', roughness: .85 }),
  sage: new THREE.MeshStandardMaterial({ color: '#8a9a80', roughness: .6 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#4a6440', roughness: .7, envMapIntensity: .4 }),
  leaf2: new THREE.MeshStandardMaterial({ color: '#5f7a4e', roughness: .7, envMapIntensity: .4 }),
  bark: new THREE.MeshStandardMaterial({ color: '#5b4a3a', roughness: .9 }),
  led: new THREE.MeshStandardMaterial({ color: '#2a261f', emissive: '#ffcf8f', emissiveIntensity: 0, roughness: .5 }),
  line: new THREE.MeshStandardMaterial({ color: '#d9d3c9', emissive: '#fff1dc', emissiveIntensity: .3, roughness: .5 }),
  down: new THREE.MeshBasicMaterial({ color: '#fff6e8' }),
};

const root = new THREE.Group(); scene.add(root);
const kitchen = new THREE.Group(); root.add(kitchen);
function mesh(geom, mat, x, y, z, parent = kitchen, { cast = true, recv = true } = {}) {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv;
  parent.add(m); return m;
}
const rbox = (w, h, d, r = .005) => new RoundedBoxGeometry(w, h, d, 2, r);
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const wood = (w, h, d, x, y, z, r = .005) => worldUV(rbox(w, h, d, r), .75, 1.9, x + 4, y, z);
const stoneG = (w, h, d, x, y, z, r = .004) => worldUV(rbox(w, h, d, r), 1.8, .6, x + 4, y, z + 2);
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

/* ================= ROOM ================= */
const RX0 = -3.4, RX1 = 3.62, RZ = 12, RH = 3.1;
mesh(new THREE.PlaneGeometry(RX1 - RX0, RZ).rotateX(-Math.PI / 2), M.floor, (RX0 + RX1) / 2, 0, RZ / 2, root, { cast: false });
mesh(new THREE.PlaneGeometry(RX1 - RX0, RH), M.wall, (RX0 + RX1) / 2, RH / 2, 0, root, { cast: false });
mesh(new THREE.PlaneGeometry(RX1 - RX0, RZ).rotateX(Math.PI / 2), M.ceil, (RX0 + RX1) / 2, RH, RZ / 2, root, { cast: false });
mesh(new THREE.PlaneGeometry(RZ, RH).rotateY(-Math.PI / 2), M.wallR, RX1, RH / 2, RZ / 2, root, { cast: false });
const WZ0 = 1.8, WZ1 = 4.8, WY1 = 2.75;
const lw = (z0, z1, y0, y1) => mesh(bx(.2, y1 - y0, z1 - z0), M.wallL, RX0 - .1, (y0 + y1) / 2, (z0 + z1) / 2, root);
lw(0, WZ0, 0, RH); lw(WZ1, RZ, 0, RH); lw(WZ0, WZ1, WY1, RH); lw(WZ0, WZ1, -.01, .05);
[WZ0, WZ1, (WZ0 + WZ1) / 2].forEach(z => mesh(bx(.06, WY1, .05), M.black, RX0 + .01, WY1 / 2, z, root));
mesh(bx(.06, .05, WZ1 - WZ0), M.black, RX0 + .01, WY1, (WZ0 + WZ1) / 2, root);
mesh(bx(.06, .04, WZ1 - WZ0), M.black, RX0 + .01, .06, (WZ0 + WZ1) / 2, root);
const skyCv = document.createElement('canvas'); skyCv.width = 512; skyCv.height = 512;
(() => {
  const c = skyCv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#cfdde3'); g.addColorStop(.55, '#f2eadc'); g.addColorStop(1, '#b9c0a0');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512); c.filter = 'blur(18px)';
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${70 + Math.random() * 40},${100 + Math.random() * 40},${60 + Math.random() * 30},.55)`; c.beginPath(); c.arc(Math.random() * 512, 330 + Math.random() * 200, 40 + Math.random() * 70, 0, 7); c.fill(); }
})();
const skyT = new THREE.CanvasTexture(skyCv); skyT.colorSpace = THREE.SRGBColorSpace;
const skyM = new THREE.MeshBasicMaterial({ map: skyT, toneMapped: false });
mesh(new THREE.PlaneGeometry(WZ1 - WZ0 + .6, WY1 + .3).rotateY(Math.PI / 2), skyM, RX0 - 1.2, WY1 / 2, (WZ0 + WZ1) / 2, root, { cast: false, recv: false });
mesh(bx(RX1 - RX0, .08, .015), M.skirt, (RX0 + RX1) / 2, .04, .0075, root, { cast: false });
// linear light slots in the ceiling + a few downlights
const ceilLines = [];
[[1.5, 1.15, 2.6], [1.5, 3.55, 2.6], [-2.0, 1.1, 2.0]].forEach(([x, z, w]) => ceilLines.push(mesh(bx(w, .01, .035), M.line, x, RH - .004, z, root, { cast: false })));
for (const [x, z] of [[-1.5, 4.5], [1.5, 5.6], [-2.6, 2.6]]) mesh(new THREE.CircleGeometry(.045, 24).rotateX(Math.PI / 2), M.down, x, RH - .002, z, root, { cast: false, recv: false });

/* ================= KITCHEN ================= */
const parts = [];
// from: x/y/z offsets (part hides inside the wall, a carcass or the ceiling) · g: grow along axis from its edge (a: -1 min, 1 max, 0 centre) · s: pop scale
function part(obj, t, from, dur = .42) {
  obj.userData.base = { p: obj.position.clone(), r: obj.rotation.clone(), s: obj.scale.clone() };
  if (from.g) {
    obj.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(obj), ax = from.g, a = from.a === undefined ? -1 : from.a;
    from.d = a === 0 ? 0 : (a < 0 ? bb.min[ax] : bb.max[ax]) - obj.position[ax];
  }
  parts.push({ obj, t, dur, from });
  return obj;
}
const grp = (x, y, z, parent = kitchen) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

const PL = .08, CT = .86, CTT = .06, TOP = CT + CTT;     // plinth, countertop bottom / thickness / top
const D = .6, FZ = D + .011, TOPG = RH - .03;              // carcass depth, front plane, top of tall fronts (shadow gap)
const A = [-.3, .3], R = [.9, 1.5, 2.1], B = [2.7, 3.3];   // column / module centres
const UY0 = 1.52;                                          // uppers bottom

// ---- 02: carcasses (dark), plinths, end panel, island body, credenza ----
[...A, ...B].forEach((x, i) => { const g = grp(x, (PL + RH) / 2, D / 2); mesh(bx(.6, RH - PL, D), M.carcass, 0, 0, 0, g); part(g, 1.05 + i * .06, { g: 'y' }, .42); });
R.forEach((x, i) => { const g = grp(x, (PL + CT) / 2, D / 2); mesh(bx(.6, CT - PL, D), M.carcass, 0, 0, 0, g); part(g, 1.3 + i * .06, { g: 'y' }, .35); });
R.forEach((x, i) => { const g = grp(x, (UY0 + RH) / 2, .19); mesh(bx(.6, RH - UY0, .38), M.carcass, 0, 0, 0, g); part(g, 1.45 + i * .06, { g: 'y', a: 1 }, .38); });
{ const g = grp(1.5, PL / 2, .27); mesh(bx(4.2, PL, .54), M.black, 0, 0, 0, g); part(g, 1.05, { g: 'x' }, .45); }
{ const g = grp(-.62, RH / 2, D / 2 + .01); mesh(wood(.025, RH, D + .02, -.62, RH / 2, D / 2), M.oak, 0, 0, 0, g); part(g, 1.62, { g: 'y' }, .35); }
const IX = 1.5, IZ = 2.32, IW = 2.3, ID = 1.05, IH = .95;
{ const g = grp(IX, (PL + IH - .06) / 2, IZ - .06); mesh(bx(IW - .14, IH - .06 - PL, .78), M.carcass, 0, 0, 0, g); mesh(bx(IW - .3, PL, .66), M.black, 0, -(IH - .06 - PL) / 2 - PL / 2 + .001, 0, g); part(g, 1.4, { g: 'y' }, .4); }
// credenza under the wall text
const CX = -2.05;
{ const g = grp(CX, .14 + .27, .22); mesh(bx(2.0, .54, .44), M.carcass, 0, 0, 0, g); part(g, 1.6, { g: 'x', a: 0 }, .4); }

// ---- 02: open niche shell in bank B (coffee station) ----
const NY0 = 1.0, NY1 = 1.6;

// ---- 03: countertop, backsplash, island stone, fronts ----
{ const g = grp(1.5, CT + CTT / 2, .315); mesh(stoneG(1.8, CTT, .63, 1.5, CT, .315), M.stone, 0, 0, 0, g); part(g, 2.0, { g: 'x' }, .42); }
{ const g = grp(1.5, (TOP + UY0) / 2, .011); mesh(stoneG(1.8, UY0 - TOP, .02, 1.5, 1.2, 0), M.stone, 0, 0, 0, g, { cast: false }); part(g, 2.08, { g: 'y' }, .35); }
{ const g = grp(IX, IH - .03, IZ); mesh(stoneG(IW, .06, ID, IX, IH, IZ), M.stone, 0, 0, 0, g); part(g, 2.04, { g: 'x', a: 0 }, .45); }
[-1, 1].forEach((s, i) => { const g = grp(IX + s * (IW / 2 - .03), (IH - .06) / 2, IZ); mesh(stoneG(.06, IH - .06, ID, IX + s, .5, IZ), M.stone, 0, 0, 0, g); part(g, 2.18 + i * .05, { g: 'y', a: 1 }, .38); });  // waterfall ends pour down
// gola channel under the worktop
{ const g = grp(1.5, CT - .02, D - .02); mesh(bx(1.8, .04, .04), M.black, 0, 0, 0, g); part(g, 2.1, { g: 'x' }, .3); }
// tall bank A: two full-height reeded oak doors with long brass pulls (a mirrored pair)
A.forEach((x, i) => {
  const h = TOPG - PL - .006, y = PL + .003 + h / 2, g = grp(x, y, FZ);
  mesh(wood(.596, h, .02, x, y, FZ), M.reed, 0, 0, 0, g);
  mesh(rbox(.016, 1.3, .03, .007), M.brass, i ? -.26 : .26, -.1, .022, g);
  part(g, 2.15 + i * .05, { z: -.55 }, .4);
});
// lower run: handleless green drawers under the gola channel; middle top drawer opens at the end
let openDrawer;
R.forEach((x, i) => {
  const top = grp(x, CT - .04 - .125, FZ);
  mesh(rbox(.594, .246, .02), M.green, 0, 0, 0, top);
  if (i === 1) { mesh(bx(.52, .17, .5), M.inner, 0, -.02, -.26, top); openDrawer = top; }
  part(top, 2.22 + i * .05, { z: -.5 }, .35);
  const h = CT - .04 - .25 - PL - .006, bot = grp(x, PL + .003 + h / 2, FZ);
  mesh(rbox(.594, h, .02), M.green, 0, 0, 0, bot);
  part(bot, 2.26 + i * .05, { z: -.5 }, .35);
});
// uppers to the ceiling: cream doors left/right, a bronze-framed glass vitrine in the middle
const UH = TOPG - UY0 - .006, UYc = UY0 + .003 + UH / 2, UZ = .38 + .011;
[R[0], R[2]].forEach((x, i) => { const g = grp(x, UYc, UZ); mesh(rbox(.596, UH, .02), M.cream, 0, 0, 0, g); part(g, 2.3 + i * .06, { z: -.35 }, .38); });
const vitrine = grp(R[1], UYc, UZ);
{
  const g = vitrine;
  mesh(bx(.56, UH - .04, .01), M.vitBack, 0, 0, -.36, g, { cast: false });
  [-.42, 0, .42].forEach(y => mesh(rbox(.54, .012, .3, .004), M.vitGlass, 0, y, -.18, g, { cast: false }));
  // objects on the vitrine shelves
  const vase = lathe([[0, 0], [.05, 0], [.07, .08], [.045, .2], [.03, .24], [0, .24]]);
  const bowl = new THREE.SphereGeometry(.08, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  mesh(vase, M.ceramic, -.12, -.42 + .006, -.2, g).scale.set(1, 1.1, 1); mesh(vase, M.clay, .12, -.42 + .006, -.2, g).scale.set(.8, .8, .8);
  mesh(bowl, M.sage, -.1, .08, -.2, g).scale.y = .55; mesh(bowl, M.ceramic, .12, .07, -.2, g).scale.y = .5;
  mesh(vase, M.sage, 0, .42 + .006, -.2, g).scale.set(.9, 1.3, .9);
  mesh(lathe([[0, 0], [.035, 0], [.04, .1], [0, .1]]), M.ceramic, -.13, -UH / 2 + .03, -.2, g);
  // bronze frame + glass
  const fw = .025;
  [[0, UH / 2 - fw / 2, .596, fw], [0, -UH / 2 + fw / 2, .596, fw], [-.298 + fw / 2, 0, fw, UH], [.298 - fw / 2, 0, fw, UH]]
    .forEach(([x, y, w, h]) => mesh(rbox(w, h, .025, .004), M.bronze, x, y, 0, g));
  mesh(new THREE.PlaneGeometry(.596 - 2 * fw, UH - 2 * fw), M.vitGlass, 0, 0, .004, g, { cast: false, recv: false });
  part(g, 2.4, { z: -.35 }, .4);
}
// tall bank B: column 1 = ovens, column 2 = coffee niche
{
  const x = B[0];
  const h1 = TOPG - 1.98, g1 = grp(x, 1.98 + h1 / 2, FZ); mesh(wood(.596, h1 - .006, .02, x, 1.98 + h1 / 2, FZ), M.reed, 0, 0, 0, g1); part(g1, 2.28, { z: -.55 }, .38);
  [[1.4, .56], [.93, .45]].forEach(([y0, h], i) => {
    const g = grp(x, y0 + h / 2, FZ + .004);
    mesh(rbox(.594, h - .008, .03), M.glass, 0, 0, 0, g);
    mesh(rbox(.46, .016, .035, .007), M.bronze, 0, h / 2 - .06, .03, g);
    mesh(bx(.1, .018, .004), M.black, 0, h / 2 - .1, .017, g);
    part(g, 2.32 + i * .05, { z: -.55 }, .35);
  });
  const h2 = .93 - PL - .006, g2 = grp(x, PL + .003 + h2 / 2, FZ); mesh(wood(.596, h2, .02, x, PL + h2 / 2, FZ), M.reed, 0, 0, 0, g2); part(g2, 2.38, { z: -.55 }, .35);
}
let niche;
{
  const x = B[1];
  const h1 = TOPG - NY1, g1 = grp(x, NY1 + h1 / 2, FZ); mesh(wood(.596, h1 - .006, .02, x, NY1 + h1 / 2, FZ), M.reed, 0, 0, 0, g1); part(g1, 2.3, { z: -.55 }, .38);
  [[PL, .46], [PL + .46, NY0 - PL - .46]].forEach(([y0, h], i) => { const g = grp(x, y0 + h / 2 + .003, FZ); mesh(wood(.596, h - .006, .02, x, y0 + h / 2, FZ), M.reed, 0, 0, 0, g); part(g, 2.34 + i * .04, { z: -.55 }, .35); });
  // niche: carve the carcass visually with an oak liner, stone back, LED and a coffee machine
  niche = grp(x, (NY0 + NY1) / 2, 0);
  mesh(stoneG(.56, NY1 - NY0 - .02, .01, x, 1.3, 0), M.stone, 0, 0, .25, niche, { cast: false });
  mesh(wood(.56, .02, .36, x, NY0, .4), M.oak, 0, -(NY1 - NY0) / 2 + .01, .43, niche);
  mesh(wood(.56, .02, .36, x, NY1, .4), M.oak, 0, (NY1 - NY0) / 2 - .01, .43, niche);
  [-1, 1].forEach(s => mesh(wood(.02, NY1 - NY0, .36, x + s, 1.3, .4), M.oak, s * .29, 0, .43, niche));
  mesh(bx(.5, .008, .012), M.led, 0, (NY1 - NY0) / 2 - .025, .58, niche, { cast: false });
  const cm = grp(-.03, -(NY1 - NY0) / 2 + .02 + .19, .42, niche);
  mesh(rbox(.28, .38, .34, .03), M.black, 0, 0, 0, cm); mesh(rbox(.24, .1, .3, .02), M.steel, 0, .12, .02, cm);
  mesh(lathe([[0, 0], [.03, 0], [.035, .07], [0, .07]]), M.ceramic, .2, -.19, .05, cm);
  part(niche, 2.42, { z: -.6 }, .35);
}
// island: kitchen-side green drawers + reeded oak on the seating side
[-0.72, 0, 0.72].forEach((dx, i) => { const g = grp(IX + dx, (PL + IH - .06) / 2, IZ - .06 - .39 - .011); mesh(rbox(.71, IH - .06 - PL - .01, .02), M.green, 0, 0, 0, g); part(g, 2.4 + i * .04, { z: .5 }, .35); });
{ const w = IW - .14, h = IH - .06 - PL, y = PL + h / 2, z = IZ - .06 + .39 + .011, g = grp(IX, y, z); mesh(wood(w, h, .02, IX, y, z), M.reed, 0, 0, 0, g); part(g, 2.45, { z: -.5 }, .4); }
// credenza fronts (reeded) + slim black base
[-.75, -.25, .25, .75].forEach((dx, i) => { const g = grp(CX + dx, .41, .451); mesh(wood(.496, .53, .02, CX + dx, .41, .45), M.reed, 0, 0, 0, g); part(g, 2.5 + i * .04, { z: -.4 }, .35); });
{ const g = grp(CX, .07, .2); mesh(bx(1.9, .14, .36), M.black, 0, 0, 0, g); part(g, 1.6, { g: 'x', a: 0 }, .4); }
{ const g = grp(CX, .69, .22); mesh(wood(2.02, .03, .46, CX, .69, .22), M.oak, 0, 0, 0, g); part(g, 2.55, { g: 'x', a: 0 }, .35); }
// hob on the island, sink + brass tap on the run
{ const g = grp(IX + .45, IH + .002, IZ - .12); mesh(rbox(.62, .005, .5, .002), M.glass, 0, 0, 0, g, { cast: false });
  const ring = new THREE.MeshBasicMaterial({ color: '#4a4d50' });
  [[-.15, -.1, .09], [.15, -.1, .07], [-.15, .12, .07], [.15, .12, .09]].forEach(([x, z, r]) => mesh(new THREE.RingGeometry(r - .004, r, 40).rotateX(-Math.PI / 2), ring, x, .004, z, g, { cast: false }));
  part(g, 2.6, { y: -.06 }, .25); }
{ const g = grp(1.5, TOP + .001, .3);
  mesh(rbox(.56, .004, .4, .002), M.steel, 0, 0, 0, g, { cast: false });
  mesh(new THREE.CircleGeometry(.025, 20).rotateX(-Math.PI / 2), M.black, 0, .003, .05, g, { cast: false });
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, .32, 0), new THREE.Vector3(0, .38, .07), new THREE.Vector3(0, .33, .18)]);
  mesh(new THREE.TubeGeometry(curve, 40, .012, 12), M.brass, 0, 0, -.22, g);
  part(g, 2.66, { y: -.45 }, .3); }

// ---- 04: light & life ----
// linear brass pendant over the island
const pendant = grp(IX, 1.95, IZ);
{
  mesh(rbox(1.7, .045, .07, .015), M.brass, 0, 0, 0, pendant, { cast: false });
  mesh(bx(1.62, .006, .045), M.led, 0, -.024, 0, pendant, { cast: false });
  [-.7, .7].forEach(x => mesh(new THREE.CylinderGeometry(.002, .002, RH - 1.95, 6), M.black, x, (RH - 1.95) / 2, 0, pendant, { cast: false }));
  part(pendant, 2.95, { y: 1.3 }, .55);
}
const pLights = [-.55, 0, .55].map(x => { const L = new THREE.PointLight('#ffcf94', 0, 4, 2); L.position.set(x, -.12, 0); pendant.add(L); return L; });
// counter stools with backrests (leather)
[-.65, 0, .65].forEach((dx, i) => {
  const g = grp(IX + dx, 0, IZ + .78);
  mesh(rbox(.42, .06, .4, .025), M.leather, 0, .68, 0, g);
  mesh(rbox(.4, .22, .04, .018), M.leather, 0, .86, .2, g).rotation.x = -.12;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.CylinderGeometry(.009, .011, .66, 8), M.black, sx * .17, .33, sz * .16, g);
  mesh(bx(.34, .012, .012), M.black, 0, .26, -.16, g); mesh(bx(.34, .012, .012), M.black, 0, .26, .16, g);
  part(g, 2.75 + i * .06, { g: 'y' }, .35);
});
// olive tree by the window
{
  const g = grp(-2.85, 0, 2.6);
  mesh(lathe([[0, 0], [.2, 0], [.26, .05], [.28, .5], [.27, .52], [0, .52]]), M.clay, 0, 0, 0, g);
  const trunk = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .45, 0), new THREE.Vector3(.05, .9, .02), new THREE.Vector3(-.04, 1.35, 0), new THREE.Vector3(.02, 1.7, .03)]);
  mesh(new THREE.TubeGeometry(trunk, 20, .03, 8), M.bark, 0, 0, 0, g);
  const leafG = new THREE.SphereGeometry(1, 10, 8), rnd = (a, b) => a + Math.random() * (b - a);
  [M.leaf, M.leaf2].forEach(mat => {
    const n = 70, inst = new THREE.InstancedMesh(leafG, mat, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const th = rnd(0, 6.28), r = rnd(.05, .42), h = rnd(1.25, 2.05);
      o.position.set(Math.cos(th) * r, h, Math.sin(th) * r); o.scale.set(rnd(.05, .09), rnd(.016, .025), rnd(.025, .04));
      o.rotation.set(rnd(-1, 1), rnd(0, 6.28), rnd(-.6, .6)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix);
    }
    inst.castShadow = true; g.add(inst);
  });
  part(g, 2.85, { s: .001 }, .5);
}
// decor: on the credenza, on the island
{
  const g = grp(CX, .705, .22);
  mesh(lathe([[0, 0], [.07, 0], [.11, .12], [.07, .34], [.04, .4], [0, .4]]), M.ceramic, -.6, 0, 0, g);
  mesh(lathe([[0, 0], [.08, 0], [.1, .08], [.05, .22], [0, .22]]), M.clay, -.38, 0, .03, g);
  [0, 1, 2].forEach(k => mesh(bx(.32 - k * .03, .035, .24), new THREE.MeshStandardMaterial({ color: ['#e5ddcf', '#3d5747', '#c9a36b'][k], roughness: .8 }), .45, .018 + k * .035, 0, g));
  mesh(new THREE.TorusKnotGeometry(.05, .016, 80, 10), M.bronze, .45, .18, 0, g);
  part(g, 3.0, { s: .001 }, .4);
  const g3 = grp(IX - .55, IH, IZ + .05);
  mesh(new THREE.SphereGeometry(.17, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.ceramic, 0, .08, 0, g3).scale.y = .45;
  const fruit = new THREE.MeshStandardMaterial({ color: '#d98a3a', roughness: .5 });
  [[0, .02], [.06, -.04], [-.055, -.03]].forEach(([x, z]) => mesh(new THREE.SphereGeometry(.042, 20, 14), fruit, x, .07, z, g3));
  mesh(wood(.45, .025, .3, IX, IH, IZ), M.oak, .55, .0125, .1, g3).rotation.y = .2;
  part(g3, 3.05, { s: .001 }, .4);
}
// LED strips that switch on in the evening
mesh(bx(1.76, .008, .012), M.led, 1.5, UY0 - .006, .33, kitchen, { cast: false });
mesh(bx(4.1, .006, .01), M.led, 1.5, .004, .55, kitchen, { cast: false });
mesh(bx(IW - .4, .006, .01), M.led, IX, .004, IZ + .33, kitchen, { cast: false });
mesh(bx(1.9, .006, .01), M.led, CX, .13, .4, kitchen, { cast: false });

/* ---------- 01: the drawing — green lines drawn by hand ---------- */
const lineMat = new LineMaterial({ color: 0x1c9844, linewidth: 2.4, transparent: true, opacity: 0, depthWrite: false });
const blue = new THREE.Group(); kitchen.add(blue);
const P = (...a) => a.map(([x, y, z]) => new THREE.Vector3(x, y, z));
const rectF = (x0, z0, x1, z1, y = .004) => P([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y, z0]);
const rectW = (x0, y0, x1, y1, z = .006) => P([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]);
const vW = (x, y0, y1) => P([x, y0, .006], [x, y1, .006]);
const BP = [
  [rectF(-.6, 0, .6, .62), .35], [rectF(.6, 0, 2.4, .62), .42], [rectF(2.4, 0, 3.6, .62), .49], [rectF(IX - IW / 2, IZ - ID / 2, IX + IW / 2, IZ + ID / 2), .56],
  [rectW(-.6, 0, .6, RH), .5], [rectW(2.4, 0, 3.6, RH), .56], [rectW(.6, 0, 2.4, TOP), .62], [rectW(.6, UY0, 2.4, RH), .68],
  [vW(0, 0, RH), .72], [vW(3.0, 0, RH), .74], [vW(1.2, PL, CT), .76], [vW(1.8, PL, CT), .78], [vW(1.2, UY0, RH), .8], [vW(1.8, UY0, RH), .82],
  [rectW(2.4, 1.4, 3.0, 1.96), .84], [rectW(3.0, NY0, 3.6, NY1), .86],
  [P([-.6, .004, 1.1], [3.6, .004, 1.1]), .88], [P([-.6, .004, 1.02], [-.6, .004, 1.18]), .88], [P([3.6, .004, 1.02], [3.6, .004, 1.18]), .88],
  [P([-.75, 0, .006], [-.75, RH, .006]), .9], [P([-.83, RH - .002, .006], [-.67, RH - .002, .006]), .9], [P([-.83, .002, .006], [-.67, .002, .006]), .9],
].map(([pts, t]) => {
  const g = new LineGeometry(); g.setPositions(pts.flatMap(v => [v.x, v.y, v.z]));
  const l = new Line2(g, lineMat); l.computeLineDistances(); blue.add(l);
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { l, g, pts, L, t, k: -1 };
});
function drawBP(b, k) {
  if (Math.abs(k - b.k) < .002) return; b.k = k;
  b.l.visible = k > 0; if (k <= 0) return;
  const len = b.L[b.L.length - 1] * k, out = [b.pts[0]];
  for (let i = 1; i < b.pts.length; i++) {
    if (b.L[i] <= len) out.push(b.pts[i]);
    else { const f = (len - b.L[i - 1]) / (b.L[i] - b.L[i - 1]); out.push(b.pts[i - 1].clone().lerp(b.pts[i], f)); break; }
  }
  if (out.length < 2) out.push(out[0].clone());
  b.g.dispose(); const g = new LineGeometry(); g.setPositions(out.flatMap(v => [v.x, v.y, v.z])); b.l.geometry = g; b.g = g; b.l.computeLineDistances();
}
const dimLabel = (txt, w) => {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d'); c.fillStyle = '#1c9844'; c.font = '600 72px Geologica, sans-serif'; c.textAlign = 'center'; c.fillText(txt, 256, 90);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  blue.add(m); return m;
};
const lab1 = dimLabel('4200 мм', 1.0); lab1.rotation.x = -Math.PI / 2; lab1.position.set(1.5, .006, 1.3);
const lab2 = dimLabel('3100 мм', 1.0); lab2.rotation.z = Math.PI / 2; lab2.position.set(-.52, 2.2, .008);
const labs = [lab1, lab2];

/* ---------- step texts: on the wall (desktop) / in a panel under the scene (phone) ---------- */
const tpl = document.getElementById('wallText').content;
const STEPS = [...tpl.querySelectorAll('.wt')].map(n => ({ num: n.querySelector('span').textContent, h: n.querySelector('h2').textContent, p: n.querySelector('p').textContent }));
const kicker = tpl.querySelector('.wt-kicker').textContent.trim().toUpperCase();
const TW = 2.7, TH = 1.35, TX = CX + .12, TY = 1.78;
const textMeshes = STEPS.map(() => {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  m.position.set(TX, TY, .012); root.add(m); m.userData.cv = cv; return m;
});
function wrap(c, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur); return lines;
}
function drawTexts() {
  const F = 'Geologica, system-ui, sans-serif';
  textMeshes.forEach((tm, i) => {
    const cv = tm.userData.cv, c = cv.getContext('2d'), s = STEPS[i];
    c.clearRect(0, 0, cv.width, cv.height);
    c.fillStyle = '#1c9844'; c.beginPath(); c.arc(18, 52, 16, 0, 7); c.fill();
    c.fillStyle = '#5a5f5a'; c.font = `500 54px ${F}`; c.fillText(kicker + '   ' + s.num + ' / 04', 54, 72);
    c.fillStyle = '#161816'; c.font = `700 210px ${F}`;
    const tl = wrap(c, s.h, 1980); tl.forEach((l, k) => c.fillText(l, 0, 290 + k * 205));
    c.fillStyle = '#3f443f'; c.font = `400 82px ${F}`;
    const y0 = 290 + (tl.length - 1) * 205 + 140;
    wrap(c, s.p, 1850).forEach((l, k) => c.fillText(l, 4, y0 + k * 100));
    tm.material.map.needsUpdate = true;
  });
  need = true;
}
const panelItems = [...document.querySelectorAll('.kpanel .kp')];

/* ================= LIGHT ================= */
const hemi = new THREE.HemisphereLight('#f4efe6', '#8a7560', .4); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe3c2', 4.6);
sun.position.set(-9.8, 5.0, 5.2); sun.target.position.set(.9, 0, 2.6); scene.add(sun, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 26 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
const fill = new THREE.DirectionalLight('#dfe6ee', .35); fill.position.set(3, 4, 9); scene.add(fill);
const under = new THREE.RectAreaLight('#ffcf94', 0, 1.7, .12); under.position.set(1.5, UY0 - .01, .3); under.lookAt(1.5, 0, .3); scene.add(under);
const nicheL = new THREE.RectAreaLight('#ffcf94', 0, .5, .1); nicheL.position.set(B[1], NY1 - .03, .4); nicheL.lookAt(B[1], 0, .4); scene.add(nicheL);
const vitL = new THREE.PointLight('#ffcf94', 0, 1.6, 2); vitL.position.set(R[1], 2.3, .2); scene.add(vitL);

/* ================= CAMERA PATH ================= */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// [t, position, target, close-up]
const KD = [
  [0,    V(3.9, 2.6, 10.6), V(.3, 1.4, .3)],
  [1,    V(1.0, 2.25, 7.6), V(-.1, 1.4, .4)],
  [1.5,  V(2.9, 1.75, 5.2), V(1.3, 1.2, .6), 1],
  [2,    V(.3, 1.8, 7.3), V(-.1, 1.5, .2)],
  [2.5,  V(.1, 1.55, 4.8), V(1.6, 1.25, .5), 1],
  [3,    V(-.5, 1.8, 7.3), V(-.1, 1.5, .2)],
  [3.45, V(3.0, 1.9, 5.4), V(1.5, 1.05, 2.2), 1],
  [3.75, V(.6, 1.45, 4.7), V(1.8, 1.3, .4), 1],
  [4.1,  V(.9, 1.75, 7.3), V(.3, 1.5, .2)],
  [4.3,  V(1.0, 1.75, 7.7), V(.3, 1.5, .2)],
];
const KM = [
  [0,    V(1.9, 2.5, 10.5), V(1.5, 1.4, .4)],
  [1,    V(1.6, 2.2, 7.4), V(1.5, 1.35, .5)],
  [1.5,  V(3.0, 1.7, 5.0), V(1.6, 1.15, .6), 1],
  [2,    V(1.3, 1.8, 7.0), V(1.5, 1.5, .4)],
  [2.5,  V(.3, 1.55, 4.6), V(1.6, 1.25, .5), 1],
  [3,    V(1.8, 1.8, 7.0), V(1.5, 1.5, .4)],
  [3.45, V(3.0, 1.85, 5.2), V(1.5, 1.05, 2.2), 1],
  [3.75, V(.5, 1.45, 4.5), V(1.8, 1.3, .4), 1],
  [4.1,  V(1.4, 1.8, 7.2), V(1.5, 1.5, .5)],
  [4.3,  V(1.5, 1.8, 7.6), V(1.5, 1.5, .5)],
];
let KEYS = KD, posCurve, tgtCurve;
function buildPath() {
  KEYS = MOB() ? KM : KD;
  const pp = KEYS.map(k => { const p = k[1].clone(); p.z = Math.min(p.z, RZ - .5); p.x = THREE.MathUtils.clamp(p.x, RX0 + .3, RX1 - .3); return p; });
  posCurve = new THREE.CatmullRomCurve3(pp, false, 'centripetal');
  tgtCurve = new THREE.CatmullRomCurve3(KEYS.map(k => k[2].clone()), false, 'centripetal');
}
function keyU(T) {
  const n = KEYS.length - 1;
  for (let i = 0; i < n; i++) if (T <= KEYS[i + 1][0]) return (i + (T - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])) / n;
  return 1;
}

/* ================= TIMELINE ================= */
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const easeOut = v => 1 - Math.pow(1 - v, 3);
const smooth = (a, b, v) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const cDay = new THREE.Color('#ffe3c2'), cEve = new THREE.Color('#ffb877');
const sDay = new THREE.Color('#ffffff'), sEve = new THREE.Color('#8f86a0');
const tmpC = new THREE.Color(), lookV = new THREE.Vector3();
const envMats = [];
scene.traverse(o => { if (o.isMesh && o.material.envMapIntensity !== undefined && !envMats.some(e => e[0] === o.material)) envMats.push([o.material, o.material.envMapIntensity]); });

const state = { T: 0 };
let need = true, lastStep = -1;
function update() {
  const T = state.T;
  for (const { obj, t, dur, from } of parts) {
    const k = clamp01((T - t) / dur), e = k * k * (3 - 2 * k), b = obj.userData.base, r = 1 - e;
    obj.visible = k > 0;
    if (!obj.visible) continue;
    obj.position.set(b.p.x + (from.x || 0) * r, b.p.y + (from.y || 0) * r, b.p.z + (from.z || 0) * r);
    if (from.g) { const sc = Math.max(.001, e); obj.scale[from.g] = sc; obj.position[from.g] = b.p[from.g] + from.d * (1 - sc); }
    if (from.s !== undefined) { const s = lerp(from.s, 1, k < 1 ? 1 - Math.pow(1 - k, 2) * (1 + 2.2 * k) : 1); obj.scale.setScalar(Math.max(.001, s)); }
  }
  // drawing
  const bo = smooth(.3, .45, T) * (1 - smooth(1.6, 2.0, T));
  lineMat.opacity = .95 * bo; blue.visible = bo > .001;
  if (blue.visible) BP.forEach(b2 => drawBP(b2, smooth(b2.t, b2.t + .28, T)));
  labs.forEach(l => l.material.opacity = bo * smooth(1.0, 1.15, T));
  // texts
  const m = MOB();
  textMeshes.forEach((tm, i) => {
    const a = i === 0 ? smooth(.45, .7, T) : smooth(i + .72, i + .92, T);
    const b = i === 3 ? 0 : smooth(i + 1.22, i + 1.37, T);
    tm.material.opacity = m ? 0 : a * (1 - b); tm.visible = tm.material.opacity > .001;
  });
  const step = Math.max(0, Math.min(3, Math.floor(T - .4)));
  if (step !== lastStep) { lastStep = step; panelItems.forEach((p, i) => p.classList.toggle('on', i === step)); }
  // the middle drawer opens at the end
  if (openDrawer && T > 3.4) openDrawer.position.z = openDrawer.userData.base.p.z + .4 * easeOut(clamp01((T - 3.5) / .4));
  // day -> evening, lights on
  const ev = smooth(3.1, 3.6, T);
  sun.intensity = lerp(4.6, .3, ev); sun.color.lerpColors(cDay, cEve, ev);
  hemi.intensity = lerp(.4, .1, ev); fill.intensity = lerp(.35, .05, ev);
  M.ceil.emissiveIntensity = lerp(.22, .04, ev);
  envMats.forEach(([mt, v]) => mt.envMapIntensity = v * lerp(1, .35, ev));
  skyM.color.lerpColors(sDay, sEve, ev);
  pLights.forEach(L => L.intensity = 4 * ev);
  under.intensity = 16 * ev; nicheL.intensity = 10 * ev; vitL.intensity = 1.5 * ev;
  M.led.emissiveIntensity = 3 * ev; M.line.emissiveIntensity = lerp(.3, 2.2, ev);
  M.vitBack.emissiveIntensity = lerp(.05, .9, ev);
  scene.background.set('#d8cdbf').lerp(tmpC.set('#3b3631'), ev * .6);
  renderer.toneMappingExposure = lerp(1.05, 1.0, ev);
  // camera
  const u = keyU(T);
  posCurve.getPoint(u, camera.position);
  tgtCurve.getPoint(u, lookV);
  camera.lookAt(lookV);
  const c = document.getElementById('bnum');
  if (c) c.textContent = '0' + Math.max(1, Math.min(4, Math.round(T)));
  need = true;
}

/* ================= SIZE / LOOP ================= */
let W = 0, H = 0, mobState = null, lastR = 0, slow = 0, dprCut = 0;
const dpr = m => Math.max(.75, Math.min(devicePixelRatio || 1, m ? 1.6 : 1.75) - dprCut * .35);
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight, m = MOB();
  if (!w || !h) return;
  if (w === W && Math.abs(h - H) < 2 && m === mobState) return;
  W = w; H = h;
  renderer.setPixelRatio(dpr(m));
  renderer.setSize(w, h, false);
  lineMat.resolution.set(w, h);
  camera.aspect = w / h; camera.fov = m ? 50 : 38; camera.updateProjectionMatrix();
  if (m !== mobState) {
    mobState = m;
    sun.shadow.mapSize.set(m ? 1024 : 2048, m ? 1024 : 2048);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    buildPath(); drawTexts();
  }
  update();
}
let visible = true;
new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) need = true; }, { rootMargin: '100px' }).observe(stage);
// adaptive quality: if frames are slow while scrolling, lower the render resolution
function loop(now) {
  requestAnimationFrame(loop);
  if (!(need && visible)) return;
  need = false;
  renderer.render(scene, camera);
  const dt = now - lastR; lastR = now;
  if (dt < 200) slow = dt > 42 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 12 && dprCut < 3) {
    slow = 0; dprCut++;
    renderer.setPixelRatio(dpr(MOB())); renderer.setSize(W, H, false);
    if (dprCut === 2) { renderer.shadowMap.type = THREE.PCFShadowMap; scene.traverse(o => o.material && (o.material.needsUpdate = true)); }
  }
}
manager.onLoad = () => { need = true; };
addEventListener('resize', resize);
resize();
document.fonts && document.fonts.load('700 100px Geologica').then(drawTexts);
document.fonts && document.fonts.ready.then(drawTexts);

gsap.to(state, { T: 4.3, ease: 'none', onUpdate: update,
  scrollTrigger: { trigger: '.build', start: 'top bottom', end: 'bottom bottom', scrub: .7 } });
update();
requestAnimationFrame(loop);
stage.classList.add('ready');
