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
