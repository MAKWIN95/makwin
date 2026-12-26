// Canvas sizes: how big it looks next to somebody, whether shops have it, and which other sizes
// keep the same shape. In Spanish, Portuguese and English.
(function (root) {
  'use strict';
  // What art shops usually have ready stretched, short side first.
  var TIENDA_CM = [[10, 10], [10, 15], [15, 15], [13, 18], [15, 20], [18, 24], [20, 20], [20, 25], [20, 30], [24, 30], [30, 30], [30, 40], [30, 60], [40, 40], [40, 50], [40, 60], [40, 80], [50, 50], [50, 60], [50, 70], [50, 100], [60, 60], [60, 80], [60, 90], [60, 100], [60, 120], [70, 70], [70, 90], [70, 100], [80, 80], [80, 100], [80, 120], [90, 120], [100, 100], [100, 120], [100, 150], [120, 120]];
  // The French numbers: long side, and the short one as figure, landscape and marine.
  var FRANCES = [[0, 18, 14, 12, 10], [1, 22, 16, 14, 12], [2, 24, 19, 16, 14], [3, 27, 22, 19, 16], [4, 33, 24, 22, 19], [5, 35, 27, 24, 22], [6, 41, 33, 27, 24], [8, 46, 38, 33, 27], [10, 55, 46, 38, 33], [12, 61, 50, 46, 38], [15, 65, 54, 50, 46], [20, 73, 60, 54, 50], [25, 81, 65, 60, 54], [30, 92, 73, 65, 60], [40, 100, 81, 73, 65], [50, 116, 89, 81, 73], [60, 130, 97, 89, 81], [80, 146, 114, 97, 89], [100, 162, 130, 114, 97], [120, 195, 130, 114, 97]];

  // The usual American ones, in inches.
  var PULGADAS = [[4, 4], [4, 6], [5, 7], [6, 6], [6, 8], [8, 8], [8, 10], [9, 12], [10, 10], [10, 20], [11, 14], [12, 12], [12, 16], [12, 24], [14, 18], [16, 16], [16, 20], [18, 24], [20, 20], [20, 24], [20, 30], [22, 28], [24, 24], [24, 30], [24, 36], [24, 48], [30, 30], [30, 40], [36, 36], [36, 48], [40, 40], [48, 48], [48, 60]];

  function mira(alto, ancho, enPulgadas) {
    var TIENDA = enPulgadas ? PULGADAS : TIENDA_CM;
    var corto = Math.min(alto, ancho), largo = Math.max(alto, ancho), forma = largo / corto, frances = null;
    var lejos = function (m) { return Math.abs(m[0] - corto) + Math.abs(m[1] - largo); };
    var cerca = TIENDA.slice().sort(function (a, b) { return lejos(a) - lejos(b); })[0];
    if (!enPulgadas) FRANCES.forEach(function (f) { if (Math.abs(f[1] - largo) <= 0.5) [2, 3, 4].forEach(function (i) { if (Math.abs(f[i] - corto) <= 0.5) frances = { numero: f[0], serie: i - 2 }; }); });
    // Same shape within 1 %: nobody will see a millimetre.
    var iguales = TIENDA.filter(function (m) { return Math.abs(m[1] / m[0] / forma - 1) < 0.01 && lejos(m) > (enPulgadas ? 0.2 : 0.5); });
    return { hecho: lejos(cerca) < (enPulgadas ? 0.2 : 0.5) || !!frances, cerca: cerca, frances: frances, iguales: iguales, forma: forma };
  }
  root.makwinLienzos = { mira: mira, TIENDA: TIENDA_CM, PULGADAS: PULGADAS, FRANCES: FRANCES };
  if (typeof document === 'undefined') return;

  var U = root.makwinUnidad, u = root.makwinUtil, $ = u.$, n = u.numero, caja = document.querySelector('[data-util="lienzos"]');
  if (!caja) return;
  var DI = u.pt ? {
    nada: 'Digite a altura e a largura.', si: 'Você encontra pronta nas lojas.', no: 'Não é uma medida comum: terá que ser feita sob encomenda. A mais parecida nas lojas é ', frances: ['figura', 'paisagem', 'marinha'], es: 'É o número ', iguales: 'Mesma proporção, para o estudo ou para ampliar: ', y: ' e ', marco: 'Com a moldura, ', digital: 'Para pintar no digital: ', otra: 'Em polegadas: ', px: ' pixels a 300 dpi.',
  } : U ? {
    nada: 'Type the height and the width.', si: 'Stores usually have it ready.', no: 'It is not a standard size: it would have to be made for you. The closest one in stores is ', frances: ['figure', 'landscape', 'marine'], es: 'It is a number ', iguales: 'Same shape, for the sketch or to make it bigger: ', y: ' and ', marco: 'With the frame, ', digital: 'To paint it digitally: ', otra: '', px: ' pixels at 300 ppi.',
  } : {
    nada: 'Pon el alto y el ancho.', si: 'Se encuentra hecho en las tiendas.', no: 'No es una medida corriente: te lo tendrán que hacer. El más parecido en tiendas es ', frances: ['figura', 'paisaje', 'marina'], es: 'Es el número ', iguales: 'Misma forma, para el boceto o para hacerlo más grande: ', y: ' y ', marco: 'Con el marco, ', digital: 'Para pintarlo en digital: ', otra: 'En pulgadas: ', px: ' píxeles a 300 ppp.',
  };
  var dibujado, pared = root.makwinPared($('l-pared'), 'mira'), SUELO = pared.SUELO;
  function dibuja(alto, ancho, borde) {
    var a = alto + borde * 2, w = ancho + borde * 2, k = Math.min(1.08, 205 / Math.max(a + 12, 190), 260 / Math.max(w, 1));
    // Hung as in a museum, with its middle at the height of the eyes, unless it does not fit.
    var centro = Math.min(SUELO - 150 * k, SUELO - a * k / 2 - 6), x = 245 - w * k / 2;
    centro = Math.max(centro, a * k / 2 + 4);
    pared.cuelga(x + borde * k, centro - alto * k / 2, ancho * k, alto * k, borde * k);
    pared.gente(Math.max(34 * k + 4, x - 46 * k), k * 0.99);
  }
  // Centimetres for the drawing; the figures as they are written, for the shops and the buttons.
  var escrito = function (id) { return u.lee($(id).value); };
  function pinta() {
    var enPulgadas = !!U && U.pulgadas(), nombre = enPulgadas ? ' in' : ' cm', k = enPulgadas ? 2.54 : 1;
    dibujado = [u.campo('l-alto'), u.campo('l-ancho'), u.campo('l-marco')];
    var alto = escrito('l-alto'), ancho = escrito('l-ancho'), borde = escrito('l-marco');
    caja.querySelectorAll('[data-medida]').forEach(function (b) {
      var m = b.dataset.medida.split('x').map(Number);
      b.setAttribute('aria-pressed', String(Math.min(alto, ancho) === m[0] && Math.max(alto, ancho) === m[1]));
    });
    if (!alto || !ancho) { $('l-medida').textContent = '–'; $('l-consejo').textContent = DI.nada; return; }
    dibuja(dibujado[0], dibujado[1], dibujado[2]);
    var r = mira(alto, ancho, enPulgadas), por = function (a, b) { return n(a) + ' × ' + n(b); }, gira = function (m) { return alto > ancho ? por(m[1], m[0]) : por(m[0], m[1]); }, pul = function (v) { return n(enPulgadas ? v * 2.54 : v / 2.54); };
    $('l-medida').textContent = por(alto, ancho) + nombre;
    $('l-consejo').textContent = r.hecho ? DI.si + (r.frances ? ' ' + DI.es + r.frances.numero + ' ' + DI.frances[r.frances.serie] + '.' : '') : DI.no + gira(r.cerca) + nombre + '.';
    var lista = $('l-datos');
    lista.replaceChildren.apply(lista, [
      DI.iguales + (r.iguales.length ? r.iguales.slice(0, 5).map(gira).join(', ') + nombre + '.' : por(alto / 2, ancho / 2) + DI.y + por(alto * 2, ancho * 2) + nombre + '.'),
      borde ? DI.marco + por(alto + borde * 2, ancho + borde * 2) + nombre + '.' : '',
      (U ? (enPulgadas ? 'In centimeters: ' : 'In inches: ') : DI.otra) + pul(alto) + ' × ' + pul(ancho) + '.',
      DI.digital + n(Math.round(ancho * k / 2.54 * 300), 0) + ' × ' + n(Math.round(alto * k / 2.54 * 300), 0) + DI.px,
    ].filter(Boolean).map(function (t) { return u.texto('li', t); }));
  }
  caja.querySelector('form').addEventListener('input', function () { pinta(); u.cuenta('lienzos'); });
  caja.addEventListener('click', function (e) {
    var b = e.target.closest('[data-medida]');
    if (b) {
      var m = b.dataset.medida.split('x'), tumbado = u.campo('l-ancho') > u.campo('l-alto');
      $('l-alto').value = tumbado ? m[0] : m[1]; $('l-ancho').value = tumbado ? m[1] : m[0];
    } else if (e.target.closest('#l-gira')) { var a = $('l-alto').value; $('l-alto').value = $('l-ancho').value; $('l-ancho').value = a; } else return;
    pinta(); u.cuenta('lienzos');
  });
  pinta();
  document.addEventListener('makwin-unidad', pinta);
})(typeof window === 'undefined' ? globalThis : window);
