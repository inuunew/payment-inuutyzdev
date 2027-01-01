
/* Pemilih font dengan preview (seperti CapCut/PixelLab) untuk fitur Custom font yang sudah ada:
   tiap nama font tampil dengan hurufnya sendiri, ada pencarian, dan preview template langsung berubah saat font dipilih. */
(function () {
  'use strict';
  var sheet, list, q, pvc, sel = null, isOpen = false, pushed = false, loaded = {}, io = null, built = false, cvObs = null, tmr = 0;
  function $(s) { return document.querySelector(s); }
  function loadFont(slug) {
    if (!loaded[slug]) loaded[slug] = new FontFace('EGP_' + slug, 'url(/jb/fonts/' + slug + '.woff2)').load().then(function (f) { document.fonts.add(f); return 1; }, function () { return 0; });
    return loaded[slug];
  }
  function fam(slug) { return '"EGP_' + slug + '",sans-serif'; }
  function curName(s) { var o = s.options[s.selectedIndex]; return o ? o.text : s.value; }

  /* tombol di form (menggantikan dropdown polos) */
  function refresh(s) {
    var b = s.parentNode.querySelector('.egf-btn'); if (!b) return;
    var nm = b.querySelector('.egf-cur'), t = curName(s), slug = s.value;
    if (nm.textContent !== t) nm.textContent = t;
    loadFont(slug).then(function (ok) { if (ok && s.value === slug) nm.style.fontFamily = fam(slug); });
  }
  function enhance(s) {
    if (s.parentNode.querySelector('.egf-btn')) { refresh(s); return; }
    s.style.display = 'none';
    var b = document.createElement('div'); b.className = 'egf-btn'; b.setAttribute('role', 'button');
    b.innerHTML = '<span class="egf-cur"></span><span class="egf-chev">\u25be</span>';
    s.parentNode.insertBefore(b, s);
    b.addEventListener('click', function () { openSheet(s); });
    refresh(s);
  }

  /* lembar pilihan font */
  function build() {
    if (built) return; built = true;
    sheet = document.createElement('div'); sheet.id = 'egf-sheet';
    sheet.innerHTML =
      '<div class="egf-bd"></div><div class="egf-sh">' +
      '<div class="egf-hd"><span>Pilih font</span><span class="egf-x" role="button">\u00d7</span></div>' +
      '<div class="egf-pv"><canvas id="egf-pv"></canvas></div>' +
      '<div class="egf-cap">Preview template. Isi nama store atau teks lain di form agar tulisannya tampil.</div>' +
      '<input class="egf-q" type="text" placeholder="Cari font..." autocomplete="off" autocapitalize="off">' +
      '<div class="egf-list"></div></div>';
    document.body.appendChild(sheet);
    list = sheet.querySelector('.egf-list'); q = sheet.querySelector('.egf-q'); pvc = sheet.querySelector('#egf-pv');
    sheet.querySelector('.egf-bd').addEventListener('click', function () { close(false); });
    sheet.querySelector('.egf-x').addEventListener('click', function () { close(false); });
    list.addEventListener('click', function (e) { var r = e.target.closest('.egf-row'); if (r) pick(r.getAttribute('data-f')); });
    q.addEventListener('input', function () {
      var k = q.value.trim().toLowerCase(), any = false;
      Array.prototype.forEach.call(list.querySelectorAll('.egf-row'), function (r) {
        var ok = !k || r.getAttribute('data-n').toLowerCase().indexOf(k) >= 0; r.style.display = ok ? '' : 'none'; if (ok) any = true;
      });
      var em = list.querySelector('.egf-empty'); if (em) em.style.display = any ? 'none' : '';
    });
    window.addEventListener('popstate', function () { if (isOpen) close(true); });
    var cv = $('#ejb-cv');
    if (cv) { cvObs = new MutationObserver(function () { if (isOpen) { updatePv(); clearTimeout(tmr); tmr = setTimeout(updatePv, 350); } }); cvObs.observe(cv, { attributes: true, attributeFilter: ['width', 'height'] }); }
    if (window.IntersectionObserver) {
      io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (!en.isIntersecting) return; var r = en.target; io.unobserve(r);
          var slug = r.getAttribute('data-f');
          loadFont(slug).then(function (ok) { var n = r.querySelector('.egf-n'); if (ok) n.style.fontFamily = fam(slug); r.classList.add('ready'); });
        });
      }, { root: list, rootMargin: '400px 0px' });
    }
  }
  function updatePv() {
    var cv = $('#ejb-cv'); if (!cv || !pvc || !cv.width) return;
    var W = Math.min(420, cv.width), H = Math.round(W * cv.height / cv.width);
    pvc.width = W; pvc.height = H;
    var c = pvc.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, W, H);
  }
  function mark(slug) {
    Array.prototype.forEach.call(list.querySelectorAll('.egf-row'), function (r) { r.classList.toggle('on', r.getAttribute('data-f') === slug); });
  }
  function fill(s) {
    list.innerHTML = ''; q.value = '';
    var opts = Array.prototype.slice.call(s.options), h = '';
    if (opts.length < 2) { list.innerHTML = '<div class="egf-empty" style="display:block">Memuat daftar font...</div>'; return; }
    opts.forEach(function (o) {
      var nm = o.text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      h += '<div class="egf-row" data-f="' + o.value + '" data-n="' + nm + '"><span class="egf-n">' + nm + '</span><span class="egf-ck"></span></div>';
    });
    list.innerHTML = h + '<div class="egf-empty" style="display:none">Font tidak ditemukan.</div>';
    Array.prototype.forEach.call(list.querySelectorAll('.egf-row'), function (r) {
      if (io) io.observe(r); else loadFont(r.getAttribute('data-f')).then(function () { r.classList.add('ready'); });
    });
  }
  function openSheet(s) {
    build(); sel = s; fill(s); mark(s.value);
    sheet.classList.add('on'); isOpen = true;
    try { history.pushState({ egf: 1 }, '', location.href); pushed = true; } catch (_) { pushed = false; }
    updatePv();
    var on = list.querySelector('.egf-row.on');
    if (on) setTimeout(function () { list.scrollTop = Math.max(0, on.offsetTop - list.clientHeight / 2 + on.offsetHeight / 2); }, 30);
  }
  function close(fromPop) {
    if (!isOpen) return; isOpen = false; sheet.classList.remove('on');
    if (!fromPop && pushed) { pushed = false; try { history.back(); } catch (_) {} } else pushed = false;
    if (sel) refresh(sel);
  }
  function pick(slug) {
    if (!sel) return;
    sel.value = slug;
    sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
    mark(slug); refresh(sel);
    clearTimeout(tmr); tmr = setTimeout(updatePv, 250); setTimeout(updatePv, 900);
  }

  /* pasang pada setiap select#ejb-cf yang muncul (form dirender ulang oleh tool) */
  function watch() {
    var root = $('#ejb-page');
    if (!root) { setTimeout(watch, 150); return; }
    function scan() { var s = document.getElementById('ejb-cf'); if (s) enhance(s); }
    new MutationObserver(scan).observe(root, { childList: true, subtree: true });
    scan();
  }
  setTimeout(watch, 0);
})();

