/* Lab measurements, not field data: median of RUNS loads.
     node test/performance.js http://localhost:4000 [/ /research/ ...] */
const { chromium } = require('playwright');
const [base, ...paths] = process.argv.slice(2), RUNS = Number(process.env.RUNS || 3);
const median = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
const local = p => (p.startsWith('#') || p.startsWith('/') ? base + p : p);
(async () => {
  const browser = await chromium.launch();
  for (const path of paths.length ? paths : ['/', '/research/', '/investigations/solvi-systems/']) for (const phone of [false, true]) {
    const rows = [];
    for (let i = 0; i < RUNS; i++) {
      const c = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
      await c.route(/googletagmanager|google-analytics|jsdelivr|fonts\.g/, r => r.abort());
      await c.addInitScript(() => {
        window.m = { lcp: 0, cls: 0, long: 0, inp: 0 };
        new PerformanceObserver(l => l.getEntries().forEach(e => { m.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) m.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver(l => l.getEntries().forEach(e => { m.long += Math.max(0, e.duration - 50); })).observe({ type: 'longtask', buffered: true });
        new PerformanceObserver(l => l.getEntries().forEach(e => { m.inp = Math.max(m.inp, e.duration); })).observe({ type: 'event', durationThreshold: 16 });
      });
      const p = await c.newPage(), cdp = await c.newCDPSession(p);
      let bytes = 0;
      await cdp.send('Network.enable');
      cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
      if (phone) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); }
      await p.goto(local(path), { waitUntil: 'load' });
      await p.waitForTimeout(phone ? 3800 : 3300);
      const loaded = await p.evaluate(() => ({ ...m }));
      const kb = bytes / 1024;
      const frames = await p.evaluate(() => new Promise(done => {
        const gaps = []; let last = 0, t0 = 0, end = Math.min(document.documentElement.scrollHeight - innerHeight, 3400);
        const f = t => { if (!t0) t0 = t; if (last) gaps.push(t - last); last = t; const u = (t - t0) / 2500; scrollTo({ top: end * u, behavior: 'instant' }); if (u < 1) requestAnimationFrame(f); else done(gaps); };
        requestAnimationFrame(f);
      }));
      frames.sort((a, b) => a - b);
      await p.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); m.inp = 0; });
      for (const s of ['.theme-toggle:visible', '.nav-toggle:visible', '[data-show="research"]:visible', '.xp .nd:visible', '[data-step="1"]:visible']) { const l = p.locator(s).first(); if (await l.count()) { await l.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(500); } }
      const inp = await p.evaluate(() => m.inp);
      const shift = await p.evaluate(() => m.cls);
      rows.push({ LCP: loaded.lcp, CLS: Math.max(loaded.cls, shift) * 1000, TBT: loaded.long, slowestInteraction: inp, frameP95: frames[Math.floor(frames.length * 0.95)], frameMax: frames[frames.length - 1], over50ms: frames.filter(f => f > 50).length, KB: kb });
      await c.close();
    }
    const out = {}; for (const k in rows[0]) out[k] = Math.round(median(rows.map(r => r[k]))); out.CLS /= 1000;
    console.log((phone ? 'phone 4x CPU, slow 4G ' : 'desktop ') + path.padEnd(34), JSON.stringify(out));
  }
  await browser.close();
})();
