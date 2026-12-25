// Open calls: whoever lives outside Spain sees only the ones that take them. It starts in the
// right place by the clock of the phone; the choice is only used here and goes nowhere.
(function () {
  'use strict';
  var grupo = document.getElementById('lugar'), lista = document.querySelector('.convos'), nada = document.getElementById('lugar-nada');
  if (!grupo || !lista) return;
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mira() {
    var alguna = [].some.call(lista.children, function (c) { return !c.hidden && !c.classList.contains('no-aqui'); });
    nada.hidden = alguna;
  }
  function pon(fuera, conCalma) {
    grupo.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.vive === 'fuera') === fuera)); });
    var haz = function () {
      [].forEach.call(lista.children, function (c) { c.classList.toggle('no-aqui', fuera && !c.hasAttribute('data-fuera')); });
      mira();
      requestAnimationFrame(function () { lista.classList.remove('cambia'); });
    };
    if (!conCalma || quieto) { haz(); return; }
    lista.classList.add('cambia');
    setTimeout(haz, 260);
  }
  var zona = '';
  try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* very old browser: Spain */ }
  if (zona && !/^(Europe\/Madrid|Africa\/Ceuta|Atlantic\/Canary|UTC)$/.test(zona)) pon(true, false);
  grupo.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b && b.getAttribute('aria-pressed') !== 'true') pon(b.dataset.vive === 'fuera', true);
  });
  // The filter by art, in guias.js, hides some more: look again once it has finished.
  var artes = document.querySelector('.filtro');
  if (artes) artes.addEventListener('click', function () { setTimeout(mira, 320); });
})();
