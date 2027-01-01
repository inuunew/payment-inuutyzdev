/* Impor proyek PixelLab: zip berisi data.plab dan folder res/ */
window.addEventListener('load', function () { setTimeout(function () {
  async function unzip(buf) {
    var v = new DataView(buf), e = buf.byteLength - 22, files = {};
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('bukan zip');
    var p = v.getUint32(e + 16, true);
    for (var n = v.getUint16(e + 10, true); n > 0; n--) {
      var method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), len = v.getUint16(p + 28, true), local = v.getUint32(p + 42, true);
      var name = new TextDecoder().decode(new Uint8Array(buf, p + 46, len));
      var start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      var blob = new Blob([new Uint8Array(buf, start, size)]);
      if (method === 8) blob = await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
      files[name.split('/').pop()] = blob;
      p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return files;
  }
  function hex(n) { return '#' + ('00000' + ((n >>> 0) & 0xffffff).toString(16)).slice(-6); }
  function image(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () {
    var type = r.result; var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = type; }; r.readAsDataURL(blob); }); }
  function toCanvas(im) { var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c; }
  function crop(c) {
    var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 100) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    var out = document.createElement('canvas'); out.width = Math.max(1, x1 - x0 + 1); out.height = Math.max(1, y1 - y0 + 1);
    out.getContext('2d').drawImage(c, -x0, -y0); return out;
  }
  function insert(canvas, name, x, y, w, h, extra) {
    return Layers.insert(Object.assign({ type: 'image', name: name, data: canvas.toDataURL(), x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h),
      width_original: canvas.width, height_original: canvas.height }, extra), false);
  }
  async function load(file) {
    var files = await unzip(await file.arrayBuffer()), d = JSON.parse(await files['data.plab'].text());
    var W = d.bgWidth, H = d.bgHeight, skipped = 0, fonts = {};
    var old = AppConfig.layers.slice();
    if (old.some(function (l) { return l.type; }) && !confirm('Ganti isi kanvas dengan proyek PLP?')) return;
    AppConfig.WIDTH = W; AppConfig.HEIGHT = H; if (window.GUI) GUI.prepare_canvas();
    var src = d.bgPhotoSrc && d.bgPhotoSrc.imgSrcPath && files[d.bgPhotoSrc.imgSrcPath.split('/').pop()];
    var bg = document.createElement('canvas'); bg.width = W; bg.height = H;
    var x = bg.getContext('2d'); x.fillStyle = hex(d.bgColor); x.fillRect(0, 0, W, H);
    if (src) x.drawImage(await image(src), 0, 0, W, H);
    await insert(bg, 'Latar', 0, 0, W, H);
    for (var l of old) await Layers.delete(l.id);
    for (var id of d.objectsIds) {
      var o = d.objectsBundle[id]; if (!o) continue;
      var s = W / (o.shapeOldContainerWidth || W), visible = !o.objectHidden;
      if (o.textTextString !== undefined) {
        var part = o.textTextFont && o.textTextFont.interval1, file_ = part ? part.textsIntervalsFont.split('/').pop().replace(/\.\w+$/, '') : '';
        var known = AppConfig.FONTS.indexOf(file_) >= 0, font = known ? file_ : (AppConfig.FONTS.indexOf('Bebas Neue') >= 0 ? 'Bebas Neue' : 'Impact');
        if (!known && file_) fonts[file_] = 1;
        if (window.NP_FONTS && NP_FONTS[font]) await NP_FONTS[font].load();
        var color = o.textTextColor && o.textTextColor.interval1;
        var np = Object.assign({}, plText.base, { text: o.textTextString, font: font, bold: false, color: color ? hex(color.textsIntervalsColor) : '#000000',
          stroke: o.textStrokeEnabled ? parseFloat(o.textStrokeWidth) : 0, strokeColor: hex(o.textStrokeColor), shadow: o.textOuterEnabled ? 15 : 0,
          depth: o.textThreeDEnabled ? Math.min(50, o.textThreeDDepth) : 0, curve: o.textTextCurve || 0, reflect: o.textReflectionEnabled ? 40 : 0 });
        if (o.textPerEn) np.q = [1, 2, 3, 4].flatMap(function (i) { return [o['textPerP' + i + 'X'] / 1000, o['textPerP' + i + 'Y'] / 1000]; });
        var c = crop(plText.render(np)), k = parseFloat(o.textTextSize) * s * 1.2 / 140;
        var room = W - 2 * (o.shapeX + 40) * s; /* font pengganti bisa lebih lebar: batasi agar tetap di tengah */
        if (!known && room > W * 0.2) k = Math.min(k, room / c.width);
        /* PixelLab memberi ruang kosong sekitar 40 satuan di sekeliling teks */
        await insert(c, np.text, (o.shapeX + 40) * s, (o.shapeY + 40) * s, c.width * k, c.height * k,
          { params: { np: np }, rotate: parseFloat(o.textRotation) || 0, visible: visible, opacity: o.textOpacity });
      } else {
        var p = o.shapeImageSrc && o.shapeImageSrc.imgSrcPath, blob = p && files[p.split('/').pop()];
        if (!blob) { skipped++; continue; }
        await insert(toCanvas(await image(blob)), 'Gambar ' + id, o.shapeX * s, o.shapeY * s, parseFloat(o.shapeWidth) * s, parseFloat(o.shapeHeight) * s,
          { rotate: parseFloat(o.shapeRotation) || 0, visible: visible, opacity: o.shapeOpacity });
      }
    }
    AppConfig.WIDTH = W; AppConfig.HEIGHT = H; if (window.GUI) GUI.prepare_canvas(); AppConfig.need_render = true;
    setTimeout(function () { var z = document.getElementById('zoom_fit'); if (z) z.click(); }, 300);
    var notes = [];
    if (Object.keys(fonts).length) notes.push('Font diganti: ' + Object.keys(fonts).join(', '));
    if (skipped) notes.push(skipped + ' bentuk tanpa gambar dilewati');
    if (notes.length) alert(notes.join('\n'));
  }
  var b = document.createElement('button'); b.textContent = 'PLP';
  b.onclick = function () {
    var i = document.createElement('input'); i.type = 'file';
    i.onchange = function () { load(i.files[0]).catch(function (e) { alert('Tidak bisa membuka file: ' + e.message); }); };
    i.click();
  };
  var top = document.getElementById('pl-top'); top.insertBefore(b, top.children[1]);
  window.plpLoad = load;
}, 0); });
