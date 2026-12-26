// What the newer tools share: reading a number however it is written, money, and a figure that
// runs to its new value. Nothing typed leaves the browser.
(function (window) {
  'use strict';
  var document = window.document || { documentElement: { lang: 'es' } };
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var lengua = document.documentElement.lang.slice(0, 2), pt = lengua === 'pt', en = lengua === 'en', U = window.makwinUnidad;

  // How each currency is written where it is used, and an example of an hour's work to start from.
  var MONEDAS = {
    EUR: { idioma: pt ? 'pt-PT' : en ? 'en-IE' : 'es-ES', signo: '€', hora: 15, detras: !en },
    MXN: { idioma: 'es-MX', signo: '$', hora: 200 },
    ARS: { idioma: 'es-AR', signo: '$', hora: 12000 },
    COP: { idioma: 'es-CO', signo: '$', hora: 35000 },
    CLP: { idioma: 'es-CL', signo: '$', hora: 10000 },
    PEN: { idioma: 'es-PE', signo: 'S/', hora: 35 },
    USD: { idioma: 'en-US', signo: en ? '$' : 'US$', hora: 15 },
    GBP: { idioma: 'en-GB', signo: '£', hora: 15 },
    CAD: { idioma: 'en-CA', signo: 'C$', hora: 20 },
    AUD: { idioma: 'en-AU', signo: 'A$', hora: 25 },
    INR: { idioma: 'en-IN', signo: '₹', hora: 300 },
    BRL: { idioma: 'pt-BR', signo: 'R$', hora: 40 },
  };
  var ZONAS = [
    [/^America\/(Mexico_City|Cancun|Merida|Monterrey|Matamoros|Chihuahua|Ciudad_Juarez|Ojinaga|Mazatlan|Bahia_Banderas|Hermosillo|Tijuana)$/, 'MXN'],
    [/^America\/(Argentina\/.+|Buenos_Aires|Cordoba|Mendoza|Rosario|Jujuy|Catamarca)$/, 'ARS'],
    [/^America\/Bogota$/, 'COP'],
    [/^(America\/(Santiago|Punta_Arenas|Coyhaique)|Pacific\/Easter)$/, 'CLP'],
    [/^America\/Lima$/, 'PEN'],
    [/^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Maceio|Araguaina|Santarem|Eirunepe|Noronha)$/, 'BRL'],
    [/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/, 'GBP'],
    [/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton|Montreal|Calgary)$/, 'CAD'],
    [/^Australia\//, 'AUD'],
    [/^Asia\/(Kolkata|Calcutta)$/, 'INR'],
    [/^(America|Pacific)\//, 'USD'],
  ];
  /** The currency of where the clock of this phone says it is; nobody is asked nor told. */
  function deAqui(zona) {
    for (var i = 0; i < ZONAS.length; i++) if (ZONAS[i][0].test(zona || '')) return ZONAS[i][1];
    return 'EUR';
  }

  /** «1.250,5», «1,250.5», «1.250», «1,250» and «1 250» are all numbers; anything else is 0. */
  function lee(texto) {
    var raw = String(texto).replace(/[\s\u00a0]/g, ''), punto = raw.lastIndexOf('.'), coma = raw.lastIndexOf(',');
    if (punto > -1 && coma > -1) raw = punto > coma ? raw.replace(/,/g, '') : raw.replace(/\./g, '').replace(',', '.');
    else if (/^[1-9]\d{0,2}([.,]\d{3})+$/.test(raw)) raw = raw.replace(/[.,]/g, '');
    else raw = raw.replace(',', '.');
    var n = parseFloat(raw);
    return isFinite(n) && n > 0 ? n : 0;
  }
  var campo = function (id) { var el = $(id); return el ? lee(el.value) * (U ? U.k(el) : 1) : 0; };

  /** Prices people really put: 183 becomes 185 and 41.320 becomes 41.500, always upwards. */
  function redondo(n) {
    if (n <= 0) return 0;
    var paso = n < 100 ? 1 : n < 500 ? 5 : n < 2000 ? 10 : n < 10000 ? 50 : Math.pow(10, Math.floor(Math.log10(n)) - 2) * 5;
    return Math.ceil(n / paso - 1e-9) * paso;
  }
  function dinero(n, moneda) {
    var m = MONEDAS[moneda], cifra = Math.round(n).toLocaleString(m.idioma, { useGrouping: 'always', maximumFractionDigits: 0 });
    return m.detras ? cifra + '\u00a0' + m.signo : m.signo + (en ? '' : '\u00a0') + cifra;
  }
  var idioma = pt ? 'pt-BR' : en ? 'en-US' : 'es-ES';
  var numero = function (n, decimales) { return n.toLocaleString(idioma, { maximumFractionDigits: decimales === undefined ? 1 : decimales }); };

  /** The figure runs to its new value instead of jumping. */
  var visto = {};
  function rueda(id, hasta, escribe) {
    var el = $(id), desde = visto[id] || 0, empieza = null;
    visto[id] = hasta;
    if (quieto || !desde || !hasta || desde === hasta) { el.textContent = hasta ? escribe(hasta) : '–'; return; }
    requestAnimationFrame(function paso(t) {
      if (visto[id] !== hasta) return;
      if (empieza === null) empieza = t;
      var p = Math.min(1, (t - empieza) / 420), e = 1 - Math.pow(1 - p, 3);
      el.textContent = escribe(desde + (hasta - desde) * e);
      if (p < 1) requestAnimationFrame(paso);
    });
  }

  var usada = {};
  function cuenta(cual) {
    if (usada[cual]) return;
    usada[cual] = true;
    if (window.makwinCola) window.makwinCola.push(['guia-herramienta', { cual: cual }]);
    try { if (window.umami) window.umami.track('guia-herramienta', { cual: cual }); } catch (e) { /* never break the page */ }
  }

  function texto(tag, palabras, clase) {
    var el = document.createElement(tag);
    if (palabras !== undefined) el.textContent = palabras;
    if (clase) el.className = clase;
    return el;
  }
  /** Buttons of which one is pressed; answers with the pressed one's value. */
  function elige(grupo, cambia) {
    var valor = function () { return grupo.querySelector('[aria-pressed="true"]').dataset.vale; };
    grupo.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      grupo.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      cambia(b.dataset.vale);
    });
    return valor;
  }
  /** The currency box: starts in the one of here, is remembered, and moves the examples along with it. */
  function moneda(select, alCambiar) {
    var guardada = null, zona = '';
    try { guardada = localStorage.getItem('makwin-moneda'); } catch (e) { /* private mode */ }
    try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* very old browser */ }
    select.value = guardada && MONEDAS[guardada] ? guardada : pt && deAqui(zona) !== 'BRL' && !/^(Europe|Atlantic)\//.test(zona) ? 'BRL' : deAqui(zona);
    // A currency this page does not offer: euros in Europe, dollars in the rest of the world.
    if (!select.value) select.value = /^(America|Pacific)\//.test(zona) || (en && !/^Europe\//.test(zona)) ? 'USD' : 'EUR';
    var campos = [].slice.call(document.querySelectorAll('[data-dinero]'));
    campos.forEach(function (c) { c.addEventListener('input', function () { c.dataset.suyo = '1'; }); });
    function pon() {
      var m = MONEDAS[select.value];
      campos.forEach(function (c) {
        // What somebody typed is theirs; only our examples change.
        if (!c.dataset.suyo && c.dataset.dinero !== '') {
          var justo = m.hora * parseFloat(c.dataset.dinero) / (U ? U.k(c) : 1);
          c.value = justo < 2 && U ? justo.toFixed(2) : Math.max(1, redondo(justo)).toLocaleString(m.idioma, { useGrouping: 'always' });
        }
        var pie = c.parentNode.querySelector('.signo');
        if (pie) pie.textContent = m.signo;
      });
    }
    pon();
    select.addEventListener('change', function () {
      try { localStorage.setItem('makwin-moneda', select.value); } catch (e) { /* only for this page */ }
      pon();
      alCambiar();
    });
    return function (n) { return dinero(n, select.value); };
  }
  /** Copies and says so on the button itself, then goes back. */
  function copia(boton, que, dicho, fallo) {
    var span = boton.querySelector('span'), antes = boton.dataset.antes || span.textContent;
    boton.dataset.antes = antes;
    var di = function (p) { span.style.opacity = 0; setTimeout(function () { span.textContent = p; span.style.opacity = 1; }, 200); };
    navigator.clipboard.writeText(que).then(function () { di(dicho); }, function () { di(fallo); });
    setTimeout(function () { di(antes); }, 2200);
  }

  /** The words of the button that picks a photo, once there is one. They fade, never jump. */
  function rotulo(input, palabras) {
    var span = input.parentNode.querySelector('span');
    if (!span || span.textContent === palabras) return;
    span.style.opacity = 0;
    setTimeout(function () { span.textContent = palabras; span.style.opacity = 1; }, 200);
  }

  window.makwinUtil = { $: $, rotulo: rotulo, pt: pt, quieto: quieto, lee: lee, campo: campo, redondo: redondo, dinero: dinero, deAqui: deAqui, MONEDAS: MONEDAS, numero: numero, rueda: rueda, cuenta: cuenta, texto: texto, elige: elige, moneda: moneda, copia: copia };
})(typeof window === 'undefined' ? globalThis : window);
