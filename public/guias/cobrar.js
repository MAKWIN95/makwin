// How much to charge: a drawing (as a whole price list), editing a video, a mural. The sums live
// apart from the page so that they can be tested.
(function (root) {
  'use strict';

  /* ---------- the sums ---------- */
  // Twice the paper is not twice the work: a face takes its time at any size.
  var PAPEL = [['A5', 0.6], ['A4', 1], ['A3', 1.7], ['A2', 2.8]];
  var DIGITAL = [['Busto', 1], ['Medio cuerpo', 1.5], ['Cuerpo entero', 2], ['Con fondo', 3]];
  var CARAS = [1, 1.7, 2.4];
  /** Hours of one drawing → what each size costs with one, two and three figures. */
  function lista(d) {
    return (d.digital ? DIGITAL : PAPEL).map(function (fila) {
      return { nombre: fila[0], precios: CARAS.map(function (k) { return (d.horas * fila[1] * k * d.hora + (d.digital ? 0 : d.material * fila[1])) * (1 + (d.empresa || 0) / 100); }) };
    });
  }
  // Hours to edit each finished minute. A long video asks less of each minute than a short one.
  var MONTAR = { sencillo: 0.3, medio: 0.7, animado: 2 };
  function video(d) {
    var k = MONTAR[d.tipo], ver = d.bruto / 60 * 1.2, montar = k * Math.min(d.minutos, 10) + k * 0.6 * Math.max(0, d.minutos - 10), resto = 1;
    var horas = d.horas || (d.minutos ? ver + montar + resto : 0);
    return { ver: ver, montar: montar, resto: resto, horas: horas, precio: horas * d.hora };
  }
  // Hours for each square metre. From 20 m² on, the brush gets bigger and each metre is quicker.
  var PINTAR = { sencillo: 1.5, medio: 3, detallado: 6 };
  function mural(d) {
    var metros = d.alto * d.ancho, k = PINTAR[d.tipo];
    var pintar = k * Math.min(metros, 20) + k * 0.6 * Math.max(0, metros - 20);
    var horas = d.horas || (metros ? pintar + d.boceto : 0);
    return { metros: metros, horas: horas, material: metros * d.material, precio: metros ? horas * d.hora + metros * d.material + d.extras : 0 };
  }
  root.makwinCobrar = { lista: lista, video: video, mural: mural };
  if (typeof document === 'undefined') return;

  /* ---------- the pages ---------- */
  var u = root.makwinUtil, $ = u.$, n = u.numero;
  var horasDe = function (h) { var r = h < 10 ? Math.round(h * 2) / 2 : Math.round(h); return n(r) + (r === 1 ? ' hora' : ' horas'); };

  function dibujo(caja) {
    var form = caja.querySelector('form'), dinero, que, primera = true;
    function datos() { return { digital: que() === 'digital', horas: u.campo('d-horas'), hora: u.campo('d-hora'), material: u.campo('d-material'), empresa: u.campo('d-empresa') }; }
    function pinta() {
      var d = datos(), filas = lista(d), tabla = $('d-lista'), hay = d.horas * d.hora + d.material > 0;
      u.rueda('d-precio', hay ? u.redondo(filas[d.digital ? 0 : 1].precios[0]) : 0, dinero);
      $('d-que').textContent = d.digital ? 'Por un busto digital, pide' : 'Por un A4 con una cara, pide';
      caja.classList.toggle('es-digital', d.digital);
      $('d-material').disabled = d.digital;
      $('d-horas-que').textContent = d.digital ? 'Un busto te lleva' : 'Un A4 te lleva';
      // Pesos have many figures: the sign is said once, above, and the numbers fit on a phone.
      var signo = u.MONEDAS[$('d-moneda').value].signo, sinSigno = function (p) { return signo === '€' ? p : p.replace(signo + '\u00a0', ''); };
      $('d-en').textContent = signo === '€' ? 'Tu lista' : 'En ' + signo;
      var cuerpo = document.createElement('tbody');
      filas.forEach(function (f) {
        var tr = document.createElement('tr'), th = u.texto('th', f.nombre);
        th.scope = 'row';
        tr.appendChild(th);
        f.precios.forEach(function (p) { tr.appendChild(u.texto('td', hay ? sinSigno(dinero(u.redondo(p))) : '–')); });
        cuerpo.appendChild(tr);
      });
      tabla.replaceChild(cuerpo, tabla.tBodies[0]);
      if (!primera) cuerpo.className = 'llega';
      primera = false;
      $('d-consejo').textContent = !hay ? 'Pon tus horas y lo que quieres ganar.' : d.digital ? '«Con fondo» es un cuerpo entero con un escenario detrás. Un color liso no cuenta.' : 'Los tamaños carta y doble carta van con el A4 y el A3. El envío y el marco se cobran aparte.';
    }
    que = u.elige($('d-tipo'), function () { pinta(); u.cuenta('dibujo'); });
    dinero = u.moneda($('d-moneda'), pinta);
    form.addEventListener('input', function () { pinta(); u.cuenta('dibujo'); });
    $('d-copiar').addEventListener('click', function () {
      var d = datos(), lineas = lista(d).map(function (f) { return f.nombre + ': ' + f.precios.map(function (p, i) { return (i + 1) + (d.digital ? (i ? ' personajes ' : ' personaje ') : (i ? ' caras ' : ' cara ')) + dinero(u.redondo(p)).replace(/\u00a0/g, ' '); }).join(' · '); });
      u.cuenta('dibujo-copiar');
      u.copia(this, ['Precios de mis dibujos', ''].concat(lineas, ['', 'Incluye dos cambios pequeños. La mitad al empezar y la otra mitad al terminar.' + (d.digital ? '' : ' El envío va aparte.')]).join('\n'), 'Copiada', 'No se ha podido copiar');
    });
    pinta();
  }

  function editar(caja) {
    var dinero, tipo;
    var datos = function () { return { minutos: u.campo('v-minutos'), bruto: u.campo('v-bruto'), tipo: tipo(), hora: u.campo('v-hora'), horas: u.campo('v-horas') }; };
    function pinta() {
      var d = datos(), v = video(d), dice = [];
      u.rueda('v-precio', u.redondo(v.precio), dinero);
      if (!v.precio) dice.push('Pon los minutos del vídeo y lo que quieres ganar por hora.');
      else {
        dice.push(d.horas ? 'Con tus ' + horasDe(d.horas) + ' de trabajo.' : 'Son unas ' + horasDe(v.horas) + ': ' + (v.ver >= 0.25 ? horasDe(Math.max(0.5, v.ver)) + ' viendo lo grabado, ' : '') + horasDe(Math.max(0.5, v.montar)) + ' montando y 1 hora entre exportar y cambios.');
        if (d.minutos > 1) dice.push('Sale a ' + dinero(u.redondo(v.precio) / d.minutos) + ' por minuto terminado.');
      }
      $('v-consejo').textContent = dice.join(' ');
      // The same kind of video, other lengths: the footage grows with it.
      var otros = $('v-otros');
      otros.replaceChildren.apply(otros, [1, 3, 5, 10, 20].map(function (m) {
        var li = document.createElement('li');
        li.appendChild(u.texto('span', m + ' min'));
        li.appendChild(u.texto('strong', d.hora ? dinero(u.redondo(video({ minutos: m, bruto: d.minutos ? d.bruto * m / d.minutos : m * 4, tipo: d.tipo, hora: d.hora }).precio)) : '–'));
        return li;
      }));
    }
    tipo = u.elige($('v-tipo'), function () { pinta(); u.cuenta('video'); });
    dinero = u.moneda($('v-moneda'), pinta);
    caja.querySelector('form').addEventListener('input', function () { pinta(); u.cuenta('video'); });
    pinta();
  }

  function pared(caja) {
    var dinero, tipo, NS = 'http://www.w3.org/2000/svg', svg = $('m-pared');
    function pieza(tag, attrs) { var el = document.createElementNS(NS, tag); for (var k in attrs) el.setAttribute(k, attrs[k]); svg.appendChild(el); return el; }
    var SUELO = 222;
    pieza('path', { class: 'suelo', d: 'M-600 ' + SUELO + 'H1000' });
    var muro = pieza('rect', { class: 'lienzo', rx: 1.5 }), cota = pieza('text', {});
    var alguien = pieza('g', { class: 'alguien' });
    alguien.innerHTML = '<circle cx="0" cy="-158.5" r="11.5" /><path d="M-13 -144H13Q19.5 -144 20 -138L23 -84Q23 -80 19.5 -80Q16.5 -80 16 -84L13.5 -122L13 -78L11 -3Q11 0 7.5 0Q4 0 3.5 -3L1.5 -72H-1.5L-3.5 -3Q-4 0 -7.5 0Q-11 0 -11 -3L-13 -78L-13.5 -122L-16 -84Q-16.5 -80 -19.5 -80Q-23 -80 -23 -84L-20 -138Q-19.5 -144 -13 -144Z" />';
    function dibuja(alto, ancho) {
      // To scale, in centimetres, with a person 1.70 m tall beside it.
      var a = Math.max(alto * 100, 1), w = Math.max(ancho * 100, 1), k = Math.min(1.1, 188 / Math.max(a, 172), 300 / w);
      muro.style.width = w * k + 'px'; muro.style.height = a * k + 'px';
      muro.style.x = 385 - w * k + 'px'; muro.style.y = SUELO - a * k + 'px';
      cota.setAttribute('x', 385 - w * k / 2); cota.setAttribute('y', SUELO - a * k - 8);
      cota.textContent = alto && ancho ? n(alto, 2) + ' × ' + n(ancho, 2) + ' m' : '';
      alguien.setAttribute('transform', 'translate(' + Math.max(24, 385 - w * k - 34) + ' ' + SUELO + ') scale(' + k + ')');
    }
    function pinta() {
      var d = { alto: u.campo('m-alto'), ancho: u.campo('m-ancho'), tipo: tipo(), hora: u.campo('m-hora'), material: u.campo('m-material'), boceto: u.campo('m-boceto'), extras: u.campo('m-extras'), horas: u.campo('m-horas') };
      var m = mural(d), dice = [];
      dibuja(d.alto, d.ancho);
      u.rueda('m-precio', u.redondo(m.precio), dinero);
      if (!m.precio) dice.push('Pon las medidas de la pared.');
      else {
        dice.push('Son ' + n(m.metros) + ' m², a ' + dinero(u.redondo(m.precio) / m.metros) + ' el metro.');
        dice.push((d.horas ? 'Con tus ' : 'Unas ') + horasDe(m.horas) + ' de trabajo' + (d.horas ? '' : ', contando el boceto') + (m.horas > 9 ? ': unos ' + n(Math.ceil(m.horas / 7), 0) + ' días' : '') + '.');
        if (!d.extras && d.alto > 2.7) dice.push('A esa altura hará falta andamio: súmalo en «Andamio, viaje…».');
      }
      $('m-consejo').textContent = dice.join(' ');
    }
    tipo = u.elige($('m-tipo'), function () { pinta(); u.cuenta('mural'); });
    dinero = u.moneda($('m-moneda'), pinta);
    caja.querySelector('form').addEventListener('input', function () { pinta(); u.cuenta('mural'); });
    pinta();
  }

  var de = function (cual) { return document.querySelector('[data-util="' + cual + '"]'); };
  if (de('dibujo')) dibujo(de('dibujo'));
  if (de('video')) editar(de('video'));
  if (de('mural')) pared(de('mural'));
})(typeof window === 'undefined' ? globalThis : window);
