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

    // The car is placed by scroll position only (no autonomous animation), uses
    // transform only, and does no work while the track is off-screen.
    if (car) {
      car.hidden = false;
      var stops = Array.prototype.slice.call(track.children);
      var visible = false, queued = false;
      var carH = 68, lastY = 0;

      var place = function () {
        queued = false;
        if (!visible || wrap.classList.contains('is-list')) return;
        var r = wrap.getBoundingClientRect();
        var span = Math.max(1, r.height - carH);
        var p = (window.innerHeight * 0.45 - r.top) / r.height;
        var y = Math.min(Math.max(p, 0), 1) * span;
        var tops = stops.map(function (s) { return s.offsetTop + 30; });
        car.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
        var dy = y - lastY; lastY = y;
        if (dy > 0.4) car.dataset.dir = 'down'; else if (dy < -0.4) car.dataset.dir = 'up';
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

  // ── Scroll progress along the bottom edge of the bar ───────────────────
  var bar = document.querySelector('.bar');
  if (bar) {
    var ticking = false;
    var progress = function () {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty('--p', max > 0 ? Math.min(window.scrollY / max, 1).toFixed(4) : 0);
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(progress); } }, { passive: true });
    progress();
  }

  // ── Gentle fade-up as things arrive (only if the browser can observe; text is never hidden without JS) ──
  if ('IntersectionObserver' in window) {
    var items = document.querySelectorAll('.sec-head, .stop .card, .play, .bench li, .bag .card, .clubs li, .sheet, .stats li');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.01 });
    document.documentElement.classList.add('reveal-ready');
    Array.prototype.forEach.call(items, function (n) { n.classList.add('rv'); io.observe(n); });
  }

  // ── Footer: tiny basketball hoop (a small extra) ────────────────────────
  var hoop = document.getElementById('hoop');
  if (hoop) {
    var hb = document.getElementById('hoop-ball');
    var hmsg = document.getElementById('hoop-msg');
    var shots = 0, going = false;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    hoop.addEventListener('click', function () {
      if (going) return;
      shots++;
      var swish = shots % 3 !== 2; // not rigged: it rims out now and then
      function done() {
        going = false; hb.setAttribute('cx', 25); hb.setAttribute('cy', 34);
        hmsg.textContent = swish ? 'Swish.' : 'Rim out. Try again.';
      }
      if (reduceMotion) { done(); return; }
      going = true;
      var t0 = performance.now(), DUR = 650;
      (function frame(now) {
        var t = Math.min((now - t0) / DUR, 1);
        var x = 25 + (swish ? 4 : 12) * t, y = 34 - 52 * t + (swish ? 45 : 30) * t * t;
        hb.setAttribute('cx', x.toFixed(1)); hb.setAttribute('cy', y.toFixed(1));
        if (t < 1) requestAnimationFrame(frame); else done();
      })(t0);
    });
  }
})();
