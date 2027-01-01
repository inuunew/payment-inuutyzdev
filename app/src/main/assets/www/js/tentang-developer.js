
/* Tombol info (i) di header -> halaman Tentang Developer. Tiap tombol langsung membuka tujuannya. */
(function () {
  'use strict';
  var dev = document.getElementById('eg-dev'), isOpen = false, pushed = false;
  function go(u) {
    /* tautan luar dinonaktifkan */
  }
  function openDev() {
    if (isOpen) return; isOpen = true; dev.hidden = false; dev.scrollTop = 0;
    try { history.pushState({ egd: 1 }, '', location.href); pushed = true; } catch (_) { pushed = false; }
  }
  function closeDev(fromPop) {
    if (!isOpen) return; isOpen = false; dev.hidden = true;
    if (!fromPop && pushed) { pushed = false; try { history.back(); } catch (_) {} } else pushed = false;
  }
  window.addEventListener('popstate', function () { if (isOpen) closeDev(true); });
  dev.addEventListener('click', function (e) {
    if (e.target.closest('.dv-back')) { closeDev(false); return; }
    var b = e.target.closest('[data-u]'); if (b) go(b.getAttribute('data-u'));
  });
  function addBtn() {
    var top = document.querySelector('.ejb-top');
    if (!top) { setTimeout(addBtn, 150); return; }
    if (top.querySelector('.eg-info')) return;
    var b = document.createElement('div'); b.className = 'eg-info'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Tentang Developer'); b.textContent = 'i';
    top.appendChild(b); b.addEventListener('click', openDev);
  }
  addBtn();
})();

