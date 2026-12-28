import { describe, expect, it } from 'vitest';
import { placeAll, poemShape, rowWidth, rowsOf } from '../../client/lib/wall';
import { startingSizes } from '../../client/lib/portfolio';
import { wallColor } from '../../client/lib/art-color';
import { fitPage } from '../../client/components/portfolio/Book';

const SIZES = ['s', 'm', 'l', undefined] as const;
/** The same list every time, but with no pattern in it. */
const mixed = (count: number, seed: number) => Array.from({ length: count }, (_, i) => {
  const n = Math.abs(Math.sin(seed * 99 + i * 7.13));
  return { size: SIZES[Math.floor(n * 97) % 4], ratio: 0.3 + n * 3.2 };
});

describe('the wall', () => {
  it('never crops, overlaps or leaves the wall, whatever the sizes and shapes', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      for (const width of [320, 390, 768, 1120]) {
        const items = mixed(1 + (seed % 23), seed);
        const gap = width < 600 ? 8 : 20;
        const { spots, height } = placeAll(items, { width, tallest: 700, gap, between: 30, under: items.map(() => 40) });
        spots.forEach((a, i) => {
          expect(a.w / a.h).toBeCloseTo(items[i].ratio, 3);
          expect(a.x).toBeGreaterThanOrEqual(-0.01);
          expect(a.x + a.w).toBeLessThanOrEqual(width + 0.01);
          expect(a.h).toBeLessThanOrEqual(700.01);
          expect(a.y + a.h + 40).toBeLessThanOrEqual(height + 0.01);
          spots.slice(i + 1).forEach((b) => {
            expect(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h + 40 <= b.y + 0.01).toBe(true);
          });
        });
      }
    }
  });

  it('keeps the order they were put in', () => {
    const rows = rowsOf(mixed(17, 5));
    expect(rows.flatMap((row) => row.indexes)).toEqual(Array.from({ length: 17 }, (_, i) => i));
  });

  it('has nothing to say with no works', () => {
    expect(placeAll([], { width: 390, tallest: 700, gap: 8, between: 20, under: [] })).toEqual({ spots: [], height: 0 });
  });

  it('gives a full row the whole width and never more', () => {
    expect(rowWidth(rowsOf([{ size: 'm', ratio: 1 }, { size: 'm', ratio: 1 }])[0])).toMatch(/^min\(100%/);
  });

  it('starts a portfolio with no row left half empty', () => {
    for (let count = 0; count <= 40; count += 1) {
      const sizes = startingSizes(count);
      expect(sizes).toHaveLength(count);
      expect(rowsOf(sizes.map((size) => ({ size, ratio: 1 }))).every((row) => row.share === 1)).toBe(true);
    }
  });

  it('hangs long and short poems, and gives typewriter letters their room', () => {
    expect(poemShape('Uno\ndos').whole).toBe(true);
    expect(poemShape(Array(80).fill('un verso').join('\n')).whole).toBe(false);
    expect(poemShape('un verso cualquiera', 'maquina').ems).toBeGreaterThan(poemShape('un verso cualquiera').ems);
  });
});

describe('the book', () => {
  it('fits every page inside the screen, on phones and computers', () => {
    for (const room of [{ width: 350, height: 680 }, { width: 1220, height: 760 }, { width: 640, height: 280 }]) {
      for (const ratios of [[1], [0.4], [3], [1, 1.5], [0.7, 0.7, 0.7], [2, 1, 0.5]]) {
        const { stacked, sizes } = fitPage(ratios, room, 12, 46);
        const add = (key: 'w' | 'h') => sizes.reduce((sum, it) => sum + it[key], 0) + 12 * (sizes.length - 1);
        expect(stacked ? Math.max(...sizes.map((it) => it.w)) : add('w')).toBeLessThanOrEqual(room.width + 0.01);
        expect(stacked ? add('h') + 46 * sizes.length : sizes[0].h + 46).toBeLessThanOrEqual(room.height + 0.01);
      }
    }
  });
});

describe('the colour of a work', () => {
  const light = (hex: string) => Math.max(...[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))) / 255;
  it('is always dark enough for light letters', () => {
    for (const pixel of [[255, 230, 0], [250, 250, 250], [10, 20, 200], [128, 128, 128], [240, 90, 90]]) {
      const color = wallColor(Array.from({ length: 50 }, () => [...pixel, 255]).flat());
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
      expect(light(color)).toBeLessThan(0.55);
    }
  });
});
