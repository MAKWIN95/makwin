import { describe, expect, it } from 'vitest';
import middleware from '../../middleware';
import { CONVOCATORIAS } from './lista';
import { abiertas, cuandoCierra, paginaConvocatorias } from './pagina';

const at = (iso: string) => Date.parse(iso);

describe('convocatorias', () => {
  it.each(CONVOCATORIAS.map((c) => [c.nombre, c] as const))('%s: fechas buenas y página oficial', (_, c) => {
    expect(c.cierra).toMatch(/^20\d\d-\d\d-\d\d$/);
    expect(new Date(`${c.cierra}T12:00:00Z`).toISOString().slice(0, 10)).toBe(c.cierra);
    if (c.abre) expect(c.abre < c.cierra).toBe(true);
    expect(c.comprobada <= c.cierra).toBe(true);
    expect(c.bases).toMatch(/^https:\/\//);
    expect(c.artes.length).toBeGreaterThan(0);
    // Whoever reads it leaves knowing: what it costs, how to send it and what is given away.
    expect(c.coste.length).toBeGreaterThan(3);
    expect(`${c.coste} ${c.cedes}`).not.toMatch(/mira las bases|míralas en las bases|no hemos podido|hemos podido leer|compruébalo/i);
    // When the organiser does not say something, there is an address to ask, or what to ask for.
    if (/no dicen? (?:quién|cómo)|está roto|no lo dice/.test(`${c.coste} ${c.cedes}`)) expect(`${c.coste} ${c.cedes}`).toContain('@');
  });
  it('la que cierra hoy sigue hasta medianoche de Madrid; después se va sola', () => {
    const names = (iso: string) => abiertas(at(iso)).map((c) => c.cierra);
    expect(names('2027-01-07T22:30:00Z')).toContain('2027-01-07');
    expect(names('2027-01-07T23:30:00Z')).not.toContain('2027-01-07');
    expect(names('2026-12-26T10:00:00Z')).toEqual([...names('2026-12-26T10:00:00Z')].sort());
  });
  it('dice cuánto queda', () => {
    const c = CONVOCATORIAS[0];
    expect(cuandoCierra(c, '2027-01-07')).toBe('Cierra hoy');
    expect(cuandoCierra(c, '2027-01-06')).toBe('Cierra mañana');
    expect(cuandoCierra(c, '2027-01-01')).toBe('Quedan 6 días');
    expect(cuandoCierra({ ...c, abre: '2027-01-03' }, '2027-01-01')).toBe('Se abre el 3 de enero');
  });
  it('quien vive fuera de España sabe cuáles le valen', () => {
    const now = at('2026-12-26T10:00:00Z'), html = paginaConvocatorias({ cerrada: false }, now);
    const fuera = abiertas(now).filter((c) => c.fuera);
    expect(fuera.length).toBeGreaterThan(5);
    expect(html.match(/ data-fuera>/g)).toHaveLength(fuera.length);
    // «Que vivan en España» and open to people outside cannot both be true.
    for (const c of CONVOCATORIAS) if (/viv[ae]n? en (?:España|Canarias)/.test(c.quien)) expect(c.fuera).toBeUndefined();
    expect(html).toContain('/guias/convocatorias.js');
  });
  it('vacía, Google no la guarda', () => {
    expect(paginaConvocatorias({ cerrada: false }, at('2030-01-01T10:00:00Z'))).toContain('content="noindex"');
    expect(paginaConvocatorias({ cerrada: false }, at('2026-12-26T10:00:00Z'))).not.toContain('content="noindex"');
  });
  it('se abre con la web cerrada', async () => {
    const res = await middleware(new Request('https://www.makwin.art/convocatorias'));
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Convocatorias de arte abiertas');
  });
});
