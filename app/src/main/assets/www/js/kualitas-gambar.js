




/* Kualitas gambar: pengecilan foto memakai mode kualitas tinggi (bawaan browser: rendah), tanpa kompresi. */
(function () {
  var di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function () {
    this.imageSmoothingEnabled = true;
    this.imageSmoothingQuality = 'high';
    return di.apply(this, arguments);
  };
})();




