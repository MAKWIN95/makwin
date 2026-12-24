import { describe, expect, it } from 'vitest';
import { fitWall, MOST_CUT, type WallItem } from './fit-wall';

const wall = (ratios: number[], width = 378, gap = 4) => {
  const items: WallItem[] = ratios.map((ratio, i) => ({ id: String(i), ratio }));
  return { items, ...fitWall(items, width, gap) };
};

// Always the same "random" shapes, so a failure can be repeated.
function shapes(seed: number, count: number) {
  let s = seed;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => 0.35 * Math.pow(3.2 / 0.35, next()));
}

describe('fitWall', () => {
  it('hangs every work once, inside the wall, without overlaps and barely cutting any', () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const width of [343, 520]) {
        const { items, cells, height } = wall(shapes(seed, 1 + (seed % 7)), width);
        expect(cells.map((c) => c.id).sort()).toEqual(items.map((i) => i.id).sort());
        cells.forEach((a, i) => {
          expect(a.x).toBeGreaterThanOrEqual(-0.01);
          expect(a.x + a.width).toBeLessThanOrEqual(width + 0.01);
          expect(a.y + a.height).toBeLessThanOrEqual(height + 0.01);
          const natural = items.find((item) => item.id === a.id)!.ratio;
          const shown = a.width / a.height;
          if (!a.whole) expect(1 - Math.min(natural, shown) / Math.max(natural, shown)).toBeLessThanOrEqual(MOST_CUT + 0.03);
          cells.slice(i + 1).forEach((b) => {
            const apart = a.x + a.width <= b.x + 0.01 || b.x + b.width <= a.x + 0.01 || a.y + a.height <= b.y + 0.01 || b.y + b.height <= a.y + 0.01;
            expect(apart).toBe(true);
          });
        });
      }
    }
  });

  it('puts two upright works side by side', () => {
    const { cells } = wall([0.75, 0.75]);
    expect(cells[0].y).toBe(cells[1].y);
  });

  it('stacks two very wide works', () => {
    const { cells } = wall([2.4, 2.4]);
    expect(cells[0].x).toBe(cells[1].x);
  });

  it('puts a tall work beside two wide ones, stacked', () => {
    const { cells } = wall([0.62, 1.4, 1.4]);
    expect(cells.find((c) => c.id === '1')!.x).toBeCloseTo(cells.find((c) => c.id === '2')!.x);
    expect(cells.find((c) => c.id === '0')!.x).not.toBeCloseTo(cells.find((c) => c.id === '1')!.x);
  });

  it('shows a very tall work whole instead of cutting it', () => {
    expect(wall([0.4]).cells[0].whole).toBe(true);
    expect(wall([1.3]).cells[0].whole).toBe(false);
  });

  it('does not break on broken sizes', () => {
    expect(wall([NaN, 0, 1]).cells).toHaveLength(3);
    expect(fitWall([], 300, 4)).toEqual({ height: 0, cells: [] });
  });
});
