import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

/* ================================================================
   PartnerZ — kitchen assembled in a real interior (WebGL)
   units: metres. Floor y=0, back wall z=0, room x -3.2 … 2.42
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
const T_FLOOR = tex('img/floor.webp', true, [2.8, 6]);
const T_PLASTER = tex('img/plaster.webp', false, [3, 2]);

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
  wallR: new THREE.MeshStandardMaterial({ color: '#c9b9a5', roughness: .95, envMapIntensity: .3 }),
  wall: new THREE.MeshStandardMaterial({ color: '#d9cbb9', roughness: .95, bumpMap: T_PLASTER, bumpScale: .9, envMapIntensity: .35 }),
  wallL: new THREE.MeshStandardMaterial({ color: '#cfc0ac', roughness: .95, bumpMap: T_PLASTER, bumpScale: .9, envMapIntensity: .35 }),
  ceil: new THREE.MeshStandardMaterial({ color: '#efe9e0', emissive: '#efe9e0', emissiveIntensity: .22, roughness: 1, envMapIntensity: .3 }),
  skirt: new THREE.MeshStandardMaterial({ color: '#efeae2', roughness: .6 }),
  floor: new THREE.MeshStandardMaterial({ map: T_FLOOR, roughness: .5, envMapIntensity: .55 }),
  oak: new THREE.MeshStandardMaterial({ map: T_OAK, roughness: .52, envMapIntensity: .5 }),
  green: new THREE.MeshPhysicalMaterial({ color: '#2f4a3b', roughness: .42, clearcoat: .25, clearcoatRoughness: .5, envMapIntensity: .55 }),
  carcass: new THREE.MeshStandardMaterial({ color: '#ece7de', roughness: .7, envMapIntensity: .4 }),
  stone: new THREE.MeshPhysicalMaterial({ map: T_STONE, roughness: .2, clearcoat: .5, clearcoatRoughness: .15, envMapIntensity: .8 }),
  brass: new THREE.MeshStandardMaterial({ color: '#c6a46c', metalness: 1, roughness: .28, envMapIntensity: 1.1 }),
  steel: new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 1, roughness: .22, envMapIntensity: 1 }),
  black: new THREE.MeshStandardMaterial({ color: '#1b1d1c', roughness: .55, envMapIntensity: .4 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0c0e0f', roughness: .06, metalness: .2, clearcoat: 1, envMapIntensity: 1.2 }),
  plinth: new THREE.MeshStandardMaterial({ color: '#2b2d2b', roughness: .8 }),
  ceramic: new THREE.MeshStandardMaterial({ color: '#efe9df', roughness: .35, envMapIntensity: .7 }),
  terracotta: new THREE.MeshStandardMaterial({ color: '#b5673f', roughness: .85 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#4a6440', roughness: .7, envMapIntensity: .4 }),
  leaf2: new THREE.MeshStandardMaterial({ color: '#5f7a4e', roughness: .7, envMapIntensity: .4 }),
  bark: new THREE.MeshStandardMaterial({ color: '#5b4a3a', roughness: .9 }),
  led: new THREE.MeshStandardMaterial({ color: '#2a261f', emissive: '#ffcf8f', emissiveIntensity: 0, roughness: .5 }),
  opal: new THREE.MeshStandardMaterial({ color: '#f3efe6', emissive: '#ffd9a0', emissiveIntensity: 0, roughness: .35 }),
  down: new THREE.MeshBasicMaterial({ color: '#fff6e8' }),
};

const root = new THREE.Group(); scene.add(root);
const kitchen = new THREE.Group(); root.add(kitchen);

function mesh(geom, mat, x, y, z, parent = kitchen, { cast = true, recv = true } = {}) {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv;
  parent.add(m); return m;
}
const rbox = (w, h, d, r = .006) => new RoundedBoxGeometry(w, h, d, 2, r);
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const oakGeom = (w, h, d, x, y, z, r = .006) => worldUV(rbox(w, h, d, r), .75, 1.9, x + 3, y, z);
const stoneGeom = (w, h, d, x, y, z) => worldUV(rbox(w, h, d, .004), 1.8, .6, x + 3, y, z + 2);

/* ================= ROOM ================= */
const RX0 = -3.2, RX1 = 2.42, RZ = 12, RH = 3.2;
mesh(new THREE.PlaneGeometry(RX1 - RX0, RZ).rotateX(-Math.PI / 2), M.floor, (RX0 + RX1) / 2, 0, RZ / 2, root, { cast: false });
mesh(new THREE.PlaneGeometry(RX1 - RX0, RH), M.wall, (RX0 + RX1) / 2, RH / 2, 0, root, { cast: false });
mesh(new THREE.PlaneGeometry(RX1 - RX0, RZ).rotateX(Math.PI / 2), M.ceil, (RX0 + RX1) / 2, RH, RZ / 2, root, { cast: false });
mesh(new THREE.PlaneGeometry(RZ, RH).rotateY(-Math.PI / 2), M.wallR, RX1, RH / 2, RZ / 2, root, { cast: false });
// left wall with a big window (z 1.2 … 4.2, y 0.05 … 2.7)
const WZ0 = 1.2, WZ1 = 4.2, WY1 = 2.7;
const lw = (z0, z1, y0, y1) => mesh(bx(.2, y1 - y0, z1 - z0), M.wallL, RX0 - .1, (y0 + y1) / 2, (z0 + z1) / 2, root);
lw(0, WZ0, 0, RH); lw(WZ1, RZ, 0, RH); lw(WZ0, WZ1, WY1, RH); lw(WZ0, WZ1, -.01, .05);
// window frame + mullions
[[WZ0, 0], [WZ1, 0], [(WZ0 + WZ1) / 2, 0]].forEach(([z]) => mesh(bx(.06, WY1, .05), M.black, RX0 + .01, WY1 / 2, z, root));
mesh(bx(.06, .05, WZ1 - WZ0), M.black, RX0 + .01, WY1, (WZ0 + WZ1) / 2, root);
mesh(bx(.06, .04, WZ1 - WZ0), M.black, RX0 + .01, .06, (WZ0 + WZ1) / 2, root);
// view outside (soft garden gradient)
const skyCv = document.createElement('canvas'); skyCv.width = 512; skyCv.height = 512;
(() => {
  const c = skyCv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#cfdde3'); g.addColorStop(.55, '#f2eadc'); g.addColorStop(1, '#b9c0a0');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  c.filter = 'blur(18px)';
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${70 + Math.random() * 40},${100 + Math.random() * 40},${60 + Math.random() * 30},.55)`; c.beginPath(); c.arc(Math.random() * 512, 330 + Math.random() * 200, 40 + Math.random() * 70, 0, 7); c.fill(); }
})();
const skyT = new THREE.CanvasTexture(skyCv); skyT.colorSpace = THREE.SRGBColorSpace;
const skyM = new THREE.MeshBasicMaterial({ map: skyT, toneMapped: false });
mesh(new THREE.PlaneGeometry(WZ1 - WZ0 + .6, WY1 + .3).rotateY(Math.PI / 2), skyM, RX0 - 1.2, WY1 / 2, (WZ0 + WZ1) / 2, root, { cast: false, recv: false });
// skirting boards
mesh(bx(RX1 - RX0, .08, .015), M.skirt, (RX0 + RX1) / 2, .04, .0075, root, { cast: false });
mesh(bx(.015, .08, RZ), M.skirt, RX1 - .0075, .04, RZ / 2, root, { cast: false });
// recessed downlights
for (const [x, z] of [[-1.6, 1.4], [0, 1.0], [1.6, 1.4], [-1.6, 4.2], [1.6, 4.2], [0, 5.5]]) {
  const d = mesh(new THREE.CircleGeometry(.045, 24).rotateX(Math.PI / 2), M.down, x, RH - .002, z, root, { cast: false, recv: false });
}
// artwork on the left of the back wall
const artCv = document.createElement('canvas'); artCv.width = 600; artCv.height = 800;
(() => {
  const c = artCv.getContext('2d');
  c.fillStyle = '#e8ddcb'; c.fillRect(0, 0, 600, 800);
  c.fillStyle = '#b5673f'; c.beginPath(); c.arc(360, 300, 150, 0, 7); c.fill();
  c.fillStyle = '#2f4a3b'; c.beginPath(); c.moveTo(80, 800); c.lineTo(80, 470); c.arc(230, 470, 150, Math.PI, 0); c.lineTo(380, 800); c.fill();
  c.strokeStyle = '#1b1d1c'; c.lineWidth = 5; c.beginPath(); c.moveTo(60, 600); c.bezierCurveTo(250, 520, 380, 700, 560, 560); c.stroke();
  c.fillStyle = '#d6b88a'; c.fillRect(430, 520, 90, 220);
})();
const artT = new THREE.CanvasTexture(artCv); artT.colorSpace = THREE.SRGBColorSpace;
const art = new THREE.Group(); root.add(art); art.position.set(-2.2, 1.45, .03);
mesh(oakGeom(.84, 1.12, .035, -2.2, 1.45, 0), M.oak, 0, 0, 0, art);
mesh(new THREE.PlaneGeometry(.76, 1.04), new THREE.MeshStandardMaterial({ map: artT, roughness: .9 }), 0, 0, .019, art, { cast: false });

/* ================= KITCHEN ================= */
const parts = [];   // {obj, t, dur, from:{x,y,z,rx,ry,rz,s}}
// from: x/y/z offsets (part hides inside the wall, a carcass or the ceiling) · g: grow along axis from its edge · s: pop scale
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

const PL = .1;                 // plinth
const LX = [-0.9, -0.3, 0.3, 0.9];   // lower modules (0.6 wide)
const TX = [1.5, 2.1];               // tall columns
const TH = 2.2;

// 02 — carcasses
TX.forEach((x, i) => { const g = grp(x, (TH + PL) / 2, .3); mesh(bx(.6, TH - PL, .58), M.carcass, 0, 0, -.01, g); part(g, 1.05 + i * .08, { g: 'y' }, .4); });
LX.forEach((x, i) => { const g = grp(x, PL + .36, .28); mesh(bx(.6, .72, .56), M.carcass, 0, 0, 0, g); part(g, 1.15 + i * .06, { g: 'y' }, .38); });
{ const g = grp(0, PL / 2, .25); mesh(bx(2.4, PL, .5), M.plinth, 0, 0, 0, g); part(g, 1.05, { g: 'x' }, .4); }
{ const g = grp(1.8, PL / 2, .25); mesh(bx(1.2, PL, .5), M.plinth, 0, 0, 0, g); part(g, 1.05, { g: 'x' }, .4); }
// island body
{ const g = grp(0, .08 + .4, 2.05); mesh(bx(2.0, .8, .8), M.green, 0, 0, 0, g); mesh(bx(1.9, .08, .7), M.plinth, 0, -.44, 0, g); part(g, 1.3, { g: 'y' }, .4); }
// open shelves (oak) + LED
const shelves = [];
[1.52, 1.94].forEach((y, i) => {
  const g = grp(-.45, y, .14);
  mesh(oakGeom(1.5, .04, .28, -.45, y, .14, .008), M.oak, 0, 0, 0, g);
  mesh(bx(1.42, .008, .012), M.led, 0, -.024, .11, g, { cast: false });
  shelves.push(part(g, 1.5 + i * .1, { z: -.32 }, .4));
});

// 03 — countertop, backsplash, fronts, appliances
{ const g = grp(0, PL + .72 + .02, .31); mesh(stoneGeom(2.42, .04, .64, 0, PL + .74, .31), M.stone, 0, 0, 0, g); part(g, 2.02, { g: 'x' }, .45); }
{ const g = grp(0, 1.155, .008); mesh(stoneGeom(2.4, .59, .016, 0, 1.155, 0), M.stone, 0, 0, 0, g, { cast: false }); part(g, 2.14, { g: 'y' }, .35); }
{ const g = grp(0, .92, 2.15); mesh(stoneGeom(2.2, .04, 1.12, 0, .92, 2.15), M.stone, 0, 0, 0, g); part(g, 2.08, { g: 'x', a: 0 }, .45); }
const FZ = .56 + .0095;
let openDrawer;
LX.forEach((x, i) => {
  const top = grp(x, PL + .72 - .125, FZ);
  mesh(rbox(.594, .236, .019), M.green, 0, 0, 0, top);
  mesh(rbox(.3, .012, .02, .005), M.brass, 0, .08, .018, top);
  if (i === 2) { mesh(bx(.52, .16, .5), M.carcass, 0, -.01, -.26, top); openDrawer = top; }
  part(top, 2.25 + i * .05, { z: -.5 }, .35);
  const bot = grp(x, PL + .235, FZ);
  mesh(rbox(.594, .464, .019), M.green, 0, 0, 0, bot);
  mesh(rbox(.3, .012, .02, .005), M.brass, 0, .19, .018, bot);
  part(bot, 2.3 + i * .05, { z: -.5 }, .35);
});
// tall fronts (oak): fridge door + oven column
const TFZ = .6 + .0095;
{ const g = grp(TX[0], PL + (TH - PL) / 2, TFZ); mesh(oakGeom(.594, TH - PL - .006, .019, TX[0], PL + (TH - PL) / 2, TFZ), M.oak, 0, 0, 0, g); mesh(rbox(.012, .5, .02, .005), M.brass, .26, 0, .018, g); part(g, 2.2, { z: -.55 }, .4); }
{ const y = 1.62 + (TH - 1.62) / 2, g = grp(TX[1], y, TFZ); mesh(oakGeom(.594, TH - 1.62 - .006, .019, TX[1], y, TFZ), M.oak, 0, 0, 0, g); part(g, 2.24, { z: -.55 }, .35); }
{ const g = grp(TX[1], 1.3, TFZ + .003); mesh(rbox(.594, .6, .025), M.glass, 0, 0, 0, g); mesh(rbox(.48, .018, .03, .008), M.steel, 0, .25, .025, g); mesh(bx(.12, .02, .005), M.black, 0, .21, .014, g); part(g, 2.28, { z: -.55 }, .35); }
[0, 1].forEach(i => {
  const y = PL + .21 + (1 - i) * .44, g = grp(TX[1], y, TFZ);
  mesh(oakGeom(.594, .434, .019, TX[1], y, TFZ), M.oak, 0, 0, 0, g); mesh(rbox(.3, .012, .02, .005), M.brass, 0, .17, .018, g);
  part(g, 2.32 + i * .04, { z: -.55 }, .35);
});
// island seating side: fluted oak panel
{
  const g = grp(0, .08 + .4 + .02, 2.45 + .012);
  const fl = new THREE.CylinderGeometry(.021, .021, .78, 14, 1);
  worldUV(fl, .75, 1.9);
  const n = 44, inst = new THREE.InstancedMesh(fl, M.oak, n);
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { mtx.makeTranslation(-.99 + i * (1.98 / (n - 1)), 0, 0); inst.setMatrixAt(i, mtx); }
  inst.castShadow = inst.receiveShadow = true; g.add(inst);
  part(g, 2.4, { z: -.5 }, .4);
}
// island kitchen side fronts
[-.66, 0, .66].forEach((x, i) => { const g = grp(x, .48, 1.65 - .01); mesh(rbox(.656, .78, .019), M.green, 0, 0, 0, g); part(g, 2.35 + i * .04, { z: .5 }, .35); });
// hob on the island, sink + tap on the back run
{ const g = grp(.4, .942, 1.95); mesh(rbox(.62, .006, .5, .003), M.glass, 0, 0, 0, g, { cast: false });
  const ring = new THREE.MeshBasicMaterial({ color: '#4a4d50' });
  [[-.15, -.1, .09], [.15, -.1, .07], [-.15, .12, .07], [.15, .12, .09]].forEach(([x, z, r]) => mesh(new THREE.RingGeometry(r - .004, r, 40).rotateX(-Math.PI / 2), ring, x, .004, z, g, { cast: false }));
  part(g, 2.6, { y: -.06 }, .25); }
{ const g = grp(-.3, PL + .762, .3);
  mesh(rbox(.5, .005, .4, .002), M.steel, 0, 0, 0, g, { cast: false });
  mesh(new THREE.CircleGeometry(.025, 20).rotateX(-Math.PI / 2), M.black, 0, .004, .05, g, { cast: false });
  const tap = new THREE.Group(); g.add(tap); tap.position.set(0, 0, -.22);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, .3, 0), new THREE.Vector3(0, .36, .06), new THREE.Vector3(0, .32, .16)]);
  mesh(new THREE.TubeGeometry(curve, 40, .012, 12), M.brass, 0, 0, 0, tap);
  part(g, 2.66, { y: -.42 }, .3); }

// 04 — light & life: pendants, stools, decor
const pendants = [], pLights = [];
[-.6, 0, .6].forEach((x, i) => {
  const g = grp(x, 1.82, 2.1);
  mesh(new THREE.CylinderGeometry(.003, .003, RH - 1.82, 6), M.black, 0, (RH - 1.82) / 2, 0, g, { cast: false });
  mesh(new THREE.SphereGeometry(.13, 40, 24), M.opal, 0, -.02, 0, g, { cast: false });
  mesh(new THREE.CylinderGeometry(.03, .03, .05, 20), M.brass, 0, .12, 0, g, { cast: false });
  const L = new THREE.PointLight('#ffcf94', 0, 4.5, 2); L.position.set(0, -.08, 0); g.add(L); pLights.push(L);
  pendants.push(part(g, 2.95 + i * .07, { y: 1.5 }, .55));
});
[-.6, 0, .6].forEach((x, i) => {
  const g = grp(x, 0, 2.98);
  mesh(new THREE.CylinderGeometry(.19, .18, .05, 32), M.oak, 0, .67, 0, g);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, l = mesh(new THREE.CylinderGeometry(.009, .011, .66, 8), M.black, Math.cos(a) * .13, .33, Math.sin(a) * .13, g); l.rotation.set(Math.sin(a) * .1, 0, -Math.cos(a) * .1); }
  mesh(new THREE.TorusGeometry(.13, .006, 8, 40).rotateX(Math.PI / 2), M.black, 0, .26, 0, g);
  part(g, 2.75 + i * .06, { g: 'y' }, .35);
});
// olive tree in a terracotta pot
{
  const g = grp(-2.55, 0, .8);
  const pot = new THREE.LatheGeometry([[.0, 0], [.2, 0], [.26, .05], [.28, .5], [.27, .52], [0, .52]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  mesh(pot, M.terracotta, 0, 0, 0, g);
  const trunk = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .45, 0), new THREE.Vector3(.05, .9, .02), new THREE.Vector3(-.04, 1.35, 0), new THREE.Vector3(.02, 1.7, .03)]);
  mesh(new THREE.TubeGeometry(trunk, 20, .03, 8), M.bark, 0, 0, 0, g);
  const leafG = new THREE.SphereGeometry(1, 10, 8);
  const rnd = (a, b) => a + Math.random() * (b - a);
  [M.leaf, M.leaf2].forEach((mat, mi) => {
    const n = 70, inst = new THREE.InstancedMesh(leafG, mat, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const th = rnd(0, 6.28), r = rnd(.05, .42), h = rnd(1.25, 2.05);
      o.position.set(Math.cos(th) * r, h, Math.sin(th) * r);
      o.scale.set(rnd(.05, .09), rnd(.016, .025), rnd(.025, .04));
      o.rotation.set(rnd(-1, 1), rnd(0, 6.28), rnd(-.6, .6)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix);
    }
    inst.castShadow = true; g.add(inst);
  });
  part(g, 2.9, { s: .001 }, .5);
}
// decor: shelf objects, bowl and vase on island
{
  const g = grp(-.45, 1.54, .14);
  const books = ['#b5673f', '#e5ddcf', '#3d5747', '#c9a36b', '#2c2f2c', '#d9c8ad'];
  books.forEach((c, i) => { const m = mesh(bx(.035, .2 + (i % 3) * .025, .19), new THREE.MeshStandardMaterial({ color: c, roughness: .8 }), -.65 + i * .038, .12 + (i % 3) * .012, 0, g); });
  const jar = new THREE.LatheGeometry([[0, 0], [.06, 0], [.065, .02], [.06, .18], [.04, .2], [.04, .22], [0, .22]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  mesh(jar, M.ceramic, .1, .02, 0, g); mesh(jar, M.terracotta, .26, .02, 0, g).scale.set(.8, .7, .8);
  mesh(new THREE.SphereGeometry(.09, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.ceramic, .52, .06, 0, g).scale.y = .6;
  const g2 = grp(-.45, 1.96, .14);
  mesh(jar, M.ceramic, -.4, .02, 0, g2).scale.set(1.3, 1.1, 1.3);
  mesh(bx(.32, .025, .2), M.oak, .3, .0325, 0, g2);
  part(g, 2.95, { s: .001 }, .4); part(g2, 3.0, { s: .001 }, .4);
  const g3 = grp(-.5, .94, 2.05);
  mesh(new THREE.SphereGeometry(.16, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.ceramic, 0, .075, 0, g3).scale.y = .45;
  const fruit = new THREE.MeshStandardMaterial({ color: '#d98a3a', roughness: .5 });
  [[0, .02], [.06, -.04], [-.055, -.03]].forEach(([x, z]) => mesh(new THREE.SphereGeometry(.042, 20, 14), fruit, x, .07, z, g3));
  const vase = new THREE.LatheGeometry([[0, 0], [.05, 0], [.08, .1], [.05, .26], [.035, .3], [0, .3]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  mesh(vase, M.black, 1.05, -.94 + .94, 2.25 - 2.05, g3);
  part(g3, 3.05, { s: .001 }, .4);
}

/* ---------- drawing (step 01): green outlines ---------- */
const lineMat = new LineMaterial({ color: 0x1c9844, linewidth: 2.4, transparent: true, opacity: 0, depthWrite: false });
const blue = new THREE.Group(); kitchen.add(blue);
const P = (...a) => a.map(([x, y, z]) => new THREE.Vector3(x, y, z));
const rectF = (x0, z0, x1, z1, y = .004) => P([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y, z0]);
const rectW = (x0, y0, x1, y1, z = .006) => P([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]);
const BP = [   // [points, start time]
  [rectF(-1.2, 0, 1.2, .6), .35], [rectF(1.2, 0, 2.4, .6), .45], [rectF(-1, 1.65, 1, 2.45), .55],
  [rectW(-1.2, 0, 1.2, .86), .5], [rectW(1.2, 0, 2.4, 2.2), .6], [rectW(1.8, 1.0, 2.4, 1.6), .72],
  [P([-.6, .1, .006], [-.6, .82, .006]), .7], [P([0, .1, .006], [0, .82, .006]), .74], [P([.6, .1, .006], [.6, .82, .006]), .78],
  [P([1.8, 0, .006], [1.8, 2.2, .006]), .8], [P([-1.2, 1.52, .006], [.3, 1.52, .006]), .84], [P([-1.2, 1.94, .006], [.3, 1.94, .006]), .88],
  [P([-1.2, .004, .9], [2.4, .004, .9]), .86], [P([-1.2, .004, .82], [-1.2, .004, .98]), .86], [P([2.4, .004, .82], [2.4, .004, .98]), .86],
  [P([-1.4, 0, .006], [-1.4, 2.2, .006]), .9], [P([-1.48, 2.2, .006], [-1.32, 2.2, .006]), .9], [P([-1.48, 0, .006], [-1.32, 0, .006]), .9],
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
const lab1 = dimLabel('3600 мм', .9); lab1.rotation.x = -Math.PI / 2; lab1.position.set(.6, .006, 1.08);
const lab2 = dimLabel('2200 мм', .9); lab2.rotation.z = Math.PI / 2; lab2.position.set(-1.56, 1.1, .008);
const labs = [lab1, lab2];

/* ---------- step texts painted on the wall ---------- */
const tpl = document.getElementById('wallText').content;
const STEPS = [...tpl.querySelectorAll('.wt')].map(n => ({ num: n.querySelector('span').textContent, h: n.querySelector('h2').textContent, p: n.querySelector('p').textContent }));
const kicker = tpl.querySelector('.wt-kicker').textContent.trim().toUpperCase();
const TW = 3.6, TCX = .6, TCY = 2.6;
const textMeshes = STEPS.map(() => {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 560;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TW, TW * 432 / 2048), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  m.position.set(TCX, TCY, .012); root.add(m); m.userData.cv = cv; return m;
});
function wrap(c, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur); return lines;
}
function drawTexts() {
  const m = MOB();
  textMeshes.forEach((tm, i) => {
    const cv = tm.userData.cv, s = STEPS[i];
    cv.height = m ? 600 : 432;
    const c = cv.getContext('2d');
    tm.geometry.dispose(); tm.geometry = new THREE.PlaneGeometry(TW, TW * cv.height / 2048);
    tm.position.y = m ? 2.66 : 2.68;
    tm.material.map.dispose(); tm.material.map = new THREE.CanvasTexture(cv); tm.material.map.colorSpace = THREE.SRGBColorSpace; tm.material.map.anisotropy = Math.min(8, maxAniso); tm.material.needsUpdate = true;
    const F = 'Geologica, system-ui, sans-serif';
    let y;
    if (m) {
      c.fillStyle = '#1c9844'; c.font = `600 60px ${F}`; c.fillText(s.num + ' / 04', 0, 58);
      c.fillStyle = '#161816'; c.font = `700 172px ${F}`; c.fillText(s.h, 0, 222);
      c.fillStyle = '#3f443f'; c.font = `400 96px ${F}`;
      wrap(c, s.p, 2030).slice(0, 3).forEach((l, k) => c.fillText(l, 0, 330 + k * 108));
    } else {
      c.fillStyle = '#1c9844'; c.beginPath(); c.arc(12, 36, 11, 0, 7); c.fill();
      c.fillStyle = '#5a5f5a'; c.font = `500 40px ${F}`; c.fillText(kicker + '   ' + s.num + ' / 04', 38, 50);
      c.fillStyle = '#161816'; c.font = `700 150px ${F}`; c.fillText(s.h, 0, 220);
      c.fillStyle = '#3f443f'; c.font = `400 58px ${F}`;
      wrap(c, s.p, 1500).forEach((l, k) => c.fillText(l, 4, 310 + k * 70));
    }
    tm.material.map.needsUpdate = true;
  });
  need = true;
}

/* ================= LIGHT ================= */
const hemi = new THREE.HemisphereLight('#f4efe6', '#8a7560', .4); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe3c2', 4.6);
sun.position.set(-9.5, 5.2, 4.2); sun.target.position.set(.2, 0, 2.2); scene.add(sun, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 25 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
const fill = new THREE.DirectionalLight('#dfe6ee', .35); fill.position.set(3, 4, 9); scene.add(fill);
const under = [-.45, -.45].map((x, i) => {
  const L = new THREE.RectAreaLight('#ffcf94', 0, 1.4, .1);
  L.position.set(x, i ? 1.49 : 1.91, .26); L.lookAt(x, 0, .26); scene.add(L); return L;
});

/* ================= CAMERA PATH ================= */
// [t, pos, target, close]
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const KEYS = [
  [0,    V(3.6, 2.6, 9.4), V(.4, 1.3, .3)],
  [1,    V(1.4, 2.35, 6.8), V(.4, 1.35, .4)],
  [1.5,  V(-.6, 1.6, 4.9), V(.4, 1.0, .5), 1],
  [2,    V(.3, 1.85, 6.4), V(.5, 1.55, .1)],
  [2.5,  V(1.5, 1.6, 4.5), V(.3, 1.05, .5), 1],
  [3,    V(-.6, 1.8, 6.4), V(.5, 1.6, .1)],
  [3.45, V(-.3, 1.8, 4.8), V(.3, 1.0, 1.6), 1],
  [3.75, V(1.3, 1.5, 4.4), V(.5, .95, .7), 1],
  [4.1,  V(1.0, 1.7, 6.6), V(.5, 1.6, .1)],
  [4.3,  V(1.1, 1.7, 7.0), V(.5, 1.6, .1)],
];
let posCurve, tgtCurve;
function buildPath() {
  const m = MOB();
  const pp = [], tt = [];
  KEYS.forEach(([, p, t, close]) => {
    const k = m ? (close ? 1.45 : 1.55) : 1;
    const pos = t.clone().add(p.clone().sub(t).multiplyScalar(k));
    if (m && !close) pos.x = t.x + (pos.x - t.x) * .35;   // portrait: stay frontal so the wall text fits
    pos.z = Math.min(pos.z, RZ - .5); pos.x = THREE.MathUtils.clamp(pos.x, RX0 + .3, RX1 - .3);
    pp.push(pos); tt.push(t.clone());
  });
  posCurve = new THREE.CatmullRomCurve3(pp, false, 'centripetal');
  tgtCurve = new THREE.CatmullRomCurve3(tt, false, 'centripetal');
}
function keyU(T) {                 // map time -> curve parameter (piecewise linear between keys)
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
const tmpC = new THREE.Color();
const lookV = new THREE.Vector3();

const envMats = [];
scene.traverse(o => { if (o.isMesh && o.material.envMapIntensity !== undefined && !envMats.some(e => e[0] === o.material)) envMats.push([o.material, o.material.envMapIntensity]); });
const state = { T: 0 };
let need = true;
function update() {
  const T = state.T;
  // parts
  for (const { obj, t, dur, from } of parts) {
    const k = clamp01((T - t) / dur), e = k * k * (3 - 2 * k), b = obj.userData.base, r = 1 - e;
    obj.visible = k > 0;
    if (!obj.visible) continue;
    obj.position.set(b.p.x + (from.x || 0) * r, b.p.y + (from.y || 0) * r, b.p.z + (from.z || 0) * r);
    if (from.g) { const sc = Math.max(.001, e); obj.scale[from.g] = sc; obj.position[from.g] = b.p[from.g] + from.d * (1 - sc); }
    obj.rotation.set(b.r.x + (from.rx || 0) * r, b.r.y + (from.ry || 0) * r, b.r.z + (from.rz || 0) * r);
    if (from.s !== undefined) { const s = lerp(from.s, 1, k < 1 ? 1 - Math.pow(1 - k, 2) * (1 + 2.2 * k) : 1); obj.scale.setScalar(Math.max(.001, s)); }
  }
  // drawing
  const bo = smooth(.3, .45, T) * (1 - smooth(1.6, 2.0, T));
  lineMat.opacity = .95 * bo; blue.visible = bo > .001;
  if (blue.visible) BP.forEach(b2 => drawBP(b2, smooth(b2.t, b2.t + .28, T)));
  labs.forEach(l => l.material.opacity = bo * smooth(1.0, 1.15, T));
  // texts
  textMeshes.forEach((m, i) => {
    const a = i === 0 ? smooth(.45, .7, T) : smooth(i + .72, i + .92, T);
    const b = i === 3 ? 0 : smooth(i + 1.22, i + 1.37, T);
    m.material.opacity = a * (1 - b); m.visible = m.material.opacity > .001;
  });
  // drawer opens at the end
  if (openDrawer && T > 3.4) openDrawer.position.z = openDrawer.userData.base.p.z + .42 * easeOut(clamp01((T - 3.45) / .4));
  // day -> evening, lights on
  const ev = smooth(3.1, 3.6, T);
  sun.intensity = lerp(4.6, .3, ev); sun.color.lerpColors(cDay, cEve, ev);
  hemi.intensity = lerp(.4, .1, ev); fill.intensity = lerp(.35, .05, ev);
  M.ceil.emissiveIntensity = lerp(.22, .04, ev); scene.environmentIntensity = lerp(1, .35, ev);
  envMats.forEach(([m, v]) => m.envMapIntensity = v * lerp(1, .35, ev));
  skyM.color.lerpColors(sDay, sEve, ev);
  pLights.forEach(L => L.intensity = 5 * ev);
  under.forEach(L => L.intensity = 14 * ev);
  M.led.emissiveIntensity = 3 * ev;
  pendants.forEach(g => g.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissiveIntensity = 2.2 * ev; }));
  shelves.forEach(g => g.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissiveIntensity = 3 * ev; }));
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
let W = 0, H = 0, mobState = null;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight, m = MOB();
  if (w === W && Math.abs(h - H) < 2 && m === mobState) return;
  W = w; H = h;
  renderer.setPixelRatio(Math.max(.75, Math.min(devicePixelRatio || 1, m ? 1.6 : 1.75) - (typeof dprCut === 'number' ? dprCut : 0) * .35));
  renderer.setSize(w, h, false);
  lineMat.resolution.set(w, h);
  camera.aspect = w / h; camera.fov = m ? 52 : 38; camera.updateProjectionMatrix();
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
let lastR = 0, slow = 0, dprCut = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (need && visible) {
    need = false;
    renderer.render(scene, camera);
    const dt = now - lastR; lastR = now;
    if (dt < 200) { slow = dt > 42 ? slow + 1 : Math.max(0, slow - 1); }
    if (slow > 12 && dprCut < 3) {
      slow = 0; dprCut++;
      const base = Math.min(devicePixelRatio || 1, MOB() ? 1.6 : 1.75);
      renderer.setPixelRatio(Math.max(.75, base - dprCut * .35));
      renderer.setSize(W, H, false);
      if (dprCut === 2) { renderer.shadowMap.type = THREE.PCFShadowMap; scene.traverse(o => o.material && (o.material.needsUpdate = true)); }
    }
  }
}
manager.onLoad = () => { need = true; };
addEventListener('resize', resize);
resize();
document.fonts && document.fonts.load('700 100px Geologica').then(() => { drawTexts(); });
document.fonts && document.fonts.ready.then(drawTexts);

gsap.to(state, { T: 4.3, ease: 'none', onUpdate: update,
  scrollTrigger: { trigger: '.build', start: 'top bottom', end: 'bottom bottom', scrub: .7 } });
update();
requestAnimationFrame(loop);
stage.classList.add('ready');
