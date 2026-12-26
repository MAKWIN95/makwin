// MAKWIN's tools in Portuguese (/pt/ferramentas). They wear the frame of the guides, whatever it
// looks like, with its few Spanish words changed; a test fails if a new one slips through.
import { esc, marco, tarjeta, compartir, conHerramienta, SITE, EDITOR, type GuiasOpciones } from '../guias/pagina';
import { diaApertura } from '../../shared/lanzamiento';
import { ESCENAS, escena } from '../guias/escenas';
import { aHtml } from '../guias/texto';
import { FERRAMENTAS } from './herramientas';
import { PAGINAS_PT, type PaginaPt } from './paginas';

export const PT_PATH = '/pt/ferramentas';

const dia = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The scenes are the ones of the Spanish page; what is seen in them, in Portuguese. */
const VISTO: Record<string, string> = {
  'contador-de-silabas': 'Um poeta escreve em sua mesa entre livros, uma vela e um tinteiro',
  'cuanto-cobrar-por-un-cuadro': 'Um rapaz pensa quanto pedir pelo quadro que tem no cavalete',
  'cuadricula-para-dibujar': 'Uma moça copia a lápis a foto de um gato com a ajuda de uma grade',
  'medidas-de-lienzos': 'Um rapaz pensa diante de várias telas, da maior à menor',
};
const cena = (p: PaginaPt, sizes: string) => escena(ESCENAS[p.es!][0], VISTO[p.es!], sizes);
const TODOS = 'Dez artistas trabalhando lado a lado: pintam, desenham, tocam violão e violino, cantam, leem, carregam um quadro, fotografam e esculpem';

const PALABRAS: [RegExp, string][] = [
  [/<html lang="es"/, '<html lang="pt-BR"'],
  [/content="es_ES"/, 'content="pt_BR"'],
  [/<nav class="secciones" aria-label="Secciones">[\s\S]*?(?=<a class="idioma"|<button|<\/nav>)/, `<nav class="secciones" aria-label="Seções"><a href="${PT_PATH}">Ferramentas</a>`],
  [/aria-label="makwin, volver al inicio de las guías"/, 'aria-label="makwin, voltar ao início das ferramentas"'],
  [/aria-label="Cambiar a oscuro"/, 'aria-label="Mudar para escuro"'],
  [/MAKWIN, la red social para artistas\. Todo tu arte, en un enlace\./, 'MAKWIN, a rede social para artistas. Toda a sua arte, em um link.'],
  [/>Condiciones</, '>Condições (em espanhol)<'],
  [/>Privacidad</, '>Privacidade<'],
  [/>Cookies</, '>Cookies<'],
  [/>Aviso legal</, '>Aviso legal<'],
];
/** The frame in Portuguese. comun.js goes in every page: it also puts the light button in Portuguese. */
function moldura(o: Parameters<typeof marco>[0]): string {
  const html = PALABRAS.reduce((page, [from, to]) => page.replace(from, () => to), marco(o));
  return html.includes('/guias/comun.js') ? html : html.replace('</body>', () => '<script src="/guias/comun.js" defer></script>\n</body>');
}

const convite = ({ cerrada }: GuiasOpciones) => `
<aside class="invita" id="makwin">
  <h2>Suas obras, juntas e bem apresentadas</h2>
  <p>MAKWIN é uma rede só para obras: pintura, ilustração, foto, música, poesia e vídeo. Com o que você publica, monta seu portfólio e manda em um link.</p>
  <p>Por dentro, o site ainda está só em espanhol e inglês. Suas obras e seus textos podem estar em português.</p>
  ${cerrada
    ? `<p class="invita-dia">Abrimos na ${diaApertura('pt-BR', true)}, às 16h de Brasília (19h em Lisboa).</p><a class="boton" href="/">Crie sua conta antes</a>`
    : '<a class="boton" href="/registro">Crie sua conta</a>'}
</aside>`;

const migalhas = (p?: PaginaPt) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'MAKWIN', item: `${SITE}/` },
    { '@type': 'ListItem', position: 2, name: 'Ferramentas', item: SITE + PT_PATH },
    ...(p ? [{ '@type': 'ListItem', position: 3, name: p.curto, item: `${SITE}${PT_PATH}/${p.slug}` }] : []),
  ],
});

export function paginaPt(p: PaginaPt, opciones: GuiasOpciones): string {
  const { html, apartados } = aHtml(p.texto, FERRAMENTAS);
  const path = `${PT_PATH}/${p.slug}`;
  const { util, resto } = conHerramienta(html, p.es!), corte = resto.indexOf('<h2 id=');
  const cenario = util.replace(ESCENAS[p.es!][1], VISTO[p.es!]);
  const linha = `<p class="guino">${esc(p.convite)} <a href="${opciones.cerrada ? '#makwin' : '/registro'}">${opciones.cerrada ? `MAKWIN abre em ${diaApertura('pt-BR')}` : 'No MAKWIN'}</a></p>`;
  const indice = `<details class="indice"><summary>Nesta página</summary><ol>${apartados.map((a) => `<li><a href="#${a.id}">${esc(a.titulo)}</a></li>`).join('')}</ol></details>`;
  return moldura({
    titulo: p.titulo, descripcion: p.descricao, path, tipo: 'article', clase: 'guia', imagen: compartir(p.slug),
    datos: [
      {
        '@context': 'https://schema.org', '@type': 'Article', headline: p.titulo, description: p.descricao, inLanguage: 'pt-BR',
        datePublished: p.criada, dateModified: p.atualizada, mainEntityOfPage: SITE + path, image: compartir(p.slug), author: EDITOR, publisher: EDITOR,
      },
      migalhas(p),
    ],
    cuerpo: `
<main>
  <article>
    <h1>${esc(p.titulo)}</h1>
    ${cenario}
    <div class="texto">
${linha}
${resto.slice(0, corte)}
${indice}${resto.slice(corte)}
    </div>
    <section class="fuentes"><p class="fecha">Atualizada em <time datetime="${p.atualizada}">${dia(p.atualizada)}</time></p>${p.fontes.length ? `<h2>De onde vem isto</h2><ul>${p.fontes.map(([name, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a></li>`).join('')}</ul>` : ''}
    <p>Viu um erro ou falta alguma coisa? Escreva para <a href="mailto:help@makwin.art">help@makwin.art</a> e a gente corrige.</p></section>
  </article>
  ${convite(opciones)}
  <nav class="siguientes" aria-label="Outras ferramentas"><h2>Continue por aqui</h2><ul class="estante">${PAGINAS_PT.filter((x) => x !== p).map((x) => tarjeta(`${PT_PATH}/${x.slug}`, cena(x, '(min-width: 900px) 360px, 45vw'), x.curto)).join('')}</ul></nav>
</main>`,
  });
}

export function indicePt(opciones: GuiasOpciones): string {
  const descripcion = 'Ferramentas para artistas em português: contador de sílabas poéticas, preço de um quadro, grade para desenho e tamanhos de telas.';
  return moldura({
    titulo: 'Ferramentas para artistas', descripcion, path: PT_PATH, tipo: 'website', clase: 'portada', imagen: compartir('ferramentas'),
    datos: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Ferramentas para artistas', description: descripcion, inLanguage: 'pt-BR', url: SITE + PT_PATH, publisher: EDITOR }, migalhas()],
    cuerpo: `
<main>
  <div class="todos">${escena('todos', TODOS, '(min-width: 900px) 1080px, 500px', true)}</div>
  <h1>Ferramentas para artistas</h1>
  <p class="entrada">Poucas e bem feitas. Funcionam aqui mesmo, no celular, e o que você escreve não sai dele.</p>
  <section class="grupo"><ul class="estante">${PAGINAS_PT.map((p) => tarjeta(`${PT_PATH}/${p.slug}`, cena(p, '(min-width: 900px) 360px, 45vw'), p.curto, p.descricao)).join('')}</ul></section>
  ${convite(opciones)}
</main>`,
  });
}

const bySlug = new Map(PAGINAS_PT.map((p) => [p.slug, p]));

/** The Portuguese page at this address, or null if it is not one of ours. */
export function ptEn(path: string, opciones: GuiasOpciones): { status: 200 | 301 | 404; html: string; a?: string } | null {
  if (path !== '/pt' && !path.startsWith('/pt/')) return null;
  const clean = path.replace(/\/+$/, '').toLowerCase();
  if (clean === '/pt') return { status: 301, html: '', a: PT_PATH };
  if (clean !== path) return { status: 301, html: '', a: clean };
  if (path === PT_PATH) return { status: 200, html: indicePt(opciones) };
  const page = path.startsWith(`${PT_PATH}/`) ? bySlug.get(path.slice(PT_PATH.length + 1)) : undefined;
  if (page) return { status: 200, html: paginaPt(page, opciones) };
  return { status: 404, html: indicePt(opciones).replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n<meta name="robots" content="noindex" />') };
}
