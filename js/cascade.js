/* CASCADE shock network, drawn from the saved model outputs in data/cascade.json.
   One asset is hit, and the three assets the model says feel it most light up.
   Choosing a shock plays it (and one plays by itself when it first scrolls into view), then it stops.
   Nothing here is a live prediction. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NAMES = { SPY: 'Stocks', EEM: 'Emerging mkts', HYG: 'Junk bonds', LQD: 'Corp. bonds', TLT: 'Treasuries', GLD: 'Gold', USO: 'Oil', DXY: 'Dollar', ETH: 'Ether', BTC: 'Bitcoin' };
  var dataPromise = null;

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function load() {
    if (!dataPromise) dataPromise = fetch('data/cascade.json').then(function (r) { return r.json(); });
    return dataPromise;
  }

  window.mountCascade = function (o) {
    var svg = o.svg, note = o.note, chipsBox = o.chips, rank = o.rank;
    if (!svg) return;
    var vb = svg.viewBox.baseVal, W = vb.width, H = vb.height;
    var CX = W / 2, CY = H / 2, RX = W * 0.37, RY = H * 0.31;
    var base = Math.max(6, W / 36), big = base * 1.8;

    load().then(function (data) {
      var assets = data.assets.slice(), current = 0, busy = false, raf = 0, started = false;
      var gLines = el('g', {}, svg), gRings = el('g', {}, svg), gNodes = el('g', {}, svg);
      var nodeEl = {}, pos = {}, lineEl = {}, chips = [];

      function pct(x) { return (x < 0 ? '−' : '+') + Math.abs(x * 100).toFixed(1) + '%'; }
      function top3(e) {
        return Object.keys(e.spillover).filter(function (a) { return a !== e.source; })
          .sort(function (x, y) { return e.spillover[y] - e.spillover[x]; }).slice(0, 3);
      }
      function names(list) { return list.map(function (a) { return NAMES[a] || a; }).join(', '); }
      function size(e, a) { var m = Math.max.apply(null, top3(e).map(function (k) { return e.spillover[k]; })); return e.spillover[a] / m; }

      function fillRank(e, show) {
        if (!rank) return;
        rank.textContent = '';
        if (!show) return; // nothing to rank until it has run
        top3(e).forEach(function (a, i) {
          var li = document.createElement('li');
          var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = NAMES[a] || a;
          var bar = document.createElement('span'); bar.className = 'meter';
          var fill = document.createElement('i'); fill.style.width = show ? Math.round(size(e, a) * 100) + '%' : '0%';
          var pc = document.createElement('span'); pc.className = 'pct'; pc.textContent = Math.round(size(e, a) * 100) + '%';
          bar.appendChild(fill); li.appendChild(nm); li.appendChild(bar); li.appendChild(pc); rank.appendChild(li);
        });
        rank.dataset.shown = show ? '1' : '';
      }
      function select(i) {
        cancelAnimationFrame(raf); busy = false; current = i;
        var e = data.events[i];
        var others = assets.filter(function (a) { return a !== e.source; });
        pos[e.source] = { x: CX, y: CY };
        others.forEach(function (a, k) {
          var ang = -Math.PI / 2 + (k / others.length) * 2 * Math.PI;
          pos[a] = { x: CX + RX * Math.cos(ang), y: CY + RY * Math.sin(ang) };
        });
        gLines.textContent = ''; gRings.textContent = ''; gNodes.textContent = ''; lineEl = {}; nodeEl = {};
        assets.forEach(function (a) {
          var src = a === e.source;
          var g = el('g', { 'class': 'cn' + (src ? ' src' : '') }, gNodes);
          el('circle', { cx: pos[a].x, cy: pos[a].y, r: src ? big : base }, g);
          var up = pos[a].y < CY;
          var t = el('text', { x: pos[a].x, y: pos[a].y + (src ? big + 16 : (up ? -(base + big * 0.5 + 6) : base + big * 0.5 + 14)), 'class': 'lbl' }, g);
          t.textContent = NAMES[a] || a;
          nodeEl[a] = g;
        });
        top3(e).forEach(function (a) {
          lineEl[a] = el('line', { x1: pos[e.source].x, y1: pos[e.source].y, x2: pos[a].x, y2: pos[a].y, 'class': 'cl' }, gLines);
        });
        chips.forEach(function (c, k) { c.setAttribute('aria-pressed', String(k === i)); });
        note.textContent = e.name + ' (' + e.date + '): a shock of ' + pct(e.shock) + ' hits ' + (NAMES[e.source] || e.source) + '.';
        fillRank(e, false);
      }
      function finish(e) {
        var t3 = top3(e);
        t3.forEach(function (a) {
          nodeEl[a].classList.add('on'); nodeEl[a].querySelector('circle').setAttribute('r', (base * 1.15 + base * 0.9 * size(e, a)).toFixed(1));
          lineEl[a].classList.add('lit'); lineEl[a].style.strokeDasharray = ''; lineEl[a].style.strokeDashoffset = '';
        });
        nodeEl[e.source].classList.add('on');
        note.textContent = e.name + ': the model says the biggest knock-on effects land on ' + names(t3) + '.';
        fillRank(e, true);
        busy = false;
      }
      function run() {
        if (busy) return;
        select(current);
        var e = data.events[current];
        if (reduce) { finish(e); return; }
        busy = true;
        var t3 = top3(e), t0 = performance.now(), RING = 1200, STEP = 700, last = 500 + t3.length * STEP + RING, rings = [];
        rings.push({ a: e.source, delay: 0, maxR: base * 2.2, r0: big, node: el('circle', { cx: CX, cy: CY, r: big, 'class': 'ring' }, gRings) });
        t3.forEach(function (a, i) {
          rings.push({ a: a, delay: 500 + i * STEP, maxR: base * (1 + 1.6 * size(e, a)), r0: base, node: el('circle', { cx: pos[a].x, cy: pos[a].y, r: base, 'class': 'ring' }, gRings) });
          var ed = lineEl[a], len = ed.getTotalLength(); ed.style.strokeDasharray = len + ' ' + len; ed.style.strokeDashoffset = len;
        });
        nodeEl[e.source].classList.add('on');
        (function frame(now) {
          var t = now - t0;
          rings.forEach(function (r) {
            var p = Math.min(Math.max((t - r.delay) / RING, 0), 1);
            if (p <= 0) { r.node.setAttribute('opacity', 0); return; }
            r.node.setAttribute('r', (r.r0 + r.maxR * p).toFixed(1));
            r.node.setAttribute('opacity', (0.85 * (1 - p)).toFixed(2));
            if (r.a !== e.source) {
              var ed = lineEl[r.a];
              ed.classList.add('lit');
              ed.style.strokeDashoffset = ed.getTotalLength() * (1 - Math.min(p * 2.5, 1));
              if (p > 0.35) nodeEl[r.a].classList.add('on');
            }
          });
          if (t < last) raf = requestAnimationFrame(frame); else { gRings.textContent = ''; finish(e); }
        })(t0);
      }

      if (chipsBox) {
        data.events.forEach(function (e, i) {
          var b = document.createElement('button');
          b.type = 'button'; b.textContent = e.name; b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () { current = i; started = true; busy = false; run(); }); // choosing a shock always plays it, even mid-animation // choosing a shock plays it
          chipsBox.appendChild(b); chips.push(b);
        });
        chipsBox.hidden = false;
      }
      select(0);

      // Once, when it first scrolls into view, so the visual is alive without being asked.
      if (o.auto && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (en) {
          if (en[0].isIntersecting && !started) { started = true; setTimeout(run, 350); io.disconnect(); }
        }, { threshold: 0.45 });
        io.observe(svg);
      }
    }).catch(function () {
      note.textContent = 'The saved CASCADE results could not be loaded.';
    });
  };
})();
