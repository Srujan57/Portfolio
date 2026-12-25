/* About page: tap a row in "Beyond the code" to see its illustration larger in a dialog.
   The title and line are always visible in the list itself, so this is only a bonus. */
(function () {
  'use strict';
  var list = document.getElementById('locker');
  var dlg = document.getElementById('locker-dialog');
  if (!list || !dlg) return;

  list.classList.add('js');
  var art = document.getElementById('dlg-art');
  var title = document.getElementById('dlg-title');
  var line = document.getElementById('dlg-line');

  function open(btn) {
    art.textContent = '';
    var src = btn.querySelector('img');
    var big = document.createElement('img');
    big.src = src.getAttribute('src'); big.alt = src.alt; big.width = 400; big.height = 400;
    art.appendChild(big);
    title.textContent = btn.querySelector('.obj-name').textContent;
    line.textContent = btn.querySelector('.obj-line').textContent;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function close() {
    if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  }
  list.addEventListener('click', function (e) {
    var b = e.target.closest('.obj');
    if (b) open(b);
  });
  document.getElementById('dlg-close').addEventListener('click', close);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); }); // tap outside
})();
