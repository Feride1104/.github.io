// 3D корпусной мебели. Подмешивается в KitchenScene: использует те же фасады, ручки,
// материалы и студию рендера (комната, окно, аниматик работают как для кухни).
import * as THREE from './vendor/three.module.min.js';
import { FINISHES, HANDLES, RUNNERS, WALL_COLORS } from './config.js';
import { find } from './model.js';
import { furnLayout, CELLS } from './furniture.js';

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
    this._walls = [wall]; this._c = c; this._islandBox = null; this._islandGroup = null; this._furn = true;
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
        const cy0 = mm(q.y0), ch = mm(q.h), def = CELLS[q.k], open = !def.front;
        if (j < cl.cells.length - 1) cg.add(box(cw, t, Din - 0.004, bodyM, cx, cy0 + ch + t / 2, (Din - 0.004) / 2));
        if (open && f.niche !== 'same') cg.add(box(cw, ch, 0.003, nicheM, cx, cy0 + ch / 2, 0.0055));
        const ns = def.n && q.k !== 'drawers' ? q.n || 0 : 0;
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
        if (L.sliding && q.k === 'drawers') { // внутренние ящики за дверями-купе
          const k = q.n || 1;
          const ci = { ...c, handleType: 'none' }; // за дверями-купе ручки не нужны — фрезерованный захват
          for (let d = 0; d < k; d++) this._drawer(cg, ci, cx - cw / 2, cw, cy0 + (ch * d) / k, ch / k, Din - FT);
        }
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
        if (open && dg.decorItems && !def.rod && q.k !== 'hooks' && q.k !== 'seat') {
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
      if (fr.kind === 'drawer') this._drawer(cg, c, x0, w, fy, fh, z);
      else if (fr.kind === 'flap' || fr.kind === 'lift' || fr.kind === 'shoe') {
        this._fFlap(cg, c, x0, w, fy, fh, z, fr.kind);
        if (fr.kind === 'shoe') { const sh = box(w - 0.04, 0.012, Math.min(Dc - 0.06, 0.22), bodyM, x0 + w / 2, fy + fh * 0.35, Dc - 0.14); sh.rotation.x = -0.5; cg.add(sh); }
      } else this._door(cg, c, x0, w, fy, fh, z, fr.hinge === 'L', fy > 1.3, fr.kind === 'glass' ? true : fr.kind === 'mirror' ? 'mirror' : false, false);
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
}
