// The guides (/guias): pages that answer what artists type into a search engine. They are plain
// HTML served by middleware.ts, open to everyone even while the site is closed, so the search
// engines already know MAKWIN on opening day. No inline script or style.

import { MARK_CENTRE, MARK_PATH, MARK_STROKE } from '../../shared/logo';
import { GRUPOS, GUIAS, guiaPorSlug } from './indice';
import { HERRAMIENTAS } from './herramientas';
import { ARCHIVOS_NUEVOS, HERRAMIENTAS_NUEVAS, estiloDe, scriptsDe } from './herramientas-nuevas';
import { alternosDe } from './idiomas';
import { aHtml } from './texto';
import { HISTORIAS } from '../historias/indice';
import type { Guia } from './tipos';

export const SITE = 'https://www.makwin.art';
export const GUIAS_PATH = '/guias';
/** What the pages load. Part of the closed site's open files. */
export const GUIAS_FILES = ['/guias/guias.css', '/guias/guias.js', '/guias/silabas.js', '/guias/tema.js', ...ARCHIVOS_NUEVOS];

export const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** JSON inside a page: «<» is written so that no text can close the script. */
const jsonLd = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const dia = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });

const MARK = `<svg class="marca-m" viewBox="0 0 100 100" aria-hidden="true"><path d="${MARK_PATH}" fill="currentColor" stroke="currentColor" stroke-width="${MARK_STROKE}" stroke-linejoin="round" transform="translate(${50 - MARK_CENTRE.x} ${50 - MARK_CENTRE.y})"/></svg>`;

export interface GuiasOpciones {
  /** The site is still behind the countdown: the pages say when it opens instead of «entra». */
  cerrada: boolean;
}

export function marco(o: { titulo: string; descripcion: string; path: string; tipo: 'article' | 'website'; datos: unknown[]; cuerpo: string; clase: string; imagen?: string }): string {
  const url = SITE + o.path;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(o.titulo)} · MAKWIN</title>
<meta name="description" content="${esc(o.descripcion)}" />
<link rel="canonical" href="${url}" />
${alternosDe(o.path)}<meta name="theme-color" content="#f7f3ea" />
<meta property="og:site_name" content="MAKWIN" />
<meta property="og:type" content="${o.tipo}" />
<meta property="og:locale" content="es_ES" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${esc(o.titulo)}" />
<meta property="og:description" content="${esc(o.descripcion)}" />
<meta property="og:image" content="${o.imagen ? esc(o.imagen) : `${SITE}/compartir.png?v=3`}" />${o.imagen ? '' : '\n<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />'}
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/favicon.ico?v=3" sizes="16x16 32x32 48x48" />
<link rel="icon" href="/favicon.svg?v=3" type="image/svg+xml" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3" />
<link rel="stylesheet" href="/guias/guias.css" />
${estiloDe(o.cuerpo)}<script src="/guias/tema.js"></script>
${o.datos.map(jsonLd).join('\n')}
</head>
<body class="${o.clase}">
<header class="cabecera"><a class="marca" href="/">${MARK}<span>makwin</span></a><nav class="secciones" aria-label="Secciones">${HISTORIAS.length ? '<a href="/historias">Historias</a>' : ''}<a href="/convocatorias">Convocatorias</a><a href="${GUIAS_PATH}">Guías</a><button type="button" class="tema" id="tema" aria-label="Cambiar a oscuro"><svg viewBox="0 0 24 24" aria-hidden="true"><mask id="luna"><rect width="24" height="24" fill="#fff" /><circle class="tema-sombra" cx="12" cy="12" r="6.5" fill="#000" /></mask><circle class="tema-sol" cx="12" cy="12" r="8" fill="currentColor" mask="url(#luna)" /><g class="tema-rayos" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v2.2M12 20.3v2.2M1.5 12h2.2M20.3 12h2.2M4.6 4.6l1.5 1.5M17.9 17.9l1.5 1.5M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5" /></g></svg></button></nav></header>
${o.cuerpo}
<footer class="pie">
  <p>MAKWIN, la red social para artistas. Todo tu arte, en un enlace.</p>
  <nav aria-label="Legal"><a href="/condiciones">Condiciones</a><a href="/privacidad">Privacidad</a><a href="/cookies">Cookies</a><a href="/aviso-legal">Aviso legal</a></nav>
</footer>
${o.cuerpo.includes('data-util="silabas"') ? '<script src="/guias/silabas.js" defer></script>\n' : ''}<script src="/guias/guias.js" defer></script>
${scriptsDe(o.cuerpo)}</body>
</html>`;
}

const migas = (guia?: Guia) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'MAKWIN', item: `${SITE}/` },
    { '@type': 'ListItem', position: 2, name: 'Guías', item: SITE + GUIAS_PATH },
    ...(guia ? [{ '@type': 'ListItem', position: 3, name: guia.corto, item: `${SITE}${GUIAS_PATH}/${guia.slug}` }] : []),
  ],
});

export const EDITOR = { '@type': 'Organization', name: 'MAKWIN', url: `${SITE}/`, logo: `${SITE}/icon-512.png` };

/** One quiet line under the tool: what comes next for that work, without getting in the way. */
const guino = (texto: string, { cerrada }: GuiasOpciones) =>
  `<p class="guino">${esc(texto)} <a href="${cerrada ? '#makwin' : '/registro'}">${cerrada ? 'MAKWIN abre el 10 de enero' : 'Ponla en MAKWIN'}</a></p>`;

export const invitacion = ({ cerrada }: GuiasOpciones) => `
<aside class="invita" id="makwin">
  <h2>Tus obras, juntas y bien puestas</h2>
  <p>MAKWIN es una red solo para obras: pintura, ilustración, foto, música, poesía y vídeo. Con lo que subes montas tu portfolio y lo mandas en un enlace.</p>
  ${cerrada
    ? '<p class="invita-dia">Abrimos el domingo 10 de enero a las 20:00.</p><a class="boton" href="/">Crea tu cuenta con antelación</a>'
    : '<a class="boton" href="/registro">Crea tu cuenta</a>'}
</aside>`;

export function paginaGuia(guia: Guia, opciones: GuiasOpciones): string {
  const { html, apartados } = aHtml(guia.texto, { ...HERRAMIENTAS, ...HERRAMIENTAS_NUEVAS });
  const path = `${GUIAS_PATH}/${guia.slug}`;
  const indice = `<details class="indice"><summary>En esta guía</summary><ol>${apartados.map((a) => `<li><a href="#${a.id}">${esc(a.titulo)}</a></li>`).join('')}</ol></details>`;
  // Whoever comes for the tool finds it first; what the guide holds is listed right after it.
  const corte = html.includes('data-util=') ? html.indexOf('</section>', html.indexOf('data-util=')) + '</section>'.length : 0;
  const texto = corte ? `${html.slice(0, corte)}\n${guino(guia.guino ?? 'Y cuando esté lista, que la vean.', opciones)}\n${indice}${html.slice(corte)}` : html;
  const relacionadas = guia.relacionadas.map((slug) => guiaPorSlug.get(slug)!);
  return marco({
    titulo: guia.titulo,
    descripcion: guia.descripcion,
    path,
    tipo: 'article',
    clase: 'guia',
    datos: [
      {
        '@context': 'https://schema.org', '@type': 'Article', headline: guia.titulo, description: guia.descripcion, inLanguage: 'es',
        datePublished: guia.creada, dateModified: guia.actualizada, mainEntityOfPage: SITE + path, image: `${SITE}/compartir.png`, author: EDITOR, publisher: EDITOR,
      },
      migas(guia),
    ],
    cuerpo: `
<main>
  <article>
    <h1>${esc(guia.titulo)}</h1>
    <p class="fecha">Actualizada el <time datetime="${guia.actualizada}">${dia(guia.actualizada)}</time></p>
    ${corte ? '' : indice}
    <div class="texto">
${texto}
    </div>
    <section class="fuentes">${guia.fuentes.length ? `<h2>De dónde sale esto</h2><ul>${guia.fuentes.map(([name, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a></li>`).join('')}</ul>` : ''}
    <p>¿Has visto un error o falta algo? Escríbenos a <a href="mailto:help@makwin.art">help@makwin.art</a> y lo corregimos.</p></section>
  </article>
  ${invitacion(opciones)}
  <nav class="siguientes" aria-label="Otras guías"><h2>Sigue por aquí</h2><ul>${relacionadas.map((r) => `<li><a href="${GUIAS_PATH}/${r.slug}">${esc(r.corto)}</a></li>`).join('')}</ul></nav>
</main>`,
  });
}

export function paginaIndice(opciones: GuiasOpciones): string {
  const descripcion = 'Calculadora de precios, cuadrícula, paleta de colores, contador de sílabas, certificados y guías claras para artistas, en español.';
  return marco({
    titulo: 'Guías para artistas',
    descripcion,
    path: GUIAS_PATH,
    tipo: 'website',
    clase: 'portada',
    datos: [
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Guías para artistas', description: descripcion, inLanguage: 'es', url: SITE + GUIAS_PATH, publisher: EDITOR },
      migas(),
    ],
    cuerpo: `
<main>
  <h1>Guías para artistas</h1>
  <p class="entrada">Cuánto pedir por un cuadro, qué poner en tu portfolio o qué hacer si te copian. Corto, con ejemplos y con herramientas para hacerlo aquí mismo.</p>
  <p class="a-convos"><a href="/convocatorias"><strong>Convocatorias abiertas</strong><span>Concursos y premios comprobados uno a uno, con lo que cedes si te presentas.</span></a></p>
  ${GRUPOS.map((grupo) => `<section class="grupo"><h2>${grupo.titulo}</h2><ul>${GUIAS.filter((g) => g.grupo === grupo.id)
    .map((g) => `<li><a href="${GUIAS_PATH}/${g.slug}"><strong>${esc(g.corto)}</strong><span>${esc(g.descripcion)}</span></a></li>`).join('')}</ul></section>`).join('\n  ')}
  ${invitacion(opciones)}
</main>`,
  });
}

/** The page at this address, or null if it is not one of ours. `/guias/algo-que-no-existe` answers 404. */
export function guiasEn(path: string, opciones: GuiasOpciones): { status: 200 | 301 | 404; html: string; a?: string } | null {
  if (path !== GUIAS_PATH && !path.startsWith(`${GUIAS_PATH}/`)) return null;
  if (path === GUIAS_PATH) return { status: 200, html: paginaIndice(opciones) };
  const clean = path.replace(/\/+$/, '').toLowerCase();
  if (clean !== path) return { status: 301, html: '', a: clean };
  const guia = guiaPorSlug.get(path.slice(GUIAS_PATH.length + 1));
  if (guia) return { status: 200, html: paginaGuia(guia, opciones) };
  return { status: 404, html: paginaIndice(opciones).replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n<meta name="robots" content="noindex" />') };
}
