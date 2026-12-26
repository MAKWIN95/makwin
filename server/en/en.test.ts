import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GUIAS } from '../guias/indice';
import { paginaEspera } from '../espera/pagina';
import { PALABRAS, traduce } from '../espera/palabras';
import { enEn, indiceEn, paginaEn } from './pagina';
import { PAGINAS_EN } from './paginas';
import { sinTraducir } from './herramientas';

const lee = (file: string) => readFileSync(file, 'utf8');
const root = globalThis as any;
const visible = (html: string) => html.replace(/<details class="idiomas">[\s\S]*?<\/details>/, '').replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<[^>]*>/g, (tag) => (tag.match(/(?:aria-label|content|placeholder|alt)="[^"]*"/g) ?? []).join(' '));
const ESPANOL = /[ñ¿¡«»]|\b(?:el|los|las|una|para|que|con|tu|tus|cuadro|obra|precio|foto de|guías|Cambiar|Condiciones|Privacidad)\b/i;

describe('the pages in English', () => {
  it.each([['index', ''] as const, ...PAGINAS_EN.map((p) => [p.slug, p.slug] as const)])('%s is whole and has no Spanish', (_, slug) => {
    for (const cerrada of [true, false]) {
      const p = PAGINAS_EN.find((x) => x.slug === slug), html = p ? paginaEn(p, { cerrada }) : indiceEn({ cerrada });
      expect(html).toContain('<html lang="en"');
      expect(visible(html).match(ESPANOL)?.[0]).toBeUndefined();
      expect(visible(html)).not.toMatch(/undefined|\*\*|\]\(|\{\{/);
      expect(html.match(/<h1>/g)).toHaveLength(1);
      expect(html).not.toMatch(/<script>|\son[a-z]+=|\sstyle=/);
      const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const [, id] of html.matchAll(/ for="([^"]+)"/g)) expect(html).toContain(` id="${id}"`);
      for (const [, to] of html.matchAll(/href="(\/en\/guides[^"]*)"/g)) expect(enEn(to, { cerrada })?.status, to).toBe(200);
      // Nothing leads back to the Spanish guides except the selector.
      expect(html.replace(/<details class="idiomas">[\s\S]*?<\/details>/, '')).not.toMatch(/<a [^>]*href="\/(guias|convocatorias|historias)/);
      const orden = [...html.matchAll(/<script src="\/guias\/([a-z-]+)\.js"/g)].map((m) => m[1]);
      expect(new Set(orden).size).toBe(orden.length);
      expect(orden.slice(0, 4)).toEqual(['tema', 'en', 'unidades', 'comun']);
      if (p) {
        expect(p.descripcion.length).toBeLessThanOrEqual(165);
        expect(GUIAS.some((g) => g.slug === p.es && g.grupo === p.grupo)).toBe(true);
        if (html.includes('class="util"')) expect(p.guino).toBeTruthy();
      }
    }
  });
  it('every Spanish guide has its English one, except the two about poetry in Spanish', () => {
    expect(GUIAS.filter((g) => !PAGINAS_EN.some((p) => p.es === g.slug)).map((g) => g.slug)).toEqual(['contador-de-silabas', 'donde-publicar-poemas']);
  });
  it('every word of the tools has a translation', () => {
    expect(sinTraducir()).toEqual([]);
    new Function('window', lee('public/guias/en.js'))(root);
    const faltan: string[] = [];
    for (const file of ['guias', 'cobrar', 'imprimir']) {
      const code = lee(`public/guias/${file}.js`);
      // What is inside T( … ), whole or in two halves, and the lists that are translated when shown.
      for (const [, dentro] of code.matchAll(/\bT\(((?:[^()']|'(?:[^'\\]|\\.)*')*)/g)) for (const [, frase] of dentro.matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (/\p{L}{2}/u.test(frase) && !(frase in root.makwinDice) && !/^[a-z]-[a-z]+$/.test(frase)) faltan.push(frase);
    }
    for (const frase of ['Borrosa', 'Bien', 'Nítida', 'Busto', 'Con fondo', 'A4', 'Artista', 'Medidas']) expect(root.makwinDice[frase]).toBeTruthy();
    expect(faltan).toEqual([]);
  });
});

describe('inches and centimetres', () => {
  new Function(lee('public/guias/unidades.js'))();
  it('writes sizes in the unit of now', () => {
    const U = root.makwinUnidad;
    expect(U.por([50, 70])).toBe('50 × 70 cm');
    expect(U.por([2.5, 4], false, 'm')).toBe('2.5 × 4 m');
    expect(['America/New_York', 'America/Toronto', 'Pacific/Honolulu', 'America/Mexico_City', 'Europe/London', ''].map(U.eeuu)).toEqual([true, true, true, false, false, false]);
  });
  it('knows the American canvases', () => {
    new Function(lee('public/guias/lienzos.js'))();
    expect(root.makwinLienzos.mira(20, 16, true)).toMatchObject({ hecho: true });
    expect(root.makwinLienzos.mira(17, 20.5, true)).toMatchObject({ hecho: false, cerca: [16, 20] });
    expect(root.makwinLienzos.mira(73, 60)).toMatchObject({ frances: { numero: 20 } });
  });
});

describe('the waiting room in other languages', () => {
  it.each(['en', 'pt'] as const)('%s: every text has a translation', (lengua) => {
    const faltan: string[] = [], cuenta = { url: 'https://x.supabase.co', key: 'k' };
    const sinSelector = (html: string) => html.replace(/<details class="idiomas">[\s\S]*?<\/details>/, '');
    for (const o of [{ acceso: true, portada: true }, { dentro: true }]) traduce(sinSelector(paginaEspera('2027-01-20T19:00:00Z', cuenta, o)), lengua, (t) => faltan.push(t));
    expect(faltan).toEqual([]);
    expect(Object.keys(PALABRAS.pt)).toEqual(Object.keys(PALABRAS.en));
    const html = paginaEspera('2027-01-20T19:00:00Z', cuenta, { lengua });
    expect(html).toContain('id="acc-usuario"');
    expect(html).toContain('data-mode="registro"');
  });
  it('and every sentence of its script too', () => {
    const doc = { documentElement: { lang: 'en' }, addEventListener() {} }, win: any = {};
    new Function('window', 'document', 'location', 'history', lee('public/espera/palabras.js'))(win, doc, { search: '' }, {});
    const frases = [...lee('public/espera/espera.js').matchAll(/\bT\((?:\(r\.body && r\.body\.error\) \|\| )?'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
    expect(frases.length).toBeGreaterThan(40);
    for (const lengua of ['en', 'pt']) for (const frase of [...frases, 'Demasiados intentos. Espera unos minutos.']) expect(win.makwinDiceEspera[lengua][frase], frase).toBeTruthy();
    expect(win.makwinT('{0} está libre.', '@ana')).toBe('@ana is free.');
  });
});
