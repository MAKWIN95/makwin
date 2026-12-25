import { afterEach, expect, it, vi } from 'vitest';
import { costOf, countWith, mayCheck, monthAllowance } from './check-budget.js';

const kept = new Map<string, number>();
const redis = { incrby: async (key: string, by: number) => { kept.set(key, (kept.get(key) ?? 0) + by); return kept.get(key)!; }, expire: async () => 1 };
afterEach(() => { kept.clear(); countWith(undefined); vi.unstubAllEnvs(); });

it('un vídeo cuesta seis fotos', () => expect(costOf(['image', 'video', 'image'])).toBe(8));

it('una subida grande cabe; quien abusa espera sin gastar el mes de los demás', async () => {
  countWith(redis as any);
  for (let i = 0; i < 15; i++) expect(await mayCheck('ana', 10)).toBe(true);
  expect(await mayCheck('ana', 10)).toBe(false);
  expect(await mayCheck('luis', 10)).toBe(true);
  expect([...kept].find(([key]) => /^revision:\d{4}-\d{2}$/.test(key))![1]).toBe(160);
});

it('pasado el mes, las obras esperan a una persona', async () => {
  countWith(redis as any);
  vi.stubEnv('CHECKS_PER_MONTH', '20');
  expect(await mayCheck('a', 20)).toBe(true);
  expect(await mayCheck('b', 1)).toBe(false);
});

it('sin contador o si falla, se revisa como siempre', async () => {
  countWith(null);
  expect(await mayCheck('ana', 9999)).toBe(true);
  countWith({ incrby: async () => { throw new Error('caído'); }, expire: async () => 1 } as any);
  expect(await mayCheck('ana', 9999)).toBe(true);
  vi.stubEnv('CHECKS_PER_MONTH', 'nada');
  expect(monthAllowance()).toBe(4000);
});
