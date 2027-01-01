/* Simpan file: WebView tidak bisa mengunduh blob, jadi dikirim ke Android. */
(function () {
  var proto = HTMLAnchorElement.prototype, dispatch = proto.dispatchEvent, click = proto.click;
  function take(a) {
    if (!a.download || !/^(blob|data):/.test(a.href)) return false;
    var name = a.download;
    fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) {
      var f = new FileReader();
      f.onload = function () { AndroidSave.save(name, b.type || 'application/octet-stream', f.result.split(',')[1] || ''); };
      f.readAsDataURL(b);
    });
    return true;
  }
  proto.dispatchEvent = function (e) { return e.type === 'click' && take(this) ? true : dispatch.call(this, e); };
  proto.click = function () { if (!take(this)) click.call(this); };
})();

/* Tampilan HP untuk npaint */
window.addEventListener('load', function () {
  var s = document.createElement('style');
  s.textContent = '#jb-btn{position:fixed;right:8px;bottom:40px;z-index:4;padding:10px 14px;border:0;border-radius:20px;background:#1d4ed8;color:#fff}';
  document.head.appendChild(s);
  var b = document.createElement('button');
  b.id = 'jb-btn'; b.textContent = 'Template JB';
  b.onclick = function () { AndroidSave.openJb(); };
  document.body.appendChild(b);
});

/* Font JB, stiker, proyek, dan gambar kiriman dari Template JB */
window.addEventListener('load', function () {
  var base = '../www/jb/fonts/';
  window.NP_FONTS = {};
  fetch(base + 'fonts.json').then(function (r) { return r.json(); }).then(function (list) {
    list.forEach(function (f) {
      var face = new FontFace(f.n, 'url(' + base + f.f + '.woff2)');
      document.fonts.add(face); NP_FONTS[f.n] = face; AppConfig.FONTS.push(f.n);
    });
  }).catch(function () {});

  function insert(url, name, scale) {
    var im = new Image();
    im.onload = function () {
      var w = im.width, h = im.height;
      if (scale) { var k = Math.min(1, AppConfig.WIDTH * scale / w); w = Math.round(w * k); h = Math.round(h * k); }
      Layers.insert({ type: 'image', name: name, data: url, width: w, height: h, width_original: im.width, height_original: im.height,
        x: scale ? Math.round((AppConfig.WIDTH - w) / 2) : 0, y: scale ? Math.round((AppConfig.HEIGHT - h) / 2) : 0 }, !scale);
    };
    im.src = url;
  }
  window.npFit = function () { setTimeout(function () { var z = document.getElementById('zoom_fit'); if (z) z.click(); }, 300); };
  window.npIncoming = function () {
    var d = window.NP && NP.takeIncoming();
    if (d) { insert('data:image/png;base64,' + d, 'Gambar JB'); setTimeout(npFit, 500); }
  };
  setTimeout(npIncoming, 500);

  var blur = '<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>';
  var stickers = [
    ['Bayangan lantai', '<ellipse cx="200" cy="200" rx="150" ry="30" filter="url(#b)" opacity=".6"/>'],
    ['Bayangan kotak', '<rect x="70" y="70" width="260" height="260" rx="20" filter="url(#b)" opacity=".55"/>'],
    ['Cahaya', '<circle cx="200" cy="200" r="110" fill="#fff" filter="url(#b)" opacity=".9"/>'],
    ['Kilau', '<path fill="#ffd54a" d="M200 40Q220 180 360 200Q220 220 200 360Q180 220 40 200Q180 180 200 40Z"/>'],
    ['Ledakan', '<path fill="#ff3d3d" d="M200 30l35 70 75-25-25 75 75 40-75 35 25 80-75-28-35 75-35-75-75 28 25-80-75-35 75-40-25-75 75 25Z"/>'],
    ['Pita', '<path fill="#e11d48" d="M20 150h360l-40 50 40 50H20l40-50Z"/>'],
    ['Lencana', '<circle cx="200" cy="200" r="150" fill="#1d4ed8"/><circle cx="200" cy="200" r="125" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="20 12"/><path d="M130 205l50 50 95-105" fill="none" stroke="#fff" stroke-width="32"/>'],
    ['Panah', '<path fill="#facc15" stroke="#111" stroke-width="10" d="M30 165h220V90l130 110-130 110v-75H30Z"/>'],
    ['Selotip', '<path fill="#f5e6a8" opacity=".8" d="M40 160l320-20-10 30 10 25-10 30 10 20-320 20 10-30-10-25 10-25Z"/>'],
    ['Balon kata', '<path fill="#fff" stroke="#111" stroke-width="10" d="M40 80h320v190H180l-80 70 15-70H40Z"/>']
  ];
  function sticker(s) {
    var im = new Image();
    im.onload = function () { var c = document.createElement('canvas'); c.width = c.height = 400; c.getContext('2d').drawImage(im, 0, 0); insert(c.toDataURL(), s[0], 0.5); };
    im.src = svg(s);
  }
  function svg(s) { return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">' + blur + s[1] + '</svg>'); }

  var sheet = document.createElement('div'); sheet.id = 'np-sheet'; sheet.hidden = true; document.body.appendChild(sheet);
  function btn(parent, text, fn) { var b = document.createElement('button'); b.textContent = text; b.onclick = fn; parent.appendChild(b); return b; }
  function open(title) { sheet.hidden = false; sheet.innerHTML = ''; btn(sheet, 'Tutup', function () { sheet.hidden = true; }); var h = document.createElement('b'); h.textContent = title; sheet.appendChild(h); }
  function snapshot() {
    var c = document.createElement('canvas'); c.width = AppConfig.WIDTH; c.height = AppConfig.HEIGHT;
    Layers.convert_layers_to_canvas(c.getContext('2d'));
    return c.toDataURL('image/png').split(',')[1];
  }
  function projects() {
    open('Proyek nlab');
    btn(sheet, 'Simpan proyek ini', function () {
      var name = prompt('Nama proyek', 'proyek-' + Date.now());
      if (name && NP.save(name, FileSave.export_as_json(), snapshot())) projects();
    });
    JSON.parse(NP.list()).forEach(function (n) {
      var row = document.createElement('div'), img = new Image(), label = document.createElement('span');
      img.src = 'data:image/png;base64,' + NP.png(n); label.textContent = n; row.append(img, label); sheet.appendChild(row);
      btn(row, 'Buka', function () {
        var j = NP.json(n); sheet.hidden = true;
        if (j) FileOpen.load_json(j); else insert(img.src, n);
      });
      btn(row, 'Unduh', function () { AndroidSave.save(n + '.png', 'image/png', NP.png(n)); });
      btn(row, 'Hapus', function () { if (confirm('Hapus proyek ' + n + '?')) { NP.delete(n); projects(); } });
    });
  }
  var bar = document.createElement('div'); bar.id = 'np-bar'; document.body.appendChild(bar);
  btn(bar, 'Proyek', projects);
  btn(bar, 'Stiker', function () { open('Stiker'); stickers.forEach(function (s) {
    var b = btn(sheet, '', function () { sheet.hidden = true; sticker(s); }), im = new Image(), label = document.createElement('small');
    b.className = 'np-st'; im.src = svg(s); label.textContent = s[0]; b.append(im, label); }); });
  bar.appendChild(document.getElementById('jb-btn'));

  var st = document.createElement('style');
  st.textContent = '#np-bar{position:fixed;right:8px;bottom:40px;z-index:4;display:flex;gap:6px}' +
    '#np-bar button,#jb-btn{position:static;padding:10px 14px;border:0;border-radius:20px;background:#1d4ed8;color:#fff}' +
    '#np-sheet{position:fixed;inset:35% 0 0;z-index:1000;overflow:auto;background:#22252b;color:#fff;padding:10px;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start}' +
    '#np-sheet[hidden]{display:none}#np-sheet>b,#np-sheet>div{width:100%}#np-sheet>div{display:flex;gap:6px;align-items:center}' +
    '#np-sheet img{width:48px;height:48px;object-fit:contain;background:#fff}#np-sheet span{flex:1;overflow:hidden}' +
    '#np-sheet .np-st{width:30%;display:flex;flex-direction:column;align-items:center;gap:4px}#np-sheet .np-st img{width:72px;height:72px;background:#aaa;border-radius:8px}' +
    '#np-sheet button{padding:10px;border:0;border-radius:8px;background:#3a3f4b;color:#fff}';
  document.head.appendChild(st);
});
