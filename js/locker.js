/* About page: tap a locker object to open it in a dialog. Without JavaScript
   the one-line description is simply visible under each object. */
(function () {
  'use strict';
  var list = document.getElementById('locker');
  var dlg = document.getElementById('locker-dialog');
  if (!list || !dlg) return;

  list.classList.add('js');
  document.getElementById('locker-hint').hidden = false;
  var art = document.getElementById('dlg-art');
  var title = document.getElementById('dlg-title');
  var line = document.getElementById('dlg-line');

  function open(btn) {
    art.textContent = '';
    art.appendChild(btn.querySelector('svg').cloneNode(true));
    title.textContent = btn.querySelector('.obj-name').textContent;
    line.textContent = btn.parentNode.querySelector('.obj-line').textContent;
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
