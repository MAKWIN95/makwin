// What search engines read once the site is open. MAKWIN's pages are drawn in the browser: the
// address itself arrives empty and always answers 200, also for a work that no longer exists.
// Here the search robots get the site's own page with the same things a visitor sees already
// written in it (title, artist, picture, words, links), and a real 404 for what is gone. People
// always get the normal site, untouched and just as fast.
//
// It reads with the public key: exactly what a visitor with no account may see.

import { GUIAS, GRUPOS } from '../guias/indice';
import { GUIAS_PATH, SITE } from '../guias/pagina';
import { PAGINAS_EN } from '../en/paginas';
import { EN_PATH } from '../en/pagina';
import { PAGINAS_PT } from '../pt/paginas';
import { PT_PATH } from '../pt/pagina';
import { abiertas, CONVOCATORIAS_PATH } from '../convocatorias/pagina';
import { HISTORIAS } from '../historias/indice';
import { HISTORIAS_PATH } from '../historias/pagina';

export interface Source { url: string; key: string }

const WAIT_MS = 4000;
const SEARCH_ROBOTS = /googlebot|google-inspectiontool|bingbot|duckduckbot|applebot|yandexbot|qwantify|qwantbot|ecosiabot|slurp|petalbot|oai-searchbot|claude-searchbot|perplexitybot|amzn-searchbot/i;
export const isSearchRobot = (userAgent: string | null) => SEARCH_ROBOTS.test(userAgent ?? '');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USERNAME = /^[a-z0-9._]{1,40}$/;
/** The invented accounts used to try the site must never reach a search engine. */
const TRIAL = /^ejemplo_/;
const KINDS: Record<string, string> = { pintura: 'Obra', fotografia: 'Fotografía', poema: 'Texto', cancion: 'Canción', video: 'Vídeo' };
const SCHEMA: Record<string, string> = { pintura: 'VisualArtwork', fotografia: 'Photograph', poema: 'CreativeWork', cancion: 'MusicRecording', video: 'CreativeWork' };

const esc = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const jsonLd = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const web = (url: string | null | undefined) => (url && /^https:\/\//i.test(url) ? url : null);
function short(text: string | null | undefined, max: number): string {
  const letters = [...(text ?? '').replace(/\s+/g, ' ').trim()];
  return letters.length > max ? `${letters.slice(0, max - 1).join('').trimEnd()}…` : letters.join('');
}

interface Artist { username: string; display_name: string | null; is_banned: boolean | null }
interface Work { id: string; user_id: string; title: string | null; description: string | null; work_type: string; file_url: string | null; cover_url: string | null; created_at: string; profiles?: Artist | null }
interface Profile extends Artist { id: string; bio: string | null; avatar_url: string | null; created_at: string | null; website: string | null; instagram_url: string | null; tiktok_url: string | null }

const WORK = 'id,user_id,title,description,work_type,file_url,cover_url,created_at';
const WORK_BY = `${WORK},profiles!user_id(username,display_name,is_banned)`;

/** Throws when the database does not answer: «I don't know» must never be told as «it does not exist». */
async function ask<T>(source: Source, path: string): Promise<T[]> {
  const res = await fetch(`${source.url}/rest/v1/${path}`, { headers: { apikey: source.key, Authorization: `Bearer ${source.key}` }, signal: AbortSignal.timeout(WAIT_MS) });
  if (!res.ok) throw new Error(`base ${res.status}`);
  return (await res.json()) as T[];
}

const nameOf = (who: Artist) => who.display_name?.trim() || `@${who.username}`;
const visible = (who: Artist | null | undefined): who is Artist => !!who && !who.is_banned && !TRIAL.test(who.username);
const pictureOf = (work: Work) => web(work.cover_url) ?? (work.work_type === 'pintura' || work.work_type === 'fotografia' ? web(work.file_url) : null);
const titleOf = (work: Work) => short(work.title, 90) || 'Sin título';

interface Page { title: string; description: string; path: string; image: string | null; data: unknown[]; body: string }

function workItem(work: Work, by?: Artist): string {
  const picture = pictureOf(work);
  const words = `${titleOf(work)}${by ? `, de ${nameOf(by)}` : ''}`;
  return `<li><a href="/work/${work.id}">${picture ? `<img src="${esc(picture)}" alt="${esc(`${words}. ${KINDS[work.work_type] ?? 'Obra'}`)}" loading="lazy" />` : ''}${esc(words)}</a></li>`;
}

async function workPage(source: Source, id: string): Promise<Page | 'gone'> {
  const [work] = await ask<Work>(source, `works?id=eq.${id}&status=eq.published&select=${WORK_BY}&limit=1`);
  const by = work?.profiles;
  if (!work || !visible(by)) return 'gone';
  const more = (await ask<Work>(source, `works?user_id=eq.${work.user_id}&status=eq.published&id=neq.${id}&select=${WORK}&order=created_at.desc&limit=12`).catch(() => []));
  const kind = KINDS[work.work_type] ?? 'Obra';
  const title = titleOf(work), name = nameOf(by), picture = pictureOf(work);
  const words = (work.description ?? '').trim();
  const url = `${SITE}/work/${id}`;
  return {
    title: `${title}, de ${name} · ${kind}`,
    description: short(words, 155) || `${kind} de ${name}. Mira esta obra y las demás de su perfil en MAKWIN, la red social para artistas.`,
    path: `/work/${id}`,
    image: picture,
    data: [{
      '@context': 'https://schema.org', '@type': SCHEMA[work.work_type] ?? 'CreativeWork', name: title, url, dateCreated: work.created_at,
      ...(words ? (work.work_type === 'poema' ? { text: words, genre: 'Poesía' } : { description: short(words, 500) }) : {}),
      ...(picture ? { image: picture } : {}),
      creator: { '@type': 'Person', name, url: `${SITE}/u/${by.username}` },
      copyrightHolder: { '@type': 'Person', name },
    }],
    body: `<article><h1>${esc(title)}</h1><p>${kind} de <a href="/u/${esc(by.username)}">${esc(name)}</a></p>${picture ? `<img src="${esc(picture)}" alt="${esc(`${title}, de ${name}. ${kind}`)}" />` : ''}${words ? `<p>${esc(words).replace(/\r?\n/g, '<br />')}</p>` : ''}</article>${more.length ? `<section><h2>Más obras de ${esc(name)}</h2><ul>${more.map((w) => workItem(w)).join('')}</ul></section>` : ''}`,
  };
}

async function profilePage(source: Source, username: string): Promise<Page | 'gone'> {
  const [who] = await ask<Profile>(source, `profiles?username=eq.${username}&select=id,username,display_name,bio,avatar_url,is_banned,created_at,website,instagram_url,tiktok_url&limit=1`);
  if (!who || !visible(who)) return 'gone';
  const works = await ask<Work>(source, `works?user_id=eq.${who.id}&status=eq.published&select=${WORK}&order=created_at.desc&limit=60`);
  const name = nameOf(who), bio = (who.bio ?? '').trim();
  const kinds = [...new Set(works.map((w) => (KINDS[w.work_type] ?? '').toLowerCase()).filter(Boolean))];
  const links = [who.website, who.instagram_url, who.tiktok_url].map(web).filter(Boolean);
  const avatar = web(who.avatar_url);
  return {
    title: `${name} (@${who.username})${kinds.length ? `: ${kinds.join(', ')}` : ''}`,
    description: short(bio, 155) || `Las obras de ${name}${kinds.length ? ` (${kinds.join(', ')})` : ''} en MAKWIN, la red social para artistas.`,
    path: `/u/${who.username}`,
    image: works.map(pictureOf).find(Boolean) ?? avatar,
    data: [{
      '@context': 'https://schema.org', '@type': 'ProfilePage', url: `${SITE}/u/${who.username}`, ...(who.created_at ? { dateCreated: who.created_at } : {}),
      mainEntity: { '@type': 'Person', name, alternateName: `@${who.username}`, identifier: who.username, url: `${SITE}/u/${who.username}`, ...(bio ? { description: short(bio, 500) } : {}), ...(avatar ? { image: avatar } : {}), ...(links.length ? { sameAs: links } : {}) },
    }],
    body: `<h1>${esc(name)}</h1><p>@${esc(who.username)}</p>${bio ? `<p>${esc(bio)}</p>` : ''}${works.length ? `<h2>Obras de ${esc(name)}</h2><ul>${works.map((w) => workItem(w)).join('')}</ul>` : ''}`,
  };
}

async function homePage(source: Source): Promise<Page> {
  const works = (await ask<Work>(source, `works?status=eq.published&select=${WORK_BY}&order=created_at.desc&limit=80`)).filter((w) => visible(w.profiles));
  return {
    title: 'MAKWIN · La red social para artistas',
    description: 'MAKWIN es la red social para artistas: comparte tu pintura, escultura, fotografía, poesía, música y vídeo, monta tu portfolio y descubre a otros artistas.',
    path: '/',
    image: null,
    data: [],
    body: `<h1>MAKWIN, la red social para artistas</h1><p>Pintura, ilustración, escultura, artesanía, fotografía, música, poesía y vídeo. Sube tus obras, monta tu portfolio y descubre a otros artistas. Todo tu arte, en un enlace.</p><p><a href="/registro">Crea tu cuenta</a></p><h2>Últimas obras</h2><ul>${works.map((w) => workItem(w, w.profiles!)).join('')}</ul><p><a href="/convocatorias">Convocatorias de arte abiertas</a></p><h2>Guías para artistas</h2>${GRUPOS.map((g) => `<ul>${GUIAS.filter((x) => x.grupo === g.id).map((x) => `<li><a href="${GUIAS_PATH}/${x.slug}">${esc(x.titulo)}</a></li>`).join('')}</ul>`).join('')}`,
  };
}

/** The site's own page with this one's head and words written in it. The app replaces the words when it starts. */
export function escribirEn(shell: string, page: Page): string {
  const url = esc(SITE + page.path), title = esc(page.title), description = esc(page.description), image = page.image ? esc(page.image) : null;
  const named = /MAKWIN/.test(page.title) ? title : `${title} · MAKWIN`;
  // Functions, not strings: a «$&» in a title would otherwise be read as an instruction.
  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${named}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a: string) => a + description)
    .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, (_, a: string) => a + title)
    .replace(/(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*/g, (_, a: string) => a + description)
    .replace(/(<meta property="og:url" content=")[^"]*/, (_, a: string) => a + url);
  if (image) {
    html = html
      .replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*/g, (_, a: string) => a + image)
      .replace(/\s*<meta property="og:image:(?:width|height|alt)"[^>]*>/g, '');
  }
  return html
    .replace('</head>', () => `<link rel="canonical" href="${url}" />\n${page.data.map(jsonLd).join('\n')}\n</head>`)
    .replace('<div id="root"></div>', () => `<div id="root"><main>${page.body}</main></div>`);
}

const pageHeaders = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'User-Agent' };

/**
 * The written page for a search robot asking about the home page, a work or an artist; a real 404
 * for what is not there; null (the normal site) for everything else or if anything fails.
 */
export async function paginaParaBuscador(req: Request, source: Source | null): Promise<Response | null> {
  if (!source || (req.method !== 'GET' && req.method !== 'HEAD') || !isSearchRobot(req.headers.get('user-agent'))) return null;
  const url = new URL(req.url);
  const [, section, rawId, rest] = url.pathname.split('/');
  try {
    let page: Page | 'gone' | null = null;
    if (url.pathname === '/' || url.pathname === '/galeria') page = await homePage(source);
    else if (section === 'work' && rawId) { const id = decodeURIComponent(rawId).toLowerCase(); page = UUID.test(id) ? await workPage(source, id) : 'gone'; }
    else if (section === 'u' && rawId && !rest) { const id = decodeURIComponent(rawId).toLowerCase(); page = USERNAME.test(id) ? await profilePage(source, id) : 'gone'; }
    if (!page) return null;
    if (page === 'gone') return new Response(req.method === 'HEAD' ? null : '<!doctype html><html lang="es"><head><meta charset="utf-8" /><title>Página no encontrada · MAKWIN</title><meta name="robots" content="noindex" /></head><body><h1>Aquí no cuelga nada</h1><p><a href="/">Volver a MAKWIN</a></p></body></html>', { status: 404, headers: pageHeaders });
    // Asked without the robot's name, so this same door lets it through to the file.
    const shell = await fetch(new URL('/index.html', url), { headers: { 'user-agent': 'makwin-interno' }, signal: AbortSignal.timeout(WAIT_MS) });
    if (!shell.ok) return null;
    const html = await shell.text();
    if (!html.includes('<div id="root"></div>')) return null;
    return new Response(req.method === 'HEAD' ? null : escribirEn(html, page), { status: 200, headers: pageHeaders });
  } catch {
    return null;
  }
}

/* ---------- the map of the site ---------- */

const PER_PAGE = 1000;
const MAX_WORKS = 45_000;
interface Entry { path: string; lastmod?: string }

const entry = ({ path, lastmod }: Entry) => `<url><loc>${esc(SITE + path)}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}</url>`;
const guides = (): Entry[] => [
  { path: GUIAS_PATH, lastmod: GUIAS.map((g) => g.actualizada).sort().reverse()[0] },
  ...GUIAS.map((g) => ({ path: `${GUIAS_PATH}/${g.slug}`, lastmod: g.actualizada })),
  { path: EN_PATH, lastmod: PAGINAS_EN.map((p) => p.actualizada).sort().reverse()[0] },
  ...PAGINAS_EN.map((p) => ({ path: `${EN_PATH}/${p.slug}`, lastmod: p.actualizada })),
  { path: PT_PATH, lastmod: PAGINAS_PT.map((p) => p.atualizada).sort().reverse()[0] },
  ...PAGINAS_PT.map((p) => ({ path: `${PT_PATH}/${p.slug}`, lastmod: p.atualizada })),
  ...(abiertas().length ? [{ path: CONVOCATORIAS_PATH }] : []),
  ...(HISTORIAS.length ? [{ path: HISTORIAS_PATH }] : []),
  ...HISTORIAS.map((h) => ({ path: `${HISTORIAS_PATH}/${h.slug}`, lastmod: h.publicada })),
];

/** Every address worth finding. While the site is closed, only the guides: the rest shows the countdown. */
export async function mapaDelSitio(source: Source | null, cerrada: boolean): Promise<string> {
  const entries: Entry[] = [{ path: '/' }, ...guides()];
  if (!cerrada) {
    entries.push({ path: '/beats' });
    const artists = new Map<string, string>();
    try {
      for (let from = 0; source && from < MAX_WORKS; from += PER_PAGE) {
        const works = await ask<Pick<Work, 'id' | 'created_at' | 'profiles'>>(source, `works?status=eq.published&select=id,created_at,profiles!user_id(username,display_name,is_banned)&order=created_at.desc,id&limit=${PER_PAGE}&offset=${from}`);
        for (const work of works) {
          if (!visible(work.profiles)) continue;
          entries.push({ path: `/work/${work.id}`, lastmod: work.created_at });
          // Newest first: the first one seen of an artist is the day their page last changed.
          if (!artists.has(work.profiles.username)) artists.set(work.profiles.username, work.created_at);
        }
        if (works.length < PER_PAGE) break;
      }
    } catch { /* the guides and what was read so far still make a valid map */ }
    for (const [username, lastmod] of artists) entries.push({ path: `/u/${username}`, lastmod });
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(entry).join('\n')}\n</urlset>\n`;
}
