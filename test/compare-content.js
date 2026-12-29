/* Compares two builds of the site, page by page, with JavaScript off.
     node test/compare-content.js http://localhost:4100 http://localhost:4102
   For every page in the first build's sitemap it reports text, links, images,
   anchors and metadata that are missing from, or new in, the second build. */
const { chromium } = require('playwright');
const [before, after] = process.argv.slice(2);
if (!before || !after) { console.error('usage: node test/compare-content.js <old url> <new url>'); process.exit(2); }

const read = () => {
  const main = document.querySelector('main') || document.body;
  main.querySelectorAll('script,style,noscript').forEach(e => e.remove());
  const flat = s => s.replace(/\s+/g, ' ').trim(), squash = s => s.replace(/\s+/g, '').toLowerCase();
  const leaf = e => !e.querySelector('h1,h2,h3,h4,h5,h6,p,li,td,th,dt,dd,figcaption,pre,blockquote,summary');
  const meta = {};
  document.querySelectorAll('meta[name],meta[property]').forEach(m => { meta[m.getAttribute('name') || m.getAttribute('property')] = m.content; });
  meta.title = document.title;
  document.querySelectorAll('link[rel=canonical],link[rel=alternate]').forEach(l => { meta['link:' + l.rel] = l.getAttribute('href'); });
  document.querySelectorAll('script[type="application/ld+json"]').forEach((s, i) => { meta['ld' + i] = s.textContent.trim(); });
  return {
    all: squash(main.textContent),
    blocks: [...main.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,td,th,dt,dd,figcaption,pre,blockquote,summary,span,a')].filter(leaf).map(e => flat(e.textContent)).filter(Boolean),
    pre: [...main.querySelectorAll('.prose pre,article pre')].map(e => e.textContent.trimEnd()),
    headings: [...main.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => flat(h.textContent)),
    links: [...main.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
    allLinks: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
    images: [...main.querySelectorAll('img')].map(i => i.getAttribute('src') + ' | ' + i.alt),
    ids: [...main.querySelectorAll('[id]')].map(e => e.id),
    meta
  };
};
const minus = (a, b) => { const s = new Set(b); return [...new Set(a)].filter(x => !s.has(x)); };
const squash = s => s.replace(/\s+/g, '').toLowerCase();

(async () => {
  const browser = await chromium.launch(), context = await browser.newContext({ javaScriptEnabled: true });
  await context.route('**/*', r => (['document'].includes(r.request().resourceType()) ? r.continue() : r.abort()));
  const locs = async base => [...(await (await fetch(base + '/sitemap.xml')).text()).matchAll(/<loc>([^<]+)/g)].map(m => new URL(m[1]).pathname).sort();
  const [oldMap, newMap] = [await locs(before), await locs(after)];
  console.log('sitemap', oldMap.length, newMap.length, oldMap.join() === newMap.join() ? 'identical' : 'DIFFERENT ' + minus(oldMap, newMap) + ' / ' + minus(newMap, oldMap));
  let missing = 0;
  await Promise.all(oldMap.filter(p => !/\.\w+$/.test(p)).map(async path => {
    const get = async base => { const p = await context.newPage(); await p.goto(base + path); const d = await p.evaluate(read); await p.close(); return d; };
    const [a, b] = [await get(before), await get(after)], out = [];
    const show = (label, list) => { if (list.length) out.push('  ' + label + ' (' + list.length + ')', ...list.map(x => '    ' + x.slice(0, 200))); };
    const lost = [...new Set(a.blocks)].filter(t => !b.all.includes(squash(t)));
    const added = [...new Set(b.blocks)].filter(t => !a.all.includes(squash(t)));
    show('text missing', lost); show('text new', added);
    show('code blocks changed', a.pre.filter((t, i) => t !== b.pre[i]));
    show('headings missing', minus(a.headings, b.headings)); show('headings new', minus(b.headings, a.headings));
    show('links missing', minus(a.links, b.allLinks)); show('links new', minus(b.links, a.allLinks));
    show('images missing', minus(a.images, b.images)); show('images new', minus(b.images, a.images));
    show('anchors missing', minus(a.ids, b.ids));
    show('metadata changed', [...new Set([...Object.keys(a.meta), ...Object.keys(b.meta)])].filter(k => a.meta[k] !== b.meta[k]).map(k => k + ': ' + a.meta[k] + ' -> ' + b.meta[k]));
    missing += lost.length;
    console.log('\n' + path + (out.length ? '' : '  identical') + '  [' + a.blocks.length + ' blocks]'); out.forEach(l => console.log(l));
  }));
  await browser.close();
  console.log('\ntext blocks missing in total:', missing);
})();
