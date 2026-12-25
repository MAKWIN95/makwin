// «Historias de una obra» (/historias): what a real artist told about one work. The same plain
// pages as the guides, open to everyone and to search engines, also while the site is closed.

import { EDITOR, SITE, esc, invitacion, marco, type GuiasOpciones } from '../guias/pagina';
import { HISTORIAS } from './indice';
import type { Historia } from './tipos';

export const HISTORIAS_PATH = '/historias';
const medio = (url: string) => (url.startsWith('/') ? SITE + url : url);
const parrafos = (text: string) => text.trim().split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br />')}</p>`).join('\n');
const titular = (h: Historia) => `La historia de «${h.obra.titulo}», de ${h.artista.nombre}`;

export function paginaHistoria(h: Historia, opciones: GuiasOpciones): string {
  const { obra, artista } = h;
  const path = `${HISTORIAS_PATH}/${h.slug}`;
  const perfil = `/u/${artista.usuario}`;
  const alt = `${obra.titulo}, de ${artista.nombre}. ${obra.tecnica}`;
  const autor = { '@type': 'Person', name: artista.nombre, url: SITE + perfil };
  return marco({
    titulo: titular(h),
    descripcion: h.entrada,
    path,
    tipo: 'article',
    clase: 'historia',
    imagen: obra.imagen && medio(obra.imagen),
    datos: [{
      '@context': 'https://schema.org', '@type': 'Article', headline: titular(h), description: h.entrada, inLanguage: 'es',
      datePublished: h.publicada, mainEntityOfPage: SITE + path, ...(obra.imagen ? { image: medio(obra.imagen) } : {}), author: EDITOR, publisher: EDITOR,
      about: { '@type': obra.audio ? 'MusicRecording' : obra.poema ? 'CreativeWork' : 'VisualArtwork', name: obra.titulo, dateCreated: obra.ano, ...(obra.imagen ? { image: medio(obra.imagen) } : {}), ...(obra.audio || obra.poema ? {} : { artMedium: obra.tecnica }), creator: autor },
    }],
    cuerpo: `
<main>
  <article>
    <h1>${esc(h.obra.titulo)}</h1>
    <p class="fecha">${esc(artista.nombre)}${artista.lugar ? `, ${esc(artista.lugar)}` : ''}</p>
    <figure class="obra-sola">${obra.imagen ? `<img src="${esc(obra.imagen)}" width="${obra.ancho}" height="${obra.alto}" alt="${esc(alt)}" />` : ''}${obra.poema ? `<blockquote class="poema">${parrafos(obra.poema)}</blockquote>` : ''}${obra.audio ? `<audio controls preload="none" src="${esc(obra.audio)}"></audio>` : ''}<figcaption class="obra-ficha">${esc(artista.nombre)}. <em>${esc(obra.titulo)}</em>, ${esc(obra.ano)}. ${esc(obra.tecnica)}${obra.medidas ? `, ${esc(obra.medidas)}` : ''}</figcaption></figure>
    <p class="quien">${esc(artista.frase)}</p>
    <div class="texto">
${h.preguntas.map(({ p, r }, i) => `<h2>${esc(p)}</h2>\n${parrafos(r)}${h.proceso?.[i] ? `\n<figure class="proceso"><img src="${esc(h.proceso[i].imagen)}" width="${h.proceso[i].ancho}" height="${h.proceso[i].alto}" alt="${esc(h.proceso[i].pie)}" loading="lazy" /><figcaption>${esc(h.proceso[i].pie)}</figcaption></figure>` : ''}`).join('\n')}
    </div>
    ${opciones.cerrada ? '' : `<p class="ver-perfil"><a class="boton" href="${perfil}">Ver más obras de ${esc(artista.nombre)}</a></p>`}
  </article>
  ${invitacion(opciones)}
</main>`,
  });
}

export function paginaHistorias(historias: Historia[], opciones: GuiasOpciones): string {
  const descripcion = 'Una sola obra, contada por quien la hizo: lo que casi nadie ve, qué pasaba cuando la empezó y qué fue lo más difícil.';
  return marco({
    titulo: 'Historias de una obra',
    descripcion,
    path: HISTORIAS_PATH,
    tipo: 'website',
    clase: 'portada',
    datos: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Historias de una obra', description: descripcion, inLanguage: 'es', url: SITE + HISTORIAS_PATH, publisher: EDITOR }],
    cuerpo: `
<main>
  <h1>Historias de una obra</h1>
  <p class="entrada">${descripcion}</p>
  <ul class="lista-historias">${historias.map((h) => `<li><a href="${HISTORIAS_PATH}/${h.slug}">${h.obra.imagen ? `<img src="${esc(h.obra.imagen)}" width="${h.obra.ancho}" height="${h.obra.alto}" alt="" loading="lazy" />` : h.obra.poema ? `<p class="poema">${esc(h.obra.poema.trim().split('\n').slice(0, 4).join('\n')).replace(/\n/g, '<br />')}</p>` : ''}<strong>${esc(h.obra.titulo)}</strong><span>${esc(h.artista.nombre)}</span></a></li>`).join('')}</ul>
  ${invitacion(opciones)}
</main>`,
  });
}

/** The page at this address, or null if it is not one of these. Without stories there is nothing here at all. */
export function historiasEn(path: string, opciones: GuiasOpciones, historias: Historia[] = HISTORIAS): { status: 200 | 404; html: string } | null {
  if (!historias.length || (path !== HISTORIAS_PATH && !path.startsWith(`${HISTORIAS_PATH}/`))) return null;
  if (path === HISTORIAS_PATH) return { status: 200, html: paginaHistorias(historias, opciones) };
  const h = historias.find((x) => `${HISTORIAS_PATH}/${x.slug}` === path);
  if (h) return { status: 200, html: paginaHistoria(h, opciones) };
  return { status: 404, html: paginaHistorias(historias, opciones).replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n<meta name="robots" content="noindex" />') };
}
