/* Case files: source filter and case selector. The panes are ordinary HTML, all
   open when this script does not run. */
(function () {
  'use strict';

  const JB = window.JB, list = document.getElementById('investigation-list');
  if (!list) return;
  const cases = JB.all('.pk', list);
  const open = chosen => cases.forEach(c => c.setAttribute('aria-expanded', String(c === chosen)));

  cases.forEach(button => {
    button.addEventListener('click', () => {
      if (!JB.wide() && button.getAttribute('aria-expanded') === 'true') { button.setAttribute('aria-expanded', 'false'); return; }
      open(button);
      if (!JB.wide() && button.getBoundingClientRect().top < 70) button.scrollIntoView({ block: 'start' });
    });
    button.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!step) return;
      const shown = cases.filter(c => c.offsetParent), next = shown[shown.indexOf(button) + step];
      if (!next) return;
      e.preventDefault();
      next.focus();
      if (JB.wide()) open(next);
    });
  });

  /* Small screens may have every case closed, or the open one filtered out; the
     wide layout always previews one. */
  JB.onLayout(() => {
    const shown = cases.filter(c => c.offsetParent);
    if (JB.wide() && shown.length && !shown.some(c => c.getAttribute('aria-expanded') === 'true')) open(shown[0]);
  });

  /* A group of buttons marked data-filter-group="source" filters on data-source. */
  JB.all('[data-filter-group]').forEach(group => {
    const key = group.dataset.filterGroup, buttons = JB.all('button', group);
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      JB.fade(() => {
        const shown = JB.all('[data-' + key + ']', list).filter(item => {
          item.hidden = button.value !== 'all' && item.dataset[key] !== button.value;
          return !item.hidden;
        });
        if (shown.length && JB.wide()) open(shown[0].querySelector('.pk'));
      });
    }));
  });
})();
