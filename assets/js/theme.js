/* Loaded in <head> before the stylesheet: applies the saved theme before first
   paint and marks the page as scripted. Dark is the default. */
(function (root) {
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) { /* storage blocked */ }
  root.setAttribute('data-theme', saved === 'light' ? 'light' : 'dark');
  root.classList.add('js');
})(document.documentElement);
