/* Applies a saved theme before first paint. Tiny and render-blocking on purpose. */
(function () {
  document.documentElement.classList.add('js'); // lets the CSS hide controls that need a script
  try { var t = localStorage.getItem('theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) { /* storage blocked */ }
})();
