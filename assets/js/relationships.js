/* Relationship map: word nodes joined by documented links. Used by the homepage
   hero and the explorers. Data comes from the page's #relationship-data block,
   which is generated from _data/relationships.yml. */
(function () {
  'use strict';

  const JB = window.JB, block = document.getElementById('relationship-data');
  if (!block) return;
  const data = JB.relationships = JSON.parse(block.textContent);
  const NS = 'http://www.w3.org/2000/svg';
  const TONE = { research: 'r', investigations: 'i', publications: 'p', about: 'a', me: 'me' };
  const LEVELS = [0.09, 0.2, 0.36, 0.58, 0.84, 1.12];
  let serial = 0;

  const curve = (a, b, k) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], q = (k % 2 ? 1 : -1) * 0.09, f = v => v.toFixed(1);
    return `M${f(a[0])} ${f(a[1])}Q${f((a[0] + b[0]) / 2 - dy * q)} ${f((a[1] + b[1]) / 2 + dx * q)} ${f(b[0])} ${f(b[1])}`;
  };

  class Web {
    constructor(el) {
      this.el = el;
      this.contours = el.querySelector('.ct');
      this.nodes = {};
      JB.all('.nd', el).forEach(n => { this.nodes[n.dataset.id] = n; });
      this.links = data.links.filter(l => this.nodes[l[0]] && this.nodes[l[1]]);
      for (const id in this.nodes) {
        const degree = this.links.filter(l => l[0] === id || l[1] === id).length;
        this.nodes[id].style.setProperty('--d', (9 + Math.min(9, degree) * 1.7).toFixed(1) + 'px');
      }
      const svg = el.querySelector('.xw'), defs = document.createElementNS(NS, 'defs'), name = 'link-' + (++serial) + '-';
      svg.append(defs);
      this.paths = this.links.map((l, i) => {
        const g = document.createElementNS(NS, 'linearGradient'), p = document.createElementNS(NS, 'path');
        g.id = name + i;
        g.setAttribute('gradientUnits', 'userSpaceOnUse');
        [l[0], l[1]].forEach((id, at) => {
          const s = document.createElementNS(NS, 'stop'), tone = TONE[data.nodes[id].category];
          s.setAttribute('offset', at);
          s.style.stopColor = `var(--${tone === 'me' ? 'ink' : tone})`;
          g.append(s);
        });
        defs.append(g);
        p.style.stroke = `url(#${g.id})`;
        p.gradient = g;
        svg.append(p);
        return p;
      });
    }

    /* positions: { id: [x, y] } as fractions of the map */
    set(at) {
      this.at = at;
      const W = this.el.clientWidth, H = this.el.clientHeight;
      for (const id in at) {
        this.nodes[id].style.left = at[id][0] * 100 + '%';
        this.nodes[id].style.top = at[id][1] * 100 + '%';
      }
      this.links.forEach((l, i) => {
        const a = [at[l[0]][0] * W, at[l[0]][1] * H], b = [at[l[1]][0] * W, at[l[1]][1] * H], g = this.paths[i].gradient;
        g.setAttribute('x1', a[0]); g.setAttribute('y1', a[1]);
        g.setAttribute('x2', b[0] + 0.01); g.setAttribute('y2', b[1] + 0.01);
        this.paths[i].setAttribute('d', curve(a, b, i));
      });
      if (this.contours) this.contour();
    }
    go(target) {
      if (this.stop) this.stop();
      const from = this.at || target;
      if (from === target) { this.set(target); return; }
      this.stop = JB.net.play(720, u => {
        const e = JB.ease(u), at = {};
        for (const id in target) at[id] = [JB.lerp(from[id][0], target[id][0], e), JB.lerp(from[id][1], target[id][1], e)];
        this.set(at);
      });
    }
    near(id) { return new Set(this.links.flatMap(l => (l[0] === id ? [l[1]] : l[1] === id ? [l[0]] : []))); }
    hot(id) {
      const near = id ? this.near(id) : null;
      for (const other in this.nodes) {
        this.nodes[other].classList.toggle('dim', !!id && other !== id && !near.has(other));
        this.nodes[other].classList.toggle('hot', other === id);
      }
      this.links.forEach((l, i) => {
        const on = l[0] === id || l[1] === id;
        this.paths[i].classList.toggle('hot', !!id && on);
        this.paths[i].classList.toggle('dim', !!id && !on);
      });
    }

    /* contour lines around each category: marching squares on a coarse grid */
    contour() {
      const c = this.contours, W = c.clientWidth, H = c.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
      if (!W) return;
      const cw = Math.round(W * d), ch = Math.round(H * d);
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
      const x = c.getContext('2d'), css = getComputedStyle(this.el);
      x.setTransform(d, 0, 0, d, 0, 0);
      x.clearRect(0, 0, W, H);
      const q = 12, nx = Math.ceil(W / q) + 1, ny = Math.ceil(H / q) + 1;
      for (const category of ['research', 'publications', 'investigations', 'about']) {
        const pts = Object.keys(this.nodes)
          .filter(id => (data.nodes[id].category === category || (category === 'about' && id === 'jb')) && !this.nodes[id].classList.contains('gone'))
          .map(id => [this.at[id][0] * W, this.at[id][1] * H + 12, id === 'jb' ? 1.5 : 1]);
        if (!pts.length) continue;
        const F = new Float32Array(nx * ny);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          let f = 0;
          for (const p of pts) {
            const dx = (i * q - p[0]) / 92, dy = (j * q - p[1]) / 58, r = dx * dx + dy * dy;
            if (r < 7) f += p[2] * Math.exp(-r);
          }
          F[j * nx + i] = f;
        }
        x.strokeStyle = css.getPropertyValue('--' + TONE[category]);
        LEVELS.forEach((L, n) => {
          x.globalAlpha = 0.13 + n * 0.055;
          x.lineWidth = n % 2 ? 1 : 0.75;
          x.beginPath();
          const line = (u, v) => { x.moveTo(u[0], u[1]); x.lineTo(v[0], v[1]); };
          for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
            const a = F[j * nx + i], b = F[j * nx + i + 1], e = F[(j + 1) * nx + i + 1], g = F[(j + 1) * nx + i];
            const m = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (e > L ? 2 : 0) | (g > L ? 1 : 0);
            if (!m || m === 15) continue;
            const X = i * q, Y = j * q;
            const top = [X + q * (L - a) / (b - a), Y], right = [X + q, Y + q * (L - b) / (e - b)];
            const bottom = [X + q * (L - g) / (e - g), Y + q], left = [X, Y + q * (L - a) / (g - a)];
            if (m === 1 || m === 14) line(left, bottom);
            else if (m === 2 || m === 13) line(bottom, right);
            else if (m === 3 || m === 12) line(left, right);
            else if (m === 4 || m === 11) line(top, right);
            else if (m === 6 || m === 9) line(top, bottom);
            else if (m === 7 || m === 8) line(left, top);
            else { line(left, top); line(bottom, right); }
          }
          x.stroke();
        });
      }
      x.globalAlpha = 1;
    }
  }

  JB.Web = Web;
  JB.tone = id => TONE[data.nodes[id].category];
})();
