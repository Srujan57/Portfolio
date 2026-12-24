/* Home contact: "the final ball". Bowl, then swipe (or press Swing) as the ball
   reaches the bat. Email and LinkedIn are above it and never depend on this. */
(function () {
  'use strict';
  var box = document.getElementById('cricket');
  if (!box) return;
  box.hidden = false;

  var svg = document.getElementById('cricket-svg');
  var ball = document.getElementById('ball');
  var bat = document.getElementById('bat');
  var six = document.getElementById('six');
  var msg = document.getElementById('cricket-msg');
  var bowlBtn = document.getElementById('bowl');
  var swingBtn = document.getElementById('swing');
  var count = document.getElementById('sixes');
  var sb = document.getElementById('sb-n');
  var trailG = document.getElementById('cricket-trail');
  var confetti = document.getElementById('confetti');
  var NS = 'http://www.w3.org/2000/svg';
  var trail = [], dots = [];
  for (var d = 0; d < 9; d++) {
    var c = document.createElementNS(NS, 'circle'); c.setAttribute('class', 'trail'); c.setAttribute('r', 0);
    trailG.appendChild(c); dots.push(c);
  }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var FLIGHT = 1150, WINDOW = 230;       // ms: ball travel time, forgiving hit window
  var START = [352, 62], IMPACT = [112, 128];
  var state = 'idle', t0 = 0, swungAt = null, raf = 0, sixes = 0;

  function setBall(x, y, r) {
    ball.setAttribute('cx', x.toFixed(1)); ball.setAttribute('cy', y.toFixed(1)); ball.setAttribute('r', r || 6);
    trail.push([x, y, r || 6]); if (trail.length > 24) trail.shift();
    for (var k = 0; k < dots.length; k++) {
      var p = trail[trail.length - 1 - (k + 1) * 2], f = 1 - (k + 1) / (dots.length + 1);
      if (!p) { dots[k].setAttribute('r', 0); continue; }
      dots[k].setAttribute('cx', p[0].toFixed(1)); dots[k].setAttribute('cy', p[1].toFixed(1));
      dots[k].setAttribute('r', (p[2] * f).toFixed(2)); dots[k].setAttribute('opacity', (0.5 * f).toFixed(2));
    }
  }
  function burst() { // a quick shower of confetti over the crowd
    if (reduce) return;
    var cols = ['#ffd34d', '#ff7e68', '#5cb8e6', '#6cf08f', '#fff'], bits = [];
    for (var n = 0; n < 30; n++) {
      var e = document.createElementNS(NS, 'rect');
      e.setAttribute('width', 4); e.setAttribute('height', 6); e.setAttribute('fill', cols[n % cols.length]);
      confetti.appendChild(e);
      bits.push({ e: e, x: 40 + Math.random() * 320, y: 118, vx: (Math.random() - 0.5) * 1.6, vy: -2.4 - Math.random() * 2.2, r: Math.random() * 360 });
    }
    var t0 = performance.now();
    (function fall(now) {
      var t = (now - t0) / 16, done = t > 100;
      bits.forEach(function (b) {
        var y = b.y + b.vy * t + 0.045 * t * t, x = b.x + b.vx * t;
        b.e.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (b.r + t * 9).toFixed(0) + ')');
      });
      if (!done) requestAnimationFrame(fall); else confetti.textContent = '';
    })(t0);
  }
  function setBat(a) { bat.setAttribute('transform', 'rotate(' + a + ' 100 118)'); }
  function say(t) { msg.textContent = t; }
  function reset() {
    cancelAnimationFrame(raf);
    state = 'idle'; swungAt = null;
    six.classList.remove('show'); svg.classList.remove('cheer'); confetti.textContent = ''; trail = []; setBat(-20); setBall(START[0], START[1]);
  }

  function ballAt(t) { // t: 0..1 along the delivery, one bounce near the end
    var x = START[0] + (IMPACT[0] - START[0]) * t;
    var y = t < 0.62 ? START[1] + (146 - START[1]) * Math.pow(t / 0.62, 2)
                     : 146 - 22 * Math.sin(Math.PI * (t - 0.62) / 0.38 * 0.5) ;
    return [x, y];
  }

  function launchSix() {
    state = 'six'; setBat(55);
    var s0 = performance.now(), DUR = 1100;
    (function fly(now) {
      var p = Math.min((now - s0) / DUR, 1);
      var x = IMPACT[0] + 230 * p, y = IMPACT[1] - 330 * p + 260 * p * p;
      setBall(x, y, 6 - 2.5 * p);
      if (p < 1) raf = requestAnimationFrame(fly);
    })(s0);
    six.classList.add('show');
    sixes++; count.textContent = sixes; sb.textContent = sixes;
    svg.classList.add('cheer'); burst();
    say('Six! Now say hello: my email and LinkedIn are just above.');
    state = 'done';
  }
  function missed(text) {
    state = 'done';
    say(text + ' Bowl again.');
  }

  function bowl() {
    if (state === 'flight') return;
    reset();
    state = 'flight';
    say('Here it comes…');
    if (reduce) { setBall(IMPACT[0], IMPACT[1]); say('Ball is at the bat. Press Swing.'); return; }
    t0 = performance.now();
    (function frame(now) {
      if (state !== 'flight') return;
      var t = (now - t0) / FLIGHT;
      if (t < 1) {
        var b = ballAt(Math.max(t, 0)); setBall(b[0], b[1]);
        raf = requestAnimationFrame(frame);
      } else if (now - (t0 + FLIGHT) <= WINDOW) {      // ball is at the bat: a late swing still counts
        setBall(IMPACT[0], IMPACT[1]);
        raf = requestAnimationFrame(frame);
      } else {                                         // it carries on to the stumps
        var s0 = now;
        (function through(n) {
          var p = Math.min((n - s0) / 260, 1);
          setBall(IMPACT[0] - 70 * p, IMPACT[1] + 16 * p);
          if (p < 1) raf = requestAnimationFrame(through);
          else missed(swungAt === null ? 'Bowled.' : (swungAt < t0 + FLIGHT ? 'Too early.' : 'Too late.'));
        })(now);
      }
    })(t0);
  }

  function swing() {
    if (state === 'idle' || state === 'done') { bowl(); return; }
    if (state !== 'flight' || swungAt !== null) return;
    if (reduce) { setBat(55); launchSix(); return; }
    swungAt = performance.now();
    var off = swungAt - (t0 + FLIGHT);                 // negative = early, positive = late
    if (Math.abs(off) <= WINDOW) { cancelAnimationFrame(raf); setBall(IMPACT[0], IMPACT[1]); launchSix(); return; }
    setBat(55);
    setTimeout(function () { if (state === 'flight') setBat(-20); }, 320);
  }

  bowlBtn.addEventListener('click', bowl);
  swingBtn.addEventListener('click', swing);

  // Swipe: a quick sideways drag over the scene. A tap works too.
  // touch-action: pan-y (in CSS) keeps vertical page scrolling untouched.
  var downX = 0, swiped = false;
  svg.addEventListener('pointerdown', function (e) { downX = e.clientX; swiped = false; });
  svg.addEventListener('pointermove', function (e) {
    if (!swiped && Math.abs(e.clientX - downX) > 28) { swiped = true; swing(); }
  });
  svg.addEventListener('pointerup', function () { if (!swiped) swing(); });
})();
