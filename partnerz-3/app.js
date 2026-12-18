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

  /* ---------- kitchen: assembled from parts while scrolling ---------- */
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
  // units: 1px = 5 mm. Floor y=0, wall z=0, kitchen spans x -360..360
  const wall = plane('wallp', 2600, 1400); gsap.set(wall, { y: -520, z: -1 });
  const floor = plane('floorp', 2600, 640); gsap.set(floor, { y: 0, z: 260, rotationX: 90 });
  const shadow = plane('shadowp', 860, 200); gsap.set(shadow, { y: -1, z: 90, rotationX: 90, opacity: 0 });
  const glow = plane('glow', 480, 132); gsap.set(glow, { x: 120, y: -234, z: 1, opacity: 0 });

  const parts = [];           // {b, at, ex, t}
  const add = (b, at, ex, t) => { parts.push({ b, at, ex, t }); return b; };
  const LX = [-60, 60, 180, 300];

  // 02 — carcasses
  add(box(120, 480, 120, 'mat-white'), { x: -300, y: -240, z: 60 }, { y: -900, rotationZ: -10 }, .05);
  add(box(120, 480, 120, 'mat-white'), { x: -180, y: -240, z: 60 }, { y: -900, rotationZ: 8 }, .12);
  LX.forEach((x, i) => add(box(120, 144, 116, 'mat-white'), { x, y: -92, z: 58 }, { y: -700, z: 120, rotationX: 30 }, .2 + i * .07));
  add(box(480, 20, 100, 'mat-dark'), { x: 120, y: -10, z: 50 }, { z: 500 }, .5);
  LX.forEach((x, i) => add(box(120, 140, 70, 'mat-white'), { x, y: -370, z: 35 }, { y: -650, rotationX: -25 }, .45 + i * .06));

  // 03 — countertop, fronts, hob and sink
  add(box(486, 8, 130, 'mat-stone'), { x: 120, y: -168, z: 65 }, { x: 1300 }, 1.05);
  add(box(480, 12, 4, 'mat-dark'), { x: 120, y: -158, z: 114 }, { x: 1300 }, 1.08);
  const F = [];
  F.push(add(box(116, 474, 6, 'mat-oak'), { x: -300, y: -241, z: 123 }, { z: 600, rotationY: -40 }, 1.15));
  F.push(add(box(116, 146, 6, 'mat-oak'), { x: -180, y: -405, z: 123 }, { z: 600, rotationY: 30 }, 1.2));
  F.push(add(box(116, 90, 8, 'mat-glass'), { x: -180, y: -283, z: 123 }, { z: 600 }, 1.24));
  F.push(add(box(116, 105, 6, 'mat-oak'), { x: -180, y: -183, z: 123 }, { z: 600, rotationY: 20 }, 1.28));
  F.push(add(box(116, 105, 6, 'mat-oak'), { x: -180, y: -76, z: 123 }, { z: 600, rotationY: -20 }, 1.32));
  let drawer;
  LX.forEach((x, i) => {
    let top;
    if (i === 2) {           // this drawer opens at the end
      top = el('box', world);
      const fr = box(116, 46, 6, 'mat-oak', top);
      const inner = box(104, 36, 100, 'mat-white', top);
      gsap.set(inner, { y: 2, z: -53 });
      drawer = top;
    } else top = box(116, 46, 6, 'mat-oak');
    F.push(add(top, { x, y: -129, z: 119 }, { z: 600, rotationX: 30 }, 1.36 + i * .05));
    F.push(add(box(116, 82, 6, 'mat-oak'), { x, y: -63, z: 119 }, { z: 600, rotationX: -25 }, 1.4 + i * .05));
    F.push(add(box(117, 136, 5, 'mat-front'), { x, y: -370, z: 72.5 }, { z: 500, rotationY: i % 2 ? 25 : -25 }, 1.3 + i * .05));
  });
  const hob = add(plane('hob', 100, 64), { x: 240, y: -172.5, z: 66, rotationX: 90 }, { y: -320 }, 1.7);
  const sink = add(plane('sink', 86, 56), { x: 0, y: -172.5, z: 66, rotationX: 90 }, { y: -320 }, 1.74);
  add(box(5, 46, 5, 'mat-dark'), { x: 0, y: -195, z: 26 }, { y: -320 }, 1.78);

  // 04 — light
  const led = plane('ledbar', 470, 3); gsap.set(led, { x: 120, y: -298, z: 62, opacity: 0 });

  // drawing: outlines + dimensions
  const ghosts = [
    [240, 480, 120, -240, -240, 60], [480, 172, 130, 120, -86, 65], [480, 140, 70, 120, -370, 35],
  ].map(([w, h, d, x, y, z]) => { const g = box(w, h, d, 'ghost'); gsap.set(g, { x, y, z, opacity: 0 }); return g; });
  const dimH = plane('dimline h', 720, 2); dimH.innerHTML = '<span>3600 мм</span>'; gsap.set(dimH, { y: -515, z: 2 });
  const dimV = plane('dimline v r', 2, 480); dimV.innerHTML = '<span>2400 мм</span>'; gsap.set(dimV, { x: 392, y: -240, z: 2 });
  const dimD = plane('dimline h', 130, 2); dimD.innerHTML = '<span>650 мм</span>'; gsap.set(dimD, { x: 392, y: -1, z: 65, rotationY: 90, rotationX: 90 });
  const dims = [dimH, dimV, dimD];

  // text painted on the wall, inside the scene
  const wt = el('walltext', world);
  wt.appendChild($('#wallText').content.cloneNode(true));
  const steps = $$('.wt', wt);
  gsap.set(steps, { opacity: 0, y: 30 });
  gsap.set(wt, { xPercent: -50, yPercent: -50, z: 2 });

  // exploded start
  parts.forEach(({ b, at, ex }) => {
    const from = { ...at, opacity: 0 };
    for (const k in ex) from[k] = (at[k] || 0) + ex[k];
    gsap.set(b, from);
  });

  let layout = '';
  function fitCab() {
    const m = mob();
    if (m) {
      gsap.set(wt, { x: 0, y: -810 });
      gsap.set(world, { x: 0, y: 420, z: -60 });
      gsap.set(cab, { scale: Math.min(innerWidth * .78 / 800, innerHeight * .8 / 1080) });
    } else {
      gsap.set(wt, { x: -680, y: -300 });
      gsap.set(world, { x: 220, y: 230, z: -60 });
      gsap.set(cab, { scale: Math.min(innerWidth * .92 / 1350, innerHeight * .82 / 640, 1.15) });
    }
    layout = m ? 'm' : 'd';
  }
  fitCab();
  gsap.set(cab, { rotationX: -8, rotationY: -16 });

  // 01 — the drawing appears as the section arrives
  gsap.timeline({ scrollTrigger: { trigger: '.build', start: 'top 70%', end: 'top top', scrub: .4 } })
    .from($('.wt-kicker', wt), { opacity: 0, y: 30, duration: .4 }, 0)
    .to(steps[0], { opacity: 1, y: 0, duration: .4 }, .1)
    .to(ghosts, { opacity: 1, stagger: .1, duration: .4 }, .2)
    .to(dims, { opacity: 1, stagger: .12, duration: .35 }, .4);

  // 02–04 — scrubbed with the scroll
  const tl = gsap.timeline({ defaults: { ease: 'power2.out' },
    scrollTrigger: { trigger: '.build', start: 'top top', end: 'bottom bottom', scrub: .4,
      onUpdate: st => { $('#bnum').textContent = '0' + Math.min(4, Math.round(st.progress * 3) + 1); } } });
  tl.to(cab, { rotationY: 14, ease: 'none', duration: 3 }, 0);
  parts.forEach(({ b, at, t }) => tl.to(b, { x: 0, y: 0, z: 0, rotationX: 0, rotationY: 0, rotationZ: 0, ...at, opacity: 1, duration: .42 }, t));
  tl.to(shadow, { opacity: 1, duration: .5 }, .3)
    .to(ghosts, { opacity: 0, duration: .3 }, .62)
    .to(dims, { opacity: 0, duration: .25 }, .7);
  [1, 2, 3].forEach(i => {
    tl.to(steps[i - 1], { opacity: 0, y: -30, duration: .18, ease: 'power1.in' }, i - .55)
      .to(steps[i], { opacity: 1, y: 0, duration: .2 }, i - .35);
  });
  tl.to([led, glow], { opacity: 1, duration: .3 }, 2.15)
    .to(drawer, { z: 119 + 80, duration: .45, ease: 'power2.inOut' }, 2.35)
    .set({}, {}, 3);

  /* ---------- works: rows moving opposite ---------- */
  const r1 = $('.r1'), r2 = $('.r2');
  const span = r => Math.max(0, r.scrollWidth - innerWidth);
  const wST = { trigger: '.works', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true };
  gsap.fromTo(r1, { x: () => innerWidth * .04 }, { x: () => -span(r1) - innerWidth * .04, ease: 'none', scrollTrigger: wST });
  gsap.fromTo(r2, { x: () => -span(r2) - innerWidth * .04 }, { x: () => innerWidth * .04, ease: 'none', scrollTrigger: { ...wST } });
  $$('.row img').forEach(img => gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none',
    scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));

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
    lw = innerWidth; fitCab(); ScrollTrigger.refresh();
  });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
