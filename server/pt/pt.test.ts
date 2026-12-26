import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import middleware from '../../middleware';
import { guiaPorSlug } from '../guias/indice';
import { paginaGuia } from '../guias/pagina';
import { PAGINAS_PT } from './paginas';
import { PT_PATH, indicePt, paginaPt, ptEn } from './pagina';

const root = globalThis as any;
for (const name of ['pt-preco', 'pt-grade']) new Function(readFileSync(`public/guias/${name}.js`, 'utf8'))();
const get = (path: string) => middleware(new Request(`https://www.makwin.art${path}`));
const palabras = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');

describe('as páginas em português', () => {
  it.each([['índice', ''] as const, ...PAGINAS_PT.map((p) => [p.slug, p.slug] as const)])('%s não tem espanhol', (_, slug) => {
    for (const cerrada of [true, false]) {
      const html = slug ? paginaPt(PAGINAS_PT.find((p) => p.slug === slug)!, { cerrada }) : indicePt({ cerrada });
      expect(html).toContain('<html lang="pt-BR"');
      // Words and letters Portuguese does not have. The sum in the text about Spanish verse is allowed.
      // The selector says each language in its own words.
      const dicho = palabras(html).replace(/<details class="idiomas">[\s\S]*?<\/details>/, '').replace(/<[^>]*(?:class|href|id|src)="[^"]*"[^>]*>/g, (tag) => (tag.match(/(?:aria-label|content|placeholder)="[^"]*"/g) ?? []).join(' ')).replace('endecasílabo', '');
      expect(dicho).not.toMatch(/ñ|¿|¡|\b(?:Guías|Convocatorias|Secciones|Cambiar|Condiciones|Privacidad|artistas en|enlace|tus|hasta|cuánto|obras de tu|Sigue|Otras guías|abre el)\b/);
      expect(html).toContain('/guias/comun.js');
      expect(html.match(/<h1>/g)).toHaveLength(1);
      expect(html).not.toMatch(/<script>|\son[a-z]+=|\sstyle=/);
      expect(palabras(html)).not.toMatch(/\*\*|\]\(|\{\{|^#/m);
      const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const [, to] of html.matchAll(/href="\/pt\/ferramentas\/([a-z0-9-]+)"/g)) expect(PAGINAS_PT.some((p) => p.slug === to)).toBe(true);
      for (const [, id] of html.matchAll(/ for="([^"]+)"/g)) expect(html).toContain(` id="${id}"`);
    }
  });
  it('cada uma e a espanhola apontam uma para a outra', () => {
    for (const p of PAGINAS_PT) {
      expect(p.descricao.length).toBeLessThanOrEqual(165);
      const aqui = paginaPt(p, { cerrada: true }), la = paginaGuia(guiaPorSlug.get(p.es!)!, { cerrada: true });
      for (const html of [aqui, la]) {
        expect(html).toContain(`hreflang="es" href="https://www.makwin.art/guias/${p.es}"`);
        expect(html).toContain(`hreflang="pt" href="https://www.makwin.art${PT_PATH}/${p.slug}"`);
      }
    }
    expect(paginaGuia(guiaPorSlug.get('firmar-un-cuadro')!, { cerrada: true })).not.toContain('rel="alternate" hreflang="pt"');
  });
  it('abrem com o site fechado, e o que não existe é um 404', async () => {
    const res = await get(`${PT_PATH}/${PAGINAS_PT[0].slug}`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-robots-tag')).toBeNull();
    expect((await get('/pt/ferramentas/nada')).status).toBe(404);
    expect(ptEn('/pt', { cerrada: true })).toMatchObject({ status: 301, a: PT_PATH });
    expect(ptEn('/ptx', { cerrada: true })).toBeNull();
    expect(await (await get('/sitemap.xml')).text()).toContain(`<loc>https://www.makwin.art${PT_PATH}/${PAGINAS_PT[0].slug}</loc>`);
  });
});

describe('as contas', () => {
  it('o preço e a tabela', () => {
    const p = root.makwinPreco.preco({ altura: 50, largura: 70, horas: 12, hora: 40, material: 90, comissao: 0 });
    expect(p.custo).toBe(570);
    expect(p.telas.find((t: any) => t.nome === '50 × 70 cm').preco).toBeCloseTo(570);
    expect(p.telas[1].preco).toBeCloseTo(332.5);
    expect(root.makwinPreco.preco({ altura: 50, largura: 70, horas: 12, hora: 40, material: 90, comissao: 50 }).cheio).toBe(1140);
  });
  it('a grade cabe inteira no papel com a forma da foto', () => {
    const g = root.makwinGrade.grade({ w: 3000, h: 4000, colunas: 6, papelL: 21, papelA: 29.7 });
    expect(g).toMatchObject({ largura: 21, altura: 28, lado: 3.5, linhas: 8 });
    const larga = root.makwinGrade.grade({ w: 1000, h: 3000, colunas: 4, papelL: 21, papelA: 29.7 });
    expect(larga.altura).toBeCloseTo(29.7);
    expect([0, 25, 26].map(root.makwinGrade.letra)).toEqual(['A', 'Z', 'AA']);
  });
});
