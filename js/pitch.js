/* Home hero: flick the ball through TransferIQ's three models.
   It only moves when you act (drag, tap, or press the button), then stops.
   This is a diagram of how the model works, not a live prediction. */
(function () {
  'use strict';
  var svg = document.getElementById('pitch');
  if (!svg) return;

  var ball = document.getElementById('pitch-ball');
  var caption = document.getElementById('pitch-caption');
  var btn = document.getElementById('pitch-btn');
  var nodes = svg.querySelectorAll('.node');
  var START = [40, 115];
  var STOPS = [[140, 50], [140, 115], [140, 180], [255, 115], [394, 115]];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IDLE = 'Flick the ball. It passes through three models and an equal-weight average.';
  var DONE = 'Goal. Three models (performance, contract, market history), averaged with equal weights: R² 0.863 (log scale) on the held-out 2024 season.';

  var pos = START.slice(), busy = false, raf = 0, timer = 0;

  function place(x, y) {
    pos = [x, y];
    ball.setAttribute('transform', 'translate(' + (x - START[0]) + ' ' + (y - START[1]) + ')');
  }
  function clearHits() {
    svg.classList.remove('scored');
    Array.prototype.forEach.call(nodes, function (n) { n.classList.remove('hit'); });
  }
  function finish() {
    busy = false;
    svg.classList.add('scored');
    Array.prototype.forEach.call(nodes, function (n) { n.classList.add('hit'); });
    caption.textContent = DONE;
    btn.textContent = 'Shoot again';
    place(STOPS[4][0], STOPS[4][1]);
  }
  function reset() {
    clearHits();
    place(START[0], START[1]);
    caption.textContent = IDLE;
    btn.textContent = 'Take the shot';
  }

  function run() {
    if (busy) return;
    clearTimeout(timer);
    if (svg.classList.contains('scored')) reset();
    clearHits();
    busy = true;
    if (reduce) { finish(); return; }

    var pts = [pos].concat(STOPS), seg = [], total = 0, i;
    for (i = 1; i < pts.length; i++) {
      var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      seg.push(d); total += d;
    }
    var DURATION = 2600, t0 = performance.now(), hitUpTo = 0;
    function frame(now) {
      var t = Math.min((now - t0) / DURATION, 1);
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // ease in-out
      var dist = e * total, k = 0;
      while (k < seg.length - 1 && dist > seg[k]) { dist -= seg[k]; k++; }
      var f = seg[k] ? Math.min(dist / seg[k], 1) : 1;
      place(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f);
      var reached = f >= 0.98 ? k + 1 : k; // stops reached so far (1..5)
      while (hitUpTo < reached && hitUpTo < nodes.length) { nodes[hitUpTo].classList.add('hit'); hitUpTo++; }
      if (t < 1) raf = requestAnimationFrame(frame); else finish();
    }
    raf = requestAnimationFrame(frame);
  }

  // Convert a pointer position to the drawing's own coordinates.
  function toSvg(e) {
    var pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  var dragging = false;
  ball.addEventListener('pointerdown', function (e) {
    if (busy) return;
    if (svg.classList.contains('scored')) reset();
    dragging = true;
    ball.setPointerCapture(e.pointerId);
    ball.classList.add('grab');
  });
  ball.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var p = toSvg(e);
    place(Math.min(Math.max(p.x, 16), 110), Math.min(Math.max(p.y, 20), 210));
  });
  function release() {
    if (!dragging) return;
    dragging = false;
    ball.classList.remove('grab');
    run();
  }
  ball.addEventListener('pointerup', release);
  ball.addEventListener('pointercancel', function () { // the page took the gesture (a scroll): just put it back
    dragging = false; ball.classList.remove('grab'); if (!busy) place(START[0], START[1]);
  });
  ball.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); }
  });
  btn.hidden = false;
  btn.addEventListener('click', run);
})();
