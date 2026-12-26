// The newer tools: how much to charge (drawing, video, mural), canvas sizes and print size. Plain
// HTML; the files in ARCHIVOS_NUEVOS bring them to life and nothing typed leaves the browser.

const campo = (id: string, label: string, attrs: string, suffix = '', clase = '') =>
  `<div class="campo${clase}"><label for="${id}" id="${id}-que">${label}</label><div class="caja"><input id="${id}" type="text" autocomplete="off" inputmode="decimal" ${attrs} />${suffix ? `<span aria-hidden="true">${suffix}</span>` : ''}</div></div>`;
const numero = (id: string, label: string, value: string, suffix: string, extra = '') => campo(id, label, `value="${value}" ${extra}`, suffix);
/** Money: `parte` is the example written in it, counted in hours of work, so it makes sense in any currency. */
const dinero = (id: string, label: string, value: string, parte: number | '', clase = '') =>
  `<div class="campo${clase}"><label for="${id}">${label}</label><div class="caja"><input id="${id}" type="text" autocomplete="off" inputmode="decimal" value="${value}" data-dinero="${parte}" /><span class="signo" aria-hidden="true">€</span></div></div>`;
export const MONEDAS: [string, string][] = [['EUR', '€ Euro'], ['MXN', '$ México'], ['ARS', '$ Argentina'], ['COP', '$ Colombia'], ['CLP', '$ Chile'], ['PEN', 'S/ Perú'], ['USD', 'US$ Dólar']];
const moneda = (id: string) =>
  `<div class="campo"><label for="${id}">Moneda</label><div class="caja"><select id="${id}">${MONEDAS.map(([code, name]) => `<option value="${code}">${name}</option>`).join('')}</select></div></div>`;
export const opciones = (id: string, label: string, items: [string, string][], pressed = 0) =>
  `<div class="opciones" id="${id}" role="group" aria-label="${label}">${items.map(([value, name], i) => `<button type="button" data-vale="${value}" aria-pressed="${i === pressed}">${name}</button>`).join('')}</div>`;
const resultado = (id: string, que: string, consejo: string, queId = '') =>
  `<div class="resultado" aria-live="polite"><div class="res res-grande"><span class="res-que"${queId ? ` id="${queId}"` : ''}>${que}</span><output id="${id}">–</output></div><p class="res-consejo" id="${consejo}"></p></div>`;
export const medidas = (list: string[]) =>
  `<div class="opciones" role="group" aria-label="Medidas corrientes">${list.map((m) => `<button type="button" data-medida="${m}" aria-pressed="false">${m.replace('x', ' × ')}</button>`).join('')}</div>`;

export const HERRAMIENTAS_NUEVAS: Record<string, string> = {
  dibujo: `
<section class="util" data-util="dibujo" aria-labelledby="dib-titulo">
  <h2 id="dib-titulo">Haz tu lista de precios</h2>
  <form class="util-form">
    ${opciones('d-tipo', 'Qué haces', [['papel', 'En papel'], ['digital', 'Digital']])}
    <div class="campos campos-calc">${numero('d-horas', 'Un A4 te lleva', '4', 'h')}${dinero('d-hora', 'Quieres ganar por hora', '15', 1)}${dinero('d-material', 'Papel y material', '4', 0.26, ' solo-papel')}${moneda('d-moneda')}</div>
    <details class="mas"><summary>¿Lo va a usar una empresa?</summary>
      <p class="util-nota">No es lo mismo un retrato para casa que un dibujo para una marca, una portada o una camiseta que se vende. Suma lo que creas justo: aquí se añade a toda la lista.</p>
      <div class="campos">${campo('d-empresa', 'Sumar', 'value="" placeholder="50"', '%')}</div>
    </details>
  </form>
  ${resultado('d-precio', 'Por un A4 con una cara, pide', 'd-consejo', 'd-que')}
  <table class="precios" id="d-lista"><thead><tr><th scope="col" id="d-en">Tu lista</th><th scope="col">1 cara</th><th scope="col">2 caras</th><th scope="col">3 caras</th></tr></thead><tbody></tbody></table>
  <div class="util-botones"><button type="button" class="boton" id="d-copiar"><span>Copiar mi lista</span></button></div>
</section>`,

  video: `
<section class="util" data-util="video" aria-labelledby="vid-titulo">
  <h2 id="vid-titulo">Calcula cuánto cobrar por editarlo</h2>
  <form class="util-form">
    <div class="campos campos-calc">${numero('v-minutos', 'El vídeo acabado dura', '10', 'min')}${numero('v-bruto', 'Te dan grabados', '40', 'min')}${dinero('v-hora', 'Quieres ganar por hora', '15', 1)}${moneda('v-moneda')}</div>
    ${opciones('v-tipo', 'Qué lleva', [['sencillo', 'Cortes y subtítulos'], ['medio', 'Música, planos y textos'], ['animado', 'Animaciones']], 1)}
    <details class="mas"><summary>Ya sé cuántas horas me va a llevar</summary>
      <div class="campos">${campo('v-horas', 'Horas en total', 'value=""', 'h')}</div>
    </details>
  </form>
  ${resultado('v-precio', 'Pide', 'v-consejo')}
  <h3>Lo mismo, con otra duración</h3>
  <ul class="otros" id="v-otros"></ul>
</section>`,

  mural: `
<section class="util" data-util="mural" aria-labelledby="mur-titulo">
  <h2 id="mur-titulo">Calcula el precio de tu mural</h2>
  <div class="pared" aria-hidden="true"><svg id="m-pared" viewBox="0 0 400 226" preserveAspectRatio="xMidYMax meet"></svg></div>
  <form class="util-form">
    <div class="campos campos-calc">${numero('m-alto', 'Alto', '2,5', 'm')}${numero('m-ancho', 'Ancho', '4', 'm')}${dinero('m-hora', 'Quieres ganar por hora', '20', 1.33)}${dinero('m-material', 'Pintura por metro', '8', 0.53)}${moneda('m-moneda')}</div>
    ${opciones('m-tipo', 'Cómo es el dibujo', [['sencillo', 'Formas y pocos colores'], ['medio', 'Con figuras'], ['detallado', 'Muy detallado']], 1)}
    <details class="mas"><summary>Andamio, viaje, boceto y tus horas</summary>
      <div class="campos">${dinero('m-extras', 'Andamio, grúa, viaje', '', '')}${numero('m-boceto', 'Boceto y visita', '6', 'h')}${campo('m-horas', 'Si sabes tus horas en total', 'value=""', 'h')}</div>
    </details>
  </form>
  ${resultado('m-precio', 'Pide', 'm-consejo')}
</section>`,

  lienzos: `
<section class="util" data-util="lienzos" aria-labelledby="lie-titulo">
  <h2 id="lie-titulo">Mira cómo es de grande</h2>
  <div class="pared" aria-hidden="true"><svg id="l-pared" viewBox="0 0 400 226" preserveAspectRatio="xMidYMax meet"></svg></div>
  <form class="util-form">
    ${medidas(['20x30', '30x40', '40x50', '50x70', '60x80', '70x100', '100x120'])}
    <div class="campos campos-calc">${numero('l-alto', 'Alto', '70', 'cm')}${numero('l-ancho', 'Ancho', '50', 'cm')}</div>
    <details class="mas"><summary>¿Lleva marco?</summary>
      <div class="campos">${campo('l-marco', 'El marco tiene de ancho', 'value="" placeholder="4"', 'cm')}</div>
    </details>
  </form>
  <div class="resultado" aria-live="polite"><div class="res res-grande"><output id="l-medida">70 × 50 cm</output></div><p class="res-consejo" id="l-consejo"></p></div>
  <ul class="datos" id="l-datos"></ul>
  <div class="util-botones"><button type="button" class="boton boton-suave" id="l-gira">Girar el lienzo</button></div>
</section>`,

  imprimir: `
<section class="util" data-util="imprimir" aria-labelledby="imp-titulo">
  <h2 id="imp-titulo">¿Hasta qué tamaño se ve bien?</h2>
  <form class="util-form">
    <label class="boton elige-foto"><input id="i-foto" class="sr" type="file" accept="image/*" /><span>Elegir mi foto</span></label>
    <p class="util-nota">La foto no se envía a ningún sitio: solo se cuentan sus píxeles.</p>
    <p class="util-nota aparte">O escribe sus píxeles:</p>
    <div class="campos campos-calc">${numero('i-ancho', 'Ancho', '4000', 'px')}${numero('i-alto', 'Alto', '3000', 'px')}</div>
  </form>
  <img class="foto-chica" id="i-ver" alt="" />
  <p class="util-nota util-aviso" id="i-aviso" hidden>Esta foto viene pequeña. WhatsApp y las redes las encogen: busca la original en el móvil o la cámara.</p>
  <div class="resultado" aria-live="polite"><div class="res res-grande"><span class="res-que">Nítida hasta</span><output id="i-medida">–</output></div><p class="res-consejo" id="i-consejo"></p></div>
  <ul class="otros" id="i-papeles"></ul>
  <details class="mas"><summary>Al revés: sé el tamaño y quiero los píxeles</summary>
    <div class="campos campos-calc">${numero('i-cm-ancho', 'Ancho', '30', 'cm')}${numero('i-cm-alto', 'Alto', '40', 'cm')}</div>
    <p class="util-nota" id="i-hace-falta"></p>
  </details>
</section>`,
};

/** What each tool loads, in order. */
const NECESITA: Record<string, string[]> = {
  dibujo: ['comun', 'cobrar'], video: ['comun', 'cobrar'], mural: ['comun', 'cobrar'], lienzos: ['comun', 'lienzos'], imprimir: ['comun', 'imprimir'],
  lugar: ['convocatorias'],
  'pt-silabas': ['comun', 'pt-silabas'], 'pt-preco': ['comun', 'pt-preco'], 'pt-grade': ['comun', 'pt-grade'],
};
export const ARCHIVOS_NUEVOS = ['/guias/nuevas.css', ...[...new Set(Object.values(NECESITA).flat())].map((name) => `/guias/${name}.js`)];

const usadas = (html: string) => [...new Set([...html.matchAll(/data-util="([a-z-]+)"/g)].flatMap((m) => NECESITA[m[1]] ?? []))];
/** The lines a page with one of these tools adds to its head and to its end; nothing for the rest. */
export const estiloDe = (html: string) => (usadas(html).length ? '<link rel="stylesheet" href="/guias/nuevas.css" />\n' : '');
/** `ya`: the ones the page has already loaded. */
export const scriptsDe = (html: string, ya: string[] = []) => usadas(html).filter((name) => !ya.includes(name)).map((name) => `<script src="/guias/${name}.js" defer></script>\n`).join('');
