import { describe, expect, it } from 'vitest';
import { LANZAMIENTO, PRIMERAS_ARRIBA_HASTA, esPrimeraObra, primerasArriba } from './lanzamiento';
import { LANZAMIENTO as GATE_LANZAMIENTO } from '../middleware';

describe('first works of MAKWIN', () => {
  it('the waiting room counts down to the same moment', () => {
    expect(GATE_LANZAMIENTO).toBe(LANZAMIENTO);
  });

  it('seals only works uploaded before the opening', () => {
    expect(esPrimeraObra('2026-12-12T18:59:59Z')).toBe(true);
    expect(esPrimeraObra('2026-11-28T10:00:00+01:00')).toBe(true);
    expect(esPrimeraObra(LANZAMIENTO)).toBe(false);
    expect(esPrimeraObra('2026-12-13T10:00:00Z')).toBe(false);
    expect(esPrimeraObra(null)).toBe(false);
    expect(esPrimeraObra('not a date')).toBe(false);
  });

  it('keeps them at the top for the first week only', () => {
    expect(primerasArriba(Date.parse('2026-12-12T20:00:00Z'))).toBe(true);
    expect(primerasArriba(Date.parse(PRIMERAS_ARRIBA_HASTA) - 1)).toBe(true);
    expect(primerasArriba(Date.parse(PRIMERAS_ARRIBA_HASTA))).toBe(false);
  });
});
