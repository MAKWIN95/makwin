import { describe, expect, it } from 'vitest';
import middleware from '../../middleware';
import { PAGINAS_EN } from '../en/paginas';
import { LENGUAS, lenguaPreferida } from './idiomas';

const ES = '/guias/medidas-de-lienzos', PT = '/pt/ferramentas/tamanhos-de-telas-para-pintura', EN = '/en/guides/canvas-sizes', SITE = 'https://www.makwin.art';
const pide = (path: string, headers: Record<string, string> = {}) => middleware(new Request(SITE + path, { headers }));
const BRASIL = { 'accept-language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7' }, EEUU = { 'accept-language': 'en-US,en;q=0.9' }, ESPANA = { 'accept-language': 'es-ES,es;q=0.9,en;q=0.8' };
const ROBOT = { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' };

describe('el idioma de las páginas abiertas', () => {
  it.each([
    ['pt-BR,pt;q=0.9,en;q=0.8', null, 'pt'], ['en-US,en;q=0.9,pt;q=0.8,es;q=0.7', null, 'en'], ['es-ES,es;q=0.9,pt;q=0.8', null, 'es'], ['en;q=0.4,es;q=0.8', null, 'es'],
    // Whoever reads Catalan, Galician or Basque reads Spanish; whoever speaks none of ours gets English.
    ['ca,es;q=0.9,en;q=0.2', null, 'es'], ['ca-ES', null, 'es'], ['ca,en;q=0.5', null, 'en'], ['de-DE,de;q=0.9', null, 'en'], ['fr,es;q=0.5', null, 'es'], ['zh-CN', 'CN', 'en'],
    // The country only speaks when the browser does not.
    ['en-GB', 'ES', 'en'], [null, 'MX', 'es'], ['*', 'BR', 'pt'], ['', 'US', 'en'], [null, 'DE', 'en'], ['pt;q=0', 'ES', 'es'], [null, null, null], ['', null, null],
  ])('%s en %s → %s', (aceptados, pais, esperada) => expect(lenguaPreferida(aceptados, pais)).toBe(esperada));

  it('cada uno llega a la suya, con lo que llevara la dirección', async () => {
    const res = await pide(`${ES}?utm_source=x`, BRASIL);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(`${PT}?utm_source=x`);
    expect(res.headers.get('vary')).toContain('Accept-Language');
    expect(res.headers.get('set-cookie')).toBeNull();
    for (const [desde, quien, a] of [['/guias', EEUU, '/en/guides'], [ES, EEUU, EN], [PT, EEUU, EN], [EN, ESPANA, ES], [EN, BRASIL, PT], ['/en/guides', BRASIL, '/pt/ferramentas'], [ES, { 'x-vercel-ip-country': 'GB' }, EN]] as const)
      expect((await pide(desde, quien)).headers.get('location'), desde).toBe(a);
    // Coming from the countdown or from another page in the same language is not choosing.
    expect((await pide('/guias', { ...EEUU, referer: `${SITE}/` })).status).toBe(302);
    expect((await pide(ES, { ...EEUU, referer: `${SITE}/guias/firmar-un-cuadro` })).status).toBe(302);
  });
  it('en la suya, sin pareja en ella o sin decir idioma, nadie se mueve', async () => {
    for (const [path, headers] of [['/guias/firmar-un-cuadro', BRASIL], ['/guias/contador-de-silabas', EEUU], ['/convocatorias', EEUU], [ES, ESPANA], [ES, {}], [PT, BRASIL], [EN, EEUU]] as const)
      expect((await pide(path, headers)).status, path).toBe(200);
  });
  it('quien elige un resultado en un buscador se queda en ese idioma', async () => {
    const referer = 'https://www.google.com/';
    expect((await pide(ES, { ...EEUU, referer })).status).toBe(200);
    expect((await pide(EN, { ...ESPANA, referer })).status).toBe(200);
    expect((await pide(ES, { ...BRASIL, referer })).status).toBe(302);
  });
  it('los buscadores ven cada página en su dirección', async () => {
    for (const path of [ES, PT, EN]) {
      const res = await pide(path, { ...BRASIL, ...ROBOT });
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain(`rel="canonical" href="${SITE}${path}"`);
      for (const [l, to] of [['es', ES], ['en', EN], ['pt', PT], ['x-default', EN]]) expect(html).toContain(`<link rel="alternate" hreflang="${l}" href="${SITE}${to}" />`);
    }
  });
  it('lo que se elige en el selector se recuerda y manda', async () => {
    const elegido = await pide(ES, { ...EEUU, referer: SITE + EN });
    expect(elegido.status).toBe(200);
    const cookie = elegido.headers.get('set-cookie')!;
    expect(cookie).toMatch(/^makwin_idioma=es; .*Max-Age=31536000/);
    const con = { ...EEUU, cookie: `otra=1; ${cookie.split(';')[0]}` };
    expect((await pide(ES, con)).status).toBe(200);
    expect((await pide(EN, con)).headers.get('location')).toBe(ES);
    expect((await pide(EN, { ...con, referer: SITE + ES })).headers.get('set-cookie')).toMatch(/^makwin_idioma=en;/);
    expect((await pide(ES, { ...EEUU, cookie: 'makwin_idioma=xx' })).status).toBe(302);
  });
  it('todas llevan arriba el selector, y todo lo que ofrece existe', async () => {
    for (const path of [ES, PT, EN, '/guias', '/convocatorias', '/guias/contador-de-silabas', ...PAGINAS_EN.map((p) => `/en/guides/${p.slug}`)]) {
      const html = await (await pide(path)).text();
      const enlaces = [.../<details class="idiomas">[\s\S]*?<\/details>/.exec(html)![0].matchAll(/href="([^"]+)" lang="[^"]+" hreflang="([a-z]+)"/g)];
      expect(enlaces.map((e) => e[2])).toEqual(Object.keys(LENGUAS));
      for (const [, to] of enlaces) expect((await pide(to)).status, `${path} → ${to}`).toBe(200);
    }
  });
  it('el logo vuelve al inicio de estas páginas, y desde el inicio va a MAKWIN', async () => {
    const logo = async (path: string) => /<a class="marca" href="([^"]+)"/.exec(await (await pide(path)).text())![1];
    for (const path of [ES, '/convocatorias', '/guias/firmar-un-cuadro']) expect(await logo(path), path).toBe('/guias');
    expect(await logo(PT)).toBe('/pt/ferramentas');
    expect(await logo(EN)).toBe('/en/guides');
    for (const path of ['/guias', '/pt/ferramentas', '/en/guides']) expect(await logo(path), path).toBe('/');
  });
});

describe('la cuenta atrás', () => {
  const texto = async (path: string, headers: Record<string, string> = {}) => (await pide(path, headers)).text();
  it('habla el idioma de quien entra, y a los buscadores en español', async () => {
    expect(await texto('/', EEUU)).toContain('We open in');
    expect(await texto('/', BRASIL)).toContain('Abrimos em');
    expect(await texto('/', { 'accept-language': 'ca' })).toContain('Abrimos en');
    expect(await texto('/', { ...EEUU, ...ROBOT })).toContain('Abrimos en');
    expect(await texto('/', EEUU)).toContain('href="/en/guides"');
  });
  it('lo elegido se recuerda; lo que no existe no hace nada', async () => {
    const res = await pide('/?idioma=es', EEUU);
    expect(res.headers.get('set-cookie')).toMatch(/^makwin_idioma=es;/);
    expect(await res.text()).toContain('Abrimos en');
    expect(await texto('/', { ...EEUU, cookie: 'makwin_idioma=pt' })).toContain('Abrimos em');
    expect((await pide('/?idioma=toString', EEUU)).headers.get('set-cookie')).toBeNull();
  });
  it('los textos legales salen en inglés a quien no lee español', async () => {
    expect(await texto('/privacidad', EEUU)).toContain('<html lang="en">');
    expect(await texto('/privacidad', ESPANA)).toContain('<html lang="es">');
  });
});
