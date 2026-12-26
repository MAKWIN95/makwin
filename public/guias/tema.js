// The guides open in light for everyone, whatever the phone says; dark is one tap away and is kept.
// Their own memory: choosing here does not change how MAKWIN itself looks. Runs before painting.
(function () {
  try { if (localStorage.getItem('makwin-guias-tema') === 'oscuro') document.documentElement.classList.add('dark'); } catch (e) { /* private mode: light */ }
  // A page in another language brings its words in a dictionary (en.js): the scripts say everything
  // through here, in Spanish, with {0}, {1}… where something goes.
  window.makwinT = function (frase) {
    var di = window.makwinDice, partes = arguments;
    return (di && di[frase] !== undefined ? di[frase] : frase).replace(/\{(\d)\}/g, function (_, i) { return partes[+i + 1]; });
  };
  // The language selector folds back when somebody touches anywhere else or presses Escape.
  var pliega = function (e) {
    var abierto = document.querySelector('.idiomas[open]');
    if (abierto && (e.type === 'keydown' ? e.key === 'Escape' : !abierto.contains(e.target))) abierto.open = false;
  };
  document.addEventListener('click', pliega);
  document.addEventListener('keydown', pliega);
  // iOS Safari ignores :active until the page listens for touches.
  document.addEventListener('touchstart', function () {}, { passive: true });
})();
