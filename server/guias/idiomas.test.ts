import { describe, expect, it } from 'vitest';
import middleware from '../../middleware';
import { prefierePortugues } from './idiomas';

const ES = '/guias/contador-de-silabas', PT = '/pt/ferramentas/contador-de-silabas-poeticas', SITE = 'https://www.makwin.art';
const pide = (path: string, headers: Record<string, string> = {}) => middleware(new Request(SITE + path, { headers }));
const BRASIL = { 'accept-language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7' };

describe('el idioma de las guías', () => {
  it.each([
    ['pt-BR,pt;q=0.9,en;q=0.8', true], ['pt-PT', true], ['en-US,en;q=0.9,pt;q=0.8,es;q=0.7', true], ['pt;q=0.5,es;q=0.5', false],
    ['es-ES,es;q=0.9,pt;q=0.8', false], ['ca,es;q=0.9,pt;q=0.2', false], ['en-US', false], ['*', false], ['pt;q=0', false], ['', false], [null, false],
  ])('%s → portugués: %s', (aceptados, esperado) => expect(prefierePortugues(aceptados)).toBe(esperado));

  it('un móvil en portugués llega a la portuguesa, con lo que llevara la dirección', async () => {
    const res = await pide(`${ES}?utm_source=x`, BRASIL);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(`${PT}?utm_source=x`);
    expect(res.headers.get('vary')).toContain('Accept-Language');
    expect((await pide('/guias', BRASIL)).headers.get('location')).toBe('/pt/ferramentas');
    // From a search result or from another page of ours it is the same.
    expect((await pide(ES, { ...BRASIL, referer: 'https://www.google.com/' })).status).toBe(302);
    expect((await pide(ES, { ...BRASIL, referer: `${SITE}/guias/firmar-un-cuadro` })).status).toBe(302);
  });
  it('sin pareja, en español o sin decir idioma, nadie se mueve', async () => {
    for (const [path, headers] of [['/guias/firmar-un-cuadro', BRASIL], ['/convocatorias', BRASIL], [ES, { 'accept-language': 'es-MX,es' }], [ES, {}], [PT, { 'accept-language': 'es-ES' }], [PT, BRASIL]] as const)
      expect((await pide(path, headers)).status, path).toBe(200);
  });
  it('los buscadores ven cada página en su dirección', async () => {
    const res = await pide(ES, { ...BRASIL, 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain(`rel="canonical" href="${SITE}${ES}"`);
  });
  it('elegir español se recuerda, y volver al portugués lo olvida', async () => {
    const elegido = await pide(ES, { ...BRASIL, referer: SITE + PT });
    expect(elegido.status).toBe(200);
    const cookie = elegido.headers.get('set-cookie')!;
    expect(cookie).toMatch(/^makwin_idioma=es; .*Max-Age=31536000/);
    const con = { ...BRASIL, cookie: `otra=1; ${cookie.split(';')[0]}` };
    expect((await pide(ES, con)).status).toBe(200);
    expect((await pide('/guias', con)).status).toBe(200);
    const vuelta = await pide(PT, { ...con, referer: SITE + ES });
    expect(vuelta.status).toBe(200);
    expect(vuelta.headers.get('set-cookie')).toMatch(/^makwin_idioma=; .*Max-Age=0/);
  });
  it('cada una lleva arriba el paso a la otra, y solo si existe', async () => {
    const texto = async (path: string) => (await pide(path)).text();
    expect(await texto(ES)).toContain(`<a class="idioma" href="${PT}"`);
    expect(await texto(PT)).toContain(`<a class="idioma" href="${ES}"`);
    expect(await texto('/pt/ferramentas')).toContain('<a class="idioma" href="/guias"');
    expect(await texto('/guias/firmar-un-cuadro')).not.toContain('class="idioma"');
  });
  it('el logo vuelve al inicio de estas páginas, y desde el inicio va a MAKWIN', async () => {
    const logo = async (path: string) => /<a class="marca" href="([^"]+)"/.exec(await (await pide(path)).text())![1];
    for (const path of [ES, '/convocatorias', '/guias/firmar-un-cuadro']) expect(await logo(path), path).toBe('/guias');
    expect(await logo(PT)).toBe('/pt/ferramentas');
    for (const path of ['/guias', '/pt/ferramentas']) expect(await logo(path), path).toBe('/');
  });
});
