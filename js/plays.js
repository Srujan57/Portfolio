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

  // ── CASCADE: shock ripple from saved results ────────────────────────────
  var card = document.getElementById('play-cascade');
  if (!card) return;
  var svg = document.getElementById('cascade-svg');
  var picker = document.getElementById('cascade-events');
  var note = document.getElementById('cascade-note');
  var btn = card.querySelector('.run');
  var ORDER = ['SPY', 'EEM', 'HYG', 'LQD', 'TLT', 'GLD', 'USO', 'DXY', 'ETH', 'BTC'];

  fetch('data/cascade.json').then(function (r) { return r.json(); }).then(function (data) {
    var pos = {}, assets = ORDER.filter(function (a) { return data.assets.indexOf(a) > -1; });
    assets.forEach(function (a, i) {
      var ang = -Math.PI / 2 + (i / assets.length) * 2 * Math.PI;
      pos[a] = { x: 160 + 118 * Math.cos(ang), y: 120 + 80 * Math.sin(ang) };
    });
    var gEdges = el('g', { 'class': 'edges' }, svg);
    var gRings = el('g', { 'class': 'rings' }, svg);
    var gNodes = el('g', {}, svg);
    var nodeEl = {};
    assets.forEach(function (a) {
      var g = el('g', { 'class': 'pn' }, gNodes);
      el('circle', { cx: pos[a].x, cy: pos[a].y, r: 14 }, g);
      var t = el('text', { x: pos[a].x, y: pos[a].y + 3.5, 'class': 'in' }, g);
      t.textContent = a;
      nodeEl[a] = g;
    });

    var current = 0, busy = false, raf = 0, edgeEl = {};
    function pct(x) { return (x < 0 ? '−' : '+') + Math.abs(x * 100).toFixed(1) + '%'; }
    function describe(e) { return e.name + ' (' + e.date + '): a shock of ' + pct(e.shock) + ' hits ' + e.source + '.'; }

    function select(i) {
      cancelAnimationFrame(raf); busy = false;
      current = i;
      var e = data.events[i];
      Array.prototype.forEach.call(picker.querySelectorAll('button'), function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
      gEdges.textContent = ''; gRings.textContent = ''; edgeEl = {};
      assets.forEach(function (a) { nodeEl[a].classList.remove('on', 'src'); nodeEl[a].querySelector('circle').setAttribute('r', 14); });
      assets.forEach(function (a) {
        if (a === e.source) return;
        edgeEl[a] = el('line', { x1: pos[e.source].x, y1: pos[e.source].y, x2: pos[a].x, y2: pos[a].y, 'class': 'r' }, gEdges);
      });
      nodeEl[e.source].classList.add('src');
      note.textContent = describe(e) + ' Press Run play.';
      btn.textContent = 'Run play';
    }

    function finalSize(e, a) {
      var max = Math.max.apply(null, Object.keys(e.spillover).map(function (k) { return e.spillover[k]; }));
      return e.spillover[a] / max;
    }
    function finish(e) {
      assets.forEach(function (a) {
        if (a === e.source) return;
        nodeEl[a].classList.add('on');
        nodeEl[a].querySelector('circle').setAttribute('r', 14 + 6 * finalSize(e, a));
        edgeEl[a].classList.add('lit');
      });
      nodeEl[e.source].classList.add('on');
      var top = Object.keys(e.spillover).sort(function (x, y) { return e.spillover[y] - e.spillover[x]; }).slice(0, 3);
      note.textContent = describe(e) + ' Largest modelled spillover: ' + top.join(', ') + '.';
      btn.textContent = 'Run again';
      busy = false;
    }

    function run() {
      if (busy) return;
      select(current);
      var e = data.events[current];
      if (reduce) { finish(e); return; }
      busy = true;
      var targets = Object.keys(e.spillover).sort(function (x, y) { return e.spillover[y] - e.spillover[x]; });
      var t0 = performance.now(), RING = 900, STEP = 230, last = 400 + targets.length * STEP + RING;
      var rings = [];
      function ring(a, delay, maxR) {
        rings.push({ a: a, delay: delay, maxR: maxR, node: el('circle', { cx: pos[a].x, cy: pos[a].y, r: 14, 'class': 'ring' }, gRings) });
      }
      ring(e.source, 0, 30);
      targets.forEach(function (a, i) {
        ring(a, 400 + i * STEP, 8 + 22 * finalSize(e, a));
        var ed = edgeEl[a], len = ed.getTotalLength();
        ed.style.strokeDasharray = len + ' ' + len; ed.style.strokeDashoffset = len;
      });
      nodeEl[e.source].classList.add('on');
      (function frame(now) {
        var t = now - t0;
        rings.forEach(function (r) {
          var p = Math.min(Math.max((t - r.delay) / RING, 0), 1);
          if (p <= 0) { r.node.setAttribute('opacity', 0); return; }
          r.node.setAttribute('r', 14 + r.maxR * p);
          r.node.setAttribute('opacity', (0.8 * (1 - p)).toFixed(2));
          if (r.a !== e.source) {
            var ed = edgeEl[r.a];
            ed.classList.add('lit');
            ed.style.strokeDashoffset = ed.getTotalLength() * (1 - Math.min(p * 2.5, 1));
            if (p > 0.35) nodeEl[r.a].classList.add('on');
          }
        });
        if (t < last) raf = requestAnimationFrame(frame); else { gRings.textContent = ''; finish(e); }
      })(t0);
    }

    data.events.forEach(function (e, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = e.name; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { select(i); });
      picker.appendChild(b);
    });
    picker.hidden = false;
    btn.hidden = false;
    btn.addEventListener('click', run);
    select(0);
  }).catch(function () {
    note.textContent = 'The saved CASCADE results could not be loaded.';
  });
})();
