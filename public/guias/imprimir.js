// How big a photo can be printed: it is opened here, only its pixels are counted, and it goes nowhere.
(function (root) {
  'use strict';
  // Short side first. A big picture is looked at from further away, and asks for fewer dots.
  var PAPELES = [['10 × 15 cm', 10, 15], ['13 × 18 cm', 13, 18], ['A4', 21, 29.7], ['A3', 29.7, 42], ['40 × 50 cm', 40, 50], ['50 × 70 cm', 50, 70], ['70 × 100 cm', 70, 100], ['100 × 150 cm', 100, 150]];
  function dpi(px1, px2, cm1, cm2) { return Math.min(Math.min(px1, px2) / Math.min(cm1, cm2), Math.max(px1, px2) / Math.max(cm1, cm2)) * 2.54; }
  /** 2: sharp with your nose on it; 1: good on a wall; 0: it will look soft. */
  function nota(ppp, largo) { return ppp >= (largo <= 30 ? 250 : 200) ? 2 : ppp >= (largo <= 30 ? 150 : largo <= 70 ? 130 : 100) ? 1 : 0; }
  function tamano(px, ppp) { return px / ppp * 2.54; }
  root.makwinImprimir = { PAPELES: PAPELES, dpi: dpi, nota: nota, tamano: tamano };
  if (typeof document === 'undefined') return;

  var u = root.makwinUtil, $ = u.$, n = u.numero, caja = document.querySelector('[data-util="imprimir"]');
  if (!caja) return;
  var DICE = ['Borrosa', 'Bien', 'Nítida'];
  function pinta() {
    var w = Math.round(u.campo('i-ancho')), h = Math.round(u.campo('i-alto')), hay = w > 0 && h > 0;
    var cm = function (v) { return n(v, v < 20 ? 1 : 0); }, por = function (ppp) { return cm(tamano(w, ppp)) + ' × ' + cm(tamano(h, ppp)) + ' cm'; };
    $('i-medida').textContent = hay ? por(300) : '–';
    $('i-consejo').textContent = hay ? 'A ese tamaño se ve perfecta de cerca (300 ppp). Para colgarla en una pared aguanta hasta ' + por(150) + '.' : 'Elige una foto o escribe sus píxeles.';
    var lista = $('i-papeles');
    lista.replaceChildren.apply(lista, PAPELES.map(function (p) {
      var li = document.createElement('li'), ppp = hay ? dpi(w, h, p[1], p[2]) : 0, que = nota(ppp, p[2]);
      li.dataset.nota = hay ? que : '';
      li.appendChild(u.texto('span', p[0]));
      li.appendChild(u.texto('strong', hay ? DICE[que] : '–'));
      li.appendChild(u.texto('small', hay ? Math.round(ppp) + ' ppp' : ''));
      return li;
    }));
  }
  $('i-foto').addEventListener('change', function () {
    var input = this, file = input.files && input.files[0];
    if (!file) return;
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      $('i-ancho').value = img.naturalWidth; $('i-alto').value = img.naturalHeight;
      $('i-ver').src = url; $('i-ver').alt = 'Tu foto';
      caja.classList.add('con-foto');
      $('i-aviso').hidden = Math.max(img.naturalWidth, img.naturalHeight) > 2100;
      pinta(); u.rotulo(input, 'Cambiar foto'); u.cuenta('imprimir-foto');
    };
    img.onerror = function () { URL.revokeObjectURL(url); input.value = ''; input.setCustomValidity('Esa imagen no se puede abrir. Prueba con una JPG o PNG.'); input.reportValidity(); input.setCustomValidity(''); };
    img.src = url;
  });
  ['i-ancho', 'i-alto'].forEach(function (id) { $(id).addEventListener('input', function () { pinta(); u.cuenta('imprimir'); }); });
  function alReves() {
    var a = u.campo('i-cm-ancho'), b = u.campo('i-cm-alto'), px = function (cm, ppp) { return Math.ceil(cm / 2.54 * ppp); };
    $('i-hace-falta').textContent = a && b ? 'Hacen falta ' + n(px(a, 300), 0) + ' × ' + n(px(b, 300), 0) + ' píxeles para verla perfecta de cerca, y ' + n(px(a, 150), 0) + ' × ' + n(px(b, 150), 0) + ' si va en una pared.' : '';
  }
  ['i-cm-ancho', 'i-cm-alto'].forEach(function (id) { $(id).addEventListener('input', alReves); });
  alReves(); pinta();
})(typeof window === 'undefined' ? globalThis : window);
