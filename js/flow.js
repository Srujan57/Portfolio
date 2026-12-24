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
    var token = 0, note = card.querySelector('.note'), started = false;
    routes.forEach(arrowhead);
    btn.hidden = false;

    function reset() {
      svg.classList.remove('done');
      nodes.forEach(function (n) { n.classList.remove('on'); });
      routes.forEach(function (r) { r.style.strokeDasharray = ''; r.style.strokeDashoffset = ''; r.classList.remove('lit'); if (r.nextSibling && r.nextSibling.classList) r.nextSibling.classList.remove('show'); });
      dot.setAttribute('cx', -20); dot.setAttribute('cy', -20);
    }
    function finishAll() {
      nodes.forEach(function (n) { n.classList.add('on'); });
      routes.forEach(function (r) { r.classList.add('lit'); if (r.nextSibling && r.nextSibling.classList) r.nextSibling.classList.add('show'); });
      svg.classList.add('done');
      btn.textContent = 'Replay';
    }
    function play() { // pressing it again mid-walkthrough simply restarts it
      var my = ++token;
      started = true;
      reset();
      btn.textContent = 'Replay';
      if (reduce) { if (note) note.textContent = routes[routes.length - 1].dataset.say || ''; finishAll(); return; }
      nodes.forEach(function (n) { if (!n.id) n.classList.add('on'); }); // the inputs
      var i = 0;
      (function next() {
        if (my !== token) return;
        if (i >= routes.length) { finishAll(); return; }
        var r = routes[i++]; if (note && r.dataset.say) note.textContent = r.dataset.say;
        var len = r.getTotalLength(), t0 = performance.now(), DUR = 900;
        r.style.strokeDasharray = len + ' ' + len;
        r.style.strokeDashoffset = len;
        r.classList.add('lit');
        (function frame(now) {
          if (my !== token) return;
          var t = Math.min((now - t0) / DUR, 1);
          r.style.strokeDashoffset = len * (1 - t);
          var p = r.getPointAtLength(len * t);
          dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
          if (t < 1) requestAnimationFrame(frame);
          else {
            var target = document.getElementById(r.dataset.to);
            if (target) target.classList.add('on');
            if (r.nextSibling && r.nextSibling.classList) r.nextSibling.classList.add('show'); // arrowhead lands with the dot
            setTimeout(next, 800); // a beat to read the caption
          }
        })(t0);
      })();
    }
    btn.addEventListener('click', play);
    if ('IntersectionObserver' in window) { // plays itself once when it comes into view
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting && !started) { io.disconnect(); setTimeout(play, 400); }
      }, { threshold: 0.6 });
      io.observe(svg);
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-flow]'), setup);

  // CASCADE on this page uses the shared network (cascade.js)
  var cs = document.getElementById('work-cascade');
  if (cs && window.mountCascade) {
    window.mountCascade({
      svg: cs, note: document.getElementById('cascade-note'), chips: document.getElementById('cascade-chips'),
      rank: document.getElementById('cascade-rank'), auto: true
    });
  }
})();
