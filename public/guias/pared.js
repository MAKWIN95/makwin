// The wall where a work hangs at its real size next to somebody of the house: the canvas has a
// side and a shadow, and it can carry a photo. Shared by the price of a painting, the canvas sizes
// and the mural. Measures are the units of the drawing (400 × 226).
(function (window) {
  'use strict';
  var document = window.document;
  if (!document) return;
  var NS = 'http://www.w3.org/2000/svg', SUELO = 220, html = document.documentElement;
  // Width and height in centimetres of each picture of a person, floor included.
  var GENTE = { piensa: [105, 196.5, 330], mira: [105, 196.5, 330], muralista: [118, 185, 390] };
  window.makwinPared = function (svg, quien) {
    function pieza(tag, attrs, donde) { var el = document.createElementNS(NS, tag); for (var k in attrs) el.setAttribute(k, attrs[k]); (donde || svg).appendChild(el); return el; }
    function pon(el, x, y, w, h) { el.style.x = x + 'px'; el.style.y = y + 'px'; el.style.width = Math.max(0, w) + 'px'; el.style.height = Math.max(0, h) + 'px'; }
    pieza('rect', { class: 'piso', x: -800, y: SUELO - 12, width: 2000, height: 60 });
    var sombra = pieza('rect', { class: 'sombra', rx: 2 }), marco = pieza('rect', { class: 'canto marco', rx: 1 }), canto = pieza('rect', { class: 'canto', rx: 1 }), lienzo = pieza('rect', { class: 'lienzo', rx: 0.6 });
    var cuadro = pieza('image', { class: 'cuadro', preserveAspectRatio: 'xMidYMid slice' }), cota = pieza('text', {}), etiqueta = null;
    var g = pieza('g', { class: 'alguien' }), m = GENTE[quien], fotos = {};
    function persona() {
      var luz = html.classList.contains('dark') ? 'noche' : 'dia';
      if (!fotos[luz]) fotos[luz] = pieza('image', { class: 'persona ' + luz, href: '/guias/img/' + quien + '-' + luz + '-' + m[2] + '.webp', x: -m[0] / 2, y: -m[1] + 2, width: m[0], height: m[1] }, g);
    }
    persona();
    document.addEventListener('makwin-tema', persona);
    return {
      SUELO: SUELO,
      /** The canvas: corner, size, and how wide its frame is. `apoyado` = painted on the wall itself. */
      cuelga: function (x, y, w, h, borde, enMuro) {
        var b = borde || 0, d = enMuro ? 0 : Math.min(4, 1.6 + Math.min(w, h) / 40);
        pon(marco, x - b, y - b, w + b * 2, h + b * 2);
        pon(canto, x + (b ? 0 : d), y + (b ? 0 : d), w, h);
        pon(lienzo, x, y, w, h);
        // Safari does not place a picture by x and y written as style: it is moved instead.
        pon(cuadro, 0, 0, w, h); cuadro.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        pon(sombra, x - b + d * 2.2, y - b + d * 2.6, w + b * 2, h + b * 2);
        marco.classList.toggle('hay', b > 0); svg.classList.toggle('en-muro', !!enMuro);
      },
      gente: function (x, k) { g.style.transform = 'translate(' + x + 'px,' + SUELO + 'px) scale(' + k + ')'; },
      cota: function (words, x, y) { cota.textContent = words; cota.style.transform = 'translate(' + x + 'px,' + y + 'px)'; },
      /** The price, on a small card beside the work as in a gallery. */
      etiqueta: function (words, x, y) {
        if (!etiqueta) { etiqueta = pieza('g', { class: 'etiqueta' }); etiqueta.papel = pieza('rect', { rx: 1.5, height: 21 }, etiqueta); etiqueta.dice = pieza('text', { y: 14.6 }, etiqueta); }
        var ancho = 14 + words.length * 6.6;
        etiqueta.dice.textContent = words;
        etiqueta.papel.style.width = ancho + 'px'; etiqueta.papel.style.x = -ancho / 2 + 'px';
        etiqueta.style.opacity = words ? 1 : 0;
        etiqueta.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      },
      cuadro: function (url) { cuadro.setAttribute('href', url); cuadro.classList.add('puesto'); },
    };
  };
})(typeof window === 'undefined' ? globalThis : window);
