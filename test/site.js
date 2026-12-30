/* Checks a built copy of the site served at BASE (default http://localhost:4000).
     node test/site.js [pages|behaviour|overlap|accessibility|relationships|all]
   BROWSER=firefox or webkit runs the same checks in another engine. WebKit follows the
   policy's upgrade-insecure-requests on localhost too, so give it an https BASE. */
const playwright = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://localhost:4000';
const LOCAL_TLS = /^https:\/\/localhost\b/.test(BASE); // a self-signed certificate, for WebKit
const ENGINE = process.env.BROWSER || 'chromium';
const part = process.argv[2] || 'all';
const WIDTHS = [320, 360, 390, 430, 768, 980, 981, 1024, 1280, 1440, 1920, 2560];
const PHONES = [320, 360, 375, 390, 393, 430];
const OUTSIDE = /googletagmanager|google-analytics|jsdelivr/;

let passed = 0; const failed = [];
const ok = (cond, name, detail) => { if (cond) passed++; else { failed.push(name); console.log('FAIL', name, detail === undefined ? '' : '-> ' + JSON.stringify(detail).slice(0, 600)); } };

(async () => {
  const browser = await playwright[ENGINE].launch();
  const pathsOf = xml => [...xml.matchAll(/<loc>([^<]+)/g)].map(m => new URL(m[1]).pathname);
  const pages = pathsOf(await (await fetch(BASE + '/sitemap.xml')).text()).filter(p => !/\.(pdf|html)$/.test(p));

  /* a page that records script errors, policy violations and failed local requests */
  const open = async (url, options = {}, theme) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: LOCAL_TLS, ...options });
    await context.route(OUTSIDE, r => r.abort());
    if (theme) await context.addInitScript(t => { if (!sessionStorage.set) { localStorage.setItem('theme', t); sessionStorage.set = 1; } }, theme);
    const page = await context.newPage();
    page.problems = [];
    page.on('pageerror', e => page.problems.push('error: ' + e.message));
    page.on('console', m => { if (/Content.Security.Policy|Refused to/i.test(m.text()) && !OUTSIDE.test(m.text())) page.problems.push('policy: ' + m.text()); });
    page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) page.problems.push(r.status() + ' ' + r.url()); });
    if (url) await page.goto(BASE + url, { waitUntil: 'load' });
    return page;
  };
  const done = page => page.context().close();
  const pool = async (items, size, work) => { const queue = [...items]; await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await work(queue.shift()); })); };

  const parts = {
    /* every page at every width, links, anchors, images, no JavaScript, print */
    async pages() {
      const known = new Map();
      const fetched = async p => { if (!known.has(p)) known.set(p, fetch(BASE + p).then(async r => ({ status: r.status, type: r.headers.get('content-type') || '', text: /html/.test(r.headers.get('content-type') || '') ? await r.text() : '' }))); return known.get(p); };
      await pool(pages, 4, async url => {
        const page = await open(url);
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: width < 700 ? 800 : 900 });
          await page.waitForTimeout(120);
          const wide = await page.evaluate(() => {
            const w = document.documentElement.clientWidth, scrolls = e => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; return false; };
            return { over: document.documentElement.scrollWidth - w, cut: [...document.querySelectorAll('main *,header *,footer *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > w + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !(e instanceof SVGElement) && e.tagName !== 'CANVAS' && !e.closest('.vh') && !scrolls(e); }).slice(0, 4).map(e => e.tagName + '.' + e.className) };
          });
          ok(wide.over <= 0 && !wide.cut.length, `${url} fits ${width}px`, wide);
        }
        const facts = await page.evaluate(() => ({
          h1: document.querySelectorAll('h1').length,
          alts: [...document.images].filter(i => !i.hasAttribute('alt')).map(i => i.src),
          ids: [...document.querySelectorAll('[id]')].map(e => e.id).filter((id, i, a) => a.indexOf(id) !== i),
          links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
          assets: [...document.querySelectorAll('img')].map(i => new URL(i.src).pathname),
          sizes: [...document.images].filter(i => !i.getAttribute('width') || !i.getAttribute('height')).map(i => i.src),
          noindex: !!document.querySelector('meta[name=robots][content*=noindex]')
        }));
        ok(facts.h1 === 1, url + ' has one h1', facts.h1);
        ok(!facts.alts.length, url + ' images have alt text', facts.alts);
        ok(!facts.sizes.length, url + ' images reserve their space', facts.sizes);
        ok(!facts.ids.length, url + ' ids are unique', facts.ids);
        ok(!facts.noindex, url + ' can be indexed');
        ok(!facts.links.some(l => /\[\.\]|hxxp/i.test(l)), url + ' defanged indicators are not links');
        for (const src of new Set(facts.assets)) ok((await fetched(src)).status === 200, `${url} image ${src}`);
        for (const href of new Set(facts.links)) {
          if (/^(https?:|mailto:|tel:)/.test(href)) continue;
          const target = new URL(href, BASE + url), res = await fetched(target.pathname);
          ok(res.status === 200, `${url} link ${href}`, res.status);
          const id = decodeURIComponent(target.hash.slice(1));
          if (id && target.pathname !== url) ok(res.text.includes(`id="${id}"`), `${url} anchor ${href}`);
          else if (id) ok(await page.evaluate(i => !!document.getElementById(i), id), `${url} anchor ${href}`);
        }
        ok(!page.problems.length, url + ' loads without errors', page.problems);
        await page.emulateMedia({ media: 'print' });
        ok(await page.evaluate(() => document.querySelector('main').innerText.length > 200 && getComputedStyle(document.body).backgroundColor === 'rgb(255, 255, 255)'), url + ' prints on white');
        await done(page);

        const plain = await open(url, { javaScriptEnabled: false });
        const visible = await plain.locator('main').innerText();
        ok(visible.length > 300 && await plain.locator('#nav a').first().isVisible(), url + ' is readable without JavaScript', visible.length);
        await done(plain);
        const small = await open(url, { javaScriptEnabled: false, viewport: { width: 390, height: 800 } });
        ok(await small.locator('#nav a').first().isVisible(), url + ' has navigation on phones without JavaScript');
        await done(small);
      });
      const feed = await (await fetch(BASE + '/feed.xml')).text();
      ok(/<(feed|rss)/.test(feed), 'feed is served');
      for (const [from, to] of Object.entries({ '/blog/': '/investigations/', '/blog/inside-encryptodera.html': '/investigations/inside-encryptodera/', '/blog/operation-dockshock.html': '/investigations/solvi-systems/', '/blog/valdoria-votes.html': '/investigations/valdoria-votes/' }))
        ok((await fetched(from)).text.includes(to), `${from} redirects to ${to}`);
    },

    async behaviour() {
      await Promise.all([
        (async () => { /* theme */
          const page = await open('/');
          const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
          ok(await theme() === 'dark', 'dark is the default theme');
          await page.click('#themeToggle');
          await page.waitForTimeout(500);
          ok(await theme() === 'light', 'theme switches');
          await page.goto(BASE + '/research/');
          ok(await theme() === 'light', 'theme is kept on the next page');
          await page.reload();
          ok(await theme() === 'light', 'theme is kept after refresh');
          ok(await page.getAttribute('#themeToggle', 'aria-label') === 'Switch to dark mode', 'theme button says what it does');
          await page.goBack(); ok(new URL(page.url()).pathname === '/', 'back works');
          await page.goForward(); ok(new URL(page.url()).pathname === '/research/', 'forward works');
          await done(page);
        })(),
        (async () => { /* keyboard: skip link, menu */
          const page = await open('/investigations/');
          await page.keyboard.press('Tab');
          ok(await page.evaluate(() => document.activeElement.className) === 'skip', 'skip link comes first');
          await page.keyboard.press('Enter');
          await page.keyboard.press('Tab');
          ok(await page.evaluate(() => !!document.activeElement.closest('main')), 'skip link moves into the page');
          const outline = await page.evaluate(() => { const c = getComputedStyle(document.activeElement); return c.outlineStyle + c.outlineWidth; });
          ok(!/^none|0px$/.test(outline), 'focus is visible', outline);
          await done(page);
          const phone = await open('/', { viewport: { width: 390, height: 800 } });
          await phone.focus('#navToggle');
          await phone.keyboard.press('Enter');
          ok(await phone.locator('#nav a').first().isVisible() && await phone.getAttribute('#navToggle', 'aria-expanded') === 'true', 'menu opens by keyboard');
          await phone.keyboard.press('Escape');
          ok(!(await phone.locator('#nav a').first().isVisible()) && await phone.evaluate(() => document.activeElement.id) === 'navToggle', 'Escape closes the menu and returns focus');
          await phone.click('#navToggle');
          await phone.click('#nav a[href="/about/"]');
          await phone.waitForURL('**/about/');
          ok(!(await phone.locator('#nav a').first().isVisible()), 'menu is closed on the next page');
          await done(phone);
        })(),
        (async () => { /* homepage network */
          const page = await open('/');
          await page.waitForTimeout(3200);
          const ink = () => page.evaluate(() => { const c = document.getElementById('net'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 40) if (d[i]) n++; return n; });
          ok(await ink() > 1000, 'network is drawn', await ink());
          await page.click('[data-show="research"]');
          await page.waitForTimeout(900);
          ok(await page.locator('.field .nd.in').count() > 3 && await page.getAttribute('[data-show="research"]', 'aria-pressed') === 'true', 'category shows its relationships');
          await page.focus('.field .nd.in');
          ok((await page.innerText('.hero-c .ev')).includes('“'), 'a relationship shows its source sentence');
          await page.keyboard.press('Escape');
          ok(await page.getAttribute('[data-show="research"]', 'aria-pressed') === 'false', 'Escape returns to the network');
          await page.waitForTimeout(700);
          await page.click('#themeToggle');
          await page.waitForTimeout(700);
          ok(await ink() > 1000, 'network is redrawn after a theme change');
          ok(!page.problems.length, 'homepage interaction has no errors', page.problems);
          await done(page);
          const calm = await open('/', { reducedMotion: 'reduce' });
          await calm.waitForTimeout(500);
          const shot = () => calm.evaluate(() => [...document.querySelectorAll('.net-still')].map(c => c.toDataURL().length + ':' + c.width).join());
          const first = await shot();
          await calm.mouse.move(900, 300); await calm.mouse.wheel(0, 500); await calm.waitForTimeout(400);
          ok(first.split(',').length === 3 && first === await shot(), 'reduced motion gives still drawings', first);
          // Reduced motion still allows instant Matrix snap AND pointer readout without running loop
          await calm.evaluate(() => scrollTo(0, 0));
          await calm.waitForTimeout(100);
          await calm.click('[data-net-view="matrix"]');
          await calm.waitForTimeout(150);
          const rmState = await calm.evaluate(() => window.JB.heroMatrixState());
          ok(rmState.p === 1 && !rmState.running, 'reduced motion snaps Matrix instantly without running loop', rmState);
          const rmCell = { x: rmState.layout.x0 + 18.5 * rmState.layout.cell, y: rmState.layout.y0 + 18.5 * rmState.layout.cell };
          const cvRect = await calm.locator('.field .net-still').boundingBox();
          await calm.mouse.move(cvRect.x + rmCell.x, cvRect.y + rmCell.y);
          await calm.waitForTimeout(120);
          const rmReadout = await calm.evaluate(() => ({ hidden: document.getElementById('netReadout').hidden, text: document.getElementById('netReadout').textContent }));
          ok(!rmReadout.hidden && /Ice-blue bin 18/.test(rmReadout.text) && /8\.14%/.test(rmReadout.text), 'reduced motion desktop hover shows bin readout', rmReadout);
          await calm.click('[data-net-view="graph"]');
          await calm.waitForTimeout(120);
          ok((await calm.evaluate(() => window.JB.heroMatrixState().p)) === 0, 'reduced motion snaps back to Graph');
          await done(calm);
        })(),
        (async () => { /* M7 Arc-to-Matrix invariants, lifecycle, controls & fallback */
          const page = await open('/');
          await page.waitForTimeout(3000);
          const inv = await page.evaluate(() => {
            const mx = window.JB.matrix, m = mx.data;
            let densOk = true, alignOk = true;
            for (let u = 0; u < m.N; u++) {
              if (Math.floor(m.nodePos[u] * m.B) !== m.nodeBin[u]) alignOk = false;
            }
            const pairs = [];
            for (let i = 0; i < m.B; i++) for (let j = 0; j < m.B; j++) {
              const c = m.count[i * m.B + j];
              const p = i === j ? (m.binSize[i] * (m.binSize[i] - 1)) / 2 : m.binSize[i] * m.binSize[j];
              const rho = m.density[i * m.B + j];
              if (Math.abs(rho - (p > 0 ? c / p : 0)) > 1e-6) densOk = false;
              if (rho !== m.density[j * m.B + i]) densOk = false;
              pairs.push(rho);
            }
            pairs.sort((a, b) => a - b);
            const uniq = pairs.filter((v, idx) => idx === 0 || v > pairs[idx - 1]);
            let darkMono = true, lightMono = true;
            for (let idx = 1; idx < uniq.length; idx++) {
              if (mx.relLum(mx.cellRGB(uniq[idx], m.maxRho, true)) < mx.relLum(mx.cellRGB(uniq[idx - 1], m.maxRho, true)) - 1e-9) darkMono = false;
              if (mx.relLum(mx.cellRGB(uniq[idx], m.maxRho, false)) > mx.relLum(mx.cellRGB(uniq[idx - 1], m.maxRho, false)) + 1e-9) lightMono = false;
            }
            const lum00d = mx.relLum(mx.cellRGB(m.density[0], m.maxRho, true));
            const lum66d = mx.relLum(mx.cellRGB(m.density[6 * m.B + 6], m.maxRho, true));
            const lum00l = mx.relLum(mx.cellRGB(m.density[0], m.maxRho, false));
            const lum66l = mx.relLum(mx.cellRGB(m.density[6 * m.B + 6], m.maxRho, false));
            return { ...m.invariants, densOk, alignOk, darkMono, lightMono, pairOrderOk: (m.density[6 * m.B + 6] > m.density[0] ? (lum66d > lum00d && lum66l < lum00l) : true), B: m.B, maxRho: m.maxRho, macroSum: m.macroCount.reduce((s, r, a) => s + r.reduce((t, v, b) => t + (a <= b ? v : 0), 0), 0) };
          });
          ok(inv.nodes === 1279 && inv.edges === 2771 && inv.selfLoops === 0 && inv.binSizeSum === 1279 && inv.symmetric && inv.edgeConserved && inv.macroConserved && inv.densOk && inv.alignOk && inv.stripAligned && inv.darkMono && inv.lightMono && inv.pairOrderOk && inv.B === 20 && inv.macroSum === 2771, 'matrix invariants, strip alignment, and monotonic luminance verified', inv);

          // Touch targets >= 44x44 and controls strictly outside .field surface at desktop & mobile
          for (const vw of [1440, 390, 320]) {
            await page.setViewportSize({ width: vw, height: 860 });
            await page.waitForTimeout(180);
            const geo = await page.evaluate(() => {
              const f = document.querySelector('.field').getBoundingClientRect();
              const btns = [...document.querySelectorAll('.net-ctl button')].filter(b => b.checkVisibility());
              return {
                fieldBottom: f.bottom,
                minTop: Math.min(...btns.map(b => b.getBoundingClientRect().top)),
                minW: Math.min(...btns.map(b => b.getBoundingClientRect().width)),
                minH: Math.min(...btns.map(b => b.getBoundingClientRect().height))
              };
            });
            ok(geo.minTop >= geo.fieldBottom - 1 && geo.minW >= 44 && geo.minH >= 44, `matrix controls clear field and >=44px at ${vw}px`, geo);
          }
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.waitForTimeout(200);

          // Scoped keyboard: Space/R/Escape on unrelated body does not toggle matrix
          await page.evaluate(() => document.body.focus());
          await page.keyboard.press('r');
          await page.keyboard.press(' ');
          ok((await page.evaluate(() => window.JB.heroMatrixState().p)) === 0, 'global Space/R do not hijack matrix');

          // Graph -> Matrix -> Pause -> Theme toggle preserves paused state -> Resume -> Settle
          await page.click('[data-net-view="matrix"]');
          await page.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => {
            const b = document.querySelector('[data-net-pause]');
            if (b && !b.hidden) b.click();
            res();
          }))));
          const pPaused = await page.evaluate(() => window.JB.heroMatrixState());
          ok(pPaused.paused && pPaused.p > 0 && pPaused.p < 1, 'matrix transition pauses mid-flight', pPaused);
          // Idle prepare queue must not spin-retry while Matrix is paused/open
          ok(!pPaused.prepPending, 'idle prepare queue suspended while Matrix open', pPaused);
          await page.click('#themeToggle');
          await page.waitForTimeout(250);
          const pAfterTheme = await page.evaluate(() => window.JB.heroMatrixState());
          ok(pAfterTheme.paused && Math.abs(pAfterTheme.p - pPaused.p) < 0.01, 'explicit pause preserved across theme change', pAfterTheme);
          await page.click('[data-net-pause]');
          await page.waitForFunction(() => {
            const s = window.JB.heroMatrixState();
            return s.p === 1 && !s.running && !s.paused && !s.prepPending;
          }, null, { timeout: 10000 });
          const pDone = await page.evaluate(() => window.JB.heroMatrixState());
          ok(pDone.p === 1 && !pDone.running && !pDone.paused && !pDone.prepPending, 'matrix settles cleanly at p=1 with zero pending prep', pDone);

          // Zero idle rAF when settled
          const idleRafs = await page.evaluate(() => new Promise(res => {
            let c = 0; const orig = requestAnimationFrame;
            window.requestAnimationFrame = cb => { c++; return orig(cb); };
            setTimeout(() => { window.requestAnimationFrame = orig; res(c); }, 300);
          }));
          ok(idleRafs === 0, 'zero idle redraws while matrix settled', idleRafs);

          // Matrix stays inside .field (never viewport-centered across hero text)
          const boundsOk = await page.evaluate(() => {
            const heroText = document.querySelector('.hero-t').getBoundingClientRect();
            const f = document.querySelector('.field').getBoundingClientRect();
            const L = window.JB.heroMatrixState().layout;
            return { x0: L.x0, fieldLeft: f.left, heroTextRight: heroText.right, rightEdge: L.x0 + L.side, fieldRight: f.right };
          });
          ok(boundsOk.x0 >= boundsOk.heroTextRight - 2 && boundsOk.x0 >= boundsOk.fieldLeft && boundsOk.rightEdge <= boundsOk.fieldRight + 2, 'matrix contained inside .field and clear of hero text', boundsOk);

          // Accessible 4x4 table AND 20x20 bin lookup selectors work by keyboard/touch
          await page.click('[data-net-table]');
          ok(await page.locator('#matrixTable tbody tr').count() === 4 && await page.locator('#matrixTable td').count() === 17, 'accessible 4x4 density table populated');
          await page.selectOption('#matBinRow', '0');
          await page.selectOption('#matBinCol', '18');
          const probeTxt = await page.innerText('#matProbeOut');
          ok(/Mint bin 0 \/ Ice-blue bin 18/.test(probeTxt) && /2 of 4,209 pairs/.test(probeTxt), 'accessible 20x20 bin lookup reports pair density', probeTxt);
          // Moving mouse across the open Table panel (over cell [12,5] and selectors) must not overwrite [0,18]
          const openLayout = await page.evaluate(() => window.JB.heroMatrixState().layout);
          const cell12_5 = { x: openLayout.x0 + 5.5 * openLayout.cell, y: openLayout.y0 + 12.5 * openLayout.cell };
          const rowBox = await page.locator('#matBinRow').boundingBox();
          await page.mouse.move(cell12_5.x, cell12_5.y);
          await page.mouse.move(rowBox.x + rowBox.width / 2, rowBox.y + rowBox.height / 2);
          await page.waitForTimeout(100);
          const afterMove = await page.evaluate(() => ({
            row: document.getElementById('matBinRow').value,
            col: document.getElementById('matBinCol').value,
            out: document.getElementById('matProbeOut').textContent
          }));
          ok(afterMove.row === '0' && afterMove.col === '18' && afterMove.out === probeTxt, 'mouse moves over open Table panel preserve selected [0,18] pair', afterMove);
          await page.keyboard.press('Escape');
          ok(await page.locator('#matrixTableWrap').isHidden(), 'Escape closes density table');
          // Verify matrix hover resumes cleanly after closing Table
          await page.mouse.move(openLayout.x0 + 18.5 * openLayout.cell, openLayout.y0 + 18.5 * openLayout.cell);
          await page.waitForTimeout(120);
          const resumed = await page.evaluate(() => ({
            hidden: document.getElementById('netReadout').hidden,
            text: document.getElementById('netReadout').textContent
          }));
          ok(!resumed.hidden && /Ice-blue bin 18/.test(resumed.text) && /8\.14%/.test(resumed.text), 'matrix hover resumes after closing Table', resumed);

          // Topic button takes strict precedence and keeps .ev exclusive
          await page.click('[data-show="research"]');
          await page.waitForTimeout(650);
          const topicState = await page.evaluate(() => window.JB.heroMatrixState());
          ok(topicState.p === 0 && topicState.category === 'research' && Math.abs(topicState.dim - 0.17) < 0.01 && await page.evaluate(() => document.querySelector('.hero-c .ev').textContent === ''), 'topic button suspends matrix and keeps .ev exclusive', topicState);
          await page.click('[data-show="research"]');
          await page.waitForTimeout(600);

          // Repeated Matrix -> Graph transitions + scroll handoff resets matrix
          await page.click('[data-net-view="matrix"]');
          await page.waitForFunction(() => window.JB.heroMatrixState().p === 1 && !window.JB.heroMatrixState().running, null, { timeout: 10000 });
          await page.click('[data-net-view="graph"]');
          await page.waitForFunction(() => window.JB.heroMatrixState().p === 0 && !window.JB.heroMatrixState().running, null, { timeout: 10000 });
          ok((await page.evaluate(() => window.JB.heroMatrixState().p)) === 0, 'repeated matrix-to-graph transition returns to p=0');
          await page.click('[data-net-view="matrix"]');
          await page.waitForFunction(() => window.JB.heroMatrixState().p === 1 && !window.JB.heroMatrixState().running, null, { timeout: 10000 });
          // Verify desktop (>980px) keeps text Table button and hides SVG icon
          for (const dw of [981, 1440]) {
            await page.setViewportSize({ width: dw, height: 900 });
            await page.waitForTimeout(150);
            const deskCtl = await page.evaluate(() => {
              const ico = document.querySelector('.net-ico');
              const lbl = document.querySelector('.net-lbl');
              const rst = document.querySelector('[data-net-reset]');
              return { icoVis: ico.checkVisibility(), lblVis: lbl.checkVisibility(), rstVis: rst.checkVisibility() };
            });
            ok(!deskCtl.icoVis && deskCtl.lblVis && deskCtl.rstVis, `desktop controls preserved at ${dw}px`, deskCtl);
          }
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.evaluate(() => scrollTo(0, document.querySelector('.areas').offsetTop));
          await page.waitForTimeout(300);
          ok((await page.evaluate(() => window.JB.heroMatrixState().p)) === 0, 'scrolling into .band restores graph state');
          ok(!page.problems.length, 'matrix lifecycle has zero errors', page.problems);
          await done(page);

          // Mobile (<=980px) graph controls: centered single row, Pause/Reset hidden, 44x44 SVG Table icon, zero shift
          const mobCtl = await open('/', { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
          for (const [vw, vh] of [[320, 740], [360, 800], [375, 812], [390, 844], [393, 851], [430, 932], [768, 1024], [980, 900], [844, 390]]) {
            await mobCtl.setViewportSize({ width: vw, height: vh });
            await mobCtl.click('[data-net-view="graph"]');
            await mobCtl.waitForTimeout(80);
            const gState = await mobCtl.evaluate(() => {
              const ctl = document.querySelector('.net-ctl').getBoundingClientRect();
              const seg = document.querySelector('.net-seg').getBoundingClientRect();
              return { ctlCenter: (ctl.left + ctl.right) / 2, segCenter: (seg.left + seg.right) / 2, segLeft: seg.left };
            });
            await mobCtl.click('[data-net-view="matrix"]');
            await mobCtl.waitForTimeout(80);
            const mState = await mobCtl.evaluate(() => {
              const ctl = document.querySelector('.net-ctl').getBoundingClientRect();
              const seg = document.querySelector('.net-seg').getBoundingClientRect();
              const btns = [...document.querySelectorAll('.net-ctl button')].filter(b => b.checkVisibility());
              const tops = btns.map(b => b.getBoundingClientRect().top);
              const tbl = document.querySelector('[data-net-table]');
              const tr = tbl.getBoundingClientRect();
              return {
                segLeft: seg.left,
                segCenter: (seg.left + seg.right) / 2,
                ctlCenter: (ctl.left + ctl.right) / 2,
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                rowSpread: Math.max(...tops) - Math.min(...tops),
                count: btns.length,
                pauseVis: document.querySelector('[data-net-pause]').checkVisibility(),
                resetVis: document.querySelector('[data-net-reset]').checkVisibility(),
                icoVis: document.querySelector('.net-ico').checkVisibility(),
                lblVis: document.querySelector('.net-lbl').checkVisibility(),
                tblW: Math.round(tr.width), tblH: Math.round(tr.height),
                aria: tbl.getAttribute('aria-label'),
                minW: Math.min(...btns.map(b => b.getBoundingClientRect().width)),
                minH: Math.min(...btns.map(b => b.getBoundingClientRect().height))
              };
            });
            const shiftX = Math.abs(mState.segLeft - gState.segLeft);
            const centerErr = Math.abs(mState.segCenter - mState.ctlCenter);
            ok(
              mState.overflow <= 0 && mState.rowSpread <= 1 && mState.count === 3 &&
              !mState.pauseVis && !mState.resetVis && mState.icoVis && !mState.lblVis &&
              mState.tblW === 44 && mState.tblH === 44 && /^Table/.test(mState.aria || '') &&
              mState.minW >= 44 && mState.minH >= 44 && shiftX <= 0.5 && centerErr <= 1,
              `mobile graph controls clean at ${vw}x${vh}`,
              { ...mState, shiftX, centerErr }
            );
          }
          // Icon opens table and bin selectors still work on mobile
          await mobCtl.setViewportSize({ width: 390, height: 844 });
          await mobCtl.click('[data-net-table]');
          await mobCtl.selectOption('#matBinRow', '0');
          await mobCtl.selectOption('#matBinCol', '18');
          const mProbe = await mobCtl.innerText('#matProbeOut');
          ok(await mobCtl.locator('#matrixTableWrap').isVisible() && /2 of 4,209 pairs/.test(mProbe), 'mobile SVG table icon opens density table and bin lookup', mProbe);
          await mobCtl.click('[data-net-table-close]');
          await done(mobCtl);

          // Mobile offscreen paint gate: hovering .three / .cases below hero must not repaint #net
          const mob = await open('/', { viewport: { width: 390, height: 844 } });
          await mob.waitForTimeout(2600);
          await mob.evaluate(() => scrollTo(0, document.querySelector('.areas').offsetTop));
          await mob.waitForTimeout(250);
          const pcBefore = await mob.evaluate(() => window.JB.heroMatrixState().paintCount);
          await mob.locator('.three [data-hi]').first().hover();
          await mob.locator('.cases li').first().hover();
          await mob.waitForTimeout(200);
          const pcAfter = await mob.evaluate(() => window.JB.heroMatrixState().paintCount);
          ok(pcAfter === pcBefore, 'mobile offscreen hover does not repaint hidden hero canvas', { pcBefore, pcAfter });
          await mob.evaluate(() => scrollTo(0, 0));
          await mob.waitForTimeout(250);
          const pcReturn = await mob.evaluate(() => window.JB.heroMatrixState().paintCount);
          ok(pcReturn >= pcBefore + 1 && pcReturn <= pcBefore + 2, 'mobile re-entry repaints hero canvas', { pcBefore, pcReturn });
          await done(mob);

          // Canvas 2D failure fallback visibly renders at BOTH 320px and 390px
          for (const fw of [1440, 390, 320]) {
            const fb = await open('/', { viewport: { width: fw, height: 800 } });
            await fb.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
            await fb.goto(BASE + '/', { waitUntil: 'load' });
            await fb.waitForTimeout(200);
            const fbox = await fb.locator('.field .net-fallback').boundingBox();
            ok(await fb.locator('.field .net-fallback').isVisible() && fbox && fbox.width > 180 && fbox.height > 140 && await fb.locator('.net-ctl').isHidden(), `canvas failure fallback visible and controls hidden at ${fw}px`, fbox);
            await done(fb);
          }
        })(),
        (async () => { /* explorers and cases */
          for (const url of ['/research/', '/publications/']) {
            const page = await open(url);
            await page.waitForTimeout(300);
            const before = await page.innerText('.xp-s');
            await page.focus('.xp .nd[data-id="s1"]');
            await page.keyboard.press('Enter');
            await page.waitForTimeout(900);
            const after = await page.innerText('.xp-s');
            ok(after !== before && /Crawler coverage/.test(after), url + ' explorer opens a topic by keyboard');
            ok(await page.locator('.xp-s li a').count() > 0, url + ' explorer cites pages');
            await page.keyboard.press('Escape');
            ok(await page.getAttribute('.xp .nd[data-id="s1"]', 'aria-pressed') === 'false', url + ' explorer closes with Escape');
            ok(!page.problems.length, url + ' explorer has no errors', page.problems);
            await done(page);
          }
          const page = await open('/investigations/');
          await page.locator('.pk').nth(1).click();
          ok(await page.locator('.pane').nth(1).isVisible() && !(await page.locator('.pane').nth(0).isVisible()), 'case selector switches');
          await page.keyboard.press('ArrowDown');
          ok(await page.locator('.pane').nth(2).isVisible(), 'arrow keys move between cases');
          const groups = await page.locator('[data-filter-group] button').count();
          for (let i = 0; i < groups; i++) {
            const button = page.locator('[data-filter-group] button').nth(i);
            await button.click();
            await page.waitForTimeout(450);
            const said = Number((await button.innerText()).match(/\d+$/)[0]);
            ok(await page.locator('#investigation-list article:visible').count() === said, 'filter ' + await button.innerText());
          }
          await done(page);
        })(),
        (async () => { /* case selector across the desktop breakpoint */
          const onePane = async (page, name) => {
            await page.waitForTimeout(300);
            const open = await page.evaluate(() => [...document.querySelectorAll('#investigation-list article')].filter(a => a.querySelector('.pane').checkVisibility()).map(a => a.querySelector('.pk-h').textContent + ' ' + a.querySelector('.pane .btn').getAttribute('href') + ' ' + a.querySelector('.pk').getAttribute('aria-expanded')));
            ok(open.length === 1 && open[0].endsWith('true'), name, open);
            return open[0] || '';
          };
          const page = await open('/investigations/', { viewport: { width: 390, height: 800 } });
          await page.locator('.pk').first().click();
          await page.setViewportSize({ width: 1280, height: 900 });
          ok((await onePane(page, 'widening after collapsing a case shows one preview')).includes('/investigations/flare-darkroom/initial-access-credential-exposure/'), 'the first case is previewed');
          await page.setViewportSize({ width: 390, height: 800 });
          await page.click('[data-filter-group] [value="kc7-cyber"]');
          await page.waitForTimeout(450);
          await page.setViewportSize({ width: 1280, height: 900 });
          ok((await onePane(page, 'widening after filtering out the open case shows one preview')).includes('/investigations/valdoria-votes/'), 'the first filtered case is previewed');
          await page.setViewportSize({ width: 390, height: 800 });
          await page.locator('.pk:visible').nth(1).click();
          await page.setViewportSize({ width: 1280, height: 900 });
          ok((await onePane(page, 'widening keeps the chosen case')).includes('/investigations/solvi-systems/'), 'the chosen case is kept');
          await done(page);
        })(),
        ...['/research/', '/publications/'].map(async url => { /* explorer across the desktop breakpoint */
          const state = page => page.evaluate(() => ({
            at: [...document.querySelectorAll('.xp .nd:not(.gone)')].map(n => n.dataset.id + n.style.left + n.style.top).sort().join(),
            chosen: [...document.querySelectorAll('.xp .nd[aria-pressed=true]')].map(n => n.dataset.id).join(),
            panel: document.querySelector('.xp-s h3').textContent,
            paths: [...document.querySelectorAll('.xp .xw path')].filter(p => p.style.display !== 'none').map(p => p.getAttribute('d')).join()
          }));
          const direct = await open(url);
          await direct.locator('.xp .nd[data-id="s2"]').click(); await direct.waitForTimeout(1000);
          const want = await state(direct);
          await done(direct);
          const page = await open(url);
          await page.locator('.xp .nd[data-id="prog"]').click(); await page.waitForTimeout(150); /* mid-transition */
          await page.setViewportSize({ width: 900, height: 900 }); await page.waitForTimeout(900);
          await page.locator('.xp .nd[data-id="s2"]').click();
          await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(1000);
          const got = await state(page);
          for (const k in want) ok(got[k] === want[k], `${url} explorer keeps its topic when resized (${k})`, [got[k].slice(0, 200), want[k].slice(0, 200)]);
          await done(page);
        }),
        (async () => { /* summary details without JavaScript */
          for (const slug of ['solvi-systems', 'inside-encryptodera', 'valdoria-votes']) for (const width of [1440, 390]) {
            const page = await open('/investigations/' + slug + '/', { javaScriptEnabled: false, viewport: { width, height: 900 } });
            for (const [name, sel] of [['technique', '.tq li > p'], ['indicator', '.io .hits > p']]) {
              const all = await page.locator(sel).all(), shown = await Promise.all(all.map(async e => await e.isVisible() && (await e.innerText()).length > 5));
              ok(all.length > 0 && shown.every(Boolean), `${slug} ${width} ${name} details show without JavaScript`, shown);
            }
            ok(await page.locator('.desk [aria-expanded=false]').count() === 0, `${slug} ${width} nothing claims to be collapsed without JavaScript`);
            await done(page);
          }
        })(),
        ...['solvi-systems', 'inside-encryptodera', 'valdoria-votes'].map(async slug => { /* reports */
          const url = '/investigations/' + slug + '/', page = await open(url);
          await page.click('[data-step="1"]');
          ok(await page.getAttribute('[data-step="1"]', 'aria-pressed') === 'true' && (await page.innerText('.evq')).length > 10, slug + ' timeline step');
          await page.locator('.tq button').first().click();
          ok(await page.locator('.tq p').first().isVisible(), slug + ' technique opens');
          const total = await page.locator('.io>li>button').count();
          for (let i = 0; i < total; i++) {
            const b = page.locator('.io>li>button').nth(i);
            await b.click();
            ok(await page.locator('.io .hits:visible ol li').count() > 0, `${slug} indicator ${i + 1} is found in the text`);
          }
          await page.locator('.io .hits:visible ol button').first().click();
          await page.waitForTimeout(600);
          ok(await page.locator('.prose .flash').count() === 1, slug + ' mention jumps to the passage');
          await page.click('.toc a:last-child');
          await page.waitForTimeout(900);
          ok(new URL(page.url()).hash.length > 1 && await page.locator('.toc a.on').count() === 1, slug + ' contents link and highlight');
          if (slug === 'solvi-systems') { await page.locator('.dg.wide .bn').nth(3).focus(); await page.keyboard.press('Enter'); ok(await page.locator('.dg.wide .bn.on').count() === 1, 'diagram entity by keyboard'); }
          ok(!page.problems.length, slug + ' has no errors', page.problems);
          await page.setViewportSize({ width: 390, height: 800 });
          const term = page.locator('.term').first();
          await term.click();
          ok(await page.locator('.pop.on').isVisible(), slug + ' indicator card opens on phones');
          await page.keyboard.press('Escape');
          ok(!(await page.locator('.pop').isVisible()) && await term.evaluate(t => t === document.activeElement), slug + ' card closes and returns focus');
          await term.focus(); await page.keyboard.press('Enter');
          const mention = page.locator('.pop .jumps button').last();
          await mention.focus(); await page.keyboard.press('Enter');
          await page.waitForTimeout(700);
          const landed = await page.evaluate(() => { const a = document.activeElement; window.landed = a; return { tag: a.tagName, flash: a.classList.contains('flash'), prose: !!a.closest('.prose') }; });
          ok(landed.flash && landed.prose, slug + ' card mention moves focus to the passage', landed);
          await page.keyboard.press('Tab');
          ok(await page.evaluate(() => document.activeElement !== document.body && !!(window.landed.compareDocumentPosition(document.activeElement) & Node.DOCUMENT_POSITION_FOLLOWING)), slug + ' Tab continues after the passage');
          await done(page);
        })
      ]);
    },

    /* phones, both themes, normal and enlarged text: no text on top of other text, cut off, or outside its box;
       captions clear of the graph; header and menu in place */
    async overlap() {
      const measure = async zoom => {
        const all = [...document.querySelectorAll('body *')].filter(e => !e.closest('script,style,noscript,svg,.vh,.sr-only,.skip') && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()));
        all.forEach(e => { e.size0 = e.size0 || parseFloat(getComputedStyle(e).fontSize); });
        all.forEach(e => zoom === 1 ? e.style.removeProperty('font-size') : e.style.setProperty('font-size', e.size0 * zoom + 'px', 'important'));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const view = document.documentElement.clientWidth, lines = [], overlaps = [], cut = [], outside = [], header = [];
        for (const e of all) {
          if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          const style = getComputedStyle(e), half = parseFloat(style.fontSize) * 0.36, seen = { l: -1e9, r: 1e9, t: -1e9, b: 1e9 }, hide = { ...seen };
          if (style.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) cut.push(e.textContent.trim().slice(0, 40) + ' (ellipsis)');
          let scroller = false, own = e;
          while (getComputedStyle(own).display.startsWith('inline') && !/inline-(block|flex|grid)/.test(getComputedStyle(own).display) || getComputedStyle(own).display === 'contents') own = own.parentElement;
          const trim = (box, q) => { box.l = Math.max(box.l, q.left); box.r = Math.min(box.r, q.right); box.t = Math.max(box.t, q.top); box.b = Math.min(box.b, q.bottom); };
          for (let a = e; a && a !== document.body; a = a.parentElement) {
            const o = getComputedStyle(a), how = o.overflowX + o.overflowY;
            if (how === 'visiblevisible') continue;
            trim(seen, a.getBoundingClientRect());
            if (/auto|scroll/.test(how)) scroller = true; else if (!scroller) trim(hide, a.getBoundingClientRect());
          }
          const box = own.getBoundingClientRect(), roll = /auto|scroll/.test(getComputedStyle(own).overflowX);
          for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) {
            const range = document.createRange(); range.selectNodeContents(n);
            for (const q of range.getClientRects()) {
              const m = (q.top + q.bottom) / 2, one = { l: q.left, r: q.right, t: m - half, b: m + half, s: n.data.trim().slice(0, 30) };
              if (one.r - one.l < 2) continue;
              const name = one.s + ' in ' + own.tagName.toLowerCase() + (own.className ? '.' + own.className : '') + ' of ' + (own.parentElement.className || own.parentElement.tagName);
              if (one.l < hide.l - 1 || one.r > hide.r + 1 || one.t < hide.t - 1 || one.b > hide.b + 1) cut.push(name);
              if (!scroller && (one.r > view + 1 || one.l < -1) || !roll && (one.r > box.right + 1.5 || one.l < box.left - 1.5 || one.b > box.bottom + 1.5 || one.t < box.top - 1.5)) outside.push(name);
              const vis = { ...one, l: Math.max(one.l, seen.l), r: Math.min(one.r, seen.r), t: Math.max(one.t, seen.t), b: Math.min(one.b, seen.b) };
              if (vis.r - vis.l > 2 && vis.b - vis.t > 2) lines.push(vis);
            }
          }
        }
        lines.forEach((a, i) => { for (const b of lines.slice(i + 1)) if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1.5) overlaps.push(a.s + ' / ' + b.s); });
        const cap = document.querySelector('.nh-n .cap'), graph = document.querySelector('.nh-n canvas');
        if (cap && cap.getBoundingClientRect().top < graph.getBoundingClientRect().bottom - 1) overlaps.push('caption on the graph');
        if (document.documentElement.scrollWidth > view) outside.push('page scrolls sideways by ' + (document.documentElement.scrollWidth - view));

        /* header: stuck to the top, everything inside it, clear of the page, menu directly below and reachable */
        const rect = s => document.querySelector(s).getBoundingClientRect(), bar = () => rect('.bar'), toggle = document.getElementById('navToggle');
        const need = (good, what) => { if (!good) header.push(what); };
        const inside = () => { const h = bar(); for (const s of ['.jb', '.bt b', '.bt i', '#navToggle']) { const q = rect('.bar ' + s); need(q.top >= h.top - 1 && q.bottom <= h.bottom + 1 && q.left >= 0 && q.right <= view, s + ' leaves the header'); } need(rect('.bar .bt').right <= rect('#navToggle').left + 1, 'name runs into the menu button'); };
        scrollTo({ top: 0, behavior: 'instant' });
        need(Math.abs(bar().top) < 1, 'not at the top'); inside();
        need(rect('main').top >= bar().bottom - 1, 'covers the page start');
        scrollTo({ top: 900, behavior: 'instant' });
        need(Math.abs(bar().top) < 1, 'does not stay at the top'); inside();
        need(bar().height <= parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop), 'taller than the space kept for jumps');
        toggle.click();
        const nav = document.getElementById('nav'), panel = nav.getBoundingClientRect();
        need(Math.abs(panel.top - bar().bottom) <= 2, 'menu does not start below the header');
        need(panel.bottom <= innerHeight + 1 || /auto|scroll/.test(getComputedStyle(nav).overflowY), 'end of the menu cannot be reached');
        for (const a of nav.children) { const q = a.getBoundingClientRect(); need(!q.width || q.left >= 0 && q.right <= view && a.scrollWidth <= a.clientWidth + 1, 'menu item cut off'); }
        toggle.click(); scrollTo({ top: 0, behavior: 'instant' });
        const few = list => [...new Set(list)].slice(0, 6);
        return { lines: lines.length, overlaps: few(overlaps), cut: few(cut), outside: few(outside), header: few(header) };
      };
      const jobs = pages.filter(p => /^\/(research|publications|investigations)\//.test(p)).flatMap(url => PHONES.flatMap(width => ['dark', 'light'].map(theme => ({ url, width, theme }))));
      await pool(jobs, 5, async ({ url, width, theme }) => {
        const page = await open(url, { viewport: { width, height: 844 }, ...(ENGINE === 'firefox' ? {} : { isMobile: true }), hasTouch: true, reducedMotion: 'reduce' }, theme);
        await page.evaluate(() => document.fonts.ready);
        for (const zoom of [1, 1.5, 2]) {
          const found = await page.evaluate(measure, zoom), at = `${url} ${width}px ${theme} text x${zoom}`;
          for (const kind of ['overlaps', 'cut', 'outside', 'header']) ok(found.lines > 20 && !found[kind].length, `${kind}: none on ${at}`, found[kind]);
        }
        await done(page);
      });
    },

    /* axe-core, WCAG 2.2 A and AA rules, both themes, desktop and phone */
    async accessibility() {
      const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
      const jobs = pages.flatMap(url => ['dark', 'light'].flatMap(theme => [1440, 390].map(width => ({ url, theme, width }))));
      await pool(jobs, 5, async ({ url, theme, width }) => {
        const page = await open(url, { viewport: { width, height: 900 }, reducedMotion: 'reduce', bypassCSP: true }, theme);
        await page.evaluate(axe);
        const found = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }).then(r => ({ bad: r.violations.map(v => v.id + ' x' + v.nodes.length + ' ' + v.nodes[0].html.slice(0, 120) + ' ' + (v.nodes[0].any[0] || {}).message), unsure: r.incomplete.map(v => v.id + ' x' + v.nodes.length) })));
        ok(!found.bad.length, `axe ${url} ${theme} ${width}`, found.bad);
        if (process.env.UNSURE && found.unsure.length) console.log('review', url, theme, width, found.unsure.join(', '));
        await done(page);
      });
    },

    /* every quoted sentence behind a drawn relationship must be on the page it cites */
    async relationships() {
      const squash = s => s.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, '').toLowerCase();
      const only = html => html.replace(/<section class="xp"[\s\S]*?<\/noscript>/, '').replace(/<section class="desk"[\s\S]*?<\/section>/, '').replace(/<div class="field"[\s\S]*?<\/div>/, '');
      const texts = {};
      const text = async url => texts[url] || (texts[url] = squash(only(await (await fetch(BASE + url)).text())));
      const home = await (await fetch(BASE + '/')).text();
      const data = JSON.parse(home.match(/id="relationship-data">([\s\S]*?)<\/script>/)[1]);
      for (const [from, to, page, quote] of data.links) ok((await text(page)).includes(squash(quote)), `relationship ${from} - ${to} is quoted from ${page}`, quote);
      for (const url of pages.filter(p => /^\/investigations\/./.test(p))) {
        const html = await (await fetch(BASE + url)).text();
        for (const m of html.matchAll(/<g class="e"[^>]*><title>([\s\S]*?)<\/title>/g)) ok((await text(url)).includes(squash(m[1])), `diagram evidence is in ${url}`, m[1]);
      }
    }
  };
  for (const name of part === 'all' ? Object.keys(parts) : [part]) await parts[name]();
  await browser.close();
  console.log(`${ENGINE} ${part}: ${passed} passed, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
