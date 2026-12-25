// The tools of the guides: the price, the label and the certificate. Nothing typed here leaves the browser.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Visits, as on the rest of the site: no cookies, and only on the real address.
  if (location.hostname === 'www.makwin.art' || location.hostname === 'makwin.art') {
    var u = document.createElement('script');
    u.defer = true;
    u.src = 'https://cloud.umami.is/script.js';
    u.dataset.websiteId = '637ee074-4b15-4ec8-bef0-38aba142b482';
    document.head.appendChild(u);
  }
  var usada = {};
  function cuenta(que) {
    if (usada[que]) return;
    usada[que] = true;
    try { if (window.umami) window.umami.track('guia-herramienta', { cual: que }); } catch (e) { /* never break the page */ }
  }

  function texto(tag, words, clase) {
    var el = document.createElement(tag);
    el.textContent = words;
    if (clase) el.className = clase;
    return el;
  }

  /** «1.250,5», «1250.5» and «1 250» are all numbers; anything else is 0. */
  function numero(id) {
    var raw = $(id).value.replace(/\s/g, '');
    if (raw.indexOf(',') > -1) raw = raw.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, '');
    var n = parseFloat(raw);
    return isFinite(n) && n > 0 ? n : 0;
  }

  /* ---------- the price ---------- */
  function calculadora() {
    var euros = function (n) { return Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €'; };
    var corto = function (n, d) { return n.toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 1 }); };
    var visto = {};
    // The figure runs to its new value instead of jumping.
    function rueda(id, to) {
      var el = $(id), from = visto[id] || 0, start = null;
      visto[id] = to;
      if (quieto || !from || !to || from === to) { el.textContent = to ? euros(to) : '–'; return; }
      function paso(t) {
        if (visto[id] !== to) return;
        if (start === null) start = t;
        var p = Math.min(1, (t - start) / 420), e = 1 - Math.pow(1 - p, 3);
        el.textContent = euros(from + (to - from) * e);
        if (p < 1) requestAnimationFrame(paso);
      }
      requestAnimationFrame(paso);
    }

    // The canvas on a wall, to scale with a chair 85 cm high.
    var NS = 'http://www.w3.org/2000/svg', svg = $('pared'), lienzo, cota;
    function pieza(tag, attrs) {
      var el = document.createElementNS(NS, tag);
      for (var k in attrs) el.setAttribute(k, attrs[k]);
      svg.appendChild(el);
      return el;
    }
    var SUELO = 222;
    pieza('path', { class: 'suelo', d: 'M-600 ' + SUELO + 'H1000' });
    var silla = pieza('path', { class: 'silla', d: 'M4 0L0 -85M2 -44H42L46 0M0 -85Q-1 -88 3 -87M8 -44L5 0M38 -44L36 0' });
    lienzo = pieza('rect', { class: 'lienzo', rx: 1.5 });
    cota = pieza('text', {});
    function cuelga(alto, ancho) {
      // Whatever its size it fits on the wall: a mural makes the chair small, a miniature does not grow.
      var escala = Math.min(1, 188 / Math.max(alto + 20, 170), 250 / Math.max(ancho, 1));
      var h = alto * escala, w = ancho * escala, x = 170 + (190 - w) / 2;
      if (w > 190) x = 130 + (250 - w) / 2;
      var centro = Math.min(Math.max(SUELO - 145 * escala, h / 2 + 22), SUELO - h / 2 - 8 * escala);
      lienzo.style.width = w + 'px'; lienzo.style.height = h + 'px';
      lienzo.style.x = x + 'px'; lienzo.style.y = centro - h / 2 + 'px';
      cota.setAttribute('x', x + w / 2);
      cota.setAttribute('y', centro - h / 2 - 8);
      cota.textContent = alto && ancho ? corto(alto) + ' × ' + corto(ancho) + ' cm' : '';
      silla.setAttribute('transform', 'translate(60 ' + SUELO + ') scale(' + escala + ')');
    }

    function haz() {
      var alto = numero('c-alto'), ancho = numero('c-ancho'), horas = numero('c-horas'), hora = numero('c-hora'), material = numero('c-material');
      var refSuma = numero('c-ref-alto') + numero('c-ref-ancho'), refPrecio = numero('c-ref-precio');
      var cifra = refSuma ? refPrecio / refSuma : 0;
      var tamano = (alto + ancho) * cifra, minimo = horas * hora + material;
      var parte = Math.min(numero('c-comision'), 95) / 100;
      var tuyo = Math.max(tamano, minimo);
      cuelga(alto, ancho);
      rueda('r-tamano', tamano);
      rueda('r-minimo', minimo);
      rueda('r-publico', tuyo / (1 - parte));
      $('r-tamano-como').textContent = tamano ? '(' + corto(alto) + ' + ' + corto(ancho) + ') × ' + corto(cifra, 2) + ' €' : 'Faltan medidas o el cuadro parecido';
      $('r-minimo-como').textContent = corto(horas) + ' h × ' + corto(hora) + ' € + ' + corto(material) + ' €';
      $('r-publico-como').textContent = tuyo ? 'para que a ti te lleguen ' + euros(tuyo) : '';
      $('r-consejo').textContent = !tamano || !minimo ? 'Rellena los dos bloques para comparar los dos precios.'
        : tamano >= minimo ? 'El precio por tamaño cubre tu trabajo. Puedes pedirlo con tranquilidad.'
        : 'Con el precio por tamaño pierdes ' + euros(minimo - tamano) + '. Pide al menos ' + euros(minimo) + ', o prueba con un formato que te lleve menos horas.';
    }
    haz();
    document.querySelector('[data-util="calculadora"] form').addEventListener('input', function () { haz(); cuenta('calculadora'); });
  }

  function imprime() {
    document.body.setAttribute('data-imprime', '');
    window.print();
  }
  window.addEventListener('afterprint', function () { document.body.removeAttribute('data-imprime'); });

  /* ---------- the label ---------- */
  function ficha() {
    var caja = $('cartela'), v = function (id) { return $(id).value.trim(); };
    function medidas() {
      var t = [v('f-alto'), v('f-ancho'), v('f-fondo')].filter(Boolean).map(function (n) { return n.replace('.', ','); });
      return t.length ? t.join(' × ') + ' cm' : '';
    }
    function lineas() {
      var copia = v('f-edicion');
      return [
        v('f-autor'),
        [v('f-titulo'), v('f-ano')],
        v('f-tecnica'),
        [medidas(), copia ? 'Edición ' + copia : ''].filter(Boolean).join('. '),
      ];
    }
    function pinta() {
      var l = lineas(), alguna = l[0] || l[1][0] || l[1][1] || l[2] || l[3];
      var ver = alguna ? l : ['Marta Gil', ['Ventana de la cocina', '2026'], 'Acrílico sobre lienzo', '50 × 70 cm'];
      caja.replaceChildren();
      caja.classList.toggle('vacio', !alguna);
      ver.forEach(function (dato) {
        if (Array.isArray(dato)) {
          if (!dato[0] && !dato[1]) return;
          var p = document.createElement('p');
          if (dato[0]) p.appendChild(texto('em', dato[0]));
          p.appendChild(document.createTextNode((dato[0] && dato[1] ? ', ' : '') + dato[1]));
          caja.appendChild(p);
        } else if (dato) caja.appendChild(texto('p', dato));
      });
    }
    pinta();
    document.querySelector('[data-util="ficha"] form').addEventListener('input', function () { pinta(); cuenta('ficha'); });
    $('f-copiar').addEventListener('click', function () {
      var label = this.querySelector('span'), before = 'Copiar la ficha';
      var plain = lineas().map(function (d) { return Array.isArray(d) ? d.filter(Boolean).join(', ') : d; }).filter(Boolean).join('\n');
      var say = function (words) {
        label.style.opacity = 0;
        setTimeout(function () { label.textContent = words; label.style.opacity = 1; }, 200);
      };
      if (!plain) { say('Rellena algo primero'); setTimeout(function () { say(before); }, 2200); return; }
      navigator.clipboard.writeText(plain).then(function () { say('Copiada'); }, function () { say('No se ha podido copiar'); });
      setTimeout(function () { say(before); }, 2200);
    });
    $('f-imprimir').addEventListener('click', function () { cuenta('ficha-imprimir'); imprime(); });
  }

  /* ---------- the certificate ---------- */
  function certificado() {
    var papel = $('papel'), foto = null;
    function v(id) { return $(id).value.trim(); }
    function pinta() {
      var hoja = document.createElement('div');
      hoja.className = 'papel-in';
      hoja.appendChild(texto('h3', 'Certificado de autenticidad'));
      if (v('t-numero')) hoja.appendChild(texto('p', 'N.º ' + v('t-numero'), 'papel-num'));
      var marco = document.createElement('div');
      marco.className = 'papel-foto';
      if (foto) {
        var img = new Image();
        img.src = foto;
        img.alt = v('t-titulo') || 'La obra';
        marco.appendChild(img);
      } else marco.textContent = 'La foto de tu obra';
      hoja.appendChild(marco);
      var dl = document.createElement('dl');
      [['Artista', 't-autor'], ['Título', 't-titulo'], ['Año', 't-ano'], ['Técnica', 't-tecnica'], ['Medidas', 't-medidas'], ['Edición', 't-edicion'], ['Firma', 't-firma']].forEach(function (d) {
        var dicho = v(d[1]);
        dl.appendChild(texto('dt', d[0]));
        dl.appendChild(texto('dd', dicho || $(d[1]).placeholder, dicho ? '' : 'vacio'));
      });
      hoja.appendChild(dl);
      hoja.appendChild(texto('p', 'Certifico que la obra descrita en este documento es original y la he hecho yo. Los derechos de reproducción siguen siendo del artista.', 'papel-dice'));
      var firma = document.createElement('div');
      firma.className = 'papel-firma';
      firma.appendChild(texto('span', v('t-lugar') || $('t-lugar').placeholder, v('t-lugar') ? '' : 'vacio'));
      firma.appendChild(texto('span', 'Firma'));
      hoja.appendChild(firma);
      papel.replaceChildren(hoja);
    }
    $('t-lugar').placeholder = 'Valencia, ' + new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    pinta();
    document.querySelector('[data-util="certificado"] form').addEventListener('input', function () { pinta(); cuenta('certificado'); });
    $('t-foto').addEventListener('change', function () {
      if (foto) URL.revokeObjectURL(foto);
      foto = this.files && this.files[0] ? URL.createObjectURL(this.files[0]) : null;
      pinta();
    });
    $('t-imprimir').addEventListener('click', function () {
      cuenta('certificado-imprimir');
      // What was left empty stays blank on paper: an example must never be signed by mistake.
      papel.querySelectorAll('.vacio').forEach(function (el) { el.textContent = '\u00a0'; });
      imprime();
    });
    window.addEventListener('afterprint', pinta);
  }

  /* ---------- the open calls: only one art ---------- */
  function filtro(caja) {
    var lista = document.querySelector('.convos');
    caja.addEventListener('click', function (e) {
      var boton = e.target.closest('button');
      if (!boton || boton.getAttribute('aria-pressed') === 'true') return;
      caja.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === boton)); });
      boton.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
      lista.classList.add('cambia');
      setTimeout(function () {
        lista.querySelectorAll('.convo').forEach(function (c) { c.hidden = !!boton.dataset.arte && c.dataset.artes.split(' ').indexOf(boton.dataset.arte) < 0; });
        requestAnimationFrame(function () { lista.classList.remove('cambia'); });
      }, quieto ? 0 : 260);
      cuenta('convocatorias-filtro');
    });
  }

  document.querySelectorAll('.util form').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); }); });
  if (document.querySelector('.filtro')) filtro(document.querySelector('.filtro'));
  if (document.querySelector('[data-util="calculadora"]')) calculadora();
  if (document.querySelector('[data-util="ficha"]')) ficha();
  if (document.querySelector('[data-util="certificado"]')) certificado();
})();
