/* Template JB sebagai layar penuh; tombol kembali menuju nlab. */
window.egJbOpen();
document.addEventListener('click', function (e) {
  if (e.target.closest && e.target.closest('.ejb-back') && window.AndroidSave) { e.stopPropagation(); e.preventDefault(); AndroidSave.closeJb(); }
}, true);
