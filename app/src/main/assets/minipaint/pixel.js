/* Tampilan ala PixelLab di atas miniPaint */
window.addEventListener('load', function () { setTimeout(function () {
  var $ = function (s) { return document.querySelector(s); };
  function el(tag, parent, text, fn) { var e = document.createElement(tag); if (text) e.textContent = text; if (fn) e.onclick = fn; if (parent) parent.appendChild(e); return e; }
  var top = el('div', document.body); top.id = 'pl-top';
  var panel = el('div', document.body); panel.id = 'pl-panel';
  var tools = el('div', panel); tools.id = 'pl-tools';
  var tabs = el('div', panel); tabs.id = 'pl-tabs';
  var old = document.querySelectorAll('#np-bar button'); /* Proyek, Stiker, Template JB */

  function mod(name, fn) { if (window.GUI) GUI.modules[name][fn](); }
  function selectTool() { var t = document.getElementById('select'); if (t) t.click(); }
  function add(canvas, name, extra, at) {
    var photo = !extra && AppConfig.layers.length === 1 && !AppConfig.layers[0].type; /* foto pertama menentukan ukuran kanvas */
    if (photo) at = { x: 0, y: 0 };
    var k = photo ? 1 : Math.min(1, AppConfig.WIDTH * 0.9 / canvas.width, AppConfig.HEIGHT * 0.9 / canvas.height), w = Math.round(canvas.width * k), h = Math.round(canvas.height * k);
    Layers.insert(Object.assign({ type: 'image', name: name, data: canvas.toDataURL(), width: w, height: h, width_original: canvas.width, height_original: canvas.height,
      x: at ? at.x : Math.round((AppConfig.WIDTH - w) / 2), y: at ? at.y : Math.round((AppConfig.HEIGHT - h) / 2) }, extra), photo);
    selectTool();
  }

  /* ---------- Teks berefek ---------- */
  var base = { text: 'Teks', font: 'Arial', color: '#ffffff', color2: '#ffd400', grad: 0, stroke: 8, strokeColor: '#000000', shadow: 8, depth: 0, curve: 0, reflect: 0,
    q: [0, 0, 1, 0, 1, 1, 0, 1] };
  function flat(o) {
    var c = document.createElement('canvas'), x = c.getContext('2d'), size = 140, font = (o.bold === false ? '' : 'bold ') + size + 'px "' + o.font + '"';
    var text = o.text || ' '; x.font = font;
    var chars = Array.from(text), total = x.measureText(text).width, angle = o.curve * Math.PI / 180, pad = 80 + +o.depth + +o.stroke;
    var r = angle ? total / Math.abs(angle) : 0, rise = angle ? r * (1 - Math.cos(Math.min(Math.abs(angle), 2 * Math.PI) / 2)) : 0;
    var chord = angle ? (Math.abs(angle) > Math.PI ? 2 * r : 2 * r * Math.sin(Math.abs(angle) / 2)) : total;
    c.width = Math.ceil(chord + pad * 2 + size); var body = Math.ceil(rise + size * 1.3 + pad * 2);
    var line = pad + rise + size * 1.1; c.height = o.reflect > 0 ? Math.ceil(2 * line - pad) : body;
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    var mid = c.width / 2, ty = pad + size * 0.65 + (angle < 0 ? rise : 0);
    var fill = o.color;
    if (+o.grad) { fill = x.createLinearGradient(0, pad, 0, pad + size + rise); fill.addColorStop(0, o.color); fill.addColorStop(1, o.color2); }
    function each(draw) {
      if (!angle) return draw(text, mid, ty);
      var done = 0, dir = angle > 0 ? 1 : -1;
      chars.forEach(function (ch) {
        var w = x.measureText(ch).width, a = (done + w / 2 - total / 2) / r; done += w;
        x.save(); x.translate(mid, ty + dir * r); x.rotate(dir * a); draw(ch, 0, -dir * r); x.restore();
      });
    }
    for (var d = +o.depth; d > 0; d--) { x.save(); x.translate(d, d); x.fillStyle = shade(o.color); each(function (t, px, py) { x.fillText(t, px, py); }); x.restore(); }
    x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = +o.shadow; x.shadowOffsetX = x.shadowOffsetY = o.shadow / 2;
    if (+o.stroke) { x.strokeStyle = o.strokeColor; x.lineWidth = o.stroke * 2; each(function (t, px, py) { x.strokeText(t, px, py); }); x.shadowColor = 'transparent'; }
    x.fillStyle = fill; each(function (t, px, py) { x.fillText(t, px, py); }); x.shadowColor = 'transparent';
    if (o.reflect > 0) {
      var copy = document.createElement('canvas'); copy.width = c.width; copy.height = body; copy.getContext('2d').drawImage(c, 0, 0);
      x.save(); x.globalAlpha = o.reflect / 100; x.translate(0, 2 * line); x.scale(1, -1); x.drawImage(copy, 0, 0); x.restore();
    }
    return c;
  }
  function shade(hex) { var n = parseInt(hex.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v * 0.4 + 10); }).join(',') + ')'; }
  /* Warp perspektif: 4 sudut ditarik, digambar sebagai kisi segitiga. */
  function warp(src, q) {
    if (q.join() === base.q.join()) return src;
    var c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    var x = c.getContext('2d'), n = 12;
    function to(u, v) { return [0, 1].map(function (k) { return (k ? src.height : src.width) * ((q[k] * (1 - u) + q[2 + k] * u) * (1 - v) + (q[6 + k] * (1 - u) + q[4 + k] * u) * v); }); }
    function tri(a, b, d) {
      var s = [a, b, d].map(function (p) { return [p[0] * src.width, p[1] * src.height]; }), t = [a, b, d].map(function (p) { return to(p[0], p[1]); });
      var x0 = s[0][0], y0 = s[0][1], x1 = s[1][0] - x0, y1 = s[1][1] - y0, x2 = s[2][0] - x0, y2 = s[2][1] - y0, det = x1 * y2 - x2 * y1;
      var u1 = t[1][0] - t[0][0], v1 = t[1][1] - t[0][1], u2 = t[2][0] - t[0][0], v2 = t[2][1] - t[0][1];
      var A = (u1 * y2 - u2 * y1) / det, B = (v1 * y2 - v2 * y1) / det, C = (u2 * x1 - u1 * x2) / det, D = (v2 * x1 - v1 * x2) / det;
      x.save(); x.beginPath(); x.moveTo(t[0][0], t[0][1]); x.lineTo(t[1][0], t[1][1]); x.lineTo(t[2][0], t[2][1]); x.closePath(); x.clip();
      x.transform(A, B, C, D, t[0][0] - A * x0 - C * y0, t[0][1] - B * x0 - D * y0); x.drawImage(src, 0, 0); x.restore();
    }
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      var u = i / n, v = j / n, u2 = (i + 1) / n, v2 = (j + 1) / n;
      tri([u, v], [u2, v], [u, v2]); tri([u2, v], [u2, v2], [u, v2]);
    }
    return c;
  }
  /* Efek untuk stiker/gambar: garis tepi, 3D, bayangan, refleksi. */
  function tint(im, w, h, color) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d');
    x.drawImage(im, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h); return c;
  }
  function flatImg(o, im) {
    var k = Math.min(1, 1200 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k);
    var st = +o.stroke, d = +o.depth, sh = +o.shadow, pad = Math.ceil(st + d + sh * 2);
    var a = document.createElement('canvas'); a.width = w + pad * 2; a.height = h + pad * 2; var x = a.getContext('2d');
    if (d) { var dark = tint(im, w, h, '#333333'); for (var i = d; i > 0; i--) x.drawImage(dark, pad + i, pad + i); }
    if (st) { var line = tint(im, w, h, o.strokeColor); for (var n = 0; n < 32; n++) x.drawImage(line, pad + st * Math.cos(n * Math.PI / 16), pad + st * Math.sin(n * Math.PI / 16)); }
    x.drawImage(im, pad, pad, w, h);
    var c = document.createElement('canvas'); c.width = a.width; c.height = o.reflect > 0 ? a.height * 2 - pad * 2 : a.height; var y = c.getContext('2d');
    y.shadowColor = sh ? 'rgba(0,0,0,.6)' : 'transparent'; y.shadowBlur = sh; y.shadowOffsetX = y.shadowOffsetY = sh / 2; y.drawImage(a, 0, 0); y.shadowColor = 'transparent';
    if (o.reflect > 0) { y.globalAlpha = o.reflect / 100; y.translate(0, 2 * (pad + h)); y.scale(1, -1); y.drawImage(a, 0, 0); }
    return c;
  }
  var cache = {};
  function load(src) { return cache[src] ? Promise.resolve() : new Promise(function (ok) { var im = new Image(); im.onload = function () { cache[src] = im; ok(); }; im.src = src; }); }
  function render(o) { return warp(o.src ? flatImg(o, cache[o.src]) : flat(o), o.q); }
  window.plText = { base: base, render: render };
  function fontList(current, choose) {
    var box = el('div', document.body); box.id = 'pl-fonts';
    el('button', box, 'Tutup', function () { box.remove(); });
    var seen = new IntersectionObserver(function (list) { list.forEach(function (e) {
      var f = e.target.textContent; if (!e.isIntersecting) return; seen.unobserve(e.target);
      if (window.NP_FONTS && NP_FONTS[f]) NP_FONTS[f].load().catch(function () {});
    }); }, { root: box });
    AppConfig.FONTS.forEach(function (f) {
      var b = el('button', box, f, function () { box.remove(); choose(f); }); b.style.fontFamily = '"' + f + '"'; if (f === current) b.className = 'on'; seen.observe(b);
    });
  }
  var sheet = el('div', document.body); sheet.id = 'pl-sheet'; sheet.hidden = true;
  function editor(preset) {
    var layer = !preset && AppConfig.layer, edit = layer && layer.params && layer.params.np, o, at = null;
    if (layer && !layer.type) { alert('Pilih dulu teks, stiker, atau gambar di tab Layer.'); return; }
    if (edit) o = Object.assign({}, base, edit);
    else if (layer) {
      var c = document.createElement('canvas'), whole = layer.type !== 'image' || !layer.link;
      c.width = whole ? AppConfig.WIDTH : layer.link.width; c.height = whole ? AppConfig.HEIGHT : layer.link.height;
      if (whole) Layers.convert_layers_to_canvas(c.getContext('2d'), layer.id); else c.getContext('2d').drawImage(layer.link, 0, 0);
      o = Object.assign({}, base, { src: c.toDataURL(), stroke: 0, shadow: 0 });
      if (whole) at = { kx: 1, ky: 1, cx: AppConfig.WIDTH / 2, cy: AppConfig.HEIGHT / 2 };
    } else o = Object.assign({}, base, preset || {});
    o.q = o.q.slice();
    if (layer && !at) at = { kx: layer.width / layer.width_original, ky: layer.height / layer.height_original, cx: layer.x + layer.width / 2, cy: layer.y + layer.height / 2 };
    if (o.src) load(o.src).then(function () { open(o, layer, at); }); else open(o, layer, at);
  }
  function open(o, layer, at) {
    sheet.hidden = false; sheet.innerHTML = '';
    var view = el('canvas', sheet); view.id = 'pl-view';
    var form = el('div', sheet); form.id = 'pl-form';
    var render_ = draw;
    function draw() {
      var out = render(o); view.width = out.width; view.height = out.height;
      var x = view.getContext('2d'); x.drawImage(out, 0, 0);
      x.fillStyle = '#2f8cff'; for (var i = 0; i < 8; i += 2) { x.beginPath(); x.arc(o.q[i] * view.width, o.q[i + 1] * view.height, view.width / 45, 0, 7); x.fill(); }
      return out;
    }
    function field(label, key, type, min, max) {
      var l = el('label', form, label), i = el(type === 'select' ? 'select' : 'input', l);
      if (type === 'select') AppConfig.FONTS.forEach(function (f) { el('option', i, f); });
      else { i.type = type; if (type === 'range') { i.min = min; i.max = max; } }
      i.value = o[key];
      i.oninput = function () {
        o[key] = i.value; if (key === 'color2') o.grad = 1;
        var face = key === 'font' && window.NP_FONTS && NP_FONTS[i.value];
        if (face) face.load().then(draw); else draw();
      };
    }
    if (!o.src) {
      field('Teks', 'text', 'text');
      var fl = el('label', form, 'Font'), fb = el('button', fl, o.font, function (e) {
        e.preventDefault(); fontList(o.font, function (f) {
          o.font = fb.textContent = f; fb.style.fontFamily = '"' + f + '"';
          var face = window.NP_FONTS && NP_FONTS[f]; if (face) face.load().then(render_, render_); else render_();
        });
      });
      fb.style.fontFamily = '"' + o.font + '"';
      field('Warna', 'color', 'color'); field('Gradasi ke', 'color2', 'color');
    }
    field('Garis tepi', 'stroke', 'range', 0, 30); field('Warna garis', 'strokeColor', 'color'); field('Bayangan', 'shadow', 'range', 0, 50);
    field('Teks 3D', 'depth', 'range', 0, 50); if (!o.src) field('Melengkung', 'curve', 'range', -300, 300); field('Refleksi', 'reflect', 'range', 0, 70);
    el('button', form, 'Reset warp', function () { o.q = base.q.slice(); draw(); });
    if (!o.src) el('button', form, 'Tanpa gradasi', function () { o.grad = 0; draw(); });
    el('button', form, 'Pasang', function () {
      var out = render(o), extra = { params: { np: o } };
      sheet.hidden = true;
      if (!layer) return add(out, o.text, extra);
      var w = Math.round(out.width * at.kx), h = Math.round(out.height * at.ky);
      Promise.resolve(Layers.insert({ type: 'image', name: o.src ? layer.name : o.text, data: out.toDataURL(), params: extra.params,
        x: Math.round(at.cx - w / 2), y: Math.round(at.cy - h / 2), width: w, height: h, width_original: out.width, height_original: out.height,
        rotate: layer.rotate, opacity: layer.opacity }, false)).then(function () { return Layers.delete(layer.id); }).then(selectTool);
    });
    el('button', form, 'Batal', function () { sheet.hidden = true; });
    var corner = -1;
    function pos(e) { var b = view.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; }
    view.onpointerdown = function (e) {
      var p = pos(e); corner = -1; var best = 0.15;
      for (var i = 0; i < 8; i += 2) { var d = Math.hypot(p[0] - o.q[i], p[1] - o.q[i + 1]); if (d < best) { best = d; corner = i; } }
      view.setPointerCapture(e.pointerId);
    };
    view.onpointermove = function (e) { if (corner < 0) return; var p = pos(e); o.q[corner] = Math.min(1, Math.max(0, p[0])); o.q[corner + 1] = Math.min(1, Math.max(0, p[1])); draw(); };
    view.onpointerup = function () { corner = -1; };
    draw();
  }

  /* ---------- Bar atas ---------- */
  function full() { document.body.classList.toggle('pl'); window.dispatchEvent(new Event('resize')); }
  var brand = el('b', top); brand.innerHTML = '<img src="nlab.png" alt="">nlab';
  el('button', top, '+', function () { var i = el('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = function () {
    var im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); add(c, i.files[0].name); }; im.src = URL.createObjectURL(i.files[0]); }; i.click(); });
  el('button', top, '❞', function () { editor({}); });
  el('button', top, '↶', function () { $('#undo_button') && $('#undo_button').click(); });
  el('button', top, 'Simpan', function () { old[0] && old[0].click(); });
  el('button', top, '⋮', full);
  var back = el('button', document.body, 'Kembali ke tampilan nlab', full); back.id = 'pl-back';

  /* ---------- Tab bawah ---------- */
  var presets = [['Meme', { text: 'MEME', font: 'Impact', stroke: 12 }], ['3D', { text: '3D', color: '#ffffff', depth: 28 }],
    ['Emas', { text: 'EMAS', color: '#fff3a0', color2: '#b77900', grad: 1, strokeColor: '#4a2c00' }],
    ['Neon', { text: 'Neon', color: '#ff4fd8', stroke: 3, strokeColor: '#ffffff', shadow: 45 }],
    ['Lengkung', { text: 'TEKS LENGKUNG', curve: 150 }], ['Refleksi', { text: 'Refleksi', reflect: 40, stroke: 0 }]];
  var P = {
    preset: '<circle cx="12" cy="8" r="5"/><circle cx="8" cy="15" r="5"/><circle cx="16" cy="15" r="5"/>',
    text: '<path d="M5 20L12 4l7 16M8 14h8"/>', sticker: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><circle cx="12" cy="12" r="3"/>',
    layer: '<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>', fx: '<path d="M4 20L15 9M17 3v4M15 5h4M7 4v3M5.500 5.500h3M20 12v3M18.500 13.500h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20l4-1L20 7l-3-3L5 16z"/>',
    stroke: '<circle cx="12" cy="12" r="8" stroke-width="4"/>', shadow: '<circle cx="10" cy="10" r="6"/><path d="M19 9a8 8 0 01-10 10"/>',
    inner: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', d3: '<path d="M4 9h10v10H4zM4 9l5-5h11v10l-6 5M14 9l6-5"/>',
    curve: '<path d="M3 17a9 9 0 0118 0M8 6l4-2 4 2"/>', reflect: '<path d="M7 4h10M12 4v7M3 13h18M12 15v2M12 19v2M7 21h10" />',
    warp: '<path d="M7 5h10l4 14H3zM12 5v14M5 12h14"/>', face: '<circle cx="12" cy="12" r="9"/><path d="M8 14q4 4 8 0M9 9v1M15 9v1"/>',
    jb: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
    size: '<path d="M7 3v14h14M3 7h14v14"/>', more: '<path d="M4 7h16M4 12h16M4 17h16M9 5v4M15 10v4M7 15v4"/>',
    eye: '<path d="M2 12q10-12 20 0-10 12-20 0z"/><circle cx="12" cy="12" r="3"/>', off: '<path d="M2 12q10-12 20 0-10 12-20 0zM4 20L20 4"/>',
    up: '<path d="M5 15l7-7 7 7"/>', down: '<path d="M5 9l7 7 7-7"/>', del: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>'
  };
  function icon(parent, name, label, fn) {
    var e = el('button', parent, '', fn); e.title = label; e.setAttribute('aria-label', label);
    e.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + P[name] + '</svg>';
    return e;
  }
  function layers() {
    AppConfig.layers.slice().sort(function (a, b) { return b.order - a.order; }).forEach(function (l) {
      var row = el('div', tools); row.className = 'pl-layer' + (AppConfig.layer === l ? ' on' : '');
      var pick = el('button', row, '', function () { Promise.resolve(Layers.select(l.id)).then(function () { selectTool(); show(3); }); });
      pick.setAttribute('aria-label', l.name);
      var src = l.link && l.link.src || typeof l.data === 'string' && l.data;
      if (src) { var im = el('img', pick); im.src = src; im.alt = l.name; } else pick.textContent = l.name.slice(0, 8);
      icon(row, 'edit', 'Edit', function () { Promise.resolve(Layers.select(l.id)).then(function () { editor(); }); });
      icon(row, l.visible ? 'eye' : 'off', 'Tampilkan', function () { Promise.resolve(Layers.toggle_visibility(l.id)).then(function () { show(3); }); });
      icon(row, 'up', 'Naikkan', function () { Promise.resolve(Layers.move(l.id, 1)).then(function () { show(3); }); });
      icon(row, 'down', 'Turunkan', function () { Promise.resolve(Layers.move(l.id, -1)).then(function () { show(3); }); });
      icon(row, 'del', 'Hapus', function () { Promise.resolve(Layers.delete(l.id)).then(function () { show(3); }); });
    });
  }
  function show(n) {
    tools.innerHTML = '';
    Array.from(tabs.children).forEach(function (t, i) { t.className = i === n ? 'on' : ''; });
    var b = function (name, label, f) { icon(tools, name, label, f); };
    if (n === 0) presets.forEach(function (p) {
      var btn = el('button', tools, '', function () { editor(p[1]); }); btn.setAttribute('aria-label', p[0]); btn.className = 'pl-preset';
      var im = el('img', btn); im.alt = p[0]; im.src = plText.render(Object.assign({}, base, p[1])).toDataURL();
    });
    if (n === 1) { b('plus', 'Tambah teks', function () { editor({}); }); b('edit', 'Edit layer terpilih', function () { editor(); }); }
    if (n === 2) { b('face', 'Stiker', function () { old[1] && old[1].click(); }); b('jb', 'Template JB', function () { old[2] && old[2].click(); }); b('edit', 'Edit layer terpilih', function () { editor(); }); b('move', 'Geser', selectTool); }
    if (n === 3) layers();
    if (n === 4) {
      b('shadow', 'Bayangan', function () { mod('layer/style', 'drop_shadow'); }); b('inner', 'Bayangan dalam', function () { mod('layer/style', 'inner_shadow'); });
      b('size', 'Ukuran kanvas', function () { mod('image/size', 'size'); }); b('more', 'Semua efek', full);
    }
  }
  [['preset', 'Preset'], ['text', 'Teks'], ['sticker', 'Stiker'], ['layer', 'Layer'], ['fx', 'Efek']].forEach(function (t, i) { icon(tabs, t[0], t[1], function () { show(i); }); });
  show(1); full();

  var st = el('style', document.head);
  st.textContent = '#pl-top,#pl-panel,#pl-back,#np-bar{display:none!important}' +
    'body.pl .mobile_menu,body.pl .main_menu,body.pl .sidebar_left,body.pl .sidebar_right,body.pl .submenu{display:none!important}' +
    'body.pl{padding:52px 0 118px!important;box-sizing:border-box;height:100vh;background:#e9e9ee}' +
    'body.pl #pl-top{display:flex!important;position:fixed;inset:0 0 auto;height:52px;z-index:20;background:#3d7be0;color:#fff;align-items:center;gap:4px;padding:0 8px}' +
    '#pl-top b{flex:1;font-size:19px;display:flex;align-items:center;gap:6px}#pl-top b img{width:30px;height:30px;filter:none!important;border:1px solid #fff8;border-radius:8px}#pl-top button{background:none;border:0;color:#fff;font-size:22px;padding:6px 10px}' +
    'body.pl #pl-panel{display:block!important;position:fixed;inset:auto 0 0;z-index:20;background:#fff}' +
    '#pl-tools{display:flex;gap:6px;overflow-x:auto;padding:8px;height:50px;align-items:center}#pl-tabs{display:flex}' +
    '#pl-panel button{flex:none;white-space:nowrap;border:0;background:#eef1f6;color:#222;border-radius:8px;padding:10px 12px}' +
    '#pl-panel img{filter:none!important;width:34px;height:34px;object-fit:contain;display:block}.pl-preset{background:#777!important;padding:4px!important}.pl-preset img{width:64px!important;height:42px!important}#pl-tabs button{flex:1;background:#fff;border-radius:0;padding:14px 2px}#pl-tabs button.on{color:#3d7be0;font-weight:bold;box-shadow:inset 0 3px #3d7be0}' +
    '.pl-layer{display:flex;gap:2px;flex:none;border:2px solid #ddd;border-radius:10px}.pl-layer.on{border-color:#3d7be0}' +
    'body:not(.pl) #pl-back{display:block!important;position:fixed;left:8px;bottom:40px;z-index:30;padding:10px;border:0;border-radius:20px;background:#3d7be0;color:#fff}' +
    '#pl-sheet{position:fixed;inset:0;z-index:1500;background:#fff;color:#222;display:flex;flex-direction:column;padding:8px}#pl-sheet[hidden]{display:none}' +
    '#pl-view{max-width:100%;max-height:35%;align-self:center;background:#999;touch-action:none}' +
    '#pl-form{overflow:auto;flex:1}#pl-form label{display:flex;justify-content:space-between;align-items:center;padding:6px 0}#pl-form label>*{width:60%}' +
    '#pl-fonts{position:fixed;inset:0;z-index:1600;background:#fff;overflow:auto;padding:8px}#pl-fonts button{display:block;width:100%;padding:12px;border:0;border-bottom:1px solid #ddd;background:none;color:#222;font-size:24px;text-align:left}#pl-fonts button.on{background:#dbe7ff}' +
    '#pl-form button{padding:10px 14px;margin:4px;border:0;border-radius:8px;background:#3d7be0;color:#fff}';
}, 0); });
