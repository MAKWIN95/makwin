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
  var T = root.makwinT, U = root.makwinUnidad, u = root.makwinUtil, $ = u.$, n = u.numero;
  var horasDe = function (h) { var r = h < 10 ? Math.round(h * 2) / 2 : Math.round(h); return T(r === 1 ? '{0} hora' : '{0} horas', n(r)); };

  function dibujo(caja) {
    var form = caja.querySelector('form'), dinero, que, primera = true;
    function datos() { return { digital: que() === 'digital', horas: u.campo('d-horas'), hora: u.campo('d-hora'), material: u.campo('d-material'), empresa: u.campo('d-empresa') }; }
    function pinta() {
      var d = datos(), filas = lista(d), tabla = $('d-lista'), hay = d.horas * d.hora + d.material > 0;
      u.rueda('d-precio', hay ? u.redondo(filas[d.digital ? 0 : 1].precios[0]) : 0, dinero);
      $('d-que').textContent = T(d.digital ? 'Por un busto digital, pide' : 'Por un A4 con una cara, pide');
      caja.classList.toggle('es-digital', d.digital);
      $('d-material').disabled = d.digital;
      $('d-horas-que').textContent = T(d.digital ? 'Un busto te lleva' : 'Un A4 te lleva');
      // Pesos have many figures: the sign is said once, above, and the numbers fit on a phone.
      var signo = u.MONEDAS[$('d-moneda').value].signo, sinSigno = function (p) { return signo === '€' && !U ? p : p.replace(signo, '').trim(); };
      $('d-en').textContent = signo === '€' && !U ? 'Tu lista' : T('En {0}', signo);
      var cuerpo = document.createElement('tbody');
      filas.forEach(function (f) {
        var tr = document.createElement('tr'), th = u.texto('th', T(f.nombre));
        th.scope = 'row';
        tr.appendChild(th);
        f.precios.forEach(function (p) { tr.appendChild(u.texto('td', hay ? sinSigno(dinero(u.redondo(p))) : '–')); });
        cuerpo.appendChild(tr);
      });
      tabla.replaceChild(cuerpo, tabla.tBodies[0]);
      if (!primera) cuerpo.className = 'llega';
      primera = false;
      $('d-consejo').textContent = T(!hay ? 'Pon tus horas y lo que quieres ganar.' : d.digital ? '«Con fondo» es un cuerpo entero con un escenario detrás. Un color liso no cuenta.' : 'Los tamaños carta y doble carta van con el A4 y el A3. El envío y el marco se cobran aparte.');
    }
    que = u.elige($('d-tipo'), function () { pinta(); u.cuenta('dibujo'); });
    dinero = u.moneda($('d-moneda'), pinta);
    form.addEventListener('input', function () { pinta(); u.cuenta('dibujo'); });
    $('d-copiar').addEventListener('click', function () {
      var d = datos(), lineas = lista(d).map(function (f) { return T(f.nombre) + ': ' + f.precios.map(function (p, i) { return T(d.digital ? (i ? '{0} personajes' : '{0} personaje') : (i ? '{0} caras' : '{0} cara'), i + 1) + ' ' + dinero(u.redondo(p)).replace(/\u00a0/g, ' '); }).join(' · '); });
      u.cuenta('dibujo-copiar');
      u.copia(this, [T('Precios de mis dibujos'), ''].concat(lineas, ['', T('Incluye dos cambios pequeños. La mitad al empezar y la otra mitad al terminar.') + (d.digital ? '' : ' ' + T('El envío va aparte.'))]).join('\n'), T('Copiada'), T('No se ha podido copiar'));
    });
    pinta();
  }

  function editar(caja) {
    var dinero, tipo;
    var datos = function () { return { minutos: u.campo('v-minutos'), bruto: u.campo('v-bruto'), tipo: tipo(), hora: u.campo('v-hora'), horas: u.campo('v-horas') }; };
    function pinta() {
      var d = datos(), v = video(d), dice = [];
      u.rueda('v-precio', u.redondo(v.precio), dinero);
      if (!v.precio) dice.push(T('Pon los minutos del vídeo y lo que quieres ganar por hora.'));
      else {
        dice.push(d.horas ? T('Con tus {0} de trabajo.', horasDe(d.horas)) : T('Son unas {0}: {1}{2} montando y 1 hora entre exportar y cambios.', horasDe(v.horas), v.ver >= 0.25 ? T('{0} viendo lo grabado, ', horasDe(Math.max(0.5, v.ver))) : '', horasDe(Math.max(0.5, v.montar))));
        if (d.minutos > 1) dice.push(T('Sale a {0} por minuto terminado.', dinero(u.redondo(v.precio) / d.minutos)));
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
    var dinero, tipo, muro = root.makwinPared($('m-pared'), 'muralista'), SUELO = muro.SUELO;
    muro.cuadro('/guias/img/ventana.webp');
    function dibuja(alto, ancho) {
      // To scale, in centimetres, with a person 1.70 m tall beside it.
      var a = Math.max(alto * 100, 1), w = Math.max(ancho * 100, 1), k = Math.min(1.1, 186 / Math.max(a, 180), 300 / w);
      // The wall stands on the floor, a little behind the person.
      var x = 392 - w * k, y = SUELO - 12 - a * k;
      muro.cuelga(x, y, w * k, a * k, 0, true);
      muro.cota(alto && ancho ? U ? U.por([alto, ancho], false, 'm') : n(alto, 2) + ' × ' + n(ancho, 2) + ' m' : '', x + w * k / 2, y - 7);
      muro.gente(Math.max(30 * k + 4, x - 22 * k), k * 0.944);
    }
    function pinta() {
      var d = { alto: u.campo('m-alto'), ancho: u.campo('m-ancho'), tipo: tipo(), hora: u.campo('m-hora'), material: u.campo('m-material'), boceto: u.campo('m-boceto'), extras: u.campo('m-extras'), horas: u.campo('m-horas') };
      var m = mural(d), dice = [];
      dibuja(d.alto, d.ancho);
      u.rueda('m-precio', u.redondo(m.precio), dinero);
      if (!m.precio) dice.push(T('Pon las medidas de la pared.'));
      else {
        dice.push(U && U.pulgadas() ? T('Son {0} pies cuadrados, a {1} cada uno.', n(m.metros * 10.764, 0), dinero(u.redondo(m.precio) / m.metros / 10.764)) : T('Son {0} m², a {1} el metro.', n(m.metros), dinero(u.redondo(m.precio) / m.metros)));
        dice.push(T(d.horas ? 'Con tus {0} de trabajo{1}.' : 'Unas {0} de trabajo, contando el boceto{1}.', horasDe(m.horas), m.horas > 9 ? T(': unos {0} días', n(Math.ceil(m.horas / 7), 0)) : ''));
        if (!d.extras && d.alto > 2.7) dice.push(T('A esa altura hará falta andamio: súmalo en «Andamio, viaje…».'));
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
