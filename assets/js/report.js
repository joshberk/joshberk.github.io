/* Report pages: reading progress, contents highlight, and the interactive
   summary (timeline, diagram, techniques, indicators, margin notes).
   Everything shown is taken from the report's own text; nothing is added. */
(function () {
  'use strict';

  const JB = window.JB, report = document.querySelector('.report'), doc = report && report.querySelector('.sheet .doc');
  if (!doc) return;
  const prose = doc.querySelector('.prose'), sheet = doc.parentNode, desk = report.querySelector('.desk');
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const button = (text, act) => { const b = make('button', text); b.type = 'button'; b.addEventListener('click', act); return b; };

  /* ---------- progress and contents ---------- */
  const bar = report.querySelector('.rbar'), entries = JB.all('.toc a', report);
  const headings = entries.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let queued = false;
  const progress = () => {
    queued = false;
    const b = doc.getBoundingClientRect();
    let at = -1;
    headings.forEach((h, i) => { if (h && h.getBoundingClientRect().top < 170) at = i; });
    bar.style.setProperty('--rp', JB.clamp(-b.top / (b.height - innerHeight)));
    entries.forEach((a, i) => a.classList.toggle('on', i === at));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(progress); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  progress();
  if (!desk) return;

  /* ---------- finding and showing passages ---------- */
  const goTo = e => {
    e.scrollIntoView({ block: 'center', behavior: JB.still() ? 'auto' : 'smooth' });
    e.classList.remove('flash');
    void e.offsetWidth;
    e.classList.add('flash');
    /* keyboard focus follows, so Tab continues from the passage */
    if (e.tabIndex < 0 && !e.hasAttribute('tabindex')) {
      e.tabIndex = -1;
      e.addEventListener('blur', () => e.removeAttribute('tabindex'), { once: true });
    }
    e.focus({ preventScroll: true });
  };
  const find = text => {
    const found = [], walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT), query = text.toLowerCase();
    let n;
    while ((n = walker.nextNode())) {
      let i = -1;
      while ((i = n.data.toLowerCase().indexOf(query, i + 1)) > -1) found.push([n, i]);
    }
    return found;
  };
  const squash = s => s.replace(/\s+/g, '').toLowerCase();
  const passage = quote => {
    const q = squash(quote);
    let best = null;
    JB.all('p,li,td,pre,figcaption', prose).forEach(e => {
      if (squash(e.textContent).includes(q) && (!best || e.textContent.length < best.textContent.length)) best = e;
    });
    return best;
  };
  const light = (found, text) => {
    if (!window.Highlight || !window.CSS || !CSS.highlights) return;
    CSS.highlights.set('pv', new Highlight(...found.map(([n, i]) => {
      const r = new Range(); r.setStart(n, i); r.setEnd(n, i + text.length); return r;
    })));
  };

  /* ---------- timeline and diagram ---------- */
  const steps = JB.all('[data-step]', desk), board = desk.querySelector('.board'), techniques = JB.all('.tq li', desk), says = desk.querySelector('.evq');
  const timeline = headings.find(h => h && h.id.includes('incident-timeline'));
  const entriesInText = timeline && timeline.nextElementSibling ? JB.all('li', timeline.nextElementSibling) : [];
  const say = lines => {
    says.textContent = '';
    lines.forEach(([text, target]) => says.append(button(text, () => target && goTo(target))));
  };
  const step = k => {
    steps.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === k)); b.classList.toggle('on', i <= k); });
    const chosen = steps[k], own = entriesInText[k], plain = [[chosen.lastElementChild.textContent, own]];
    if (!board) { say(plain); return; }
    JB.all('[data-s]', board).forEach(e => { const s = Number(e.dataset.s); e.classList.toggle('off', s > k); e.classList.toggle('now', s === k); });
    const linked = (chosen.dataset.tech || '').split(' ').filter(Boolean).map(Number);
    techniques.forEach((li, i) => li.classList.toggle('on', linked.includes(i)));
    const quotes = JB.all('.dg.wide .e[data-s="' + k + '"] title', board).map(t => [t.textContent, passage(t.textContent) || own]);
    say(quotes.length ? quotes : plain);
  };
  const rail = desk.querySelector('.rail');
  steps.forEach((b, i) => b.addEventListener('click', () => {
    step(i);
    if (rail.scrollWidth > rail.clientWidth + 4) rail.scrollTo({ left: b.parentElement.offsetLeft - rail.clientWidth * 0.3, behavior: JB.still() ? 'auto' : 'smooth' });
  }));

  techniques.forEach(li => {
    const b = li.querySelector('button'), text = b.nextElementSibling;
    const show = open => { text.hidden = !open; b.setAttribute('aria-expanded', String(open)); };
    show(false);
    b.addEventListener('click', () => show(text.hidden));
  });

  /* ---------- indicators ---------- */
  const indicators = JB.all('.io>li>button', desk), points = JB.all('.bn', desk);
  const reveal = (text, open) => {
    const found = open ? find(text) : [];
    light(found, text);
    points.forEach(p => p.classList.toggle('on', open && p.dataset.pv === text));
    indicators.forEach(b => {
      const hits = b.nextElementSibling, on = open && b.dataset.pv === text;
      hits.hidden = !on;
      b.setAttribute('aria-expanded', String(on));
      if (!on) return;
      const list = hits.querySelector('ol');
      list.textContent = '';
      found.forEach(([n, i]) => {
        const s = n.data, end = i + text.length, line = button('', () => goTo(n.parentElement)), li = make('li');
        line.append((i > 34 ? '…' : '') + s.slice(Math.max(0, i - 34), i), make('mark', s.slice(i, end)), s.slice(end, end + 44) + (s.length > end + 44 ? '…' : ''));
        li.append(line);
        list.append(li);
      });
    });
    return found;
  };
  reveal('', false);
  desk.classList.add('ready');
  indicators.forEach(b => b.addEventListener('click', () => reveal(b.dataset.pv, b.getAttribute('aria-expanded') !== 'true')));
  points.forEach(p => {
    const act = () => {
      const found = reveal(p.dataset.pv, true);
      if (!found[0]) return;
      const e = found[0][0].parentElement.closest('p,li,td,pre') || found[0][0].parentElement;
      say([[e.textContent.replace(/\s+/g, ' ').trim().slice(0, 300), e]]);
    };
    p.addEventListener('click', act);
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  });
  step(steps.length - 1);

  /* ---------- margin notes ----------
     The first mention of a short indicator in running text becomes a button tied
     to its row in the report's indicator table. Tables, code blocks, captions and headings
     are left alone. */
  const table = headings.find(h => h && h.id.includes('indicators-of-compromise'));
  let after = table && table.nextElementSibling;
  while (after && !after.querySelector('tbody') && after.tagName !== 'H2') after = after.nextElementSibling;
  const rows = after ? JB.all('tbody tr', after) : [];
  const notes = make('ol', '', 'notes'), terms = [];
  notes.setAttribute('aria-label', table ? table.textContent : '');
  const big = () => innerWidth > 1240;

  indicators.forEach((source, n) => {
    const text = source.dataset.pv, row = rows[n];
    if (!row || text.length > 45 || /^[0-9a-f]{32,}$/i.test(text)) return;
    const first = find(text).find(([node]) => !node.parentElement.closest('table,pre,figcaption,h1,h2,h3,h4,h5,h6,a,button'));
    if (!first) return;
    const place = first[0].splitText(first[1]), term = make('button', '', 'term');
    place.splitText(text.length);
    term.type = 'button';
    term.dataset.m = n;
    term.setAttribute('aria-describedby', 'note-' + n);
    place.replaceWith(term);
    term.append(place);

    const li = make('li'), link = make('a'), jumps = make('p', '', 'jumps');
    li.id = 'note-' + n;
    li.dataset.n = n;
    row.id = row.id || 'indicator-' + n;
    link.href = '#' + row.id;
    link.append(make('strong', text));
    jumps.setAttribute('role', 'group');
    jumps.setAttribute('aria-label', 'Mentions in the report');
    li.append(link, make('span', source.querySelector('.mm').textContent), make('p', source.nextElementSibling.querySelector('p').textContent), jumps);
    notes.append(li);
    terms.push({ term, li, text });
  });
  if (!terms.length) { sheet.classList.add('nn'); return; }
  terms.forEach(({ li, text }) => find(text).forEach(([n], i) => {
    const b = button(String(i + 1), () => { light(find(text), text); goTo(n.parentElement); });
    b.setAttribute('aria-label', text + ', ' + (i + 1));
    li.querySelector('.jumps').append(b);
  }));
  sheet.append(notes);

  const wire = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  wire.setAttribute('class', 'wire');
  wire.setAttribute('aria-hidden', 'true');
  wire.append(path);
  sheet.append(wire);

  const arrange = () => {
    if (!big()) return;
    const top = notes.getBoundingClientRect().top, order = terms.map(t => [t.term.getBoundingClientRect().top - top, t.li]).sort((a, b) => a[0] - b[0]);
    const heights = order.map(([, li]) => li.offsetHeight);
    let y = 0;
    order.forEach(([want, li], i) => { y = Math.max(y, want); li.style.top = y + 'px'; y += heights[i] + 16; });
  };
  const connect = (t, on) => {
    t.term.classList.toggle('on', on);
    t.li.classList.toggle('on', on);
    if (!on || !big()) { path.setAttribute('d', 'M0 0'); return; }
    const s = sheet.getBoundingClientRect(), a = t.term.getClientRects()[0], b = t.li.getBoundingClientRect(), x = doc.getBoundingClientRect().right - s.left + 18;
    path.setAttribute('d', `M${a.right - s.left} ${a.bottom - s.top}H${x}L${b.left - s.left} ${b.top - s.top + 1}H${b.right - s.left}`);
  };

  /* on narrower screens the note opens as a card */
  const card = make('div', '', 'pop');
  let from = null;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Indicator');
  document.body.append(card);
  const shut = back => {
    if (!card.classList.contains('on')) return;
    card.classList.remove('on');
    if (back !== false && from) from.focus({ preventScroll: true });
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
  const openCard = t => {
    const copy = t.li.cloneNode(true), close = button('×', shut);
    copy.removeAttribute('id');
    copy.removeAttribute('style');
    JB.all('.jumps button', copy).forEach((b, i) => b.addEventListener('click', () => { shut(false); const f = find(t.text)[i]; if (f) goTo(f[0].parentElement); }));
    copy.querySelector('a').addEventListener('click', () => shut(false));
    close.className = 'x';
    close.setAttribute('aria-label', 'Close');
    card.textContent = '';
    card.append(copy, close);
    from = t.term;
    card.classList.add('on');
    close.focus({ preventScroll: true });
  };
  terms.forEach(t => {
    ['pointerenter', 'focus'].forEach(e => t.term.addEventListener(e, () => connect(t, true)));
    ['pointerleave', 'blur'].forEach(e => t.term.addEventListener(e, () => connect(t, false)));
    t.li.addEventListener('pointerenter', () => connect(t, true));
    t.li.addEventListener('pointerleave', () => connect(t, false));
    t.term.addEventListener('click', () => { light(find(t.text), t.text); if (!big()) openCard(t); });
  });
  arrange();
  new ResizeObserver(arrange).observe(doc);
})();
