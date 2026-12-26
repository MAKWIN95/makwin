import { afterEach, describe, expect, it, vi } from 'vitest';
import { LANZAMIENTO, PRIMERAS_ARRIBA_HASTA, esPrimeraObra, estaCerrada, primerasArriba } from './lanzamiento';
import middleware, { LANZAMIENTO as GATE_LANZAMIENTO } from '../middleware';

describe('first works of MAKWIN', () => {
  it('the waiting room counts down to the same moment', () => {
    expect(GATE_LANZAMIENTO).toBe(LANZAMIENTO);
  });

  it('seals only works uploaded before the opening', () => {
    expect(esPrimeraObra('2027-01-20T18:59:59Z')).toBe(true);
    expect(esPrimeraObra('2026-11-28T10:00:00+01:00')).toBe(true);
    expect(esPrimeraObra(LANZAMIENTO)).toBe(false);
    expect(esPrimeraObra('2027-01-21T10:00:00Z')).toBe(false);
    expect(esPrimeraObra(null)).toBe(false);
    expect(esPrimeraObra('not a date')).toBe(false);
  });

  it('keeps them at the top for the first week only', () => {
    expect(primerasArriba(Date.parse('2027-01-20T20:00:00Z'))).toBe(true);
    expect(primerasArriba(Date.parse(PRIMERAS_ARRIBA_HASTA) - 1)).toBe(true);
    expect(primerasArriba(Date.parse(PRIMERAS_ARRIBA_HASTA))).toBe(false);
  });
});

describe('the site opens by itself', () => {
  afterEach(() => vi.useRealTimers());
  const at = async (when: string, path = '/') => {
    vi.useRealTimers();
    vi.useFakeTimers({ now: Date.parse(when), toFake: ['Date'] });
    return middleware(new Request(`https://www.makwin.art${path}`));
  };

  it('is closed one second before and open at the very second', async () => {
    expect(estaCerrada(Date.parse(LANZAMIENTO) - 1)).toBe(true);
    expect(estaCerrada(Date.parse(LANZAMIENTO))).toBe(false);
    expect(await (await at('2027-01-20T18:59:59Z')).text()).toContain('Abrimos en');
    expect((await at('2027-01-20T19:00:00Z')).headers.get('x-middleware-next')).toBe('1');
  });

  it('what the waiting page asks to know it is open: refused before, served after', async () => {
    expect((await at('2027-01-20T18:59:59Z', '/version.json')).status).toBe(401);
    expect((await at('2027-01-20T19:00:00Z', '/version.json')).headers.get('x-middleware-next')).toBe('1');
  });

  it('the printed cards keep working after opening', async () => {
    expect((await at('2027-01-20T19:00:05Z', '/?t=c1')).headers.get('x-middleware-next')).toBe('1');
  });

  it('the guides stop saying when it opens', async () => {
    expect(await (await at('2027-01-20T18:00:00Z', '/guias')).text()).toContain('Abrimos el miércoles 20 de enero');
    expect(await (await at('2027-01-20T18:00:00Z', '/convocatorias')).text()).toContain('desde el 20 de enero');
    expect(await (await at('2027-01-20T18:00:00Z', '/pt/ferramentas')).text()).toContain('quarta-feira, 20 de janeiro');
    expect(await (await at('2027-01-20T19:00:00Z', '/guias')).text()).toContain('href="/registro"');
  });
});
