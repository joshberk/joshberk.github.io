/* Homepage network. One graph on one canvas: beside the hero, then spread above
   the three areas, then small beside the closing section. On small screens it
   stays inside the hero. With reduced motion each place gets its own still
   drawing that scrolls with the page. */
(function () {
  'use strict';

  const JB = window.JB, net = JB.net, canvas = document.getElementById('net');
  if (!net || !canvas) return;
  const clamp = JB.clamp, find = s => document.querySelector(s);
  const page = canvas.parentNode, hero = find('.hero'), field = find('.field'), band = find('.band'), column = find('.three>div'), hire = find('.hire');
  const HEADER = 84;
  const pace = new net.Pace(), surface = new net.Surface(canvas);
  const state = { grow: 0, hi: -1, category: null, dim: 1, par: [0, 0], aim: [0, 0] };
  let box = null, queued = false;
  let exact = false;            /* true while every point moves on its own: opening, pointer depth */

  /* ---------- where the network sits ---------- */
  const inField = r => ({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.52, s: Math.min(r.width * 0.485, r.height * 0.565), name: 'home', from: net.views.home });
  const inBand = r => {
    const step = column.getBoundingClientRect().width + 44, s = Math.min(step * 0.92, r.height * 1.02);
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.49, s, name: 'areas', from: net.views.home, to: net.views.areas(step / s), p: 1 };
  };
  const inHire = r => ({ x: r.left + r.width * 0.80, y: r.top + r.height * 0.52, s: Math.min(r.width * 0.19, r.height * 0.48), name: 'close', from: net.views.close });

  function where(W, H) {
    if (!JB.wide()) return { x: W * 0.5, y: H * 0.49, s: Math.min(W * 0.435, H * 0.5), name: 'home', from: net.views.home, al: 1, hero: true };
    const h = hero.getBoundingClientRect(), b = band.getBoundingClientRect(), e = hire.getBoundingClientRect();
    const near = clamp((H - e.top) / (H * 0.5)), enter = clamp((H * 1.02 - b.top) / (H * 0.42)), leave = clamp(1 - (b.bottom - HEADER) / (b.height * 0.75));
    if (near > 0) return { ...inHire(e), al: 0.85 * near };
    if (enter > 0) return { ...inBand(b), p: JB.ease(clamp(enter * 1.15)), al: enter * (1 - leave) };
    const at = inField(field.getBoundingClientRect());
    return { ...at, y: at.y + scrollY * 0.42, al: 1 - clamp(scrollY / (h.height * 0.62)), hero: true };
  }

  /* ---------- painting ---------- */
  const full = () => { const W = innerWidth; return Math.min(devicePixelRatio || 1, W > 1700 ? 1.25 : W > 980 ? 1.5 : 2); };
  function paint() {
    queued = false;
    if (still) return;
    if (!surface.size(exact ? pace.density(full()) : full())) return;
    box = where(surface.W, surface.H);
    const o = { ...box, al: box.al * (box.hero ? state.dim : 1), hi: state.hi, par: box.hero && state.par[0] ? state.par : null };
    if (exact && o.al > 0.012) surface.exact({ ...o, grow: state.grow });
    else if (o.to && o.p < 1 && state.hi < 0) surface.morph(o);
    else surface.settled(o);
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  const highlight = k => { if (k !== state.hi) { state.hi = k; ask(); } };

  /* pointer depth: nearer points shift a little more */
  let drifting = 0;
  function drift() {
    pace.frame();
    if (pace.slow) state.aim = [0, 0];
    const dx = state.aim[0] - state.par[0], dy = state.aim[1] - state.par[1];
    exact = Math.abs(dx) + Math.abs(dy) >= 0.004;
    state.par = exact ? [state.par[0] + dx * 0.09, state.par[1] + dy * 0.09] : [state.aim[0], state.aim[1]];
    paint();
    drifting = exact ? requestAnimationFrame(drift) : 0;
  }
  const lean = (x, y) => { state.aim = pace.slow ? [0, 0] : [x, y]; if (!drifting && !still && state.grow === 1) drifting = requestAnimationFrame(drift); };

  /* ---------- reduced motion: still drawings that belong to the page ---------- */
  let still = false, drawings = [];
  const drawStill = () => drawings.forEach(({ s, host, at }) => {
    if (!s.size(full())) return;
    const c = s.canvas.getBoundingClientRect(), r = host.getBoundingClientRect(), o = at(r);
    s.settled({ ...o, x: o.x - c.left, y: o.y - c.top, al: o.name === 'close' ? 0.85 : o.name === 'home' ? state.dim : 1, hi: -1 });
  });
  function arrange() {
    const small = !JB.wide();
    still = JB.still() && !small;
    drawings.forEach(d => d.s.canvas.remove());
    drawings = [];
    canvas.hidden = still;
    canvas.classList.toggle('in-field', small);
    const parent = small ? field : page;
    if (canvas.parentNode !== parent) { if (small) field.append(canvas); else page.prepend(canvas); }
    surface.forget();
    if (!still) { ask(); return; }
    [[field, inField], [band, inBand], [hire, inHire]].forEach(([host, at]) => {
      const c = document.createElement('canvas');
      c.className = 'net-still';
      if (host === field) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', canvas.getAttribute('aria-label')); } else c.setAttribute('aria-hidden', 'true');
      host.prepend(c);
      drawings.push({ s: new net.Surface(c), host, at });
    });
    drawStill();
  }

  /* ---------- choose a category to lay its documented relationships over it ---------- */
  const web = JB.Web ? new JB.Web(field) : null;
  if (web) {
    const data = JB.relationships, says = find('.hero-c .ev'), buttons = JB.all('[data-show]', hero);
    let stop = null;
    const layout = category => {
      const own = Object.keys(web.nodes).filter(id => data.nodes[id].category === category), at = {};
      const near = [...new Set(web.links.flatMap(l => (own.includes(l[0]) && !own.includes(l[1]) ? [l[1]] : own.includes(l[1]) && !own.includes(l[0]) ? [l[0]] : [])))];
      const columnOf = (ids, x0, x1) => ids.forEach((id, i) => { at[id] = [i % 2 ? x1 : x0, ids.length < 2 ? 0.42 : 0.05 + i * (0.84 / (ids.length - 1))]; });
      columnOf(own, 0.17, 0.43);
      columnOf(near, 0.86, 0.69);
      for (const id in web.nodes) if (!at[id]) at[id] = [0.5, 0.45];
      return [at, new Set([...own, ...near])];
    };
    const pick = category => {
      state.category = category;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.show === category)));
      says.textContent = '';
      web.hot(null);
      field.classList.toggle('on', !!category);
      state.hi = -1;
      lean(0, 0);
      const from = state.dim, to = category ? 0.17 : 1;
      if (stop) stop();
      stop = net.play(500, u => { state.dim = JB.lerp(from, to, u); if (still) drawStill(); else ask(); });
      if (!category) { web.paths.forEach(p => { p.style.display = 'none'; }); return; }
      const [at, shown] = layout(category);
      for (const id in web.nodes) web.nodes[id].classList.toggle('in', shown.has(id));
      web.links.forEach((l, i) => { web.paths[i].style.display = shown.has(l[0]) && shown.has(l[1]) ? '' : 'none'; });
      web.go(at);
    };
    web.paths.forEach(p => { p.style.display = 'none'; });
    for (const id in web.nodes) {
      const node = web.nodes[id];
      node.style.left = '50%';
      const enter = () => {
        web.hot(id);
        says.textContent = '';
        const seen = new Set();
        web.links.forEach(l => {
          if ((l[0] !== id && l[1] !== id) || seen.size > 1 || seen.has(l[3])) return;
          seen.add(l[3]);
          const from = document.createElement('b');
          from.textContent = data.pages[l[2]] + ' ';
          says.append(from, '“' + l[3] + '” ');
        });
      };
      const leave = () => { web.hot(null); says.textContent = ''; };
      node.addEventListener('pointerenter', enter);
      node.addEventListener('focus', enter);
      node.addEventListener('pointerleave', leave);
      node.addEventListener('blur', leave);
    }
    buttons.forEach(b => b.addEventListener('click', () => pick(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.show)));
    page.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !state.category) return;
      const back = buttons.find(b => b.dataset.show === state.category);
      pick(null);
      back.focus({ preventScroll: true });
    });
    new ResizeObserver(() => { if (web.at) web.set(web.at); }).observe(field);
  }

  /* ---------- pointer ---------- */
  hero.addEventListener('pointermove', e => {
    if (still || !box || state.category || e.pointerType === 'touch' || scrollY > 220 || !JB.wide()) return;
    lean((e.clientX / innerWidth - 0.5) * -1.4, (e.clientY / innerHeight - 0.5) * -1.4);
    highlight(net.hit(box, e.clientX, e.clientY));
  });
  hero.addEventListener('pointerleave', () => { highlight(-1); lean(0, 0); });
  field.addEventListener('click', e => {
    if (JB.wide() || !box || state.category) return;
    const r = canvas.getBoundingClientRect(), k = net.hit(box, e.clientX - r.left, e.clientY - r.top);
    highlight(k === state.hi ? -1 : k);
  });
  const link = (el, k) => {
    el.addEventListener('pointerenter', () => highlight(k));
    el.addEventListener('pointerleave', () => highlight(-1));
    el.addEventListener('focusin', () => highlight(k));
    el.addEventListener('focusout', () => highlight(-1));
  };
  JB.all('.three [data-hi]').forEach(el => link(el, Number(el.dataset.hi)));
  JB.all('.cases li').forEach(el => link(el, 1));

  /* ---------- scroll, resize, theme ---------- */
  addEventListener('scroll', () => {
    if (still || !JB.wide()) return;
    ask();
  }, { passive: true });
  new ResizeObserver(arrange).observe(document.documentElement);
  new ResizeObserver(() => { if (still) drawStill(); else ask(); }).observe(field);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', arrange);
  document.addEventListener('jb:theme', () => {
    net.repaint();
    surface.forget();
    drawings.forEach(d => d.s.forget());
    if (still) drawStill(); else ask();
  });

  arrange();
  exact = true;
  net.play(2300, u => {
    state.grow = u;
    pace.frame();
    if (u === 1) exact = false;
    if (still) return;
    paint();
    /* prepare the later views while idle so scrolling never waits for them */
    if (u === 1 && JB.wide()) prepare();
  });
  function prepare() {
    const later = window.requestIdleCallback || (f => setTimeout(f, 200));
    const jobs = [
      () => surface.shot({ ...inField(field.getBoundingClientRect()), hi: -1 }),
      () => surface.buildLayers(inBand(band.getBoundingClientRect()).s),
      () => surface.shot({ ...inBand(band.getBoundingClientRect()), hi: -1 }),
      () => surface.shot({ ...inHire(hire.getBoundingClientRect()), hi: -1 })
    ];
    const next = () => { const job = jobs.shift(); if (job && !still) { if (!exact) job(); else jobs.unshift(job); later(next); } };
    later(next);
  }
})();
