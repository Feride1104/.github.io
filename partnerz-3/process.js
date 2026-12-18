(() => {
  /* «От замера до готовой кухни»: a little craftsman goes through 5 stages while you scroll */
  const svg = document.getElementById('procSvg');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const E = (tag, a = {}, p = svg) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const GY = 500;   // ground

  /* person: feet at (x, y). Returns handles for animation. */
  function person(p, x, y, flip = 1) {
    const g = E('g', { transform: `translate(${x},${y}) scale(${flip},1)` }, p);
    const legL = E('g', {}, g), legR = E('g', {}, g);
    E('path', { d: 'M0 0 L0 92', class: 'p-leg', transform: 'translate(-8,-96)' }, legL);
    E('ellipse', { cx: -4, cy: -2, rx: 13, ry: 6, class: 'p-shoe' }, legL);
    E('path', { d: 'M0 0 L0 92', class: 'p-leg', transform: 'translate(8,-96)' }, legR);
    E('ellipse', { cx: 14, cy: -2, rx: 13, ry: 6, class: 'p-shoe' }, legR);
    const body = E('g', {}, g);
    E('path', { d: 'M-24 -166 Q0 -176 24 -166 L20 -90 L-20 -90 Z', class: 'p-shirt' }, body);
    const arm = (sx) => {
      const sh = E('g', { transform: `translate(${sx},-160)` }, body);
      const up = E('g', {}, sh);
      E('path', { d: 'M0 0 L0 36', class: 'p-sleeve' }, up);
      const el = E('g', { transform: 'translate(0,36)' }, up);
      const fo = E('g', {}, el);
      E('path', { d: 'M0 0 L0 34', class: 'p-fore' }, fo);
      E('circle', { cx: 0, cy: 38, r: 7, class: 'p-skin' }, fo);
      const hand = E('g', { transform: 'translate(0,38)' }, fo);
      return { up, fo, hand };
    };
    const aL = arm(-20), aR = arm(20);
    E('rect', { x: -6, y: -178, width: 12, height: 10, class: 'p-skin' }, body);
    E('circle', { cx: 0, cy: -196, r: 19, class: 'p-skin' }, body);
    E('path', { d: 'M-19 -199 Q-18 -220 1 -219 Q19 -218 20 -199 Q12 -210 -4 -207 Q-14 -205 -19 -199 Z', class: 'p-hair' }, body);
    return { g, body, legL, legR, aL, aR };
  }
  const rot = (el, deg) => gsap.set(el, { rotation: deg, svgOrigin: '0 0' });
  const line = (p, d, cls = 'ln', extra = {}) => E('path', { d, class: cls, ...extra }, p);
  const draw = (p, d, cls = 'dr') => { const e = E('path', { d, class: cls, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, p); return e; };

  const scenes = [];
  const scene = () => { const g = E('g', { opacity: 0 }); scenes.push(g); return g; };
  const floor = p => line(p, `M40 ${GY} L860 ${GY}`);
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });

  /* ---------- 1. Замер ---------- */
  {
    const s = scene(); floor(s);
    line(s, `M110 ${GY} L110 110`); line(s, 'M110 110 L860 110', 'lnf');
    line(s, 'M640 160 L800 160 L800 300 L640 300 Z', 'lnf'); line(s, 'M720 160 L720 300', 'lnf');
    const pp = person(s, 220, GY);
    rot(pp.aR.up, -88); rot(pp.aR.fo, 0); rot(pp.aL.up, 25); rot(pp.aL.fo, -40);
    // tape measure in the right hand
    E('rect', { x: -14, y: -12, width: 28, height: 24, rx: 6, class: 'toolg' }, pp.aR.hand);
    const hx = 220 + 20 + 74 + 10, hy = GY - 160;
    const tape = E('line', { x1: hx, y1: hy, x2: hx, y2: hy, stroke: '#f2c94c', 'stroke-width': 6, 'stroke-linecap': 'round' }, s);
    const ticks = E('line', { x1: hx, y1: hy, x2: hx, y2: hy, stroke: '#3a2f10', 'stroke-width': 6, 'stroke-dasharray': '1.5 14' }, s);
    const lbl = E('text', { x: 560, y: hy - 30, class: 'lbl', 'text-anchor': 'middle', opacity: 0 }, s); lbl.textContent = '3600 мм';
    const vt = E('line', { x1: 840, y1: GY, x2: 840, y2: GY, stroke: '#2fbf5c', 'stroke-width': 3 }, s);
    const lbl2 = E('text', { x: 826, y: 300, class: 'lbl', 'text-anchor': 'end', opacity: 0 }, s); lbl2.textContent = '2700';
    tl.to([tape, ticks], { attr: { x2: 840 }, duration: .45 }, .1)
      .to(pp.body, { rotation: 4, svgOrigin: '0 -90', duration: .45 }, .1)
      .to(lbl, { opacity: 1, duration: .1 }, .5)
      .to(vt, { attr: { y2: 110 }, duration: .25 }, .58)
      .to(lbl2, { opacity: 1, duration: .1 }, .78);
  }
  /* ---------- 2. Проект и смета ---------- */
  {
    const s = scene(); floor(s);
    line(s, 'M430 120 L830 120 L830 410 L430 410 Z'); line(s, `M470 410 L450 ${GY}`); line(s, `M790 410 L810 ${GY}`); line(s, 'M620 120 L620 90');
    const pp = person(s, 320, GY);
    rot(pp.aR.up, -130); rot(pp.aR.fo, -25); rot(pp.aL.up, 15); rot(pp.aL.fo, -70);
    E('rect', { x: -3, y: -4, width: 6, height: 30, rx: 3, class: 'toolg', transform: 'rotate(-30)' }, pp.aR.hand);
    // the drawing: a kitchen elevation appears line by line
    const D = [
      'M460 380 L800 380', 'M470 380 L470 300 L700 300 L700 380', 'M527 300 L527 380 M585 300 L585 380 M642 300 L642 380',
      'M465 292 L705 292', 'M480 230 L660 230 M480 190 L660 190', 'M710 380 L710 150 L790 150 L790 380', 'M720 230 L780 230 L780 280 L720 280 Z',
      'M500 350 L520 350 M555 350 L575 350 M612 350 L632 350 M670 350 L690 350',
    ].map(d => draw(s, d));
    const lbl = E('text', { x: 450, y: 152, class: 'lbl', opacity: 0 }, s); lbl.textContent = 'Смета ✓';
    D.forEach((d, i) => tl.to(d, { attr: { 'stroke-dashoffset': 0 }, duration: .08 }, 1.1 + i * .075));
    for (let k = 0; k < 6; k++) tl.to(pp.aR.up, { rotation: k % 2 ? -130 : -118, svgOrigin: '0 0', duration: .1 }, 1.1 + k * .1);
    tl.to(lbl, { opacity: 1, duration: .1 }, 1.78);
  }
  /* ---------- 3. Производство ---------- */
  {
    const s = scene(); floor(s);
    line(s, 'M360 400 L840 400 L840 420 L360 420 Z'); line(s, `M380 420 L380 ${GY} M820 420 L820 ${GY}`);
    const blade = E('g', { transform: 'translate(620,400)' }, s);
    E('circle', { r: 46, fill: 'none', stroke: '#c8ccd0', 'stroke-width': 4 }, blade);
    let teeth = ''; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, b = a + .2; teeth += `M${Math.cos(a) * 46} ${Math.sin(a) * 46} L${Math.cos(b) * 56} ${Math.sin(b) * 56} L${Math.cos(b + .19) * 46} ${Math.sin(b + .19) * 46} `; }
    E('path', { d: teeth, fill: '#c8ccd0' }, blade); E('circle', { r: 8, fill: '#2fbf5c' }, blade);
    E('rect', { x: 560, y: 320, width: 120, height: 34, rx: 8, class: 'toold' }, s);
    E('rect', { x: 600, y: 300, width: 40, height: 22, class: 'toold' }, s);
    const panel = E('rect', { x: 250, y: 384, width: 230, height: 14, rx: 2, fill: '#c69a64' }, s);
    const dust = [...Array(10)].map(() => E('circle', { cx: 620, cy: 390, r: 3 + Math.random() * 3, fill: '#d9b98c', opacity: 0 }, s));
    const stack = [0, 1, 2].map(i => E('rect', { x: 700, y: GY - 16 - i * 16, width: 130, height: 14, rx: 2, fill: '#c69a64', opacity: 0 }, s));
    const pp = person(s, 230, GY);
    rot(pp.aR.up, -70); rot(pp.aR.fo, -20); rot(pp.aL.up, -60); rot(pp.aL.fo, -30);
    tl.to(blade, { rotation: 1440, svgOrigin: '620 400', duration: .9 }, 2.05)
      .to(panel, { attr: { x: 470 }, duration: .55 }, 2.1)
      .to(pp.g, { x: 300, duration: .55 }, 2.1);
    dust.forEach((d, i) => tl.fromTo(d, { attr: { cx: 625, cy: 388 }, opacity: .9 }, { attr: { cx: 660 + Math.random() * 120, cy: 300 + Math.random() * 70 }, opacity: 0, duration: .25 }, 2.15 + i * .045));
    stack.forEach((r, i) => tl.fromTo(r, { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: .08 }, 2.55 + i * .1));
  }
  /* ---------- 4. Монтаж ---------- */
  {
    const s = scene(); floor(s);
    line(s, `M110 ${GY} L110 110`);
    const low = E('g', {}, s);
    [420, 520, 620, 720].forEach(x => { line(low, `M${x} ${GY - 6} L${x} 390 L${x + 100} 390 L${x + 100} ${GY - 6}`); line(low, `M${x + 35} 412 L${x + 65} 412`); });
    line(s, 'M414 384 L826 384', 'ln', { 'stroke-width': 6 });
    const up = E('g', { opacity: 0 }, s);
    line(up, 'M560 170 L760 170 L760 270 L560 270 Z'); line(up, 'M660 170 L660 270'); line(up, 'M640 255 L650 255 M670 255 L680 255');
    const screws = [[572, 182], [748, 182], [572, 258], [748, 258]].map(([x, y]) => E('circle', { cx: x, cy: y, r: 5, fill: '#2fbf5c', opacity: 0 }, s));
    E('rect', { x: 330, y: GY - 44, width: 90, height: 44, rx: 4, fill: 'none', stroke: 'rgba(243,241,236,.55)', 'stroke-width': 3 }, s);
    const pp = person(s, 375, GY - 44);
    rot(pp.aR.up, -125); rot(pp.aR.fo, -30); rot(pp.aL.up, -150); rot(pp.aL.fo, 10);
    const drill = E('g', { transform: 'rotate(-60)' }, pp.aR.hand);
    E('rect', { x: -6, y: -6, width: 12, height: 26, rx: 4, class: 'toold' }, drill);
    E('rect', { x: -14, y: -30, width: 30, height: 26, rx: 7, class: 'toolg' }, drill);
    const bit = E('rect', { x: 16, y: -20, width: 22, height: 5, fill: '#c8ccd0' }, drill);
    tl.fromTo(up, { opacity: 0, y: 140 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out' }, 3.08);
    screws.forEach((c, i) => tl.to(c, { opacity: 1, duration: .05 }, 3.5 + i * .08));
    for (let k = 0; k < 8; k++) tl.to(bit, { attr: { height: k % 2 ? 5 : 2, y: k % 2 ? -20 : -18.5 }, duration: .05 }, 3.45 + k * .05);
    tl.to(pp.body, { rotation: -4, svgOrigin: '0 -90', duration: .3 }, 3.4);
  }
  /* ---------- 5. Готовая кухня ---------- */
  {
    const s = scene(); floor(s);
    const glow = E('defs', {}, s);
    glow.innerHTML = '<radialGradient id="pg"><stop offset="0" stop-color="#ffd98f" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98f" stop-opacity="0"/></radialGradient>';
    const k = E('g', {}, s);
    E('rect', { x: 690, y: 150, width: 120, height: 350, fill: '#c69a64' }, k);
    E('rect', { x: 700, y: 250, width: 100, height: 70, fill: '#141614' }, k);
    E('rect', { x: 300, y: 392, width: 390, height: 108, fill: '#2f4a3b' }, k);
    [397, 495, 592].forEach(x => E('rect', { x, y: 394, width: 2, height: 106, fill: '#1d2e25' }, k));
    [330, 428, 525, 622].forEach(x => E('rect', { x, y: 408, width: 36, height: 4, rx: 2, fill: '#c6a46c' }, k));
    E('rect', { x: 294, y: 380, width: 402, height: 14, rx: 2, fill: '#f1efea' }, k);
    E('rect', { x: 320, y: 280, width: 260, height: 8, fill: '#c69a64' }, k); E('rect', { x: 320, y: 220, width: 260, height: 8, fill: '#c69a64' }, k);
    E('rect', { x: 340, y: 250, width: 22, height: 30, rx: 3, fill: '#e9e2d6' }, k); E('rect', { x: 372, y: 258, width: 16, height: 22, rx: 3, fill: '#b5673f' }, k);
    const lamps = [400, 490, 580].map(x => { E('line', { x1: x, y1: 0, x2: x, y2: 150, stroke: '#6b706b', 'stroke-width': 2 }, k); const gl = E('circle', { cx: x, cy: 170, r: 70, fill: 'url(#pg)', opacity: 0 }, k); E('circle', { cx: x, cy: 165, r: 18, fill: '#f3efe6' }, k); return gl; });
    E('path', { d: 'M200 500 L190 440 L250 440 L240 500 Z', fill: '#b5673f' }, k);
    [[220, 400, 34], [196, 372, 26], [246, 368, 28], [222, 340, 24]].forEach(([x, y, r]) => E('circle', { cx: x, cy: y, r, fill: '#4a6440' }, k));
    const pp = person(s, 130, GY);
    rot(pp.aR.up, -165); rot(pp.aR.fo, -10); rot(pp.aL.up, 10); rot(pp.aL.fo, -20);
    const t = E('text', { x: 450, y: 90, class: 'lblw', 'text-anchor': 'middle', opacity: 0 }, s); t.textContent = 'Готово';
    const sp = [[620, 120], [660, 200], [270, 190], [840, 130]].map(([x, y]) => E('path', { d: `M${x} ${y - 12} L${x + 3} ${y - 3} L${x + 12} ${y} L${x + 3} ${y + 3} L${x} ${y + 12} L${x - 3} ${y + 3} L${x - 12} ${y} L${x - 3} ${y - 3} Z`, fill: '#2fbf5c', opacity: 0 }, s));
    tl.fromTo(k, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .25 }, 4.05)
      .to(lamps, { opacity: 1, stagger: .06, duration: .15 }, 4.35)
      .to(t, { opacity: 1, duration: .12 }, 4.5);
    sp.forEach((p, i) => tl.fromTo(p, { opacity: 0, scale: .2, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: .08 }, 4.55 + i * .05));
    for (let i = 0; i < 6; i++) tl.to(pp.aR.fo, { rotation: i % 2 ? -10 : 18, svgOrigin: '0 0', duration: .06 }, 4.5 + i * .06);
  }

  // scene crossfades
  scenes.forEach((g, i) => {
    if (i > 0) tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: .1 }, i - .05);
    else gsap.set(g, { opacity: 1 });
    if (i < scenes.length - 1) tl.to(g, { opacity: 0, duration: .1 }, i + .95);
  });
  tl.set({}, {}, 5);

  const lis = [...document.querySelectorAll('.proc-steps li')];
  const fill = document.getElementById('procFill');
  gsap.to(tl, { progress: 1, ease: 'none',
    scrollTrigger: { trigger: '.proc-wrap', start: 'top top', end: 'bottom bottom', scrub: .5,
      onUpdate: st => {
        const i = Math.min(4, Math.floor(st.progress * 5));
        lis.forEach((l, k) => { l.classList.toggle('on', k === i); l.classList.toggle('done', k < i); });
        fill.style.transform = `scaleX(${st.progress})`;
      } } });
  lis[0].classList.add('on');
})();
