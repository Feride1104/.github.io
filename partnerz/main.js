(() => {
  const vh = () => window.innerHeight;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- frame sequences ---------- */
  const seqs = [...document.querySelectorAll('[data-seq]')].map(sec => {
    const count = +sec.dataset.count, path = sec.dataset.seq;
    const canvas = sec.querySelector('canvas'), ctx = canvas.getContext('2d');
    const frames = new Array(count), steps = [...sec.querySelectorAll('.step')];
    return { sec, count, path, canvas, ctx, frames, steps, loaded: 0, cur: -1, p: 0 };
  });

  const src = (s, i) => `${s.path}/${String(i + 1).padStart(3, '0')}.webp`;
  function load(s, onEach) {
    // грузим сначала каждый 4-й кадр, потом остальные — анимация работает сразу
    const order = [];
    for (let st of [4, 2, 1]) for (let i = 0; i < s.count; i += st) if (!order.includes(i)) order.push(i);
    return Promise.all(order.map(i => new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { s.frames[i] = im; s.loaded++; onEach && onEach(); if (i === 0) draw(s, true); res(); };
      im.onerror = res; im.src = src(s, i);
    })));
  }

  function nearest(s, i) {
    if (s.frames[i]) return s.frames[i];
    for (let d = 1; d < s.count; d++) {
      if (s.frames[i - d]) return s.frames[i - d];
      if (s.frames[i + d]) return s.frames[i + d];
    }
  }
  function size(s) {
    const r = s.canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    s.canvas.width = Math.round(r.width * dpr); s.canvas.height = Math.round(r.height * dpr);
    s.cur = -1;
  }
  function draw(s, force) {
    const i = Math.round(s.p * (s.count - 1));
    if (i === s.cur && !force) return;
    const im = nearest(s, i); if (!im) return;
    if (s.frames[i]) s.cur = i;
    const { width: W, height: H } = s.canvas, k = Math.max(W / im.width, H / im.height);
    const w = im.width * k, h = im.height * k;
    s.ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }

  /* ---------- loader ---------- */
  const loader = document.getElementById('loader'), bar = document.getElementById('loadbar');
  const hero = seqs[0];
  let done = false;
  const finish = () => { if (!done) { done = true; loader.classList.add('done'); } };
  load(hero, () => {
    bar.style.width = (hero.loaded / hero.count * 100) + '%';
    if (hero.loaded >= Math.ceil(hero.count / 4) + 2) finish();
  }).then(() => { finish(); seqs.slice(1).forEach(s => load(s)); });
  setTimeout(finish, 6000);

  /* ---------- manifest words ---------- */
  const rw = document.querySelector('.reveal-words');
  rw.innerHTML = rw.textContent.trim().split(/\s+/).map(w => `<span>${w}</span> `).join('');
  const words = [...rw.querySelectorAll('span')];

  /* ---------- horizontal gallery ---------- */
  const hs = document.querySelector('.hscroll'), track = hs.querySelector('.track');
  const figs = [...track.querySelectorAll('figure')];

  /* ---------- misc ---------- */
  const top = document.querySelector('.top'), prog = document.getElementById('progress');
  const pars = [...document.querySelectorAll('.par')];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .25 });
  document.querySelectorAll('.steps-list li').forEach(el => io.observe(el));

  const nums = [...document.querySelectorAll('.numbers b[data-count]')];
  const nio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; nio.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, from = el.dataset.plain !== undefined ? to - 60 : 0;
    const suf = el.dataset.suffix || '', t0 = performance.now();
    const tick = t => { const k = smooth(0, 1, (t - t0) / 1600);
      el.textContent = Math.round(from + (to - from) * k) + (k === 1 ? suf : '');
      if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  nums.forEach(n => nio.observe(n));

  function secProgress(el) {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / (r.height - vh()));
  }

  function frame() {
    const y = window.scrollY, H = document.documentElement.scrollHeight - vh();
    prog.style.transform = `scaleX(${H > 0 ? y / H : 0})`;
    top.classList.toggle('solid', y > vh() * 0.5);

    for (const s of seqs) {
      const r = s.sec.getBoundingClientRect();
      if (r.bottom < -vh() || r.top > vh() * 2) continue;
      s.p = secProgress(s.sec);
      draw(s);
      for (const st of s.steps) {
        const a = +st.dataset.in, b = +st.dataset.out, f = .07;
        const vin = a === 0 ? 1 : smooth(a, a + f, s.p), vout = 1 - smooth(b - f, b, s.p);
        const o = Math.min(vin, vout), shift = (1 - vin) * 40 - (1 - vout) * 40;
        st.style.opacity = o;
        const base = window.innerWidth >= 900 ? 'translateY(-50%) ' : '';
        st.style.transform = base + `translateY(${shift}px)`;
      }
    }

    const mr = rw.getBoundingClientRect();
    const mp = clamp((vh() * 0.85 - mr.top) / (mr.height + vh() * 0.35));
    const n = Math.round(mp * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));

    const hp = secProgress(hs);
    const dist = track.scrollWidth - window.innerWidth;
    track.style.transform = `translate3d(${-hp * Math.max(0, dist)}px,0,0)`;
    figs.forEach(f => { if (f.getBoundingClientRect().left < window.innerWidth * 0.95) f.classList.add('in'); });

    for (const v of pars) {
      const r = v.getBoundingClientRect(), c = r.top + r.height / 2 - vh() / 2;
      v.style.transform = `translate3d(0,${c * +v.dataset.speed}px,0)`;
    }
  }

  let ticking = false;
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { frame(); ticking = false; }); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { seqs.forEach(s => { size(s); draw(s, true); }); frame(); });
  seqs.forEach(size);
  frame();
})();
