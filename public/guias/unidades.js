// Centimetres or inches, for the pages in English. The sums of every tool stay in centimetres (and
// metres, for a mural): here is only how what somebody types and reads is said. It starts in the
// one of where the clock of this phone says it is; the choice stays in this browser.
(function (root) {
  'use strict';
  var EEUU = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Anchorage|Boise|Juneau|Sitka|Nome|Adak|Metlakatla|Yakutat|Menominee|Puerto_Rico|Indiana\/.+|Indianapolis|Kentucky\/.+|North_Dakota\/.+|Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton|Montreal|Calgary)|Pacific\/Honolulu)$/;
  // What each written figure is worth in centimetres, metres or square metres.
  var K = { cm: 2.54, m: 0.3048, m2: 10.764 }, OTRO = { cm: 'in', m: 'ft' };
  // Examples that are something else over there, not the same number turned into inches.
  var EJEMPLO = { 'q-papel': 8.5, 'i-cm-ancho': 16, 'i-cm-alto': 20, 'l-marco': 2 };
  var enPulgadas = false, listo = false, document = root.document, zona = '', guardada = null;
  var cifra = function (n, d) { return n.toLocaleString('en-US', { maximumFractionDigits: d }); };
  var que = function (el) { return el.dataset.u; };

  /** One measure or a few, said here: «20 × 28 in». `ambas`: as a museum writes it, with the centimetres after. */
  function por(lista, ambas, tipo) {
    if (!lista.length) return '';
    var u = tipo || 'cm', di = function (enOtra) {
      return lista.map(function (v) { return cifra(enOtra ? v / K[u] : v, u === 'm' ? (enOtra ? 1 : 2) : 1); }).join(' × ') + ' ' + (enOtra ? OTRO[u] : u);
    };
    return di(enPulgadas) + (ambas && enPulgadas ? ' (' + di(false) + ')' : '');
  }
  var U = root.makwinUnidad = {
    eeuu: function (zona) { return EEUU.test(zona || ''); },
    pulgadas: function () { return enPulgadas; },
    /** What a box is worth: multiply what is written in it by this. */
    k: function (el) { return enPulgadas && K[que(el)] || 1; },
    por: por,
    mide: function (cm) { return por([cm]); },
    empieza: empieza,
  };

  if (document) {
    try { guardada = localStorage.getItem('makwin-unidad'); } catch (e) { /* private mode */ }
    try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* very old browser */ }
    enPulgadas = guardada ? guardada === 'in' : U.eeuu(zona);
  }

  function campos() { return [].slice.call(document.querySelectorAll('input[data-u]')); }
  /** Writes every box, its sign and the ready-made sizes in the unit of now. */
  function pon(cambia) {
    campos().forEach(function (el) {
      var u = que(el), k = K[u], n = parseFloat(el.value.replace(',', '.')), suyo = el.dataset.tocado;
      var gira = function (v) { return enPulgadas ? v / k : v * k; };
      if (cambia && n > 0) {
        var igual = !suyo && u !== 'm2' && el.dataset.cm ? parseFloat(el.dataset.cm) : 0;
        // Back to the example exactly as it was, instead of one rounded twice.
        if (!enPulgadas && igual) el.value = igual;
        else {
          if (!suyo && enPulgadas) el.dataset.cm = n;
          var v = !suyo && enPulgadas && EJEMPLO[el.id] || gira(n);
          el.value = u === 'm2' ? v.toFixed(v < 2 ? 2 : 0) : !suyo ? (EJEMPLO[el.id] ? v : Math.round(v)) : Math.round(v * 10) / 10;
        }
      }
      if (cambia && el.placeholder && !isNaN(el.placeholder)) el.placeholder = EJEMPLO[el.id] && enPulgadas ? EJEMPLO[el.id] : Math.round(gira(parseFloat(el.placeholder)));
      var pie = el.parentNode.querySelector('span:not(.signo)');
      if (pie && OTRO[u]) pie.textContent = enPulgadas ? OTRO[u] : u;
      if (u === 'm2') document.querySelector('label[for="' + el.id + '"]').textContent = enPulgadas ? 'Paint per sq ft' : 'Paint per m²';
    });
    [].forEach.call(document.querySelectorAll('[data-medida]'), function (b) {
      b.dataset.cm = b.dataset.cm || b.dataset.medida;
      b.dataset.medida = enPulgadas ? b.dataset.pulgadas : b.dataset.cm;
      b.textContent = b.dataset.medida.replace('x', ' × ');
    });
  }
  function empieza() {
    var grupo = document && document.getElementById('unidad');
    if (listo || !grupo) return;
    listo = true;
    var marca = function () { [].forEach.call(grupo.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String((b.dataset.vale === 'in') === enPulgadas)); }); };
    if (enPulgadas) pon(true);
    marca();
    campos().forEach(function (el) { el.addEventListener('input', function (e) { if (e.isTrusted) el.dataset.tocado = '1'; }); });
    grupo.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || (b.dataset.vale === 'in') === enPulgadas) return;
      enPulgadas = !enPulgadas;
      try { localStorage.setItem('makwin-unidad', enPulgadas ? 'in' : 'cm'); } catch (x) { /* only for this page */ }
      pon(true);
      marca();
      // Every tool listens to its form: it does its sums again.
      grupo.closest('form').dispatchEvent(new Event('input', { bubbles: true }));
      document.dispatchEvent(new Event('makwin-unidad'));
    });
  }
})(typeof window === 'undefined' ? globalThis : window);
