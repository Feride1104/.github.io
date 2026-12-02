// 3D-сцена гарнитура на three.js. Всё строится из коробок по текущему состоянию.
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { DECORS, FACADES, FINISHES, TOPS, RUNNERS, LIFTS } from './config.js';
import { geometry, heights, find, LIFT_MAX_H } from './model.js';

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
  const key = `${id}|${rough}|${rot}|${flutes}`;
  if (matCache.has(key)) return matCache.get(key);
  const decor = DECORS.find(d => d.id === id) || DECORS[0];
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
  glass: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.15, metalness: 0.2 }),
  burner: new THREE.MeshStandardMaterial({ color: '#3d3d3d', roughness: 0.5 }),
  handle: new THREE.MeshStandardMaterial({ color: '#262626', roughness: 0.4, metalness: 0.5 }),
  fridge: new THREE.MeshStandardMaterial({ color: '#e2e3e4', roughness: 0.35, metalness: 0.25 }),
  wall: new THREE.MeshStandardMaterial({ color: '#f1e8dc', roughness: 1 }),
  apronGlass: new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.1, metalness: 0.1 }),
  tray: new THREE.MeshStandardMaterial({ color: '#e7e4df', roughness: 0.6 }),
  trayMetal: new THREE.MeshStandardMaterial({ color: '#9c9fa3', roughness: 0.35, metalness: 0.6 }),
  frame: new THREE.MeshStandardMaterial({ color: '#3a3b3d', roughness: 0.35, metalness: 0.6 }),
  pane: new THREE.MeshStandardMaterial({ color: '#d7e6e6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38 }),
};

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f5ecdc';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#efe4d1';
  g.fillRect(0, 0, 128, 128);
  g.fillRect(128, 128, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(20, 20);
  return t;
}

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.001), Math.max(h, 0.001), Math.max(d, 0.001)), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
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
    el.appendChild(r.domElement);

    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#f7efe4');
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);

    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.maxPolarAngle = Math.PI * 0.495;
    c.minDistance = 1.2;
    c.maxDistance = 14;
    c.addEventListener('change', () => (this.dirty = true));

    scene.add(new THREE.HemisphereLight('#fffaf3', '#cdbfae', 1.7));
    const sun = this.sun = new THREE.DirectionalLight('#ffffff', 2.1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
    scene.add(sun, sun.target);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    this.root = new THREE.Group();
    this.dims = new THREE.Group();
    this.dims.visible = false;
    scene.add(this.root, this.dims);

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
    if (this.fitKey) this.fit();
    this.dirty = true;
  }

  setOpen(on) { this.openTarget = on ? 1 : 0; }
  setDims(on) { this.dims.visible = on; this.dirty = true; }

  applyOpen() {
    const t = this.open;
    const e = t * t * (3 - 2 * t);
    for (const d of this.doors) d.pivot.rotation.y = d.sign * e * 1.65;
    for (const d of this.drawers) d.group.position.z = e * d.travel;
    for (const d of this.lifts) {
      if (d.kind === 'lift') { d.pivot.position.y = d.y + e * d.h * 0.92; d.pivot.position.z = d.z + e * 0.03; }
      else d.pivot.rotation.x = -e * 1.4;
    }
  }

  _clear() {
    for (const g of [this.root, this.dims]) {
      g.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); }
      });
      g.clear();
    }
    this.doors = [];
    this.drawers = [];
    this.lifts = [];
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
    const d = s.dims, f = s.finish;
    const top = find(TOPS, f.topMat);
    const fin = FINISHES[f.facadeFinish] || FINISHES.matte;
    const H = heights(d, top.thickness);
    const lift = find(LIFTS, s.hw.lift);
    const c = {
      P: mm(d.plinth), LH: mm(d.lowerH), D: mm(d.depth), T: mm(top.thickness),
      UB: mm(H.upperBottom), UH: mm(H.upperH), MH: mm(H.mezzH), TOP: mm(H.top), UD: mm(d.upperD), AH: mm(d.apron),
      uppers: d.uppers, handle: s.hw.handle,
      style: f.facadeStyle, glass: f.glassUppers, rough: fin.rough, decor: f.facadeDecor,
      lift: lift.kind, metalBox: find(RUNNERS, s.hw.runner).box,
      M: {
        body: decorMat(f.bodyDecor),
        facade: decorMat(f.facadeDecor, { rough: fin.rough }),
        top: decorMat(f.topDecor, { rough: 0.45, rot: true }),
        apron: f.apron === 'glass' ? FIXED.apronGlass : f.apron === 'panel' ? decorMat(f.topDecor, { rough: 0.45 }) : null,
        ...FIXED,
      },
    };
    const upperTop = c.TOP;
    const toCeiling = d.uppers && d.upperMode !== 'standard';
    const walls = geometry(s);

    for (const w of walls) {
      // стена комнаты
      const wh = toCeiling ? mm(d.ceiling) : Math.max(2.6, upperTop + 0.25);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(mm(w.length) + 0.002, wh), c.M.wall);
      plane.position.copy(this._worldAt(w, w.length / 2, -0.001, wh / 2));
      plane.rotation.y = Math.atan2(w.n[0], w.n[1]);
      plane.receiveShadow = true;
      this.root.add(plane);

      for (const m of w.mods) this._module(c, w, m);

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
    const hl = label(`${H.counter} мм`);
    hl.position.copy(this._worldAt(walls[0], walls[0].length + 120, 0.3, c.P + c.LH + c.T));
    this.dims.add(hl);

    this.applyOpen();
    const key = `${s.layout}|${s.lengths.A}|${s.lengths.B}|${s.lengths.C}`;
    if (key !== this.fitKey) { this.fitKey = key; this.layout = s.layout; this.fit(); }
    this.dirty = true;
  }

  fit() {
    const b = new THREE.Box3().setFromObject(this.root);
    if (b.isEmpty()) return;
    const sphere = b.getBoundingSphere(new THREE.Sphere());
    const ctr = sphere.center.clone();
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const dist = (sphere.radius / Math.sin(Math.min(vFov, hFov) / 2)) * 0.8;
    const dir = new THREE.Vector3(...({ straight: [0.45, 0.42, 1], L: [0.62, 0.5, 1], U: [0.08, 0.8, 1] }[this.layout] || [0.6, 0.5, 1])).normalize();
    ctr.y *= 0.8;
    this.camera.position.copy(ctr).addScaledVector(dir, dist);
    this.controls.target.copy(ctr);
    this.controls.maxDistance = dist * 2;
    this.sun.position.set(ctr.x - 2.5, 6, ctr.z + 4.5);
    this.sun.target.position.copy(ctr);
    this.controls.update();
    this.dirty = true;
  }

  resetView() { this.fit(); }

  _module(c, w, m) {
    const g = this._place(w, m.offset + m.w / 2);
    const W = mm(m.w);
    if (m.type === 'fridge') return this._fridge(g, c, W);
    if (m.type === 'tall') return this._tall(g, c, W);
    this._lower(g, c, W, m);
    if (c.uppers) this._upper(g, c, W, m);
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
    this._carcass(g, W, LH, CD, P, M.body, m.type === 'doors' || m.type === 'open' || m.type === 'corner' ? 1 : 0);

    let fh = LH;
    if (c.handle === 'gola' && m.type !== 'open') {
      g.add(box(W, 0.035, 0.02, M.handle, 0, P + LH - 0.0175, CD - 0.01));
      fh -= 0.035;
    }
    switch (m.type) {
      case 'doors':
      case 'sink':
        this._doors(g, c, -W / 2, W, P, fh, CD);
        break;
      case 'drawers': {
        let y = P;
        for (const k of [0.375, 0.375, 0.25]) { this._drawer(g, c, -W / 2, W, y, fh * k, CD); y += fh * k; }
        break;
      }
      case 'cooktop': {
        const ov = Math.min(0.595, fh - 0.1);
        this._drawer(g, c, -W / 2, W, P, fh - ov, CD);
        g.add(box(W - 2 * GAP, ov - 2 * GAP, FT, M.glass, 0, P + fh - ov / 2, CD + FT / 2));
        g.add(box(W * 0.7, 0.016, 0.02, M.steel, 0, P + fh - 0.06, CD + FT + 0.02));
        g.add(box(W - 0.06, 0.008, 0.002, M.steelDark, 0, P + fh - 0.11, CD + FT + 0.001));
        break;
      }
      case 'dishwasher':
        this._front(g, c, W - 2 * GAP, fh - 2 * GAP, 0, P + fh / 2, CD + FT / 2);
        this._handle(g, c, 0, P + fh - 0.06, 'h', W, CD);
        break;
      case 'corner': {
        const len = W - D;
        const a0 = m.cornerSide === 'start' ? D : 0;
        this._doors(g, c, this._region(g, W, a0, len), len, P, fh, CD, true);
        break;
      }
    }

    const TD = D + 0.02;
    g.add(box(W, T, TD, M.top, 0, P + LH + T / 2, TD / 2));
    const ct = P + LH + T;
    if (m.type === 'sink') {
      const sw = Math.min(W - 0.16, 0.62), sd = 0.44;
      g.add(box(sw, 0.004, sd, M.steel, 0, ct + 0.002, TD / 2 + 0.02));
      g.add(box(sw - 0.06, 0.005, sd - 0.06, M.steelDark, 0, ct + 0.003, TD / 2 + 0.02));
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.27, 16), M.steel);
      tap.position.set(0, ct + 0.135, 0.06);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.17, 12), M.steel);
      spout.rotation.x = Math.PI / 2;
      spout.position.set(0, ct + 0.26, 0.06 + 0.085);
      tap.castShadow = spout.castShadow = true;
      g.add(tap, spout);
    }
    if (m.type === 'cooktop') {
      const hw = Math.min(W - 0.04, 0.58);
      g.add(box(hw, 0.006, 0.51, M.glass, 0, ct + 0.003, TD / 2));
      for (const [x, z, r] of [[-0.14, -0.11, 0.08], [0.14, -0.11, 0.065], [-0.14, 0.11, 0.065], [0.14, 0.11, 0.09]]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.002, 32), M.burner);
        b.position.set(x * hw / 0.58, ct + 0.007, TD / 2 + z);
        g.add(b);
      }
    }
    if (M.apron) g.add(box(W, c.AH, 0.006, M.apron, 0, ct + c.AH / 2, 0.003));
  }

  _upper(g, c, W, m) {
    const { UB, UH, MH, UD, M } = c;
    const UCD = UD - FT;
    let y0 = UB, h = UH;
    if (m.type === 'cooktop') {
      h = Math.max(0.3, UH * 0.45);
      y0 = UB + UH - h;
      g.add(box(Math.min(W - 0.02, 0.6), 0.08, UCD + 0.04, M.steel, 0, y0 - 0.04, (UCD + 0.04) / 2));
    }
    this._carcass(g, W, h, UCD, y0, M.body, h > 0.5 ? Math.max(1, Math.round(h / 0.4) - 1) : 0);
    if (m.type === 'corner') {
      const len = W - UD;
      const a0 = m.cornerSide === 'start' ? UD : 0;
      this._doors(g, c, this._region(g, W, a0, len), len, y0, h, UCD, true, true);
    } else {
      this._upperFront(g, c, W, y0, h, UCD, m.type !== 'cooktop' && c.glass, m.type === 'cooktop');
    }
    if (MH > 0.05) {
      this._carcass(g, W, MH, UCD, UB + UH, M.body, 0);
      this._upperFront(g, c, W, UB + UH, MH, UCD, false, false);
    }
  }

  // Фасад верхнего шкафа: подъёмник (одна створка) или дверцы
  _upperFront(g, c, W, y0, h, z, glass, single) {
    if (c.lift !== 'none' && h * 1000 <= LIFT_MAX_H) return this._liftDoor(g, c, W, y0, h, z, glass);
    this._doors(g, c, -W / 2, W, y0, h, z, single, true, glass);
  }

  _liftDoor(g, c, W, y0, h, z, glass) {
    const pivot = new THREE.Group();
    const top = y0 + h;
    pivot.position.set(0, top, z);
    g.add(pivot);
    this._front(pivot, c, W - 2 * GAP, h - 2 * GAP, 0, -h / 2, FT / 2, glass);
    this._handle(pivot, c, 0, -h + 0.05, 'h', W, 0);
    this.lifts.push({ pivot, kind: c.lift, y: top, z, h });
  }

  _tall(g, c, W) {
    const { P, LH, D, UB, UH, MH, M } = c;
    const CD = D - FT, TH = c.TOP - P;
    g.add(box(W, P, CD - 0.06, M.plinth, 0, P / 2, (CD - 0.06) / 2));
    this._carcass(g, W, TH, CD, P, M.body, 4);
    this._doors(g, c, -W / 2, W, P, LH, CD);
    this._doors(g, c, -W / 2, W, P + LH, UB + UH - P - LH, CD, false, true);
    if (MH > 0.05) this._doors(g, c, -W / 2, W, UB + UH, MH, CD, false, true);
  }

  _fridge(g, c, W) {
    const { D, UB, UH, M } = c;
    const h = Math.min(UB + UH, 1.9), w = W - 0.02, dp = D - 0.03;
    g.add(box(w, h, dp, M.fridge, 0, h / 2, dp / 2));
    g.add(box(w, 0.006, 0.004, M.handle, 0, h * 0.36, dp + 0.001));
    g.add(box(0.02, 0.32, 0.03, M.steel, w / 2 - 0.06, h * 0.36 + 0.26, dp + 0.015));
    g.add(box(0.02, 0.2, 0.03, M.steel, w / 2 - 0.06, h * 0.36 - 0.16, dp + 0.015));
  }

  _filler(c, w, a, len) {
    const g = this._place(w, a + len / 2);
    const { P, LH, D, T, M } = c, L = mm(len), CD = D - FT;
    g.add(box(L, P, CD - 0.06, M.plinth, 0, P / 2, (CD - 0.06) / 2));
    g.add(box(L, LH, FT, M.facade, 0, P + LH / 2, CD + FT / 2));
    g.add(box(L, T, D + 0.02, M.top, 0, P + LH + T / 2, (D + 0.02) / 2));
    if (M.apron) g.add(box(L, c.AH, 0.006, M.apron, 0, P + LH + T + c.AH / 2, 0.003));
    if (c.uppers) g.add(box(L, c.UH + c.MH, FT, M.facade, 0, c.UB + (c.UH + c.MH) / 2, c.UD - FT / 2));
  }

  _doors(g, c, x0, width, y0, h, z, single = false, upper = false, glass = false) {
    const n = single || width < 0.5 ? 1 : 2;
    const dw = width / n;
    for (let i = 0; i < n; i++) this._door(g, c, x0 + i * dw, dw, y0, h, z, n === 1 || i === 0, upper, glass);
  }

  // Лицевая панель с учётом фрезеровки: гладкая, рамочная (шейкер), рифлёная или витрина со стеклом
  _front(parent, c, w, h, x, y, z, glass = false) {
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
      parent.add(box(w, h, FT, decorMat(c.decor, { rough: c.rough, flutes: Math.max(4, Math.round(w / 0.024)) }), x, y, z));
      return;
    }
    parent.add(box(w, h, FT, c.M.facade, x, y, z));
    if (c.style === 'shaker' && w > 0.14 && h > 0.1) {
      const f = Math.min(0.065, w * 0.16, h * 0.2), t = 0.01, zz = z + FT / 2 + t / 2, M = c.M.facade;
      parent.add(box(w, f, t, M, x, y + h / 2 - f / 2, zz));
      parent.add(box(w, f, t, M, x, y - h / 2 + f / 2, zz));
      parent.add(box(f, h - 2 * f, t, M, x - w / 2 + f / 2, y, zz));
      parent.add(box(f, h - 2 * f, t, M, x + w / 2 - f / 2, y, zz));
    }
  }

  _door(g, c, x0, w, y0, h, z, hingeLeft, upper, glass = false) {
    const pivot = new THREE.Group();
    pivot.position.set(hingeLeft ? x0 + GAP : x0 + w - GAP, 0, z);
    g.add(pivot);
    const cx = hingeLeft ? w / 2 - GAP : -w / 2 + GAP;
    this._front(pivot, c, w - 2 * GAP, h - 2 * GAP, cx, y0 + h / 2, FT / 2, glass);
    const hx = hingeLeft ? w - 0.05 : -w + 0.05;
    this._handle(pivot, c, hx, upper ? y0 + 0.11 : y0 + h - 0.11, 'v', w, 0);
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
    this._handle(grp, c, x0 + w / 2, y0 + h - Math.min(0.06, h / 2), 'h', w, z);
    this.drawers.push({ group: grp, travel: td * 0.85 });
  }

  _handle(parent, c, x, y, orient, w, z) {
    const M = c.M.handle;
    const zf = z + FT + 0.016;
    switch (c.handle) {
      case 'bracket':
        parent.add(orient === 'v' ? box(0.012, 0.16, 0.012, M, x, y, zf) : box(Math.min(0.2, w * 0.4), 0.012, 0.012, M, x, y, zf));
        break;
      case 'rail': {
        const len = orient === 'v' ? 0.22 : Math.min(0.38, w * 0.6);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 12), c.M.steel);
        if (orient === 'h') r.rotation.z = Math.PI / 2;
        r.position.set(x, y, zf);
        r.castShadow = true;
        parent.add(r);
        break;
      }
      case 'knob':
        parent.add(box(0.026, 0.026, 0.022, M, x, y, z + FT + 0.011));
        break;
    }
  }
}
