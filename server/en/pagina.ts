// The guides and tools in English (/en/guides). They wear the frame of the Spanish ones, with the
// same scenes and the same tools; the texts are written for here, not translated word by word.
import { EDITOR, SITE, compartir, conHerramienta, esc, marco, tarjeta, type GuiasOpciones } from '../guias/pagina';
import { diaApertura } from '../../shared/lanzamiento';
import { LENGUAS } from '../guias/idiomas';
import { ESCENAS, escena } from '../guias/escenas';
import type { GrupoGuia } from '../guias/tipos';
import { aHtml } from '../guias/texto';
import { TOOLS } from './herramientas';
import { PAGINAS_EN } from './paginas';
import type { GuiaEn } from './tipos';

export const EN_PATH = LENGUAS.en.inicio;

const GRUPOS: { id: GrupoGuia; titulo: string }[] = [
  { id: 'crear', titulo: 'Make' }, { id: 'ensenar', titulo: 'Show your work' }, { id: 'vender', titulo: 'Sell it' }, { id: 'proteger', titulo: 'Protect it' },
];
const dia = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The scenes are the ones of the Spanish page; what is seen in them, in English. */
const SEEN: Record<string, string> = {
  'grid-drawing-tool': 'A girl copies a photo of a cat in pencil with the help of a grid',
  'canvas-sizes': 'A young man thinks in front of several canvases, from the biggest to the smallest',
  'color-palette-from-image': 'A girl paints an abstract picture in red, blue and ochre',
  'photo-print-size-calculator': 'A girl takes a photo between three prints of different sizes',
  'art-portfolio': 'A girl steps back to look at the wall of paintings she has just hung',
  'artist-statement': 'A man crumples a sheet of paper by his typewriter, the floor full of attempts',
  'how-to-photograph-a-painting': 'A young man photographs a painting on an easel',
  'artwork-label': 'A lady leans in to read the label of a painting',
  'social-media-for-artists': 'Three people, each looking at their phone',
  'how-to-price-a-painting': 'A young man wonders what to ask for the painting on his easel',
  'how-much-to-charge-for-a-drawing': 'A girl draws in her sketchbook; beside her, three piles of coins',
  'mural-pricing-calculator': 'A young man spray-paints an enormous wall',
  'how-much-to-charge-for-video-editing': 'A man edits on his laptop, with a clapperboard and a film reel on the table',
  'how-to-sell-paintings-online': 'A young man hands over a painting and the woman receiving it claps',
  'certificate-of-authenticity': 'An older painter signs a paper next to his painting',
  'how-to-sign-a-painting': 'A painter crouches to sign his painting at the bottom right',
  'copyright-for-artists': 'Two people argue between two identical paintings',
};
const scene = (p: GuiaEn, sizes: string, first = false) => escena(ESCENAS[p.es][0], SEEN[p.slug], sizes, first);

const invitation = ({ cerrada }: GuiasOpciones) => `
<aside class="invita" id="makwin">
  <h2>Your works, together and well presented</h2>
  <p>MAKWIN is a network only for works: painting, illustration, sculpture, photo, music, poetry and video. With what you post you build your portfolio and send it in one link.</p>
  ${cerrada
    ? `<p class="invita-dia">We open on ${diaApertura('en-US', true)}, at 2 pm in New York (7 pm in London).</p><a class="boton" href="/">Create your account early</a>`
    : '<a class="boton" href="/registro">Create your account</a>'}
</aside>`;

const crumbs = (p?: GuiaEn) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'MAKWIN', item: `${SITE}/` },
    { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE + EN_PATH },
    ...(p ? [{ '@type': 'ListItem', position: 3, name: p.corto, item: `${SITE}${EN_PATH}/${p.slug}` }] : []),
  ],
});

const bySlug = new Map(PAGINAS_EN.map((p) => [p.slug, p]));
const shelf = (pages: GuiaEn[], words = false) => `<ul class="estante">${pages
  .map((p, i) => tarjeta(`${EN_PATH}/${p.slug}`, scene(p, `(min-width: 900px) 360px, ${words && (i === 0 || (i === pages.length - 1 && i % 2)) ? 60 : 32}vw`), p.corto, words ? p.descripcion : '')).join('')}</ul>`;

export function paginaEn(p: GuiaEn, opciones: GuiasOpciones): string {
  const { html, apartados } = aHtml(p.texto, TOOLS);
  const path = `${EN_PATH}/${p.slug}`;
  const { util, resto } = conHerramienta(html, p.es);
  const contents = `<details class="indice"><summary>In this guide</summary><ol>${apartados.map((a) => `<li><a href="#${a.id}">${esc(a.titulo)}</a></li>`).join('')}</ol></details>`;
  const date = `<p class="fecha">Updated <time datetime="${p.actualizada}">${dia(p.actualizada)}</time></p>`;
  const corte = resto.indexOf('<h2 id=');
  const line = `<p class="guino">${esc(p.guino ?? '')} <a href="${opciones.cerrada ? '#makwin' : '/registro'}">${opciones.cerrada ? `MAKWIN opens on ${diaApertura('en-US')}` : 'Put it on MAKWIN'}</a></p>`;
  return marco({
    titulo: p.titulo, descripcion: p.descripcion, path, tipo: 'article', clase: 'guia', imagen: compartir(p.slug),
    datos: [
      {
        '@context': 'https://schema.org', '@type': 'Article', headline: p.titulo, description: p.descripcion, inLanguage: 'en',
        datePublished: p.creada, dateModified: p.actualizada, mainEntityOfPage: SITE + path, image: compartir(p.slug), author: EDITOR, publisher: EDITOR,
      },
      crumbs(p),
    ],
    cuerpo: `
<main>
  <article>
    <h1>${esc(p.titulo)}</h1>
    ${util ? util.replace(ESCENAS[p.es][1], SEEN[p.slug]) : `${date}\n    ${scene(p, '(min-width: 900px) 820px, 100vw', true)}\n    ${contents}`}
    <div class="texto">
${util ? `${line}\n${resto.slice(0, corte)}\n${contents}${resto.slice(corte)}` : html}
    </div>
    <section class="fuentes">${util ? date : ''}${p.fuentes.length ? `<h2>Where this comes from</h2><ul>${p.fuentes.map(([name, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a></li>`).join('')}</ul>` : ''}
    <p>Seen a mistake, or is something missing? Write to <a href="mailto:help@makwin.art">help@makwin.art</a> and we will fix it.</p></section>
  </article>
  ${invitation(opciones)}
  <nav class="siguientes" aria-label="Other guides"><h2>Carry on here</h2>${shelf(p.relacionadas.map((slug) => bySlug.get(slug)!))}</nav>
</main>`,
  });
}

export function indiceEn(opciones: GuiasOpciones): string {
  const descripcion = 'Art pricing calculator, drawing grid, color palette, canvas sizes, certificates, labels and clear guides for artists.';
  return marco({
    titulo: 'Guides and tools for artists', descripcion, path: EN_PATH, tipo: 'website', clase: 'portada', imagen: compartir('guides'),
    datos: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Guides and tools for artists', description: descripcion, inLanguage: 'en', url: SITE + EN_PATH, publisher: EDITOR }, crumbs()],
    cuerpo: `
<main>
  <div class="todos">${escena('todos', 'Ten artists working in a row: they paint, draw, play the guitar and the violin, sing, read, carry a painting, take a photo and sculpt a bust', '(min-width: 900px) 1080px, 500px', true)}</div>
  <h1>Guides and tools for artists</h1>
  <p class="entrada">What to ask for a painting, what to put in your portfolio or what to do if you are copied. Choose one: many come with a tool that does it for you, right here.</p>
  ${GRUPOS.map((g) => `<section class="grupo"><h2>${g.titulo}</h2>${shelf(PAGINAS_EN.filter((p) => p.grupo === g.id), true)}</section>`).join('\n  ')}
  ${invitation(opciones)}
</main>`,
  });
}

/** The English page at this address, or null if it is not one of ours. */
export function enEn(path: string, opciones: GuiasOpciones): { status: 200 | 301 | 404; html: string; a?: string } | null {
  if (path !== '/en' && !path.startsWith('/en/')) return null;
  const clean = path.replace(/\/+$/, '').toLowerCase();
  if (clean === '/en') return { status: 301, html: '', a: EN_PATH };
  if (clean !== path) return { status: 301, html: '', a: clean };
  if (path === EN_PATH) return { status: 200, html: indiceEn(opciones) };
  const page = path.startsWith(`${EN_PATH}/`) ? bySlug.get(path.slice(EN_PATH.length + 1)) : undefined;
  if (page) return { status: 200, html: paginaEn(page, opciones) };
  return { status: 404, html: indiceEn(opciones).replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n<meta name="robots" content="noindex" />') };
}
