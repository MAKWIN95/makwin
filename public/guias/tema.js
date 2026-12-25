// The guides open in light for everyone, whatever the phone says; dark is one tap away and is kept.
// Their own memory: choosing here does not change how MAKWIN itself looks. Runs before painting.
(function () {
  try { if (localStorage.getItem('makwin-guias-tema') === 'oscuro') document.documentElement.classList.add('dark'); } catch (e) { /* private mode: light */ }
  // iOS Safari ignores :active until the page listens for touches.
  document.addEventListener('touchstart', function () {}, { passive: true });
})();
