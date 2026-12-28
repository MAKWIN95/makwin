// The guides (/guias): pages that answer what artists type into a search engine. They are plain
// HTML served by middleware.ts, open to everyone even while the site is closed, so the search
// engines already know MAKWIN on opening day. No inline script or style.

import { MARK_CENTRE, MARK_PATH, MARK_STROKE } from '../../shared/logo';
import { diaApertura } from '../../shared/lanzamiento';
import { GRUPOS, GUIAS, guiaPorSlug } from './indice';
import { HERRAMIENTAS } from './herramientas';
import { ARCHIVOS_NUEVOS, HERRAMIENTAS_NUEVAS, estiloDe, scriptsDe } from './herramientas-nuevas';
import { LENGUAS, alternosDe, lenguaDe, selectorDe, type Lengua } from './idiomas';
import { ESCENAS, IMAGENES, escena } from './escenas';
import { aHtml } from './texto';
import { abiertas, cuandoCierra, hoyEn } from '../convocatorias/abiertas';
import { HISTORIAS } from '../historias/indice';
import type { Guia } from './tipos';

export const SITE = 'https://www.makwin.art';
export const GUIAS_PATH = '/guias';
/** What the pages load. Part of the closed site's open files. */
export const GUIAS_FILES = ['/guias/guias.css', '/guias/guias.js', '/guias/silabas.js', '/guias/tema.js', '/guias/pared.js', '/guias/en.js', '/guias/unidades.js', ...ARCHIVOS_NUEVOS, ...IMAGENES];

export const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** JSON inside a page: «<» is written so that no text can close the script. */
const jsonLd = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const dia = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });

const MARK = `<svg class="marca-m" viewBox="0 0 100 100" aria-hidden="true"><path d="${MARK_PATH}" fill="currentColor" stroke="currentColor" stroke-width="${MARK_STROKE}" stroke-linejoin="round" transform="translate(${50 - MARK_CENTRE.x} ${50 - MARK_CENTRE.y})"/></svg>`;

export interface GuiasOpciones {
  /** The site is still behind the countdown: the pages say when it opens instead of «entra». */
  cerrada: boolean;
}

/** The mark goes back to the start of these pages; only from that start does it go on to MAKWIN. */
const inicioDe = (path: string, volver: string) => {
  const { inicio } = LENGUAS[lenguaDe(path)];
  return path === inicio ? 'href="/"' : `href="${inicio}" aria-label="${volver}"`;
};

/** The few words of the frame, in each language. */
const MARCO: Record<Lengua, { secciones: string; enlaces: string; volver: string; oscuro: string; claro: string; lema: string; legal: [string, string, string, string] }> = {
  es: {
    secciones: 'Secciones', enlaces: `${HISTORIAS.length ? '<a href="/historias">Historias</a>' : ''}<a href="/convocatorias">Convocatorias</a><a href="${GUIAS_PATH}">Guías</a>`,
    volver: 'makwin, volver al inicio de las guías', oscuro: 'Cambiar a oscuro', claro: 'Cambiar a claro', lema: 'MAKWIN, la red social para artistas. Todo tu arte, en un enlace.', legal: ['Condiciones', 'Privacidad', 'Cookies', 'Aviso legal'],
  },
  en: {
    secciones: 'Sections', enlaces: `<a href="${LENGUAS.en.inicio}">Guides</a>`,
    volver: 'makwin, back to the start of the guides', oscuro: 'Switch to dark', claro: 'Switch to light', lema: 'MAKWIN, the social network for artists. All your art, in one link.', legal: ['Terms', 'Privacy', 'Cookies', 'Legal notice'],
  },
  pt: {
    secciones: 'Seções', enlaces: `<a href="${LENGUAS.pt.inicio}">Ferramentas</a>`,
    volver: 'makwin, voltar ao início das ferramentas', oscuro: 'Mudar para escuro', claro: 'Mudar para claro', lema: 'MAKWIN, a rede social para artistas. Toda a sua arte, em um link.', legal: ['Condições (em inglês)', 'Privacidade', 'Cookies', 'Aviso legal'],
  },
};
/** What each language loads before the tools. In English they speak through a dictionary (en.js),
 *  and measures and money can be changed. */
const ANTES: Record<Lengua, string[]> = { es: [], en: ['en', 'unidades', 'comun'], pt: ['comun'] };

export function marco(o: { titulo: string; descripcion: string; path: string; tipo: 'article' | 'website'; datos: unknown[]; cuerpo: string; clase: string; imagen?: string }): string {
  const url = SITE + o.path, lengua = lenguaDe(o.path), di = MARCO[lengua];
  const antes = ANTES[lengua].map((name) => `<script src="/guias/${name}.js" defer></script>\n`).join('');
  const propios = scriptsDe(o.cuerpo, ANTES[lengua]);
  return `<!doctype html>
<html lang="${LENGUAS[lengua].html}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(o.titulo)} · MAKWIN</title>
<meta name="description" content="${esc(o.descripcion)}" />
<link rel="canonical" href="${url}" />
${alternosDe(o.path)}<meta name="theme-color" content="#f7f3ea" />
<meta property="og:site_name" content="MAKWIN" />
<meta property="og:type" content="${o.tipo}" />
<meta property="og:locale" content="${LENGUAS[lengua].og}" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${esc(o.titulo)}" />
<meta property="og:description" content="${esc(o.descripcion)}" />
<meta property="og:image" content="${o.imagen ? esc(o.imagen) : `${SITE}/compartir.png?v=3`}" />${o.imagen && !o.imagen.includes('/guias/compartir/') ? '' : '\n<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />'}
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/favicon.ico?v=3" sizes="16x16 32x32 48x48" />
<link rel="icon" href="/favicon.svg?v=3" type="image/svg+xml" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3" />
<link rel="stylesheet" href="/guias/guias.css" />
${estiloDe(o.cuerpo)}<script src="/guias/tema.js"></script>
${o.datos.map(jsonLd).join('\n')}
</head>
<body class="${o.clase}">
<header class="cabecera"><a class="marca" ${inicioDe(o.path, di.volver)}>${MARK}<span>makwin</span></a><nav class="secciones" aria-label="${di.secciones}">${di.enlaces}${selectorDe(o.path)}<button type="button" class="tema" id="tema" aria-label="${di.oscuro}" data-oscuro="${di.oscuro}" data-claro="${di.claro}"><svg viewBox="0 0 24 24" aria-hidden="true"><mask id="luna"><rect width="24" height="24" fill="#fff" /><circle class="tema-sombra" cx="12" cy="12" r="6.5" fill="#000" /></mask><circle class="tema-sol" cx="12" cy="12" r="8" fill="currentColor" mask="url(#luna)" /><g class="tema-rayos" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v2.2M12 20.3v2.2M1.5 12h2.2M20.3 12h2.2M4.6 4.6l1.5 1.5M17.9 17.9l1.5 1.5M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5" /></g></svg></button></nav></header>
${o.cuerpo}
<footer class="pie">
  <p>${di.lema}</p>
  <nav aria-label="Legal">${['condiciones', 'privacidad', 'cookies', 'aviso-legal'].map((doc, i) => `<a href="/${doc}">${di.legal[i]}</a>`).join('')}</nav>
</footer>
${antes}${o.cuerpo.includes('data-util="silabas"') ? '<script src="/guias/silabas.js" defer></script>\n' : ''}${o.cuerpo.includes('class="pared"') ? '<script src="/guias/pared.js" defer></script>\n' : ''}<script src="/guias/guias.js" defer></script>
${propios}</body>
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

/** The picture that goes with the link when somebody sends it: one for each page. */
export const compartir = (name: string) => `${SITE}/guias/compartir/${name}.jpg`;

/** One quiet line under the tool: what comes next for that work, without getting in the way. */
const guino = (texto: string, { cerrada }: GuiasOpciones) =>
  `<p class="guino">${esc(texto)} <a href="${cerrada ? '#makwin' : '/registro'}">${cerrada ? `MAKWIN abre el ${diaApertura()}` : 'Ponla en MAKWIN'}</a></p>`;

export const invitacion = ({ cerrada }: GuiasOpciones) => `
<aside class="invita" id="makwin">
  <h2>Tus obras, juntas y bien puestas</h2>
  <p>MAKWIN es una red solo para obras: pintura, ilustración, escultura, foto, música, poesía y vídeo. Con lo que subes montas tu portfolio y lo mandas en un enlace.</p>
  ${cerrada
    ? `<p class="invita-dia">Abrimos el ${diaApertura('es', true)} a las 20:00.</p><a class="boton" href="/">Crea tu cuenta con antelación</a>`
    : '<a class="boton" href="/registro">Crea tu cuenta</a>'}
</aside>`;

/** Whoever comes for a tool finds it first, with its scene standing on its edge. The ones that
 *  already have a wall inside need no other picture. */
export function conHerramienta(html: string, slug: string): { util: string; resto: string } {
  const desde = html.indexOf('<section class="util"');
  if (desde < 0) return { util: '', resto: html };
  const hasta = html.indexOf('</section>', desde) + '</section>'.length;
  const section = html.slice(desde, hasta), pared = section.includes('class="pared"');
  return { util: `<div class="mesa${pared ? ' mesa-pared' : ''}">${pared || !ESCENAS[slug] ? '' : escena(...ESCENAS[slug], '(min-width: 900px) 640px, 100vw', true)}${section}</div>`, resto: `${html.slice(0, desde)}${html.slice(hasta)}` };
}

export function paginaGuia(guia: Guia, opciones: GuiasOpciones): string {
  const { html, apartados } = aHtml(guia.texto, { ...HERRAMIENTAS, ...HERRAMIENTAS_NUEVAS });
  const path = `${GUIAS_PATH}/${guia.slug}`;
  const indice = `<details class="indice"><summary>En esta guía</summary><ol>${apartados.map((a) => `<li><a href="#${a.id}">${esc(a.titulo)}</a></li>`).join('')}</ol></details>`;
  const { util, resto } = conHerramienta(html, guia.slug);
  // After the tool, the paragraphs that introduce it, and then what the guide holds.
  const corte = util ? resto.indexOf('<h2 id=') : 0;
  const texto = util ? `${guino(guia.guino ?? 'Y cuando esté lista, que la vean.', opciones)}\n${resto.slice(0, corte)}\n${indice}${resto.slice(corte)}` : html;
  const fecha = `<p class="fecha">Actualizada el <time datetime="${guia.actualizada}">${dia(guia.actualizada)}</time></p>`;
  const relacionadas = guia.relacionadas.map((slug) => guiaPorSlug.get(slug)!);
  return marco({
    titulo: guia.titulo,
    descripcion: guia.descripcion,
    path,
    tipo: 'article',
    clase: 'guia',
    imagen: compartir(guia.slug),
    datos: [
      {
        '@context': 'https://schema.org', '@type': 'Article', headline: guia.titulo, description: guia.descripcion, inLanguage: 'es',
        datePublished: guia.creada, dateModified: guia.actualizada, mainEntityOfPage: SITE + path, image: compartir(guia.slug), author: EDITOR, publisher: EDITOR,
      },
      migas(guia),
    ],
    cuerpo: `
<main>
  <article>
    <h1>${esc(guia.titulo)}</h1>
    ${util || `${fecha}\n    ${escena(...ESCENAS[guia.slug], '(min-width: 900px) 820px, 100vw', true)}\n    ${indice}`}
    <div class="texto">
${texto}
    </div>
    <section class="fuentes">${util ? fecha : ''}${guia.fuentes.length ? `<h2>De dónde sale esto</h2><ul>${guia.fuentes.map(([name, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a></li>`).join('')}</ul>` : ''}
    <p>¿Has visto un error o falta algo? Escríbenos a <a href="mailto:help@makwin.art">help@makwin.art</a> y lo corregimos.</p></section>
  </article>
  ${invitacion(opciones)}
  <nav class="siguientes" aria-label="Otras guías"><h2>Sigue por aquí</h2>${estante(relacionadas)}</nav>
</main>`,
  });
}

/** A page to go to: its scene standing on a piece with its name and an arrow, so that it looks like something to press. */
export const tarjeta = (href: string, dibujo: string, nombre: string, que = '') =>
  `<li><a href="${href}">${dibujo}<span class="pieza"><span class="pieza-texto"><strong>${esc(nombre)}</strong>${que ? `<span class="que">${esc(que)}</span>` : ''}</span><svg class="ir" viewBox="0 0 32 32" aria-hidden="true"><path d="M9.5 16h13M17 10.5l5.5 5.5-5.5 5.5" /></svg></span></a></li>`;

/** A shelf: every guide with its scene. */
const estante = (guias: Guia[], conTexto = false) => `<ul class="estante">${guias
  .map((g, i) => tarjeta(`${GUIAS_PATH}/${g.slug}`, escena(...ESCENAS[g.slug], `(min-width: 900px) 360px, ${conTexto && (i === 0 || (i === guias.length - 1 && i % 2)) ? 60 : 32}vw`), g.corto, conTexto ? g.descripcion : '')).join('')}</ul>`;

const aConvocatorias = () => {
  const hoy = hoyEn(Date.now()), open = abiertas(), pronto = open.filter((c) => c.abre && c.abre > hoy).length;
  return `<p class="a-convos"><a href="/convocatorias">${escena(...ESCENAS.convocatorias, '(min-width: 900px) 360px, 45vw')}<span class="a-convos-que"><strong>Convocatorias abiertas</strong><span>${open.length > 1 ? `Ahora hay ${open.length - pronto}${pronto ? `, y ${pronto} más que ${pronto === 1 ? 'abre' : 'abren'} pronto` : ''}. La primera: ${cuandoCierra(open[0], hoy).toLowerCase()}.` : 'Concursos y premios comprobados uno a uno, con lo que cedes si te presentas.'}</span><span class="boton">Ver las convocatorias</span></span></a></p>`;
};

export function paginaIndice(opciones: GuiasOpciones): string {
  const descripcion = 'Calculadora de precios, cuadrícula, paleta de colores, contador de sílabas, certificados y guías claras para artistas, en español.';
  return marco({
    titulo: 'Guías para artistas',
    descripcion,
    path: GUIAS_PATH,
    tipo: 'website',
    clase: 'portada',
    imagen: compartir('guias'),
    datos: [
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Guías para artistas', description: descripcion, inLanguage: 'es', url: SITE + GUIAS_PATH, publisher: EDITOR },
      migas(),
    ],
    cuerpo: `
<main>
  <div class="todos">${escena('todos', 'Diez artistas trabajando en fila: pintan, dibujan, tocan la guitarra y el violín, cantan, leen, cuelgan un cuadro, hacen una foto y esculpen un busto', '(min-width: 900px) 1080px, 500px', true)}</div>
  <h1>Guías y herramientas para artistas</h1>
  <p class="entrada">Cuánto pedir por un cuadro, qué poner en tu portfolio o qué hacer si te copian. Elige una: muchas llevan una herramienta que lo hace por ti, aquí mismo.</p>
  ${aConvocatorias()}
  ${GRUPOS.map((grupo) => `<section class="grupo"><h2>${grupo.titulo}</h2>${estante(GUIAS.filter((g) => g.grupo === grupo.id), true)}</section>`).join('\n  ')}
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
