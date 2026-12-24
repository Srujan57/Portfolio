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

  // ── Experience: car on the track, car picker, "show as list" ────────────
  var wrap = document.getElementById('track-wrap');
  var track = document.getElementById('track');
  var tools = document.getElementById('track-tools');
  var listBtn = document.getElementById('list-toggle');
  var car = document.getElementById('car');
  if (wrap && track && tools && listBtn) {
    tools.hidden = false;

    listBtn.addEventListener('click', function () {
      var on = !wrap.classList.contains('is-list');
      wrap.classList.toggle('is-list', on);
      track.classList.toggle('is-list', on);
      listBtn.setAttribute('aria-pressed', String(on));
      listBtn.textContent = on ? 'Show as track' : 'Show as list';
    });

    var pick = document.getElementById('car-pick');
    var saved = null;
    try { saved = localStorage.getItem('car'); } catch (e) { /* ignore */ }
    function setCar(kind) {
      wrap.dataset.car = kind;
      Array.prototype.forEach.call(pick.querySelectorAll('button'), function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.car === kind));
      });
      try { localStorage.setItem('car', kind); } catch (e) { /* ignore */ }
    }
    if (saved === 'f1' || saved === 'super') setCar(saved);
    pick.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-car]');
      if (b) setCar(b.dataset.car);
    });

    // The car is placed by scroll position only (no autonomous animation), uses
    // transform only, and does no work while the track is off-screen.
    if (car) {
      car.hidden = false;
      var stops = Array.prototype.slice.call(track.children);
      var visible = false, queued = false;
      var carH = 60;

      var place = function () {
        queued = false;
        if (!visible || wrap.classList.contains('is-list')) return;
        var r = wrap.getBoundingClientRect();
        var span = Math.max(1, r.height - carH);
        var p = (window.innerHeight * 0.45 - r.top) / r.height;
        var y = Math.min(Math.max(p, 0), 1) * span;
        var tops = stops.map(function (s) { return s.offsetTop + 30; });
        car.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
        stops.forEach(function (s, i) { s.classList.toggle('passed', tops[i] <= y + carH / 2); });
      };
      var request = function () {
        if (!queued) { queued = true; requestAnimationFrame(place); }
      };
      window.addEventListener('scroll', request, { passive: true });
      window.addEventListener('resize', request);
      listBtn.addEventListener('click', request);

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) request();
        }).observe(wrap);
      } else { visible = true; request(); }
    }
  }
})();
