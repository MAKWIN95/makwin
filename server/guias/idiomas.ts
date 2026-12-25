// Which Spanish page and which Portuguese one are the same thing in the two languages.
import { PAGINAS_PT } from '../pt/paginas';

const SITE = 'https://www.makwin.art';
const PARES: [string, string][] = [
  ['/guias', '/pt/ferramentas'],
  ...PAGINAS_PT.filter((p) => p.es).map((p): [string, string] => [`/guias/${p.es}`, `/pt/ferramentas/${p.slug}`]),
];

/** The lines that tell a search engine where the other language is; nothing for a page with only one. */
export function alternosDe(path: string): string {
  const par = PARES.find((p) => p.includes(path));
  return par ? `<link rel="alternate" hreflang="es" href="${SITE}${par[0]}" />\n<link rel="alternate" hreflang="pt" href="${SITE}${par[1]}" />\n<link rel="alternate" hreflang="x-default" href="${SITE}${par[0]}" />\n` : '';
}
