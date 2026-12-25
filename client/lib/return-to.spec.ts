import { beforeEach, describe, expect, it } from 'vitest';
import { rememberReturn, safeReturn, takeReturn } from './return-to';

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  (globalThis as any).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
});

describe('coming back after signing in', () => {
  it('gives the page back once', () => {
    rememberReturn('/work/1?x=2', 1000);
    expect(takeReturn(2000)).toBe('/work/1?x=2');
    expect(takeReturn(2000)).toBeNull();
  });
  it('forgets it after an hour', () => {
    rememberReturn('/work/1', 0);
    expect(takeReturn(61 * 60 * 1000)).toBeNull();
  });
  it('never leaves MAKWIN nor goes back to a door', () => {
    for (const bad of ['https://malo.com', '//malo.com', '/\\malo.com', '/login', '/registro?x', '/completar-perfil', 'javascript:alert(1)', null]) expect(safeReturn(bad)).toBeNull();
    for (const good of ['/', '/work/1', '/u/ana?ver=poema', '/subir-obra']) expect(safeReturn(good)).toBe(good);
  });
  it('survives a broken memory', () => {
    kept.set('makwin:volver', '{no');
    expect(takeReturn()).toBeNull();
  });
});
