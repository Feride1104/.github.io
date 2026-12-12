// ================= OMOIKIRI · Nagare — 3D reel (9:16, 17 s) =================
const W = 1080, H = 1920, PI = Math.PI, T = THREE;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const k = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eo = x => 1 - Math.pow(1 - x, 3);
const ei = x => x * x;
const spring = x => x <= 0 ? 0 : 1 - Math.exp(-6 * x) * Math.cos(11 * x);
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const V3 = (x, y, z) => new T.Vector3(x, y, z);

// ---------- renderer ----------
const renderer = new T.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .85;
renderer.outputColorSpace = T.SRGBColorSpace;
const scene = new T.Scene(); scene.background = new T.Color('#1a1412');
const camera = new T.PerspectiveCamera(38, W / H, .02, 60);
const ov = document.getElementById('ov'), g2 = ov.getContext('2d');

function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
function std(o) { return new T.MeshStandardMaterial(o); }
function add(parent, geo, m, x = 0, y = 0, z = 0) { const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me; }
function grp(parent, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; }
const BOX = (w, h, d) => new T.BoxGeometry(w, h, d);
function rbox(w, h, d, r = .01) { // rounded-ish box via extrude
  const s = new T.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new T.ExtrudeGeometry(s, { depth: h - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r * .6, bevelSegments: 3, curveSegments: 6 });
  g.rotateX(-PI / 2); g.translate(0, -(h - 2 * r) / 2, 0); return g;
}

// ---------- environment for reflections ----------
(function env() {
  const es = new T.Scene(); es.background = new T.Color('#2a2420');
  const panel = (w, h, c, x, y, z, ry = 0, rx = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); es.add(m); };
  panel(6, 3, '#fff3e6', 0, 3, -4); panel(4, 4, '#ffffff', 0, 6, 0, 0, PI / 2); panel(3, 2, '#ffd9b0', 4, 2, 0, -PI / 2); panel(3, 2, '#9fb8d8', -4, 2, 1, PI / 2);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .03).texture;
})();

// ---------- textures ----------
const tileTex = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#b0442f'; c.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) { const o = (y % 2) * 128; c.fillStyle = `hsl(${10 + r() * 6},${48 + r() * 8}%,${40 + r() * 6}%)`; c.fillRect(x * 256 - o + 3, y * 64 + 3, 250, 58); c.fillRect(x * 256 - o + 3 + 512, y * 64 + 3, 250, 58); }
  c.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 400; i++) c.fillRect(r() * w, r() * h, 2, 2);
}, [3, 3]);
const stoneTex = canvasTex(1024, 1024, (c, w, h) => {
  c.fillStyle = '#d9d4cc'; c.fillRect(0, 0, w, h); const r = rng(9);
  for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${120 + r() * 60},${115 + r() * 50},${105 + r() * 50},${.08 + r() * .12})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  c.strokeStyle = 'rgba(150,140,130,.25)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); let x = r() * w, y = 0; c.moveTo(x, y); while (y < h) { x += (r() - .5) * 40; y += 30; c.lineTo(x, y); } c.stroke(); }
});
const graniteTex = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#1b1b1d'; c.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 14000; i++) { const v = r(); c.fillStyle = v > .97 ? 'rgba(230,230,230,.5)' : `rgba(${50 + v * 40},${50 + v * 40},${55 + v * 40},.6)`; c.fillRect(r() * w, r() * h, 1.5, 1.5); }
}, [2, 2]);
const woodTex = canvasTex(1024, 256, (c, w, h) => {
  c.fillStyle = '#8a6646'; c.fillRect(0, 0, w, h); const r = rng(11);
  for (let i = 0; i < 160; i++) { c.strokeStyle = `rgba(${60 + r() * 40},${40 + r() * 30},${25 + r() * 20},${.15 + r() * .2})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * h; c.moveTo(0, y); for (let x = 0; x < w; x += 40) c.lineTo(x, y + Math.sin(x * .01 + i) * 6); c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += 256) c.fillRect(x, 0, 3, h);
}, [4, 8]);
const labelTex = canvasTex(1024, 512, (c, w, h) => {
  c.fillStyle = '#e8611a'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#151515'; c.fillRect(w * .36, h * .18, w * .28, h * .64);
  c.fillStyle = '#fff'; c.font = '900 64px U'; c.textAlign = 'center'; c.fillText('NAGARE', w / 2, h * .46);
  c.font = '800 30px U'; c.fillStyle = '#e8611a'; c.fillText('OMOIKIRI', w / 2, h * .62);
});

// ---------- materials ----------
const M = {
  wall: std({ map: tileTex, roughness: .55 }),
  plaster: std({ color: '#e9e2d8', roughness: .9 }),
  floor: std({ map: woodTex, roughness: .6 }),
  stone: std({ map: stoneTex, roughness: .35, metalness: 0 }),
  granite: std({ map: graniteTex, roughness: .45, metalness: .05 }),
  front: std({ color: '#2b2d31', roughness: .55 }),
  frontIn: std({ color: '#3a3532', roughness: .8 }),
  red: new T.MeshPhysicalMaterial({ color: '#c81e26', roughness: .22, metalness: .55, clearcoat: 1, clearcoatRoughness: .08 }),
  chrome: std({ color: '#d8d8d8', roughness: .12, metalness: 1 }),
  black: std({ color: '#151515', roughness: .5, metalness: .3 }),
  orange: new T.MeshPhysicalMaterial({ color: '#e8611a', roughness: .3, metalness: .1, clearcoat: 1, clearcoatRoughness: .15 }),
  label: new T.MeshPhysicalMaterial({ map: labelTex, roughness: .3, clearcoat: .8 }),
  binMetal: std({ color: '#d4d7db', roughness: .45, metalness: .55 }),
  bag: new T.MeshPhysicalMaterial({ color: '#1d2420', roughness: .35, clearcoat: .6 }),
  water: new T.MeshPhysicalMaterial({ color: '#cfe7ff', roughness: .02, metalness: 0, transmission: .6, transparent: true, opacity: .55, thickness: .02 }),
  plant: std({ color: '#3f7a3a', roughness: .7 }),
  pot: std({ color: '#efe9df', roughness: .5 }),
};

// ---------- kitchen ----------
const room = grp(scene);
add(room, new T.PlaneGeometry(12, 12).rotateX(-PI / 2), M.floor, 0, 0, 0);
const wall = add(room, new T.PlaneGeometry(12, 1.5), M.wall, 0, 1.6, -.62); wall.castShadow = false;
add(room, new T.PlaneGeometry(12, 2.2), M.plaster, 0, 3.45, -.62).castShadow = false;
add(room, new T.PlaneGeometry(12, .9), M.plaster, 0, .45, -.63).castShadow = false;
// counter slab with a hole for the sink (sink spans x -.3..3, z -.22..22)
const CT = .9, TH = .04;
const slab = (x0, x1, z0, z1) => add(room, rbox(x1 - x0, TH, z1 - z0, .006), M.stone, (x0 + x1) / 2, CT - TH / 2, (z0 + z1) / 2);
slab(-3.2, -.3, -.6, .62); slab(.3, 1.6, -.6, .62); slab(-.3, .3, -.6, -.22); slab(-.3, .3, .22, .62);
// cabinets
const cab = grp(room);
add(cab, BOX(4.8, .86, 1.15), M.frontIn, -.8, .43, -.03).visible = false;
const cabBody = (x0, x1) => { add(cab, BOX(x1 - x0, .06, 1.1), M.front, (x0 + x1) / 2, .03, -.05); add(cab, BOX(x1 - x0, .7, .02), M.frontIn, (x0 + x1) / 2, .45, -.59); };
cabBody(-3.2, 1.6);
add(cab, BOX(.02, .8, 1.1), M.front, -.61, .46, -.05); add(cab, BOX(.02, .8, 1.1), M.front, .61, .46, -.05);
add(cab, BOX(.02, .8, 1.1), M.front, 1.6, .46, -.05);
// fixed fronts left and right of the sink cabinet
for (let x = -3.2; x < -.62; x += .6) add(cab, rbox(.59, .8, .02, .004), M.front, x + .3, .46, .58);
add(cab, rbox(.98, .8, .02, .004), M.front, 1.11, .46, .58);
// sink cabinet doors (hinged at x=±.6)
const doorL = grp(cab, -.6, .46, .58), doorR = grp(cab, .6, .46, .58);
add(doorL, rbox(.595, .8, .02, .004), M.front, .3, 0, 0); add(doorR, rbox(.595, .8, .02, .004), M.front, -.3, 0, 0);
add(doorL, BOX(.012, .18, .02), M.chrome, .55, .2, .02); add(doorR, BOX(.012, .18, .02), M.chrome, -.55, .2, .02);
// toe-kick floor inside under-sink
add(cab, BOX(1.2, .02, 1.1), M.frontIn, 0, .06, -.05);

// ---------- sink (granite) ----------
const sink = grp(room, 0, 0, 0);
const BB = .68; // bowl bottom
add(sink, BOX(.56, .02, .4), M.granite, 0, BB, 0);
add(sink, BOX(.56, CT - BB, .02), M.granite, 0, (CT + BB) / 2, -.21);
add(sink, BOX(.56, CT - BB, .02), M.granite, 0, (CT + BB) / 2, .21);
add(sink, BOX(.02, CT - BB, .42), M.granite, -.29, (CT + BB) / 2, 0);
add(sink, BOX(.02, CT - BB, .42), M.granite, .29, (CT + BB) / 2, 0);
// rim
for (const [w, d, x, z] of [[.64, .04, 0, -.23], [.64, .04, 0, .23], [.04, .5, -.31, 0], [.04, .5, .31, 0]]) add(sink, BOX(w, .008, d), M.granite, x, CT + .004, z);
const rimHole = add(sink, BOX(.56, .02, .4), M.granite, 0, CT - .006, 0); rimHole.visible = false;
// drain
add(sink, new T.CylinderGeometry(.045, .045, .004, 40), M.chrome, 0, BB + .012, 0);
add(sink, new T.CylinderGeometry(.034, .034, .006, 40), std({ color: '#050505', roughness: .9 }), 0, BB + .013, 0);
// pneumatic button
const btn = grp(room, .42, CT, -.32);
add(btn, new T.CylinderGeometry(.03, .032, .02, 40), M.chrome, 0, .01, 0);
const btnCap = add(btn, new T.CylinderGeometry(.022, .022, .012, 40), M.red, 0, .024, 0);

// ---------- faucet (red, Red Dot style) ----------
const fau = grp(room, 0, CT, -.34);
add(fau, new T.CylinderGeometry(.03, .034, .05, 40), M.red, 0, .025, 0);
const fCurve = new T.CatmullRomCurve3([V3(0, .04, 0), V3(0, .3, 0), V3(0, .5, .02), V3(0, .56, .14), V3(0, .5, .3), V3(0, .42, .33)]);
add(fau, new T.TubeGeometry(fCurve, 80, .016, 24), M.red);
const spout = add(fau, new T.CylinderGeometry(.022, .02, .07, 32), M.red, 0, .39, .33);
add(fau, new T.CylinderGeometry(.016, .016, .004, 32), M.chrome, 0, .353, .33);
const lever = grp(fau, .03, .14, 0);
add(lever, new T.CylinderGeometry(.012, .012, .06, 24).rotateZ(PI / 2), M.red, .03, 0, 0);
add(lever, new T.CylinderGeometry(.006, .006, .09, 16), M.red, .06, .045, 0).rotation.z = -.3;
const OUT = V3(0, CT + .35, -.34 + .33); // water outlet (world)

// ---------- water ----------
const waterTex = canvasTex(64, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,.15)'); g.addColorStop(.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,.15)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rng(2); for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(180,215,255,.7)'; c.fillRect(r() * w, r() * h, 2 + r() * 8, 10 + r() * 40); } }, [1, 2]);
const streamMat = new T.MeshBasicMaterial({ map: waterTex, transparent: true, opacity: .75, color: '#d8ecff', depthWrite: false });
const stream = new T.Mesh(new T.CylinderGeometry(.011, .014, 1, 24, 1, true), streamMat);
room.add(stream);
const swirlTex = canvasTex(512, 512, (c, w, h) => { c.translate(w / 2, h / 2); for (let i = 0; i < 6; i++) { c.rotate(PI / 3); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 10; c.beginPath(); for (let a = 0; a < 5; a += .05) { const r = 20 + a * 45; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); } });
const swirl = new T.Mesh(new T.CircleGeometry(.19, 64).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: swirlTex, transparent: true, opacity: 0, color: '#bfe0ff', depthWrite: false }));
swirl.position.set(0, BB + .03, 0); room.add(swirl);
const pool = new T.Mesh(new T.PlaneGeometry(.55, .39).rotateX(-PI / 2), new T.MeshPhysicalMaterial({ color: '#9cc7ea', roughness: .05, transparent: true, opacity: 0, depthWrite: false }));
pool.position.set(0, BB + .02, 0); room.add(pool);

// ---------- food scraps ----------
const R = rng(42), scraps = [];
const scrapMakers = [
  () => { const g = grp(scene); add(g, new T.CylinderGeometry(.045, .045, .012, 32, 1, false, 0, PI), std({ color: '#f39a1d', roughness: .5 })); add(g, new T.CylinderGeometry(.036, .036, .014, 32, 1, false, 0, PI), std({ color: '#ffc861', roughness: .6 })); return g; },
  () => { const g = grp(scene); add(g, new T.CapsuleGeometry(.015, .09, 6, 16).rotateZ(PI / 2), std({ color: '#f2d04a', roughness: .5 })); add(g, new T.CylinderGeometry(.004, .004, .02, 8).rotateZ(PI / 2), std({ color: '#5a4020' }), .065, 0, 0); return g; },
  () => { const g = grp(scene); add(g, new T.TorusGeometry(.06, .012, 12, 32, PI * .9), std({ color: '#3d8a3a', roughness: .5 })); add(g, new T.TorusGeometry(.05, .006, 8, 32, PI * .9), std({ color: '#f07a7a', roughness: .6 })); return g; },
  () => { const g = grp(scene); add(g, new T.CylinderGeometry(.02, .02, .006, 24), std({ color: '#cfe8a8', roughness: .6 })); add(g, new T.TorusGeometry(.02, .003, 8, 24).rotateX(PI / 2), std({ color: '#2e6b2a' })); return g; },
  () => { const g = grp(scene); add(g, new T.TorusGeometry(.03, .006, 8, 30, PI * 1.6), std({ color: '#9b7146', roughness: .8 })); return g; },
  () => { const g = grp(scene); add(g, new T.SphereGeometry(.025, 24, 12, 0, PI * 2, 0, PI / 2), std({ color: '#f4efe6', roughness: .4, side: T.DoubleSide })); return g; },
  () => { const g = grp(scene); add(g, new T.CylinderGeometry(.012, .012, .05, 16), std({ color: '#f5ead2', roughness: .6 })); add(g, new T.SphereGeometry(.018, 16, 12), std({ color: '#c0262d', roughness: .4 }), 0, .03, 0); add(g, new T.SphereGeometry(.018, 16, 12), std({ color: '#c0262d', roughness: .4 }), 0, -.03, 0); return g; },
  () => { const g = grp(scene); add(g, new T.IcosahedronGeometry(.02, 1), std({ color: '#6a9a3a', roughness: .7 })); return g; },
];
for (let i = 0; i < 22; i++) {
  const g = scrapMakers[i % scrapMakers.length]();
  const ang = R() * PI * 2, rad = .04 + R() * .13;
  scraps.push({ g, t0: 3.5 + i * .11 + R() * .05, sx: (R() - .5) * .5, sz: (R() - .5) * .3, tx: Math.cos(ang) * rad * 1.3, tz: Math.sin(ang) * rad * .9, ty: BB + .025 + (i % 3) * .018, ang, rad, rx: R() * PI, ry: R() * PI, rz: R() * PI, spin: (R() - .5) * 14, gd: R() * .5 });
}

// ---------- trash bin (problem scene) ----------
const binG = grp(room, -1.9, 0, 1.05);
add(binG, new T.CylinderGeometry(.19, .16, .62, 48, 1, true), M.binMetal, 0, .31, 0).material.side = T.DoubleSide;
add(binG, new T.CylinderGeometry(.16, .16, .01, 48), M.binMetal, 0, .005, 0);
const lid = grp(binG, 0, .63, -.19);
add(lid, new T.CylinderGeometry(.195, .195, .02, 48), M.binMetal, 0, .0, .19);
lid.rotation.x = -1.15;
const bagR = rng(7);
for (let i = 0; i < 16; i++) { const a = bagR() * PI * 2, r = bagR() * .12; add(binG, new T.SphereGeometry(.07 + bagR() * .06, 24, 16), M.bag, Math.cos(a) * r, .58 + bagR() * .14, Math.sin(a) * r); }
// overflowing scraps on top
for (let i = 0; i < 9; i++) { const g = scrapMakers[i % scrapMakers.length](); binG.add(g); const a = i / 9 * PI * 2; g.position.set(Math.cos(a) * .1, .74 + (i % 3) * .03, Math.sin(a) * .08); g.rotation.set(i, i * 2, i * 3); }
// fallen scraps and a puddle on the floor
for (let i = 0; i < 4; i++) { const g = scrapMakers[(i * 3) % scrapMakers.length](); binG.add(g); g.position.set(.22 + i * .07, .015, .18 - i * .05); g.rotation.set(PI / 2, i, 0); }
const puddle = add(binG, new T.CircleGeometry(.14, 40).rotateX(-PI / 2), new T.MeshPhysicalMaterial({ color: '#3b3220', roughness: .05, transparent: true, opacity: .7 }), .25, .003, .2); puddle.castShadow = false;
// flies
const flies = [];
for (let i = 0; i < 6; i++) { const f = grp(binG); add(f, new T.SphereGeometry(.012, 12, 8), std({ color: '#111', roughness: .3 })); const wm = new T.MeshBasicMaterial({ color: '#cfd6dd', transparent: true, opacity: .55, side: T.DoubleSide }); const w1 = add(f, new T.PlaneGeometry(.018, .009), wm, .01, .008, 0), w2 = add(f, new T.PlaneGeometry(.018, .009), wm, -.01, .008, 0); flies.push({ f, w1, w2, p: i * 1.7, r: .18 + i * .03, h: .8 + (i % 3) * .08, s: 1.6 + i * .3 }); }
// stink lines
const stinks = [];
for (let i = 0; i < 3; i++) { const pts = []; for (let j = 0; j < 20; j++) pts.push(V3(Math.sin(j * .7 + i) * .03, j * .02, 0)); const m = new T.MeshBasicMaterial({ color: '#9fbf5a', transparent: true, opacity: .0 }); const s = add(binG, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .006, 8), m, -.08 + i * .08, .82, 0); s.castShadow = false; stinks.push(s); }

// ---------- disposer under the sink ----------
const disp = grp(room, 0, 0, 0);
add(disp, new T.CylinderGeometry(.03, .03, BB - .6, 24), M.chrome, 0, (BB + .6) / 2, 0);
add(disp, new T.CylinderGeometry(.085, .085, .05, 48), M.black, 0, .575, 0);
const body = add(disp, new T.CylinderGeometry(.11, .11, .26, 64, 1, true), M.label, 0, .42, 0); body.rotation.y = PI + .35;
add(disp, new T.CylinderGeometry(.112, .112, .018, 64), M.orange, 0, .55, 0);
add(disp, new T.CylinderGeometry(.112, .1, .03, 64), M.orange, 0, .275, 0);
add(disp, new T.CylinderGeometry(.1, .06, .04, 48), M.black, 0, .245, 0);
for (let i = 0; i < 3; i++) add(disp, new T.TorusGeometry(.111, .004, 8, 64).rotateX(PI / 2), M.black, 0, .3 + i * .1, 0);
// outlet pipe to the wall
const pipeC = new T.CatmullRomCurve3([V3(.1, .48, 0), V3(.2, .46, 0), V3(.25, .4, -.2), V3(.25, .38, -.56)]);
add(disp, new T.TubeGeometry(pipeC, 40, .022, 16), M.chrome);
const glowLight = new T.PointLight('#ffd7a8', 0, 1.6, 1.6); glowLight.position.set(.25, .75, .35); room.add(glowLight);

// ---------- decor ----------
const decor = grp(room);
add(decor, new T.CylinderGeometry(.08, .06, .16, 40), M.pot, .95, CT + .08, -.35);
for (let i = 0; i < 7; i++) { const l = add(decor, new T.SphereGeometry(.06, 16, 12), M.plant, .95 + Math.cos(i) * .05, CT + .22 + (i % 3) * .04, -.35 + Math.sin(i) * .05); l.scale.set(.6, 1.3, .3); l.rotation.set(i, i * .7, .3); }
add(decor, new T.CylinderGeometry(.05, .05, .1, 32), std({ color: '#d9c6a5', roughness: .4 }), -.7, CT + .05, -.4);
add(decor, rbox(.36, .02, .26, .008), std({ color: '#a77a4f', roughness: .6 }), -1.15, CT + .01, -.1);
add(decor, new T.SphereGeometry(.045, 24, 16), std({ color: '#f2d04a', roughness: .5 }), -1.1, CT + .065, -.12);
add(decor, new T.SphereGeometry(.035, 24, 16), std({ color: '#3f9a3a', roughness: .5 }), -1.2, CT + .055, -.05);

// ---------- lights ----------
scene.add(new T.HemisphereLight('#fff4e8', '#3a2a22', .55));
const key = new T.DirectionalLight('#fff1de', 1.7); key.position.set(-1.5, 3.2, 2.2); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -3.5; key.shadow.camera.right = 2; key.shadow.camera.top = 2; key.shadow.camera.bottom = -1.5; key.shadow.bias = -.0004; key.shadow.normalBias = .01;
scene.add(key); scene.add(key.target); key.target.position.set(-.5, .6, 0);
const rim = new T.SpotLight('#ffd2a0', 6, 4, .6, .6, 1.5); rim.position.set(.9, 2.2, -.3); rim.target.position.set(0, CT, 0); scene.add(rim); scene.add(rim.target);
const sweep = new T.SpotLight('#ffffff', 0, 2.5, .35, .5, 1.2); sweep.position.set(.6, .5, 1.2); scene.add(sweep); scene.add(sweep.target); sweep.target.position.set(0, .42, 0);

// ---------- camera path ----------
function cam(t) {
  let p, l, fov = 38;
  if (t < 2.7) { const e = eio(k(t, 0, 2.7)); p = V3(lerp(-1.25, -1.4, e), lerp(1.75, 1.45, e), lerp(3.35, 2.85, e)); l = V3(-1.9, lerp(.5, .55, e), 1.0); }
  else if (t < 3.25) { const e = eio(k(t, 2.7, 3.25)); p = V3(lerp(-1.4, .2, e), lerp(1.45, 2.05, e), lerp(2.85, .8, e)); l = V3(lerp(-1.9, 0, e), lerp(.55, BB, e), lerp(1.0, -.08, e)); }
  else if (t < 8.2) { const e = eio(k(t, 3.25, 8.2)), a = lerp(.2, -.05, e); p = V3(a + Math.sin(e * 1.2) * .08, lerp(2.05, 1.9, e), lerp(.8, .7, e)); l = V3(0, BB + .02, -.08); }
  else if (t < 11) { const e = eio(k(t, 8.2, 11)); p = V3(lerp(-.05, .1, e), lerp(1.9, 1.62, e), lerp(.7, .5, e)); l = V3(0, BB, -.08); }
  else if (t < 12.1) { const e = eio(k(t, 11, 12.1)); p = V3(lerp(.1, .7, e), lerp(1.62, .55, e), lerp(.5, 1.45, e)); l = V3(0, lerp(BB, .43, e), 0); }
  else { const e = eio(k(t, 12.1, 17)); const a = lerp(.45, -.25, e); p = V3(Math.sin(a) * lerp(1.45, 1.05, e), lerp(.55, .48, e), Math.cos(a) * lerp(1.45, 1.05, e)); l = V3(0, .43, 0); }
  // micro-shake on drop
  if (t > 2.95 && t < 3.6) { const s = (1 - k(t, 2.95, 3.6)) * .006; p.x += Math.sin(t * 90) * s; p.y += Math.cos(t * 70) * s; }
  camera.position.copy(p); camera.lookAt(l); camera.fov = fov; camera.updateProjectionMatrix();
}

// ---------- 2D overlay ----------
function txt(s, x, y, size, o = {}) {
  g2.save(); const sc = o.scale ?? 1, al = o.alpha ?? 1; g2.globalAlpha = al; g2.translate(x, y); g2.scale(sc, sc); if (o.rot) g2.rotate(o.rot);
  g2.font = `${o.w || 900} ${size}px U`; g2.textAlign = o.align || 'center'; g2.textBaseline = 'middle';
  if (o.letter) g2.letterSpacing = o.letter + 'px';
  g2.shadowColor = 'rgba(0,0,0,.55)'; g2.shadowBlur = o.blur ?? 28; g2.shadowOffsetY = 6;
  if (o.stroke) { g2.lineWidth = o.stroke; g2.strokeStyle = o.strokeColor || '#000'; g2.lineJoin = 'round'; g2.strokeText(s, 0, 0); }
  g2.fillStyle = o.color || '#fff'; g2.fillText(s, 0, 0); g2.restore();
}
const popIn = (t, t0, t1) => { if (t < t0 || t > t1 + .25) return null; const a = spring((t - t0) * 1.6); const out = k(t, t1, t1 + .25); return { scale: (.4 + .6 * a) * (1 - out * .2), alpha: clamp((t - t0) * 6) * (1 - out) }; };
function pill(x, y, w, h, c, a = 1) { g2.save(); g2.globalAlpha = a; g2.fillStyle = c; g2.beginPath(); g2.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g2.fill(); g2.restore(); }
function logo(x, y, s, a) {
  g2.save(); g2.globalAlpha = a; g2.translate(x, y); g2.scale(s, s);
  g2.lineWidth = 10; g2.strokeStyle = '#fff'; g2.beginPath(); g2.roundRect(-110, -78, 220, 156, 44); g2.stroke();
  const drop = (cx, c) => { g2.fillStyle = c; g2.beginPath(); g2.moveTo(cx, -50); g2.bezierCurveTo(cx + 12, -26, cx + 34, -2, cx + 34, 20); g2.arc(cx, 20, 34, 0, PI); g2.bezierCurveTo(cx - 34, -2, cx - 12, -26, cx, -50); g2.fill(); };
  drop(-40, '#1e6fd9'); drop(40, '#d7262e'); g2.restore();
}
function overlay(t) {
  g2.clearRect(0, 0, W, H);
  // cinematic vignette
  const vg = g2.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g2.fillStyle = vg; g2.fillRect(0, 0, W, H);
  // brand tag top
  if (t < 13.4) txt('OMOIKIRI', W / 2, 150, 30, { w: 800, letter: 12, alpha: .85, blur: 10 });
  // scene A
  let p;
  if ((p = popIn(t, .25, 2.55))) txt('ЗНАКОМО?', W / 2, 560, 118, { ...p, color: '#fff' });
  const words = ['МУСОР.', 'ЗАПАХ.', 'МУХИ.'];
  words.forEach((w, i) => { const q = popIn(t, .85 + i * .38, 2.55); if (q) txt(w, W / 2, 720 + i * 92, 70, { ...q, color: i === 2 ? '#ff5a60' : '#fff', w: 800 }); });
  // snap flash
  if (t > 2.72 && t < 3.25) { const a = Math.sin(k(t, 2.72, 3.25) * PI); g2.fillStyle = `rgba(255,255,255,${a * .85})`; g2.fillRect(0, 0, W, H); }
  // scene B
  if ((p = popIn(t, 3.45, 7.9))) { txt('А МОЖНО', W / 2, 470, 96, p); txt('ТАК', W / 2, 590, 150, { ...p, color: '#ff5a60' }); }
  // scene C
  if ((p = popIn(t, 8.35, 10.9))) { txt('ВСЕГО', W / 2, 430, 64, { ...p, w: 800 }); txt('3 СЕКУНДЫ', W / 2, 540, 116, { ...p, color: '#fff' }); }
  if (t > 8.6 && t < 11.1) { const prog = k(t, 8.7, 10.8); const a = 1 - k(t, 10.9, 11.1); pill(W / 2, 1600, 520, 18, `rgba(255,255,255,${.25 * a})`); g2.save(); g2.globalAlpha = a; g2.fillStyle = '#ff5a60'; g2.beginPath(); g2.roundRect(W / 2 - 260, 1591, 520 * prog, 18, 9); g2.fill(); g2.restore(); }
  // scene D
  const lines = [['НИ ЗАПАХА.', '#fff'], ['НИ ПАКЕТОВ.', '#fff'], ['НИ ЗАСОРОВ.', '#ff5a60']];
  lines.forEach(([s, c], i) => { const q = popIn(t, 11.5 + i * .45, 13.3); if (q) txt(s, W / 2, 330 + i * 100, 78, { ...q, color: c, w: 900 }); });
  if ((p = popIn(t, 12.2, 13.3))) txt('Измельчитель NAGARE', W / 2, 1640, 46, { ...p, w: 800, alpha: p.alpha * .95 });
  // end card
  if (t > 13.25) {
    const a = k(t, 13.25, 13.75);
    const bg = g2.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, `rgba(14,15,17,${a * .92})`); bg.addColorStop(1, `rgba(40,8,10,${a * .95})`); g2.fillStyle = bg; g2.fillRect(0, 0, W, H);
    const glow = g2.createRadialGradient(W / 2, 1180, 0, W / 2, 1180, 520); glow.addColorStop(0, `rgba(215,38,46,${a * .35})`); glow.addColorStop(1, 'rgba(215,38,46,0)'); g2.fillStyle = glow; g2.fillRect(0, 0, W, H);
    const s1 = spring((t - 13.45) * 1.4);
    logo(W / 2, 560, .9 * Math.max(0, s1), clamp((t - 13.45) * 4));
    const q = popIn(t, 13.8, 99); if (q) txt('OMOIKIRI', W / 2, 760, 96, { ...q, letter: 14 });
    const q2 = popIn(t, 14.2, 99); if (q2) txt('Кухня, где всё работает от души', W / 2, 860, 40, { ...q2, w: 800, color: '#e8e2da' });
    const q3 = popIn(t, 14.7, 99); if (q3) { txt('ИЗМЕЛЬЧИТЕЛЬ', W / 2, 1080, 58, { ...q3, w: 800, color: '#ffb38a' }); txt('NAGARE', W / 2, 1170, 120, { ...q3, color: '#fff' }); }
    const q4 = popIn(t, 15.3, 99); if (q4) { g2.save(); g2.translate(W / 2, 1420); g2.scale(q4.scale, q4.scale); pill(0, 0, 720, 130, '#d7262e', q4.alpha); g2.restore(); txt('ПОДБОР В WHATSAPP', W / 2, 1422, 48, { ...q4, w: 900, blur: 0 }); }
    const q5 = popIn(t, 15.8, 99); if (q5) txt('Официальный представитель в Казахстане', W / 2, 1580, 32, { ...q5, w: 800, color: '#bdb6ae', blur: 0 });
  }
}

// ---------- animate ----------
function render(t) {
  cam(t);
  // flies
  flies.forEach((F, i) => { const a = t * F.s + F.p; F.f.position.set(Math.cos(a) * F.r + Math.sin(t * 7 + i) * .02, F.h + Math.sin(t * 5 + i * 2) * .06, Math.sin(a) * F.r * .7); F.f.rotation.y = -a; const fl = Math.sin(t * 160 + i) * .8; F.w1.rotation.z = fl; F.w2.rotation.z = -fl; });
  stinks.forEach((s, i) => { s.material.opacity = (.55 + .25 * Math.sin(t * 3 + i)) * (1 - k(t, 2.6, 3)); s.position.y = .82 + ((t * .12 + i * .05) % .12); });
  // scraps
  scraps.forEach(s => {
    const g = s.g; const tf = s.t0, land = tf + .55;
    if (t < tf) { g.visible = false; return; }
    g.visible = true;
    const e = k(t, tf, land);
    let x = lerp(s.sx, s.tx, e), z = lerp(s.sz, s.tz, e), y = lerp(1.9, s.ty, ei(e));
    if (t > land) { const b = Math.exp(-(t - land) * 9) * Math.abs(Math.sin((t - land) * 18)) * .05; y = s.ty + b; }
    let rx = s.rx + s.spin * (1 - eo(e)), ry = s.ry, rz = s.rz + s.spin * .5 * (1 - eo(e)), sc = 1;
    // grinding: spiral into the drain
    const g0 = 8.7 + s.gd, g1 = 10.6 + s.gd * .3;
    if (t > g0) { const q = eio(k(t, g0, g1)); const a = Math.atan2(s.tz, s.tx) + q * PI * 5; const r = Math.hypot(s.tx, s.tz) * (1 - q); x = Math.cos(a) * r; z = Math.sin(a) * r; y = lerp(s.ty, BB - .02, ei(q)); ry += q * 14; sc = 1 - ei(q); }
    g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(Math.max(sc, .001)); g.visible = sc > .02;
  });
  // button press + water
  const press = Math.sin(k(t, 8.25, 8.55) * PI); btnCap.position.y = .024 - press * .008;
  const wOn = k(t, 8.4, 8.6) * (1 - k(t, 10.9, 11.2));
  stream.visible = wOn > .01; const top = OUT.y, bot = BB + .02;
  stream.scale.set(wOn, top - bot, wOn); stream.position.set(OUT.x, (top + bot) / 2, OUT.z); waterTex.offset.y = -t * 3;
  swirl.material.opacity = wOn * .45; swirl.rotation.y = -t * 9; pool.material.opacity = wOn * .35;
  lever.rotation.y = -wOn * .5;
  // doors + disposer reveal
  const dOpen = eio(k(t, 11.05, 11.9)); doorL.rotation.y = -dOpen * 1.9; doorR.rotation.y = dOpen * 1.9;
  glowLight.intensity = dOpen * 2.2;
  const sw = k(t, 12, 13.4); sweep.intensity = Math.sin(sw * PI) * 9; sweep.position.set(lerp(-.9, .9, sw), .55, 1.1);
  
  // grinder vibration
  if (t > 8.6 && t < 10.9) disp.position.x = Math.sin(t * 120) * .0015; else disp.position.x = 0;
  renderer.render(scene, camera);
  overlay(t);
}
window.render = render;
const SAMPLE = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяABCabc0123';
window.ready = Promise.all(['900', '800'].map(w => document.fonts.load(w + ' 40px U', SAMPLE))).then(() => { labelTex.image.getContext('2d'); const c = labelTex.image.getContext('2d'); c.fillStyle = '#e8611a'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#151515'; c.fillRect(1024 * .36, 512 * .18, 1024 * .28, 512 * .64); c.fillStyle = '#fff'; c.font = '900 64px U'; c.textAlign = 'center'; c.fillText('NAGARE', 512, 236); c.font = '800 30px U'; c.fillStyle = '#e8611a'; c.fillText('OMOIKIRI', 512, 318); labelTex.needsUpdate = true; render(0); return true; });
