/* M7: Arc-to-Matrix Unfolding for the homepage synthetic hero graph.
   Computes the 20x20 size-proportional block-density matrix directly from
   JB.graph (zero duplicated graph data, density mode only) and renders smooth
   transitions strictly inside the hero graph bounding rectangle.

   Uses ONE sequential luminance-monotonic color ramp shared identically by
   all 400 cells and the legend bar; community hues remain on axis labels,
   divider ticks, and both marginal node strips.

   Illustrative synthetic data only -- never represents study measurements,
   observed threats, IOCs or attribution. */
(function () {
  'use strict';

  const JB = window.JB, net = JB.net, GRAPH = JB.graph;
  if (!net || !GRAPH || !net.geom) return;

  const ALLOC = [6, 6, 6, 2]; // Proportional to [409, 359, 390, 121] (~60-68 nodes/bin)
  const NAMES = ['Mint', 'Violet', 'Cyan', 'Ice-blue'];
  const SHORT = ['MINT', 'VIOLET', 'CYAN', 'ICE'];
  const SHORT_NARROW = ['MINT', 'VIO', 'CYAN', 'ICE'];
  const POWER = 0.35; // Single unified monotonic density scale: higher t === strictly higher rho

  // Strictly luminance-monotonic sequential ramps (matching legend bar & all 400 cells)
  const RAMP_DARK = [
    [11, 23, 40],    // 0.00: deep slate-navy (empty cell)
    [30, 77, 110],   // 0.33: cool ocean blue
    [54, 168, 184],  // 0.66: crisp teal-cyan
    [200, 251, 228]  // 1.00: bright ice-mint
  ];
  const RAMP_LIGHT = [
    [240, 244, 248], // 0.00: soft ice tint (empty cell)
    [155, 195, 217], // 0.33: muted slate blue
    [38, 123, 156],  // 0.66: deep cerulean teal
    [5, 59, 56]      // 1.00: dark forest-teal
  ];

  const clamp = JB.clamp, lerp = JB.lerp;
  const smooth = u => { const x = clamp(u); return x * x * (3 - 2 * x); };
  const mixRGB = (a, b, t) => [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];

  function rampRGB(t, dark) {
    const stops = dark ? RAMP_DARK : RAMP_LIGHT;
    const u = clamp(t) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(u));
    return mixRGB(stops[i], stops[i + 1], u - i);
  }

  function cellRGB(rho, maxRho, dark) {
    if (rho <= 0 || maxRho <= 0) return dark ? RAMP_DARK[0] : RAMP_LIGHT[0];
    return rampRGB(Math.pow(rho / maxRho, POWER), dark);
  }

  /* Relative WCAG luminance (0..1) for automated monotonicity tests */
  function relLum(rgb) {
    const lin = v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
  }

  /* ---------- build matrix and verify invariants directly from JB.graph ---------- */
  function buildMatrix(graph) {
    const N = graph.n.length;
    const B = ALLOC.reduce((s, v) => s + v, 0);
    const deg = new Int32Array(N);
    let selfLoops = 0;

    for (let i = 0; i < graph.e.length; i++) {
      const a = graph.e[i][0], b = graph.e[i][1];
      if (a === b) { selfLoops++; continue; }
      deg[a]++; deg[b]++;
    }

    const binComm = new Uint8Array(B);
    const binSize = new Int32Array(B);
    const binLocalIdx = new Int32Array(B); // index within community (0..kb-1)
    const nodeBin = new Uint8Array(N);
    const nodeRank = new Int32Array(N);
    const nodePos = new Float32Array(N);   // exact bin-aligned axis fraction in (0, 1)
    const commSize = [0, 0, 0, 0];
    let offset = 0, rank = 0;

    for (let k = 0; k < 4; k++) {
      const members = [];
      for (let i = 0; i < N; i++) if (graph.n[i][0] === k) members.push(i);
      members.sort((a, b) => (deg[b] - deg[a]) || (a - b));
      commSize[k] = members.length;
      const kb = ALLOC[k];
      for (let b = 0; b < kb; b++) {
        binComm[offset + b] = k;
        binLocalIdx[offset + b] = b;
      }
      const binMembers = Array.from({ length: kb }, () => []);
      for (let idx = 0; idx < members.length; idx++) {
        const u = members[idx];
        const local = Math.min(kb - 1, Math.floor((idx * kb) / members.length));
        const bin = offset + local;
        nodeBin[u] = bin;
        binSize[bin]++;
        nodeRank[u] = rank++;
        binMembers[local].push(u);
      }
      // Compute exact bin-aligned position: floor(nodePos[u] * B) === nodeBin[u] for every u
      for (let local = 0; local < kb; local++) {
        const list = binMembers[local];
        const bin = offset + local;
        for (let r = 0; r < list.length; r++) {
          nodePos[list[r]] = (bin + (r + 0.5) / list.length) / B;
        }
      }
      offset += kb;
    }

    const count = new Float32Array(B * B);
    const density = new Float32Array(B * B);
    const possiblePairs = new Float32Array(B * B);
    const macroCount = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    const macroDensity = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    let edgeTotal = 0;

    for (let i = 0; i < graph.e.length; i++) {
      const u = graph.e[i][0], v = graph.e[i][1];
      if (u === v) continue;
      edgeTotal++;
      const bi = nodeBin[u], bj = nodeBin[v];
      count[bi * B + bj] += 1;
      if (bi !== bj) count[bj * B + bi] += 1;
      const ku = graph.n[u][0], kv = graph.n[v][0];
      macroCount[ku][kv] += 1;
      if (ku !== kv) macroCount[kv][ku] += 1;
    }

    let maxRho = 0, maxRhoDiag = 0, maxRhoOff = 0;
    let upperBinSum = 0, symmetric = true;

    for (let i = 0; i < B; i++) {
      for (let j = 0; j < B; j++) {
        const idx = i * B + j;
        const c = count[idx];
        if (c !== count[j * B + i]) symmetric = false;
        if (i <= j) upperBinSum += c;
        const possible = i === j
          ? (binSize[i] * (binSize[i] - 1)) / 2
          : binSize[i] * binSize[j];
        possiblePairs[idx] = possible;
        const rho = possible > 0 ? c / possible : 0;
        density[idx] = rho;
        if (rho > maxRho) maxRho = rho;
        if (binComm[i] === binComm[j]) { if (rho > maxRhoDiag) maxRhoDiag = rho; }
        else { if (rho > maxRhoOff) maxRhoOff = rho; }
      }
    }

    let upperMacroSum = 0;
    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 4; b++) {
        const c = macroCount[a][b];
        if (a <= b) upperMacroSum += c;
        const possible = a === b
          ? (commSize[a] * (commSize[a] - 1)) / 2
          : commSize[a] * commSize[b];
        macroDensity[a][b] = possible > 0 ? c / possible : 0;
      }
    }

    let binSizeSum = 0;
    for (let b = 0; b < B; b++) binSizeSum += binSize[b];

    let stripAligned = true;
    for (let u = 0; u < N; u++) {
      if (Math.floor(nodePos[u] * B) !== nodeBin[u]) { stripAligned = false; break; }
    }

    // Precompute deterministic representative edge indices for mid-morph rays.
    // Tuple is [rowNode, colNode] so row/column endpoints always match the target cell.
    const rayEdges = [];
    for (let i = 0; i < graph.e.length; i++) {
      const u = graph.e[i][0], v = graph.e[i][1];
      if (u === v) continue;
      if (graph.n[u][0] !== graph.n[v][0] || i % 7 === 0) {
        const swap = (rayEdges.length % 2) === 1;
        rayEdges.push(swap ? [v, u] : [u, v]);
      }
    }

    return {
      N, B, alloc: ALLOC.slice(), commSize, binComm, binLocalIdx, binSize,
      nodeBin, nodeRank, nodePos,
      count, density, possiblePairs, macroCount, macroDensity,
      maxRho, maxRhoDiag, maxRhoOff,
      totalEdges: edgeTotal, rayEdges,
      invariants: {
        nodes: N,
        edges: edgeTotal,
        selfLoops,
        binSizeSum,
        symmetric,
        edgeConserved: upperBinSum === edgeTotal,
        macroConserved: upperMacroSum === edgeTotal,
        stripAligned
      }
    };
  }

  const M = buildMatrix(GRAPH);
  const G = net.geom;
  // Pre-allocated coordinate buffers for zero per-frame garbage collection
  const homeX = new Float32Array(G.count), homeY = new Float32Array(G.count);
  const rowX = new Float32Array(G.count), rowY = new Float32Array(G.count);
  const colX = new Float32Array(G.count), colY = new Float32Array(G.count);

  /* Compute matrix square strictly inside the hero graph bounding rectangle (never viewport-centered). */
  function layout(rect) {
    const narrow = rect.width < 430;
    const leftGutter = narrow ? 46 : 62;
    const topGutter = narrow ? 38 : 44;
    const rightGutter = narrow ? 14 : 24;
    const bottomGutter = narrow ? 36 : 44;
    const availW = Math.max(80, rect.width - leftGutter - rightGutter);
    const availH = Math.max(80, rect.height - topGutter - bottomGutter);
    const side = Math.floor(Math.min(availW, availH, 460));
    const x0 = Math.round(rect.left + leftGutter + (availW - side) / 2);
    const y0 = Math.round(rect.top + topGutter + (availH - side) / 2);
    const cell = side / M.B;
    const stripGap = Math.max(7, Math.min(12, cell * 0.52));
    return { x0, y0, side, cell, stripGap, narrow };
  }

  /* Draw a single strip of points/hubs from pre-allocated coordinate buffers */
  function drawStrip(x, sx, sy, P, U, alpha, scale) {
    const pts = G.points, hubs = G.centres, nk = G.nk, nw = G.nw, nz = G.nz, nt = G.nt;
    x.globalCompositeOperation = 'source-over';
    for (let idx = 0; idx < pts.length; idx++) {
      const i = pts[idx];
      const r = (1.05 + nw[i] * 5.2) * (0.62 + nz[i] * 0.72) * U * scale * 3;
      x.globalAlpha = Math.min(1, (nt[i] === 4 ? 0.4 : 0.46 + nz[i] * 0.54) * alpha);
      x.drawImage(P.sprites[nk[i]][nz[i] > 0.72 ? 1 : 0], sx[i] - r, sy[i] - r, r * 2, r * 2);
    }
    for (let idx = 0; idx < hubs.length; idx++) {
      const i = hubs[idx];
      const r = (nk[i] === 3 ? 6 : 9) * U * Math.max(0.55, scale);
      x.globalAlpha = Math.min(1, alpha);
      x.beginPath();
      x.arc(sx[i], sy[i], r, 0, Math.PI * 2);
      x.fillStyle = P.bg;
      x.fill();
      x.fillStyle = 'rgba(' + P.c[nk[i]] + ',0.42)';
      x.fill();
      x.strokeStyle = P.ink;
      x.lineWidth = Math.max(1.2, 2 * U * scale);
      x.stroke();
    }
    x.globalAlpha = 1;
  }

  /* Render M7 frame at projection p in [0, 1] strictly inside `rect` (canvas-local CSS px).
     All cells share ONE sequential luminance ramp; hover adds a clean outline band
     without dimming unrelated cells or distorting perceived density. */
  function render(surface, o, rect, p, opts) {
    const P = net.colours(), x = surface.x, U = net.unit(o.s);
    const hover = (opts && opts.hover) || null;
    const L = layout(rect);
    const { x0, y0, side, cell, stripGap, narrow } = L;
    const css = getComputedStyle(document.documentElement);
    const mute = css.getPropertyValue('--mute').trim();
    const rule = css.getPropertyValue('--rule').trim();
    const plate = P.dark ? '#060e1b' : '#ffffff';
    const names = narrow ? SHORT_NARROW : SHORT;
    const alphaAll = o.al === undefined ? 1 : o.al;

    surface.blank = false;
    surface.clear();

    // 1. Capture exact home positions from existing net.place()
    net.place(o.from, { x: o.x, y: o.y, s: o.s, grow: 1 }, 1);
    for (let i = 0; i < G.count; i++) {
      homeX[i] = G.gx[i];
      homeY[i] = G.gy[i];
    }

    // 2. Fade baseline node-link smoothly (p: 0 -> 0.56)
    const netAlpha = clamp(1 - p / 0.56) * alphaAll;
    if (netAlpha > 0.015) {
      surface.exact({ ...o, al: netAlpha, grow: 1, hi: -1 });
    }

    // 3. Projection rays mid-morph (p: 0.08 -> 0.84) with consistent row/col endpoints
    const rayBell = Math.sin(clamp((p - 0.08) / 0.76) * Math.PI);
    const stripT = smooth(clamp(p / 0.72));
    if (rayBell > 0.025 && alphaAll > 0.05) {
      x.save();
      x.lineCap = 'round';
      x.globalCompositeOperation = net.blend(P);
      const rays = M.rayEdges;
      for (let r = 0; r < rays.length; r++) {
        const rowNode = rays[r][0], colNode = rays[r][1];
        const ku = G.nk[rowNode], kv = G.nk[colNode], isCross = ku !== kv;
        const row = M.nodeBin[rowNode], col = M.nodeBin[colNode];
        const tx = x0 + (col + 0.5) * cell;
        const ty = y0 + (row + 0.5) * cell;
        const ax = lerp(homeX[rowNode], x0 - stripGap, stripT);
        const ay = lerp(homeY[rowNode], y0 + M.nodePos[rowNode] * side, stripT);
        const bx = lerp(homeX[colNode], x0 + M.nodePos[colNode] * side, stripT);
        const by = lerp(homeY[colNode], y0 - stripGap, stripT);
        const rgb = isCross ? mixRGB(P.c[ku], P.c[kv], 0.5) : P.c[ku];
        x.strokeStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + ((isCross ? 0.28 : 0.14) * rayBell * alphaAll).toFixed(3) + ')';
        x.lineWidth = isCross ? 0.85 : 0.55;
        x.beginPath();
        x.moveTo(ax, ay);
        x.quadraticCurveTo(lerp((ax + bx) / 2, tx, 0.72), lerp((ay + by) / 2, ty, 0.72), bx, by);
        x.stroke();
      }
      x.restore();
    }

    // 4. Crisp 20x20 block-density matrix using unified sequential luminance ramp
    const matAl = smooth(clamp((p - 0.34) / 0.42)) * alphaAll;
    if (matAl > 0.015) {
      x.save();
      x.globalCompositeOperation = 'source-over';
      x.globalAlpha = matAl * (P.dark ? 0.96 : 1);
      x.fillStyle = plate;
      x.fillRect(x0 - 1, y0 - 1, side + 2, side + 2);

      const gap = cell < 10 ? 0.6 : 1;
      for (let i = 0; i < M.B; i++) {
        for (let j = 0; j < M.B; j++) {
          const cx = x0 + j * cell, cy = y0 + i * cell, cw = Math.max(1, cell - gap);
          const rho = M.density[i * M.B + j];
          const rgb = cellRGB(rho, M.maxRho, P.dark);
          x.globalAlpha = matAl;
          x.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
          x.fillRect(cx + gap * 0.5, cy + gap * 0.5, cw, cw);
        }
      }

      // Community macro-block dividers ([6, 6, 6, 2]) + subtle community color ticks
      x.globalAlpha = matAl * 0.85;
      x.strokeStyle = rule;
      x.lineWidth = 1.1;
      x.strokeRect(x0 + 0.5, y0 + 0.5, side - 1, side - 1);
      let acc = 0;
      for (let k = 0; k < 3; k++) {
        acc += M.alloc[k];
        const pos = acc * cell;
        x.beginPath();
        x.moveTo(x0 + pos, y0); x.lineTo(x0 + pos, y0 + side);
        x.moveTo(x0, y0 + pos); x.lineTo(x0 + side, y0 + pos);
        x.stroke();
      }

      // Non-distorting hover/selected crosshair band + sharp cell outline (zero cell dimming!)
      if (hover) {
        const hi = hover.i, hj = hover.j;
        x.globalAlpha = matAl * 0.72;
        x.strokeStyle = P.ink;
        x.lineWidth = 1;
        x.strokeRect(x0 + 0.5, y0 + hi * cell + 0.5, side - 1, cell - 1);
        x.strokeRect(x0 + hj * cell + 0.5, y0 + 0.5, cell - 1, side - 1);
        x.globalAlpha = 1;
        x.strokeStyle = P.ink;
        x.lineWidth = 2;
        x.strokeRect(x0 + hj * cell + 0.5, y0 + hi * cell + 0.5, Math.max(1, cell - gap), Math.max(1, cell - gap));
      }

      // Community labels and hue marker ticks along top & left axes
      x.font = '600 ' + (narrow ? 9 : 10) + 'px "Geist Mono", ui-monospace, monospace';
      x.textBaseline = 'middle';
      acc = 0;
      for (let k = 0; k < 4; k++) {
        const start = acc * cell;
        const span = M.alloc[k] * cell;
        const mid = start + span / 2;
        const hue = css.getPropertyValue('--n' + k).trim();
        x.globalAlpha = matAl;
        x.fillStyle = hue;
        // Thin community color bar directly beside each axis strip
        x.fillRect(x0 + start + 1, y0 - 2.5, span - 2, 2);
        x.fillRect(x0 - 2.5, y0 + start + 1, 2, span - 2);
        x.textAlign = 'center';
        x.fillText(names[k], x0 + mid, y0 - stripGap - (narrow ? 12 : 14));
        x.textAlign = 'right';
        x.fillText(names[k], x0 - stripGap - (narrow ? 7 : 9), y0 + mid);
        acc += M.alloc[k];
      }

      // Unified sequential legend strip matching EXACTLY cellRGB(frac * maxRho, maxRho, P.dark)
      const barW = Math.min(narrow ? 116 : 152, side * 0.46);
      const barH = 7;
      const bx = x0 + side - barW;
      const by = y0 + side + (narrow ? 12 : 15);
      x.globalAlpha = matAl;
      const steps = 24;
      for (let s = 0; s < steps; s++) {
        const frac = s / (steps - 1);
        const rgb = cellRGB(frac * M.maxRho, M.maxRho, P.dark);
        x.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
        x.fillRect(bx + (s * barW) / steps, by, barW / steps + 0.5, barH);
      }
      x.strokeStyle = rule;
      x.lineWidth = 0.85;
      x.strokeRect(bx, by, barW, barH);
      x.font = '500 ' + (narrow ? 8.5 : 9.5) + 'px "Geist Mono", ui-monospace, monospace';
      x.fillStyle = mute;
      x.textBaseline = 'top';
      x.textAlign = 'left';
      x.fillText('0', bx, by + barH + 4);
      x.textAlign = 'right';
      x.fillText((M.maxRho * 100).toFixed(1) + '%', bx + barW, by + barH + 4);
      x.textAlign = 'left';
      x.fillText('Density (rho^0.35)', x0, by + barH + 4);

      x.restore();
    }

    // 5. Nodes glide cleanly from approved positions onto exact bin-aligned row & column strips
    const scale = lerp(1, 0.56, stripT);
    const arcScale = Math.sin(stripT * Math.PI);
    for (let i = 0; i < G.count; i++) {
      const frac = M.nodePos[i];
      const arc = arcScale * (G.nz[i] - 0.35);
      rowX[i] = lerp(homeX[i], x0 - stripGap, stripT) - arc * 15;
      rowY[i] = lerp(homeY[i], y0 + frac * side, stripT);
      colX[i] = lerp(homeX[i], x0 + frac * side, stripT);
      colY[i] = lerp(homeY[i], y0 - stripGap, stripT) - arc * 14;
    }
    if (stripT > 0.015) {
      drawStrip(x, rowX, rowY, P, U, alphaAll * 0.92, scale);
      drawStrip(x, colX, colY, P, U, alphaAll * smooth(clamp((stripT - 0.04) / 0.35)) * 0.86, scale * 0.92);
    }

    return L;
  }

  function hitCell(L, mx, my) {
    if (!L) return null;
    const j = Math.floor((mx - L.x0) / L.cell);
    const i = Math.floor((my - L.y0) / L.cell);
    if (i < 0 || i >= M.B || j < 0 || j >= M.B) return null;
    return { i, j };
  }

  function binLabel(b) {
    return NAMES[M.binComm[b]] + ' ' + b + ' (' + M.binSize[b] + ')';
  }

  function describePair(i, j) {
    const idx = i * M.B + j;
    const c = M.count[idx];
    const p = M.possiblePairs[idx];
    const rho = M.density[idx];
    return NAMES[M.binComm[i]] + ' bin ' + i + ' / ' + NAMES[M.binComm[j]] + ' bin ' + j +
      ': ' + c + ' of ' + p.toLocaleString() + ' pairs, density ' + (rho * 100).toFixed(2) + '% (synthetic)';
  }

  /* Populate accessible 4x4 community summary table AND accessible 20x20 bin selectors */
  function fillSummaryTable(tableEl) {
    if (!tableEl) return;
    const cap = document.createElement('caption');
    cap.textContent = 'Synthetic 4x4 community edge counts and densities (illustrative data only, ' + M.totalEdges.toLocaleString() + ' undirected edges).';
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    hr.appendChild(document.createElement('td'));
    for (let b = 0; b < 4; b++) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = NAMES[b] + ' (' + M.commSize[b] + ')';
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    const tbody = document.createElement('tbody');
    for (let a = 0; a < 4; a++) {
      const tr = document.createElement('tr');
      const rh = document.createElement('th');
      rh.scope = 'row';
      rh.textContent = NAMES[a] + ' (' + M.commSize[a] + ')';
      tr.appendChild(rh);
      for (let b = 0; b < 4; b++) {
        const td = document.createElement('td');
        td.textContent = M.macroCount[a][b] + ' (' + (M.macroDensity[a][b] * 100).toFixed(2) + '%)';
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    tableEl.textContent = '';
    tableEl.append(cap, thead, tbody);
  }

  function fillBinSelectors(rowSel, colSel) {
    [rowSel, colSel].forEach(sel => {
      if (!sel) return;
      sel.textContent = '';
      for (let b = 0; b < M.B; b++) {
        const opt = document.createElement('option');
        opt.value = String(b);
        opt.textContent = binLabel(b);
        sel.appendChild(opt);
      }
    });
  }

  JB.matrix = {
    data: M,
    names: NAMES,
    layout,
    render,
    hitCell,
    cellRGB,
    relLum,
    binLabel,
    describePair,
    fillSummaryTable,
    fillBinSelectors
  };
})();
