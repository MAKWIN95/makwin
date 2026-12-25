import { beforeEach, describe, expect, it } from 'vitest';
import { isMissingPiece, mayReload } from './SomethingBroke';

beforeEach(() => {
  const kept = new Map<string, string>();
  (globalThis as any).sessionStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
});

describe('when a page breaks', () => {
  it('knows a piece of an older version, in every browser', () => {
    for (const message of [
      'Failed to fetch dynamically imported module: https://www.makwin.art/assets/Portfolio-x.js', 'error loading dynamically imported module', 'Importing a module script failed.',
      "Cannot read properties of undefined (reading 'default')",
    ]) expect(isMissingPiece(new Error(message)), message).toBe(true);
    expect(isMissingPiece(new Error('x is not a function'))).toBe(false);
  });
  it('loads again once, never in a circle', () => {
    expect(mayReload(1_000_000)).toBe(true);
    expect(mayReload(1_010_000)).toBe(false);
    expect(mayReload(1_100_000)).toBe(true);
  });
});
