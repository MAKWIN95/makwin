// The tools of the guides. Nothing typed here leaves the browser.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  // T: the words, in the language of the page. U: centimetres or inches, only where the page lets choose.
  var T = window.makwinT, U = window.makwinUnidad, LOCAL = { es: 'es-ES', en: 'en-US' }[document.documentElement.lang.slice(0, 2)] || document.documentElement.lang;
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Visits, as on the rest of the site: no cookies, and only on the real address.
  if (location.hostname === 'www.makwin.art' || location.hostname === 'makwin.art') {
    var u = document.createElement('script');
    u.defer = true;
    u.src = 'https://cloud.umami.is/script.js';
    u.dataset.websiteId = '637ee074-4b15-4ec8-bef0-38aba142b482';
    // What follows # can be a session key: it must never leave the site.
    u.dataset.excludeHash = 'true';
    document.head.appendChild(u);
    var c = document.createElement('script');
    c.defer = true;
    c.src = '/contador.js';
    document.head.appendChild(c);
  }
  /* ---------- light and dark ---------- */
  var html = document.documentElement, boton = $('tema');
  function tema() {
    var oscuro = html.classList.contains('dark');
    boton.setAttribute('aria-label', oscuro ? boton.dataset.claro : boton.dataset.oscuro);
    document.querySelector('meta[name="theme-color"]').content = oscuro ? '#0b0b0c' : '#f7f3ea';
  }
  if (boton) {
    tema();
    boton.addEventListener('click', function () {
      // The other light's pictures are asked for now; the page waits for them a moment, not more.
      html.classList.add('las-dos');
      var otras = [].slice.call(document.querySelectorAll(html.classList.contains('dark') ? '.dia' : '.noche')).filter(function (i) { return i.tagName === 'IMG' && !i.complete && i.getBoundingClientRect().top < innerHeight * 1.2; });
      Promise.race([Promise.all(otras.map(function (i) { return i.decode().catch(function () {}); })), new Promise(function (r) { setTimeout(r, otras.length ? 700 : 0); })]).then(cambia);
    });
    var cambia = function () {
      html.classList.add('cambia-tema');
      var oscuro = html.classList.toggle('dark');
      try { localStorage.setItem('makwin-guias-tema', oscuro ? 'oscuro' : 'claro'); } catch (e) { /* only for this page */ }
      tema();
      document.dispatchEvent(new Event('makwin-tema'));
      setTimeout(function () { html.classList.remove('cambia-tema'); }, 600);
    };
  }

  var usada = {};
  function cuenta(que) {
    if (usada[que]) return;
    usada[que] = true;
    if (window.makwinCola) window.makwinCola.push(['guia-herramienta', { cual: que }]);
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
    if (U) return window.makwinUtil.campo(id);
    var raw = $(id).value.replace(/\s/g, '');
    if (raw.indexOf(',') > -1) raw = raw.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, '');
    var n = parseFloat(raw);
    return isFinite(n) && n > 0 ? n : 0;
  }

  /** A length and a size as they are said here: «3,5 cm», «50 × 70 cm», «20 × 28 in». */
  function cifra(n, d) { return n.toLocaleString(LOCAL, { maximumFractionDigits: d === undefined ? 1 : d }); }
  function mide(cm) { return U ? U.mide(cm) : cifra(cm) + ' cm'; }
  function por(a, b) { return U ? U.por([a, b]) : cifra(a) + ' × ' + cifra(b) + ' cm'; }

  // The same work goes through the three tools: what was typed in one is waiting in the others.
  // Kept only in this browser.
  var MISMO = { autor: ['f-autor', 't-autor'], titulo: ['f-titulo', 't-titulo'], ano: ['f-ano', 't-ano'], tecnica: ['f-tecnica', 't-tecnica'], alto: ['f-alto', 'c-alto'], ancho: ['f-ancho', 'c-ancho'], medidas: ['t-medidas'] };
  function recuerda() {
    var obra = {};
    try { obra = JSON.parse(localStorage.getItem('makwin-obra') || '{}') || {}; } catch (e) { /* private mode */ }
    if (!obra.medidas && obra.alto && obra.ancho) obra.medidas = U ? U.por([+obra.alto, +obra.ancho], true) : obra.alto + ' × ' + obra.ancho + ' cm';
    Object.keys(MISMO).forEach(function (dato) {
      MISMO[dato].forEach(function (id) {
        var campo = $(id);
        if (!campo) return;
        if (typeof obra[dato] === 'string' && obra[dato]) { campo.value = obra[dato]; campo.dataset.tocado = '1'; }
        campo.addEventListener('input', function () {
          // Kept in centimetres, whatever it was written in.
          obra[dato] = U && U.k(campo) !== 1 ? String(Math.round(numero(id) * 10) / 10 || '') : campo.value;
          if (dato === 'alto' || dato === 'ancho') delete obra.medidas;
          try { localStorage.setItem('makwin-obra', JSON.stringify(obra)); } catch (e) { /* nothing kept, nothing lost */ }
        });
      });
    });
  }
  // Inside TikTok, Instagram and the like a page cannot print nor save files.
  var dentroDeApp = /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance|Snapchat|Twitter/i.test(navigator.userAgent);

  /* ---------- the price ---------- */
  function calculadora() {
    var euros = $('c-moneda') ? window.makwinUtil.moneda($('c-moneda'), function () { haz(); }) : function (n) { return Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + '\u00a0€'; };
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

    // The canvas on a wall, to scale with somebody 1,80 m tall, thinking what to ask for it.
    var pared = window.makwinPared($('pared'), 'piensa'), SUELO = pared.SUELO, tocado = false, donde = [0, 0];
    function cuelga(alto, ancho) {
      // Whatever its size it fits on the wall: a mural makes the person small.
      var k = Math.min(1.08, 200 / Math.max(alto + 14, 185), 262 / Math.max(ancho, 1)), h = alto * k, w = ancho * k;
      var x = Math.max(120 * Math.min(1, k + 0.12), 252 - w / 2), y = Math.min(SUELO - 150 * k - h / 2, SUELO - h - 14 * k);
      if (x + w > 392) x = 392 - w;
      y = Math.max(y, 16);
      pared.cuelga(x, y, w, h);
      pared.cota(alto && ancho ? por(alto, ancho) : '', x + w / 2, y - 7);
      pared.gente(Math.max(34 * k + 4, x - 62 * k), k);
      donde = [x + w / 2, Math.min(y + h + 13, SUELO - 34)];
    }
    pared.cuadro('/guias/img/ventana.webp');
    abre($('c-foto'), 1200, function (img, w, h) {
      var c = document.createElement('canvas');
      c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      c.toBlob(function (blob) {
        pared.cuadro(URL.createObjectURL(blob));
        $('c-foto').parentNode.querySelector('span').textContent = T('Cambiar foto');
        // The example measures take the shape of the photo; the ones somebody wrote are left alone.
        if (!tocado) { var pon = function (id, cm) { $(id).value = Math.round(cm / (U ? U.k($(id)) : 1)); }; pon('c-alto', h > w ? 70 : 70 * h / w); pon('c-ancho', h > w ? 70 * w / h : 70); haz(); }
        cuenta('calculadora-foto');
      }, 'image/jpeg', 0.9);
    });

    // Prices people really put: 183 becomes 185, 1.013 becomes 1.020.
    function redondo(n) { var paso = n < 100 ? 1 : n < 500 ? 5 : n < 2000 ? 10 : 50; return Math.ceil(n / paso - 1e-9) * paso; }
    function haz() {
      var alto = numero('c-alto'), ancho = numero('c-ancho'), horas = numero('c-horas'), hora = numero('c-hora'), material = numero('c-material');
      var refSuma = numero('c-ref-alto') + numero('c-ref-ancho'), refPrecio = numero('c-ref-precio');
      var tamano = refSuma && refPrecio ? (alto + ancho) * refPrecio / refSuma : 0, minimo = horas * hora + material;
      var parte = Math.min(numero('c-comision'), 95) / 100, tuyo = Math.max(tamano, minimo);
      cuelga(alto, ancho);
      rueda('r-precio', tuyo ? redondo(tuyo / (1 - parte)) : 0);
      pared.etiqueta(tuyo && alto && ancho ? euros(redondo(tuyo / (1 - parte))) : '', donde[0], donde[1]);
      var dice = [];
      if (!tuyo) dice.push(T('Pon tus horas y tus materiales, y te digo cuánto pedir.'));
      else {
        dice.push(minimo ? T('Tu trabajo y los materiales suman {0}: por debajo de eso pierdes dinero.', euros(minimo)) : T('Faltan tus horas para saber si cubre tu trabajo.'));
        if (tamano >= minimo && tamano) dice.push(T('Por el tamaño, un cuadro así se paga a unos {0}.', euros(tamano)));
        else if (tamano) dice.push(T('Los cuadros parecidos se pagan a unos {0}, menos de lo que te cuesta. Prueba un formato más rápido o sube poco a poco.', euros(tamano)));
        if (parte) dice.push(T('Quien lo venda se queda {0} y a ti te llegan {1}.', euros(redondo(tuyo / (1 - parte)) * parte), euros(redondo(tuyo / (1 - parte)) * (1 - parte))));
        if (!tamano) dice.push(T('Si sabes por cuánto se vendió uno parecido, añádelo.'));
      }
      $('r-consejo').textContent = dice.join(' ');
    }
    haz();
    document.querySelector('[data-util="calculadora"] form').addEventListener('input', function (e) { if (/^c-(alto|ancho)$/.test(e.target.id)) tocado = true; haz(); cuenta('calculadora'); });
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
      if (U) return U.por(['f-alto', 'f-ancho', 'f-fondo'].map(numero).filter(Boolean), true);
      var t = [v('f-alto'), v('f-ancho'), v('f-fondo')].filter(Boolean).map(function (n) { return n.replace('.', ','); });
      return t.length ? t.join(' × ') + ' cm' : '';
    }
    function lineas() {
      var copia = v('f-edicion');
      return [
        v('f-autor'),
        [v('f-titulo'), v('f-ano')],
        v('f-tecnica'),
        [medidas(), copia ? T('Edición {0}', copia) : ''].filter(Boolean).join('. '),
      ];
    }
    function pinta() {
      var l = lineas(), alguna = l[0] || l[1][0] || l[1][1] || l[2] || l[3];
      var ver = alguna ? l : ['Marta Gil', [T('Ventana de la cocina'), '2026'], T('Acrílico sobre lienzo'), por(50, 70)];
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
      var label = this.querySelector('span'), before = T('Copiar la ficha');
      var plain = lineas().map(function (d) { return Array.isArray(d) ? d.filter(Boolean).join(', ') : d; }).filter(Boolean).join('\n');
      var say = function (words) {
        label.style.opacity = 0;
        setTimeout(function () { label.textContent = words; label.style.opacity = 1; }, 200);
      };
      if (!plain) { say(T('Rellena algo primero')); setTimeout(function () { say(before); }, 2200); return; }
      navigator.clipboard.writeText(plain).then(function () { say(T('Copiada')); }, function () { say(T('No se ha podido copiar')); });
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
      hoja.appendChild(texto('h3', T('Certificado de autenticidad')));
      if (v('t-numero')) hoja.appendChild(texto('p', T('N.º {0}', v('t-numero')), 'papel-num'));
      var marco = document.createElement('div');
      marco.className = 'papel-foto';
      if (foto) {
        var img = new Image();
        img.src = foto;
        img.alt = v('t-titulo') || T('La obra');
        marco.appendChild(img);
      } else marco.textContent = T('La foto de tu obra');
      hoja.appendChild(marco);
      var dl = document.createElement('dl');
      [['Artista', 't-autor'], ['Título', 't-titulo'], ['Año', 't-ano'], ['Técnica', 't-tecnica'], ['Medidas', 't-medidas'], ['Edición', 't-edicion'], ['Firma', 't-firma']].forEach(function (d) {
        var dicho = v(d[1]);
        dl.appendChild(texto('dt', T(d[0])));
        dl.appendChild(texto('dd', dicho || $(d[1]).placeholder, dicho ? '' : 'vacio'));
      });
      hoja.appendChild(dl);
      hoja.appendChild(texto('p', T('Certifico que la obra descrita en este documento es original y la he hecho yo. Los derechos de reproducción siguen siendo del artista.'), 'papel-dice'));
      var firma = document.createElement('div');
      firma.className = 'papel-firma';
      firma.appendChild(texto('span', v('t-lugar') || $('t-lugar').placeholder, v('t-lugar') ? '' : 'vacio'));
      firma.appendChild(texto('span', T('Firma')));
      hoja.appendChild(firma);
      papel.replaceChildren(hoja);
    }
    $('t-lugar').placeholder = T('Valencia, {0}', new Date().toLocaleDateString(LOCAL, { day: 'numeric', month: 'long', year: 'numeric' }));
    pinta();
    document.querySelector('[data-util="certificado"] form').addEventListener('input', function () { pinta(); cuenta('certificado'); });
    $('t-foto').addEventListener('change', function () {
      if (foto) URL.revokeObjectURL(foto);
      foto = this.files && this.files[0] ? URL.createObjectURL(this.files[0]) : null;
      pinta();
      var words = this.parentNode.querySelector('span');
      words.style.opacity = 0;
      setTimeout(function () { words.textContent = T(foto ? 'Cambiar foto' : 'Elegir la foto'); words.style.opacity = 1; }, 200);
    });
    $('t-imprimir').addEventListener('click', function () {
      cuenta('certificado-imprimir');
      if (dentroDeApp) { $('t-aviso').hidden = false; return; }
      // What was left empty stays blank on paper: an example must never be signed by mistake.
      papel.querySelectorAll('.vacio').forEach(function (el) { el.textContent = '\u00a0'; });
      imprime();
    });
    window.addEventListener('afterprint', pinta);
  }

  function elige(grupo, cuando) {
    grupo.addEventListener('click', function (e) {
      var boton = e.target.closest('button');
      if (!boton) return;
      grupo.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === boton)); });
      cuando(boton);
    });
  }
  /** Reads a picture from the phone, no bigger than `lado`, upright. */
  function abre(input, lado, listo) {
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
        listo(img, Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k));
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { URL.revokeObjectURL(url); input.value = ''; input.setCustomValidity(T('Esa imagen no se puede abrir. Prueba con una JPG o PNG.')); input.reportValidity(); input.setCustomValidity(''); };
      img.src = url;
    });
  }
  /** Our own painting, to see what the tool does before trusting it with a photo. */
  function ejemplo(listo) {
    var img = new Image();
    img.onload = function () { listo(img); };
    img.src = '/guias/img/ventana.webp';
  }
  function copia(words, boton) {
    navigator.clipboard.writeText(words).then(function () {
      boton.classList.add('copiado');
      setTimeout(function () { boton.classList.remove('copiado'); }, 1400);
    }, function () { /* the code is written there anyway */ });
  }

  /* ---------- the verses ---------- */
  function silabas() {
    var caja = $('s-texto'), lista = $('s-versos'), rotas = {};
    var NOMBRES = { 5: 'pentasílabo', 6: 'hexasílabo', 7: 'heptasílabo', 8: 'octosílabo', 9: 'eneasílabo', 10: 'decasílabo', 11: 'endecasílabo', 12: 'dodecasílabo', 14: 'alejandrino' };
    function pinta() {
      var propio = !!caja.value.trim(), lineas = (propio ? caja.value : caja.placeholder).split('\n'), cuentas = [];
      lista.replaceChildren();
      lista.classList.toggle('ejemplo', !propio);
      lineas.forEach(function (linea) {
        var v = window.makwinSilabas.verso(linea, rotas[linea]);
        if (!v) return;
        cuentas.push(v.total);
        var fila = document.createElement('div');
        fila.className = 'verso';
        var texto1 = document.createElement('p');
        v.trozos.forEach(function (trozo, i) {
          if (i) texto1.appendChild(document.createTextNode(trozo.palabra ? '  ' : '·'));
          trozo.partes.forEach(function (parte) {
            if (parte.t) { texto1.appendChild(document.createTextNode(parte.t)); return; }
            var union = texto('button', parte.rota ? '|' : '‿', 'union');
            union.type = 'button';
            union.setAttribute('aria-label', parte.rota ? 'Volver a unir' : 'Separar estas dos vocales');
            union.addEventListener('click', function () {
              var ya = rotas[linea] || [];
              rotas[linea] = parte.rota ? ya.filter(function (u) { return u !== parte.une; }) : ya.concat(parte.une);
              pinta();
            });
            texto1.appendChild(union);
          });
        });
        var cuantas = texto('strong', String(v.total));
        fila.appendChild(cuantas);
        var lado = document.createElement('div');
        lado.appendChild(texto1);
        lado.appendChild(texto('span', (NOMBRES[v.total] || '') + (v.ajuste ? (NOMBRES[v.total] ? ' · ' : '') + v.sonidos + (v.ajuste > 0 ? ' + 1, acaba en aguda' : ' − 1, acaba en esdrújula') : '')));
        fila.appendChild(lado);
        lista.appendChild(fila);
      });
      var iguales = cuentas.length > 1 && cuentas.every(function (n) { return n === cuentas[0]; });
      $('s-resumen').textContent = (cuentas.length > 1 ? (iguales ? 'Todos los versos miden ' + cuentas[0] + '. ' : 'Miden distinto: ' + cuentas.join(', ') + '. ') : '') + '¿No lo lees así? Toca el arco ‿ para separar dos palabras.';
    }
    caja.addEventListener('input', function () {
      caja.style.height = 'auto';
      caja.style.height = caja.scrollHeight + 2 + 'px';
      pinta(); cuenta('silabas');
    });
    pinta();
  }

  /* ---------- the grid ---------- */
  function cuadricula() {
    var lienzo = $('q-lienzo'), c = lienzo.getContext('2d'), foto = null, color = '#ffffff';
    var caja = document.querySelector('[data-util="cuadricula"]');
    function pinta(hasta) {
      if (!foto) return;
      // `hasta` 0 → 1: the lines being drawn, one after another, when somebody arrives.
      var t = typeof hasta === 'number' ? hasta : 1;
      var n = Math.max(1, Math.min(40, Math.round(numero('q-columnas')) || 1)), lado = lienzo.width / n, papel = numero('q-papel');
      c.drawImage(foto.img, 0, 0, lienzo.width, lienzo.height);
      c.strokeStyle = color;
      c.lineWidth = Math.max(1.5, lienzo.width / 500);
      c.beginPath();
      var filas = Math.ceil(lienzo.height / lado - 0.01) - 1, todas = n - 1 + filas, i = 0;
      var parte = function () { var p = Math.min(1, Math.max(0, t * (todas + 3) - i++) / 4); return 1 - Math.pow(1 - p, 3); };
      for (var x = 1; x < n; x++) { c.moveTo(x * lado, 0); c.lineTo(x * lado, lienzo.height * parte()); }
      for (var y = 1; y <= filas; y++) { c.moveTo(0, y * lado); c.lineTo(lienzo.width * parte(), y * lado); }
      c.stroke();
      $('q-como').textContent = papel ? T('En el papel, dibuja cuadros de {0}: {1} a lo ancho y {2} a lo alto. El dibujo te medirá {3}.', mide(papel / n), n, Math.ceil(lienzo.height / lado - 0.01), por(papel, papel * lienzo.height / lienzo.width)) : '';
    }
    var turno = 0;
    function dibujate() {
      var yo = ++turno, start = null;
      if (quieto) { pinta(); return; }
      // The picture is there at once; if the drawing of the lines never runs, they are put anyway.
      pinta(0);
      setTimeout(function () { if (yo === turno) pinta(); }, 2200);
      requestAnimationFrame(function paso(ahora) {
        if (yo !== turno) return;
        if (start === null) start = ahora;
        var p = Math.min(1, (ahora - start) / 1500);
        pinta(p);
        if (p < 1) requestAnimationFrame(paso);
      });
    }
    abre($('q-foto'), 2000, function (img, w, h) { lienzo.width = w; lienzo.height = h; foto = { img: img }; caja.classList.remove('ejemplo'); caja.classList.add('con-foto'); dibujate(); cuenta('cuadricula'); });
    ejemplo(function (img) { if (foto) return; lienzo.width = img.naturalWidth; lienzo.height = img.naturalHeight; foto = { img: img }; caja.classList.add('ejemplo'); dibujate(); });
    caja.querySelector('form').addEventListener('input', function () { turno++; pinta(); });
    elige(caja.querySelector('.opciones'), function (b) { color = b.dataset.linea; dibujate(); });
    $('q-guardar').addEventListener('click', function () {
      cuenta('cuadricula-guardar');
      if (dentroDeApp) $('q-aviso').hidden = false;
      lienzo.toBlob(function (blob) {
        var file = new File([blob], T('foto-con-cuadricula.jpg'), { type: 'image/jpeg' });
        // On a phone this is how a picture gets to the photo roll.
        if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/jpeg', 0.92);
    });
  }

  /* ---------- the colours ---------- */
  function paleta() {
    var lienzo = $('p-lienzo'), c = lienzo.getContext('2d', { willReadFrequently: true }), cuantos = 6, puntos = null, tocado = null;
    var caja = document.querySelector('[data-util="paleta"]');
    var hex = function (p) { return '#' + p.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('').toUpperCase(); };
    // Compared as the eye does (OKLab), with hue counting more than light: a blue dress in a dark
    // green garden is its own colour, not one more shade.
    function ojo(p) {
      var l = p.map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      var a = Math.cbrt(0.4122214708 * l[0] + 0.5363325363 * l[1] + 0.0514459929 * l[2]), b = Math.cbrt(0.2119034982 * l[0] + 0.6806995451 * l[1] + 0.1073969566 * l[2]), c2 = Math.cbrt(0.0883024619 * l[0] + 0.2817188376 * l[1] + 0.6299787005 * l[2]);
      return [0.45 * (0.2104542553 * a + 0.793617785 * b - 0.0040720468 * c2), 1.9779984951 * a - 2.428592205 * b + 0.4505937099 * c2, 0.0259040371 * a + 0.7827717662 * b - 0.808675766 * c2];
    }
    var lejos = function (a, b) { var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return x * x + y * y + z * z; };
    function lee() {
      var k = Math.min(1, 110 / Math.max(lienzo.width, lienzo.height)), peq = document.createElement('canvas');
      peq.width = Math.max(1, Math.round(lienzo.width * k)); peq.height = Math.max(1, Math.round(lienzo.height * k));
      var p = peq.getContext('2d');
      p.fillStyle = '#fff'; p.fillRect(0, 0, peq.width, peq.height);
      p.drawImage(lienzo, 0, 0, peq.width, peq.height);
      var d = p.getImageData(0, 0, peq.width, peq.height).data;
      puntos = [];
      for (var i = 0; i < d.length; i += 4) { var q = [d[i], d[i + 1], d[i + 2]]; puntos.push({ rgb: q, ojo: ojo(q) }); }
    }
    function agrupa(n) {
      // Looks for more groups than asked, joins the ones that look alike, and keeps the biggest,
      // with some advantage for vivid ones: they are few points and what one remembers.
      var k = Math.max(16, n * 2), centros = [puntos[0].ojo], cerca = puntos.map(function (p) { return lejos(p.ojo, centros[0]); });
      while (centros.length < k) {
        var mejor = 0;
        cerca.forEach(function (v, i) { if (v > cerca[mejor]) mejor = i; });
        if (cerca[mejor] < 0.0004) break;
        centros.push(puntos[mejor].ojo);
        puntos.forEach(function (p, i) { cerca[i] = Math.min(cerca[i], lejos(p.ojo, puntos[mejor].ojo)); });
      }
      var grupos;
      for (var vuelta = 0; vuelta < 10; vuelta++) {
        grupos = centros.map(function () { return { o: [0, 0, 0], c: [0, 0, 0], n: 0 }; });
        puntos.forEach(function (p) {
          var m = 0, d = Infinity;
          for (var i = 0; i < centros.length; i++) { var x = lejos(p.ojo, centros[i]); if (x < d) { d = x; m = i; } }
          var g = grupos[m]; g.n++;
          for (var e = 0; e < 3; e++) { g.o[e] += p.ojo[e]; g.c[e] += p.rgb[e]; }
        });
        centros = centros.map(function (q, i) { return grupos[i].n ? grupos[i].o.map(function (v) { return v / grupos[i].n; }) : q; });
      }
      grupos = grupos.filter(function (g) { return g.n >= puntos.length * 0.002; });
      var medio = function (g) { return g.o.map(function (v) { return v / g.n; }); };
      var viveza = function (g) { var m = medio(g); return Math.sqrt(m[1] * m[1] + m[2] * m[2]); };
      while (grupos.length > 1) {
        var par = null, junto = grupos.length > n * 1.5 ? Infinity : 0.0012;
        for (var a = 0; a < grupos.length; a++) for (var b = a + 1; b < grupos.length; b++) { var x = lejos(medio(grupos[a]), medio(grupos[b])); if (x < junto) { junto = x; par = [a, b]; } }
        if (!par) break;
        var g1 = grupos[par[0]], g2 = grupos.splice(par[1], 1)[0];
        g1.n += g2.n;
        for (var e2 = 0; e2 < 3; e2++) { g1.o[e2] += g2.o[e2]; g1.c[e2] += g2.c[e2]; }
      }
      var peso = function (g) { return Math.sqrt(g.n) * (1 + 9 * viveza(g)); };
      return grupos.sort(function (x, y) { return peso(y) - peso(x); }).slice(0, n).map(function (g) { return { color: g.c.map(function (v) { return v / g.n; }), parte: g.n / puntos.length }; }).sort(function (x, y) { return y.parte - x.parte; });
    }
    function muestra(q, pie) {
      var b = document.createElement('button'), codigo = hex(q);
      b.type = 'button';
      b.className = 'muestra';
      b.setAttribute('aria-label', T('Copiar {0}', codigo));
      var mancha = document.createElement('i');
      mancha.style.background = codigo;
      b.appendChild(mancha);
      b.appendChild(texto('strong', codigo));
      b.appendChild(texto('span', pie));
      b.addEventListener('click', function () { copia(codigo, b); });
      return b;
    }
    function pinta() {
      if (!puntos) return;
      $('p-muestras').replaceChildren.apply($('p-muestras'), (tocado ? [muestra(tocado, T('El que has tocado'))] : []).concat(agrupa(cuantos).map(function (q) { return muestra(q.color, Math.max(1, Math.round(q.parte * 100)) + ' %'); })));
    }
    abre($('p-foto'), 1400, function (img, w, h) { lienzo.width = w; lienzo.height = h; c.drawImage(img, 0, 0, w, h); tocado = null; caja.classList.remove('ejemplo'); caja.classList.add('con-foto'); lee(); pinta(); cuenta('paleta'); });
    ejemplo(function (img) { if (puntos) return; lienzo.width = img.naturalWidth; lienzo.height = img.naturalHeight; c.drawImage(img, 0, 0); caja.classList.add('ejemplo'); lee(); pinta(); });
    elige(caja.querySelector('.opciones'), function (b) { cuantos = Number(b.dataset.cuantos); pinta(); });
    lienzo.addEventListener('click', function (e) {
      var r = lienzo.getBoundingClientRect();
      var d = c.getImageData(Math.floor((e.clientX - r.left) / r.width * lienzo.width), Math.floor((e.clientY - r.top) / r.height * lienzo.height), 1, 1).data;
      tocado = [d[0], d[1], d[2]];
      pinta();
    });
  }

  /* ---------- an open call in your own calendar, with a warning three days before ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.recordar');
    if (!b) return;
    cuenta('convocatorias-calendario');
    if (dentroDeApp) { b.textContent = 'Abre la página en tu navegador'; return; }
    var limpio = function (t) { return t.replace(/([\\;,])/g, '\\$1'); }, dia = b.dataset.dia.replace(/-/g, '');
    var otro = new Date(b.dataset.dia + 'T12:00:00Z'); otro.setUTCDate(otro.getUTCDate() + 1);
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MAKWIN//Convocatorias//ES', 'BEGIN:VEVENT', 'UID:' + dia + '-' + encodeURIComponent(b.dataset.nombre).slice(0, 40) + '@makwin.art', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + dia, 'DTEND;VALUE=DATE:' + otro.toISOString().slice(0, 10).replace(/-/g, ''), 'SUMMARY:' + limpio('Cierra: ' + b.dataset.nombre), 'DESCRIPTION:' + limpio('Bases: ' + b.dataset.bases), 'URL:' + b.dataset.bases, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + limpio('Quedan 3 días: ' + b.dataset.nombre), 'TRIGGER:-P3D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'convocatoria.ics';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  });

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
  recuerda();
  if (U) U.empieza();
  if (document.querySelector('[data-util="silabas"]')) silabas();
  if (document.querySelector('[data-util="cuadricula"]')) cuadricula();
  if (document.querySelector('[data-util="paleta"]')) paleta();
  if (document.querySelector('.filtro')) filtro(document.querySelector('.filtro'));
  if (document.querySelector('[data-util="calculadora"]')) calculadora();
  if (document.querySelector('[data-util="ficha"]')) ficha();
  if (document.querySelector('[data-util="certificado"]')) certificado();
})();
