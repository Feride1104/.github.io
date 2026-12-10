// 3D-сцена гарнитура на three.js. Всё строится из коробок по текущему состоянию.
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import {
  DECORS, FINISHES, TOPS, RUNNERS, LIFTS, HANDLES, HANDLE_FINISHES, LIGHTS, WALL_COLORS, PENDANTS, APRONS,
} from './config.js';
import { installFurniture } from './furnscene.js';
import { geometry, heights, find, LIFT_MAX_H, runEnds, islandLayout, sockets, drawerPlan, doorsOf, shelvesOf, hingeSide, upperAsModule, openShelfN } from './model.js';

const FT = 0.018;   // толщина фасада, м
const GAP = 0.0025; // зазор между фасадами
const PT = 0.016;   // толщина плиты корпуса
const mm = v => v / 1000;

// ── процедурные текстуры ────────────────────────────────────
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const hash = str => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const texCache = new Map();
function decorTexture(decor) {
  if (decor.kind === 'solid') return null;
  if (texCache.has(decor.id)) return texCache.get(decor.id);
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = decor.hex;
  g.fillRect(0, 0, 512, 512);
  const r = rng(hash(decor.id));
  if (decor.kind === 'wood') {
    for (let i = 0; i < 140; i++) {
      const x = r() * 512, dark = r() < 0.65, amp = 2 + r() * 6, ph = r() * 9;
      g.strokeStyle = dark ? `rgba(50,28,10,${0.05 + r() * 0.14})` : `rgba(255,236,200,${0.04 + r() * 0.09})`;
      g.lineWidth = 0.6 + r() * 2.6;
      g.beginPath();
      for (let y = 0; y <= 512; y += 8) {
        const xx = x + Math.sin(y / 70 + ph) * amp;
        y ? g.lineTo(xx, y) : g.moveTo(xx, y);
      }
      g.stroke();
    }
  } else if (decor.kind === 'stone') {
    for (let i = 0; i < 9000; i++) {
      const l = r() < 0.5;
      g.fillStyle = l ? `rgba(255,255,255,${r() * 0.18})` : `rgba(0,0,0,${r() * 0.18})`;
      const sz = 1 + r() * 2.2;
      g.fillRect(r() * 512, r() * 512, sz, sz);
    }
  } else if (decor.kind === 'marble') {
    for (let i = 0; i < 10; i++) {
      g.strokeStyle = `rgba(110,110,118,${0.12 + r() * 0.25})`;
      g.lineWidth = 0.6 + r() * 2.4;
      g.beginPath();
      let x = r() * 512, y = 0;
      g.moveTo(x, y);
      while (y < 512) { x += (r() - 0.45) * 60; y += 20 + r() * 40; g.lineTo(x, y); }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  texCache.set(decor.id, t);
  return t;
}

let fluteBase = null;
function fluteTexture(repeat) {
  if (!fluteBase) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 8;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, '#000'); gr.addColorStop(0.12, '#fff'); gr.addColorStop(0.88, '#fff'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 8);
    fluteBase = new THREE.CanvasTexture(c);
    fluteBase.wrapS = fluteBase.wrapT = THREE.RepeatWrapping;
  }
  const t = fluteBase.clone();
  t.repeat.set(repeat, 1);
  t.needsUpdate = true;
  return t;
}

const matCache = new Map();
function decorMat(id, { rough = 0.75, rot = false, flutes = 0 } = {}) {
  const decor = DECORS.find(d => d.id === id) || DECORS[0];
  const key = `${id}|${decor.hex}|${rough}|${rot}|${flutes}`;
  if (matCache.has(key)) return matCache.get(key);
  let map = decorTexture(decor);
  if (map && rot) {
    map = map.clone();
    map.center.set(0.5, 0.5);
    map.rotation = Math.PI / 2;
    map.needsUpdate = true;
  }
  const m = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : decor.hex, map, roughness: rough, metalness: 0 });
  if (flutes) { m.bumpMap = fluteTexture(flutes); m.bumpScale = 6; }
  matCache.set(key, m);
  return m;
}

const FIXED = {
  plinth: new THREE.MeshStandardMaterial({ color: '#3b3633', roughness: 0.8 }),
  steel: new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.32, metalness: 0.65 }),
  steelDark: new THREE.MeshStandardMaterial({ color: '#8d9297', roughness: 0.4, metalness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: '#111213', roughness: 0.06, metalness: 0.35 }),
  burner: new THREE.MeshStandardMaterial({ color: '#3d3d3d', roughness: 0.5 }),
  handle: new THREE.MeshStandardMaterial({ color: '#262626', roughness: 0.4, metalness: 0.5 }),
  fridge: new THREE.MeshStandardMaterial({ color: '#e2e3e4', roughness: 0.35, metalness: 0.25 }),
  wall: new THREE.MeshStandardMaterial({ color: '#f1e8dc', roughness: 1 }),
  apronGlass: new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.1, metalness: 0.1 }),
  tray: new THREE.MeshStandardMaterial({ color: '#e7e4df', roughness: 0.6 }),
  trayMetal: new THREE.MeshStandardMaterial({ color: '#9c9fa3', roughness: 0.35, metalness: 0.6 }),
  frame: new THREE.MeshStandardMaterial({ color: '#3a3b3d', roughness: 0.35, metalness: 0.6 }),
  pane: new THREE.MeshStandardMaterial({ color: '#d7e6e6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38 }),
  molding: new THREE.MeshStandardMaterial({ color: '#fbf8f3', roughness: 0.9 }),
  stool: new THREE.MeshStandardMaterial({ color: '#5a4233', roughness: 0.6 }),
  stoolLeg: new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.4, metalness: 0.6 }),
  cord: new THREE.MeshStandardMaterial({ color: '#1e1e1e', roughness: 0.6 }),
  socket: new THREE.MeshStandardMaterial({ color: '#f7f7f4', roughness: 0.35 }),
  socketHole: new THREE.MeshStandardMaterial({ color: '#b9bab6', roughness: 0.5 }),
  sockDot: new THREE.MeshBasicMaterial({ color: '#e8642c', depthTest: false, transparent: true, opacity: 0.95 }),
  ovenWin: new THREE.MeshStandardMaterial({ color: '#2c2f31', roughness: 0.05, metalness: 0.4 }),
  bottle: new THREE.MeshStandardMaterial({ color: '#203a2a', roughness: 0.15, metalness: 0.1 }),
  basin: new THREE.MeshStandardMaterial({ color: '#7d8287', roughness: 0.35, metalness: 0.7 }),
  grate: new THREE.MeshStandardMaterial({ color: '#1b1b1b', roughness: 0.7, metalness: 0.3 }),
  zone: new THREE.MeshStandardMaterial({ color: '#8a8d90', roughness: 0.4 }),
  hood: new THREE.MeshStandardMaterial({ color: '#c3c7cb', roughness: 0.28, metalness: 0.8 }),
};

const pcyl = (r, h, mat, x, y, z) => cyl(r, r, h, mat, x, y, z, 16);
const PROPS = {
  plate: new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.3 }),
  jar: new THREE.MeshStandardMaterial({ color: '#dfe7e4', roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.7 }),
  pot: new THREE.MeshStandardMaterial({ color: '#c88f6a', roughness: 0.8 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#4d7a46', roughness: 0.7 }),
  board: new THREE.MeshStandardMaterial({ color: '#b98a5a', roughness: 0.6 }),
  board2: new THREE.MeshStandardMaterial({ color: '#8c6441', roughness: 0.6 }),
  books: ['#8a3f2e', '#2f4a5c', '#c9b48a', '#596a4a', '#d6d2ca'].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.85 })),
};

// Штукатурка: мягкие пятна и мелкое зерно — стена не выглядит «пластиковой»
let plasterTex = null;
function plasterTexture() {
  if (plasterTex) return plasterTex;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, 512, 512);
  const r = rng(77);
  for (let i = 0; i < 160; i++) {
    const x = r() * 512, y = r() * 512, rad = 30 + r() * 110, a = r() * 0.014;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 2})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.02})`; g.fillRect(r() * 512, r() * 512, 1, 1); }
  plasterTex = new THREE.CanvasTexture(c);
  plasterTex.colorSpace = THREE.SRGBColorSpace;
  plasterTex.wrapS = plasterTex.wrapT = THREE.RepeatWrapping;
  return plasterTex;
}

// Декор «как у дизайнера»: керамика, дерево, латунь, ветки
const DECO = {
  ceramic: new THREE.MeshStandardMaterial({ color: '#ebe6dd', roughness: 0.55 }),
  ceramicDark: new THREE.MeshStandardMaterial({ color: '#5f5a55', roughness: 0.7 }),
  clay: new THREE.MeshStandardMaterial({ color: '#c9a58a', roughness: 0.85 }),
  oak: new THREE.MeshStandardMaterial({ color: '#b48a60', roughness: 0.55 }),
  walnut: new THREE.MeshStandardMaterial({ color: '#6e4b33', roughness: 0.5 }),
  brass: new THREE.MeshStandardMaterial({ color: '#c3a06a', roughness: 0.3, metalness: 0.85 }),
  branch: new THREE.MeshStandardMaterial({ color: '#4a3b2e', roughness: 0.8 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#6f7f58', roughness: 0.7, side: THREE.DoubleSide }),
  lemon: new THREE.MeshStandardMaterial({ color: '#e7c84a', roughness: 0.45 }),
  bottle: new THREE.MeshStandardMaterial({ color: '#4a5a3a', roughness: 0.08, metalness: 0.1 }),
  linen: new THREE.MeshStandardMaterial({ color: '#d9d2c5', roughness: 1 }),
  books: ['#e9e3d6', '#7d6a55', '#30373c'].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.85 })),
};
const shadowy = o => { o.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } }); return o; };
function lathe(profile, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([a, b]) => new THREE.Vector2(a, b)), 28), mat);
  m.position.set(x, y, z);
  return shadowy(m);
}
// ваза с ветками: тонкие ветви с листьями-эллипсами
function vaseWithBranches(x, y, z, seed = 3) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.05, 0], [0.065, 0.06], [0.06, 0.16], [0.035, 0.25], [0.03, 0.3], [0.034, 0.31], [0, 0.31]], DECO.ceramic, 0, 0, 0));
  const r = rng(seed), leafGeo = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 6; i++) {
    const len = 0.32 + r() * 0.3, a = r() * Math.PI * 2, tilt = 0.18 + r() * 0.42;
    const dir = new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a));
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.003, len, 5), DECO.branch);
    br.position.copy(dir.clone().multiplyScalar(len / 2)).add(new THREE.Vector3(0, 0.28, 0));
    br.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.add(br);
    for (let k = 0; k < 7; k++) {
      const t = 0.35 + (k / 7) * 0.65, lf = new THREE.Mesh(leafGeo, DECO.leaf);
      lf.scale.set(0.012, 0.028, 0.004);
      lf.position.copy(dir.clone().multiplyScalar(len * t)).add(new THREE.Vector3(0, 0.28, 0));
      lf.rotation.set(r() * 3, r() * 3, r() * 3);
      g.add(lf);
    }
  }
  g.position.set(x, y, z);
  return shadowy(g);
}

// ── Плитка фартука: рисунок на холсте, размер одного повтора — tile (м) ──
const apronCache = new Map();
function apronMat(kind) {
  if (apronCache.has(kind)) return apronCache.get(kind);
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const r = rng(hash(kind));
  let tile = 0.3, rough = 0.25;
  const grout = (col, wpx) => { g.strokeStyle = col; g.lineWidth = wpx; };
  if (kind === 'subway') { // 75×150 вразбежку, 4×4 ряда на 0,3 м
    tile = 0.3; g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, S, S);
    const tw = S / 2, th = S / 4;
    for (let row = 0; row < 4; row++) for (let col = -1; col < 3; col++) {
      const x = col * tw + (row % 2 ? tw / 2 : 0), y = row * th;
      const v = 242 + r() * 8;
      g.fillStyle = `rgb(${v},${v - 1},${v - 4})`; g.fillRect(x + 3, y + 3, tw - 6, th - 6);
      const gr = g.createLinearGradient(0, y, 0, y + th); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(0,0,0,.05)');
      g.fillStyle = gr; g.fillRect(x + 3, y + 3, tw - 6, th - 6);
    }
  } else if (kind === 'herring') { // ёлочка 75×300
    tile = 0.42; g.fillStyle = '#c3c9b6'; g.fillRect(0, 0, S, S);
    const u = S / 8;
    for (let i = -10; i < 20; i++) for (let j = -2; j < 10; j++) {
      const cx = j * 2 * u, cy = i * u + j * u;
      const v = r() * 14;
      g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4);
      g.fillStyle = `rgb(${158 + v},${174 + v},${150 + v})`; g.fillRect(1.5, 1.5, u * 2.83 - 3, u * 0.7 - 3);
      g.restore();
      g.save(); g.translate(cx + u * 2, cy); g.rotate((3 * Math.PI) / 4);
      g.fillStyle = `rgb(${152 + v},${168 + v},${144 + v})`; g.fillRect(1.5, 1.5, u * 2.83 - 3, u * 0.7 - 3);
      g.restore();
    }
  } else if (kind === 'zellige') { // 100×100 с неровной глазурью
    tile = 0.3; g.fillStyle = '#cfd6cf'; g.fillRect(0, 0, S, S);
    const n = 3, t = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const h = 160 + r() * 14, l = 26 + r() * 16;
      g.fillStyle = `hsl(${h},48%,${l}%)`; g.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
      for (let k = 0; k < 6; k++) {
        const gr = g.createRadialGradient(i * t + r() * t, j * t + r() * t, 2, i * t + r() * t, j * t + r() * t, t * 0.5);
        gr.addColorStop(0, `rgba(255,255,255,${0.08 + r() * 0.12})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
      }
    }
    rough = 0.12;
  } else if (kind === 'slab') { // крупный мрамор
    tile = 1.2; g.fillStyle = '#efede8'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 9; k++) {
      g.strokeStyle = `rgba(120,118,125,${0.12 + r() * 0.25})`; g.lineWidth = 1 + r() * 3;
      g.beginPath(); let x = r() * S, y = 0; g.moveTo(x, y);
      while (y < S) { x += (r() - 0.45) * 70; y += 30 + r() * 40; g.lineTo(x, y); }
      g.stroke();
    }
    rough = 0.18;
  } else { // терраццо
    tile = 0.5; g.fillStyle = '#ebe6de'; g.fillRect(0, 0, S, S);
    const cols = ['#c07c5c', '#8a9a7b', '#d9b48a', '#6f6a66', '#b9b2a8', '#e3cdb6'];
    for (let k = 0; k < 420; k++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.beginPath();
      const x = r() * S, y = r() * S, rr = 2 + r() * 9;
      for (let a = 0; a < 6; a++) { const an = (a / 6) * Math.PI * 2 + r(); g.lineTo(x + Math.cos(an) * rr * (0.6 + r() * 0.6), y + Math.sin(an) * rr * (0.6 + r() * 0.6)); }
      g.fill();
    }
    rough = 0.4;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: rough });
  m.userData.tile = tile;
  apronCache.set(kind, m);
  return m;
}

const floorCache = new Map();
function floorTexture(kind = 'tile') {
  if (floorCache.has(kind)) return floorCache.get(kind);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = rng(hash(kind));
  let rep = 20;
  if (kind === 'wood') {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `hsl(30, ${30 + r() * 10}%, ${58 + r() * 10}%)`;
      g.fillRect(0, i * 32, 256, 32);
      g.fillStyle = 'rgba(60,35,15,.25)';
      g.fillRect(0, i * 32, 256, 1.5);
      g.fillRect(((i * 97) % 256), i * 32, 1.5, 32);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(60,35,15,${r() * 0.08})`; g.fillRect(0, i * 32 + r() * 32, 256, 1); }
    }
    rep = 20;
  } else if (kind === 'concrete') {
    g.fillStyle = '#bdbab3'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.07})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
    rep = 8;
  } else if (kind === 'herring') {
    g.fillStyle = '#7a5434'; g.fillRect(0, 0, 256, 256);
    const u = 32;
    for (let i = -6; i < 14; i++) for (let j = -2; j < 6; j++) {
      const cx = j * 2 * u, cy = i * u + j * u;
      for (const [dx, rot] of [[0, Math.PI / 4], [u * 2, (3 * Math.PI) / 4]]) {
        g.save(); g.translate(cx + dx, cy); g.rotate(rot);
        g.fillStyle = `hsl(28, ${32 + r() * 10}%, ${50 + r() * 12}%)`; g.fillRect(1, 1, u * 2.83 - 2, u * 0.7 - 2);
        g.restore();
      }
    }
    rep = 28;
  } else if (kind === 'checker') {
    g.fillStyle = '#f1efe9'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#2d2d2f'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
    rep = 30;
  } else if (kind === 'terrazzo') {
    g.fillStyle = '#e5e0d8'; g.fillRect(0, 0, 256, 256);
    const cols = ['#b07a5c', '#8a9a7b', '#d2b28c', '#77716b', '#c0b8ad'];
    for (let k = 0; k < 500; k++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.arc(r() * 256, r() * 256, 0.8 + r() * 3, 0, 7); g.fill(); }
    rep = 10;
  } else if (kind === 'oakLight') {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `hsl(36, ${28 + r() * 8}%, ${74 + r() * 7}%)`;
      g.fillRect(0, i * 32, 256, 32);
      g.fillStyle = 'rgba(90,60,30,.18)'; g.fillRect(0, i * 32, 256, 1.2); g.fillRect((i * 131) % 256, i * 32, 1.2, 32);
      for (let k = 0; k < 12; k++) { g.fillStyle = `rgba(90,60,30,${r() * 0.07})`; g.fillRect(0, i * 32 + r() * 32, 256, 1); }
    }
    rep = 20;
  } else {
    const dark = kind === 'dark';
    g.fillStyle = dark ? '#4a4846' : '#f5ecdc'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = dark ? '#43413f' : '#efe4d1';
    g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  floorCache.set(kind, t);
  return t;
}

const handleMats = new Map();
function handleMat(id) {
  if (!handleMats.has(id)) {
    const f = find(HANDLE_FINISHES, id);
    handleMats.set(id, new THREE.MeshStandardMaterial({ color: f.color, metalness: f.metal, roughness: f.rough }));
  }
  return handleMats.get(id);
}
const glowMats = new Map();
function glowMat(color) {
  if (!glowMats.has(color)) glowMats.set(color, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2 }));
  return glowMats.get(color);
}

function box(w, h, d, mat, x, y, z) {
  const geo = new THREE.BoxGeometry(Math.max(w, 0.001), Math.max(h, 0.001), Math.max(d, 0.001));
  const tile = mat?.userData?.tile;
  if (tile) { // плитка: рисунок в реальном размере, а не растянутый на всю панель
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile);
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Лицевая панель фасада: скруглённые углы радиусом r и фаска по кромке — как у настоящего фасада
function roundedShape(w, h, r) {
  const sh = new THREE.Shape(), x = -w / 2, y = -h / 2;
  if (r <= 0.0005) { sh.moveTo(x, y); sh.lineTo(x + w, y); sh.lineTo(x + w, y + h); sh.lineTo(x, y + h); sh.closePath(); return sh; }
  sh.moveTo(x + r, y);
  sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r);
  sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
  sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
  return sh;
}
function frontGeometry(w, h, t, r) {
  w = Math.max(w, 0.01); h = Math.max(h, 0.01);
  const b = Math.min(0.0016, t / 4);
  const rr = Math.max(0, Math.min(r, w / 2 - 0.002, h / 2 - 0.002) - b);
  const g = new THREE.ExtrudeGeometry(roundedShape(w - 2 * b, h - 2 * b, rr), {
    depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: rr > 0.008 ? 10 : 3,
  });
  g.translate(0, 0, -(t - 2 * b) / 2);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}
function front(w, h, t, r, mat, x, y, z) {
  const m = new THREE.Mesh(frontGeometry(w, h, t, r), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, mat, x, y, z, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function label(text, strong) {
  const fs = 44, pad = 18;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = `700 ${fs}px Manrope, system-ui, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + pad * 2, h = fs + pad;
  c.width = w; c.height = h;
  g.font = `700 ${fs}px Manrope, system-ui, sans-serif`;
  g.fillStyle = strong ? '#2b211b' : 'rgba(255,255,255,0.94)';
  g.beginPath(); g.roundRect(0, 0, w, h, h / 2); g.fill();
  g.fillStyle = strong ? '#fff' : '#2b211b';
  g.textBaseline = 'middle';
  g.fillText(text, pad, h / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  const size = strong ? 0.15 : 0.105;
  sp.scale.set(size * (w / h), size, 1);
  sp.renderOrder = 10;
  return sp;
}

export class KitchenScene {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    el.appendChild(r.domElement);

    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#e8ebe5');
    // мягкое студийное окружение: отражения на глянце, металле и стекле
    const pm = new THREE.PMREMGenerator(r);
    scene.environment = this.envDay = pm.fromScene(new RoomEnvironment(r), 0.04).texture;
    pm.dispose();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);

    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.maxPolarAngle = Math.PI * 0.495;
    c.minDistance = 1.2;
    c.maxDistance = 14;
    c.addEventListener('change', () => (this.dirty = true));

    scene.add(this.hemi = new THREE.HemisphereLight('#fffaf3', '#cdbfae', 0.55));
    this.lamp = new THREE.PointLight('#ffc98a', 0, 9, 1.6); // общий свет вечером
    scene.add(this.lamp);
    const sun = this.sun = new THREE.DirectionalLight('#fff6ea', 1.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
    scene.add(sun, sun.target);

    const floor = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    this.root = new THREE.Group();
    this.dims = new THREE.Group();
    this.dims.visible = false;
    this.sock = new THREE.Group(); // метки розеток поверх модели
    this.sock.visible = false;
    scene.add(this.root, this.dims, this.sock);
    this.hl = new THREE.Group(); // рамка выбранного модуля
    scene.add(this.hl);
    this.hlId = null;
    this.onPick = null;
    // касание модуля в 3D (без перетаскивания) — выбрать его в конструкторе
    const ray = new THREE.Raycaster(), down = { x: 0, y: 0, t: 0 };
    r.domElement.addEventListener('pointerdown', e => Object.assign(down, { x: e.clientX, y: e.clientY, t: performance.now() }));
    r.domElement.addEventListener('pointerup', e => {
      if (!this.onPick || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 450) return;
      const rc = r.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), this.camera);
      for (const hit of ray.intersectObject(this.root, true)) {
        let o = hit.object;
        while (o && !o.userData.pick) o = o.parent;
        if (o) { this.onPick(o.userData.pick); return; }
        if (hit.object.material === FIXED.wall) break;
      }
      this.onPick(null);
    });

    this.doors = [];
    this.drawers = [];
    this.lifts = [];
    this.open = 0;
    this.openTarget = 0;
    this.fitKey = '';
    this.dirty = true;

    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const tick = () => {
      requestAnimationFrame(tick);
      if (this.rendering) return; // идёт рендер в студии — экран не трогаем
      const moved = this.controls.update();
      const diff = this.openTarget - this.open;
      if (Math.abs(diff) > 0.001) {
        this.open += diff * 0.14;
        this.applyOpen();
        this.dirty = true;
      }
      if (moved || this.dirty) {
        this.renderer.render(this.scene, this.camera);
        this.dirty = false;
      }
    };
    tick();
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.fitKey && !this.lockView) this.fit(); // в студии ракурс держит сама студия
    this.dirty = true;
  }

  setOpen(on) { this.openTarget = on ? 1 : 0; }

  // Подсветить выбранный модуль рамкой (id модуля из состояния) или снять подсветку
  highlight(id) {
    this.hlId = id;
    this.hl.traverse(o => o.geometry?.dispose());
    this.hl.clear();
    if (id) {
      const b = new THREE.Box3();
      this.root.traverse(o => {
        if (o.userData.pick?.id !== id) return;
        o.updateWorldMatrix(true, true);
        o.traverse(x => { if (x.isMesh && !x.userData.noPick) b.expandByObject(x); });
      });
      if (!b.isEmpty()) {
        b.expandByScalar(0.012);
        const sz = b.getSize(new THREE.Vector3()), ctr = b.getCenter(new THREE.Vector3());
        const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x, sz.y, sz.z));
        const line = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#ff7a1a', depthTest: false, transparent: true, opacity: 0.95 }));
        line.position.copy(ctr);
        line.renderOrder = 20;
        const fill = new THREE.Mesh(new THREE.BoxGeometry(sz.x, sz.y, sz.z), new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.08, depthWrite: false }));
        fill.position.copy(ctr);
        fill.renderOrder = 19;
        this.hl.add(line, fill);
      }
    }
    this.dirty = true;
  }
  setDims(on) { this.dims.visible = on; this.dirty = true; }
  setSockets(on) { this.sock.visible = on; this.dirty = true; }

  // Снимок модели в высоком разрешении: view — persp (3/4), front (фронтально), top (сверху)
  snapshot(w = 2000, h = 1300, view = 'persp', { dims = false, sockets = false } = {}) {
    const r = this.renderer, cam = this.camera;
    const size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio();
    const pos = cam.position.clone(), tgt = this.controls.target.clone(), aspect = cam.aspect;
    const vis = [this.dims.visible, this.sock.visible];
    this.dims.visible = dims; this.sock.visible = sockets;
    r.setPixelRatio(1);
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    this._aim(view, 0.86);
    r.render(this.scene, cam);
    const url = r.domElement.toDataURL('image/jpeg', 0.92);
    r.setPixelRatio(pr);
    r.setSize(size.x, size.y);
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    cam.position.copy(pos);
    this.controls.target.copy(tgt);
    cam.lookAt(tgt);
    [this.dims.visible, this.sock.visible] = vis;
    this.dirty = true;
    return url;
  }

  // ── Ракурсы для студии рендера ───────────────────────────
  setFov(fov) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); this.dirty = true; }
  setView(view, aspect = this.camera.aspect) {
    const b = new THREE.Box3();
    this.root.traverse(o => { if (o.isMesh && !o.userData.noFit) b.expandByObject(o); });
    if (b.isEmpty()) return;
    const ctr = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3());
    if (view === 'eye') {
      // с высоты глаз 1,6 м из глубины комнаты
      const tgt = new THREE.Vector3(ctr.x, 1.3, b.min.z + 0.3);
      // отойти так, чтобы вся ширина гарнитура вошла в кадр выбранного формата
      const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * aspect);
      const vf = THREE.MathUtils.degToRad(this.camera.fov);
      const back = Math.max((size.x / 2) / Math.tan(hf / 2) * 1.08, (Math.min(size.y, 2.4) * 0.5) / Math.tan(vf / 2) * 1.05) + 0.3;
      const side = this.layout === 'L' ? 0.18 : 0;
      this.camera.position.set(ctr.x + side * size.x, 1.6, b.min.z + Math.max(2.2, back));
      this.controls.target.copy(tgt);
    } else if (view === 'room' && this._furn && this._roomBounds()) {
      // мебель: из комнаты под углом, изделие крупно, но с воздухом и окном
      const { b: rb, K } = this._roomBounds(), kc = K.getCenter(new THREE.Vector3()), ks = K.getSize(new THREE.Vector3());
      const d = Math.min(rb[3] - K.max.z - 0.4, Math.max(2.1, Math.max(ks.x, ks.y) * 1.25 + 0.9));
      const eye = Math.min(1.5, Math.max(1.05, K.max.y * 0.55 + 0.5));
      this.camera.position.set(THREE.MathUtils.clamp(kc.x + d * 0.42, rb[0] + 0.4, rb[1] - 0.4), eye, K.max.z + d);
      this.controls.target.set(kc.x + ks.x * 0.05, Math.min(eye - 0.1, Math.max(0.55, kc.y)), kc.z);
    } else if (view === 'room' && this._roomBounds()) {
      // из дальнего угла комнаты на высоте 1,45 м — в кадре кухня, окно, пол и потолок
      const { b: rb, K } = this._roomBounds(), kc = K.getCenter(new THREE.Vector3());
      const cx = kc.x - rb[0] < rb[1] - kc.x ? rb[1] - 0.35 : rb[0] + 0.35;
      const cz = kc.z - rb[2] < rb[3] - kc.z ? rb[3] - 0.35 : rb[2] + 0.35;
      this.camera.position.set(cx, 1.45, cz);
      this.controls.target.set(kc.x, 1.2, kc.z);
    } else if (view === 'corner') {
      const tgt = new THREE.Vector3(b.min.x + 0.6, 1.2, b.min.z + 0.6);
      this.camera.position.set(b.min.x + Math.max(2.6, size.x * 0.85), 1.75, b.min.z + Math.max(2.6, size.z * 0.9));
      this.controls.target.copy(tgt);
    } else {
      const a = this._aim(view === 'front' ? 'front' : view === 'top' ? 'top' : 'persp', view === 'top' ? 0.9 : 0.82);
      if (a) this.controls.target.copy(a.ctr);
    }
    this.camera.lookAt(this.controls.target);
    this.controls.update();
    this.dirty = true;
  }

  // ── Студийный рендер ─────────────────────────────────────
  // Накопление кадров: каждый кадр со сдвигом камеры (сглаживание), сдвигом солнца (мягкие тени)
  // и «небом» из случайного направления с тенями (затенение в углах и под шкафами).
  // style: photo — фото, sketch — как в SketchUp (цвет + контуры), clay — белый макет.
  async render({ w = 1920, h = 1080, style = 'photo', samples = 48, room = true, level = true, onProgress, signal } = {}) {
    // свет рендера: доля отражений окружения, заполняющий свет, «небо», экспозиция
    const T = { env: 0.12, hemi: 0.15, sky: 1.2, exp: 0.8, sun: 1.4, sunX: 0.8, sunZ: 0.8, winSun: 4.2, winEl: 32, winAz: 38, roomExp: 1.3, bloom: 0.2, ...(this.renderTune || {}) };
    const r = this.renderer, cam = this.camera, sc = this.scene;
    const max = r.capabilities.maxTextureSize;
    if (w > max || h > max) { const k = max / Math.max(w, h); w = Math.floor(w * k); h = Math.floor(h * k); }
    this.rendering = true;
    const saved = {
      aspect: cam.aspect, bg: sc.background, env: sc.environment, override: sc.overrideMaterial,
      vis: [this.dims.visible, this.sock.visible, this.hl.visible],
      sunPos: this.sun.position.clone(), sunTgt: this.sun.target.position.clone(), sunMap: this.sun.shadow.mapSize.clone(), sunInt: this.sun.intensity,
      hemi: this.hemi.intensity, pr: r.getPixelRatio(), target: r.getRenderTarget(),
      quat: cam.quaternion.clone(), sunCam: { ...['left', 'right', 'top', 'bottom', 'far'].reduce((o, k) => ({ ...o, [k]: this.sun.shadow.camera[k] }), {}) },
      wallMap: FIXED.wall.map,
    };
    this.dims.visible = this.sock.visible = this.hl.visible = false;
    const evening = !!this.evening;

    // кадр сцены (MSAA), накопитель (ping-pong) и итог 8 бит
    const opt = { type: THREE.HalfFloatType, depthBuffer: true };
    const frame = new THREE.WebGLRenderTarget(w, h, { ...opt, samples: 4 });
    const accA = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
    const accB = accA.clone();
    const out = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    const qs = new THREE.Scene(); qs.add(quad);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const blend = new THREE.ShaderMaterial({
      uniforms: { tFrame: { value: null }, tAcc: { value: null }, k: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D tFrame, tAcc; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(mix(texture2D(tAcc, vUv).rgb, texture2D(tFrame, vUv).rgb, k), 1.0); }',
    });
    const photo = style === 'photo';
    const finish = new THREE.ShaderMaterial({
      uniforms: {
        tAcc: { value: null }, tBloom: { value: null }, bloomK: { value: 0 }, grade: { value: photo ? 1 : 0 },
        exposure: { value: (evening ? 1.25 : T.exp) * (style === 'clay' ? 1.08 : 1) }, vig: { value: photo ? 0.22 : 0.0 }, aspect: { value: w / h }, res: { value: new THREE.Vector2(w, h) },
      },
      vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tAcc, tBloom; uniform float exposure, vig, aspect, bloomK, grade; uniform vec2 res; varying vec2 vUv;
        vec3 RRT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
        vec3 aces(vec3 c){
          const mat3 I = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
          const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
          c *= exposure / 0.6; c = I * c; c = RRT(c); c = O * c; return clamp(c, 0.0, 1.0); }
        vec3 srgb(vec3 c){ return mix(1.055 * pow(c, vec3(1.0/2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
        float h12(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec3 hdr = texture2D(tAcc, vUv).rgb + bloomK * texture2D(tBloom, vUv).rgb;
          vec3 c = aces(hdr);
          if (grade > 0.5) {
            // цветокоррекция «как у визуализатора»: тёплые света, чуть холоднее тени, мягкий контраст
            float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
            c = mix(vec3(l), c, 1.06);
            c *= mix(vec3(0.975, 0.99, 1.025), vec3(1.025, 1.0, 0.965), smoothstep(0.05, 0.7, l));
          }
          vec2 d = (vUv - 0.5) * vec2(aspect, 1.0);
          c *= 1.0 - vig * smoothstep(0.35, 1.1, length(d));
          c = srgb(clamp(c, 0.0, 1.0));
          if (grade > 0.5) { c = mix(c, c * c * (3.0 - 2.0 * c), 0.16); c += (h12(vUv * res) - 0.5) * 0.014; }
          gl_FragColor = vec4(c, 1.0); }`,
    });
    // свечение ярких мест (окно, подсветка, светильники): выделение ярких + размытие в 1/4 размера
    const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2);
    const bloomA = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false }), bloomB = bloomA.clone();
    const bright = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, thr: { value: 1 }, px: { value: new THREE.Vector2(1 / w, 1 / h) } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tSrc; uniform float thr; uniform vec2 px; varying vec2 vUv;
        void main(){ vec3 c = vec3(0.0);
          for (int i = -1; i <= 1; i += 2) for (int j = -1; j <= 1; j += 2) c += texture2D(tSrc, vUv + vec2(float(i), float(j)) * px * 1.5).rgb;
          c *= 0.25; float l = max(c.r, max(c.g, c.b));
          gl_FragColor = vec4(c * smoothstep(thr, thr * 2.0, l), 1.0); }`,
    });
    const blur = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv;
        void main(){ float wt[5]; wt[0]=0.227027; wt[1]=0.1945946; wt[2]=0.1216216; wt[3]=0.054054; wt[4]=0.016216;
          vec3 c = texture2D(tSrc, vUv).rgb * wt[0];
          for (int i = 1; i < 5; i++) { c += texture2D(tSrc, vUv + dir * float(i)).rgb * wt[i]; c += texture2D(tSrc, vUv - dir * float(i)).rgb * wt[i]; }
          gl_FragColor = vec4(c, 1.0); }`,
    });

    // стиль
    const restore = [];
    let edges = null;
    // макет: фон однотонный — градиент-текстура рисуется сеткой, и материал макета лёг бы и на неё
    if (style === 'clay') sc.background = new THREE.Color('#ecebe7');
    if (style === 'sketch') {
      const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
      const g2 = cv.getContext('2d'), gr = g2.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#cfdde8'); gr.addColorStop(1, '#f4f6f6');
      g2.fillStyle = gr; g2.fillRect(0, 0, 4, 256);
      const bgt = new THREE.CanvasTexture(cv); bgt.colorSpace = THREE.SRGBColorSpace;
      sc.background = bgt;
      restore.push(() => bgt.dispose());
    }
    if (style === 'clay') {
      sc.environment = null;
      const clay = sc.overrideMaterial = new THREE.MeshStandardMaterial({ color: '#f1efea', roughness: 0.92 });
      restore.push(() => clay.dispose());
    }
    if (style === 'sketch') {
      // контуры рёбер, как в SketchUp
      edges = new THREE.Group();
      const lm = new THREE.LineBasicMaterial({ color: '#1d201e' });
      const cache = new Map();
      this.root.updateMatrixWorld(true);
      this.root.traverse(o => {
        if (!o.isMesh || !o.visible || o.material?.transparent) return;
        let eg = cache.get(o.geometry.uuid);
        if (!eg) { eg = new THREE.EdgesGeometry(o.geometry, 28); cache.set(o.geometry.uuid, eg); }
        const l = new THREE.LineSegments(eg, lm);
        l.matrixAutoUpdate = false;
        l.matrix.copy(o.matrixWorld);
        edges.add(l);
      });
      sc.add(edges);
      restore.push(() => { sc.remove(edges); for (const g of cache.values()) g.dispose(); lm.dispose(); });
    }
    // материалы: отражения окружения слабее, чтобы тени в углах читались
    const mats = new Set();
    this.root.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m && 'envMapIntensity' in m && mats.add(m)); });
    mats.add(this.floor.material);
    for (const m of mats) { m.userData.envI = m.envMapIntensity; m.envMapIntensity *= style === 'photo' ? T.env : T.env * 1.4; }

    // комната вокруг кухни: стены, потолок, окно
    const stage = room && style !== 'sketch' ? this._stage(evening) : null;
    if (stage) {
      sc.add(stage.group);
      FIXED.wall.map = plasterTexture(); FIXED.wall.needsUpdate = true;
      stage.group.traverse(o => { const m = o.material; if (o.isMesh && m && 'envMapIntensity' in m && !mats.has(m)) { mats.add(m); m.userData.envI ??= m.envMapIntensity; m.envMapIntensity = m.userData.envI * T.env; } });
      const lampI = this.lamp.intensity;
      if (evening) this.lamp.intensity = lampI * 0.15;
      restore.push(() => { this.lamp.intensity = lampI; sc.remove(stage.group); stage.group.traverse(o => o.geometry?.dispose()); stage.dispose.forEach(m => m.dispose()); });
    }
    const win = stage?.win;

    // свет: мягкое солнце + «небо» с тенями
    const bb = new THREE.Box3();
    this.root.traverse(o => { if (o.isMesh && !o.userData.noFit) bb.expandByObject(o); });
    const sph = bb.getBoundingSphere(new THREE.Sphere());
    const R = sph.radius * 1.15;
    const sky = new THREE.DirectionalLight(evening ? '#ffd9b0' : '#f3f6ff', evening ? 0.25 : style === 'photo' ? T.sky : T.sky * 1.15);
    sky.castShadow = T.skyShadow !== false;
    sky.shadow.mapSize.set(2048, 2048);
    sky.shadow.bias = -0.0008; sky.shadow.normalBias = 0.04;
    Object.assign(sky.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.05, far: R * 4 });
    sky.shadow.camera.updateProjectionMatrix();
    sky.target.position.copy(sph.center);
    sc.add(sky, sky.target);
    // у макета нет отражений окружения — заполняющий свет сильнее
    this.hemi.intensity = saved.hemi * (evening ? 0.8 : style === 'clay' ? 1.1 : T.hemi);
    this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    this.sun.shadow.mapSize.set(4096, 4096);
    if (!evening) this.sun.intensity = T.sun * (style === 'photo' ? 1 : 0.85);

    cam.aspect = w / h;
    cam.clearViewOffset();
    cam.updateProjectionMatrix();
    // ровные вертикали (двухточечная перспектива): камера смотрит горизонтально, кадр сдвинут объективом
    let shiftY = 0;
    {
      const tg = this.controls.target, d = tg.clone().sub(cam.position);
      const pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      if (level && Math.abs(pitch) < 0.42) {
        cam.lookAt(tg.x, cam.position.y, tg.z);
        cam.updateMatrixWorld(true);
        shiftY = -tg.clone().project(cam).y * h / 2;
      }
    }
    const rnd = rng(12345);
    // солнце для рендера: высоко и спереди-слева — тень от верхних шкафов ложится на фартук
    let sunBase = sph.center.clone().add(new THREE.Vector3(T.sunX, 1, T.sunZ).normalize().multiplyScalar(R * 2.2));
    this.sun.target.position.copy(sph.center);
    let sunI = this.sun.intensity, soft = 0.07;
    if (win) {
      // солнце светит в окно: косо сверху, луч ложится на пол и фасады
      const el = THREE.MathUtils.degToRad(T.winEl), az = THREE.MathUtils.degToRad(T.winAz);
      const dir = win.out.clone().multiplyScalar(Math.cos(el) * Math.cos(az)).addScaledVector(win.n, Math.cos(el) * Math.sin(az)).add(new THREE.Vector3(0, Math.sin(el), 0)).normalize();
      const { b: rb, H: rH } = stage.room;
      const RR = Math.hypot(rb[1] - rb[0], rb[3] - rb[2], rH) * 0.6 + 0.5;
      sunBase = win.center.clone().addScaledVector(dir, RR * 2);
      this.sun.target.position.copy(win.center);
      Object.assign(this.sun.shadow.camera, { left: -RR, right: RR, top: RR, bottom: -RR, far: RR * 4.5 });
      this.sun.shadow.camera.updateProjectionMatrix();
      sunI = evening ? 0 : T.winSun;
      this.sun.intensity = sunI;
      this.sun.shadow.camera.layers.enable(1);
      restore.push(() => this.sun.shadow.camera.layers.disable(1));
      soft = 0.035;
      finish.uniforms.exposure.value *= evening ? 0.85 : T.roomExp;
    }
    const sunDist = sunBase.distanceTo(this.sun.target.position);
    let src = accA, dst = accB, done = 0;
    try {
      for (let i = 0; i < samples; i++) {
        if (signal?.aborted) throw new DOMException('Отменено', 'AbortError');
        // сглаживание: субпиксельный сдвиг камеры
        cam.setViewOffset(w, h, rnd() - 0.5, rnd() - 0.5 + shiftY, w, h);
        // мягкие тени: солнце в пределах диска
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * sunDist * soft;
        this.sun.position.copy(sunBase).add(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr * 0.5, Math.sin(a) * rr));
        // небо: равномерно по полусфере (без самых пологих лучей) — даёт затенение в углах и у пола
        const u1 = rnd(), u2 = rnd(), th = 2 * Math.PI * u2, cy = 0.14 + 0.86 * u1, sr = Math.sqrt(1 - cy * cy);
        const dir = new THREE.Vector3(sr * Math.cos(th), cy, sr * Math.sin(th));
        sky.position.copy(sph.center).addScaledVector(dir, R * 2);
        r.setRenderTarget(frame);
        r.render(sc, cam);
        blend.uniforms.tFrame.value = frame.texture;
        blend.uniforms.tAcc.value = src.texture;
        blend.uniforms.k.value = 1 / (i + 1);
        quad.material = blend;
        r.setRenderTarget(dst);
        r.render(qs, quadCam);
        [src, dst] = [dst, src];
        done = i + 1;
        onProgress?.(done / samples);
        if (i % 2 === 1) await new Promise(res => setTimeout(res, 0));
      }
      if (photo) {
        bright.uniforms.tSrc.value = src.texture;
        bright.uniforms.thr.value = (evening ? 1.6 : 0.9) * 0.6 / finish.uniforms.exposure.value;
        quad.material = bright; r.setRenderTarget(bloomA); r.render(qs, quadCam);
        quad.material = blur;
        for (const sp of [1, 2.6]) {
          blur.uniforms.tSrc.value = bloomA.texture; blur.uniforms.dir.value.set(sp / bw, 0); r.setRenderTarget(bloomB); r.render(qs, quadCam);
          blur.uniforms.tSrc.value = bloomB.texture; blur.uniforms.dir.value.set(0, sp / bh); r.setRenderTarget(bloomA); r.render(qs, quadCam);
        }
        finish.uniforms.tBloom.value = bloomA.texture;
        finish.uniforms.bloomK.value = evening ? T.bloom * 0.9 : T.bloom;
      } else finish.uniforms.tBloom.value = src.texture;
      finish.uniforms.tAcc.value = src.texture;
      quad.material = finish;
      r.setRenderTarget(out);
      r.render(qs, quadCam);
      const px = new Uint8Array(w * h * 4);
      r.readRenderTargetPixels(out, 0, 0, w, h, px);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      ctx.putImageData(img, 0, 0);
      const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.92));
      return { blob, w, h, samples: done };
    } finally {
      cam.clearViewOffset();
      cam.quaternion.copy(saved.quat);
      cam.aspect = saved.aspect;
      cam.updateProjectionMatrix();
      r.setRenderTarget(saved.target);
      sc.remove(sky, sky.target);
      sky.shadow.map?.dispose(); sky.dispose();
      this.sun.position.copy(saved.sunPos);
      this.sun.target.position.copy(saved.sunTgt);
      this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
      this.sun.shadow.mapSize.copy(saved.sunMap);
      Object.assign(this.sun.shadow.camera, saved.sunCam); this.sun.shadow.camera.updateProjectionMatrix();
      if (FIXED.wall.map !== saved.wallMap) { FIXED.wall.map = saved.wallMap; FIXED.wall.needsUpdate = true; }
      this.sun.intensity = saved.sunInt;
      this.hemi.intensity = saved.hemi;
      sc.background = saved.bg; sc.environment = saved.env; sc.overrideMaterial = saved.override;
      for (const fn of restore) fn();
      for (const m of mats) m.envMapIntensity = m.userData.envI;
      [this.dims.visible, this.sock.visible, this.hl.visible] = saved.vis;
      for (const t of [frame, accA, accB, out, bloomA, bloomB]) t.dispose();
      quad.geometry.dispose(); blend.dispose(); finish.dispose(); bright.dispose(); blur.dispose();
      this.rendering = false;
      this.dirty = true;
    }
  }

  // Постановка для рендера: замкнутая комната вокруг кухни — стены, плинтус, потолок
  // со светильниками, большое окно с тюлем. Возвращает окно (откуда светит солнце)
  // и стены/потолок, которые закрывают солнце везде, кроме окна.
  // Границы комнаты вокруг кухни: стены с кухней — по их линии, свободные — с запасом
  _roomBounds() {
    const walls = this._walls, c = this._c;
    if (!walls?.length) return null;
    const K = new THREE.Box3();
    this.root.traverse(o => { if (o.isMesh && !o.userData.noFit) K.expandByObject(o); });
    if (K.isEmpty()) return null;
    // стороны: 0 — x-min, 1 — x-max, 2 — z-min, 3 — z-max
    const b = [K.min.x, K.max.x, K.min.z, K.max.z], has = [null, null, null, null];
    for (const w of walls) {
      const [sx, sz] = w.start.map(mm), [nx, nz] = w.n;
      const i = nx > 0.5 ? 0 : nx < -0.5 ? 1 : nz > 0.5 ? 2 : 3;
      if (!has[i] || w.length > has[i].length) has[i] = w;
      b[i] = i < 2 ? sx : sz;
    }
    for (let i = 0; i < 4; i++) {
      if (has[i]) continue;
      const ax = i >> 1, sign = i & 1 ? 1 : -1, k = ax ? 'z' : 'x';
      if (has[i ^ 1]) b[i] = b[i ^ 1] + sign * Math.max(3.6, (K.max[k] - K.min[k]) + 1.3);
      else b[i] = (i & 1 ? K.max : K.min)[k] + sign * 0.8;
    }
    if (this._furn) { // мебель: комната не уже 4,2 м
      const add = Math.max(0, 4.2 - (b[1] - b[0])) / 2;
      if (!has[0]) b[0] -= add;
      if (!has[1]) b[1] += add;
    }
    return { b, has, K, H: Math.max(c.ceiling, c.TOP) };
  }

  _stage(evening) {
    const c = this._c, rb = this._roomBounds();
    if (!rb) return null;
    const { b, has } = rb;
    const H = rb.H;
    const g = new THREE.Group(), dispose = [];
    const wallM = FIXED.wall.clone();
    wallM.map = plasterTexture();
    const white = new THREE.MeshStandardMaterial({ color: '#f7f5f1', roughness: 0.9 });
    const frameM = new THREE.MeshStandardMaterial({ color: '#2f3133', roughness: 0.4, metalness: 0.5 });
    const sillM = new THREE.MeshStandardMaterial({ color: '#ece8e1', roughness: 0.35 });
    const occM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    dispose.push(wallM, white, frameM, sillM, occM);

    // главная стена — самая длинная из кухонных
    const main = has.map((w, i) => w && { w, i }).filter(Boolean).sort((p, q) => q.w.length - p.w.length)[0];
    const mAx = main.i >> 1;
    // окно: на свободной боковой стене, иначе — на стене напротив
    const perp = mAx ? [0, 1] : [2, 3];
    let wi = perp.find(i => !has[i] && !has[i ^ 1]);
    if (wi === undefined) wi = perp.find(i => !has[i]);
    if (wi === undefined && !has[main.i ^ 1]) wi = main.i ^ 1;

    const inward = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let win = null;
    for (let i = 0; i < 4; i++) {
      const ax = i >> 1, [nx, nz] = inward[i];
      const lo = ax ? b[0] : b[2], hi = ax ? b[1] : b[3], L = hi - lo;
      const wg = new THREE.Group();
      const line = b[i];
      wg.position.set(ax ? (lo + hi) / 2 : line, 0, ax ? line : (lo + hi) / 2);
      const th = Math.atan2(nx, nz);
      wg.rotation.y = th;
      g.add(wg);
      // локальная ось x стены в мире
      const ux = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
      const toU = (x, z) => (x - wg.position.x) * ux.x + (z - wg.position.z) * ux.z;
      const rect = (u0, u1, v0, v1) => {
        if (u1 - u0 < 0.001 || v1 - v0 < 0.001) return;
        const geo = new THREE.PlaneGeometry(u1 - u0, v1 - v0);
        const uv = geo.attributes.uv, pos = geo.attributes.position;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (pos.getX(k) + (u0 + u1) / 2) / 2.6, (pos.getY(k) + (v0 + v1) / 2) / 2.6);
        const m = new THREE.Mesh(geo, wallM);
        m.position.set((u0 + u1) / 2, (v0 + v1) / 2, -0.004);
        m.receiveShadow = true;
        wg.add(m);
      };
      // невидимая толстая стена — только для тени солнца (слой 1 видит лишь камера тени солнца)
      const occ = (u0, u1, v0, v1) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, v1 - v0, 0.14), occM);
        o.position.set((u0 + u1) / 2, (v0 + v1) / 2, -0.076);
        o.castShadow = true; o.layers.set(1);
        wg.add(o);
      };
      let open = null;
      if (i === wi) {
        if (i === (main.i ^ 1)) { const ww = Math.min(2.0, L - 1); if (ww > 0.8) open = [-ww / 2, ww / 2]; }
        else {
          // от главной стены: за глубиной кухни, ближе к середине комнаты
          const um = main.i < 2 ? toU(b[main.i], wg.position.z) : toU(wg.position.x, b[main.i]);
          const dirU = um < 0 ? 1 : -1, free = L - (c.D + 0.9) - 0.5;
          const ww = Math.min(1.8, free);
          if (ww > 0.8) { const u0 = um + dirU * (c.D + 0.9); open = dirU > 0 ? [u0, u0 + ww] : [u0 - ww, u0]; }
        }
      }
      const sill = 0.62, head = Math.min(H - 0.22, 2.5);
      if (open) {
        const [u0, u1] = open;
        rect(-L / 2, u0, 0, H); rect(u1, L / 2, 0, H); rect(u0, u1, 0, sill); rect(u0, u1, head, H);
        occ(-L / 2 - 0.3, u0, -0.2, H + 0.3); occ(u1, L / 2 + 0.3, -0.2, H + 0.3); occ(u0, u1, -0.2, sill); occ(u0, u1, head, H + 0.3);
        // откосы, подоконник, рама
        const dep = 0.24, ww = u1 - u0, hh = head - sill, um = (u0 + u1) / 2;
        for (const [m, x, y, z] of [
          [box(0.012, hh, dep, white, u0 - 0.006, sill + hh / 2, -dep / 2 - 0.004)], [box(0.012, hh, dep, white, u1 + 0.006, sill + hh / 2, -dep / 2 - 0.004)],
          [box(ww, 0.012, dep, white, um, head + 0.006, -dep / 2 - 0.004)],
          [box(ww + 0.08, 0.025, dep + 0.06, sillM, um, sill - 0.012, -dep / 2 + 0.03)],
        ]) wg.add(m);
        const fz = -dep + 0.04, f = 0.05;
        for (const m of [
          box(ww, f, 0.06, frameM, um, sill + f / 2, fz), box(ww, f, 0.06, frameM, um, head - f / 2, fz),
          box(f, hh, 0.06, frameM, u0 + f / 2, sill + hh / 2, fz), box(f, hh, 0.06, frameM, u1 - f / 2, sill + hh / 2, fz),
          box(0.035, hh, 0.05, frameM, um, sill + hh / 2, fz), box(ww, 0.035, 0.05, frameM, um, sill + hh * 0.72, fz),
        ]) wg.add(m);
        // за окном — светлое небо (не даёт тени)
        const sky = new THREE.Mesh(new THREE.PlaneGeometry(ww + 6, hh + 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(evening ? '#26324a' : '#eef3f8').multiplyScalar(evening ? 1.2 : 3.2) }));
        sky.position.set(um, sill + hh / 2, -2.5);
        dispose.push(sky.material);
        wg.add(sky);
        // тюль: лёгкие волны, закрывает часть окна
        const cw = ww * 0.42, ch = head + 0.18 - 0.02;
        const cg = new THREE.PlaneGeometry(cw, ch, 48, 1), cp = cg.attributes.position;
        for (let k = 0; k < cp.count; k++) cp.setZ(k, Math.sin((cp.getX(k) / 0.075) * Math.PI) * 0.02);
        cg.computeVertexNormals();
        const tulle = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: '#faf7f2', roughness: 1, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }));
        dispose.push(tulle.material);
        tulle.position.set(u1 - cw / 2 + 0.05, 0.02 + ch / 2, 0.09);
        wg.add(tulle);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, ww + 0.4, 12), DECO.brass);
        rod.rotation.z = Math.PI / 2; rod.position.set(um, head + 0.2, 0.1);
        wg.add(rod);
        const wc = new THREE.Vector3(um * ux.x, (sill + head) / 2, um * ux.z).add(new THREE.Vector3(wg.position.x, 0, wg.position.z));
        win = { center: wc, out: new THREE.Vector3(-nx, 0, -nz), n: new THREE.Vector3(...[main.w.n[0], 0, main.w.n[1]]) };
      } else { rect(-L / 2, L / 2, 0, H); occ(-L / 2 - 0.3, L / 2 + 0.3, -0.2, H + 0.3); }
      // плинтус
      if (!has[i]) { const sk = box(L, 0.07, 0.012, white, 0, 0.035, 0.002); wg.add(sk); }
    }
    // потолок
    const cw = b[1] - b[0], cd = b[3] - b[2], cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2;
    // потолок: снизу его освещает отражённый свет — имитируем слабым свечением
    const ceilM = new THREE.MeshStandardMaterial({ color: '#f7f5f1', roughness: 1, emissive: evening ? '#3a2c1e' : '#e9e6e0', emissiveIntensity: evening ? 0.6 : 0.55 });
    dispose.push(ceilM);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), ceilM);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(cx, H, cz);
    g.add(ceil);
    const co = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.8, 0.14, cd + 0.8), occM);
    co.position.set(cx, H + 0.075, cz); co.castShadow = true; co.layers.set(1);
    g.add(co);
    // точечные светильники — в свободной части комнаты
    const ringM = new THREE.MeshStandardMaterial({ color: '#e9e7e3', roughness: 0.3, metalness: 0.4 });
    const lampM = new THREE.MeshStandardMaterial({ color: '#fff4e2', emissive: '#ffe9c8', emissiveIntensity: evening ? 14 : 1.4 });
    dispose.push(ringM, lampM);
    // ряд светильников над краем столешницы вдоль каждой кухонной стены + редкая сетка в центре
    const pts = [];
    has.forEach((w, i) => {
      if (!w) return;
      const ax = i >> 1, off = b[i] + inward[i][ax ? 1 : 0] * (c.D + 0.28);
      const lo = (ax ? rb.K.min.x : rb.K.min.z) + 0.35, hi = (ax ? rb.K.max.x : rb.K.max.z) - 0.35;
      const n = Math.max(1, Math.round((hi - lo) / 1.0));
      for (let k = 0; k < n; k++) {
        const t = n === 1 ? (lo + hi) / 2 : lo + (k * (hi - lo)) / (n - 1);
        pts.push({ x: ax ? t : off, z: ax ? off : t, row: true, i });
      }
    });
    const nX = Math.max(1, Math.round(cw / 1.7)), nZ = Math.max(1, Math.round(cd / 1.7));
    for (let ix = 0; ix < nX; ix++) for (let iz = 0; iz < nZ; iz++) {
      const x = b[0] + ((ix + 0.5) * cw) / nX, z = b[2] + ((iz + 0.5) * cd) / nZ;
      if (has.some((w, i) => w && Math.abs((i < 2 ? x : z) - b[i]) < c.D + 0.7)) continue;
      if (pts.some(p => Math.hypot(p.x - x, p.z - z) < 0.8)) continue;
      pts.push({ x, z, row: false });
    }
    let spots = 0;
    for (const p of pts) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 24), ringM);
      ring.position.set(p.x, H - 0.003, p.z);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.004, 20), lampM);
      disc.position.set(p.x, H - 0.006, p.z);
      g.add(ring, disc);
      if (evening && p.row && spots < 6) {
        const sp = new THREE.SpotLight('#ffd6a0', 7, 5, 0.55, 0.9, 2);
        sp.position.set(p.x, H - 0.02, p.z);
        const [nx, nz] = inward[p.i];
        sp.target.position.set(p.x - nx * 0.35, 0.6, p.z - nz * 0.35); // светит на фасады — «веер» на дверцах
        g.add(sp, sp.target); spots++;
      }
    }
    return { group: g, win, dispose, room: { b, H } };
  }

  // ── Аниматик: 6 планов, как на дорогой съёмке ─────────────
  // Каждый план — функция at(t), t от 0 до 1: позиция камеры, точка взгляда, угол обзора.
  animaticShots() {
    const rb = this._roomBounds();
    if (!rb) return [];
    const { b } = rb, c = this._c, walls = this._walls, isl = this._islandBox;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const main = walls.reduce((p, q) => (q.length > p.length ? q : p));
    const a0 = main.offset0 || 0, Lk = Math.max(600, main.used || main.length - a0), a1 = a0 + Lk, mid = (a0 + a1) / 2;
    const W = (a, off, y, w = main) => this._worldAt(w, a, off, y);
    const nOf = w => V(w.n[0], 0, w.n[1]), uOf = w => V(w.dir[0], 0, w.dir[1]);
    const n = nOf(main), base = W(a0, 0, 0);
    const distN = p => p.clone().sub(base).dot(n);
    const depth = Math.abs(n.x) > 0.5 ? b[1] - b[0] : b[3] - b[2];
    let iNear = Infinity, iFar = -Infinity;
    if (isl) for (const x of [isl.min.x, isl.max.x]) for (const z of [isl.min.z, isl.max.z]) { const d = distN(V(x, 0, z)); iNear = Math.min(iNear, d); iFar = Math.max(iFar, d); }
    // камера всегда в комнате и не внутри острова
    const fix = p => {
      p.x = THREE.MathUtils.clamp(p.x, b[0] + 0.3, b[1] - 0.3);
      p.z = THREE.MathUtils.clamp(p.z, b[2] + 0.3, b[3] - 0.3);
      if (isl) {
        const e = isl.clone().expandByScalar(0.12);
        if (p.x > e.min.x && p.x < e.max.x && p.z > e.min.z && p.z < e.max.z && p.y < e.max.y + 0.4) p.addScaledVector(n, (iFar + 0.35) - distN(p));
      }
      return p;
    };
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const lin = (A, B) => t => { const e = ease(t); return { p: fix(A.p.clone().lerp(B.p, e)), t: A.t.clone().lerp(B.t, e), fov: A.fov + (B.fov - A.fov) * e }; };
    const modAt = type => {
      for (const w of walls) { const m = w.mods.find(x => x.type === type); if (m) return { w, a: m.offset + m.w / 2 }; }
      return null;
    };
    const ct = c.counter, far = Math.min(depth - 0.4, Math.max(depth * 0.9, (isl ? iFar : 0) + 0.8));
    // узкий проход между кухней и островом — снимаем из-за острова (остров на переднем плане)
    const narrow = isl && iNear - c.D < 1.15, behind = Math.min(depth - 0.4, (isl ? iFar : 0) + 0.95);
    const shots = [];
    // 1. общий план: медленный наезд из глубины комнаты
    {
      const B = isl ? Math.min(far, Math.max(iFar + 0.7, depth * 0.62)) : depth * 0.6;
      shots.push({ id: 'establish', title: 'Общий план · наезд', note: 'Медленно подъезжаем из глубины комнаты: вся кухня и комната.',
        at: lin({ p: W(mid + Lk * 0.18, far, 1.7), t: W(mid, 0.3, 1.3), fov: 50 }, { p: W(mid + Lk * 0.05, B, 1.6), t: W(mid, 0.3, 1.25), fov: 45 }) });
    }
    // 2. проезд вдоль фасадов (слайдер)
    {
      const s0 = a0 + Lk * 0.12, s1 = a1 - Lk * 0.12;
      const off = narrow ? behind : isl ? Math.min(c.D + 1.05, iNear - 0.3) : c.D + 1.05, y = narrow ? 1.3 : 1.1, ty = narrow ? 0.95 : 0.75;
      shots.push({ id: 'slider', title: 'Проезд вдоль фасадов', note: narrow ? 'Камера едет вдоль кухни за островом: остров проплывает на переднем плане, за ним — фасады и техника.' : 'Камера едет на уровне пояса вдоль всей кухни: фасады, ручки, техника.',
        at: lin({ p: W(s0, off, y), t: W(s0 + 450, 0.2, ty), fov: 46 }, { p: W(s1, off, y), t: W(s1 + 450, 0.2, ty), fov: 46 }) });
    }
    // 3. деталь: столешница и мойка, кран опускается
    {
      const m = modAt('sink') || { w: main, a: mid }, w = m.w, P = W(m.a, c.D * 0.5, ct, w), nn = nOf(w), uu = uOf(w);
      shots.push({ id: 'detail', title: 'Деталь · столешница и мойка', note: 'Кран камеры плавно опускается к столешнице: кран, декор, фактура камня.',
        at: lin({ p: P.clone().addScaledVector(nn, 0.95).addScaledVector(uu, 0.35).setY(ct + 0.85), t: P.clone().setY(ct + 0.05), fov: 36 },
                { p: P.clone().addScaledVector(nn, 0.8).addScaledVector(uu, -0.2).setY(ct + 0.42), t: P.clone().addScaledVector(nn, -0.1).setY(ct + 0.12), fov: 34 }) });
    }
    // 4. панорама вверх: от варочной к верхним шкафам и подсветке
    {
      const m = modAt('cooktop') || { w: main, a: mid }, w = m.w;
      const off = w === main && isl ? (narrow ? behind : Math.min(c.D + 1.1, iNear - 0.3)) : c.D + 1.1;
      const yUp = c.uppers ? c.UB + c.UH * 0.55 : ct + 0.9;
      shots.push({ id: 'tilt', title: 'Панорама вверх · верхние шкафы', note: 'Камера поднимает взгляд от варочной к верхнему ряду, подсветке и вытяжке.',
        at: lin({ p: W(m.a - 250, off, 1.2, w), t: W(m.a, c.D * 0.5, ct, w), fov: 44 }, { p: W(m.a + 150, off - 0.1, 1.4, w), t: W(m.a, 0.25, yUp, w), fov: 44 }) });
    }
    // 5. облёт острова (или угла кухни)
    {
      const C = isl ? isl.getCenter(V()).setY(0) : W(mid, c.D, 0);
      const R = isl ? Math.max(1.9, isl.getSize(V()).length() * 0.75) : 2.4;
      const ty = isl ? ct : 1.15;
      const rot = (v, a) => V(v.x * Math.cos(a) + v.z * Math.sin(a), 0, -v.x * Math.sin(a) + v.z * Math.cos(a));
      shots.push({ id: 'orbit', title: isl ? 'Облёт острова' : 'Облёт кухни', note: isl ? 'Камера плавно обходит остров по дуге: барные стулья, столешница, светильники.' : 'Камера плавно идёт по дуге вокруг кухни.',
        at: t => { const e = ease(t), a = THREE.MathUtils.degToRad(-50 + 90 * e); return { p: fix(C.clone().addScaledVector(rot(n, a), R).setY(1.3 + 0.25 * e)), t: C.clone().setY(ty), fov: 46 }; } });
    }
    // 6. финал: кран снизу вверх — герой-кадр
    {
      const A = W(a1 - Lk * 0.12, far, 0.55), B = W(a1 - Lk * 0.28, far, 1.95);
      shots.push({ id: 'hero', title: 'Финал · кран вверх', note: 'Камера от пола поднимается вверх и открывает всю кухню — финальный кадр.',
        at: lin({ p: A, t: W(mid, 0.5, 1.0), fov: 48 }, { p: B, t: W(mid, 0.3, 1.15), fov: 52 }) });
    }
    if (this._furn) { // корпусная мебель: те же движения камеры, свои подписи
      const T = {
        establish: ['Общий план · наезд', 'Медленно подъезжаем из глубины комнаты: мебель в интерьере.'],
        slider: ['Проезд вдоль фасадов', 'Камера едет вдоль изделия: двери, ящики, ручки, открытые полки.'],
        detail: ['Деталь · фасад и фурнитура', 'Камера подъезжает к фасадам: фактура, кромки, ручки.'],
        tilt: ['Панорама вверх', 'Взгляд от ножек и основания до верха изделия.'],
        orbit: ['Облёт', 'Камера плавно идёт по дуге вокруг мебели.'],
        hero: ['Финал · кран вверх', 'Камера от пола поднимается и открывает всё изделие в комнате.'],
      };
      for (const sh of shots) if (T[sh.id]) [sh.title, sh.note] = T[sh.id];
    }
    return shots;
  }

  _applyShot(v) {
    const cam = this.camera;
    cam.position.copy(v.p);
    cam.fov = v.fov;
    cam.updateProjectionMatrix();
    this.controls.target.copy(v.t);
    cam.lookAt(v.t);
  }
  // Поставить камеру в момент t плана (для кадров нейросети)
  shotView(shot, t) { this._applyShot(shot.at(t)); this.dirty = true; }

  // Комната для живого просмотра: стены, окно, солнце через окно
  _liveStage() {
    const st = this._stage(this.evening);
    if (!st) return () => {};
    const sc = this.scene, sun = this.sun, r = this.renderer;
    const saved = { map: FIXED.wall.map, pos: sun.position.clone(), tgt: sun.target.position.clone(), int: sun.intensity, exp: r.toneMappingExposure, lamp: this.lamp.intensity,
      cam: ['left', 'right', 'top', 'bottom', 'far'].reduce((o, k) => ({ ...o, [k]: sun.shadow.camera[k] }), {}) };
    sc.add(st.group);
    FIXED.wall.map = plasterTexture(); FIXED.wall.needsUpdate = true;
    if (st.win && !this.evening) {
      const el = THREE.MathUtils.degToRad(32), az = THREE.MathUtils.degToRad(38), w = st.win;
      const dir = w.out.clone().multiplyScalar(Math.cos(el) * Math.cos(az)).addScaledVector(w.n, Math.cos(el) * Math.sin(az)).add(new THREE.Vector3(0, Math.sin(el), 0)).normalize();
      const { b: rb, H } = st.room, RR = Math.hypot(rb[1] - rb[0], rb[3] - rb[2], H) * 0.6 + 0.5;
      sun.position.copy(w.center).addScaledVector(dir, RR * 2);
      sun.target.position.copy(w.center);
      Object.assign(sun.shadow.camera, { left: -RR, right: RR, top: RR, bottom: -RR, far: RR * 4.5 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.camera.layers.enable(1);
      sun.intensity = 3.2;
    }
    r.toneMappingExposure = this.evening ? 0.95 : 0.9;
    if (this.evening) this.lamp.intensity *= 0.3;
    return () => {
      sc.remove(st.group);
      st.group.traverse(o => o.geometry?.dispose());
      st.dispose.forEach(m => m.dispose());
      FIXED.wall.map = saved.map; FIXED.wall.needsUpdate = true;
      sun.position.copy(saved.pos); sun.target.position.copy(saved.tgt); sun.intensity = saved.int;
      Object.assign(sun.shadow.camera, saved.cam); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.camera.layers.disable(1);
      r.toneMappingExposure = saved.exp; this.lamp.intensity = saved.lamp;
    };
  }

  // Проиграть планы в окне 3D; record — записать видео (MediaRecorder), вернуть Blob
  async playAnimatic(shots, { record = false, w = 1280, h = 720, dur = 10, onProgress, signal } = {}) {
    const r = this.renderer, cam = this.camera;
    const saved = { pr: r.getPixelRatio(), fov: cam.fov, pos: cam.position.clone(), tgt: this.controls.target.clone(), vis: [this.dims.visible, this.sock.visible, this.hl.visible] };
    let rec = null;
    const chunks = [];
    if (record) {
      const mimeType = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported?.(t));
      if (!mimeType || !r.domElement.captureStream) throw new Error('norecord');
      rec = new MediaRecorder(r.domElement.captureStream(30), { mimeType, videoBitsPerSecond: 10e6 });
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    }
    this.rendering = true;
    this.dims.visible = this.sock.visible = this.hl.visible = false;
    const unstage = this._liveStage();
    r.setPixelRatio(1);
    r.setSize(w, h, false);
    cam.aspect = w / h;
    try {
      this._applyShot(shots[0].at(0));
      r.render(this.scene, cam);
      rec?.start(500);
      const T = shots.length * dur * 1000, t0 = performance.now();
      await new Promise((res, rej) => {
        const step = () => {
          if (signal?.aborted) return rej(new DOMException('Отменено', 'AbortError'));
          const el = Math.min(T, performance.now() - t0);
          const i = Math.min(shots.length - 1, Math.floor(el / (dur * 1000))), lt = Math.min(1, (el - i * dur * 1000) / (dur * 1000));
          this._applyShot(shots[i].at(lt));
          r.render(this.scene, cam);
          onProgress?.(i, el / T);
          if (el >= T) return res();
          requestAnimationFrame(step);
        };
        step();
      });
      if (!rec) return null;
      await new Promise(res => { rec.onstop = res; rec.stop(); });
      return new Blob(chunks, { type: rec.mimeType.split(';')[0] });
    } finally {
      if (rec && rec.state !== 'inactive') rec.stop();
      unstage();
      r.setPixelRatio(saved.pr);
      cam.fov = saved.fov;
      cam.position.copy(saved.pos);
      this.controls.target.copy(saved.tgt);
      [this.dims.visible, this.sock.visible, this.hl.visible] = saved.vis;
      this.resize();
      cam.lookAt(saved.tgt);
      this.controls.update();
      this.rendering = false;
      this.dirty = true;
    }
  }

  applyOpen() {
    const t = this.open;
    const e = t * t * (3 - 2 * t);
    for (const d of this.doors) d.pivot.rotation.y = d.sign * e * 1.65;
    for (const d of this.drawers) d.group.position.z = e * d.travel;
    for (const d of this.lifts) {
      if (d.kind === 'lift') { d.pivot.position.y = d.y + e * d.h * 0.92; d.pivot.position.z = d.z + e * 0.03; }
      else if (d.kind === 'down') d.pivot.rotation.x = e * 1.45;
      else if (d.kind === 'shoe') d.pivot.rotation.x = e * 0.55;
      else d.pivot.rotation.x = -e * 1.4;
    }
    for (const d of this.slides || []) d.g.position.x = d.x + e * d.dx;
  }

  _clear() {
    for (const g of [this.root, this.dims, this.sock]) {
      g.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); }
      });
      g.clear();
    }
    this.doors = [];
    this.drawers = [];
    this.lifts = [];
    this.slides = [];
  }

  // Группа, стоящая на стене в точке a (мм от начала стены); локально: x — вдоль стены, z — от стены в комнату
  _place(wall, a) {
    const g = new THREE.Group();
    const [sx, sz] = wall.start.map(mm), [dx, dz] = wall.dir, [nx, nz] = wall.n;
    g.position.set(sx + dx * mm(a), 0, sz + dz * mm(a));
    const th = Math.atan2(nx, nz);
    g.rotation.y = th;
    g.userData.s = Math.round(Math.cos(th) * dx - Math.sin(th) * dz) || 1;
    this.root.add(g);
    return g;
  }

  _worldAt(wall, a, nOff, y) {
    const [sx, sz] = wall.start.map(mm), [dx, dz] = wall.dir, [nx, nz] = wall.n;
    return new THREE.Vector3(sx + dx * mm(a) + nx * nOff, y, sz + dz * mm(a) + nz * nOff);
  }

  build(s) {
    this._clear();
    if (s.product === 'furniture') return this._buildFurn(s);
    this._furn = false; this._dsKind = null;
    const d = s.dims, f = s.finish;
    const top = find(TOPS, f.topMat);
    const fin = FINISHES[f.facadeFinish] || FINISHES.matte;
    const H = heights(d, top.thickness);
    const lift = find(LIFTS, s.hw.lift);
    const dg = s.design;
    const hType = find(HANDLES, s.hw.handle);
    const facadeM = decorMat(f.facadeDecor, { rough: fin.rough });
    const bodyM = decorMat(f.bodyDecor);
    FIXED.wall.color.set(find(WALL_COLORS, dg.wall).hex);
    this.floor.material.map = floorTexture(dg.floor);
    this.floor.material.needsUpdate = true;
    const c = {
      P: mm(d.plinth), LH: mm(d.lowerH), D: mm(d.depth), T: mm(top.thickness),
      UB: mm(H.upperBottom), UH: mm(H.upperH), MH: mm(H.mezzH), TOP: mm(H.top), UD: mm(d.upperD), AH: mm(d.apron),
      uppers: d.uppers, handle: s.hw.handle,
      style: f.facadeStyle, glass: f.glassUppers, rough: fin.rough, decor: f.facadeDecor,
      lift: lift.kind, metalBox: find(RUNNERS, s.hw.runner).box,
      handleType: hType.push || hType.perMeter ? 'none' : hType.id,
      hLen: (hType.sizes.length ? s.hw.handleSize : 128) / 1000, hOrient: s.hw.handleOrient,
      decorUp: dg.twoTone ? dg.upperDecor : f.facadeDecor,
      light: find(LIGHTS, dg.light), cornice: dg.cornice,
      toCeiling: d.uppers && d.upperMode !== 'standard', ceiling: mm(d.ceiling),
      rLow: mm(dg.radiusLower || 0), rUp: mm(dg.radiusUpper || 0), accentDecor: dg.accentDecor, decorItems: dg.decorItems,
      tech: s.tech, counter: mm(H.counter),
      M: {
        body: bodyM,
        facade: facadeM,
        facadeUp: dg.twoTone ? decorMat(dg.upperDecor, { rough: fin.rough }) : facadeM,
        top: decorMat(f.topDecor, { rough: 0.45, rot: true }),
        apron: f.apron === 'glass' ? FIXED.apronGlass : f.apron === 'panel' ? decorMat(f.topDecor, { rough: 0.45 }) : find(APRONS, f.apron).pattern ? apronMat(find(APRONS, f.apron).pattern) : null,
        ...FIXED,
        plinth: { dark: FIXED.plinth, facade: facadeM, body: bodyM, alu: FIXED.steel }[dg.plinth] || FIXED.plinth,
        handle: handleMat(s.hw.handleFinish),
      },
    };
    let lightsLeft = 8; // точечных источников подсветки не больше 8 — бережём телефоны
    const upperTop = c.TOP;
    const walls = geometry(s);
    this._walls = walls; this._c = c; this._islandBox = null;

    for (const w of walls) {
      // стена комнаты
      const wh = Math.max(c.ceiling, upperTop);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(mm(w.length) + 0.002, wh), c.M.wall);
      plane.position.copy(this._worldAt(w, w.length / 2, -0.001, wh / 2));
      plane.rotation.y = Math.atan2(w.n[0], w.n[1]);
      plane.receiveShadow = true;
      this.root.add(plane);
      const mg = this._place(w, w.length / 2);
      mg.add(box(mm(w.length), 0.045, 0.03, FIXED.molding, 0, wh - 0.0225, 0.015));

      for (const m of w.mods) {
        // одиночная дверь открывается от ближайшего края — так же, как на чертеже
        const auto = m.offset + m.w / 2 < w.offset0 + w.used / 2 ? 'start' : 'end';
        c.outer = auto; // радиусные полки скругляются наружу
        c.hingeAt = hingeSide(w.key, m, auto);
        this._module(c, w, m);
      }
      // верхний ряд, собранный вручную
      if (c.uppers && w.ups) for (const u of w.ups) {
        if (u.type === 'gap') continue;
        const auto = u.offset + u.w / 2 < w.offset0 + w.upUsed / 2 ? 'start' : 'end';
        c.hingeAt = hingeSide(w.key, u, auto);
        const um = upperAsModule(u);
        let cc = c;
        if (u.accent) { const am = decorMat(c.accentDecor, { rough: c.rough }); cc = { ...c, decor: c.accentDecor, decorUp: c.accentDecor, M: { ...c.M, facade: am, facadeUp: am } }; }
        const g = this._place(w, u.offset + u.w / 2);
        g.userData.pick = { wall: w.key, id: u.id, row: 'up' };
        this._upper(g, cc, mm(u.w), um);
      }

      // подсветка рабочей зоны: светящаяся лента + несколько точечных источников
      if (c.uppers && c.light.price && w.mods.length && lightsLeft > 0) {
        const n = Math.max(1, Math.min(lightsLeft, Math.round(w.used / 1100)));
        for (let i = 0; i < n; i++) {
          const pl = new THREE.PointLight(c.light.color, 0.9, 1.5, 2);
          pl.userData.base = 0.9;
          pl.position.copy(this._worldAt(w, w.offset0 + (w.used * (i + 0.5)) / n, c.UD * 0.6, c.UB - 0.08));
          this.root.add(pl);
        }
        lightsLeft -= n;
      }

      const rem = w.usable - w.used;
      if (rem > 0 && rem < 300) this._filler(c, w, w.offset0 + w.used, rem);
      if (w.key !== 'A' && c.uppers && c.D > c.UD) {
        const g = this._place(w, (d.upperD + d.depth) / 2);
        g.add(box(c.D - c.UD, c.UH + c.MH, c.UD, c.M.body, 0, c.UB + (c.UH + c.MH) / 2, c.UD / 2));
      }

      // размеры
      const yTop = (c.uppers ? upperTop : c.P + c.LH + c.T) + 0.14;
      const lw = label(`${w.key} · ${w.length} мм`, true);
      lw.position.copy(this._worldAt(w, w.length / 2, c.uppers ? c.UD + 0.05 : c.D * 0.5, yTop));
      this.dims.add(lw);
      for (const m of w.mods) {
        const l = label(String(m.w));
        l.position.copy(this._worldAt(w, m.offset + m.w / 2, c.D + 0.09, c.P + c.LH + c.T + 0.05));
        this.dims.add(l);
      }
    }
    if (c.decorItems) for (const w of walls) this._counterDecor(c, w);
    for (const e of s.design.endPanels ? runEnds(s) : []) this._endPanel(c, e);
    this._islandGroup = null;
    if (s.island.on) { this._island(c, s); this._islandBox = new THREE.Box3().setFromObject(this._islandGroup); }
    this._sockets(s, walls, c);
    { // общий свет для режима «Вечер» — над центром кухни
      const bb = new THREE.Box3().setFromObject(this.root), ctr = bb.getCenter(new THREE.Vector3());
      this.lamp.position.set(ctr.x, c.ceiling - 0.25, ctr.z + 0.6);
    }
    if (this.evening) this.setMood(true);
    if (this.hlId) this.highlight(this.hlId);
    const cl = label(`Потолок ${d.ceiling} мм`);
    cl.position.copy(this._worldAt(walls[0], walls[0].length / 2, 0.25, c.ceiling - 0.12));
    this.dims.add(cl);
    const hl = label(`${H.counter} мм`);
    hl.position.copy(this._worldAt(walls[0], walls[0].length + 120, 0.3, c.P + c.LH + c.T));
    this.dims.add(hl);

    this.applyOpen();
    const I = s.island;
    const key = `${s.layout}|${s.lengths.A}|${s.lengths.B}|${s.lengths.C}|${I.on ? `${I.length}|${I.gap}|${I.depth}|${I.shift}` : ''}`;
    if (key !== this.fitKey) { this.fitKey = key; this.layout = s.layout; this.fit(); }
    this.dirty = true;
  }

  _aim(view = 'persp', k = 0.8) {
    const b = new THREE.Box3();
    this.root.traverse(o => { if (o.isMesh && !o.userData.noFit) b.expandByObject(o); });
    if (b.isEmpty()) return null;
    const sphere = b.getBoundingSphere(new THREE.Sphere());
    const ctr = sphere.center.clone();
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const dist = (sphere.radius / Math.sin(Math.min(vFov, hFov) / 2)) * k * (this._dsKind === 'door' ? 1.3 : 1);
    const dirs = {
      persp: { straight: [0.45, 0.42, 1], L: [0.62, 0.5, 1], U: [0.08, 0.8, 1] }[this.layout] || [0.6, 0.5, 1],
      front: [0, 0.16, 1],
      top: [0.001, 1, 0.18],
    };
    const dir = new THREE.Vector3(...(dirs[view] || dirs.persp)).normalize();
    ctr.y *= view === 'top' ? 0.5 : this._furn ? 0.97 : 0.8;
    this.camera.position.copy(ctr).addScaledVector(dir, dist);
    this.camera.lookAt(ctr);
    return { ctr, dist };
  }

  fit() {
    const a = this._aim('persp');
    if (!a) return;
    const { ctr, dist } = a;
    this.controls.target.copy(ctr);
    this.controls.maxDistance = dist * 2;
    this.sun.position.set(ctr.x + 1.2, 6, ctr.z + 4.5); // со стороны комнаты, чтобы стены не закрывали солнце
    this.sun.target.position.copy(ctr);
    this.controls.update();
    this.dirty = true;
  }

  resetView() { this.fit(); }

  _module(c, w, m) {
    if (m.accent) { // акцентный модуль: свой цвет фасадов
      const am = decorMat(c.accentDecor, { rough: c.rough });
      c = { ...c, decor: c.accentDecor, decorUp: c.accentDecor, M: { ...c.M, facade: am, facadeUp: am } };
    }
    if (m.type === 'filler') return this._filler(c, w, m.offset, m.w, !w.ups, m.id);
    const g = this._place(w, m.offset + m.w / 2);
    g.userData.pick = { wall: w.key, id: m.id, row: 'low' };
    const W = mm(m.w);
    if (m.type === 'fridge') return this._fridge(g, c, W);
    if (m.type === 'tall') return this._tall(g, c, W, m);
    if (m.type === 'fridgeIn') return this._fridgeIn(g, c, W);
    if (m.type === 'ovenTall') return this._ovenTall(g, c, W);
    if (m.type === 'radius') { this._radius(g, c, W, false); if (c.uppers && !w.ups) this._radius(g, c, W, true); return; }
    this._lower(g, c, W, m);
    if (c.uppers && !w.ups) this._upper(g, c, W, m);
  }

  // Розетки на стенах и метки с номерами (видны сквозь модули в режиме «Розетки»)
  _sockets(s, walls) {
    for (const x of sockets(s)) {
      const w = walls.find(v => v.key === x.wall);
      if (!w) continue;
      const g = this._place(w, x.at);
      const y = mm(x.y), pw = x.gang === 2 ? 0.152 : 0.082;
      g.add(box(pw, 0.082, 0.009, FIXED.socket, 0, y, 0.0045));
      for (let i = 0; i < x.gang; i++) {
        const h = cyl(0.019, 0.019, 0.004, FIXED.socketHole, -pw / 2 + (pw / x.gang) * (i + 0.5), y, 0.0095);
        h.rotation.x = Math.PI / 2;
        g.add(h);
      }
      const l = label(`⚡ ${x.n} · ${x.y}`, true);
      l.scale.multiplyScalar(0.75);
      l.position.copy(this._worldAt(w, x.at, 0.06, y + 0.08));
      this.sock.add(l);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), FIXED.sockDot);
      dot.renderOrder = 9;
      dot.position.copy(this._worldAt(w, x.at, 0.02, y));
      this.sock.add(dot);
    }
  }

  // Радиусные открытые полки на торце: внешний передний угол скруглён
  _radius(g, c, W, upper) {
    const { P, LH, D, T, M } = c;
    const CD = upper ? c.UD - 0.004 : D - 0.004;
    const os = ((g.userData.s === 1) === (c.outer === 'end')) ? 1 : -1;
    const x0 = -W / 2, x1 = W / 2;
    const outline = (dep) => {
      const R = Math.min(W, dep) - 0.002, sh = new THREE.Shape();
      if (os > 0) { sh.moveTo(x0, 0); sh.lineTo(x1, 0); sh.lineTo(x1, dep - R); sh.absarc(x1 - R, dep - R, R, 0, Math.PI / 2, false); sh.lineTo(x0, dep); }
      else { sh.moveTo(x1, 0); sh.lineTo(x1, dep); sh.lineTo(x0 + R, dep); sh.absarc(x0 + R, dep - R, R, Math.PI / 2, Math.PI, false); sh.lineTo(x0, 0); }
      sh.closePath();
      return sh;
    };
    // горизонтальная плита по контуру: после поворота контур лежит в плоскости XZ, z — от стены
    const slab = (shape, t, y, mat) => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 24 });
      geo.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y + t;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    };
    const inner = -os * (W / 2 - PT / 2);
    if (!upper) {
      const sh = outline(CD);
      g.add(box(W * 0.6, P, CD * 0.5, M.plinth, -os * W * 0.2, P / 2, CD * 0.25));
      g.add(box(PT, LH, CD, M.body, inner, P + LH / 2, CD / 2));
      g.add(box(W, LH, 0.004, M.body, 0, P + LH / 2, 0.002));
      for (const k of [0, 1 / 3, 2 / 3]) slab(sh, PT, P + LH * k, M.facade);
      slab(outline(D + 0.02), T, P + LH, M.top);
    } else {
      const h = c.UH, sh = outline(CD);
      g.add(box(PT, h, CD, M.body, inner, c.UB + h / 2, CD / 2));
      g.add(box(W, h, 0.004, M.body, 0, c.UB + h / 2, 0.002));
      for (const k of [0, 1 / 3, 2 / 3]) slab(sh, PT, c.UB + h * k, M.facadeUp);
      slab(sh, PT, c.UB + h - PT, M.facadeUp);
    }
  }

  // Пенал с духовым шкафом и СВЧ на уровне глаз
  _ovenTall(g, c, W) {
    const { P, D, M } = c;
    const CD = D - FT, TH = c.TOP - P;
    g.add(box(W, P, CD - 0.06, M.plinth, 0, P / 2, (CD - 0.06) / 2));
    this._carcass(g, W, TH, CD, P, M.body, 0);
    this._drawer(g, c, -W / 2, W, P, 0.35, CD);
    this._drawer(g, c, -W / 2, W, P + 0.35, 0.35, CD);
    this._oven(g, W, P + 0.7, 0.595, CD);
    this._micro(g, W, P + 1.3, 0.38, CD);
    if (TH - 1.68 > 0.15) this._doors(g, c, -W / 2, W, P + 1.68, TH - 1.68, CD, true, false, false, false, c.hingeAt);
    this._cornice(g, c, W, D);
  }

  // Духовой шкаф: чёрное стекло, окно, ручка, панель управления
  _oven(g, W, y, h, z) {
    const M = FIXED;
    g.add(box(W - 2 * GAP, h - 2 * GAP, FT, M.glass, 0, y + h / 2, z + FT / 2));
    g.add(box(W - 0.12, h * 0.52, 0.002, M.ovenWin, 0, y + h * 0.42, z + FT + 0.001));
    const bar = cyl(0.009, 0.009, W * 0.72, M.steel, 0, y + h - 0.085, z + FT + 0.03);
    bar.rotation.z = Math.PI / 2;
    g.add(bar);
    for (const k of [-1, 1]) g.add(box(0.012, 0.012, 0.03, M.steel, k * W * 0.34, y + h - 0.085, z + FT + 0.015));
    g.add(box(W - 0.06, 0.05, 0.002, M.steelDark, 0, y + h - 0.03, z + FT + 0.001));
    for (const k of [-0.32, 0.32]) {
      const kn = cyl(0.016, 0.016, 0.02, M.steel, k * W, y + h - 0.03, z + FT + 0.01, 16);
      kn.rotation.x = Math.PI / 2;
      g.add(kn);
    }
  }
  _micro(g, W, y, h, z) {
    const M = FIXED;
    g.add(box(W - 2 * GAP, h - 2 * GAP, FT, M.glass, 0, y + h / 2, z + FT / 2));
    g.add(box(W * 0.62, h * 0.6, 0.002, M.ovenWin, -W * 0.1, y + h / 2, z + FT + 0.001));
    g.add(box(0.05, h * 0.6, 0.002, M.steelDark, W * 0.33, y + h / 2, z + FT + 0.001));
  }

  _carcass(g, W, h, dp, y0, mat, shelves = 0) {
    g.add(box(PT, h, dp, mat, -W / 2 + PT / 2, y0 + h / 2, dp / 2));
    g.add(box(PT, h, dp, mat, W / 2 - PT / 2, y0 + h / 2, dp / 2));
    g.add(box(W - 2 * PT, PT, dp, mat, 0, y0 + PT / 2, dp / 2));
    g.add(box(W - 2 * PT, PT, dp, mat, 0, y0 + h - PT / 2, dp / 2));
    g.add(box(W - 2 * PT, h - 2 * PT, 0.004, mat, 0, y0 + h / 2, 0.002));
    for (let i = 1; i <= shelves; i++) {
      g.add(box(W - 2 * PT, PT, dp - 0.03, mat, 0, y0 + (h * i) / (shelves + 1), (dp - 0.03) / 2));
    }
  }

  // Область вдоль стены [a0, a0+len] (от левого края модуля) → локальная x левого края
  _region(g, W, a0, len) {
    const s = g.userData.s;
    return s === 1 ? -W / 2 + a0 : W / 2 - a0 - len;
  }

  _lower(g, c, W, m) {
    const { P, LH, D, T, M } = c;
    const CD = D - FT;
    g.add(box(W, P, CD - 0.06, M.plinth, 0, P / 2, (CD - 0.06) / 2));
    this._carcass(g, W, LH, CD, P, M.body, ['doors', 'open', 'corner'].includes(m.type) ? shelvesOf(m) : 0);
    const nD = doorsOf(m);

    let fh = LH;
    if (c.handle === 'gola' && m.type !== 'open') {
      g.add(box(W, 0.035, 0.02, M.handle, 0, P + LH - 0.0175, CD - 0.01));
      fh -= 0.035;
    }
    switch (m.type) {
      case 'doors':
      case 'sink':
        this._doors(g, c, -W / 2, W, P, fh, CD, nD, false, false, false, c.hingeAt);
        break;
      case 'wine': {
        const n = Math.max(1, Math.floor((W - 0.06) / 0.09));
        for (let r = 0; r < 4; r++) for (let k = 0; k < n; k++) {
          const b = cyl(0.036, 0.036, 0.2, FIXED.bottle, -W / 2 + 0.06 + k * 0.09, P + 0.08 + (r * (fh - 0.12)) / 4, CD / 2, 12);
          b.rotation.x = Math.PI / 2;
          g.add(b);
        }
        this._doors(g, c, -W / 2, W, P, fh, CD, true, false, true, false, c.hingeAt);
        break;
      }
      case 'drawers': {
        let y = P;
        for (const [kind, k] of drawerPlan(m)) {
          if (kind === 'door') this._doors(g, c, -W / 2, W, y, fh * k, CD, nD, false, false, false, c.hingeAt);
          else this._drawer(g, c, -W / 2, W, y, fh * k, CD);
          y += fh * k;
        }
        break;
      }
      case 'cooktop': {
        if (c.tech.ovenUnder) {
          const ov = Math.min(0.595, fh - 0.1);
          this._drawer(g, c, -W / 2, W, P, fh - ov, CD);
          this._oven(g, W, P + fh - ov, ov, CD);
        } else {
          let y = P;
          for (const k of [0.375, 0.375, 0.25]) { this._drawer(g, c, -W / 2, W, y, fh * k, CD); y += fh * k; }
        }
        break;
      }
      case 'washer':
      case 'dishwasher':
        this._front(g, c, W - 2 * GAP, fh - 2 * GAP, 0, P + fh / 2, CD + FT / 2);
        this._handleOn(g, c, { x0: -W / 2, x1: W / 2, y0: P, y1: P + fh }, CD, 'center', false);
        break;
      case 'corner': {
        const len = W - D;
        const a0 = m.cornerSide === 'start' ? D : 0;
        this._doors(g, c, this._region(g, W, a0, len), len, P, fh, CD, true, false, false, false, m.cornerSide === 'start' ? 'end' : 'start');
        break;
      }
    }

    const TD = D + 0.02;
    g.add(box(W, T, TD, M.top, 0, P + LH + T / 2, TD / 2));
    const ct = P + LH + T;
    if (m.type === 'sink') {
      const sw = Math.min(W - 0.16, 0.62), sd = 0.44;
      g.add(box(sw, 0.004, sd, M.steel, 0, ct + 0.002, TD / 2 + 0.02));
      g.add(box(sw - 0.05, 0.002, sd - 0.05, FIXED.basin, 0, ct + 0.0045, TD / 2 + 0.02));
      g.add(cyl(0.022, 0.022, 0.003, M.steelDark, 0, ct + 0.006, TD / 2 + 0.05, 16));
      const tap = cyl(0.016, 0.02, 0.3, M.steel, 0, ct + 0.15, 0.07, 20);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 12, 28, Math.PI), M.steel);
      arc.rotation.y = -Math.PI / 2;
      arc.position.set(0, ct + 0.3, 0.07 + 0.09);
      arc.castShadow = true;
      const nose = cyl(0.012, 0.012, 0.07, M.steel, 0, ct + 0.265, 0.07 + 0.18, 12);
      const lever = box(0.012, 0.012, 0.08, M.steel, 0, ct + 0.2, 0.07 - 0.03);
      lever.rotation.x = -0.5;
      g.add(tap, arc, nose, lever);
    }
    if (m.type === 'cooktop') {
      const hw = Math.min(W - 0.04, 0.58), gas = c.tech.cooktop === 'gas';
      g.add(box(hw, 0.006, 0.51, gas ? M.steel : M.glass, 0, ct + 0.003, TD / 2));
      for (const [x, z, r] of [[-0.14, -0.11, 0.08], [0.14, -0.11, 0.065], [-0.14, 0.11, 0.065], [0.14, 0.11, 0.09]]) {
        const xx = (x * hw) / 0.58, zz = TD / 2 + z;
        if (gas) {
          g.add(cyl(r * 0.55, r * 0.6, 0.02, FIXED.burner, xx, ct + 0.016, zz, 24));
          g.add(cyl(r * 0.3, r * 0.3, 0.008, FIXED.grate, xx, ct + 0.03, zz, 20));
          g.add(box(r * 2.4, 0.012, 0.012, FIXED.grate, xx, ct + 0.034, zz));
          g.add(box(0.012, 0.012, r * 2.4, FIXED.grate, xx, ct + 0.034, zz));
        } else {
          const b = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, 0.0025, 6, 40), FIXED.zone);
          b.rotation.x = Math.PI / 2;
          b.position.set(xx, ct + 0.0065, zz);
          g.add(b);
        }
      }
      if (!gas) g.add(box(0.12, 0.001, 0.03, FIXED.zone, 0, ct + 0.0065, TD / 2 + 0.22));
    }
    if (M.apron) g.add(box(W, c.AH, 0.006, M.apron, 0, ct + c.AH / 2, 0.003));
  }

  _upper(g, c, W, m) {
    const { UB, UH, MH, UD, M } = c;
    const UCD = UD - FT;
    let y0 = UB, h = UH;
    const hood = m.type === 'cooktop' ? c.tech.hood : 'none';
    if (hood === 'dome' || hood === 'slanted') return this._hood(g, c, W, hood);
    const variant = m.up || 'auto';
    if (variant === 'none') return;
    if (variant === 'open' && !['cooktop', 'corner'].includes(m.type)) {
      this._openShelves(g, c, W, m);
      if (MH > 0.05) { this._carcass(g, W, MH, UCD, UB + UH, M.body, 0); this._upperFront(g, c, W, UB + UH, MH, UCD, false, false); }
      this._cornice(g, c, W, UD);
      return;
    }
    if (hood === 'built') {
      h = Math.max(0.3, UH * 0.45);
      y0 = UB + UH - h;
      g.add(box(Math.min(W - 0.02, 0.6), 0.03, UCD - 0.02, M.steel, 0, y0 - 0.015, (UCD - 0.02) / 2));
      g.add(box(Math.min(W - 0.02, 0.6), 0.012, 0.05, M.steelDark, 0, y0 - 0.036, UCD - 0.04));
    }
    this._carcass(g, W, h, UCD, y0, M.body, m.utype && Number.isInteger(m.shelves) ? m.shelves : h > 0.5 ? Math.max(1, Math.round(h / 0.4) - 1) : 0);
    if (m.type === 'corner') {
      const len = W - UD;
      const a0 = m.cornerSide === 'start' ? UD : 0;
      this._doors(g, c, this._region(g, W, a0, len), len, y0, h, UCD, true, true);
    } else {
      this._upperFront(g, c, W, y0, h, UCD, hood === 'none' && (c.glass || variant === 'glass'), hood === 'built' ? true : doorsOf(m));
      if (hood === 'none' && (c.glass || variant === 'glass') && c.decorItems) this._dishes(g, W, y0, h, UCD);
    }
    if (MH > 0.05) {
      this._carcass(g, W, MH, UCD, UB + UH, M.body, 0);
      this._upperFront(g, c, W, UB + UH, MH, UCD, false, doorsOf(m));
    }
    if (c.light.price && hood === 'none') {
      const strip = box(W - 0.04, 0.006, 0.014, glowMat(c.light.color), 0, UB - 0.003, UCD - 0.045);
      strip.castShadow = false;
      g.add(strip);
    }
    this._cornice(g, c, W, UD);
  }

  // Открытые полки вместо верхнего шкафа: доски на скрытом крепеже + посуда и растения
  _openShelves(g, c, W, m) {
    const { UB, UH, M } = c;
    const dp = Math.min(0.28, c.UD - 0.02), th = 0.032;
    const n = openShelfN(m);
    const ys = n === 3 ? [UB + 0.12, UB + UH * 0.45, UB + UH * 0.8] : Array.from({ length: n }, (_, i) => UB + 0.12 + (i * (UH * 0.8 - 0.12)) / Math.max(1, n - 1));
    for (const y of ys) g.add(box(W - 0.02, th, dp, M.body, 0, y, dp / 2));
    if (c.light.price) {
      const strip = box(W - 0.06, 0.006, 0.012, glowMat(c.light.color), 0, ys[0] - th / 2 - 0.003, dp - 0.03);
      strip.castShadow = false;
      g.add(strip);
    }
    if (!c.decorItems) return;
    const r = rng(hash(String(m.offset) + m.w));
    ys.forEach((y, i) => {
      const top = y + th / 2;
      let x = -W / 2 + 0.06;
      while (x < W / 2 - 0.08) {
        const k = r();
        if (k < 0.35) { // стопка тарелок
          for (let j = 0; j < 4; j++) { const p = pcyl(0.1, 0.012, PROPS.plate, x + 0.1, top + 0.006 + j * 0.013, dp * 0.5); g.add(p); }
          x += 0.24;
        } else if (k < 0.6) { // банки
          for (let j = 0; j < 3; j++) g.add(pcyl(0.035, 0.12 + j * 0.02, PROPS.jar, x + 0.04 + j * 0.08, top + 0.06 + j * 0.01, dp * 0.5));
          x += 0.26;
        } else if (k < 0.8 && i > 0) { // растение
          g.add(pcyl(0.055, 0.1, PROPS.pot, x + 0.06, top + 0.05, dp * 0.5));
          const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), PROPS.leaf);
          leaf.scale.set(1, 0.85, 1); leaf.position.set(x + 0.06, top + 0.17, dp * 0.5); leaf.castShadow = true;
          g.add(leaf);
          x += 0.18;
        } else { // книги / доски
          for (let j = 0; j < 5; j++) g.add(box(0.025, 0.2 + (j % 3) * 0.02, 0.16, PROPS.books[j % PROPS.books.length], x + j * 0.027, top + 0.1 + (j % 3) * 0.01, dp * 0.55));
          x += 0.2;
        }
        x += 0.04;
      }
    });
  }

  // Посуда за стеклом витрины
  _dishes(g, W, y0, h, depth) {
    const n = h > 0.5 ? Math.max(1, Math.round(h / 0.4) - 1) : 0;
    for (let i = 0; i <= n; i++) {
      const top = y0 + PT + (i * (h - 2 * PT)) / (n + 1);
      for (let x = -W / 2 + 0.1; x < W / 2 - 0.08; x += 0.14) {
        const cup = pcyl(0.04, 0.09, PROPS.plate, x, top + 0.045, depth * 0.5);
        g.add(cup);
      }
    }
  }

  // Декор на столешнице, как на съёмке у дизайнера: слева — доски, масло и баночки,
  // справа — ваза с ветками, чаша с лимонами, книги со свечой
  _counterDecor(c, w) {
    const mods = w.mods.filter(m => ['doors', 'drawers', 'open'].includes(m.type) && m.w >= 300);
    if (!mods.length) return;
    const ct = c.P + c.LH + c.T, D = c.D;
    const m1 = mods[0], m2 = mods[mods.length - 1];
    const one = m1 === m2;
    {
      const g = this._place(w, m1.offset + m1.w / 2), x = one ? -m1.w / 2000 + 0.2 : -0.04;
      const b1 = box(0.27, 0.42, 0.018, DECO.oak, x, ct + 0.205, 0.045);
      b1.rotation.x = -0.1;
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 16), DECO.walnut);
      hole.rotation.x = Math.PI / 2 - 0.1; hole.position.set(x, ct + 0.385, 0.062);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 40), DECO.walnut);
      b2.rotation.x = Math.PI / 2 - 0.16; b2.position.set(x + 0.1, ct + 0.152, 0.075);
      g.add(b1, hole, b2);
      g.add(lathe([[0, 0], [0.032, 0], [0.032, 0.17], [0.012, 0.21], [0.011, 0.25], [0, 0.25]], DECO.bottle, x + 0.27, ct, 0.11));
      g.add(cyl(0.012, 0.012, 0.02, DECO.oak, x + 0.27, ct + 0.258, 0.11, 12));
      for (const [dx, hh, rr, mat] of [[0.37, 0.14, 0.05, DECO.ceramic], [0.47, 0.1, 0.042, DECO.clay], [0.43, 0.07, 0.035, DECO.ceramicDark]]) {
        g.add(lathe([[0, 0], [rr * 0.9, 0], [rr, hh * 0.15], [rr, hh * 0.92], [rr * 0.78, hh], [0, hh]], mat, x + dx, ct, dx === 0.43 ? 0.2 : 0.1));
      }
      shadowy(g);
    }
    {
      const g = this._place(w, m2.offset + m2.w / 2), x = one ? m2.w / 2000 - 0.3 : 0.02;
      g.add(vaseWithBranches(x - 0.12, ct, 0.14, hash(w.key)));
      // чаша с лимонами
      g.add(lathe([[0, 0.004], [0.05, 0], [0.11, 0.03], [0.14, 0.075], [0.135, 0.078], [0.105, 0.035], [0.05, 0.012], [0, 0.014]], DECO.ceramic, x + 0.16, ct, Math.min(0.3, D - 0.2)));
      const r = rng(5);
      for (let i = 0; i < 5; i++) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), DECO.lemon);
        l.scale.set(1, 0.85, 1.25);
        const a = i * 1.3 + r();
        l.position.set(x + 0.16 + Math.cos(a) * (i ? 0.055 : 0), ct + (i ? 0.045 : 0.075), Math.min(0.3, D - 0.2) + Math.sin(a) * (i ? 0.055 : 0));
        l.rotation.y = r() * 3;
        g.add(l);
      }
      // книги и свеча
      if (!one || m2.w >= 900) {
        const bx = x - 0.34;
        DECO.books.forEach((m, i) => {
          const bk = box(0.24 - i * 0.02, 0.028 - i * 0.004, 0.17 - i * 0.01, m, bx, ct + 0.014 + i * 0.027, 0.16);
          bk.rotation.y = (i - 1) * 0.08;
          g.add(bk);
        });
        g.add(cyl(0.03, 0.03, 0.07, DECO.ceramic, bx + 0.03, ct + 0.075 + 0.035, 0.16, 20));
      }
      shadowy(g);
    }
  }

  // Режим «Вечер»: тёплый свет, подсветка ярче, без дневного неба
  setMood(evening) {
    this.evening = evening;
    const sc = this.scene;
    sc.background.set(evening ? '#1c1f1d' : '#e8ebe5');
    sc.environment = evening ? null : this.envDay;
    this.hemi.intensity = evening ? 0.22 : 0.55;
    this.hemi.color.set(evening ? '#ffcf99' : '#fffaf3');
    this.sun.intensity = evening ? 0.05 : 1.9;
    this.lamp.intensity = evening ? 2.4 : 0;
    this.root.traverse(o => {
      if (o.isPointLight && o.userData.base !== undefined) o.intensity = o.userData.base * (evening ? 4 : 1);
    });
    for (const m of glowMats.values()) m.emissiveIntensity = evening ? 4.5 : 2.2;
    this.renderer.toneMappingExposure = evening ? 1.25 : 1.05;
    this.dirty = true;
  }

  // Каминная вытяжка над плитой: купольная или наклонная, короб до потолка
  _hood(g, c, W, kind) {
    const M = FIXED;
    const yb = c.counter + 0.68, top = Math.max(c.ceiling, c.TOP);
    const hw = Math.min(W - 0.04, 0.6);
    if (kind === 'dome') {
      const kg = new THREE.CylinderGeometry(0.17, 0.42, 0.2, 4, 1);
      kg.rotateY(Math.PI / 4);
      const k = new THREE.Mesh(kg, M.hood);
      k.scale.set(hw / 0.594, 1, 0.5 / 0.594);
      k.position.set(0, yb + 0.1, 0.25);
      k.castShadow = true;
      g.add(k);
      g.add(box(hw, 0.05, 0.5, M.hood, 0, yb + 0.025, 0.25));
      g.add(box(0.26, top - yb - 0.2, 0.24, M.hood, 0, (top + yb + 0.2) / 2, 0.13));
    } else {
      const p = box(hw, 0.36, 0.012, M.glass, 0, yb + 0.25, 0.3);
      p.rotation.x = -0.75;
      g.add(p);
      g.add(box(hw, 0.36, 0.2, M.hood, 0, yb + 0.33, 0.1));
      g.add(box(0.26, top - yb - 0.5, 0.22, M.hood, 0, (top + yb + 0.5) / 2, 0.12));
    }
  }

  // Верхняя планка / карниз
  _cornice(g, c, W, depth) {
    if (c.cornice === 'none' || !c.uppers) return;
    const M = c.M.facadeUp, h = 0.06, top = c.TOP;
    const y = c.toCeiling ? top - h / 2 : top + h / 2;
    g.add(box(W, h, depth + 0.02, M, 0, y, (depth + 0.02) / 2));
    if (c.cornice === 'crown') {
      g.add(box(W, 0.025, depth + 0.045, M, 0, y + h / 2 - 0.0125, (depth + 0.045) / 2));
      g.add(box(W, 0.012, depth + 0.03, M, 0, y - h / 2 + 0.006, (depth + 0.03) / 2));
    }
  }

  // Декоративная боковина на открытом торце гарнитура
  _endPanel(c, e) {
    const g = this._place(e.wall, e.at + e.dir * 9);
    const last = e.dir > 0 ? e.wall.mods[e.wall.mods.length - 1] : e.wall.mods[0];
    const tallEnd = last && ['tall', 'fridgeIn'].includes(last.type);
    const { P, LH, T, D, M } = c;
    if (last?.type === 'fridge') return;
    if (tallEnd) { g.add(box(0.018, c.TOP, D + 0.005, M.facade, 0, c.TOP / 2, (D + 0.005) / 2)); return; }
    g.add(box(0.018, P + LH + T, D + 0.02, M.facade, 0, (P + LH + T) / 2, (D + 0.02) / 2));
    if (c.uppers) g.add(box(0.018, c.UH + c.MH, c.UD + 0.003, M.facadeUp, 0, c.UB + (c.UH + c.MH) / 2, (c.UD + 0.003) / 2));
  }

  // Встроенный холодильник в пенале
  _fridgeIn(g, c, W) {
    const { P, D, M } = c;
    const CD = D - FT, TH = c.TOP - P;
    g.add(box(W, P, CD - 0.06, M.plinth, 0, P / 2, (CD - 0.06) / 2));
    this._carcass(g, W, TH, CD, P, M.body, 0);
    g.add(box(W - 0.06, Math.min(1.77, TH) - 0.04, CD - 0.06, M.fridge, 0, P + Math.min(1.77, TH) / 2, (CD - 0.02) / 2));
    this._doors(g, c, -W / 2, W, P, 0.72, CD, true, false, false, false);
    this._doors(g, c, -W / 2, W, P + 0.72, Math.min(1.05, TH - 0.72), CD, true, false, false, false);
    if (TH - 1.77 > 0.2) this._doors(g, c, -W / 2, W, P + 1.77, TH - 1.77, CD, true, true, false, false);
    this._cornice(g, c, W, D);
  }

  // Остров
  _island(c, s) {
    const I = s.island, L = islandLayout(s);
    const ig = new THREE.Group();
    this._islandGroup = ig;
    ig.position.set(mm(L.x), 0, mm(L.zBack));
    ig.rotation.y = Math.PI; // фасады смотрят на основную стену
    this.root.add(ig);
    const isDecor = I.decor === 'same' ? null : I.decor;
    const facade = isDecor ? decorMat(isDecor, { rough: c.rough }) : c.M.facade;
    const ci = { ...c, uppers: false, decor: isDecor || c.decor, M: { ...c.M, facade, apron: null } };
    const len = mm(L.length);
    for (const m of L.mods) {
      const sub = new THREE.Group();
      sub.position.x = mm(m.offset + m.w / 2) - len / 2;
      sub.userData.s = 1;
      ig.add(sub);
      ci.hingeAt = 'start';
      this._lower(sub, ci, mm(m.w), m);
      // островная вытяжка над варочной
      if (m.type === 'cooktop' && c.tech.hood !== 'none') {
        const yb = c.counter + 0.72, zc = mm(L.depth) / 2 - (mm(L.depth) - c.D - 0.02);
        sub.add(box(0.9, 0.07, 0.6, FIXED.hood, 0, yb + 0.035, zc));
        sub.add(box(0.3, c.ceiling - yb - 0.07, 0.3, FIXED.hood, 0, (c.ceiling + yb + 0.07) / 2, zc));
      }
    }
    const { P, LH, T, D } = c;
    const TD = D + 0.02, depth = mm(L.depth), back = depth - TD;
    // столешница со свесом и задняя панель
    if (back > 0.001) ig.add(box(len, T, back, c.M.top, 0, P + LH + T / 2, -back / 2));
    ig.add(box(len, P + LH, 0.018, facade, 0, (P + LH) / 2, -0.009));
    if (I.waterfall) {
      for (const sx of [-1, 1]) ig.add(box(T, P + LH + T, depth, c.M.top, sx * (len / 2 + T / 2), (P + LH + T) / 2, TD - depth / 2));
    } else {
      for (const sx of [-1, 1]) ig.add(box(0.018, P + LH, D - 0.005, facade, sx * (len / 2 + 0.009), (P + LH) / 2, (D - 0.005) / 2));
    }
    // барные стулья
    for (let i = 0; i < L.seats; i++) {
      const x = -len / 2 + ((i + 0.5) * len) / L.seats, z = -back - 0.12;
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.06, 24), FIXED.stool);
      seat.position.set(x, 0.68, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.65, 12), FIXED.stoolLeg);
      pole.position.set(x, 0.33, z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.02, 24), FIXED.stoolLeg);
      base.position.set(x, 0.01, z);
      for (const o of [seat, pole, base]) { o.castShadow = true; ig.add(o); }
    }
    // подвесные светильники
    const pend = find(PENDANTS, I.pendantStyle);
    for (let i = 0; i < I.pendants; i++) {
      const x = -len / 2 + ((i + 0.5) * len) / I.pendants, z = TD - depth / 2, y = Math.min(c.ceiling - 0.3, P + LH + T + 0.8);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, c.ceiling - y, 6), FIXED.cord);
      cord.position.set(x, (c.ceiling + y) / 2, z);
      ig.add(cord);
      const shadeMat = pend.id === 'glass'
        ? new THREE.MeshStandardMaterial({ color: pend.color, roughness: 0.1, transparent: true, opacity: 0.55, emissive: '#ffd8a0', emissiveIntensity: 0.6 })
        : new THREE.MeshStandardMaterial({ color: pend.color, roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide });
      const shade = pend.id === 'glass'
        ? new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), shadeMat)
        : new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.17, 0.2, 28, 1, true), shadeMat);
      shade.position.set(x, y + (pend.id === 'glass' ? 0 : 0.1), z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), glowMat('#ffe2b0'));
      bulb.position.set(x, y + 0.02, z);
      const pl = new THREE.PointLight('#ffd8a0', 1.6, 2.2, 2);
      pl.userData.base = 1.6;
      pl.position.set(x, y - 0.05, z);
      ig.add(shade, bulb, pl);
    }
  }

  // Фасад верхнего шкафа: подъёмник (одна створка) или дверцы
  _upperFront(g, c, W, y0, h, z, glass, single) {
    if (c.lift !== 'none' && h * 1000 <= LIFT_MAX_H) return this._liftDoor(g, c, W, y0, h, z, glass);
    this._doors(g, c, -W / 2, W, y0, h, z, single, true, glass, true, c.hingeAt);
  }

  _liftDoor(g, c, W, y0, h, z, glass) {
    const pivot = new THREE.Group();
    const top = y0 + h;
    pivot.position.set(0, top, z);
    g.add(pivot);
    this._front(pivot, c, W - 2 * GAP, h - 2 * GAP, 0, -h / 2, FT / 2, glass, true);
    this._handleOn(pivot, c, { x0: -W / 2, x1: W / 2, y0: -h, y1: 0 }, 0, 'center', true);
    this.lifts.push({ pivot, kind: c.lift, y: top, z, h });
  }

  _tall(g, c, W, m) {
    const { P, LH, D, UB, UH, MH, M } = c;
    const CD = D - FT, TH = c.TOP - P;
    g.add(box(W, P, CD - 0.06, M.plinth, 0, P / 2, (CD - 0.06) / 2));
    const nD = doorsOf(m);
    this._carcass(g, W, TH, CD, P, M.body, shelvesOf(m));
    this._doors(g, c, -W / 2, W, P, LH, CD, nD, false, false, false, c.hingeAt);
    this._doors(g, c, -W / 2, W, P + LH, UB + UH - P - LH, CD, nD, true, false, false, c.hingeAt);
    if (MH > 0.05) this._doors(g, c, -W / 2, W, UB + UH, MH, CD, nD, true, false, false, c.hingeAt);
    this._cornice(g, c, W, D);
  }

  _fridge(g, c, W) {
    const { D, UB, UH, M } = c;
    const h = Math.min(UB + UH, 1.9), w = W - 0.02, dp = D - 0.03;
    g.add(box(w, h, dp, M.fridge, 0, h / 2, dp / 2));
    g.add(box(w, 0.006, 0.004, FIXED.handle, 0, h * 0.36, dp + 0.001));
    g.add(box(0.02, 0.32, 0.03, M.steel, w / 2 - 0.06, h * 0.36 + 0.26, dp + 0.015));
    g.add(box(0.02, 0.2, 0.03, M.steel, w / 2 - 0.06, h * 0.36 - 0.16, dp + 0.015));
  }

  _filler(c, w, a, len, withUp = true, id = null) {
    const g = this._place(w, a + len / 2);
    if (id) g.userData.pick = { wall: w.key, id, row: 'low' };
    const { P, LH, D, T, M } = c, L = mm(len), CD = D - FT;
    g.add(box(L, P, CD - 0.06, M.plinth, 0, P / 2, (CD - 0.06) / 2));
    g.add(box(L, LH, FT, M.facade, 0, P + LH / 2, CD + FT / 2));
    g.add(box(L, T, D + 0.02, M.top, 0, P + LH + T / 2, (D + 0.02) / 2));
    if (M.apron) g.add(box(L, c.AH, 0.006, M.apron, 0, P + LH + T + c.AH / 2, 0.003));
    if (c.uppers && withUp) g.add(box(L, c.UH + c.MH, FT, M.facadeUp, 0, c.UB + (c.UH + c.MH) / 2, c.UD - FT / 2));
  }

  // hingeAt — для одиночной двери: start/end вдоль стены (как на чертеже)
  _doors(g, c, x0, width, y0, h, z, single = false, upper = false, glass = false, tone = upper, hingeAt = null) {
    const n = typeof single === 'number' ? single : single || width < 0.5 ? 1 : 2;
    const dw = width / n;
    const leftSingle = hingeAt ? (g.userData.s === 1) === (hingeAt === 'start') : true;
    for (let i = 0; i < n; i++) this._door(g, c, x0 + i * dw, dw, y0, h, z, n === 1 ? leftSingle : i === 0, upper, glass, tone);
  }

  // Лицевая панель с учётом фрезеровки: гладкая, рамочная (шейкер), рифлёная или витрина со стеклом
  _front(parent, c, w, h, x, y, z, glass = false, tone = false, up = tone) {
    if (c.fx && c.fx(parent, c, w, h, x, y, z, glass)) return; // особые фасады мебели
    const fm = tone ? c.M.facadeUp : c.M.facade, decor = tone ? c.decorUp : c.decor;
    const rad = up ? c.rUp : c.rLow;
    if (glass) {
      const f = Math.min(0.022, w * 0.1);
      const M = c.M.frame;
      parent.add(box(w, f, FT, M, x, y + h / 2 - f / 2, z));
      parent.add(box(w, f, FT, M, x, y - h / 2 + f / 2, z));
      parent.add(box(f, h - 2 * f, FT, M, x - w / 2 + f / 2, y, z));
      parent.add(box(f, h - 2 * f, FT, M, x + w / 2 - f / 2, y, z));
      const pane = box(w - 2 * f, h - 2 * f, 0.004, c.M.pane, x, y, z);
      pane.castShadow = false;
      parent.add(pane);
      return;
    }
    if (c.style === 'fluted') {
      parent.add(front(w, h, FT, rad, decorMat(decor, { rough: c.rough, flutes: Math.max(4, Math.round(w / 0.024)) }), x, y, z));
      return;
    }
    parent.add(front(w, h, FT, rad, fm, x, y, z));
    if (c.style === 'shaker' && w > 0.14 && h > 0.1) {
      const f = Math.min(0.065, w * 0.16, h * 0.2), t = 0.01, zz = z + FT / 2 + t / 2, M = fm;
      parent.add(box(w, f, t, M, x, y + h / 2 - f / 2, zz));
      parent.add(box(w, f, t, M, x, y - h / 2 + f / 2, zz));
      parent.add(box(f, h - 2 * f, t, M, x - w / 2 + f / 2, y, zz));
      parent.add(box(f, h - 2 * f, t, M, x + w / 2 - f / 2, y, zz));
    }
  }

  _door(g, c, x0, w, y0, h, z, hingeLeft, upper, glass = false, tone = upper) {
    const pivot = new THREE.Group();
    pivot.position.set(hingeLeft ? x0 + GAP : x0 + w - GAP, 0, z);
    g.add(pivot);
    const cx = hingeLeft ? w / 2 - GAP : -w / 2 + GAP;
    this._front(pivot, c, w - 2 * GAP, h - 2 * GAP, cx, y0 + h / 2, FT / 2, glass, tone, upper);
    const r = hingeLeft ? { x0: 0, x1: w - 2 * GAP } : { x0: -w + 2 * GAP, x1: 0 };
    this._handleOn(pivot, c, { ...r, y0, y1: y0 + h }, 0, hingeLeft ? 'right' : 'left', upper);
    this.doors.push({ pivot, sign: hingeLeft ? -1 : 1 });
  }

  _drawer(g, c, x0, w, y0, h, z) {
    const grp = new THREE.Group();
    g.add(grp);
    this._front(grp, c, w - 2 * GAP, h - 2 * GAP, x0 + w / 2, y0 + h / 2, z + FT / 2);
    const tw = w - 0.06, th = Math.max(0.06, h * 0.6), td = Math.min(0.48, z - 0.04);
    const tx = x0 + w / 2, ty = y0 + 0.03, tz = z - td / 2;
    const M = c.metalBox ? FIXED.trayMetal : c.M.body;
    grp.add(box(tw, 0.01, td, M, tx, ty, tz));
    grp.add(box(0.012, th, td, M, tx - tw / 2, ty + th / 2, tz));
    grp.add(box(0.012, th, td, M, tx + tw / 2, ty + th / 2, tz));
    grp.add(box(tw, th, 0.012, M, tx, ty + th / 2, tz - td / 2));
    this._handleOn(grp, c, { x0, x1: x0 + w, y0, y1: y0 + h }, z, 'center', false);
    this.drawers.push({ group: grp, travel: td * 0.85 });
    return { grp, tw, th, td, tx, ty, tz };
  }

  // Ручка на фасаде. r — прямоугольник фасада, side — у какого края ручка (right/left/center),
  // upper — верхний шкаф (ручка у нижнего края)
  _handleOn(parent, c, r, z, side, upper) {
    const type = c.hPos === 'none' ? 'none' : c.handleType;
    const W = r.x1 - r.x0, H = r.y1 - r.y0, M = c.M.handle;
    const zf = z + FT;
    if (c.lock) { // мебельный замок: личинка у края, где открывается фасад
      const lx = side === 'right' ? r.x1 - 0.045 : side === 'left' ? r.x0 + 0.045 : (r.x0 + r.x1) / 2;
      const ly = side === 'center' ? r.y1 - Math.min(0.035, H * 0.2) : Math.min(r.y1 - 0.05, (r.y0 + r.y1) / 2 + Math.min(0.25, H * 0.2));
      const lk = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16), M);
      lk.rotation.x = Math.PI / 2;
      lk.position.set(side === 'center' ? lx + (type === 'none' ? 0 : Math.min(0.12, W * 0.3)) : lx, ly, zf + 0.003);
      parent.add(lk);
    }
    if (type === 'none' || type === 'gola') return;
    let orient = side === 'center' || type === 'edge' || type === 'knob' ? 'h' : c.hOrient;
    if (type === 'shell' && side === 'center') orient = 'h';
    if (c.hOrientForce && type !== 'knob' && type !== 'edge') orient = c.hOrientForce;
    let len = orient === 'h' ? Math.min(c.hLen, W - 0.08) : Math.min(c.hLen, H - 0.12);
    if (len < 0.04) { orient = 'h'; len = Math.min(c.hLen, W - 0.06); }
    let cx, cy;
    if (orient === 'h') {
      const inset = type === 'knob' ? 0.05 : len / 2 + 0.05;
      cx = side === 'center' ? (r.x0 + r.x1) / 2 : side === 'right' ? r.x1 - Math.min(W / 2, inset) : r.x0 + Math.min(W / 2, inset);
      cy = upper ? r.y0 + 0.05 : r.y1 - 0.05;
      if (H < 0.14 && type !== 'edge') cy = (r.y0 + r.y1) / 2;
    } else {
      cx = side === 'right' ? r.x1 - 0.045 : r.x0 + 0.045;
      cy = upper ? r.y0 + 0.06 + len / 2 : r.y1 - 0.06 - len / 2;
    }
    // высокие двери мебели: ручка на уровне руки
    if (c.hAt && side !== 'center' && H > 0.9 && (!c.hPos || c.hPos === 'auto')) cy = Math.min(r.y1 - 0.06 - len / 2, Math.max(r.y0 + 0.06 + len / 2, c.hAt));
    // своё место ручки: сверху, по центру, снизу; у ящика в вертикальном положении — по центру
    if (orient === 'v' && side === 'center') { cx = (r.x0 + r.x1) / 2; cy = (r.y0 + r.y1) / 2; len = Math.min(c.hLen, H - 0.04); }
    const hv = orient === 'v' ? len / 2 + 0.06 : 0.05;
    if (c.hPos === 'top') cy = r.y1 - hv;
    else if (c.hPos === 'mid') cy = (r.y0 + r.y1) / 2;
    else if (c.hPos === 'bottom') cy = r.y0 + hv;
    const bar = (l, t, d, zc) => parent.add(orient === 'v' ? box(t, l, d, M, cx, cy, zc) : box(l, t, d, M, cx, cy, zc));
    const legs = (t, d, zc) => {
      for (const k of [-1, 1]) {
        const dx = orient === 'h' ? (k * len) / 2 : 0, dy = orient === 'v' ? (k * len) / 2 : 0;
        parent.add(box(t, t, d, M, cx + dx, cy + dy, zc));
      }
    };
    switch (type) {
      case 'rail': {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len + 0.04, 12), M);
        if (orient === 'h') rod.rotation.z = Math.PI / 2;
        rod.position.set(cx, cy, zf + 0.032);
        rod.castShadow = true;
        parent.add(rod);
        legs(0.01, 0.03, zf + 0.015);
        break;
      }
      case 'bracket': bar(len + 0.02, 0.012, 0.01, zf + 0.03); legs(0.012, 0.026, zf + 0.013); break;
      case 'thin': bar(len + 0.012, 0.006, 0.006, zf + 0.026); legs(0.006, 0.024, zf + 0.012); break;
      case 'knob': {
        const k = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.009, 0.026, 20), M);
        k.rotation.x = Math.PI / 2;
        k.position.set(cx, cy, zf + 0.013);
        k.castShadow = true;
        parent.add(k);
        break;
      }
      case 'shell': bar(len, 0.03, 0.014, zf + 0.007); break;
      case 'edge': {
        const ey = upper ? r.y0 : r.y1;
        parent.add(box(len, 0.012, 0.032, M, cx, ey - 0.004, zf - FT / 2 + 0.016));
        break;
      }
      case 'inset': bar(len, 0.024, 0.004, zf + 0.0005); break;
    }
  }
}

installFurniture(KitchenScene, { box, front, cyl, decorMat, FIXED, handleMat, glowMat, label, floorTexture, lathe, vaseWithBranches, DECO, mm, FT, GAP });
