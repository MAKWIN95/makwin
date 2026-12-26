// Open calls for artists (/convocatorias), in the order they close. The past ones go by themselves:
// the list is read again on every visit, with today's date in Madrid.

import { EDITOR, SITE, compartir, esc, invitacion, marco, type GuiasOpciones } from '../guias/pagina';
import { diaApertura } from '../../shared/lanzamiento';
import { ESCENAS, escena } from '../guias/escenas';
import { abiertas, cuandoCierra, diaDe, hoyEn, noches } from './abiertas';
import { CONVOCATORIAS, type Arte, type Convocatoria } from './lista';

export { abiertas, cuandoCierra };

export const CONVOCATORIAS_PATH = '/convocatorias';

const ARTES: Record<Arte, string> = { pintura: 'Pintura', ilustracion: 'Dibujo e ilustración', fotografia: 'Fotografía', escultura: 'Escultura', video: 'Vídeo y cortos', poesia: 'Poesía', musica: 'Música' };
const dia = diaDe;

function ficha(c: Convocatoria, hoy: string): string {
  const fila = (name: string, value?: string) => (value ? `<div><dt>${name}</dt><dd>${esc(value)}</dd></div>` : '');
  const left = noches(hoy, c.cierra), espera = Boolean(c.abre && c.abre > hoy), pronto = !espera && left <= 7;
  // The time left is what is seen first: a big number, and full ink in the last week.
  const cuenta = espera ? '' : left < 2 ? `<strong class="palabra">${left ? 'Mañana' : 'Hoy'}</strong>` : `<strong>${left}</strong><span>días</span>`;
  return `<li class="convo" data-artes="${c.artes.join(' ')}"${c.fuera ? ' data-fuera' : ''}>
    <p class="convo-dia${pronto ? ' pronto' : ''}">${cuenta}<time datetime="${c.cierra}">${espera ? cuandoCierra(c, hoy) : `${left < 2 ? '' : 'hasta el '}${dia(c.cierra)}`}</time></p>
    <h2>${esc(c.nombre)}</h2>
    ${c.premio ? `<p class="convo-premio">${esc(c.premio)}</p>` : ''}
    <p>${esc(c.que)}</p>
    <dl>${fila('Quién puede', c.quien)}</dl>
    <details class="mas"><summary>Qué cuesta, qué cedes y qué piden</summary><dl>${fila('Participar', c.coste)}${fila('Qué cedes', c.cedes)}${fila('IA', c.ia)}${fila('Cuándo', `${c.abre ? `Del ${dia(c.abre)} al` : 'Hasta el'} ${dia(c.cierra, true)}${c.hora ? `, a las ${c.hora}` : ''}`)}${fila('Ojo', c.ojo)}${fila('Organiza', c.organiza)}</dl></details>
    <p class="convo-pie"><a href="${esc(c.bases)}" target="_blank" rel="noopener nofollow">Ver las bases</a><button type="button" class="recordar" data-dia="${c.cierra}" data-nombre="${esc(c.nombre)}" data-bases="${esc(c.bases)}">Apuntar en mi calendario</button></p>
  </li>`;
}

export function paginaConvocatorias(opciones: GuiasOpciones, now: number = Date.now(), lista: Convocatoria[] = CONVOCATORIAS): string {
  const hoy = hoyEn(now);
  const open = abiertas(now, lista);
  const artes = (Object.keys(ARTES) as Arte[]).filter((arte) => open.some((c) => c.artes.includes(arte)));
  // In December, what is open closes next year, and that is the year people look for.
  const year = (open.length ? open[open.length - 1].cierra : hoy).slice(0, 4);
  const checked = lista.map((c) => c.comprobada).sort().reverse()[0];
  const descripcion = 'Concursos y premios abiertos para artistas de España y Latinoamérica: fecha, premio, quién puede y qué derechos cedes. Comprobados uno a uno.';
  const html = marco({
    titulo: `Convocatorias de arte ${year}: concursos de pintura, poesía, música, foto y vídeo abiertos`,
    descripcion,
    path: CONVOCATORIAS_PATH,
    tipo: 'website',
    clase: 'convocatorias',
    imagen: compartir('convocatorias'),
    datos: [{
      '@context': 'https://schema.org', '@type': 'ItemList', name: `Convocatorias de arte ${year}`, publisher: EDITOR, url: SITE + CONVOCATORIAS_PATH, numberOfItems: open.length,
      itemListElement: open.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.nombre, url: c.bases })),
    }],
    cuerpo: `
<main>
  <h1>Convocatorias de arte abiertas</h1>
  <p class="entrada">Comprobadas una a una en sus bases o en la página de quien organiza. Con lo que casi nadie mira: qué cedes al presentarte.</p>
  ${escena(...ESCENAS.convocatorias, '262px', true)}
  ${open.length ? `${artes.length > 1 ? `<div class="filtro" role="group" aria-label="Filtrar por arte"><button type="button" data-arte="" aria-pressed="true">Todas</button>${artes.map((a) => `<button type="button" data-arte="${a}" aria-pressed="false">${ARTES[a]}</button>`).join('')}</div>` : ''}
  <div class="lugar" data-util="lugar"><span id="lugar-que">Vives en</span><div class="opciones" id="lugar" role="group" aria-labelledby="lugar-que"><button type="button" data-vive="aqui" aria-pressed="true">España</button><button type="button" data-vive="fuera" aria-pressed="false">Otro país</button></div></div>
  <p class="entrada" id="lugar-nada" hidden>De ese arte no tenemos ahora ninguna abierta a tu país. Prueba con «Todas».</p>
  <ul class="convos">${open.map((c) => ficha(c, hoy)).join('\n')}</ul>
  <p class="guino">Para casi todas te pedirán el portfolio. <a href="${opciones.cerrada ? '#makwin' : '/registro'}">${opciones.cerrada ? `En MAKWIN podrás montarlo desde el ${diaApertura()}` : 'Móntalo en MAKWIN'}</a></p>` : '<p class="entrada">Ahora mismo no tenemos ninguna abierta que hayamos podido comprobar. Estamos leyendo las siguientes.</p>'}
  <p class="fecha revisadas">Última revisión, ${dia(checked, true)}. Las que cierran desaparecen solas. Confirma siempre en las bases.</p>
  <div class="texto">
    <h2>Antes de presentarte</h2>
    <ul>
      <li><strong>Lee qué pasa con la obra si ganas.</strong> En muchos concursos el premio es una compra: te dan el dinero y se quedan el cuadro. Si vale más que el premio, no te interesa.</li>
      <li><strong>Mira qué ceden los que no ganan.</strong> Que usen tu imagen para anunciar el premio es normal. Que puedan venderla o usarla para siempre, no.</li>
      <li><strong>«Inédita» quiere decir sin publicar.</strong> En muchos casos, tampoco en redes. Si no está claro, escribe y pregunta.</li>
      <li><strong>Suma los gastos.</strong> Marco, embalaje, envío de ida y de vuelta. Un concurso sin coste te puede salir por 80 €.</li>
      <li><strong>Ten la ficha y el portfolio hechos.</strong> Los piden casi todos: <a href="/guias/ficha-tecnica-obra">la ficha se escribe aquí</a> y <a href="/guias/portfolio-artistico">el portfolio, así</a>.</li>
    </ul>
    <p>¿Organizas una o has visto un error? Escríbenos a <a href="mailto:help@makwin.art">help@makwin.art</a>. No cobramos por salir en la lista.</p>
  </div>
  ${invitacion(opciones)}
</main>`,
  });
  // With nothing open there is nothing for a search engine to show.
  return open.length ? html : html.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n<meta name="robots" content="noindex" />');
}
