/* Projects page: "Run play" animations.
   Each play only moves when you press its button, runs for a few seconds, then stops.
   The CASCADE ripple is drawn from the model's saved outputs in data/cascade.json. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  // Coach's-whiteboard details: sidelines, hash marks and an arrowhead at the end of every route.
  function decorate(svg) {
    var vb = svg.viewBox.baseVal, W = vb.width, H = vb.height, g = el('g', { 'class': 'turf' });
    el('rect', { x: 3, y: 3, width: W - 6, height: H - 6, rx: 4, 'class': 'sideline' }, g);
    for (var x = 16; x < W - 8; x += 16) el('path', { d: 'M' + x + ' ' + (H * 0.3).toFixed(0) + 'v5M' + x + ' ' + (H * 0.7).toFixed(0) + 'v5', 'class': 'hash' }, g);
    svg.insertBefore(g, svg.firstChild);
    Array.prototype.forEach.call(svg.querySelectorAll('path.r'), function (r) {
      var L = r.getTotalLength(), e = r.getPointAtLength(L), b = r.getPointAtLength(Math.max(L - 3, 0));
      var a = Math.atan2(e.y - b.y, e.x - b.x) * 180 / Math.PI;
      var t = el('path', { d: 'M-9 -5L1 0L-9 5Z', 'class': 'tip', transform: 'translate(' + e.x.toFixed(1) + ' ' + e.y.toFixed(1) + ') rotate(' + a.toFixed(1) + ')' });
      r.parentNode.insertBefore(t, r.nextSibling);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('svg.field'), decorate);

  // ── Route plays (TransferIQ) ────────────────────────────────────────────
  function setupRoute(card) {
    var svg = card.querySelector('svg');
    var btn = card.querySelector('.run');
    var routes = Array.prototype.slice.call(svg.querySelectorAll('.r'));
    var nodes = Array.prototype.slice.call(svg.querySelectorAll('.pn'));
    var ball = svg.querySelector('.ballpt');
    var busy = false;
    btn.hidden = false;

    function reset() {
      svg.classList.remove('done');
      nodes.forEach(function (n) { n.classList.remove('on'); });
      routes.forEach(function (r) { r.style.strokeDasharray = ''; r.style.strokeDashoffset = ''; r.classList.remove('lit'); });
      ball.setAttribute('cx', -20); ball.setAttribute('cy', -20);
    }
    function finishAll() {
      nodes.forEach(function (n) { n.classList.add('on'); });
      routes.forEach(function (r) { r.classList.add('lit'); });
      svg.classList.add('done');
      busy = false;
      btn.textContent = 'Run again';
    }
    btn.addEventListener('click', function () {
      if (busy) return;
      reset();
      if (reduce) { finishAll(); return; }
      busy = true;
      nodes.forEach(function (n) { if (!n.id) n.classList.add('on'); }); // the inputs
      var i = 0;
      (function next() {
        if (i >= routes.length) { finishAll(); return; }
        var r = routes[i++], len = r.getTotalLength(), t0 = performance.now(), DUR = 520;
        r.style.strokeDasharray = len + ' ' + len;
        r.style.strokeDashoffset = len;
        r.classList.add('lit');
        (function frame(now) {
          var t = Math.min((now - t0) / DUR, 1);
          r.style.strokeDashoffset = len * (1 - t);
          var p = r.getPointAtLength(len * t);
          ball.setAttribute('cx', p.x); ball.setAttribute('cy', p.y);
          if (t < 1) requestAnimationFrame(frame);
          else {
            var target = document.getElementById(r.dataset.to);
            if (target) target.classList.add('on');
            next();
          }
        })(t0);
      })();
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-play="route"]'), setupRoute);

  // ── CASCADE: one shock, three biggest ripples, from saved results ──────
  // Kept deliberately simple: the hit asset sits in the middle, the model's three biggest
  // spillovers light up with a line and a ripple, and everything else stays quiet.
  var card = document.getElementById('play-cascade');
  if (!card) return;
  var svg = document.getElementById('cascade-svg');
  var note = document.getElementById('cascade-note');
  var btn = card.querySelector('.run');
  var next = document.getElementById('cascade-next');
  var NAMES = { SPY: 'Stocks', EEM: 'Emerging mkts', HYG: 'Junk bonds', LQD: 'Corp. bonds', TLT: 'Treasuries', GLD: 'Gold', USO: 'Oil', DXY: 'Dollar', ETH: 'Ether', BTC: 'Bitcoin' };

  fetch('data/cascade.json').then(function (r) { return r.json(); }).then(function (data) {
    var assets = data.assets.slice(), current = 0, busy = false, raf = 0;
    var gLines = el('g', {}, svg), gRings = el('g', {}, svg), gNodes = el('g', {}, svg);
    var CX = 160, CY = 118, nodeEl = {}, pos = {}, lineEl = {};
    function pct(x) { return (x < 0 ? '−' : '+') + Math.abs(x * 100).toFixed(1) + '%'; }
    function top3(e) { return Object.keys(e.spillover).filter(function (a) { return a !== e.source; }).sort(function (x, y) { return e.spillover[y] - e.spillover[x]; }).slice(0, 3); }
    function names(list) { return list.map(function (a) { return NAMES[a] || a; }).join(', '); }

    function layout(e) { // source in the middle, the other nine around it
      var others = assets.filter(function (a) { return a !== e.source; });
      pos[e.source] = { x: CX, y: CY };
      others.forEach(function (a, i) {
        var ang = -Math.PI / 2 + (i / others.length) * 2 * Math.PI;
        pos[a] = { x: CX + 120 * Math.cos(ang), y: CY + 78 * Math.sin(ang) };
      });
    }
    function select(i) {
      cancelAnimationFrame(raf); busy = false; current = i;
      var e = data.events[i];
      layout(e);
      gLines.textContent = ''; gRings.textContent = ''; gNodes.textContent = ''; lineEl = {}; nodeEl = {};
      assets.forEach(function (a) {
        var g = el('g', { 'class': 'pn' + (a === e.source ? ' src' : '') }, gNodes);
        el('circle', { cx: pos[a].x, cy: pos[a].y, r: a === e.source ? 14 : 8 }, g);
        var dy = a === e.source ? 28 : (pos[a].y < CY ? -21 : 29);
        var t = el('text', { x: pos[a].x, y: pos[a].y + dy, 'class': 'lbl' }, g);
        t.textContent = NAMES[a] || a;
        nodeEl[a] = g;
      });
      top3(e).forEach(function (a) { lineEl[a] = el('line', { x1: pos[e.source].x, y1: pos[e.source].y, x2: pos[a].x, y2: pos[a].y, 'class': 'r' }, gLines); });
      note.textContent = e.name + ' (' + e.date + '): a shock of ' + pct(e.shock) + ' hits ' + (NAMES[e.source] || e.source) + '. Press Run play to see who feels it most.';
      btn.textContent = 'Run play';
    }
    function size(e, a) { var m = Math.max.apply(null, top3(e).map(function (k) { return e.spillover[k]; })); return e.spillover[a] / m; }
    function finish(e) {
      var t3 = top3(e);
      t3.forEach(function (a) {
        nodeEl[a].classList.add('on'); nodeEl[a].querySelector('circle').setAttribute('r', 9 + 7 * size(e, a));
        lineEl[a].classList.add('lit'); lineEl[a].style.strokeDasharray = ''; lineEl[a].style.strokeDashoffset = '';
      });
      nodeEl[e.source].classList.add('on');
      note.textContent = e.name + ': the model says the biggest ripples reach ' + names(t3) + '. Bigger circle = bigger spillover.';
      btn.textContent = 'Run again'; if (next) next.hidden = false; busy = false;
    }
    function run() {
      if (busy) return;
      select(current);
      var e = data.events[current];
      if (reduce) { finish(e); return; }
      busy = true;
      var t3 = top3(e), t0 = performance.now(), RING = 900, STEP = 420, last = 500 + t3.length * STEP + RING, rings = [];
      rings.push({ a: e.source, delay: 0, maxR: 26, node: el('circle', { cx: CX, cy: CY, r: 14, 'class': 'ring' }, gRings) });
      t3.forEach(function (a, i) {
        rings.push({ a: a, delay: 500 + i * STEP, maxR: 6 + 10 * size(e, a), node: el('circle', { cx: pos[a].x, cy: pos[a].y, r: 8, 'class': 'ring' }, gRings) });
        var ed = lineEl[a], len = ed.getTotalLength(); ed.style.strokeDasharray = len + ' ' + len; ed.style.strokeDashoffset = len;
      });
      nodeEl[e.source].classList.add('on');
      (function frame(now) {
        var t = now - t0;
        rings.forEach(function (r) {
          var p = Math.min(Math.max((t - r.delay) / RING, 0), 1);
          if (p <= 0) { r.node.setAttribute('opacity', 0); return; }
          r.node.setAttribute('r', (r.a === e.source ? 14 : 8) + r.maxR * p);
          r.node.setAttribute('opacity', (0.8 * (1 - p)).toFixed(2));
          if (r.a !== e.source) {
            lineEl[r.a].classList.add('lit');
            lineEl[r.a].style.strokeDashoffset = lineEl[r.a].getTotalLength() * (1 - Math.min(p * 2.5, 1));
            if (p > 0.35) nodeEl[r.a].classList.add('on');
          }
        });
        if (t < last) raf = requestAnimationFrame(frame); else { gRings.textContent = ''; finish(e); }
      })(t0);
    }

    btn.hidden = false; btn.addEventListener('click', run);
    if (next) {
      next.addEventListener('click', function () { if (busy) return; current = (current + 1) % data.events.length; run(); });
    }
    select(0);
  }).catch(function () {
    note.textContent = 'The saved CASCADE results could not be loaded.';
  });
})();
