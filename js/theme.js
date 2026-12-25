/* Applies a saved theme before first paint. Tiny and render-blocking on purpose. */
(function () {
  try { var t = localStorage.getItem('theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) { /* storage blocked */ }
})();
