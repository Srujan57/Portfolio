/* Projects page: "Trace the data flow" animations for TransferIQ and IRIS.
   Each runs only when you press its button, takes a few seconds, then stops. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function arrowhead(r) {
    var L = r.getTotalLength(), e = r.getPointAtLength(L), b = r.getPointAtLength(Math.max(L - 3, 0));
    var a = Math.atan2(e.y - b.y, e.x - b.x) * 180 / Math.PI;
    var t = document.createElementNS(NS, 'path');
    t.setAttribute('class', 'tip');
    t.setAttribute('d', 'M-8 -4.5L1 0L-8 4.5Z');
    t.setAttribute('transform', 'translate(' + e.x.toFixed(1) + ' ' + e.y.toFixed(1) + ') rotate(' + a.toFixed(1) + ')');
    r.parentNode.insertBefore(t, r.nextSibling);
  }

  function setup(card) {
    var svg = card.querySelector('svg');
    var btn = card.querySelector('.run');
    var routes = Array.prototype.slice.call(svg.querySelectorAll('.r'));
    var nodes = Array.prototype.slice.call(svg.querySelectorAll('.pn'));
    var dot = svg.querySelector('.dot');
    var busy = false;
    routes.forEach(arrowhead);
    btn.hidden = false;

    function reset() {
      svg.classList.remove('done');
      nodes.forEach(function (n) { n.classList.remove('on'); });
      routes.forEach(function (r) { r.style.strokeDasharray = ''; r.style.strokeDashoffset = ''; r.classList.remove('lit'); });
      dot.setAttribute('cx', -20); dot.setAttribute('cy', -20);
    }
    function finishAll() {
      nodes.forEach(function (n) { n.classList.add('on'); });
      routes.forEach(function (r) { r.classList.add('lit'); });
      svg.classList.add('done');
      busy = false;
      btn.textContent = 'Trace again';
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
        var r = routes[i++], len = r.getTotalLength(), t0 = performance.now(), DUR = 560;
        r.style.strokeDasharray = len + ' ' + len;
        r.style.strokeDashoffset = len;
        r.classList.add('lit');
        (function frame(now) {
          var t = Math.min((now - t0) / DUR, 1);
          r.style.strokeDashoffset = len * (1 - t);
          var p = r.getPointAtLength(len * t);
          dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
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
  Array.prototype.forEach.call(document.querySelectorAll('[data-flow]'), setup);

  // CASCADE on this page uses the shared network (cascade.js)
  var cs = document.getElementById('work-cascade');
  if (cs && window.mountCascade) {
    window.mountCascade({
      svg: cs, note: document.getElementById('cascade-note'),
      run: document.querySelector('#work-cascade-card .run'), next: document.getElementById('cascade-next')
    });
  }
})();
