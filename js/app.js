/* Srujan Shedimane — portfolio. Plain script, no build step.
   Everything here is an enhancement: the pages are complete without it. */
(function () {
  'use strict';

  var root = document.documentElement;

  // ── Theme: follows the system until the visitor picks one ───────────────
  var themeBtn = document.getElementById('theme-toggle');
  function isDark() {
    var set = root.dataset.theme;
    if (set) return set === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
    });
  }

  // ── Footer year ─────────────────────────────────────────────────────────
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // ── Experience: date-aware label for a role that has not started yet ────
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var timed = document.querySelector('[data-start][data-end]');
  if (timed) {
    var label = timed.querySelector('[data-when]');
    var start = new Date(timed.dataset.start + 'T00:00:00');
    var end = new Date(timed.dataset.end + 'T23:59:59');
    var now = new Date();
    var text;
    if (now < start) text = 'Starts ' + MONTHS[start.getMonth()] + ' ' + start.getFullYear();
    else if (now <= end) text = MONTHS[start.getMonth()] + ' ' + start.getFullYear() + ' – Present';
    else text = MONTHS[start.getMonth()] + ' – ' + MONTHS[end.getMonth()] + ' ' + end.getFullYear();
    if (label) label.textContent = text;
    timed.classList.toggle('is-live', now >= start && now <= end);
  }

  // ── Experience: "show as list" ──────────────────────────────────────────
  var track = document.getElementById('track');
  var tools = document.getElementById('track-tools');
  var listBtn = document.getElementById('list-toggle');
  if (track && tools && listBtn) {
    tools.hidden = false;
    listBtn.addEventListener('click', function () {
      var on = track.classList.toggle('is-list');
      listBtn.setAttribute('aria-pressed', String(on));
      listBtn.textContent = on ? 'Show as track' : 'Show as list';
    });
  }
})();
