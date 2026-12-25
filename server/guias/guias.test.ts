import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import middleware from '../../middleware';
import { GUIAS, GRUPOS, guiaPorSlug } from './indice';
import { GUIAS_FILES, guiasEn, paginaGuia, paginaIndice } from './pagina';
import { ESCENAS } from './escenas';
import { aHtml, ancla, linea } from './texto';

const get = (path: string, init?: RequestInit) => middleware(new Request(`https://www.makwin.art${path}`, init));

describe('el texto de las guías', () => {
  it('escapa todo antes de dar formato', () => {
    expect(linea('<b>hola</b> & **fuerte** *suave*')).toBe('&lt;b&gt;hola&lt;/b&gt; &amp; <strong>fuerte</strong> <em>suave</em>');
    expect(linea('[x](javascript:alert(1))')).not.toContain('<a');
  });
  it('tablas, listas, citas y casillas', () => {
    const { html, apartados } = aHtml('## ¿PDF, web o las dos?\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n- [ ] uno\n- [ ] dos\n\n> a\n> b');
    expect(apartados).toEqual([{ id: 'pdf-web-o-las-dos', titulo: '¿PDF, web o las dos?' }]);
    expect(html).toContain('<td data-de="B">2</td>');
    expect(html.match(/type="checkbox"/g)).toHaveLength(2);
    expect(html).toContain('<p>a<br />b</p>');
    expect(() => aHtml('| A | B |\n|---|---|\n| 1 |')).toThrow('descuadrada');
  });
});

describe('cada guía', () => {
  it.each(GUIAS.map((g) => [g.slug, g] as const))('%s está completa y sus enlaces llevan a algo', (slug, guia) => {
    const html = paginaGuia(guia, { cerrada: true });
    expect(ancla(slug)).toBe(slug);
    expect(GRUPOS.some((g) => g.id === guia.grupo)).toBe(true);
    expect(guia.descripcion.length).toBeLessThanOrEqual(165);
    // What states facts says where they come from; the tools speak for themselves.
    if (guia.grupo !== 'crear') expect(guia.fuentes.length).toBeGreaterThan(0);
    expect(guia.relacionadas).not.toContain(slug);
    for (const other of guia.relacionadas) expect(guiaPorSlug.has(other)).toBe(true);
    for (const [, to] of html.matchAll(/href="\/guias\/([a-z0-9-]+)"/g)) expect(guiaPorSlug.has(to)).toBe(true);
    expect(html.match(/<h1>/g)).toHaveLength(1);
    // Its own picture for whoever sends the link, and its own scene.
    expect(html).toContain(`property="og:image" content="https://www.makwin.art/guias/compartir/${slug}.jpg"`);
    expect(GUIAS_FILES).toContain(`/guias/compartir/${slug}.jpg`);
    expect(ESCENAS[slug][1].length).toBeGreaterThan(20);
    // The tool comes right after the title, before anything to read.
    if (html.includes('class="util"')) expect(html.slice(html.indexOf('</h1>'), html.indexOf('class="util"'))).not.toContain('<p');
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) expect(() => JSON.parse(json)).not.toThrow();
    // Nothing of the small Markdown is left unread, and the site's security rules forbid inline code.
    expect(html.replace(/<script[\s\S]*?<\/script>/g, '')).not.toMatch(/\*\*|\]\(|\{\{|^#/m);
    expect(html).not.toMatch(/<script>|\son[a-z]+=|\sstyle=/);
  });
  it('la portada las enseña todas', () => {
    const html = paginaIndice({ cerrada: false });
    for (const guia of GUIAS) expect(html).toContain(`href="/guias/${guia.slug}"`);
  });
});

describe('las direcciones', () => {
  it('se abren con la web cerrada y Google puede guardarlas', async () => {
    const res = await get('/guias/portfolio-artistico');
    expect(res.status).toBe(200);
    expect(res.headers.get('x-robots-tag')).toBeNull();
    expect(await res.text()).toContain('<link rel="canonical" href="https://www.makwin.art/guias/portfolio-artistico" />');
  });
  it('una que no existe es un 404 de verdad, y las variantes van a la buena', async () => {
    const missing = await get('/guias/nada');
    expect(missing.status).toBe(404);
    expect(await missing.text()).toContain('content="noindex"');
    expect(guiasEn('/guias/Portfolio-Artistico/', { cerrada: true })).toMatchObject({ status: 301, a: '/guias/portfolio-artistico' });
    expect(guiasEn('/guiasx', { cerrada: true })).toBeNull();
  });
  it('sus archivos existen y pasan', async () => {
    for (const file of GUIAS_FILES) {
      expect(existsSync(`public${file}`)).toBe(true);
      expect((await get(file)).headers.get('x-middleware-next')).toBe('1');
    }
    expect(JSON.parse(readFileSync('public/.well-known/tdmrep.json', 'utf8'))).toEqual([{ location: '/', 'tdm-reservation': 1 }]);
  });
  it('lo demás sigue cerrado', async () => {
    expect(await (await get('/galeria')).text()).toContain('Abrimos muy pronto');
    expect((await get('/guias', { method: 'POST' })).status).not.toBe(404);
  });
});
