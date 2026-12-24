/* Home hero: mounts the CASCADE network (see cascade.js). */
(function () {
  'use strict';
  if (!window.mountCascade) return;
  window.mountCascade({
    svg: document.getElementById('hero-cascade'),
    note: document.getElementById('hero-note'),
    chips: document.getElementById('hero-chips'),
    auto: true
  });
})();
