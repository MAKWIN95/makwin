import { describe, expect, it } from 'vitest';
import { diaMadrid, ultimosDias } from './entradas';

describe('early-access days', () => {
  it('uses the day in Madrid, not in UTC', () => {
    expect(diaMadrid(new Date('2026-12-07T23:30:00Z'))).toBe('2026-12-08');
    expect(diaMadrid(new Date('2026-12-07T22:30:00Z'))).toBe('2026-12-07');
  });
  it('lists the last days newest first', () => {
    expect(ultimosDias(3, new Date('2026-12-09T12:00:00Z'))).toEqual(['2026-12-09', '2026-12-08', '2026-12-07']);
  });
});
