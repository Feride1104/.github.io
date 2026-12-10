// 3D корпусной мебели. Подмешивается в KitchenScene: использует те же фасады, ручки,
// материалы и студию рендера (комната, окно, аниматик работают как для кухни).
import * as THREE from './vendor/three.module.min.js';
import { FINISHES, HANDLES, RUNNERS, WALL_COLORS } from './config.js';
import { find } from './model.js';
import { furnLayout, CELLS, cellFront, shelvesOf, kindOf } from './furniture.js';
import { installDoorStair } from './dsscene.js';

let caneTex = null;
function caneTexture() {
  if (caneTex) return caneTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#4a3a28'; g.fillRect(0, 0, 128, 128);
  // венское плетение: восьмиугольные ячейки из трёх направлений прутьев
  g.lineCap = 'round';
  const strand = (x1, y1, x2, y2) => {
    g.strokeStyle = '#c9a776'; g.lineWidth = 7; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = 'rgba(255,240,210,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1 - 1); g.lineTo(x2, y2 - 1); g.stroke();
  };
  for (let i = -128; i <= 256; i += 32) {
    strand(i, 0, i, 128); strand(0, i, 128, i);
    strand(i, 0, i + 128, 128); strand(i, 128, i + 128, 0);
  }
  caneTex = new THREE.CanvasTexture(c);
  caneTex.colorSpace = THREE.SRGBColorSpace;
  caneTex.wrapS = caneTex.wrapT = THREE.RepeatWrapping;
  caneTex.anisotropy = 4;
  return caneTex;
}
const MAT = {
  mirror: new THREE.MeshStandardMaterial({ color: '#d3dcdf', roughness: 0.05, metalness: 0.6 }),
  tint: new THREE.MeshStandardMaterial({ color: '#3a3f42', roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.72 }),
  groove: new THREE.MeshStandardMaterial({ color: '#000000', roughness: 1, transparent: true, opacity: 0.22 }),
  profile: new THREE.MeshStandardMaterial({ color: '#2f3133', roughness: 0.35, metalness: 0.6 }),
  cushion: new THREE.MeshStandardMaterial({ color: '#cfc4b2', roughness: 0.95 }),
  steel: new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.3, metalness: 0.8 }),
  porcelain: new THREE.MeshStandardMaterial({ color: '#f6f5f1', roughness: 0.18 }),
  wire: new THREE.MeshStandardMaterial({ color: '#b9bdc2', roughness: 0.35, metalness: 0.8, wireframe: true }),
  velvet: new THREE.MeshStandardMaterial({ color: '#2b3448', roughness: 1 }),
  velvetRed: new THREE.MeshStandardMaterial({ color: '#5a2a2e', roughness: 1 }),
  plastic: new THREE.MeshStandardMaterial({ color: '#a4a8ac', roughness: 0.55 }),
  plasticDark: new THREE.MeshStandardMaterial({ color: '#3b3e42', roughness: 0.5 }),
  glassClear: new THREE.MeshStandardMaterial({ color: '#eef4f4', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35, depthWrite: false }),
  bottle: new THREE.MeshStandardMaterial({ color: '#1f3326', roughness: 0.15, metalness: 0.2 }),
  label: new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.8 }),
  appliance: new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.3 }),
  darkGlass: new THREE.MeshStandardMaterial({ color: '#1d2326', roughness: 0.05, metalness: 0.4 }),
  safe: new THREE.MeshStandardMaterial({ color: '#3b3d40', roughness: 0.4, metalness: 0.7 }),
  leatherD: new THREE.MeshStandardMaterial({ color: '#2a211c', roughness: 0.55 }),
  leatherL: new THREE.MeshStandardMaterial({ color: '#a77b55', roughness: 0.6 }),
  canvas: new THREE.MeshStandardMaterial({ color: '#e9e4da', roughness: 0.95 }),
  gold: new THREE.MeshStandardMaterial({ color: '#c9a55a', roughness: 0.3, metalness: 0.9 }),
  socket: new THREE.MeshStandardMaterial({ color: '#f7f7f5', roughness: 0.5 }),
};
const CLOTH = ['#d9d2c5', '#2f3b50', '#8a7a68', '#efece6', '#55606a', '#b39a7a', '#6f4b3e'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
const BOOK = ['#2f3b50', '#c9b79a', '#7b8360', '#efe9df', '#b8694a', '#55524e', '#d9ccba', '#3d4a3f'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
let artTex = null;
function artTexture() { // абстрактная картина: мягкие пятна охры, глины и графита на льне
  if (artTex) return artTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#ece6da'; g.fillRect(0, 0, 256, 320);
  const blob = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r * 0.86, 0.4, 0, Math.PI * 2); g.fill(); };
  blob(110, 140, 78, '#c9a27a'); blob(160, 205, 56, '#8a5a44'); blob(84, 236, 34, '#3a3b3d');
  g.strokeStyle = '#2b2b2b'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 290); g.bezierCurveTo(110, 250, 150, 300, 220, 260); g.stroke();
  artTex = new THREE.CanvasTexture(c);
  artTex.colorSpace = THREE.SRGBColorSpace;
  return artTex;
}
const rnd = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export function installFurniture(K, H) {
  const { box, front, cyl, decorMat, FIXED, handleMat, glowMat, label, floorTexture, lathe, vaseWithBranches, DECO, mm, FT, GAP } = H;

  // Особые фасады мебели: зеркало, рейки, ротанг, линии, арка. Возвращает true, если нарисовал сам.
  K.prototype._fxFront = function (parent, c, w, h, x, y, z, glass) {
    const fm = c.M.facade, rad = c.rLow;
    if (glass === 'mirror') {
      parent.add(front(w, h, FT * 0.7, rad, fm, x, y, z - FT * 0.15));
      const m = box(w - 0.012, h - 0.012, 0.004, MAT.mirror, x, y, z + FT * 0.2 + 0.002);
      parent.add(m);
      return true;
    }
    if (glass) return false;
    switch (c.style) {
      case 'slats': {
        parent.add(front(w, h, FT * 0.6, rad, fm, x, y, z - FT * 0.2));
        const n = Math.max(3, Math.round(w / 0.034)), sw = (w - 0.004) / n;
        for (let i = 0; i < n; i++) parent.add(box(sw * 0.66, h - 0.004, 0.014, fm, x - w / 2 + sw * (i + 0.5) + 0.002, y, z + FT * 0.1 + 0.007));
        return true;
      }
      case 'vent': { // рейки на просвет: между ними воздух, видно темноту шкафа
        const rail = Math.min(0.04, h * 0.1);
        parent.add(box(w, rail, FT, fm, x, y + h / 2 - rail / 2, z));
        parent.add(box(w, rail, FT, fm, x, y - h / 2 + rail / 2, z));
        const n = Math.max(3, Math.round(w / 0.04)), sw = w / n;
        for (let i = 0; i < n; i++) parent.add(box(sw * 0.62, h - 2 * rail, FT, fm, x - w / 2 + sw * (i + 0.5), y, z));
        return true;
      }
      case 'louver': { // жалюзи: рамка и наклонные ламели
        const f = Math.min(0.06, w * 0.15, h * 0.15);
        parent.add(box(w, f, FT, fm, x, y + h / 2 - f / 2, z));
        parent.add(box(w, f, FT, fm, x, y - h / 2 + f / 2, z));
        parent.add(box(f, h - 2 * f, FT, fm, x - w / 2 + f / 2, y, z));
        parent.add(box(f, h - 2 * f, FT, fm, x + w / 2 - f / 2, y, z));
        const n = Math.max(2, Math.min(60, Math.floor((h - 2 * f) / 0.032)));
        const geo = new THREE.BoxGeometry(w - 2 * f, 0.004, 0.034);
        for (let i = 0; i < n; i++) {
          const m = new THREE.Mesh(geo, fm);
          m.position.set(x, y - h / 2 + f + ((i + 0.5) * (h - 2 * f)) / n, z);
          m.rotation.x = 0.75;
          m.castShadow = true;
          parent.add(m);
        }
        return true;
      }
      case 'cane': {
        const f = Math.min(0.07, w * 0.18, h * 0.18);
        parent.add(box(w, f, FT, fm, x, y + h / 2 - f / 2, z));
        parent.add(box(w, f, FT, fm, x, y - h / 2 + f / 2, z));
        parent.add(box(f, h - 2 * f, FT, fm, x - w / 2 + f / 2, y, z));
        parent.add(box(f, h - 2 * f, FT, fm, x + w / 2 - f / 2, y, z));
        const tex = caneTexture().clone();
        tex.repeat.set((w - 2 * f) / 0.05, (h - 2 * f) / 0.05);
        tex.needsUpdate = true;
        const cm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
        parent.add(box(w - 2 * f, h - 2 * f, 0.006, cm, x, y, z - FT / 2 + 0.006));
        return true;
      }
      case 'lines': {
        parent.add(front(w, h, FT, rad, fm, x, y, z));
        const n = Math.max(2, Math.round(w / 0.07));
        for (let i = 1; i < n; i++) parent.add(box(0.003, h - 0.05, 0.002, MAT.groove, x - w / 2 + (w * i) / n, y, z + FT / 2 + 0.0008));
        return true;
      }
      case 'arch': {
        parent.add(front(w, h, FT, rad, fm, x, y, z));
        if (w < 0.18 || h < 0.3) return true;
        const m = Math.min(0.05, w * 0.12), aw = w - 2 * m, ah = h - 2 * m, r = aw / 2;
        const sh = new THREE.Shape();
        sh.moveTo(-aw / 2, -ah / 2); sh.lineTo(aw / 2, -ah / 2); sh.lineTo(aw / 2, ah / 2 - r);
        sh.absarc(0, ah / 2 - r, r, 0, Math.PI, false); sh.lineTo(-aw / 2, -ah / 2);
        const hole = new THREE.Path(), g2 = 0.014, r2 = r - g2;
        hole.moveTo(-aw / 2 + g2, -ah / 2 + g2); hole.lineTo(aw / 2 - g2, -ah / 2 + g2); hole.lineTo(aw / 2 - g2, ah / 2 - r);
        hole.absarc(0, ah / 2 - r, r2, 0, Math.PI, false); hole.lineTo(-aw / 2 + g2, -ah / 2 + g2);
        sh.holes.push(hole);
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false, curveSegments: 24 });
        const pos = geo.attributes.position, uv = geo.attributes.uv;
        for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
        const mesh = new THREE.Mesh(geo, fm);
        mesh.position.set(x, y, z + FT / 2);
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return true;
      }
    }
    return false;
  };

  // Сетчатая корзина без верха
  const wireBasket = (w, h, d) => {
    const g = new THREE.Group();
    const pl = (pw, ph, x, y, z, rx, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph, Math.max(1, Math.round(pw / 0.025)), Math.max(1, Math.round(ph / 0.025))), MAT.wire);
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0);
      g.add(m);
    };
    pl(w, d, 0, 0, 0, -Math.PI / 2, 0);
    pl(w, h, 0, h / 2, d / 2, 0, 0); pl(w, h, 0, h / 2, -d / 2, 0, 0);
    pl(d, h, -w / 2, h / 2, 0, 0, Math.PI / 2); pl(d, h, w / 2, h / 2, 0, 0, Math.PI / 2);
    g.add(box(w, 0.006, 0.006, MAT.steel, 0, h, d / 2)); g.add(box(w, 0.006, 0.006, MAT.steel, 0, h, -d / 2));
    g.add(box(0.006, 0.006, d, MAT.steel, -w / 2, h, 0)); g.add(box(0.006, 0.006, d, MAT.steel, w / 2, h, 0));
    return g;
  };
  const GLASS_UP = [[0, 0], [0.034, 0], [0.034, 0.004], [0.005, 0.01], [0.004, 0.085], [0.028, 0.105], [0.038, 0.15], [0.034, 0.2], [0.032, 0.2], [0, 0.12]];

  // Наполнение ящика: вставки (носки, украшения, ремни, часы, приборы), мусорные вёдра, корзина для белья, гладильная доска
  K.prototype._dFill = function (d, k, ins, r) {
    if (!d) return;
    const { grp, tw, th, td, tx, ty, tz } = d;
    const y = ty + 0.006;
    if (k === 'trash') {
      const n = tw > 0.42 ? 3 : 2, bw = tw / n - 0.012, bh = Math.max(0.12, Math.min(0.34, th + 0.05)), bd = td - 0.04;
      for (let i = 0; i < n; i++) {
        const x = tx - tw / 2 + (i + 0.5) * (tw / n);
        grp.add(box(bw, bh, bd, i === n - 1 ? MAT.plasticDark : MAT.plastic, x, y + bh / 2, tz));
        grp.add(box(bw - 0.01, 0.012, bd - 0.01, MAT.plasticDark, x, y + bh + 0.006, tz));
      }
      return;
    }
    if (k === 'laundry') {
      const bh = Math.max(0.15, Math.min(0.5, th + 0.12));
      grp.add(box(tw - 0.02, bh, td - 0.03, MAT.canvas, tx, y + bh / 2, tz));
      for (let i = 0; i < 3; i++) grp.add(box(tw * (0.5 + r() * 0.3), 0.05, td * 0.45, CLOTH[Math.floor(r() * CLOTH.length)], tx + (r() - 0.5) * 0.06, y + bh - 0.04 + i * 0.03, tz + (r() - 0.5) * 0.08));
      return;
    }
    if (k === 'iron') {
      grp.add(box(Math.min(0.34, tw - 0.04), 0.025, td - 0.04, MAT.canvas, tx, y + 0.03, tz));
      grp.add(box(0.1, 0.06, 0.2, MAT.plasticDark, tx, y + 0.075, tz + td * 0.2));
      return;
    }
    if (!ins) return;
    const base = ins === 'jewelry' || ins === 'watch' ? (ins === 'jewelry' ? MAT.velvet : MAT.velvetRed) : ins === 'cutlery' ? decorMat('oak-light', { rough: 0.7 }) : MAT.canvas;
    grp.add(box(tw - 0.006, 0.01, td - 0.006, base, tx, y + 0.005, tz));
    const hh = Math.max(0.03, Math.min(th * 0.75, ins === 'socks' ? 0.11 : 0.05));
    const cell = { socks: 0.1, jewelry: 0.07, belts: 0.12, watch: 0.11, cutlery: 0.09 }[ins] || 0.1;
    const nx = Math.max(1, Math.round(tw / cell)), nz = ins === 'cutlery' || ins === 'belts' ? 1 : Math.max(1, Math.round(td / cell));
    const divM = ins === 'jewelry' || ins === 'watch' ? base : decorMat('oak-light', { rough: 0.7 });
    for (let i = 1; i < nx; i++) grp.add(box(0.005, hh, td - 0.01, divM, tx - tw / 2 + (i * tw) / nx, y + hh / 2, tz));
    for (let j = 1; j < nz; j++) grp.add(box(tw - 0.01, hh, 0.005, divM, tx, y + hh / 2, tz - td / 2 + (j * td) / nz));
    let left = 36;
    for (let i = 0; i < nx && left > 0; i++) for (let j = 0; j < nz && left > 0; j++) {
      if (r() < 0.3) continue;
      left--;
      const x = tx - tw / 2 + ((i + 0.5) * tw) / nx, z = tz - td / 2 + ((j + 0.5) * td) / nz;
      if (ins === 'socks') { const m = cyl(0.026, 0.026, Math.min(0.06, tw / nx - 0.02), CLOTH[Math.floor(r() * CLOTH.length)], x, y + 0.035, z, 12); m.rotation.z = Math.PI / 2; grp.add(m); }
      else if (ins === 'jewelry') { const m = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 6, 16), MAT.gold); m.position.set(x, y + 0.014, z); m.rotation.x = Math.PI / 2 - 0.4; grp.add(m); }
      else if (ins === 'watch') { grp.add(box(0.05, 0.03, 0.035, MAT.velvetRed, x, y + 0.025, z)); const w2 = cyl(0.018, 0.018, 0.01, r() < 0.5 ? MAT.gold : MAT.steel, x, y + 0.045, z + 0.005, 18); w2.rotation.x = 1.1; grp.add(w2); }
      else if (ins === 'belts') { const m = cyl(0.04, 0.04, 0.035, r() < 0.5 ? MAT.leatherD : MAT.leatherL, x, y + 0.045, z, 18); m.rotation.x = Math.PI / 2; grp.add(m); }
      else if (ins === 'cutlery') for (let q = 0; q < 3; q++) grp.add(box(0.012, 0.006, Math.min(0.2, td - 0.04), MAT.steel, x - 0.02 + q * 0.02, y + 0.014, tz));
    }
  };

  // Наполнение ячейки за дверью или в нише
  K.prototype._cFill = function (cg, q, cx, cw, cy0, ch, Din, r, dg) {
    const k = q.k, zf = Din - 0.03;
    if (k === 'vacuum') {
      cg.add(box(0.075, 0.075, 0.012, MAT.socket, cx + cw / 2 - 0.07, cy0 + Math.min(ch - 0.15, 1.0), 0.012));
      cg.add(box(0.035, 0.035, 0.008, MAT.plasticDark, cx + cw / 2 - 0.07, cy0 + Math.min(ch - 0.15, 1.0), 0.02));
      const H = Math.min(ch - 0.12, 1.15), vx = cx - cw * 0.18, vz = Din * 0.45;
      cg.add(cyl(0.012, 0.012, H, MAT.plasticDark, vx, cy0 + H / 2 + 0.05, vz, 12));
      cg.add(cyl(0.045, 0.04, 0.26, MAT.plastic, vx, cy0 + H * 0.62, vz + 0.04, 18));
      cg.add(box(0.26, 0.05, 0.11, MAT.plasticDark, vx, cy0 + 0.025, vz + 0.02));
      cg.add(box(0.08, 0.14, 0.04, MAT.plastic, vx, cy0 + H - 0.02, vz - 0.01));
      if (cw > 0.38) { // швабра и щётки на держателе
        const mx = cx + cw * 0.22;
        cg.add(cyl(0.011, 0.011, H, decorMat('oak-light', { rough: 0.6 }), mx, cy0 + H / 2 + 0.04, Din * 0.35, 10));
        cg.add(box(0.3, 0.03, 0.09, MAT.plastic, mx, cy0 + 0.02, Din * 0.35));
        cg.add(box(cw * 0.5, 0.03, 0.03, MAT.steel, cx + cw * 0.1, cy0 + H - 0.1, 0.03));
      }
      return;
    }
    if (k === 'safe') {
      const sw = Math.min(cw - 0.06, 0.45), sh = Math.min(ch - 0.06, 0.38), sd = Math.min(Din - 0.08, 0.4);
      const z = Din - 0.04 - sd / 2;
      cg.add(box(sw, sh, sd, MAT.safe, cx, cy0 + sh / 2, z));
      cg.add(box(0.06, 0.08, 0.008, MAT.darkGlass, cx + sw / 2 - 0.07, cy0 + sh * 0.6, z + sd / 2 + 0.004));
      const kn = cyl(0.02, 0.02, 0.025, MAT.steel, cx + sw / 2 - 0.07, cy0 + sh * 0.35, z + sd / 2 + 0.012, 18);
      kn.rotation.x = Math.PI / 2;
      cg.add(kn);
      return;
    }
    if (k === 'stemware') {
      const rails = Math.max(1, Math.round(cw / 0.28));
      for (let i = 0; i < rails; i++) {
        const x = cx - cw / 2 + ((i + 0.5) * cw) / rails;
        cg.add(box(0.05, 0.008, Din - 0.05, MAT.steel, x, cy0 + ch - 0.006, (Din - 0.05) / 2));
        const n = Math.max(1, Math.floor((Din - 0.08) / 0.095));
        for (let j = 0; j < n && ch > 0.25; j++) {
          const gl = lathe(GLASS_UP, MAT.glassClear, x, cy0 + ch - 0.012, 0.06 + j * 0.095);
          gl.rotation.x = Math.PI;
          gl.castShadow = false;
          cg.add(gl);
        }
      }
      const ns = shelvesOf(q), lv = [cy0];
      for (let i = 1; i <= ns; i++) lv.push(cy0 + (ch * i) / (ns + 1) + 0.008);
      const room = ns ? ch / (ns + 1) : ch;
      for (const ly of lv) {
        if (room < 0.22 || (ly === cy0 && ns === 0 && ch < 0.5)) continue;
        const n = Math.max(2, Math.floor(cw / 0.09));
        for (let i = 0; i < n; i++) {
          const gl = lathe(i % 3 === 2 ? [[0, 0], [0.032, 0], [0.034, 0.1], [0, 0.1]] : GLASS_UP, MAT.glassClear, cx - cw / 2 + ((i + 0.5) * cw) / n, ly, Din * 0.55);
          gl.castShadow = false;
          cg.add(gl);
        }
      }
      return;
    }
    if (k === 'wine') {
      const g = 0.125, nx = Math.max(1, Math.floor(cw / g)), ny = Math.max(1, Math.floor(ch / g));
      const gw = cw / nx, gh = ch / ny, bodyM = this._c.M.body;
      for (let i = 1; i < nx; i++) cg.add(box(0.012, ch, Din - 0.02, bodyM, cx - cw / 2 + i * gw, cy0 + ch / 2, (Din - 0.02) / 2));
      for (let j = 1; j < ny; j++) cg.add(box(cw, 0.012, Din - 0.02, bodyM, cx, cy0 + j * gh, (Din - 0.02) / 2));
      let left = 30;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        if (left <= 0 || r() < 0.25) continue;
        left--;
        const x = cx - cw / 2 + (i + 0.5) * gw, y = cy0 + j * gh + 0.045, L = Math.min(Din - 0.06, 0.24);
        const b = cyl(0.036, 0.036, L, MAT.bottle, x, y, Din - 0.03 - L / 2 - 0.08, 16); b.rotation.x = Math.PI / 2; cg.add(b);
        const nk = cyl(0.014, 0.018, 0.09, MAT.bottle, x, y, Din - 0.03 - 0.045, 12); nk.rotation.x = Math.PI / 2; cg.add(nk);
        const lb = cyl(0.0365, 0.0365, 0.08, MAT.label, x, y, Din - 0.03 - L / 2 - 0.12, 16); lb.rotation.x = Math.PI / 2; cg.add(lb);
      }
      return;
    }
    if (k === 'washer' || k === 'dryer') {
      const mw = Math.min(cw - 0.02, 0.6), mh = Math.min(ch - 0.01, 0.85), md = Math.min(Din - 0.02, 0.58);
      const z = Din - 0.01 - md / 2, y = cy0 + mh / 2;
      cg.add(box(mw, mh, md, MAT.appliance, cx, y, z));
      cg.add(box(mw, 0.1, 0.004, k === 'washer' ? MAT.plastic : MAT.darkGlass, cx, cy0 + mh - 0.06, z + md / 2 + 0.002));
      const kn = cyl(0.025, 0.025, 0.02, MAT.steel, cx + mw * 0.3, cy0 + mh - 0.06, z + md / 2 + 0.01, 20); kn.rotation.x = Math.PI / 2; cg.add(kn);
      const R = Math.min(mw, mh) * 0.3, dy = cy0 + mh * 0.45;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 12, 40), MAT.steel); ring.position.set(cx, dy, z + md / 2 + 0.012); cg.add(ring);
      const gl = cyl(R - 0.01, R - 0.01, 0.012, k === 'washer' ? MAT.darkGlass : MAT.glassClear, cx, dy, z + md / 2 + 0.008, 32); gl.rotation.x = Math.PI / 2; cg.add(gl);
      if (k === 'dryer') cg.add(box(mw * 0.5, 0.012, 0.004, MAT.plasticDark, cx, cy0 + 0.06, z + md / 2 + 0.002));
      return;
    }
    if (k === 'trousers') {
      const top = cy0 + ch - 0.05, n = Math.max(3, Math.floor((Din - 0.08) / 0.06));
      cg.add(box(0.012, 0.03, Din - 0.04, MAT.steel, cx - cw / 2 + 0.03, top, (Din - 0.04) / 2));
      cg.add(box(0.012, 0.03, Din - 0.04, MAT.steel, cx + cw / 2 - 0.03, top, (Din - 0.04) / 2));
      for (let j = 0; j < n; j++) {
        const z = 0.05 + j * 0.06;
        const bar = cyl(0.005, 0.005, cw - 0.07, MAT.steel, cx, top - 0.02, z, 8); bar.rotation.z = Math.PI / 2; cg.add(bar);
        if (dg.decorItems && r() < 0.8) cg.add(box(Math.min(0.34, cw - 0.12), Math.min(0.6, ch - 0.12), 0.012, CLOTH[Math.floor(r() * CLOTH.length)], cx, top - 0.02 - Math.min(0.6, ch - 0.12) / 2, z));
      }
      return;
    }
    if (k === 'panto') {
      const ry = cy0 + ch - 0.07;
      const aL = Math.min(0.22, ch * 0.4), ay = ry - 0.02, az = Din * 0.35;
      for (const sx of [-1, 1]) {
        const arm = box(0.012, aL, 0.02, MAT.steel, cx + sx * (cw / 2 - 0.02), ay, az);
        arm.rotation.x = 0.6;
        cg.add(arm);
      }
      // перекладина пантографа на концах рычагов
      const bar = cyl(0.008, 0.008, cw - 0.04, MAT.steel, cx, ay - (aL / 2) * Math.cos(0.6), az + (aL / 2) * Math.sin(0.6), 10); bar.rotation.z = Math.PI / 2; cg.add(bar);
      cg.add(cyl(0.006, 0.006, Math.min(0.35, ch * 0.5), MAT.steel, cx, ry - Math.min(0.35, ch * 0.5) / 2, Din / 2 + 0.06, 8));
      return;
    }
    if (k === 'baskets') {
      const n = q.n || 1, step = ch / n, bh = Math.min(0.2, step - 0.04);
      for (let i = 0; i < n; i++) {
        const bk = wireBasket(cw - 0.04, bh, Din - 0.07);
        bk.position.set(cx, cy0 + i * step + 0.02, (Din - 0.07) / 2 + 0.02);
        cg.add(bk);
        if (dg.decorItems && r() < 0.7) cg.add(box(cw * 0.5, Math.min(bh - 0.02, 0.08), (Din - 0.1) * 0.6, CLOTH[Math.floor(r() * CLOTH.length)], cx, cy0 + i * step + 0.03 + Math.min(bh - 0.02, 0.08) / 2, Din / 2));
      }
      return;
    }
    if (k === 'shoerack') {
      const n = q.n || 1, step = ch / n, bodyM = this._c.M.body;
      for (let i = 0; i < n; i++) {
        const y = cy0 + i * step + 0.06;
        const sh = box(cw - 0.01, 0.012, Din - 0.06, bodyM, cx, y, (Din - 0.06) / 2);
        sh.rotation.x = 0.22;
        cg.add(sh);
        cg.add(cyl(0.005, 0.005, cw - 0.04, MAT.steel, cx, y + 0.04, Din - 0.05, 8).rotateZ(Math.PI / 2));
        if (!dg.decorItems) continue;
        const pairs = Math.max(1, Math.floor(cw / 0.22));
        for (let p = 0; p < pairs; p++) {
          if (r() < 0.2) continue;
          const m = r() < 0.5 ? MAT.leatherD : r() < 0.5 ? MAT.leatherL : CLOTH[3];
          const px = cx - cw / 2 + ((p + 0.5) * cw) / pairs;
          for (const dx of [-0.045, 0.045]) { const sm = box(0.08, 0.08, Math.min(0.26, Din - 0.1), m, px + dx, y + 0.05, Din / 2); sm.rotation.x = 0.22; cg.add(sm); }
        }
      }
    }
  };

  // Створка, открывающаяся вниз (kind down) или подъёмная (flap), обувница (shoe)
  K.prototype._fFlap = function (g, c, x0, w, y0, h, z, kind) {
    const pivot = new THREE.Group();
    const up = kind === 'lift';
    pivot.position.set(x0 + w / 2, up ? y0 + h : y0, z);
    g.add(pivot);
    this._front(pivot, c, w - 2 * GAP, h - 2 * GAP, 0, up ? -h / 2 : h / 2, FT / 2);
    this._handleOn(pivot, c, { x0: -w / 2, x1: w / 2, y0: up ? -h : 0, y1: up ? 0 : h }, 0, 'center', up);
    this.lifts.push({ pivot, kind: up ? 'flap' : kind === 'shoe' ? 'shoe' : 'down', y: up ? y0 + h : y0, z, h });
  };

  K.prototype._buildFurn = function (s) {
    const kd = kindOf(s.furn);
    if (kd === 'door') return this._buildDoor(s);
    if (kd === 'stair') return this._buildStair(s);
    const f = s.furn, L = furnLayout(f), dg = s.design;
    const fin = FINISHES[f.finishF] || FINISHES.matte;
    FIXED.wall.color.set(find(WALL_COLORS, dg.wall).hex);
    this.floor.material.map = floorTexture(dg.floor);
    this.floor.material.needsUpdate = true;
    const facadeM = decorMat(f.facadeDecor, { rough: fin.rough });
    const bodyM = decorMat(f.bodyDecor);
    const nicheM = f.niche === 'same' ? bodyM : decorMat(f.niche, { rough: 0.8 });
    const topM = L.top.decor === 'facade' ? facadeM : L.top.decor ? decorMat(L.top.decor, { rough: 0.38, rot: true }) : bodyM;
    const hType = find(HANDLES, f.handle);
    const t = mm(L.t), W = mm(f.W), Dc = mm(L.Dc), y0 = mm(L.y0), Hc = mm(L.Hc);
    const Din = L.sliding ? Dc - 0.1 : Dc; // у купе перед полками — зона направляющих
    const ceiling = Math.max(mm(s.dims.ceiling || 2700), mm(L.topY) + 0.15);
    const c = {
      D: Math.max(Dc, 0.3), TOP: mm(L.topY), UB: 0, UH: 0, counter: Math.min(mm(L.topY), 0.95), uppers: false, ceiling, P: 0,
      style: f.style, rough: fin.rough, decor: f.facadeDecor, decorUp: f.facadeDecor, rLow: mm(f.radius), rUp: mm(f.radius),
      handleType: L.sliding || hType.push || hType.perMeter ? 'none' : hType.id,
      hLen: (hType.sizes.length ? f.handleSize : 128) / 1000, hOrient: f.handleOrient, hAt: 1.0,
      metalBox: find(RUNNERS, f.runner).box, lift: 'flap',
      M: { ...FIXED, body: bodyM, facade: facadeM, facadeUp: facadeM, handle: handleMat(f.handleFinish) },
    };
    c.fx = (parent, cc, w, h, x, y, z, glass) => this._fxFront(parent, cc, w, h, x, y, z, glass);
    // стена: изделие стоит по центру
    const Lw = Math.max(4000, f.W + 2600);
    const wall = { key: 'A', start: [-Lw / 2, 0], dir: [1, 0], n: [0, 1], offset0: (Lw - f.W) / 2, length: Lw, usable: Lw, used: f.W, mods: [], ups: null, upUsed: 0 };
    this._walls = [wall]; this._c = c; this._islandBox = null; this._islandGroup = null; this._furn = true; this._dsKind = null;
    {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(mm(Lw) + 0.002, ceiling), c.M.wall);
      plane.position.set(0, ceiling / 2, -0.001);
      plane.receiveShadow = true;
      plane.userData.noFit = true;
      this.root.add(plane);
      const mg = this._place(wall, Lw / 2);
      const mold = box(mm(Lw), 0.045, 0.03, FIXED.molding, 0, ceiling - 0.0225, 0.015);
      mold.userData.noFit = true;
      mg.add(mold);
    }
    const g = this._place(wall, Lw / 2);
    const X = v => mm(v) - W / 2;
    const colG = L.cols.map((cl, i) => { const q = new THREE.Group(); q.userData.pick = { furn: true, id: `fc${i}`, col: i }; g.add(q); return q; });

    // корпус
    g.add(box(t, Hc, Dc, bodyM, -W / 2 + t / 2, y0 + Hc / 2, Dc / 2));
    g.add(box(t, Hc, Dc, bodyM, W / 2 - t / 2, y0 + Hc / 2, Dc / 2));
    g.add(box(W - 2 * t, t, Dc, bodyM, 0, y0 + t / 2, Dc / 2));
    g.add(box(W - 2 * t, t, Dc, bodyM, 0, y0 + Hc - t / 2, Dc / 2));
    g.add(box(W - 2 * t, Hc - 2 * t, 0.004, bodyM, 0, y0 + Hc / 2, 0.002));
    let lights = 4;
    const r = rnd(7 + f.W);
    L.cols.forEach((cl, i) => {
      const cg = colG[i], cx = (X(cl.x0) + X(cl.x1)) / 2, cw = mm(cl.w);
      if (i < L.cols.length - 1) g.add(box(t, Hc - 2 * t, Din - 0.004, bodyM, X(cl.x1) + t / 2, y0 + Hc / 2, (Din - 0.004) / 2));
      cl.cells.forEach((q, j) => {
        const cy0 = mm(q.y0), ch = mm(q.h), def = CELLS[q.k], open = !cellFront(q);
        if (j < cl.cells.length - 1) cg.add(box(cw, t, Din - 0.004, bodyM, cx, cy0 + ch + t / 2, (Din - 0.004) / 2));
        if (open && f.niche !== 'same') cg.add(box(cw, ch, 0.003, nicheM, cx, cy0 + ch / 2, 0.0055));
        const ns = shelvesOf(q);
        const levels = [cy0];
        for (let k = 1; k <= ns; k++) {
          const yy = cy0 + (ch * k) / (ns + 1);
          cg.add(box(cw - 0.002, t, Din - 0.03, bodyM, cx, yy, (Din - 0.03) / 2));
          levels.push(yy + t / 2);
        }
        if (def.rod) {
          const rod = cyl(0.012, 0.012, cw - 0.01, MAT.steel, cx, cy0 + ch - 0.07, Dc / 2, 14);
          rod.rotation.z = Math.PI / 2;
          cg.add(rod);
          if (dg.decorItems) { // одежда на плечиках
            const n = Math.max(2, Math.floor(cw / 0.09));
            for (let k = 0; k < n; k++) {
              if (r() < 0.25) continue;
              const len = Math.min(ch - 0.12, 0.55 + r() * 0.5);
              const m = CLOTH[Math.floor(r() * CLOTH.length)];
              const gx = cx - cw / 2 + 0.05 + (k * (cw - 0.1)) / Math.max(1, n - 1);
              cg.add(box(0.035, len, Math.min(Dc - 0.08, 0.44), m, gx, cy0 + ch - 0.1 - len / 2, Dc / 2));
            }
          }
        }
        if (q.k === 'hooks') {
          const hy = cy0 + ch - 0.28;
          cg.add(box(cw - 0.04, 0.09, 0.02, bodyM, cx, hy, 0.016));
          const n = Math.max(2, Math.floor(cw / 0.18));
          for (let k = 0; k < n; k++) {
            const hx = cx - cw / 2 + ((k + 0.5) * cw) / n;
            const hk = cyl(0.007, 0.007, 0.07, c.M.handle, hx, hy, 0.06, 10);
            hk.rotation.x = Math.PI / 2;
            cg.add(hk);
            if (dg.decorItems && k % 2 === 0) cg.add(box(0.16, Math.min(0.9, ch - 0.35), 0.06, CLOTH[(k + 2) % CLOTH.length], hx, hy - 0.05 - Math.min(0.9, ch - 0.35) / 2, 0.09));
          }
        }
        if (L.sliding && def.front === 'drawer') { // внутренние ящики за дверями-купе
          const k = def.n ? q.n || 1 : 1;
          const ci = { ...c, handleType: 'none', style: 'flat' }; // за дверями-купе ручки не нужны — фрезерованный захват
          for (let d = 0; d < k; d++) this._dFill(this._drawer(cg, ci, cx - cw / 2, cw, cy0 + (ch * d) / k, ch / k, Din - FT), q.k, q.ins, r);
        }
        if (def.fit) this._cFill(cg, q, cx, cw, cy0, ch, Din, r, dg);
        if (q.k === 'seat') cg.add(box(cw - 0.01, 0.07, Dc - 0.02, MAT.cushion, cx, cy0 + 0.035, Dc / 2));
        if (open && f.led && lights > 0) {
          cg.add(box(cw - 0.04, 0.006, 0.016, glowMat('#ffd8a0'), cx, cy0 + ch - 0.004, Dc - 0.04));
          const pl = new THREE.PointLight('#ffd8a0', 0.5, 1.2, 2);
          pl.userData.base = 0.5;
          pl.position.set(cx, cy0 + ch - 0.05, Dc - 0.05);
          cg.add(pl);
          lights--;
        }
        // декор в открытых нишах
        if (open && dg.decorItems && !def.rod && !def.fit && q.k !== 'hooks' && q.k !== 'seat') {
          for (const ly of levels) {
            const top2 = ns ? ch / (ns + 1) - t : ch;
            if (top2 < 0.12) continue;
            const mode = r();
            if (mode < 0.55 && cw > 0.2) { // книги
              let bx = cx - cw / 2 + 0.02 + r() * 0.04;
              const end = bx + cw * (0.35 + r() * 0.3);
              while (bx < end) {
                const bw = 0.018 + r() * 0.022, bh = Math.min(top2 - 0.02, 0.17 + r() * 0.09);
                cg.add(box(bw, bh, Math.min(Dc - 0.06, 0.16 + r() * 0.06), BOOK[Math.floor(r() * BOOK.length)], bx + bw / 2, ly + bh / 2, Dc * 0.45));
                bx += bw + 0.002;
              }
              if (cw > 0.36 && top2 > 0.2) cg.add(lathe([[0, 0], [0.04, 0], [0.05, 0.05], [0.04, 0.12], [0.022, 0.16], [0, 0.16]], r() < 0.5 ? DECO.ceramic : DECO.clay, cx + cw / 2 - 0.08, ly, Dc * 0.5));
            } else if (mode < 0.85 && top2 > 0.18) {
              cg.add(lathe([[0, 0], [0.05, 0], [0.06, 0.04], [0.05, 0.1], [0.03, Math.min(0.2, top2 - 0.03)], [0, Math.min(0.2, top2 - 0.03)]], r() < 0.5 ? DECO.ceramicDark : DECO.ceramic, cx - cw * 0.15, ly, Dc * 0.5));
              if (cw > 0.3) cg.add(box(0.12, 0.03, 0.12, BOOK[3], cx + cw * 0.18, ly + 0.015, Dc * 0.5));
            }
          }
        }
      });
    });

    // фасады
    const z = Dc;
    for (const fr of L.fronts) {
      const cg = colG[fr.col];
      const x0 = X(fr.x0), w = mm(fr.x1 - fr.x0), fy = mm(fr.y0), fh = mm(fr.y1 - fr.y0);
      // свои настройки фасада: стиль, место и направление ручки, замок
      const cc = { ...c, style: fr.st || c.style, hPos: fr.hp, hOrientForce: fr.ho || '', lock: fr.lock };
      if (fr.kind === 'drawer') this._dFill(this._drawer(cg, cc, x0, w, fy, fh, z), fr.k, fr.ins, r);
      else if (fr.kind === 'flap' || fr.kind === 'lift' || fr.kind === 'shoe') {
        this._fFlap(cg, cc, x0, w, fy, fh, z, fr.kind);
        if (fr.kind === 'shoe') { const sh = box(w - 0.04, 0.012, Math.min(Dc - 0.06, 0.22), bodyM, x0 + w / 2, fy + fh * 0.35, Dc - 0.14); sh.rotation.x = -0.5; cg.add(sh); }
      } else this._door(cg, cc, x0, w, fy, fh, z, fr.hinge === 'L', fy > 1.3, fr.kind === 'glass' ? true : fr.kind === 'mirror' ? 'mirror' : false, false);
    }
    // двери купе
    if (L.sliding) {
      const prof = MAT.profile;
      g.add(box(W - 2 * t, 0.03, 0.09, prof, 0, y0 + Hc - t - 0.015, Dc - 0.05));
      g.add(box(W - 2 * t, 0.012, 0.09, prof, 0, y0 + t + 0.006, Dc - 0.05));
      for (const sd of L.slides) {
        const dw = mm(sd.x1 - sd.x0), dh = mm(sd.y1 - sd.y0) - t * 2, zz = Dc - 0.025 - sd.track * 0.04;
        const dg2 = new THREE.Group();
        const xc = X((sd.x0 + sd.x1) / 2);
        dg2.position.set(xc, y0 + t + dh / 2 + mm(3), zz);
        g.add(dg2);
        const pw = 0.03;
        dg2.add(box(pw, dh, 0.03, prof, -dw / 2 + pw / 2, 0, 0));
        dg2.add(box(pw, dh, 0.03, prof, dw / 2 - pw / 2, 0, 0));
        dg2.add(box(dw - 2 * pw, 0.04, 0.02, prof, 0, dh / 2 - 0.02, 0));
        dg2.add(box(dw - 2 * pw, 0.05, 0.02, prof, 0, -dh / 2 + 0.025, 0));
        const iw = dw - 2 * pw, ih = dh - 0.09, iy = -0.005;
        const kind = f.slide === 'combo' ? (sd.i % 2 ? 'mirror' : 'facade') : f.slide;
        if (kind === 'mirror') dg2.add(box(iw, ih, 0.006, MAT.mirror, 0, iy, 0));
        else if (kind === 'glass') dg2.add(box(iw, ih, 0.006, MAT.tint, 0, iy, 0));
        else if (kind === 'grid') {
          for (let k = 0; k < 3; k++) {
            const ph = (ih - 0.04) / 3;
            this._front(dg2, c, iw, ph, 0, iy - ih / 2 + ph / 2 + k * (ph + 0.02), 0);
            if (k) dg2.add(box(iw, 0.02, 0.022, prof, 0, iy - ih / 2 + k * (ph + 0.02) - 0.01, 0));
          }
        } else this._front(dg2, c, iw, ih, 0, iy, 0);
        const last = sd.i === L.slides.length - 1;
        this.slides.push({ g: dg2, x: xc, dx: (last ? -1 : 1) * (dw - mm(30)) * (sd.track ? 0.5 : 0.92) });
      }
    }
    // основание
    const legM = { cone: decorMat('oak', { rough: 0.6 }), hairpin: handleMat('black'), square: handleMat('black'), brass: handleMat('brass'), frame: handleMat('black') }[f.base];
    const legPos = () => {
      const xs = [-W / 2 + 0.05, W / 2 - 0.05];
      if (W > 1.4) xs.splice(1, 0, 0);
      const out = [];
      for (const x of xs) for (const zz of [0.06, Dc - 0.06]) out.push([x, zz]);
      return out;
    };
    if (f.base === 'plinth') g.add(box(W - 2 * t, y0, Dc - 0.05, bodyM, 0, y0 / 2, (Dc - 0.05) / 2));
    else if (f.base === 'cone') for (const [x, zz] of legPos()) g.add(cyl(0.022, 0.013, y0, legM, x, y0 / 2, zz, 16));
    else if (f.base === 'square') for (const [x, zz] of legPos()) g.add(box(0.03, y0, 0.03, legM, x, y0 / 2, zz));
    else if (f.base === 'brass') for (const [x, zz] of legPos()) { g.add(cyl(0.011, 0.009, y0, legM, x, y0 / 2, zz, 14)); g.add(cyl(0.02, 0.02, 0.012, legM, x, y0 - 0.006, zz, 16)); }
    else if (f.base === 'hairpin') for (const [x, zz] of legPos()) {
      for (const dz of [-0.03, 0.03]) {
        const rodL = Math.hypot(y0, 0.03);
        const rd = cyl(0.004, 0.004, rodL, legM, x, y0 / 2, zz + dz / 2, 8);
        rd.rotation.x = Math.atan2(dz, y0);
        g.add(rd);
      }
    } else if (f.base === 'frame') {
      const s2 = 0.025;
      for (const [x, zz] of [[-W / 2 + s2 / 2, s2 / 2 + 0.01], [W / 2 - s2 / 2, s2 / 2 + 0.01], [-W / 2 + s2 / 2, Dc - s2 / 2], [W / 2 - s2 / 2, Dc - s2 / 2]]) g.add(box(s2, y0, s2, legM, x, y0 / 2, zz));
      g.add(box(W, s2, s2, legM, 0, y0 - s2 / 2, Dc - s2 / 2));
      g.add(box(W, s2, s2, legM, 0, y0 - s2 / 2, s2 / 2 + 0.01));
      g.add(box(s2, s2, Dc, legM, -W / 2 + s2 / 2, y0 - s2 / 2, Dc / 2));
      g.add(box(s2, s2, Dc, legM, W / 2 - s2 / 2, y0 - s2 / 2, Dc / 2));
    }
    // крышка / столешница
    const topY = y0 + Hc;
    if (L.top.t) {
      const tt = mm(L.top.t), over = f.base === 'hung' ? 0 : 0.01;
      g.add(box(W + 2 * over, tt, mm(f.D) + (L.sliding ? 0 : 0.012), topM, 0, topY + tt / 2, (mm(f.D) + (L.sliding ? 0 : 0.012)) / 2));
    }
    const topSurf = mm(L.topY);
    if (f.sink) {
      g.add(lathe([[0, 0], [0.12, 0], [0.19, 0.03], [0.21, 0.12], [0.2, 0.125], [0.18, 0.04], [0.1, 0.012], [0, 0.012]], MAT.porcelain, 0, topSurf, Dc * 0.52));
      g.add(cyl(0.014, 0.016, 0.26, MAT.steel, 0, topSurf + 0.13, 0.07, 14));
      const sp = cyl(0.011, 0.011, 0.16, MAT.steel, 0, topSurf + 0.25, 0.14, 12);
      sp.rotation.x = Math.PI / 2;
      g.add(sp);
    } else if (dg.decorItems && topSurf < 1.4 && W > 0.4) {
      g.add(vaseWithBranches(W / 2 - Math.min(0.22, W * 0.25), topSurf, Dc * 0.5, 5));
      if (W > 0.8) {
        g.add(box(0.24, 0.035, 0.17, BOOK[0], -W / 2 + 0.25, topSurf + 0.0175, Dc * 0.5));
        g.add(box(0.22, 0.03, 0.16, BOOK[1], -W / 2 + 0.25, topSurf + 0.05, Dc * 0.5));
        g.add(lathe([[0, 0], [0.07, 0], [0.08, 0.03], [0.06, 0.05], [0, 0.05]], DECO.ceramicDark, -W / 2 + 0.25, topSurf + 0.065, Dc * 0.5));
      }
    }
    if (dg.decorItems) {
      // картина над низкой мебелью и большая ваза с ветками рядом — чтобы кадр не был пустым
      if (topSurf < 1.25 && !f.sink && W > 0.7) {
        const aw = Math.min(0.9, W * 0.5), ah = aw * 1.25, ay = Math.min(ceiling - ah / 2 - 0.25, topSurf + 0.45 + ah / 2);
        const art = new THREE.Group();
        art.add(box(aw, ah, 0.03, DECO.walnut, 0, 0, 0.015));
        art.add(box(aw - 0.06, ah - 0.06, 0.004, new THREE.MeshStandardMaterial({ map: artTexture(), roughness: 0.9 }), 0, 0, 0.032));
        art.position.set(-W * 0.12, ay, 0);
        g.add(art);
      }
      const big = new THREE.Group();
      big.add(lathe([[0, 0], [0.13, 0], [0.17, 0.12], [0.16, 0.34], [0.1, 0.5], [0.09, 0.56], [0, 0.56]], DECO.clay, 0, 0, 0));
      const br = vaseWithBranches(0, 0.36, 0, 11);
      br.scale.setScalar(1.9);
      big.add(br);
      big.position.set(W / 2 + 0.38, 0, 0.32);
      g.add(big);
    }
    // размеры
    const lw = label(`${f.W} мм`, true);
    lw.position.set(0, topSurf + 0.14, mm(f.D) + 0.05);
    this.dims.add(lw);
    const lh = label(`${f.base === 'hung' ? `${f.H} мм, от пола ${f.baseH}` : `${f.H} мм`}`);
    lh.position.set(W / 2 + 0.25, topSurf / 2 + y0 / 2, mm(f.D));
    this.dims.add(lh);
    const ld = label(`глубина ${f.D}`);
    ld.position.set(-W / 2 - 0.25, Math.max(0.2, topSurf - 0.1), mm(f.D) / 2);
    this.dims.add(ld);
    this.lamp.position.set(0, ceiling - 0.25, 1.6);
    if (this.evening) this.setMood(true);
    if (this.hlId) this.highlight(this.hlId);
    this.applyOpen();
    const key = `furn|${f.type}|${f.W}|${f.H}|${f.D}|${f.base}|${f.baseH}`;
    if (key !== this.fitKey) { this.fitKey = key; this.layout = 'straight'; this.fit(); }
    this.dirty = true;
  };
  installDoorStair(K, { ...H, MAT });
}
