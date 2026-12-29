/* Relationship explorer on Research and Publications: choose a topic to bring its
   documented links forward and read the sentence behind each one. */
(function () {
  'use strict';

  const JB = window.JB, data = JB.relationships;
  if (!data || !JB.Web || !JB.net) return;
  const NAMES = { investigations: 'Investigations', research: 'Research', publications: 'Publications', about: 'About', me: 'About' };
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

  JB.all('.xp').forEach(section => {
    const map = section.querySelector('.xp-g'), side = section.querySelector('.xp-s'), web = new JB.Web(map);
    const compact = section.dataset.x === 'p';
    let selected = null;

    const overview = () => {
      const at = {};
      for (const id in web.nodes) { const p = data.nodes[id].at; at[id] = compact ? [p[0], p[1] * 1.95 + 0.04] : p; }
      return at;
    };
    const around = id => {
      const near = [...web.near(id)], at = overview(), two = near.length > 6;
      at[id] = [0.24, 0.44];
      near.forEach((other, i) => {
        const t = near.length < 2 ? 0 : i / (near.length - 1) * 2 - 1;
        at[other] = [two ? (i % 2 ? 0.84 : 0.58) : 0.62 + 0.12 * (1 - t * t), 0.44 + t * 0.385];
      });
      return at;
    };
    const layout = () => (selected && JB.wide() ? around(selected) : overview());
    const mark = () => {
      const near = selected ? web.near(selected) : null;
      for (const id in web.nodes) {
        web.nodes[id].classList.toggle('gone', !!selected && id !== selected && !near.has(id));
        web.nodes[id].setAttribute('aria-pressed', String(id === selected));
      }
      web.links.forEach((l, i) => {
        web.paths[i].classList.remove('hot');
        web.paths[i].style.display = selected && l[0] !== selected && l[1] !== selected ? 'none' : '';
      });
    };
    const panel = id => {
      const node = data.nodes[id], heading = make('h3'), link = make('a', node.title), list = make('ul');
      side.textContent = '';
      side.className = 'xp-s c-' + JB.tone(id);
      link.href = node.url;
      heading.append(link);
      side.append(make('p', NAMES[node.category], 'kick'), heading, list);
      web.links.forEach(l => {
        const other = l[0] === id ? l[1] : l[1] === id ? l[0] : null;
        if (!other) return;
        const li = make('li', '', 'c-' + JB.tone(other)), button = make('button', data.nodes[other].title), source = make('a', data.pages[l[2]], 'm');
        button.type = 'button';
        button.addEventListener('click', () => { pick(other); side.scrollTop = 0; web.nodes[other].focus({ preventScroll: true }); });
        source.href = l[2];
        li.append(button, make('q', l[3]), source);
        li.addEventListener('pointerenter', () => web.paths.forEach((p, i) => p.classList.toggle('hot', web.links[i] === l)));
        li.addEventListener('pointerleave', mark);
        list.append(li);
      });
    };
    const pick = id => {
      selected = id === selected && JB.wide() ? null : id;
      mark();
      panel(selected || 'prog');
      if (JB.wide()) web.go(layout());
    };

    for (const id in web.nodes) {
      const n = web.nodes[id];
      n.addEventListener('click', () => pick(id));
      n.addEventListener('pointerenter', () => { if (!selected && JB.wide()) web.hot(id); });
      n.addEventListener('pointerleave', () => { if (!selected) web.hot(null); });
    }
    section.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !selected || !JB.wide()) return;
      const id = selected;
      pick(id);
      web.nodes[id].focus();
    });

    web.set(overview());
    if (JB.wide()) panel('prog'); else { selected = 's1'; mark(); panel(selected); }
    /* the small layout only updates the list, so place the map again on crossing */
    JB.onLayout(() => {
      if (web.stop) web.stop();
      web.hot(null);
      mark();
      panel(selected || 'prog');
      web.set(layout());
    });
    new ResizeObserver(() => web.set(web.at)).observe(map);
    document.addEventListener('jb:theme', () => web.contour());
  });
})();
