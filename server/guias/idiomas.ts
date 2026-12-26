// The languages of the open pages: which pages are the same thing in each one, the selector at the
// top, and which one somebody gets. Nobody is asked anything: it is read from what every browser
// says by itself (its languages) and, if it says none, from the country Vercel sees. To add a
// language: its line in LENGUAS, its pages in GRUPOS and its words (server/en is the example).
import { PAGINAS_PT } from '../pt/paginas';
import { PAGINAS_EN } from '../en/paginas';

const SITE = 'https://www.makwin.art';
export type Lengua = 'es' | 'en' | 'pt';

/** `inicio`: where a page that does not exist in that language sends to. */
export const LENGUAS: Record<Lengua, { nombre: string; html: string; og: string; inicio: string; cambiar: string }> = {
  es: { nombre: 'Español', html: 'es', og: 'es_ES', inicio: '/guias', cambiar: 'Idioma: español' },
  en: { nombre: 'English', html: 'en', og: 'en_US', inicio: '/en/guides', cambiar: 'Language: English' },
  pt: { nombre: 'Português', html: 'pt-BR', og: 'pt_BR', inicio: '/pt/ferramentas', cambiar: 'Idioma: português' },
};
const CUALES = Object.keys(LENGUAS) as Lengua[];
const esLengua = (value: string | undefined): value is Lengua => CUALES.includes(value as Lengua);

type Grupo = Partial<Record<Lengua, string>>;
const inicios: Grupo = { es: LENGUAS.es.inicio, en: LENGUAS.en.inicio, pt: LENGUAS.pt.inicio };
const porEs = new Map<string, Grupo>();
const pon = (es: string, lengua: Lengua, path: string) => porEs.set(es, { ...(porEs.get(es) ?? { es: `/guias/${es}` }), [lengua]: path });
for (const p of PAGINAS_EN) pon(p.es, 'en', `${LENGUAS.en.inicio}/${p.slug}`);
for (const p of PAGINAS_PT) if (p.es) pon(p.es, 'pt', `${LENGUAS.pt.inicio}/${p.slug}`);
const GRUPOS: Grupo[] = [inicios, ...porEs.values()];
const porPath = new Map(GRUPOS.flatMap((g) => Object.values(g).map((path) => [path, g] as const)));

/** The language an address of ours is written in. */
export const lenguaDe = (path: string): Lengua => (/^\/en(\/|$)/.test(path) ? 'en' : /^\/pt(\/|$)/.test(path) ? 'pt' : 'es');

/** The lines that tell a search engine where the other languages are; nothing for a page with only one. */
export function alternosDe(path: string): string {
  const grupo = porPath.get(path);
  if (!grupo) return '';
  const linea = (lang: string, to: string) => `<link rel="alternate" hreflang="${lang}" href="${SITE}${to}" />\n`;
  return CUALES.filter((l) => grupo[l]).map((l) => linea(l, grupo[l]!)).join('') + linea('x-default', grupo.en ?? grupo.es!);
}

const GLOBO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" /><path d="M3.6 12h16.8M12 3.4c2.6 2.5 3.8 5.4 3.8 8.6s-1.2 6.1-3.8 8.6c-2.6-2.5-3.8-5.4-3.8-8.6s1.2-6.1 3.8-8.6Z" /></svg>';
const FLECHA = '<svg class="idiomas-mas" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>';

/** The selector. It works with no script: a piece that opens and one link for each language. */
export function selector(actual: Lengua, a: (l: Lengua) => string): string {
  return `<details class="idiomas"><summary aria-label="${LENGUAS[actual].cambiar}">${GLOBO}<span>${actual.toUpperCase()}</span>${FLECHA}</summary><ul>${CUALES
    .map((l) => `<li><a href="${a(l)}" lang="${LENGUAS[l].html}" hreflang="${l}"${l === actual ? ' aria-current="true"' : ''}>${LENGUAS[l].nombre}</a></li>`).join('')}</ul></details>`;
}
/** To the same page in each language, or to the start of that language when there is none. */
export const selectorDe = (path: string) =>
  selector(lenguaDe(path), (l) => (l === lenguaDe(path) ? path : porPath.get(path)?.[l] ?? LENGUAS[l].inicio));

export const IDIOMA_COOKIE = 'makwin_idioma';
/** Kept only when somebody chooses with the selector, never by itself. */
export const recuerda = (l: Lengua) => `${IDIOMA_COOKIE}=${l}; Path=/; Max-Age=${365 * 24 * 3600}; HttpOnly; Secure; SameSite=Lax`;

// Who reads Spanish anyway: Catalan, Galician, Basque, Asturian and Aragonese phones.
const CERCA: Record<string, Lengua> = { ca: 'es', gl: 'es', eu: 'es', ast: 'es', an: 'es' };
const PAISES: Record<string, Lengua> = Object.fromEntries([
  ...'ES MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ AD'.split(' ').map((p) => [p, 'es']),
  ...'BR PT AO MZ CV GW ST TL'.split(' ').map((p) => [p, 'pt']),
]);

/** The best language for what a browser says of itself. Null when it says nothing. */
export function lenguaPreferida(aceptados: string | null, pais: string | null = null): Lengua | null {
  const lista = (aceptados ?? '').toLowerCase().split(',').map((parte, i) => {
    const [idioma, ...resto] = parte.trim().split(';');
    const q = resto.map((r) => /^\s*q=([\d.]+)\s*$/.exec(r)?.[1]).find((v) => v !== undefined);
    return { corto: idioma.split('-')[0], q: q === undefined ? 1 : Number(q) || 0, i };
  }).filter((x) => /^[a-z]{2,3}$/.test(x.corto) && x.q > 0).sort((a, b) => b.q - a.q || a.i - b.i);
  for (const { corto } of lista) if (esLengua(corto)) return corto;
  for (const { corto } of lista) if (CERCA[corto]) return CERCA[corto];
  // It speaks, but none of ours: English is the one most people can read.
  if (lista.length) return 'en';
  return pais ? PAISES[pais.toUpperCase()] ?? 'en' : null;
}

/** What somebody chose once with the selector, or else what their browser prefers. */
export function lenguaDelVisitante(req: Request): Lengua | null {
  const elegida = new RegExp(`(?:^|;\\s*)${IDIOMA_COOKIE}=([a-z]{2})(?:;|$)`).exec(req.headers.get('cookie') ?? '')?.[1];
  return esLengua(elegida) ? elegida : lenguaPreferida(req.headers.get('accept-language'), req.headers.get('x-vercel-ip-country'));
}

const NUESTRAS = /^\/(guias|en|pt|convocatorias|historias)(\/|$)/;
const BUSCADOR = /(^|\.)(google|bing|duckduckgo|ecosia|yahoo|qwant|startpage|yandex|brave)\.[a-z.]+$/;

/**
 * What to do with somebody who asks for a page that exists in several languages:
 * - `a`: send them to the one in their language (never a robot: search engines must see each page);
 * - `cookie`: remember the language they chose. Choosing is coming from a page of ours in another
 *   language, so the selector needs no script and no odd address for search engines.
 * Null when the page has only one language.
 */
export function eligeIdioma(req: Request, robot: boolean): { a?: string; cookie?: string } | null {
  const url = new URL(req.url);
  const grupo = porPath.get(url.pathname);
  if (!grupo) return null;
  if (robot) return {};
  const esta = lenguaDe(url.pathname);
  let antes: URL | null = null;
  try { antes = new URL(req.headers.get('referer') ?? ''); } catch { /* came from nowhere we know */ }
  if (antes?.host === url.host && NUESTRAS.test(antes.pathname) && lenguaDe(antes.pathname) !== esta) return { cookie: recuerda(esta) };
  const suya = lenguaDelVisitante(req);
  if (!suya || suya === esta || !grupo[suya]) return {};
  // Somebody who searched in English, or in Spanish, and picked a result wants it in that language,
  // whatever their phone says. Portuguese searches do find Spanish pages: those are still moved.
  if (antes && BUSCADOR.test(antes.hostname) && !(esta === 'es' && suya === 'pt')) return {};
  return { a: grupo[suya]! + url.search };
}
