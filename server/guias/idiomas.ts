// Which Spanish page and which Portuguese one are the same thing in the two languages, and which
// of the two somebody gets.
import { PAGINAS_PT } from '../pt/paginas';

const SITE = 'https://www.makwin.art';
const PARES: [string, string][] = [
  ['/guias', '/pt/ferramentas'],
  ...PAGINAS_PT.filter((p) => p.es).map((p): [string, string] => [`/guias/${p.es}`, `/pt/ferramentas/${p.slug}`]),
];
const parDe = (path: string) => PARES.find((p) => p.includes(path));

/** The lines that tell a search engine where the other language is; nothing for a page with only one. */
export function alternosDe(path: string): string {
  const par = parDe(path);
  return par ? `<link rel="alternate" hreflang="es" href="${SITE}${par[0]}" />\n<link rel="alternate" hreflang="pt" href="${SITE}${par[1]}" />\n<link rel="alternate" hreflang="x-default" href="${SITE}${par[0]}" />\n` : '';
}

/** The way to the same page in the other language, for the top of the page. */
export function enlaceIdioma(path: string): string {
  const par = parDe(path);
  if (!par) return '';
  return path === par[0]
    ? `<a class="idioma" href="${par[1]}" lang="pt" hreflang="pt" aria-label="PT, ver em português">PT</a>`
    : `<a class="idioma" href="${par[0]}" lang="es" hreflang="es" aria-label="ES, ver en español">ES</a>`;
}

export const IDIOMA_COOKIE = 'makwin_idioma';
const recuerda = (value: string, seconds: number) => `${IDIOMA_COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;

/** Does this phone put Portuguese before Spanish? «en, pt» does; «es, pt», or saying nothing, does not. */
export function prefierePortugues(aceptados: string | null): boolean {
  const peso = { es: 0, pt: 0 };
  for (const parte of (aceptados ?? '').toLowerCase().split(',')) {
    const [idioma, ...resto] = parte.trim().split(';');
    const corto = idioma.split('-')[0];
    if (corto !== 'es' && corto !== 'pt') continue;
    const q = resto.map((r) => /^\s*q=([\d.]+)\s*$/.exec(r)?.[1]).find(Boolean);
    peso[corto] = Math.max(peso[corto], q === undefined ? 1 : Number(q) || 0);
  }
  return peso.pt > peso.es;
}

/**
 * What to do with somebody who asks for a page that exists in both languages:
 * - `a`: send them to the Portuguese one (only from the Spanish one, and never a robot);
 * - `cookie`: remember, or forget, that they chose Spanish. Choosing is coming from the page in
 *   the other language, so the link needs no script and no odd address for search engines.
 * Null when the page has only one language.
 */
export function eligeIdioma(req: Request, robot: boolean): { a?: string; cookie?: string } | null {
  const url = new URL(req.url);
  const par = parDe(url.pathname);
  if (!par) return null;
  let desde = '';
  try {
    const antes = new URL(req.headers.get('referer') ?? '');
    if (antes.host === url.host) desde = antes.pathname;
  } catch { /* came from nowhere we know */ }
  const cambia = desde === par[0] || desde === par[1] ? desde !== url.pathname : false;
  const quiereEs = new RegExp(`(?:^|;\\s*)${IDIOMA_COOKIE}=es(?:;|$)`).test(req.headers.get('cookie') ?? '');
  if (url.pathname === par[1]) return cambia && quiereEs ? { cookie: recuerda('', 0) } : {};
  if (cambia) return { cookie: recuerda('es', 365 * 24 * 3600) };
  if (robot || quiereEs || !prefierePortugues(req.headers.get('accept-language'))) return {};
  return { a: par[1] + url.search };
}
