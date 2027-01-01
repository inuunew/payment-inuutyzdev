/* Teks bebas: geser 1 jari, cubit 2 jari untuk ukuran dan putar. */
(function () {
  'use strict';
  var cv = document.getElementById('ejb-cv'); if (!cv) return;
  var list = [], sel = null, g = null;
  var ov = document.createElement('canvas'); ov.id = 'tb-ov';
  cv.parentNode.style.position = 'relative'; cv.parentNode.insertBefore(ov, cv.nextSibling);
  var p = document.createElement('div'); p.id = 'tb';
  p.innerHTML = '<button id="tb-add">+ Tambah teks</button><div id="tb-ed" hidden>' +
    '<textarea data-k="t" rows="2" aria-label="Isi teks"></textarea>' +
    '<label>Font<select data-k="f"><option>Archivo Black</option><option>Plus Jakarta Sans</option></select></label>' +
    '<label>Warna<input type="color" data-k="c"></label>' +
    '<label>Warna garis<input type="color" data-k="sc"></label>' +
    '<label>Tebal garis<input type="range" data-k="sw" min="0" max="30"></label>' +
    '<label>Bayangan<input type="range" data-k="sh" min="0" max="40"></label>' +
    '<label>Ukuran<input type="range" data-k="s" min="20" max="400"></label>' +
    '<label>Putar<input type="range" data-k="r" min="-180" max="180"></label>' +
    '<button id="tb-del">Hapus teks</button></div>';
  cv.parentNode.insertBefore(p, document.getElementById('ejb-dl'));
  var ed = p.querySelector('#tb-ed'), fields = p.querySelectorAll('[data-k]');

  function paint(c, o) {
    var lines = o.t.split('\n'), lh = o.s * 1.15, w = 0;
    c.save(); c.translate(o.x, o.y); c.rotate(o.r * Math.PI / 180);
    c.font = '800 ' + o.s + 'px "' + o.f + '"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    lines.forEach(function (l, i) {
      var y = (i - (lines.length - 1) / 2) * lh;
      w = Math.max(w, c.measureText(l).width);
      c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = o.sh; c.shadowOffsetX = c.shadowOffsetY = o.sh / 2;
      if (o.sw) { c.lineWidth = o.sw * 2; c.strokeStyle = o.sc; c.strokeText(l, 0, y); c.shadowColor = 'transparent'; }
      c.fillStyle = o.c; c.fillText(l, 0, y);
    });
    c.restore();
    o.w = w; o.h = lines.length * lh;
  }
  function draw() {
    if (ov.width !== cv.width || ov.height !== cv.height) { ov.width = cv.width; ov.height = cv.height; }
    var c = ov.getContext('2d'); c.clearRect(0, 0, ov.width, ov.height);
    list.forEach(function (o) { paint(c, o); });
    if (sel) {
      c.save(); c.translate(sel.x, sel.y); c.rotate(sel.r * Math.PI / 180);
      c.strokeStyle = '#2f8cff'; c.lineWidth = 5; c.setLineDash([18, 12]);
      c.strokeRect(-sel.w / 2 - 20, -sel.h / 2 - 10, sel.w + 40, sel.h + 20); c.restore();
    }
  }
  function place() {
    ov.style.left = cv.offsetLeft + 'px'; ov.style.top = cv.offsetTop + 'px';
    ov.style.width = cv.offsetWidth + 'px'; ov.style.height = cv.offsetHeight + 'px';
    draw();
  }
  function select(o) {
    sel = o; ed.hidden = !o;
    if (o) fields.forEach(function (f) { f.value = o[f.dataset.k]; });
    draw();
  }
  function font(o) { document.fonts.load('800 40px "' + o.f + '"').then(draw, draw); }
  p.querySelector('#tb-add').onclick = function () {
    var o = { t: 'Teks baru', f: 'Archivo Black', c: '#ffffff', sc: '#000000', sw: 6, sh: 0, s: 100, r: 0, x: cv.width / 2, y: cv.height / 2, w: 0, h: 0 };
    list.push(o); select(o); font(o);
  };
  p.querySelector('#tb-del').onclick = function () { list.splice(list.indexOf(sel), 1); select(null); };
  p.addEventListener('input', function (e) {
    var k = e.target.dataset.k; e.stopPropagation(); if (!sel || !k) return;
    sel[k] = e.target.type === 'range' ? +e.target.value : e.target.value;
    if (k === 'f') font(sel); else draw();
  });

  function pt(t) {
    var b = ov.getBoundingClientRect();
    return { x: (t.clientX - b.left) * ov.width / b.width, y: (t.clientY - b.top) * ov.height / b.height };
  }
  function hit(a) {
    for (var i = list.length - 1; i >= 0; i--) {
      var o = list[i], r = -o.r * Math.PI / 180, dx = a.x - o.x, dy = a.y - o.y;
      if (Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) <= o.w / 2 + 40 && Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) <= o.h / 2 + 40) return o;
    }
    return null;
  }
  function start(e) {
    var a = pt(e.touches[0]);
    if (e.touches.length === 1) {
      var o = hit(a); select(o); g = o ? { x: a.x - o.x, y: a.y - o.y } : null;
    } else if (sel) {
      var b = pt(e.touches[1]);
      g = { two: true, d: Math.hypot(b.x - a.x, b.y - a.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x), s: sel.s, r: sel.r };
    }
    if (g) e.preventDefault();
  }
  ov.addEventListener('touchstart', start, { passive: false });
  ov.addEventListener('touchmove', function (e) {
    if (!g || !sel) return; e.preventDefault();
    var a = pt(e.touches[0]);
    if (g.two && e.touches.length > 1) {
      var b = pt(e.touches[1]);
      sel.s = Math.round(Math.min(400, Math.max(20, g.s * Math.hypot(b.x - a.x, b.y - a.y) / g.d)));
      var r = g.r + (Math.atan2(b.y - a.y, b.x - a.x) - g.a) * 180 / Math.PI;
      sel.r = Math.round(((r + 540) % 360) - 180);
    } else if (!g.two) { sel.x = a.x - g.x; sel.y = a.y - g.y; }
    draw();
  }, { passive: false });
  ov.addEventListener('touchend', function () { g = null; if (sel) select(sel); });

  new MutationObserver(place).observe(cv, { attributes: true, attributeFilter: ['width', 'height'] });
  if (window.ResizeObserver) { var ro = new ResizeObserver(place); ro.observe(cv); ro.observe(cv.parentNode); }
  place();

  window.teksBebas = { gabung: function (base) {
    if (!list.length) return base;
    var out = document.createElement('canvas'); out.width = base.width; out.height = base.height;
    var c = out.getContext('2d'); c.drawImage(base, 0, 0);
    list.forEach(function (o) { paint(c, o); });
    return out;
  } };
})();
