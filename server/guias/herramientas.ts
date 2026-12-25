// The tools inside the guides. Plain HTML: /guias/guias.js brings them to life, and nothing
// typed in them leaves the browser.
import { escena } from './escenas';

const campo = (id: string, label: string, attrs: string, suffix = '') =>
  `<div class="campo"><label for="${id}">${label}</label><div class="caja"><input id="${id}" name="${id}" ${attrs} />${suffix ? `<span aria-hidden="true">${suffix}</span>` : ''}</div></div>`;
const numero = (id: string, label: string, value: string, suffix: string, extra = '') =>
  campo(id, label, `type="text" inputmode="decimal" autocomplete="off" value="${value}" ${extra}`, suffix);

export const HERRAMIENTAS: Record<string, string> = {
  calculadora: `
<section class="util" data-util="calculadora" aria-labelledby="calc-titulo">
  <h2 id="calc-titulo">Calcula el precio de tu cuadro</h2>
  <div class="pared"><svg id="pared" viewBox="0 0 400 226" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg><label class="tu-foto"><input id="c-foto" class="sr" type="file" accept="image/*" /><span>Cuelga el tuyo</span></label></div>
  <form class="util-form">
    <div class="campos campos-calc">${numero('c-alto', 'Alto', '50', 'cm')}${numero('c-ancho', 'Ancho', '70', 'cm')}${numero('c-horas', 'Horas de trabajo', '12', 'h')}${numero('c-hora', 'Quieres ganar', '12', '€ / h')}${numero('c-material', 'Materiales', '35', '€')}</div>
    <details class="mas"><summary>¿Sabes por cuánto se vendió un cuadro parecido?</summary>
      <p class="util-nota">Tuyo o de alguien que empieza como tú. Con ese dato el precio se ajusta a lo que se paga de verdad. Si no lo sabes, déjalo vacío.</p>
      <div class="campos campos-calc campos-ref">${numero('c-ref-precio', 'Se vendió por', '', '€')}${numero('c-ref-alto', 'Alto', '', 'cm')}${numero('c-ref-ancho', 'Ancho', '', 'cm')}</div>
    </details>
    <details class="mas"><summary>¿Lo vende una galería o una web?</summary>
      <div class="campos">${numero('c-comision', 'Se queda', '', '%', 'placeholder="50"')}</div>
    </details>
  </form>
  <div class="resultado" aria-live="polite">
    <div class="res res-grande"><span class="res-que">Pide</span><output id="r-precio">180 €</output></div>
    <p class="res-consejo" id="r-consejo"></p>
  </div>
</section>`,

  ficha: `
<section class="util" data-util="ficha" aria-labelledby="ficha-titulo">
  <h2 id="ficha-titulo">Escribe la ficha de tu obra</h2>
  <form class="util-form">
    <div class="campos campos-texto">
      ${campo('f-autor', 'Autor', 'type="text" autocomplete="name" maxlength="80" placeholder="Marta Gil"')}
      ${campo('f-titulo', 'Título', 'type="text" autocomplete="off" maxlength="120" placeholder="Ventana de la cocina"')}
      ${campo('f-ano', 'Año', 'type="text" autocomplete="off" maxlength="20" placeholder="2026"')}
      ${campo('f-tecnica', 'Técnica y soporte', 'type="text" autocomplete="off" maxlength="120" placeholder="Acrílico sobre lienzo"')}
      ${numero('f-alto', 'Alto', '', 'cm', 'placeholder="50"')}
      ${numero('f-ancho', 'Ancho', '', 'cm', 'placeholder="70"')}
      ${numero('f-fondo', 'Fondo, si tiene', '', 'cm')}
      ${campo('f-edicion', 'Copia, si hay varias', 'type="text" autocomplete="off" maxlength="20" placeholder="3/30"')}
    </div>
  </form>
  <div class="cartela" id="cartela" aria-live="polite"></div>
  <div class="util-botones"><button type="button" class="boton" id="f-copiar"><span>Copiar la ficha</span></button><button type="button" class="boton boton-suave" id="f-imprimir">Imprimir la cartela</button></div>
</section>`,

  certificado: `
<section class="util" data-util="certificado" aria-labelledby="cert-titulo">
  <h2 id="cert-titulo">Rellena tu certificado</h2>
  <p class="util-nota">No se envía nada: lo que escribas y la foto se quedan en tu móvil u ordenador.</p>
  <form class="util-form">
    <div class="campos campos-texto">
      ${campo('t-autor', 'Tu nombre', 'type="text" autocomplete="name" maxlength="80" placeholder="Marta Gil"')}
      ${campo('t-titulo', 'Título de la obra', 'type="text" autocomplete="off" maxlength="120" placeholder="Ventana de la cocina"')}
      ${campo('t-ano', 'Año', 'type="text" autocomplete="off" maxlength="20" placeholder="2026"')}
      ${campo('t-tecnica', 'Técnica y soporte', 'type="text" autocomplete="off" maxlength="120" placeholder="Acrílico sobre lienzo"')}
      ${campo('t-medidas', 'Medidas (alto × ancho)', 'type="text" autocomplete="off" maxlength="60" placeholder="50 × 70 cm"')}
      <div class="campo campo-foto"><span class="campo-que">Foto de la obra</span><label class="boton boton-suave elige-foto"><input id="t-foto" class="sr" type="file" accept="image/*" /><span>Elegir la foto</span></label></div>
    </div>
    <details class="mas"><summary>Más datos: copia, firma, número y fecha</summary><div class="campos campos-texto">
      ${campo('t-edicion', '¿Única o copia?', 'type="text" autocomplete="off" maxlength="60" placeholder="Obra única"')}
      ${campo('t-firma', 'Dónde está la firma', 'type="text" autocomplete="off" maxlength="80" placeholder="Abajo a la derecha"')}
      ${campo('t-numero', 'Número de certificado', 'type="text" autocomplete="off" maxlength="30" placeholder="2026-01"')}
      ${campo('t-lugar', 'Lugar y fecha', 'type="text" autocomplete="off" maxlength="80" placeholder="Valencia, 25 de diciembre de 2026"')}
    </div></details>
  </form>
  <div class="escritorio"><div class="papel" id="papel" aria-label="Así queda tu certificado"></div>${escena('lapiz', '', '260px')}</div>
  <div class="util-botones"><button type="button" class="boton" id="t-imprimir">Imprimir o guardar en PDF</button></div>
  <p class="util-nota util-aviso" id="t-aviso" hidden>Estás dentro de otra aplicación y aquí no se puede guardar. Toca los tres puntos y elige «Abrir en el navegador».</p>
</section>`,

  silabas: `
<section class="util" data-util="silabas" aria-labelledby="sil-titulo">
  <h2 id="sil-titulo">Cuenta las sílabas de tu poema</h2>
  <form class="util-form"><label class="sr" for="s-texto">Tu poema, un verso por línea</label>
    <textarea id="s-texto" rows="6" autocapitalize="sentences" spellcheck="false" placeholder="Volverán las oscuras golondrinas&#10;en tu balcón sus nidos a colgar"></textarea></form>
  <div class="versos" id="s-versos" aria-live="polite"></div>
  <p class="util-nota" id="s-resumen"></p>
</section>`,

  cuadricula: `
<section class="util" data-util="cuadricula" aria-labelledby="cua-titulo">
  <h2 id="cua-titulo">Pon una cuadrícula a tu foto</h2>
  <div class="muestra-util"><canvas id="q-lienzo" class="lienzo-util" width="720" height="514" role="img" aria-label="La foto con la cuadrícula encima"></canvas></div>
  <form class="util-form">
    <label class="boton elige-foto"><input id="q-foto" class="sr" type="file" accept="image/*" /><span>Elegir mi foto</span></label>
    <p class="util-nota">La foto no se envía a ningún sitio.</p>
    <div class="campos campos-calc">${numero('q-columnas', 'Cuadros a lo ancho', '6', '')}${numero('q-papel', 'Ancho de tu papel', '21', 'cm')}</div>
    <div class="opciones" role="group" aria-label="Color de las líneas"><button type="button" data-linea="#ffffff" aria-pressed="true">Blanca</button><button type="button" data-linea="#111111" aria-pressed="false">Negra</button><button type="button" data-linea="#e0332a" aria-pressed="false">Roja</button></div>
  </form>
  <p class="res-consejo" id="q-como" aria-live="polite"></p>
  <div class="util-botones"><button type="button" class="boton" id="q-guardar">Guardar la imagen</button></div>
  <p class="util-nota util-aviso" id="q-aviso" hidden>Si no se guarda, mantén el dedo sobre la imagen o abre esta página en tu navegador.</p>
</section>`,

  paleta: `
<section class="util" data-util="paleta" aria-labelledby="pal-titulo">
  <h2 id="pal-titulo">Saca los colores de una imagen</h2>
  <div class="muestra-util"><canvas id="p-lienzo" class="lienzo-util" width="720" height="514" role="img" aria-label="La imagen de la que salen los colores"></canvas></div>
  <div class="muestras" id="p-muestras" aria-live="polite"></div>
  <form class="util-form">
    <label class="boton elige-foto"><input id="p-foto" class="sr" type="file" accept="image/*" /><span>Elegir mi imagen</span></label>
    <p class="util-nota">La imagen no se envía a ningún sitio.</p>
    <div class="opciones" role="group" aria-label="Cuántos colores"><button type="button" data-cuantos="4" aria-pressed="false">4 colores</button><button type="button" data-cuantos="6" aria-pressed="true">6 colores</button><button type="button" data-cuantos="9" aria-pressed="false">9 colores</button></div>
  </form>
  <p class="util-nota">Toca un color para copiar su código. Toca la imagen para sacar el de ese punto.</p>
</section>`,
};
