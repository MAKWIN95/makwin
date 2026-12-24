import { describe, expect, it } from 'vitest';
import { wrapLines } from './share-image';

const upTo = (n: number) => (line: string) => line.length <= n;

describe('las líneas de la imagen para compartir', () => {
  it('parte por palabras y respeta los versos', () => {
    expect(wrapLines('uno dos tres\ncuatro', upTo(8), 5)).toEqual(['uno dos', 'tres', 'cuatro']);
  });
  it('deja en blanco lo que separa estrofas', () => {
    expect(wrapLines('uno\n\ndos', upTo(8), 5)).toEqual(['uno', '', 'dos']);
  });
  it('lo que no cabe acaba en puntos suspensivos y nunca se sale', () => {
    const lines = wrapLines('uno dos tres cuatro cinco seis', upTo(8), 2);
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith('…')).toBe(true);
    expect(lines.every(upTo(8))).toBe(true);
  });
  it('una palabra larguísima se corta', () => {
    expect(wrapLines('aaaaaaaaaaaa', upTo(5), 5)).toEqual(['aaaaa', 'aaaaa', 'aa']);
  });
});
