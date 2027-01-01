
/* Unduhan: popup progres 1-100% yang tidak bisa ditutup; progres juga dikirim ke aplikasi untuk notifikasi saat pengguna keluar. */
(function () {
  'use strict';
  var el = document.getElementById('eg-dl'), fill = document.getElementById('dl-fill'), pct = document.getElementById('dl-pct'),
      ttl = document.getElementById('dl-ttl'), sub = document.getElementById('dl-sub');
  var DL = { busy: false, gotBlob: false, shown: 0, target: 0, iv: 0, last: 0, t0: 0, saved: null, fail: false, wd: 0 };
  var CH = 600000; // kelipatan 4 supaya tiap potongan base64 bisa didekode sendiri
  var _alert = window.alert;

  function B() { return window.EGAndroid || null; }
  function setBar(v) { fill.style.width = v + '%'; pct.textContent = v + '%'; }
  function bump(v) { if (v > DL.target) DL.target = v; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function nat(fn, a) { try { var b = B(); if (b && b[fn]) return b[fn](a); } catch (_) {} }

  function begin() {
    if (DL.busy) return;
    DL.busy = true; DL.gotBlob = false; DL.shown = 0; DL.target = 2; DL.saved = null; DL.fail = false;
    DL.t0 = Date.now(); DL.last = DL.t0;
    ttl.textContent = 'Mengunduh gambar'; sub.textContent = 'Mohon tunggu, jangan tutup aplikasi sampai selesai.';
    setBar(1); el.hidden = false;
    nat('dlStart');
    DL.iv = setInterval(tick, 18);
    DL.wd = setTimeout(function () { if (DL.busy && !DL.gotBlob) abort('Gagal membuat gambar. Coba lagi.'); }, 30000);
  }
  function hide() { clearInterval(DL.iv); clearTimeout(DL.wd); el.hidden = true; DL.busy = false; }
  function abort(msg) {
    var wasBusy = DL.busy; hide(); nat('dlAbort');
    if (msg && wasBusy) _alert.call(window, msg);
  }
  function finish() {
    clearInterval(DL.iv);
    if (DL.fail) { ttl.textContent = 'Gagal menyimpan'; sub.textContent = 'File tidak bisa disimpan. Coba lagi.'; }
    else { ttl.textContent = 'Selesai'; sub.textContent = 'Tersimpan di folder Download.'; }
    setTimeout(hide, DL.fail ? 1600 : 1000);
  }
  function tick() {
    var now = Date.now(), dt = now - DL.last; DL.last = now;
    if (!DL.gotBlob) { var creep = Math.min(40, Math.floor((now - DL.t0) / 70)); if (creep > DL.target) DL.target = creep; }
    if (DL.shown < DL.target) {
      DL.shown = Math.min(DL.target, DL.shown + Math.max(1, Math.floor(dt / 18)));
      setBar(DL.shown); nat('dlProgress', DL.shown);
    }
    if (DL.shown >= 100 && DL.saved !== null) finish();
  }
  function toB64(blob) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onloadend = function () { var d = String(r.result || ''); ok(d.substring(d.indexOf(',') + 1)); };
      r.onerror = no; r.readAsDataURL(blob);
    });
  }
  function browserSave(blob, name) {
    var u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; a.setAttribute('data-eg-skip', '1'); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000); return name;
  }

  async function process(blob, name) {
    DL.gotBlob = true; clearTimeout(DL.wd); bump(45);
    try {
      bump(58);
      var res = '';
      if (B() && B().dlFinish) {
        var b64 = await toB64(blob); bump(62);
        var n = Math.max(1, Math.ceil(b64.length / CH));
        for (var i = 0; i < n; i++) {
          B().dlChunk(b64.substr(i * CH, CH));
          bump(62 + Math.round(28 * (i + 1) / n));
          if (!document.hidden) await sleep(0);
        }
        bump(94);
        res = B().dlFinish(blob.type || 'image/png', name) || '';
      } else {
        await sleep(300); bump(90); res = browserSave(blob, name);
      }
      DL.saved = res; DL.fail = !res; bump(100);
    } catch (e) { DL.saved = ''; DL.fail = true; bump(100); }
  }

  // Tombol "Unduh PNG" ditekan: tampilkan popup (alert validasi dari tool akan menutupnya lagi)
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#ejb-dl') : null;
    if (!b) return;
    if (DL.busy) { e.stopPropagation(); e.preventDefault(); return; }
    begin();
  }, true);

  // Hasil PNG dari tool (berupa tautan blob) ditangkap di sini, ditambah teks bebas bila ada
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (!a || a.getAttribute('data-eg-skip')) return;
    var href = a.href || ''; if (href.indexOf('blob:') !== 0) return;
    e.preventDefault(); e.stopPropagation();
    if (!DL.busy) begin();
    var name = (a.getAttribute('download') || '').replace(/[^A-Za-z0-9._-]/g, '_') || ('InuuTyzDev-Studio-' + Date.now() + '.png');
    var x = new XMLHttpRequest(); x.open('GET', href, true); x.responseType = 'blob';
    x.onload = function () { process(x.response, name); };
    x.onerror = function () { abort('Gagal membuat gambar. Coba lagi.'); };
    x.send();
  }, true);

  window.alert = function () {
    if (DL.busy && !DL.gotBlob) { hide(); nat('dlAbort'); }
    return _alert.apply(window, arguments);
  };
})();

