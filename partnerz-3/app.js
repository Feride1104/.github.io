(() => {
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mob = () => innerWidth <= 820;

  /* ---------- header ---------- */
  const top = $('#top');
  const onScroll = () => top.classList.toggle('on', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- videos: play only when visible ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (v.preload !== 'auto') v.preload = 'auto'; v.play().catch(() => {}); }
    else v.pause();
  }), { rootMargin: '200px 0px' });
  $$('video').forEach(v => io.observe(v));

  /* ---------- hero ---------- */
  const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.hero-title .l1', { xPercent: -22, ease: 'none', scrollTrigger: heroST });
  gsap.to('.hero-title .l2', { xPercent: 16, ease: 'none', scrollTrigger: { ...heroST } });
  gsap.fromTo('#heroMedia',
    { '--ci': () => mob() ? '5%' : '24%', '--cr': '28px', '--vs': 1.2 },
    { '--ci': '0%', '--cr': '0px', '--vs': 1, ease: 'none',
      scrollTrigger: { trigger: '#heroMedia', start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } });

  /* ---------- manifest: words light up ---------- */
  const rv = $('#reveal');
  const greens = new Set(['под', 'ваш', 'дом:']);
  rv.innerHTML = rv.textContent.trim().split(/\s+/)
    .map(w => `<span class="w${greens.has(w) ? ' g' : ''}">${w}</span>`).join(' ');
  gsap.to($$('.w', rv), { opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '.manifest', start: 'top 70%', end: 'bottom 65%', scrub: true } });

  /* ---------- kitchen: assembled from parts, filmed by a moving camera ---------- */
  const cab = $('#cab');
  const world = document.createElement('div'); world.className = 'box world'; cab.appendChild(world);
  const el = (cls, parent) => { const d = document.createElement('div'); d.className = cls; parent && parent.appendChild(d); return d; };
  function box(w, h, d, cls, parent = world) {
    const b = el('box ' + cls, parent);
    const faces = [
      ['ff', w, h, `translateZ(${d / 2}px)`],
      ['fk', w, h, `rotateY(180deg) translateZ(${d / 2}px)`],
      ['fl', d, h, `rotateY(-90deg) translateZ(${w / 2}px)`],
      ['fr', d, h, `rotateY(90deg) translateZ(${w / 2}px)`],
      ['ft', w, d, `rotateX(90deg) translateZ(${h / 2}px)`],
      ['fu', w, d, `rotateX(-90deg) translateZ(${h / 2}px)`],
    ];
    b.f = {};
    faces.forEach(([n, fw, fh, tr]) => {
      if (n === 'fk' && !cls.includes('ghost')) return;   // back faces sit against the wall, never seen
      const f = el('f ' + n, b);
      f.style.cssText = `width:${fw}px;height:${fh}px;transform:translate(-50%,-50%) ${tr}`;
      b.f[n] = f;
    });
    return b;
  }
  function plane(cls, w, h, parent = world) {
    const p = el(cls, parent);
    p.style.width = w + 'px'; p.style.height = h + 'px';
    gsap.set(p, { xPercent: -50, yPercent: -50 });
    return p;
  }
  // continuous oak grain across all fronts
  const oak = (b, x, y, w, h) => { b.f.ff.style.backgroundPosition = `0 0, ${-(x - w / 2 + 380)}px ${-(y - h / 2 + 560)}px`; return b; };

  // units: 1px = 5 mm. Floor y=0, wall z=0, kitchen spans x -360..360
  const floor = plane('floorp', 3000, 700); gsap.set(floor, { y: 0, z: 300, rotationX: 90 });
  const shadow = plane('shadowp', 880, 220); gsap.set(shadow, { y: -1, z: 90, rotationX: 90, opacity: 0 });
  const ao = plane('aop', 740, 560); gsap.set(ao, { y: -250, z: 0, opacity: 0 });
  const glow = plane('glow', 480, 132); gsap.set(glow, { x: 120, y: -234, z: 2.5, opacity: 0 });

  const parts = [];
  const add = (b, at, ex, t) => { parts.push({ b, at, ex, t }); return b; };
  const LX = [-60, 60, 180, 300];

  // 02 — carcasses
  add(box(120, 480, 120, 'mat-white'), { x: -300, y: -240, z: 60 }, { y: -900, rotationZ: -10 }, 1.05);
  add(box(120, 480, 120, 'mat-white'), { x: -180, y: -240, z: 60 }, { y: -900, rotationZ: 8 }, 1.12);
  LX.forEach((x, i) => add(box(120, 144, 116, 'mat-white'), { x, y: -92, z: 58 }, { y: -700, z: 120, rotationX: 30 }, 1.2 + i * .07));
  add(box(480, 20, 100, 'mat-dark'), { x: 120, y: -10, z: 50 }, { z: 500 }, 1.5);
  LX.forEach((x, i) => add(box(120, 140, 70, 'mat-white'), { x, y: -370, z: 35 }, { y: -650, rotationX: -25 }, 1.45 + i * .06));

  // 03 — countertop, backsplash, fronts, appliances
  add(box(486, 9, 132, 'mat-stone'), { x: 120, y: -168.5, z: 66 }, { x: 1300 }, 2.05);
  add(box(480, 128, 3, 'mat-stone'), { x: 120, y: -236, z: 1.5 }, { x: -1300 }, 2.1);
  add(box(480, 12, 4, 'mat-dark'), { x: 120, y: -158, z: 114 }, { x: 1300 }, 2.08);
  const front = (w, h, d, x, y, z, ex, t, cls = 'mat-oak') => add(cls === 'mat-oak' ? oak(box(w, h, d, cls), x, y, w, h) : box(w, h, d, cls), { x, y, z }, ex, t);
  front(117, 474, 6, -300, -241, 123, { z: 600, rotationY: -40 }, 2.15);
  front(117, 146, 6, -180, -405, 123, { z: 600, rotationY: 30 }, 2.2);
  const oven = add(box(116, 90, 8, 'mat-glass'), { x: -180, y: -283, z: 124 }, { z: 600 }, 2.24);
  el('oven-bar', oven.f.ff); el('oven-disp', oven.f.ff);
  front(117, 105, 6, -180, -183, 123, { z: 600, rotationY: 20 }, 2.28);
  front(117, 105, 6, -180, -76, 123, { z: 600, rotationY: -20 }, 2.32);
  let drawer;
  LX.forEach((x, i) => {
    if (i === 2) {           // this drawer opens at the end
      drawer = el('box', world);
      oak(box(117, 46, 6, 'mat-oak', drawer), x, -129, 117, 46);
      const inner = box(104, 36, 100, 'mat-white inner', drawer);
      gsap.set(inner, { y: 2, z: -53 });
      add(drawer, { x, y: -129, z: 119 }, { z: 600, rotationX: 30 }, 2.36 + i * .05);
    } else front(117, 46, 6, x, -129, 119, { z: 600, rotationX: 30 }, 2.36 + i * .05);
    front(117, 82, 6, x, -63, 119, { z: 600, rotationX: -25 }, 2.4 + i * .05);
    front(117, 136, 5, x, -370, 72.5, { z: 500, rotationY: i % 2 ? 25 : -25 }, 2.3 + i * .05, 'mat-front');
  });
  add(plane('hob', 100, 64), { x: 240, y: -173.5, z: 68, rotationX: 90 }, { y: -320 }, 2.7);
  add(plane('sink', 86, 56), { x: 10, y: -173.5, z: 68, rotationX: 90 }, { y: -320 }, 2.74);
  const tap = add(el('box', world), { x: 10, y: -173, z: 24 }, { y: -320 }, 2.78);
  gsap.set(box(5, 50, 5, 'mat-steel', tap), { y: -25 });
  gsap.set(box(5, 5, 30, 'mat-steel', tap), { y: -48, z: 15 });

  // 04 — light
  const led = plane('ledbar', 470, 3); gsap.set(led, { x: 120, y: -298, z: 62, opacity: 0 });
  const pool = plane('pool', 480, 130); gsap.set(pool, { x: 120, y: -174, z: 66, rotationX: 90, opacity: 0 });

  // drawing: outlines + dimensions
  const ghosts = [
    [240, 480, 120, -240, -240, 60], [480, 172, 130, 120, -86, 65], [480, 140, 70, 120, -370, 35],
  ].map(([w, h, d, x, y, z]) => { const g = box(w, h, d, 'ghost'); gsap.set(g, { x, y, z, opacity: 0 }); return g; });
  const dimH = plane('dimline h', 720, 2); dimH.innerHTML = '<span>3600 мм</span>'; gsap.set(dimH, { y: -515, z: 2 });
  const dimV = plane('dimline v r', 2, 480); dimV.innerHTML = '<span>2400 мм</span>'; gsap.set(dimV, { x: 392, y: -240, z: 2 });
  const dimD = plane('dimline h', 130, 2); dimD.innerHTML = '<span>650 мм</span>'; gsap.set(dimD, { x: 392, y: -1, z: 65, rotationY: 90, rotationX: 90 });
  const dims = [dimH, dimV, dimD];

  // step texts painted on the wall, each next to the part being shown
  const tpl = $('#wallText').content;
  const texts = $$('.wt', tpl).map((n, i) => {
    const w = el('walltext', world);
    if (i === 0) w.appendChild($('.wt-kicker', tpl).cloneNode(true));
    w.appendChild(n.cloneNode(true));
    gsap.set(w, { xPercent: -50, yPercent: -50, z: 2, opacity: 0 });
    return w;
  });

  parts.forEach(({ b, at, ex }) => {
    const from = { ...at, opacity: 0 };
    for (const k in ex) from[k] = (at[k] || 0) + ex[k];
    gsap.set(b, from);
  });

  /* camera: focus point (fx,fy,fz), dolly d (towards viewer), tilt rx, orbit ry */
  const cam = { fx: 0, fy: -260, fz: 60, d: 0, rx: -8, ry: -14 };
  let S = 1;
  const setW = { x: gsap.quickSetter(world, 'x', 'px'), y: gsap.quickSetter(world, 'y', 'px'), z: gsap.quickSetter(world, 'z', 'px') };
  const applyCam = () => {
    setW.x(-cam.fx); setW.y(-cam.fy); setW.z(-cam.fz);
    gsap.set(cab, { z: cam.d, rotationX: cam.rx, rotationY: cam.ry, scale: S });
  };
  // keyframes [time, fx, fy, fz, d, rx, ry]; rests at 1,2,3,4 = steps 01..04
  const KD = [
    [0,   -60, -280, 60, -520, -2, -36],
    [1,  -220, -250, 60,    0, -8, -14],
    [1.15,-200,-250, 60,   30, -8, -11],
    [1.5,   40, -190, 80,  560,  3, -40],
    [1.85, 300, -270, 40,   20, -7,  13],
    [2.15, 290, -270, 40,   40, -7,  16],
    [2.5,  -40, -175,100,  640,-26,  30],
    [2.85,-230, -250, 60,    0, -8, -19],
    [3.15,-210, -250, 60,   30, -8, -15],
    [3.45, 170, -235, 90,  720,-10, -32],
    [3.75, 180, -140,140,  640,-22,  12],
    [4.1,  300, -270, 40,    0, -7,  17],
    [4.3,  300, -270, 40,  -40, -7,  19],
  ];
  const KM = [
    [0,     0, -400, 60, -500, -2, -30],
    [1,     0, -430, 60,    0, -7, -12],
    [1.15,  0, -430, 60,   30, -7, -10],
    [1.5,  60, -180, 80,  700,  2, -38],
    [1.85,  0, -430, 60,   10, -7,  12],
    [2.15,  0, -430, 60,   40, -7,  14],
    [2.5,  40, -160,100,  780,-26,  32],
    [2.85,  0, -430, 60,    0, -7, -14],
    [3.15,  0, -430, 60,   30, -7, -12],
    [3.45, 180, -235, 90,  900,-12, -30],
    [3.75, 180, -140,140,  820,-22,  12],
    [4.1,   0, -430, 60,    0, -7,  14],
    [4.3,   0, -430, 60,  -40, -7,  16],
  ];
  const TPD = [[-680, -300], [720, -300], [-680, -300], [720, -300]];

  gsap.matchMedia().add({ m: '(max-width:820px)', d: '(min-width:821px)' }, ctx => {
    const m = ctx.conditions.m;
    const K = m ? KM : KD;
    const fit = () => { S = m ? Math.min(innerWidth * .78 / 800, innerHeight * .8 / 1080) : Math.min(innerWidth * .92 / 1350, innerHeight * .82 / 640, 1.15); applyCam(); };
    texts.forEach((t, i) => gsap.set(t, m ? { x: 0, y: -810 } : { x: TPD[i][0], y: TPD[i][1] }));
    const [, fx, fy, fz, d, rx, ry] = K[0]; Object.assign(cam, { fx, fy, fz, d, rx, ry });
    fit();

    const tl = gsap.timeline({ defaults: { ease: 'power2.out' },
      scrollTrigger: { trigger: '.build', start: 'top bottom', end: 'bottom bottom', scrub: .5, onRefresh: fit,
        onUpdate: st => { const t = st.progress * 4.3; $('#bnum').textContent = '0' + Math.max(1, Math.min(4, Math.round(t))); } } });
    for (let i = 1; i < K.length; i++) {
      const [t, fx, fy, fz, d, rx, ry] = K[i];
      tl.to(cam, { fx, fy, fz, d, rx, ry, duration: t - K[i - 1][0], ease: 'sine.inOut', onUpdate: applyCam }, K[i - 1][0]);
    }
    tl.to(texts[0], { opacity: 1, duration: .3 }, .45)
      .to(ghosts, { opacity: 1, stagger: .08, duration: .3 }, .5)
      .to(dims, { opacity: 1, stagger: .1, duration: .25 }, .65);
    parts.forEach(({ b, at, t }) => tl.to(b, { x: 0, y: 0, z: 0, rotationX: 0, rotationY: 0, rotationZ: 0, ...at, opacity: 1, duration: .42 }, t));
    tl.to([shadow, ao], { opacity: 1, duration: .5 }, 1.3)
      .to(ghosts, { opacity: 0, duration: .3 }, 1.62)
      .to(dims, { opacity: 0, duration: .25 }, 1.6);
    [1, 2, 3].forEach(k => {
      tl.to(texts[k - 1], { opacity: 0, duration: .15, ease: 'power1.in' }, k + .22)
        .to(texts[k], { opacity: 1, duration: .2 }, k + .72);
    });
    tl.to([led, glow, pool], { opacity: 1, duration: .3 }, 3.2)
      .to(drawer, { z: 119 + 85, duration: .4, ease: 'power2.inOut' }, 3.5)
      .set({}, {}, 4.3);
    return () => {};
  });

  /* ---------- works: rows drift with the page, and can be swiped/dragged left & right ---------- */
  const rails = $$('.rail');
  const wST = { trigger: '.works', start: 'top bottom', end: 'bottom top', scrub: true };
  gsap.fromTo('.r1', { x: () => innerWidth * .06 }, { x: () => -innerWidth * .06, ease: 'none', scrollTrigger: wST });
  gsap.fromTo('.r2', { x: () => -innerWidth * .06 }, { x: () => innerWidth * .06, ease: 'none', scrollTrigger: { ...wST } });
  $$('.row img').forEach(img => gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none',
    scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));
  const midR2 = () => { const r = rails[1]; r.scrollLeft = (r.scrollWidth - r.clientWidth) / 2; };
  midR2(); addEventListener('load', midR2);
  rails.forEach(r => {
    let sx = 0, sl = 0, moved = 0, down = false, vx = 0, lx = 0, lt = 0;
    r.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = 0; sx = lx = e.clientX; sl = r.scrollLeft; lt = performance.now(); vx = 0;
      r.classList.add('drag'); r.setPointerCapture(e.pointerId);
    });
    r.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      r.scrollLeft = sl - dx;
      const now = performance.now(); vx = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now;
    });
    const up = () => {
      if (!down) return; down = false; r.classList.remove('drag');
      if (Math.abs(vx) > .2) gsap.to(r, { scrollLeft: r.scrollLeft - vx * 380, duration: .9, ease: 'power3.out' });
    };
    r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up);
    r.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
  $$('.arr').forEach(b => b.addEventListener('click', () => {
    const dir = +b.dataset.dir;
    rails.forEach((r, i) => gsap.to(r, { scrollLeft: r.scrollLeft + dir * r.clientWidth * .6, duration: .8, ease: 'power3.inOut' }));
  }));

  /* ---------- motion: cards slide & grow ---------- */
  $$('.vcard').forEach(c => {
    const y = +c.dataset.y || 0;
    const v = $('video', c);
    gsap.fromTo(v, { clipPath: 'inset(14% 10% 14% 10% round 20px)', scale: 1.06 },
      { clipPath: 'inset(0% 0% 0% 0% round 20px)', scale: 1, ease: 'none',
        scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 35%', scrub: true } });
    if (!mob()) gsap.fromTo(c, { yPercent: y }, { yPercent: -y, ease: 'none',
      scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- craft: circle opens ---------- */
  gsap.fromTo('#craftMedia', { '--cc': '14%' }, { '--cc': '75%', ease: 'none',
    scrollTrigger: { trigger: '#craftMedia', start: 'top 90%', end: 'center 45%', scrub: true } });
  gsap.from('.craft-text > *', { y: 60, opacity: 0, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '.craft-text', start: 'top 90%', end: 'top 45%', scrub: true } });
  const cnt = $('.count');
  const o = { v: 1990 };
  gsap.to(o, { v: 2008, duration: 1.6, ease: 'power2.out', onUpdate: () => cnt.textContent = Math.round(o.v),
    scrollTrigger: { trigger: '.facts', start: 'top 85%', once: true } });
  gsap.from('.facts > div', { y: 50, opacity: 0, stagger: .12, ease: 'none',
    scrollTrigger: { trigger: '.facts', start: 'top 95%', end: 'top 60%', scrub: true } });

  /* ---------- process: line draws ---------- */
  const lis = $$('.track li');
  ScrollTrigger.matchMedia({
    '(min-width:821px)': () => gsap.fromTo('#trackFill', { scaleX: 0, scaleY: 1 }, { scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.track', start: 'top 80%', end: 'bottom 60%', scrub: true,
        onUpdate: st => lis.forEach((l, i) => l.classList.toggle('on', st.progress >= i / 3 - .02)) } }),
    '(max-width:820px)': () => gsap.fromTo('#trackFill', { scaleY: 0, scaleX: 1 }, { scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: '.track', start: 'top 70%', end: 'bottom 60%', scrub: true,
        onUpdate: st => lis.forEach((l, i) => l.classList.toggle('on', st.progress >= i / 3 - .02)) } }),
  });

  /* ---------- contact: letters rise ---------- */
  const wm = $('#wordmark');
  wm.innerHTML = [...'Partner'].map(c => `<span>${c}</span>`).join('') + '<span class="z">Z</span>';
  gsap.from($$('span', wm), { yPercent: 105, stagger: .06, ease: 'none',
    scrollTrigger: { trigger: '.contact', start: 'top 90%', end: 'top 25%', scrub: true } });

  /* ---------- resize ---------- */
  let lw = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lw) return; // ignore mobile URL-bar height changes
    lw = innerWidth; ScrollTrigger.refresh();
  });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
