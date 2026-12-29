/* Illustrative network renderer (Canvas 2D). One fixed graph; a "view" only
   changes where the four communities sit. It never represents live data.

   Three ways to draw, cheapest first:
     snapshot  a settled view is rendered once, then moved or faded as one image
     layers    while one view turns into another, each community is one image and
               only the links between communities are recalculated
     exact     every point and link; used to build the other two and for the
               opening and pointer movement                                     */
(function () {
  'use strict';

  const JB = window.JB;
  const GRAPH = JB.graph;
  if (!GRAPH || !document.createElement('canvas').getContext) return;

  /* ---------- graph in flat arrays ---------- */
  const count = GRAPH.n.length;
  const nk = new Uint8Array(count), nt = new Uint8Array(count);
  const nx = new Float32Array(count), ny = new Float32Array(count);
  const nw = new Float32Array(count), nz = new Float32Array(count), nd = new Float32Array(count);
  GRAPH.n.forEach((n, i) => {
    nk[i] = n[0]; nt[i] = n[1];
    nx[i] = n[2] / 1000 - GRAPH.hub[n[0]][0];
    ny[i] = n[3] / 1000 - GRAPH.hub[n[0]][1];
    nw[i] = n[4] / 100; nz[i] = n[5] / 100;
    nd[i] = nt[i] === 2 ? 0 : 0.12 + Math.hypot(nx[i], ny[i]) * 0.9;
  });
  /* links inside a community, in nine weight groups so overlaps still build up */
  const inner = [0, 1, 2, 3].map(() => Array.from({ length: 9 }, () => []));
  const bridges = [];
  GRAPH.e.forEach((e, i) => {
    const link = { a: e[0], b: e[1], o: e[2], j: (i * 37 % 100) / 100 };
    if (link.o) bridges.push(link); else inner[nk[link.a]][i % 9].push(link);
  });
  /* connecting points (type 3) move by their own rule between views, so they are
     kept apart from the points that belong firmly to one community */
  const points = [], centres = [], firmPoints = [], loosePoints = [];
  for (let i = 0; i < count; i++) {
    if (nt[i] === 2) { centres.push(i); continue; }
    points.push(i);
    (nt[i] === 3 ? loosePoints : firmPoints).push(i);
  }

  /* community centres and scales, in units of the drawing box */
  const views = {
    home: GRAPH.hub.map((h, i) => [h[0] * 0.98, h[1] * 0.93, i === 3 ? 1.1 : 1.2]),
    close: [[-0.36, -0.26, 0.86], [0.40, -0.20, 0.86], [-0.02, 0.34, 0.86], [0.48, 0.36, 0.8]],
    /* one community above each of three columns that are `c` units apart */
    areas: c => [[-c, 0, 1], [0, -0.02, 1], [c, 0, 1], [c * 0.5, 0.30, 0.6]]
  };

  /* ---------- colours, read once per theme ---------- */
  let palette = null;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const colours = () => {
    if (palette) return palette;
    const css = getComputedStyle(document.documentElement), get = n => css.getPropertyValue(n).trim();
    const dark = document.documentElement.dataset.theme === 'dark';
    const c = ['--n0', '--n1', '--n2', '--n3'].map(n => rgb(get(n)));
    const sprite = (q, t) => {
      const m = document.createElement('canvas'); m.width = m.height = 64;
      const x = m.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      const core = dark ? q.map(v => Math.round(v + (255 - v) * t)) : q;
      g.addColorStop(0, `rgba(${core},1)`);
      g.addColorStop(0.30, `rgba(${core},1)`);
      g.addColorStop(0.38, `rgba(${q},${dark ? 0.42 : 0.25})`);
      g.addColorStop(0.62, `rgba(${q},${dark ? 0.10 : 0.05})`);
      g.addColorStop(1, `rgba(${q},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      return m;
    };
    palette = { c, dark, bg: get('--bg'), ink: get('--ink'), sprites: c.map(q => [sprite(q, 0.25), sprite(q, 0.72)]) };
    return palette;
  };

  const mix = (A, B, p) => A.map((a, k) => a.map((v, i) => v + (B[k][i] - v) * p));
  const focus = (k, hi) => (hi < 0 ? 1 : k === hi ? 1.5 : 0.22);
  const unit = s => Math.max(0.55, Math.min(1.25, s / 420));

  /* ---------- exact drawing, in steps ---------- */
  const gx = new Float32Array(count), gy = new Float32Array(count), gu = new Float32Array(count);

  /* o: x, y, s  box centre and scale in CSS px;  C centres;  grow 0..1;  par pointer offset */
  function place(C, o, spread) {
    const grow = o.grow === undefined ? 1 : o.grow, px = o.par ? o.par[0] * 16 : 0, py = o.par ? o.par[1] * 16 : 0;
    for (let i = 0; i < count; i++) {
      const c = C[nk[i]], u = Math.min(1, Math.max(0, grow * 1.7 - nd[i])), e = 1 - (1 - u) * (1 - u) * (1 - u);
      const size = nt[i] === 3 ? c[2] * spread : c[2], dz = (nz[i] - 0.5) * 2;
      gx[i] = o.x + (c[0] + nx[i] * size * e) * o.s + px * dz;
      gy[i] = o.y + (c[1] + ny[i] * size * e) * o.s + py * dz;
      gu[i] = u;
    }
  }
  function drawInner(x, k, P, U, alpha) {
    for (let q = 0; q < 9; q++) {
      x.beginPath();
      for (const e of inner[k][q]) {
        const a = e.a, b = e.b;
        if (gu[b] < 0.02) continue;
        const f = (e.j - 0.5) * 0.28;
        x.moveTo(gx[a], gy[a]);
        x.quadraticCurveTo((gx[a] + gx[b]) / 2 - (gy[b] - gy[a]) * f, (gy[a] + gy[b]) / 2 + (gx[b] - gx[a]) * f, gx[b], gy[b]);
      }
      x.strokeStyle = `rgba(${P.c[k]},${(P.dark ? 0.36 : 0.27) * alpha * (0.55 + q * 0.10)})`;
      x.lineWidth = (0.55 + q * 0.035) * U;
      x.stroke();
    }
  }
  /* links between communities follow shared bundles */
  function drawBridges(x, C, o, P, U, hi, alpha) {
    const grow = o.grow === undefined ? 1 : o.grow;
    if (grow < 0.55) return;
    const S = o.s, fade = Math.min(1, (grow - 0.55) * 3);
    for (const e of bridges) {
      const a = e.a, b = e.b;
      if (gu[a] < 0.05 || gu[b] < 0.05) continue;
      const k1 = nk[a], k2 = nk[b], ax = gx[a], ay = gy[a], bx = gx[b], by = gy[b];
      const al = (e.o === 1 ? (P.dark ? 0.44 : 0.38) : 0.3) * alpha * Math.max(focus(k1, hi), focus(k2, hi)) * fade;
      if (k1 === k2) x.strokeStyle = `rgba(${P.c[k1]},${al})`;
      else {
        const g = x.createLinearGradient(ax, ay, bx, by);
        g.addColorStop(0, `rgba(${P.c[k1]},${al})`);
        g.addColorStop(1, `rgba(${P.c[k2]},${al})`);
        x.strokeStyle = g;
      }
      x.lineWidth = (hi >= 0 && (k1 === hi || k2 === hi) ? 1.25 : 0.8) * U;
      x.beginPath(); x.moveTo(ax, ay);
      if (e.o === 1 && k1 !== k2) {
        const c = C[k1], d = C[k2];
        const hx = o.x + ((c[0] + d[0]) / 2 * 0.80 - (d[1] - c[1]) * 0.05) * S;
        const hy = o.y + ((c[1] + d[1]) / 2 * 0.80 + 0.03 + (d[0] - c[0]) * 0.05) * S;
        const j = (e.j - 0.5) * 46 * U, t = 0.86;
        const cx = (ax + bx) / 2 * (1 - t) + hx * t + j, cy = (ay + by) / 2 * (1 - t) + hy * t + j * 0.5;
        x.bezierCurveTo(ax + (cx - ax) * 0.72, ay + (cy - ay) * 0.72, bx + (cx - bx) * 0.72, by + (cy - by) * 0.72, bx, by);
      } else {
        const f = (e.j - 0.5) * 0.3;
        x.quadraticCurveTo((ax + bx) / 2 - (by - ay) * f, (ay + by) / 2 + (bx - ax) * f, bx, by);
      }
      x.stroke();
    }
  }
  function drawPoints(x, list, k, P, U, hi, alpha) {
    for (const i of list) {
      if ((k >= 0 && nk[i] !== k) || gu[i] < 0.03) continue;
      const r = (1.05 + nw[i] * 5.2) * (0.62 + nz[i] * 0.72) * U * 3;
      x.globalAlpha = Math.min(1, (nt[i] === 4 ? 0.4 : 0.46 + nz[i] * 0.54) * alpha * Math.min(1, focus(nk[i], hi)) * gu[i]);
      x.drawImage(P.sprites[nk[i]][nz[i] > 0.72 ? 1 : 0], gx[i] - r, gy[i] - r, r * 2, r * 2);
    }
    x.globalAlpha = 1;
  }
  function drawCentres(x, k, P, U, hi, alpha) {
    for (const i of centres) {
      if (k >= 0 && nk[i] !== k) continue;
      x.globalAlpha = Math.min(1, alpha * Math.min(1, focus(nk[i], hi)) * gu[i]);
      x.beginPath(); x.arc(gx[i], gy[i], (nk[i] === 3 ? 6 : 9) * U, 0, 7);
      x.fillStyle = P.bg; x.fill();
      x.fillStyle = `rgba(${P.c[nk[i]]},.42)`; x.fill();
      x.strokeStyle = P.ink; x.lineWidth = 2 * U; x.stroke();
    }
    x.globalAlpha = 1;
  }
  const blend = P => (P.dark ? 'lighter' : 'multiply');

  function exact(x, o) {
    const P = colours(), p = o.p || 0, U = unit(o.s), hi = o.hi === undefined ? -1 : o.hi, al = o.al === undefined ? 1 : o.al;
    const C = o.to ? mix(o.from, o.to, p) : o.from;
    place(C, o, o.to ? 1 - 0.62 * p : 1);
    x.lineCap = 'round';
    x.globalCompositeOperation = blend(P);
    for (let k = 0; k < 4; k++) drawInner(x, k, P, U, al * focus(k, hi));
    drawBridges(x, C, o, P, U, hi, al);
    x.globalCompositeOperation = 'source-over';
    drawPoints(x, points, -1, P, U, hi, al);
    drawCentres(x, -1, P, U, hi, al);
  }

  /* ---------- a canvas that knows how to draw cheaply ---------- */
  /* box around each community's firm points, relative to its centre */
  const extent = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
  firmPoints.forEach(i => {
    const b = extent[nk[i]];
    b[0] = Math.min(b[0], nx[i]); b[1] = Math.min(b[1], ny[i]); b[2] = Math.max(b[2], nx[i]); b[3] = Math.max(b[3], ny[i]);
  });
  class Surface {
    constructor(canvas) {
      this.canvas = canvas; this.x = canvas.getContext('2d');
      this.shots = new Map(); this.layers = null; this.blank = false;
    }
    /* density: device pixels per CSS pixel */
    size(density) {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      this.W = w; this.H = h; this.d = density;
      const cw = Math.round(w * density), ch = Math.round(h * density);
      if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
      return w > 0 && h > 0;
    }
    clear() {
      this.x.setTransform(this.d, 0, 0, this.d, 0, 0);
      this.x.clearRect(0, 0, this.W, this.H);
    }
    forget() { this.shots.clear(); this.layers = null; this.blank = false; }
    exact(o) { this.blank = false; this.clear(); exact(this.x, o); }

    /* a settled view as one image, rendered on first use */
    shot(o) {
      const slot = o.name + o.hi, key = [o.s.toFixed(1), this.d, o.par || ''].join();
      let m = this.shots.get(slot);
      if (!m || m.key !== key) {
        place(o.to ? mix(o.from, o.to, o.p) : o.from, { x: 0, y: 0, s: o.s, par: o.par }, o.to ? 1 - 0.62 * o.p : 1);
        let hw = 0, hh = 0;
        for (let i = 0; i < count; i++) { hw = Math.max(hw, Math.abs(gx[i])); hh = Math.max(hh, Math.abs(gy[i])); }
        hw = Math.ceil(hw + 24); hh = Math.ceil(hh + 24);
        m = document.createElement('canvas');
        m.width = hw * 2 * this.d; m.height = hh * 2 * this.d; m.hw = hw; m.hh = hh; m.key = key;
        const x = m.getContext('2d'); x.scale(this.d, this.d);
        exact(x, { ...o, x: hw, y: hh, al: 1, grow: 1 });
      }
      /* most recent last; keep six */
      this.shots.delete(slot); this.shots.set(slot, m);
      if (this.shots.size > 6) this.shots.delete(this.shots.keys().next().value);
      return m;
    }
    settled(o) {
      if (o.al < 0.012) { if (!this.blank) { this.clear(); this.blank = true; } return; }
      const m = this.shot(o), x = this.x, d = this.d;
      this.blank = false; this.clear();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalAlpha = Math.min(1, o.al);
      x.drawImage(m, Math.round((o.x - m.hw) * d), Math.round((o.y - m.hh) * d));
      x.globalAlpha = 1;
    }

    /* one image of links and one of points per community, drawn at scale 1.1 */
    buildLayers(s) {
      if (this.layers && this.layers.s === s && this.layers.d === this.d) return this.layers;
      const P = colours(), U = unit(s), d = this.d, f = 1.1 * s, pad = 30;
      const C = [0, 1, 2, 3].map(() => [0, 0, 1.1]);
      place(C, { x: 0, y: 0, s }, 1);
      const image = (k, paint) => {
        const b = extent[k], m = document.createElement('canvas');
        m.ox = b[0] * f - pad; m.oy = b[1] * f - pad;
        m.w = (b[2] - b[0]) * f + pad * 2; m.h = (b[3] - b[1]) * f + pad * 2;
        m.width = Math.ceil(m.w * d); m.height = Math.ceil(m.h * d);
        const x = m.getContext('2d'); x.scale(m.width / m.w, m.height / m.h); x.translate(-m.ox, -m.oy); x.lineCap = 'round';
        paint(x); return m;
      };
      this.layers = {
        s, d,
        lines: C.map((_, k) => image(k, x => { x.globalCompositeOperation = blend(P); drawInner(x, k, P, U, 1); })),
        dots: C.map((_, k) => image(k, x => { drawPoints(x, firmPoints, k, P, U, -1, 1); drawCentres(x, k, P, U, -1, 1); }))
      };
      return this.layers;
    }
    morph(o) {
      const L = this.buildLayers(o.s), P = colours(), x = this.x, C = mix(o.from, o.to, o.p);
      this.blank = false; this.clear();
      const put = (m, k) => { const f = C[k][2] / 1.1; x.drawImage(m, o.x + C[k][0] * o.s + m.ox * f, o.y + C[k][1] * o.s + m.oy * f, m.w * f, m.h * f); };
      x.globalCompositeOperation = blend(P);
      x.globalAlpha = Math.min(1, o.al);
      L.lines.forEach(put);
      x.globalAlpha = 1; x.lineCap = 'round';
      place(C, o, 1 - 0.62 * o.p);
      drawBridges(x, C, o, P, unit(o.s), -1, o.al);
      x.globalCompositeOperation = 'source-over';
      drawPoints(x, loosePoints, -1, P, unit(o.s), -1, o.al);
      x.globalAlpha = Math.min(1, o.al);
      L.dots.forEach(put);
      x.globalAlpha = 1;
    }
  }

  /* community nearest a point, or -1 */
  function hit(o, mx, my) {
    let best = 900, k = -1;
    for (let i = 0; i < count; i++) {
      const c = o.from[nk[i]], dx = o.x + (c[0] + nx[i] * c[2]) * o.s - mx, dy = o.y + (c[1] + ny[i] * c[2]) * o.s - my;
      const d = dx * dx + dy * dy;
      if (d < best) { best = d; k = nk[i]; }
    }
    return k;
  }

  /* Runs step(0..1) for `ms`, or once with 1 when motion is reduced. Returns stop(). */
  function play(ms, step) {
    if (JB.still()) { step(1); return () => {}; }
    let id = 0; const t0 = performance.now();
    const tick = now => { const u = JB.clamp((now - t0) / ms); step(u); if (u < 1) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }

  /* Lowers resolution while something moves if this device cannot keep up. */
  class Pace {
    constructor() { this.slow = false; this.last = 0; this.late = 0; }
    frame() {
      const now = performance.now(), gap = now - this.last; this.last = now;
      if (gap > 24 && gap < 400) { if (++this.late > 3) this.slow = true; }
    }
    density(full) { return this.slow ? Math.min(1, full) : full; }
  }

  JB.net = {
    Surface, Pace, views, hit, play,
    repaint: () => { palette = null; },
    colours, blend, unit, place,
    geom: { count, nk, nt, nx, ny, nw, nz, centres, points, inner, bridges, gx, gy, gu }
  };

  /* ---------- networks beside inner page headings ---------- */
  const banners = JB.all('canvas[data-net]').map(canvas => {
    const own = Number(canvas.dataset.net), surface = new Surface(canvas), pace = new Pace();
    let grow = 0, over = -1, box = null;
    const density = () => Math.min(devicePixelRatio || 1, 2);
    const draw = moving => {
      if (!surface.size(moving ? pace.density(density()) : density())) return;
      const W = surface.W, H = surface.H, A = views.home[own], z = Math.min(W * 0.70, H * 0.92);
      box = { name: 'home', from: views.home, x: W * 0.56 - A[0] * z * 0.62, y: H * 0.46 - A[1] * z * 0.62, s: z, al: 1, grow, hi: over >= 0 ? over : own };
      surface.exact(box);
      const x = surface.x, side = x.createLinearGradient(0, 0, W * 0.30, 0), foot = x.createLinearGradient(0, H * 0.72, 0, H);
      side.addColorStop(0, '#000'); side.addColorStop(1, 'transparent');
      foot.addColorStop(0, 'transparent'); foot.addColorStop(1, 'rgba(0,0,0,.86)');
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = side; x.fillRect(0, 0, W * 0.30, H);
      x.fillStyle = foot; x.fillRect(0, H * 0.72, W, H * 0.28);
      x.globalCompositeOperation = 'source-over';
    };
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || !box) return;
      const r = canvas.getBoundingClientRect(), k = hit(box, e.clientX - r.left, e.clientY - r.top);
      if (k !== over) { over = k; draw(); }
    });
    canvas.addEventListener('pointerleave', () => { if (over >= 0) { over = -1; draw(); } });
    play(1500, u => { grow = u; pace.frame(); draw(u < 1); });
    new ResizeObserver(() => { if (grow === 1) draw(); }).observe(canvas);
    return draw;
  });
  document.addEventListener('jb:theme', () => { palette = null; banners.forEach(draw => draw()); });
})();
