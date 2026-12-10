// 3D межкомнатных дверей и лестниц. Подмешивается в KitchenScene вместе с корпусной мебелью.
import * as THREE from './vendor/three.module.min.js';
import { FINISHES, WALL_COLORS } from './config.js';
import { find } from './model.js';
import { doorLayout, stairLayout, SMETALS } from './doorstair.js';

export function installDoorStair(K, H) {
  const { box, cyl, decorMat, FIXED, handleMat, glowMat, label, floorTexture, lathe, vaseWithBranches, DECO, mm, FT, MAT } = H;

  // Брус между двумя точками (м): length вдоль линии, sy — высота сечения, sz — толщина
  const beam = (p0, p1, sy, sz, mat) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const h = Math.hypot(dx, dz), L = Math.hypot(h, dy);
    const g = new THREE.Group();
    g.position.set((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
    g.rotation.y = Math.atan2(-dz, dx);
    const m = box(L, sy, sz, mat, 0, 0, 0);
    m.rotation.z = Math.atan2(dy, h);
    g.add(m);
    return g;
  };
  // Стеклянная панель-параллелограмм: низ по линии p0→p1, вертикальные края, высота hh
  const glassPanel = (p0, p1, hh, mat) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], h = Math.hypot(dx, dz);
    const sh = new THREE.Shape();
    sh.moveTo(-h / 2, -dy / 2); sh.lineTo(h / 2, dy / 2); sh.lineTo(h / 2, dy / 2 + hh); sh.lineTo(-h / 2, -dy / 2 + hh); sh.lineTo(-h / 2, -dy / 2);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }), mat);
    const g = new THREE.Group();
    g.position.set((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
    g.rotation.y = Math.atan2(-dz, dx);
    m.position.z = -0.005;
    g.add(m);
    return g;
  };

  // Общая подготовка сцены: стены, пол, материалы, параметры для студии рендера
  K.prototype._dsBase = function (s, widthMm, topMm, ceilingMin = 0) {
    const f = s.furn, dg = s.design;
    const fin = FINISHES[f.finishF] || FINISHES.matte;
    FIXED.wall.color.set(find(WALL_COLORS, dg.wall).hex);
    this.floor.material.map = floorTexture(dg.floor);
    this.floor.material.needsUpdate = true;
    const facadeM = decorMat(f.facadeDecor, { rough: fin.rough });
    const ceiling = Math.max(mm(s.dims.ceiling || 2700), mm(topMm) + 0.25, ceilingMin);
    const c = {
      D: 0.3, TOP: mm(topMm), UB: 0, UH: 0, counter: 0.95, uppers: false, ceiling, P: 0,
      style: f.style, rough: fin.rough, decor: f.facadeDecor, decorUp: f.facadeDecor, rLow: 0, rUp: 0,
      handleType: 'none', hLen: 0.128, hOrient: 'v', hAt: 1.0, metalBox: false, lift: 'flap',
      M: { ...FIXED, body: facadeM, facade: facadeM, facadeUp: facadeM, handle: handleMat(f.handleFinish) },
    };
    c.fx = (parent, cc, w, h, x, y, z, glass) => this._fxFront(parent, cc, w, h, x, y, z, glass);
    const Lw = Math.max(4200, widthMm + 2600);
    const wall = { key: 'A', start: [-Lw / 2, 0], dir: [1, 0], n: [0, 1], offset0: (Lw - widthMm) / 2, length: Lw, usable: Lw, used: widthMm, mods: [], ups: null, upUsed: 0 };
    this._walls = [wall]; this._c = c; this._islandBox = null; this._islandGroup = null; this._furn = true; this._dsKind = ceilingMin ? 'stair' : 'door';
    const g = this._place(wall, Lw / 2);
    return { f, dg, c, g, ceiling, Lw, facadeM };
  };
  K.prototype._dsFinish = function (key) {
    if (this.evening) this.setMood(true);
    if (this.hlId) this.highlight(this.hlId);
    this.applyOpen();
    if (key !== this.fitKey) { this.fitKey = key; this.layout = 'straight'; this.fit(); }
    this.dirty = true;
  };

  // ── Дверь ──────────────────────────────────────────────────
  K.prototype._buildDoor = function (s) {
    const L = doorLayout(s.furn);
    const { f, dg, c, g, ceiling, Lw, facadeM } = this._dsBase(s, L.openW, L.topY);
    const D = mm(f.D), oW = mm(L.openW), oH = mm(L.openH), W = mm(L.W), Hd = mm(L.H);
    const wallM = FIXED.wall;
    // стена с проёмом: передняя плоскость — z = D
    const side = (mm(Lw) - oW) / 2;
    for (const sx of [-1, 1]) { const m = box(side, ceiling, D, wallM, sx * (oW / 2 + side / 2), ceiling / 2, D / 2); m.userData.noFit = true; g.add(m); }
    { const m = box(oW, ceiling - oH, D, wallM, 0, oH + (ceiling - oH) / 2, D / 2); m.userData.noFit = true; g.add(m); }
    const mold = box(mm(Lw), 0.045, 0.03, FIXED.molding, 0, ceiling - 0.0225, D + 0.015); mold.userData.noFit = true; g.add(mold);
    const plinthB = box(mm(Lw) / 2 - oW / 2 - 0.08, 0.08, 0.014, FIXED.molding, 0, 0.04, D + 0.007);
    for (const sx of [-1, 1]) { const m = plinthB.clone(); m.position.x = sx * (oW / 2 + 0.08 + (mm(Lw) / 2 - oW / 2 - 0.08) / 2); m.userData.noFit = true; g.add(m); }
    // соседняя комната за проёмом
    const back = new THREE.Mesh(new THREE.PlaneGeometry(4, ceiling), new THREE.MeshStandardMaterial({ color: '#d8cdbd', roughness: 1 }));
    back.position.set(0, ceiling / 2, -2.2); back.userData.noFit = true; g.add(back);
    const backFloor = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.3), this.floor.material);
    backFloor.rotation.x = -Math.PI / 2; backFloor.position.set(0, 0.001, -1.1); backFloor.userData.noFit = true; g.add(backFloor);
    // коробка и наличники
    const fr = mm(L.frame), cas = mm(L.casing), slide = L.leaves[0].slide;
    if (f.dFrame === 'hidden') {
      for (const sx of [-1, 1]) g.add(box(0.006, Hd + 0.006, D, MAT.profile, sx * (W / 2 + 0.003), Hd / 2, D / 2));
      g.add(box(W + 0.012, 0.006, D, MAT.profile, 0, Hd + 0.003, D / 2));
    } else if (!slide || L.leaves[0].pocket) {
      for (const sx of [-1, 1]) g.add(box(fr, Hd + fr, D + 0.004, facadeM, sx * (W / 2 + 0.003 + fr / 2), (Hd + fr) / 2, D / 2));
      g.add(box(W + 2 * fr + 0.006, fr, D + 0.004, facadeM, 0, Hd + 0.003 + fr / 2, D / 2));
    }
    if (cas) for (const zz of [D + 0.006, -0.006]) {
      const ix = slide && !L.leaves[0].pocket ? oW / 2 : W / 2 + 0.003 + fr, top = slide && !L.leaves[0].pocket ? oH : Hd + 0.003 + fr;
      for (const sx of [-1, 1]) g.add(box(cas, top + cas, 0.012, facadeM, sx * (ix + cas / 2 - 0.01), (top + cas) / 2, zz));
      g.add(box(2 * ix + 2 * cas - 0.02, cas, 0.012, facadeM, 0, top + cas / 2 - 0.01, zz));
    }
    // полотна
    const lt = 0.042, hm = c.M.handle;
    const leafGroup = (lw, l) => {
      const lg = new THREE.Group();
      const gl = l.glass;
      if (!gl) {
        lg.add(box(lw, Hd, lt - FT, facadeM, 0, Hd / 2, -FT / 2));
        this._front(lg, c, lw, Hd, 0, Hd / 2, lt / 2 - FT / 2);
      } else {
        const gx0 = mm(gl.x0) - lw / 2, gx1 = mm(gl.x1) - lw / 2, gy0 = mm(gl.y0), gy1 = mm(gl.y1);
        const M = f.dGlass === 'grid' ? MAT.profile : facadeM;
        lg.add(box(gx0 + lw / 2, Hd, lt, M, (-lw / 2 + gx0) / 2, Hd / 2, 0));
        lg.add(box(lw / 2 - gx1, Hd, lt, M, (gx1 + lw / 2) / 2, Hd / 2, 0));
        lg.add(box(gx1 - gx0, gy0, lt, M, (gx0 + gx1) / 2, gy0 / 2, 0));
        lg.add(box(gx1 - gx0, Hd - gy1, lt, M, (gx0 + gx1) / 2, (gy1 + Hd) / 2, 0));
        const pane = box(gx1 - gx0, gy1 - gy0, 0.008, f.dGlass === 'grid' ? MAT.glassClear : new THREE.MeshStandardMaterial({ color: '#eef1f0', roughness: 0.6, transparent: true, opacity: 0.75 }), (gx0 + gx1) / 2, (gy0 + gy1) / 2, 0);
        pane.castShadow = false;
        lg.add(pane);
        if (gl.grid) {
          lg.add(box(0.025, gy1 - gy0, lt, MAT.profile, (gx0 + gx1) / 2, (gy0 + gy1) / 2, 0));
          for (let k = 1; k < 4; k++) lg.add(box(gx1 - gx0, 0.025, lt, MAT.profile, (gx0 + gx1) / 2, gy0 + ((gy1 - gy0) * k) / 4, 0));
        }
      }
      return lg;
    };
    const handleAt = (lg, x, sideSign) => { // sideSign: в какую сторону от розетки смотрит ручка
      for (const zs of [1, -1]) {
        const zf = zs * (lt / 2 + 0.006);
        if (f.dHandle === 'pull') { lg.add(box(0.018, 0.6, 0.018, hm, x, 1.0, zf + zs * 0.04)); for (const dy of [-0.27, 0.27]) lg.add(box(0.012, 0.012, 0.04, hm, x, 1.0 + dy, zf + zs * 0.02)); continue; }
        if (f.dHandle === 'flush') { lg.add(box(0.03, 0.16, 0.004, MAT.plasticDark, x, 1.0, zf - zs * 0.004)); continue; }
        const ros = f.dHandle === 'minimal' ? box(0.05, 0.05, 0.008, hm, x, 1.0, zf) : cyl(0.026, 0.026, 0.008, hm, x, 1.0, zf, 24);
        if (f.dHandle !== 'minimal') ros.rotation.x = Math.PI / 2;
        lg.add(ros);
        lg.add(box(0.012, 0.012, 0.05, hm, x, 1.0, zf + zs * 0.025));
        lg.add(box(0.13, f.dHandle === 'minimal' ? 0.01 : 0.017, 0.017, hm, x + sideSign * 0.06, 1.0, zf + zs * 0.05));
        if (f.dLock === 'wc' || f.dLock === 'key') { const k = cyl(0.016, 0.016, 0.008, hm, x, 0.86, zf, 20); k.rotation.x = Math.PI / 2; lg.add(k); }
      }
    };
    const zLeaf = f.dFrame === 'hidden' ? D - lt / 2 - 0.002 : D - lt / 2 - 0.004;
    for (const l of L.leaves) {
      const lw = mm(l.x1 - l.x0);
      if (l.slide) {
        const sg = new THREE.Group();
        const x = mm((l.x0 + l.x1) / 2) - W / 2, z = l.pocket ? D / 2 : D + 0.03;
        sg.position.set(x, 0.006, z);
        sg.add(leafGroup(lw, l));
        const hx = (f.dSide === 'R' ? -1 : 1) * (lw / 2 - 0.06);
        handleAt(sg, hx, 0);
        g.add(sg);
        if (!l.pocket) { // механизм: короб над проёмом в цвет полотна
          g.add(box(lw * 2 + 0.1, 0.07, 0.06, facadeM, (f.dSide === 'R' ? 1 : -1) * (lw / 2), Hd + 0.06, D + 0.035));
        }
        this.slides.push({ g: sg, x, dx: (f.dSide === 'R' ? 1 : -1) * lw * (l.pocket ? 0.92 : 0.98) });
        continue;
      }
      const left = l.hinge === 'L';
      const pivot = new THREE.Group();
      const hx = mm(left ? l.x0 : l.x1) - W / 2;
      pivot.position.set(hx, 0.004, zLeaf);
      g.add(pivot);
      const lg = leafGroup(lw - 0.004, l);
      lg.position.x = left ? lw / 2 : -lw / 2;
      pivot.add(lg);
      if (f.dHinge === 'butt') for (const y of (L.H > 2150 ? [0.25, Hd / 2, Hd - 0.25] : [0.25, Hd - 0.25])) pivot.add(box(0.012, 0.1, 0.02, hm, 0, y, lt / 2));
      handleAt(lg, (left ? 1 : -1) * (lw / 2 - 0.065), left ? -1 : 1);
      this.doors.push({ pivot, sign: left ? 1 : -1 }); // межкомнатная дверь открывается внутрь проёма
    }
    // декор: ваза у стены
    if (dg.decorItems) {
      const big = new THREE.Group();
      big.add(lathe([[0, 0], [0.13, 0], [0.17, 0.12], [0.16, 0.34], [0.1, 0.5], [0.09, 0.56], [0, 0.56]], DECO.clay, 0, 0, 0));
      const br = vaseWithBranches(0, 0.36, 0, 11); br.scale.setScalar(1.9); big.add(br);
      big.position.set(oW / 2 + cas + 0.75, 0, D + 0.3);
      big.traverse(o => { o.userData.noFit = true; });
      g.add(big);
    }
    const lw2 = label(`${f.W} мм`, true); lw2.position.set(0, Hd + 0.12, D + 0.1); this.dims.add(lw2);
    const lh = label(`${f.H} мм`); lh.position.set(W / 2 + cas + 0.18, Hd / 2, D + 0.05); this.dims.add(lh);
    const ld = label(`стена ${f.D}`); ld.position.set(-W / 2 - cas - 0.25, 0.3, D / 2); this.dims.add(ld);
    this.lamp.position.set(0, ceiling - 0.25, 1.6);
    this._dsFinish(`door|${f.type}|${f.W}|${f.H}|${f.D}|${f.dLeaf}`);
  };

  // ── Лестница ───────────────────────────────────────────────
  K.prototype._buildStair = function (s) {
    const L = stairLayout(s.furn);
    const { f, dg, c, g, ceiling, Lw } = this._dsBase(s, L.len + 1200, L.H + 250, mm(L.H) + 2.6);
    c.D = mm(L.depth);
    const X = v => mm(v) - mm(L.len) / 2, Z = mm, Y = mm;
    const T = mm(L.T), rise = mm(L.rise);
    const treadM = decorMat(f.sTread, { rough: 0.5 });
    const metalM = new THREE.MeshStandardMaterial({ color: find(SMETALS, f.sMetal).color, roughness: 0.45, metalness: f.sMetal === 'white' ? 0.1 : 0.5 });
    // стена за лестницей
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(mm(Lw) + 0.002, ceiling), FIXED.wall);
    plane.position.set(0, ceiling / 2, -0.001); plane.receiveShadow = true; plane.userData.noFit = true; g.add(plane);
    { const m = box(mm(Lw), 0.045, 0.03, FIXED.molding, 0, ceiling - 0.0225, 0.015); m.userData.noFit = true; g.add(m); }
    // ступени и площадки
    for (const st of L.steps) {
      g.add(box(Z(st.x1 - st.x0), T, Z(st.z1 - st.z0), treadM, (X(st.x0) + X(st.x1)) / 2, Y(st.y) - T / 2, (Z(st.z0) + Z(st.z1)) / 2));
      if (f.sRiser === 'closed') {
        const rh = rise - T, yy = Y(st.y) - T - rh / 2;
        if (st.dir === 'x') g.add(box(0.018, rh, Z(st.z1 - st.z0), FIXED.molding, X(st.x0) + 0.03, yy, (Z(st.z0) + Z(st.z1)) / 2));
        else if (st.dir === '-x') g.add(box(0.018, rh, Z(st.z1 - st.z0), FIXED.molding, X(st.x1) - 0.03, yy, (Z(st.z0) + Z(st.z1)) / 2));
        else g.add(box(Z(st.x1 - st.x0), rh, 0.018, FIXED.molding, (X(st.x0) + X(st.x1)) / 2, yy, Z(st.z1) - 0.03));
      }
      if (f.sLed) { // подсветка у стены под ступенью
        const along = st.dir === 'z';
        const gx = along ? X(st.x0) + 0.02 : (X(st.x0) + X(st.x1)) / 2, gz = along ? (Z(st.z0) + Z(st.z1)) / 2 : Z(st.z0) + 0.02;
        g.add(box(along ? 0.01 : 0.18, 0.008, along ? 0.18 : 0.01, glowMat('#ffd8a0'), gx, Y(st.y) - T - 0.006, gz));
      }
    }
    for (const l of L.landings) {
      g.add(box(Z(l.x1 - l.x0), T, Z(l.z1 - l.z0), treadM, (X(l.x0) + X(l.x1)) / 2, Y(l.y) - T / 2, (Z(l.z0) + Z(l.z1)) / 2));
      if (f.sFrame !== 'console') for (const [px, pz] of [[l.x0, l.z0], [l.x1, l.z0], [l.x0, l.z1], [l.x1, l.z1]]) {
        const ins = 0.06, x = X(px) + (px === l.x0 ? ins : -ins), z = Z(pz) + (pz === l.z0 ? ins : -ins);
        g.add(f.sFrame === 'wood' ? box(0.09, Y(l.y) - T, 0.09, treadM, x, (Y(l.y) - T) / 2, z) : box(0.08, Y(l.y) - T, 0.08, metalM, x, (Y(l.y) - T) / 2, z));
      }
    }
    // каркас по маршам
    const P = (p, dy = 0, dx = 0, dz = 0) => [X(p[0]) + dx, Y(p[1]) + rise + dy, Z(p[2]) + dz];
    for (const fl of L.flights) {
      if (!fl.k) continue;
      const along = fl.dir === 'z';
      const half = mm(L.W) / 2 - 0.06;
      const sides = f.sFrame === 'mono' ? [0] : [-half, half];
      for (const o of sides) {
        const dx = along ? o : 0, dz = along ? 0 : o;
        if (f.sFrame === 'stringer') g.add(beam(P(fl.a, -T - 0.13, dx, dz), P(fl.b, -T - 0.13, dx, dz), 0.24, 0.012, metalM));
        else if (f.sFrame === 'mono') g.add(beam(P(fl.a, -T - 0.12, dx, dz), P(fl.b, -T - 0.12, dx, dz), 0.2, 0.12, metalM));
        else if (f.sFrame === 'wood') { const o2 = o + Math.sign(o) * 0.05; g.add(beam(P(fl.a, -T / 2 - 0.02, along ? o2 : 0, along ? 0 : o2), P(fl.b, -T / 2 - 0.02, along ? o2 : 0, along ? 0 : o2), 0.3, 0.05, treadM)); }
      }
    }
    // ограждение
    const railM = f.sRail === 'wood' ? treadM : metalM;
    const glassM = new THREE.MeshStandardMaterial({ color: '#bcd6d4', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.5, depthWrite: false });
    const railRun = (p0, p1) => {
      const hh = 0.9;
      if (f.sRail === 'none') return;
      if (f.sRail === 'glass') { const gp = glassPanel([p0[0], p0[1] - 0.05, p0[2]], [p1[0], p1[1] - 0.05, p1[2]], hh, glassM); g.add(gp); }
      const n = Math.max(2, Math.round(Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) / (f.sRail === 'bars' ? 0.11 : f.sRail === 'wood' ? 0.22 : 1.1)));
      if (f.sRail !== 'glass') for (let i = 0; i <= n; i++) {
        const t = i / n, x = p0[0] + (p1[0] - p0[0]) * t, y = p0[1] + (p1[1] - p0[1]) * t, z = p0[2] + (p1[2] - p0[2]) * t;
        if (f.sRail === 'bars') g.add(cyl(0.006, 0.006, hh, railM, x, y + hh / 2, z, 8));
        else if (f.sRail === 'wood') g.add(box(0.04, hh, 0.04, railM, x, y + hh / 2, z));
        else g.add(box(0.04, hh + 0.05, 0.04, railM, x, y + hh / 2, z));
      }
      if (f.sRail === 'cable') for (let k = 1; k <= 6; k++) g.add(beam([p0[0], p0[1] + k * 0.13, p0[2]], [p1[0], p1[1] + k * 0.13, p1[2]], 0.004, 0.004, MAT.steel));
      g.add(beam([p0[0], p0[1] + hh + 0.02, p0[2]], [p1[0], p1[1] + hh + 0.02, p1[2]], 0.045, 0.05, f.sRail === 'glass' || f.sRail === 'wood' ? treadM : railM));
    };
    for (const fl of L.flights) {
      if (!fl.k) continue;
      const along = fl.dir === 'z';
      const offs = [];
      if (along) { offs.push(mm(L.W) / 2 - 0.03); if (f.sRailSide === 'both') offs.push(-mm(L.W) / 2 + 0.03); }
      else { offs.push(mm(L.W) / 2 - 0.03); if (f.sRailSide === 'both' && fl.z0 > 0) offs.push(-mm(L.W) / 2 + 0.03); }
      for (const o of offs) railRun(P(fl.a, 0, along ? o : 0, along ? 0 : o), P(fl.b, 0, along ? o : 0, along ? 0 : o));
      if (f.sRailSide === 'both' && !along && fl.z0 === 0) { // поручень на стене
        const a = P(fl.a, 0.9, 0, -mm(L.W) / 2 + 0.06), b = P(fl.b, 0.9, 0, -mm(L.W) / 2 + 0.06);
        g.add(beam(a, b, 0.045, 0.05, treadM));
      }
    }
    // перекрытие второго этажа над выходом с лестницы
    const ar = L.arrive, slabT = 0.22;
    const sx0 = X(ar.x0), sx1 = X(ar.x1), sz1 = Math.max(Z(ar.z1), mm(L.depth) * 0.6);
    g.add(box(sx1 - sx0, slabT, sz1, FIXED.molding, (sx0 + sx1) / 2, Y(L.H) - slabT / 2, sz1 / 2));
    g.add(box(sx1 - sx0, 0.012, sz1, treadM, (sx0 + sx1) / 2, Y(L.H) + 0.006, sz1 / 2));
    railRun([sx0 + 0.02, Y(L.H), sz1 - 0.03], [sx1, Y(L.H), sz1 - 0.03]);
    // декор
    if (dg.decorItems) {
      const big = new THREE.Group();
      big.add(lathe([[0, 0], [0.13, 0], [0.17, 0.12], [0.16, 0.34], [0.1, 0.5], [0.09, 0.56], [0, 0.56]], DECO.clay, 0, 0, 0));
      const br = vaseWithBranches(0, 0.36, 0, 11); br.scale.setScalar(1.9); big.add(br);
      const first = L.steps[0];
      big.position.set(X(first.x0) - 0.55, 0, Z(first.z1) + 0.1);
      big.traverse(o => { o.userData.noFit = true; });
      g.add(big);
    }
    const lh = label(`${f.H} мм`); lh.position.set(X(L.len) + 0.3, Y(L.H) / 2, 0.2); this.dims.add(lh);
    const ll = label(`${Math.round(L.len)} мм`, true); ll.position.set(0, 0.12, mm(L.depth) + 0.3); this.dims.add(ll);
    const ln = label(`${L.n} × ${Math.round(L.rise)} мм`); ln.position.set(X(L.steps[0].x0), Y(L.steps[0].y) + 0.25, Z(L.steps[0].z1)); this.dims.add(ln);
    this.lamp.position.set(0, ceiling - 0.25, 1.6);
    this._dsFinish(`stair|${f.type}|${f.W}|${f.H}|${f.sShape}|${f.sTurn}`);
  };
}
