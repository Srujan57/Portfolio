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

  // ── Scroll work (one rAF-throttled passive listener) ────────────────────
  var bar = document.querySelector('.bar');
  var tl = document.getElementById('timeline');
  var stops = tl ? Array.prototype.slice.call(tl.children) : [];
  var queued = false;
  function frame() {
    queued = false;
    if (bar) {
      var max = root.scrollHeight - window.innerHeight;
      bar.style.setProperty('--p', max > 0 ? Math.min(window.scrollY / max, 1).toFixed(4) : 0);
    }
    if (tl) { // the timeline line draws down to the middle of the screen
      var r = tl.getBoundingClientRect(), mid = window.innerHeight * 0.55;
      var p = Math.min(Math.max((mid - r.top) / r.height, 0), 1);
      tl.style.setProperty('--prog', p.toFixed(4));
      stops.forEach(function (s) { s.classList.toggle('passed', s.getBoundingClientRect().top < mid - 8); });
    }
  }
  function request() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  if (bar || tl) {
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    frame();
  }

  // ── Gentle fade-up as things arrive (text is never hidden without JavaScript) ──
  if ('IntersectionObserver' in window) {
    var items = document.querySelectorAll('.sec-head, .stop, .work, .bench li, .toolkit > div, .clubs li, .facts-sheet, .stats > div, .contact-lead');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.01 });
    root.classList.add('reveal-ready');
    Array.prototype.forEach.call(items, function (n) { n.classList.add('rv'); io.observe(n); });
  }

  // ── Contact: copy the email address ─────────────────────────────────────
  var copy = document.getElementById('copy-email');
  if (copy && navigator.clipboard && navigator.clipboard.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText(copy.dataset.email).then(function () {
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy email'; }, 1800);
      }, function () { copy.hidden = true; });
    });
  }
})();
