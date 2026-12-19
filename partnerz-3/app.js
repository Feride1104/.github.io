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

  /* ---------- numbers: odometer rolls in from the depth, then flies at the viewer ---------- */
  const nums = [...document.querySelectorAll('.num')];
  const numData = nums.map(el => {
    const digits = el.dataset.n.split('').map(Number), odo = el.querySelector('.odo');
    const strips = digits.map((d, i) => {
      const col = document.createElement('span'); col.className = 'col';
      const st = document.createElement('span'); st.className = 'strip';
      const loops = 2 + digits.length - i;                  // left digits settle first
      for (let k = 0; k <= loops * 10 + d; k++) { const n = document.createElement('i'); n.textContent = k % 10; st.appendChild(n); }
      col.appendChild(st); odo.appendChild(col);
      return { st, steps: loops * 10 + d, delay: i * .08 };
    });
    return { el, p: el.querySelector('p'), strips };
  });
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, eo = v => 1 - Math.pow(1 - v, 3), ei = v => v * v * v;
  const barI = document.querySelector('.nums-bar i');
  function nRender(pr) {
    const P = pr * nums.length;
    numData.forEach((n, i) => {
      const l = P - i, last = i === nums.length - 1;
      const kin = eo(cl(l / .38)), kout = last ? 0 : ei(cl((l - .72) / .28));
      const sc = (.28 + .72 * kin) * (1 + 3.2 * kout);
      n.el.style.opacity = l < 0 ? 0 : Math.min(kin * 1.4, 1) * (1 - kout);
      n.el.style.transform = `scale(${sc})`;
      n.el.style.filter = kin < 1 || kout > 0 ? `blur(${(1 - kin) * 14 + kout * 18}px)` : 'none';
      n.strips.forEach(s => { const k = eo(cl((l - s.delay) / .5)); s.st.style.transform = `translateY(${-k * s.steps}em)`; });
      const pk = cl((l - .3) / .2);
      n.p.style.opacity = pk * (1 - kout * 3);
      n.p.style.transform = `translateY(${(1 - eo(pk)) * 40}px)`;
    });
    barI.style.transform = `scaleX(${pr})`;
  }
  nRender(0);
  ScrollTrigger.create({ trigger: '.nums', start: 'top top', end: 'bottom bottom', scrub: .5,
    onUpdate: st => nRender(st.progress) });
  gsap.from('.nums-stage', { scale: .92, borderRadius: 48, ease: 'none',
    scrollTrigger: { trigger: '.nums', start: 'top bottom', end: 'top top', scrub: true } });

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
