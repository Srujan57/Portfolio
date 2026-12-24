/* Home hero: a night-match tactics board for TransferIQ.
   Flick the ball (drag it and let go, tap it, or press the button). It is passed
   through three models, then the equal-weight average, then shot into the goal.
   It only moves when you act and then stops. This is a diagram of how the model
   works, not a live prediction. The only number shown is the real held-out R². */
(function () {
  'use strict';
  var svg = document.getElementById('pitch');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';

  var ball = document.getElementById('pitch-ball');
  var caption = document.getElementById('pitch-caption');
  var btn = document.getElementById('pitch-btn');
  var r2 = document.getElementById('pitch-r2');
  var trailG = document.getElementById('pitch-trail');
  var nodes = Array.prototype.slice.call(svg.querySelectorAll('.node'));
  var segs = Array.prototype.slice.call(svg.querySelectorAll('.chalk'));
  var lens = segs.map(function (p) { return p.getTotalLength(); });
  var START = [40, 115];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IDLE = 'Flick the ball. It is passed through three models and an equal-weight average.';
  var DONE = 'Goal. Three models (performance, contract, market history), averaged with equal weights: R² 0.863 (log scale) on the held-out 2024 season.';
  var R2 = 0.863;

  var pos = START.slice(), busy = false, raf = 0, trail = [], tips = [];
  for (var i = 0; i < 16; i++) {
    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('class', 'trail'); c.setAttribute('r', 0);
    trailG.appendChild(c);
  }
  var dots = trailG.children;

  function place(x, y) {
    pos = [x, y];
    ball.setAttribute('transform', 'translate(' + (x - START[0]) + ' ' + (y - START[1]) + ')');
  }
  function drawTrail() {
    for (var k = 0; k < dots.length; k++) {
      var p = trail[trail.length - 1 - k * 2];
      if (!p) { dots[k].setAttribute('r', 0); continue; }
      var f = 1 - k / dots.length;
      dots[k].setAttribute('cx', p[0].toFixed(1)); dots[k].setAttribute('cy', p[1].toFixed(1));
      dots[k].setAttribute('r', (9 * f * f).toFixed(2));
      dots[k].setAttribute('opacity', (0.55 * f).toFixed(2));
    }
  }
  function clearTrail() { trail = []; drawTrail(); }

  function addTip(seg) { // small arrowhead at the end of a drawn pass
    var L = seg.getTotalLength(), e = seg.getPointAtLength(L), b = seg.getPointAtLength(L - 3);
    var a = Math.atan2(e.y - b.y, e.x - b.x) * 180 / Math.PI;
    var t = document.createElementNS(NS, 'path');
    t.setAttribute('class', 'tip');
    t.setAttribute('d', 'M-9 -5L1 0L-9 5Z');
    t.setAttribute('transform', 'translate(' + e.x.toFixed(1) + ' ' + e.y.toFixed(1) + ') rotate(' + a.toFixed(1) + ')');
    svg.querySelector('.chalk-group').appendChild(t);
    tips.push(t);
  }
  function wipe() {
    cancelAnimationFrame(raf);
    svg.classList.remove('scored', 'going');
    nodes.forEach(function (n) { n.classList.remove('hit'); });
    segs.forEach(function (s) { s.style.strokeDasharray = ''; s.style.strokeDashoffset = ''; s.classList.remove('drawn'); });
    tips.forEach(function (t) { t.remove(); }); tips = [];
    r2.textContent = 'R² 0.000';
    clearTrail();
  }
  function reset() {
    wipe(); place(START[0], START[1]);
    caption.textContent = IDLE; btn.textContent = 'Take the shot';
    svg.classList.add('idle');
  }
  function countUp() {
    var t0 = performance.now();
    (function f(now) {
      var t = Math.min((now - t0) / 900, 1), e = 1 - Math.pow(1 - t, 3);
      r2.textContent = 'R² ' + (R2 * e).toFixed(3);
      if (t < 1) requestAnimationFrame(f);
    })(t0);
  }
  function finish(instant) {
    busy = false;
    svg.classList.remove('going'); svg.classList.add('scored');
    nodes.forEach(function (n) { n.classList.add('hit'); });
    segs.forEach(function (s, k) { s.classList.add('drawn'); s.style.strokeDashoffset = 0; if (instant || k === segs.length - 1) addTip(s); });
    caption.textContent = DONE; btn.textContent = 'Shoot again';
    place(394, 115); clearTrail();
    if (instant) r2.textContent = 'R² ' + R2.toFixed(3); else countUp();
  }

  function run() {
    if (busy) return;
    if (svg.classList.contains('scored')) { wipe(); } else { wipe(); }
    busy = true; svg.classList.remove('idle'); svg.classList.add('going');
    if (reduce) { finish(true); return; }

    var lead = Math.hypot(pos[0] - START[0], pos[1] - START[1]);
    var leadDur = lead > 4 ? 260 : 0, from = pos.slice();
    var dur = lens.map(function (L) { return Math.max(420, L * 6.2); });
    var t0 = performance.now(), k = -1;

    (function frame(now) {
      var t = now - t0, x, y;
      if (t < leadDur) {                                   // slide back to the kick-off spot
        var f0 = t / leadDur; x = from[0] + (START[0] - from[0]) * f0; y = from[1] + (START[1] - from[1]) * f0;
      } else {
        var rest = t - leadDur, i = 0;
        while (i < segs.length && rest > dur[i]) { rest -= dur[i]; i++; }
        if (i >= segs.length) { finish(false); return; }
        var p = rest / dur[i], e = 1 - Math.pow(1 - p, 2.2);   // a pass leaves fast and settles
        var pt = segs[i].getPointAtLength(lens[i] * e);
        x = pt.x; y = pt.y;
        segs[i].style.strokeDasharray = lens[i] + ' ' + lens[i];
        segs[i].style.strokeDashoffset = lens[i] * (1 - e);
        segs[i].classList.add('drawn');
        while (k < i - 1) { k++; segs[k].style.strokeDashoffset = 0; addTip(segs[k]); if (nodes[k]) nodes[k].classList.add('hit'); }
      }
      place(x, y); trail.push([x, y]); if (trail.length > 40) trail.shift(); drawTrail();
      raf = requestAnimationFrame(frame);
    })(t0);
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
    dragging = true; svg.classList.remove('idle');
    ball.setPointerCapture(e.pointerId); ball.classList.add('grab');
  });
  ball.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var p = toSvg(e);
    place(Math.min(Math.max(p.x, 16), 110), Math.min(Math.max(p.y, 20), 210));
  });
  ball.addEventListener('pointerup', function () {
    if (!dragging) return;
    dragging = false; ball.classList.remove('grab'); run();
  });
  ball.addEventListener('pointercancel', function () { // the page took the gesture (a scroll): put the ball back
    dragging = false; ball.classList.remove('grab'); if (!busy) { place(START[0], START[1]); svg.classList.add('idle'); }
  });
  ball.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); }
  });
  btn.hidden = false;
  btn.addEventListener('click', run);

  // The idle "flick me" pulse only runs while the hero is on screen.
  svg.classList.add('idle');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      svg.classList.toggle('offscreen', !en[0].isIntersecting);
    }).observe(svg);
  }
})();
