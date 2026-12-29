/* Homepage network. One graph on one canvas: beside the hero, then spread above
   the three areas, then small beside the closing section. On small screens it
   stays inside the hero. With reduced motion each place gets its own still
   drawing that scrolls with the page. Includes user-initiated M7 Graph <->
   20x20 block-density Matrix unfolding scoped strictly to the hero rectangle. */
(function () {
  'use strict';

  const JB = window.JB, net = JB.net, matrix = JB.matrix, canvas = document.getElementById('net');
  const clamp = JB.clamp, find = s => document.querySelector(s);
  const hero = find('.hero'), field = find('.field'), band = find('.band'), column = find('.three>div'), hire = find('.hire');
  const heroN = find('.hero-n'), netCtl = find('.net-ctl');

  /* Graceful static fallback when Canvas 2D is unavailable */
  if (!canvas || !canvas.getContext || !canvas.getContext('2d') || !net) {
    if (field && !field.querySelector('.net-fallback')) {
      const img = document.createElement('img');
      img.className = 'net-fallback';
      img.src = '/assets/images/optimized/network-still.webp';
      img.alt = 'Illustrative representation of an eepsite relationship graph';
      img.width = 1000;
      img.height = 800;
      field.append(img);
    }
    if (canvas) canvas.hidden = true;
    if (netCtl) netCtl.hidden = true;
    return;
  }

  const page = canvas.parentNode;
  const HEADER = 84;
  const MATRIX_MS = 1150;
  const pace = new net.Pace(), surface = new net.Surface(canvas);
  const state = { grow: 0, hi: -1, category: null, dim: 1, par: [0, 0], aim: [0, 0] };
  const mat = {
    p: 0,               /* 0 = graph, 1 = 20x20 density matrix */
    target: 0,
    fromP: 0,
    elapsed: 0,
    running: false,
    paused: false,      /* explicit user pause, preserved across jb:theme */
    raf: 0,
    lastTs: 0,
    hover: null,        /* { i, j } bin pair under pointer or selected via probe */
    layout: null,       /* last canvas-local matrix rect */
    tableOpen: false
  };
  let box = null, queued = false, exact = false, heroVisible = true, stopGrow = null;
  let needsFieldRepaint = false, paintCount = 0;

  /* Idle background-preparation queue (never spin-retries when Matrix is open!) */
  let prepJobs = [], prepHandle = 0, prepUsesIdle = false, prepStarted = false;
  const cancelPrep = () => {
    if (!prepHandle) return;
    if (prepUsesIdle && window.cancelIdleCallback) window.cancelIdleCallback(prepHandle);
    else clearTimeout(prepHandle);
    prepHandle = 0;
  };
  const canPrep = () => prepJobs.length > 0 && !still && JB.wide() && heroVisible && !document.hidden && !exact && !mat.running && mat.p === 0;
  const schedulePrep = () => {
    if (prepHandle || !canPrep()) return;
    const run = () => {
      prepHandle = 0;
      if (!canPrep()) return;
      const job = prepJobs.shift();
      if (job) job();
      if (canPrep()) schedulePrep();
    };
    if (window.requestIdleCallback) { prepUsesIdle = true; prepHandle = window.requestIdleCallback(run); }
    else { prepUsesIdle = false; prepHandle = setTimeout(run, 200); }
  };

  /* ---------- UI elements for M7 controls ---------- */
  const btnGraph = find('[data-net-view="graph"]');
  const btnMatrix = find('[data-net-view="matrix"]');
  const btnPause = find('[data-net-pause]');
  const btnReset = find('[data-net-reset]');
  const btnTable = find('[data-net-table]');
  const btnTableClose = find('[data-net-table-close]');
  const tableWrap = document.getElementById('matrixTableWrap');
  const tableEl = document.getElementById('matrixTable');
  const rowSel = document.getElementById('matBinRow');
  const colSel = document.getElementById('matBinCol');
  const probeOut = document.getElementById('matProbeOut');
  const readoutEl = document.getElementById('netReadout');
  const statusEl = document.getElementById('netStatus');
  const hasMatrix = !!(matrix && netCtl && btnGraph && btnMatrix);

  const announce = msg => { if (statusEl) statusEl.textContent = msg; };

  function updateProbeOut() {
    if (!matrix || !probeOut || !rowSel || !colSel) return;
    const i = Number(rowSel.value) || 0, j = Number(colSel.value) || 0;
    probeOut.textContent = matrix.describePair(i, j);
  }

  function syncMatrixUI() {
    if (!hasMatrix) return;
    const isMatrixSide = mat.target === 1 || mat.p >= 0.5;
    btnGraph.setAttribute('aria-pressed', String(!isMatrixSide));
    btnMatrix.setAttribute('aria-pressed', String(isMatrixSide));
    const mid = mat.running || (mat.p > 0.001 && mat.p < 0.999);
    if (btnPause) {
      btnPause.hidden = !mid && !mat.paused;
      btnPause.textContent = mat.paused ? 'Resume' : 'Pause';
      btnPause.setAttribute('aria-pressed', String(mat.paused));
      btnPause.setAttribute('aria-label', mat.paused ? 'Resume graph to matrix transition' : 'Pause graph to matrix transition');
    }
    if (btnReset) {
      btnReset.hidden = mat.p <= 0.001 && mat.target === 0 && !mat.paused;
    }
    if (btnTable) {
      const showTableBtn = mat.p >= 0.5 || mat.target === 1;
      btnTable.hidden = !showTableBtn;
      btnTable.setAttribute('aria-expanded', String(mat.tableOpen && showTableBtn));
      if (!showTableBtn && tableWrap) {
        mat.tableOpen = false;
        tableWrap.hidden = true;
      }
    }
    updateReadout();
    const label = mat.p >= 0.99
      ? 'Illustrative 20 by 20 block-density matrix of the synthetic four-community graph'
      : 'Illustrative representation of an eepsite relationship graph';
    canvas.setAttribute('aria-label', label);
    drawings.forEach(({ s, host }) => { if (host === field) s.canvas.setAttribute('aria-label', label); });
  }

  /* Fix Codex P2: in reduced-motion still mode `box` is intentionally null;
     allow readout whenever on the desktop still hero canvas or live hero box. */
  function updateReadout() {
    if (!readoutEl) return;
    const onHero = still ? drawings.some(d => d.host === field) : !!(box && box.hero);
    if (mat.p < 0.85 || state.category || !onHero) {
      readoutEl.hidden = true;
      readoutEl.textContent = '';
      return;
    }
    if (mat.hover && matrix) {
      readoutEl.textContent = matrix.describePair(mat.hover.i, mat.hover.j);
      readoutEl.hidden = false;
    } else {
      readoutEl.hidden = true;
      readoutEl.textContent = '';
    }
  }

  /* ---------- where the network sits ---------- */
  const inField = r => ({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.52, s: Math.min(r.width * 0.485, r.height * 0.565), name: 'home', from: net.views.home });
  const inBand = r => {
    const step = column.getBoundingClientRect().width + 44, s = Math.min(step * 0.92, r.height * 1.02);
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.49, s, name: 'areas', from: net.views.home, to: net.views.areas(step / s), p: 1 };
  };
  const inHire = r => ({ x: r.left + r.width * 0.80, y: r.top + r.height * 0.52, s: Math.min(r.width * 0.19, r.height * 0.48), name: 'close', from: net.views.close });

  function heroRectLocal(targetCanvas) {
    const cr = targetCanvas.getBoundingClientRect();
    const fr = field.getBoundingClientRect();
    return {
      left: fr.left - cr.left,
      top: fr.top - cr.top,
      width: fr.width,
      height: fr.height
    };
  }

  function where(W, H) {
    if (!JB.wide()) return { x: W * 0.5, y: H * 0.49, s: Math.min(W * 0.435, H * 0.5), name: 'home', from: net.views.home, al: 1, hero: true };
    const h = hero.getBoundingClientRect(), b = band.getBoundingClientRect(), e = hire.getBoundingClientRect();
    const near = clamp((H - e.top) / (H * 0.5)), enter = clamp((H * 1.02 - b.top) / (H * 0.42)), leave = clamp(1 - (b.bottom - HEADER) / (b.height * 0.75));
    if (near > 0) return { ...inHire(e), al: 0.85 * near };
    if (enter > 0) return { ...inBand(b), p: JB.ease(clamp(enter * 1.15)), al: enter * (1 - leave) };
    const at = inField(field.getBoundingClientRect());
    return { ...at, y: at.y + scrollY * 0.42, al: 1 - clamp(scrollY / (h.height * 0.62)), hero: true };
  }

  /* ---------- matrix transition ownership (single rAF handle, zero idle loop) ---------- */
  function cancelMatRaf() {
    if (mat.raf) { cancelAnimationFrame(mat.raf); mat.raf = 0; }
    mat.lastTs = 0;
  }

  function resetMatrix(silent) {
    cancelMatRaf();
    mat.running = false;
    mat.paused = false;
    mat.p = 0;
    mat.target = 0;
    mat.fromP = 0;
    mat.elapsed = 0;
    mat.hover = null;
    mat.layout = null;
    if (tableWrap) tableWrap.hidden = true;
    mat.tableOpen = false;
    syncMatrixUI();
    if (!silent) { if (still) drawStill(); else ask(); }
    schedulePrep();
  }

  function tickMatrix(now) {
    mat.raf = 0;
    if (!mat.running || mat.paused || document.hidden || !heroVisible || state.category) return;
    if (!mat.lastTs) mat.lastTs = now;
    const dt = Math.min(64, now - mat.lastTs);
    mat.lastTs = now;
    mat.elapsed += dt;
    const span = Math.max(120, Math.abs(mat.target - mat.fromP) * MATRIX_MS);
    const u = clamp(mat.elapsed / span);
    mat.p = JB.lerp(mat.fromP, mat.target, JB.ease(u));
    if (still) drawStill(); else paint();
    if (u >= 1) {
      mat.p = mat.target;
      mat.running = false;
      mat.paused = false;
      if (mat.p === 0) mat.layout = null;
      syncMatrixUI();
      announce(mat.p === 1 ? 'Showing 20 by 20 synthetic block-density matrix.' : 'Returned to four-community network graph.');
      if (mat.p === 0) schedulePrep();
      return;
    }
    mat.raf = requestAnimationFrame(tickMatrix);
  }

  function goMatrix(target, opts = {}) {
    if (!hasMatrix || state.category) return;
    cancelPrep();
    if (stopGrow) { stopGrow(); stopGrow = null; state.grow = 1; exact = false; }
    if (drifting) { cancelAnimationFrame(drifting); drifting = 0; state.par = [0, 0]; state.aim = [0, 0]; }
    cancelMatRaf();
    mat.hover = null;
    mat.target = target;
    mat.fromP = mat.p;
    mat.elapsed = 0;
    mat.paused = false;

    if (target === 0 && tableWrap) {
      mat.tableOpen = false;
      tableWrap.hidden = true;
    }

    if (opts.instant || JB.still() || Math.abs(mat.target - mat.p) < 0.002) {
      mat.p = target;
      mat.running = false;
      if (target === 0) mat.layout = null;
      syncMatrixUI();
      if (still) drawStill(); else ask();
      if (!opts.quiet) announce(target === 1 ? 'Showing 20 by 20 synthetic block-density matrix.' : 'Returned to four-community network graph.');
      if (target === 0) schedulePrep();
      return;
    }

    mat.running = true;
    syncMatrixUI();
    if (heroVisible && !document.hidden) {
      mat.raf = requestAnimationFrame(tickMatrix);
    }
  }

  function togglePause() {
    if (!mat.running && !mat.paused) return;
    mat.paused = !mat.paused;
    if (mat.paused) {
      cancelMatRaf();
      announce('Transition paused.');
    } else if (mat.running && heroVisible && !document.hidden && !state.category) {
      mat.lastTs = 0;
      mat.raf = requestAnimationFrame(tickMatrix);
      announce('Transition resumed.');
    }
    syncMatrixUI();
  }

  /* ---------- painting ---------- */
  const full = () => { const W = innerWidth; return Math.min(devicePixelRatio || 1, W > 1700 ? 1.25 : W > 980 ? 1.5 : 2); };
  function paint() {
    queued = false;
    if (still) return;
    // Skip offscreen field-only paints (e.g. mobile hovering .three or .cases below the hero)
    if (!JB.wide() && !heroVisible) { needsFieldRepaint = true; return; }
    needsFieldRepaint = false;
    const moving = exact || mat.running;
    if (!surface.size(moving ? pace.density(full()) : full())) return;
    paintCount++;
    box = where(surface.W, surface.H);

    // Yield matrix state cleanly before scrolling into .band or .hire
    if (!box.hero && (mat.p > 0 || mat.running || mat.target > 0)) {
      resetMatrix(true);
    }

    const o = { ...box, al: box.al * (box.hero ? state.dim : 1), hi: state.hi, par: box.hero && state.par[0] ? state.par : null };
    if (hasMatrix && box.hero && mat.p > 0.001 && !state.category) {
      const rect = JB.wide() ? heroRectLocal(canvas) : { left: 0, top: 0, width: surface.W, height: surface.H };
      if (JB.wide()) rect.top += scrollY * 0.42;
      mat.layout = matrix.render(surface, o, rect, mat.p, { hover: mat.hover });
      return;
    }
    mat.layout = null;
    if (exact && o.al > 0.012) surface.exact({ ...o, grow: state.grow });
    else if (o.to && o.p < 1 && state.hi < 0) surface.morph(o);
    else surface.settled(o);
  }
  const ask = () => {
    if (!JB.wide() && !heroVisible) { needsFieldRepaint = true; return; }
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  };
  const highlight = k => {
    if (!JB.wide() && !heroVisible) { state.hi = k; needsFieldRepaint = true; return; }
    if (k !== state.hi) { state.hi = k; if (still) drawStill(); else ask(); }
  };

  /* pointer depth: nearer points shift a little more */
  let drifting = 0;
  function drift() {
    if (mat.p > 0 || mat.running || !heroVisible || document.hidden) { drifting = 0; exact = false; return; }
    pace.frame();
    if (pace.slow) state.aim = [0, 0];
    const dx = state.aim[0] - state.par[0], dy = state.aim[1] - state.par[1];
    exact = Math.abs(dx) + Math.abs(dy) >= 0.004;
    state.par = exact ? [state.par[0] + dx * 0.09, state.par[1] + dy * 0.09] : [state.aim[0], state.aim[1]];
    paint();
    drifting = exact ? requestAnimationFrame(drift) : 0;
  }
  const lean = (x, y) => {
    if (mat.p > 0 || mat.running || state.category || !heroVisible || document.hidden) return;
    state.aim = pace.slow ? [0, 0] : [x, y];
    if (!drifting && !still && state.grow === 1) drifting = requestAnimationFrame(drift);
  };

  /* ---------- reduced motion: still drawings that belong to the page ---------- */
  let still = false, drawings = [];
  const drawStill = () => drawings.forEach(({ s, host, at }) => {
    if (!s.size(full())) return;
    if (host === field) paintCount++;
    const c = s.canvas.getBoundingClientRect(), r = host.getBoundingClientRect(), o = at(r);
    const localO = { ...o, x: o.x - c.left, y: o.y - c.top, al: o.name === 'close' ? 0.85 : o.name === 'home' ? state.dim : 1, hi: -1 };
    if (host === field && hasMatrix && mat.p > 0.001 && !state.category) {
      mat.layout = matrix.render(s, localO, heroRectLocal(s.canvas), mat.p, { hover: mat.hover });
    } else {
      if (host === field) mat.layout = null;
      s.settled(localO);
    }
  });
  function arrange() {
    const small = !JB.wide();
    const wasStill = still;
    still = JB.still() && !small;
    drawings.forEach(d => d.s.canvas.remove());
    drawings = [];
    canvas.hidden = still;
    canvas.classList.toggle('in-field', small);
    const parent = small ? field : page;
    if (canvas.parentNode !== parent) { if (small) field.append(canvas); else page.prepend(canvas); }
    surface.forget();
    if (JB.still() && mat.running) {
      cancelMatRaf();
      mat.p = mat.target;
      mat.running = false;
      mat.paused = false;
      syncMatrixUI();
    }
    if (!still) { ask(); schedulePrep(); return; }
    cancelPrep();
    if (!wasStill && stopGrow) { stopGrow(); stopGrow = null; state.grow = 1; exact = false; }
    [[field, inField], [band, inBand], [hire, inHire]].forEach(([host, at]) => {
      const c = document.createElement('canvas');
      c.className = 'net-still';
      if (host === field) {
        const lbl = mat.p >= 0.99 ? 'Illustrative 20 by 20 block-density matrix of the synthetic four-community graph' : canvas.getAttribute('aria-label');
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', lbl);
      } else c.setAttribute('aria-hidden', 'true');
      host.prepend(c);
      drawings.push({ s: new net.Surface(c), host, at });
    });
    drawStill();
    updateReadout();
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
      if (category && (mat.p > 0 || mat.running || mat.target > 0 || mat.paused)) {
        resetMatrix(true);
      }
      state.category = category;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.show === category)));
      says.textContent = '';
      web.hot(null);
      field.classList.toggle('on', !!category);
      state.hi = -1;
      lean(0, 0);
      if (netCtl) netCtl.hidden = !hasMatrix || !!category;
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

  /* ---------- wire M7 controls (no global Space/Escape/R interception) ---------- */
  if (hasMatrix) {
    netCtl.hidden = false;
    if (tableEl) matrix.fillSummaryTable(tableEl);
    if (rowSel && colSel) {
      matrix.fillBinSelectors(rowSel, colSel);
      rowSel.value = '18'; // Ice-blue dense core default example
      colSel.value = '18';
      updateProbeOut();
      const onProbeChange = () => {
        const i = Number(rowSel.value) || 0, j = Number(colSel.value) || 0;
        mat.hover = { i, j };
        updateProbeOut();
        updateReadout();
        if (mat.p >= 0.85) { if (still) drawStill(); else ask(); }
      };
      rowSel.addEventListener('change', onProbeChange);
      colSel.addEventListener('change', onProbeChange);
    }
    btnGraph.addEventListener('click', () => goMatrix(0));
    btnMatrix.addEventListener('click', () => goMatrix(1));
    if (btnPause) btnPause.addEventListener('click', togglePause);
    if (btnReset) btnReset.addEventListener('click', () => {
      goMatrix(0, { instant: true, quiet: true });
      announce('Reset to four-community network graph.');
      btnMatrix.focus({ preventScroll: true });
    });
    const toggleTable = force => {
      const next = force !== undefined ? force : !mat.tableOpen;
      mat.tableOpen = next;
      if (tableWrap) tableWrap.hidden = !next;
      if (btnTable) btnTable.setAttribute('aria-expanded', String(next));
      if (next && btnTableClose) btnTableClose.focus({ preventScroll: true });
      if (!next && mat.hover) { mat.hover = null; updateReadout(); if (still) drawStill(); else ask(); }
    };
    if (btnTable) btnTable.addEventListener('click', () => toggleTable());
    if (btnTableClose) btnTableClose.addEventListener('click', () => {
      toggleTable(false);
      if (btnTable) btnTable.focus({ preventScroll: true });
    });
    if (heroN) {
      heroN.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || state.category) return;
        if (mat.tableOpen) {
          e.stopPropagation();
          toggleTable(false);
          if (btnTable) btnTable.focus({ preventScroll: true });
        } else if (mat.p > 0 || mat.target > 0 || mat.running) {
          e.stopPropagation();
          goMatrix(0);
          btnMatrix.focus({ preventScroll: true });
        }
      });
    }
    syncMatrixUI();
  }

  /* ---------- pointer ---------- */
  hero.addEventListener('pointermove', e => {
    if (state.category || e.pointerType === 'touch' || mat.tableOpen || (tableWrap && tableWrap.contains(e.target))) return;
    if (mat.p >= 0.85 && mat.layout && matrix) {
      const targetCv = still ? (drawings[0] && drawings[0].s.canvas) : canvas;
      if (!targetCv) return;
      const r = targetCv.getBoundingClientRect();
      const hit = matrix.hitCell(mat.layout, e.clientX - r.left, e.clientY - r.top);
      const changed = (hit === null) !== (mat.hover === null) || (hit && mat.hover && (hit.i !== mat.hover.i || hit.j !== mat.hover.j));
      if (changed) {
        mat.hover = hit;
        if (hit && rowSel && colSel) { rowSel.value = String(hit.i); colSel.value = String(hit.j); updateProbeOut(); }
        updateReadout();
        if (still) drawStill(); else ask();
      }
      return;
    }
    if (still || !box || mat.p > 0 || mat.running || scrollY > 220 || !JB.wide()) return;
    lean((e.clientX / innerWidth - 0.5) * -1.4, (e.clientY / innerHeight - 0.5) * -1.4);
    highlight(net.hit(box, e.clientX, e.clientY));
  });
  hero.addEventListener('pointerleave', () => {
    if (mat.hover && !mat.tableOpen) { mat.hover = null; updateReadout(); if (still) drawStill(); else ask(); }
    highlight(-1);
    lean(0, 0);
  });
  field.addEventListener('click', e => {
    if (JB.wide() || !box || state.category || mat.p > 0 || mat.running) return;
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

  /* ---------- observe ACTUAL .hero region & tab visibility ---------- */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      const wasVisible = heroVisible;
      heroVisible = entries.some(en => en.isIntersecting);
      if (!heroVisible) {
        cancelMatRaf();
        cancelPrep();
        if (drifting) { cancelAnimationFrame(drifting); drifting = 0; }
      } else if (!wasVisible) {
        if (mat.running && !mat.paused && !document.hidden && !state.category) {
          mat.lastTs = 0;
          mat.raf = requestAnimationFrame(tickMatrix);
        } else if (needsFieldRepaint && !still) {
          ask();
        }
        schedulePrep();
      }
    }, { threshold: 0.01 }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelMatRaf();
      cancelPrep();
      if (drifting) { cancelAnimationFrame(drifting); drifting = 0; }
    } else {
      if (mat.running && !mat.paused && heroVisible && !state.category) {
        mat.lastTs = 0;
        mat.raf = requestAnimationFrame(tickMatrix);
      }
      schedulePrep();
    }
  });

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
    // Explicit pause state mat.paused is strictly preserved across theme switches!
    if (still) drawStill(); else paint();
  });

  /* Expose lightweight read-only handle for automated regression checks */
  JB.heroMatrixState = () => ({
    p: mat.p, target: mat.target, running: mat.running, paused: mat.paused,
    heroVisible, tableOpen: mat.tableOpen, category: state.category, dim: state.dim,
    layout: mat.layout, paintCount, prepPending: !!prepHandle, prepRemaining: prepJobs.length,
    invariants: hasMatrix ? matrix.data.invariants : null
  });

  arrange();
  exact = true;
  stopGrow = net.play(2300, u => {
    state.grow = u;
    pace.frame();
    if (u === 1) { exact = false; stopGrow = null; }
    if (still) return;
    paint();
    if (u === 1 && JB.wide() && !prepStarted) {
      prepStarted = true;
      prepJobs = [
        () => surface.shot({ ...inField(field.getBoundingClientRect()), hi: -1 }),
        () => surface.buildLayers(inBand(band.getBoundingClientRect()).s),
        () => surface.shot({ ...inBand(band.getBoundingClientRect()), hi: -1 }),
        () => surface.shot({ ...inHire(hire.getBoundingClientRect()), hi: -1 })
      ];
      schedulePrep();
    }
  });
})();
