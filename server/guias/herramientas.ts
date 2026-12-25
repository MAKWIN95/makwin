// The three tools inside the guides. Plain HTML: /guias/guias.js brings them to life, and nothing
// typed in them leaves the browser.

const campo = (id: string, label: string, attrs: string, suffix = '') =>
  `<div class="campo"><label for="${id}">${label}</label><div class="caja"><input id="${id}" name="${id}" ${attrs} />${suffix ? `<span aria-hidden="true">${suffix}</span>` : ''}</div></div>`;
const numero = (id: string, label: string, value: string, suffix: string, extra = '') =>
  campo(id, label, `type="text" inputmode="decimal" autocomplete="off" value="${value}" ${extra}`, suffix);

export const HERRAMIENTAS: Record<string, string> = {
  calculadora: `
<section class="util" data-util="calculadora" aria-labelledby="calc-titulo">
  <h2 id="calc-titulo">Calcula el precio de tu cuadro</h2>
  <div class="pared" aria-hidden="true"><svg id="pared" viewBox="0 0 400 226" preserveAspectRatio="xMidYMax meet"></svg></div>
  <form class="util-form">
    <fieldset><legend>Tu cuadro</legend>
      <div class="campos campos-calc">${numero('c-alto', 'Alto', '50', 'cm')}${numero('c-ancho', 'Ancho', '70', 'cm')}${numero('c-horas', 'Horas de trabajo', '12', 'h')}${numero('c-hora', 'Quieres ganar', '12', '€ / h')}${numero('c-material', 'Materiales', '35', '€')}</div>
    </fieldset>
    <fieldset><legend>Un cuadro parecido que se haya vendido <small>tuyo o de alguien con un recorrido como el tuyo</small></legend>
      <div class="campos campos-calc campos-ref">${numero('c-ref-precio', 'Se vendió por', '300', '€')}${numero('c-ref-alto', 'Alto', '40', 'cm')}${numero('c-ref-ancho', 'Ancho', '60', 'cm')}</div>
    </fieldset>
    <fieldset><legend>Si lo vende una galería o una web</legend>
      <div class="campos">${numero('c-comision', 'Se queda', '50', '%')}</div>
    </fieldset>
  </form>
  <div class="resultado" aria-live="polite">
    <div class="res res-grande"><span class="res-que">Precio por tamaño</span><output id="r-tamano">360 €</output><span class="res-como" id="r-tamano-como">(50 + 70) × 3,00 €</span></div>
    <div class="res"><span class="res-que">Tu mínimo</span><output id="r-minimo">179 €</output><span class="res-como" id="r-minimo-como">12 h × 12 € + 35 €</span></div>
    <div class="res"><span class="res-que">Con comisión</span><output id="r-publico">720 €</output><span class="res-como" id="r-publico-como">para que a ti te lleguen 360 €</span></div>
    <p class="res-consejo" id="r-consejo">El precio por tamaño cubre tu trabajo. Puedes pedirlo con tranquilidad.</p>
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
  <p class="util-nota">Lo que escribas y la foto se quedan en tu móvil u ordenador: no se envían a ningún sitio.</p>
  <form class="util-form">
    <div class="campos campos-texto">
      ${campo('t-autor', 'Tu nombre', 'type="text" autocomplete="name" maxlength="80" placeholder="Marta Gil"')}
      ${campo('t-titulo', 'Título de la obra', 'type="text" autocomplete="off" maxlength="120" placeholder="Ventana de la cocina"')}
      ${campo('t-ano', 'Año', 'type="text" autocomplete="off" maxlength="20" placeholder="2026"')}
      ${campo('t-tecnica', 'Técnica y soporte', 'type="text" autocomplete="off" maxlength="120" placeholder="Acrílico sobre lienzo"')}
      ${campo('t-medidas', 'Medidas (alto × ancho)', 'type="text" autocomplete="off" maxlength="60" placeholder="50 × 70 cm"')}
      ${campo('t-edicion', '¿Única o copia?', 'type="text" autocomplete="off" maxlength="60" placeholder="Obra única"')}
      ${campo('t-firma', 'Dónde está la firma', 'type="text" autocomplete="off" maxlength="80" placeholder="Abajo a la derecha"')}
      ${campo('t-numero', 'Número de certificado', 'type="text" autocomplete="off" maxlength="30" placeholder="2026-01"')}
      ${campo('t-lugar', 'Lugar y fecha', 'type="text" autocomplete="off" maxlength="80" placeholder="Valencia, 25 de diciembre de 2026"')}
      <div class="campo"><label for="t-foto">Foto de la obra</label><input id="t-foto" type="file" accept="image/*" /></div>
    </div>
  </form>
  <div class="papel" id="papel" aria-label="Así queda tu certificado"></div>
  <div class="util-botones"><button type="button" class="boton" id="t-imprimir">Imprimir o guardar en PDF</button></div>
</section>`,
};
