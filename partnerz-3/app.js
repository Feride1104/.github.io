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

  /* ---------- cabinet: built from parts ---------- */
  const W = 340, H = 480, D = 210, T = 16;
  const cab = $('#cab');
  const el = (cls, parent) => { const d = document.createElement('div'); d.className = cls; parent && parent.appendChild(d); return d; };
  function box(w, h, d, cls, parent = cab) {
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
  function plane(cls, w, h, parent = cab) {
    const p = el(cls, parent);
    p.style.width = w + 'px'; p.style.height = h + 'px';
    gsap.set(p, { xPercent: -50, yPercent: -50 });
    return p;
  }

  // shadow on the floor
  const shadow = plane('glow', W * 1.9, D * 2.2);
  shadow.style.background = 'radial-gradient(closest-side,rgba(18,20,18,.28),rgba(18,20,18,0))';
  gsap.set(shadow, { y: H / 2 + 2, rotationX: 90 });

  const ghost = box(W, H, D + T, 'ghost');
  gsap.set(ghost, { z: T / 2, opacity: 0 });

  const iw = W - 2 * T, ih = H - 2 * T;
  const parts = [];
  const add = (b, at, ex) => { gsap.set(b, at); parts.push({ b, at, ex }); };

  add(box(T, H, D, 'mat-white'), { x: -(W - T) / 2 }, { x: -560, y: -40, rotationZ: -28, rotationY: 50 });
  add(box(T, H, D, 'mat-white'), { x: (W - T) / 2 }, { x: 560, y: 40, rotationZ: 24, rotationY: -50 });
  add(box(iw, T, D, 'mat-white'), { y: -(H - T) / 2 }, { y: -420, rotationX: 60, rotationZ: 8 });
  add(box(iw, T, D, 'mat-white'), { y: (H - T) / 2 }, { y: 340, rotationX: -50, rotationZ: -6 });
  add(box(iw, ih, 6, 'mat-back'), { z: -(D - 6) / 2 }, { z: -900, rotationY: 20 });
  [.27, .52, .76].forEach((k, i) => {
    const s = i % 2 ? 1 : -1;
    add(box(iw, 12, D - 16, 'mat-oak'), { y: -ih / 2 + ih * k, z: 4 }, { x: 700 * s, y: -60 + i * 40, rotationY: 40 * s, rotationZ: 14 * s });
  });

  // warm light inside
  const glow = plane('glow', iw, ih);
  gsap.set(glow, { z: -(D / 2) + 8 });
  const led = plane('ledbar', iw - 30, 4);
  gsap.set(led, { y: -ih / 2 + 6, z: D / 2 - 26 });

  // doors on hinges
  const dw = W / 2 - 1.5;
  const hinges = [-1, 1].map(s => {
    const h = el('hinge', cab);
    gsap.set(h, { x: s * W / 2, z: D / 2 + T / 2 + 1 });
    const d = box(dw, H, T, 'mat-oak', h);
    gsap.set(d, { x: -s * dw / 2 });
    const hd = el('handle', d.f.ff);
    hd.style.left = s < 0 ? (dw - 20) + 'px' : '16px';
    return h;
  });

  // dimension lines
  const dh = plane('dimline h', W, 2); dh.innerHTML = '<span>1200 мм</span>';
  gsap.set(dh, { y: -H / 2 - 44, z: D / 2 + T });
  const dv = plane('dimline v', 2, H); dv.innerHTML = '<span>2400 мм</span>';
  gsap.set(dv, { x: -W / 2 - 44, z: D / 2 + T });
  const dd = plane('dimline h', D + T, 2); dd.innerHTML = '<span>600 мм</span>';
  gsap.set(dd, { x: W / 2, y: H / 2 + 40, z: T / 2, rotationY: 90 });

  // initial exploded state
  parts.forEach(({ b, at, ex }) => {
    const from = { opacity: 0 };
    for (const k in ex) from[k] = (at[k] || 0) + ex[k];
    for (const k in at) if (!(k in from)) from[k] = at[k];
    gsap.set(b, from);
  });
  gsap.set(hinges[0], { z: D / 2 + 700, rotationY: -100, opacity: 0 });
  gsap.set(hinges[1], { z: D / 2 + 700, rotationY: 100, opacity: 0 });
  gsap.set([dh, dv, dd, shadow], { opacity: 0 });

  const fitCab = () => gsap.set(cab, { scale: mob() ? Math.min(.46, innerHeight / 1600) : Math.min(1, innerHeight / 900) });
  fitCab();
  gsap.set(cab, { rotationX: -12, rotationY: -34 });

  // 01 — drawing appears as the section arrives
  gsap.timeline({ scrollTrigger: { trigger: '.build', start: 'top 75%', end: 'top top', scrub: .4 } })
    .to(ghost, { opacity: 1, duration: .5 })
    .to([dh, dv, dd], { opacity: 1, stagger: .15, duration: .4 }, .2);

  // 02-04 — scrubbed with the scroll
  const tl = gsap.timeline({ defaults: { ease: 'power2.out' },
    scrollTrigger: { trigger: '.build', start: 'top top', end: 'bottom bottom', scrub: .4,
      onUpdate: st => { $('#bnum').textContent = '0' + Math.min(4, Math.round(st.progress * 3) + 1); } } });

  tl.to(cab, { rotationY: 26, ease: 'none', duration: 3 }, 0);
  // panels fly in
  parts.forEach(({ b, at }, i) => {
    const to = { x: 0, y: 0, z: 0, rotationX: 0, rotationY: 0, rotationZ: 0, opacity: 1, ...at, duration: .5 };
    tl.to(b, to, .05 + i * .06);
  });
  tl.to(ghost, { opacity: 0, duration: .3 }, .55)
    .to(shadow, { opacity: 1, duration: .5 }, .4)
    .to([dh, dv, dd], { opacity: 0, duration: .3 }, .75);
  // doors arrive and close
  tl.to(hinges, { z: D / 2 + T / 2 + 1, opacity: 1, duration: .45, stagger: .08 }, 1.05)
    .to(hinges, { rotationY: 0, duration: .35, ease: 'power3.inOut', stagger: .06 }, 1.5);
  // doors open, light on
  tl.to(hinges[0], { rotationY: -112, duration: .5, ease: 'power2.inOut' }, 2.1)
    .to(hinges[1], { rotationY: 112, duration: .5, ease: 'power2.inOut' }, 2.16)
    .to([glow, led], { opacity: 1, duration: .3 }, 2.4)
    .set({}, {}, 3);

  // step cards: slide in/out
  $$('.bstep').forEach(st => {
    const c = $('.bcard', st);
    gsap.fromTo(c, { y: 70, opacity: 0 }, { y: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: st, start: 'top 75%', end: 'top 15%', scrub: true } });
    gsap.to(c, { y: -70, opacity: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: st, start: 'bottom 65%', end: 'bottom 15%', scrub: true } });
  });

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
