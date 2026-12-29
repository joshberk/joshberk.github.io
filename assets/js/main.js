/* Every page: theme switch, small-screen menu, footer year.
   Other scripts share the small `JB` namespace set up here. */
(function () {
  'use strict';

  const JB = window.JB = window.JB || {};
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  JB.still = () => reduced.matches;
  JB.wide = () => innerWidth > 980;
  /* Runs `act` whenever the page crosses between the small and wide layouts. */
  JB.onLayout = act => matchMedia('(min-width: 981px)').addEventListener('change', act);
  JB.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  JB.lerp = (a, b, t) => a + (b - a) * t;
  JB.ease = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  JB.all = (selector, within = document) => Array.from(within.querySelectorAll(selector));
  /* Wrap a visual change in a cross-fade where the browser supports it. */
  JB.fade = change => {
    if (document.startViewTransition && !JB.still()) document.startViewTransition(change);
    else change();
  };

  /* ---------- theme ---------- */
  const themeToggle = document.getElementById('themeToggle');
  const label = () => {
    const dark = root.dataset.theme === 'dark';
    themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  };
  if (themeToggle) {
    label();
    themeToggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      JB.fade(() => {
        root.dataset.theme = next;
        label();
        document.dispatchEvent(new CustomEvent('jb:theme'));
      });
      try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
    });
  }

  /* ---------- small-screen menu ---------- */
  const navToggle = document.getElementById('navToggle');
  if (navToggle) {
    const menu = open => {
      document.body.classList.toggle('menu-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
    };
    navToggle.addEventListener('click', () => menu(!document.body.classList.contains('menu-open')));
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !document.body.classList.contains('menu-open')) return;
      menu(false);
      navToggle.focus();
    });
    document.getElementById('nav').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
    addEventListener('pageshow', () => menu(false));
  }

  /* ---------- a header made taller by enlarged text ---------- */
  const bar = document.querySelector('.bar');
  if (bar) new ResizeObserver(() => {
    root.style.removeProperty('--bar');
    root.style.removeProperty('--pad-top');
    if (bar.offsetHeight <= parseFloat(getComputedStyle(root).getPropertyValue('--hh')) + 1) return;
    root.style.setProperty('--bar', bar.offsetHeight + 'px');
    root.style.setProperty('--pad-top', bar.offsetHeight + 14 + 'px');
  }).observe(bar);

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
