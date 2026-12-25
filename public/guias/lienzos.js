// Canvas sizes: how big it looks next to somebody, whether shops have it, and which other sizes
// keep the same shape. In Spanish and Portuguese.
(function (root) {
  'use strict';
  // What art shops usually have ready stretched, short side first.
  var TIENDA = [[10, 10], [10, 15], [15, 15], [13, 18], [15, 20], [18, 24], [20, 20], [20, 25], [20, 30], [24, 30], [30, 30], [30, 40], [30, 60], [40, 40], [40, 50], [40, 60], [40, 80], [50, 50], [50, 60], [50, 70], [50, 100], [60, 60], [60, 80], [60, 90], [60, 100], [60, 120], [70, 70], [70, 90], [70, 100], [80, 80], [80, 100], [80, 120], [90, 120], [100, 100], [100, 120], [100, 150], [120, 120]];
  // The French numbers: long side, and the short one as figure, landscape and marine.
  var FRANCES = [[0, 18, 14, 12, 10], [1, 22, 16, 14, 12], [2, 24, 19, 16, 14], [3, 27, 22, 19, 16], [4, 33, 24, 22, 19], [5, 35, 27, 24, 22], [6, 41, 33, 27, 24], [8, 46, 38, 33, 27], [10, 55, 46, 38, 33], [12, 61, 50, 46, 38], [15, 65, 54, 50, 46], [20, 73, 60, 54, 50], [25, 81, 65, 60, 54], [30, 92, 73, 65, 60], [40, 100, 81, 73, 65], [50, 116, 89, 81, 73], [60, 130, 97, 89, 81], [80, 146, 114, 97, 89], [100, 162, 130, 114, 97], [120, 195, 130, 114, 97]];

  function mira(alto, ancho) {
    var corto = Math.min(alto, ancho), largo = Math.max(alto, ancho), forma = largo / corto, frances = null;
    var lejos = function (m) { return Math.abs(m[0] - corto) + Math.abs(m[1] - largo); };
    var cerca = TIENDA.slice().sort(function (a, b) { return lejos(a) - lejos(b); })[0];
    FRANCES.forEach(function (f) { if (Math.abs(f[1] - largo) <= 0.5) [2, 3, 4].forEach(function (i) { if (Math.abs(f[i] - corto) <= 0.5) frances = { numero: f[0], serie: i - 2 }; }); });
    // Same shape within 1 %: nobody will see a millimetre.
    var iguales = TIENDA.filter(function (m) { return Math.abs(m[1] / m[0] / forma - 1) < 0.01 && lejos(m) > 0.5; });
    return { hecho: lejos(cerca) < 0.5 || !!frances, cerca: cerca, frances: frances, iguales: iguales, forma: forma };
  }
  root.makwinLienzos = { mira: mira, TIENDA: TIENDA, FRANCES: FRANCES };
  if (typeof document === 'undefined') return;

  var u = root.makwinUtil, $ = u.$, n = u.numero, caja = document.querySelector('[data-util="lienzos"]');
  if (!caja) return;
  var DI = u.pt ? {
    nada: 'Digite a altura e a largura.', si: 'Você encontra pronta nas lojas.', no: 'Não é uma medida comum: terá que ser feita sob encomenda. A mais parecida nas lojas é ', frances: ['figura', 'paisagem', 'marinha'], es: 'É o número ', iguales: 'Mesma proporção, para o estudo ou para ampliar: ', y: ' e ', marco: 'Com a moldura, ', digital: 'Para pintar no digital: ',
  } : {
    nada: 'Pon el alto y el ancho.', si: 'Se encuentra hecho en las tiendas.', no: 'No es una medida corriente: te lo tendrán que hacer. El más parecido en tiendas es ', frances: ['figura', 'paisaje', 'marina'], es: 'Es el número ', iguales: 'Misma forma, para el boceto o para hacerlo más grande: ', y: ' y ', marco: 'Con el marco, ', digital: 'Para pintarlo en digital: ',
  };
  var NS = 'http://www.w3.org/2000/svg', svg = $('l-pared');
  function pieza(tag, attrs) { var el = document.createElementNS(NS, tag); for (var k in attrs) el.setAttribute(k, attrs[k]); svg.appendChild(el); return el; }
  var SUELO = 222;
  pieza('path', { class: 'suelo', d: 'M-600 ' + SUELO + 'H1000' });
  var marco = pieza('rect', { class: 'lienzo marco', rx: 1.5 }), lienzo = pieza('rect', { class: 'lienzo', rx: 1 });
  var alguien = pieza('g', { class: 'alguien' });
  alguien.innerHTML = '<circle cx="0" cy="-158.5" r="11.5" /><path d="M-13 -144H13Q19.5 -144 20 -138L23 -84Q23 -80 19.5 -80Q16.5 -80 16 -84L13.5 -122L13 -78L11 -3Q11 0 7.5 0Q4 0 3.5 -3L1.5 -72H-1.5L-3.5 -3Q-4 0 -7.5 0Q-11 0 -11 -3L-13 -78L-13.5 -122L-16 -84Q-16.5 -80 -19.5 -80Q-23 -80 -23 -84L-20 -138Q-19.5 -144 -13 -144Z" />';
  function pon(el, x, y, w, h) { el.style.x = x + 'px'; el.style.y = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; }
  function dibuja(alto, ancho, borde) {
    var a = alto + borde * 2, w = ancho + borde * 2, k = Math.min(1.08, 205 / Math.max(a + 12, 190), 260 / Math.max(w, 1));
    // Hung as in a museum, with its middle at the height of the eyes, unless it does not fit.
    var centro = Math.min(SUELO - 150 * k, SUELO - a * k / 2 - 6), x = 245 - w * k / 2;
    centro = Math.max(centro, a * k / 2 + 4);
    pon(marco, x, centro - a * k / 2, w * k, a * k);
    pon(lienzo, x + borde * k, centro - alto * k / 2, ancho * k, alto * k);
    alguien.setAttribute('transform', 'translate(' + Math.max(26, x - 40) + ' ' + SUELO + ') scale(' + k + ')');
  }
  function pinta() {
    var alto = u.campo('l-alto'), ancho = u.campo('l-ancho'), borde = u.campo('l-marco');
    caja.querySelectorAll('[data-medida]').forEach(function (b) {
      var m = b.dataset.medida.split('x').map(Number);
      b.setAttribute('aria-pressed', String(Math.min(alto, ancho) === m[0] && Math.max(alto, ancho) === m[1]));
    });
    if (!alto || !ancho) { $('l-medida').textContent = '–'; $('l-consejo').textContent = DI.nada; return; }
    dibuja(alto, ancho, borde);
    var r = mira(alto, ancho), por = function (a, b) { return n(a) + ' × ' + n(b); }, gira = function (m) { return alto > ancho ? por(m[1], m[0]) : por(m[0], m[1]); }, pul = function (v) { return n(v / 2.54); };
    $('l-medida').textContent = por(alto, ancho) + ' cm';
    $('l-consejo').textContent = r.hecho ? DI.si + (r.frances ? ' ' + DI.es + r.frances.numero + ' ' + DI.frances[r.frances.serie] + '.' : '') : DI.no + gira(r.cerca) + ' cm.';
    var lista = $('l-datos');
    lista.replaceChildren.apply(lista, [
      DI.iguales + (r.iguales.length ? r.iguales.slice(0, 5).map(gira).join(', ') + ' cm.' : por(alto / 2, ancho / 2) + DI.y + por(alto * 2, ancho * 2) + ' cm.'),
      borde ? DI.marco + por(alto + borde * 2, ancho + borde * 2) + ' cm.' : '',
      (u.pt ? 'Em polegadas: ' : 'En pulgadas: ') + pul(alto) + ' × ' + pul(ancho) + '.',
      DI.digital + n(Math.round(ancho / 2.54 * 300), 0) + ' × ' + n(Math.round(alto / 2.54 * 300), 0) + (u.pt ? ' pixels a 300 dpi.' : ' píxeles a 300 ppp.'),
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
})(typeof window === 'undefined' ? globalThis : window);
