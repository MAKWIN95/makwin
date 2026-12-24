import { describe, expect, it } from 'vitest';
import { fitStrip, fitWall, MOST_CUT, type WallItem } from './fit-wall';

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

describe('fitStrip', () => {
  it('hangs every work once at one height, in order, without overlaps and barely cutting any', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const width of [378, 520]) {
        const items = shapes(seed, 4 + (seed % 9)).map((ratio, i) => ({ id: String(i), ratio }));
        const { cells, height, width: total } = fitStrip(items, width, 4);
        expect(cells.map((c) => c.id)).toEqual(items.map((i) => i.id));
        cells.forEach((a, i) => {
          expect(a.y + a.height).toBeLessThanOrEqual(height + 0.01);
          expect(a.x + a.width).toBeLessThanOrEqual(total + 0.01);
          expect(a.width).toBeLessThanOrEqual(width * 0.88 + 0.01);
          const natural = items[i].ratio;
          const shown = a.width / a.height;
          if (!a.whole) expect(1 - Math.min(natural, shown) / Math.max(natural, shown)).toBeLessThanOrEqual(MOST_CUT + 0.03);
          cells.slice(i + 1).forEach((b) => {
            expect(a.x + a.width <= b.x + 0.01 || a.y + a.height <= b.y + 0.01).toBe(true);
          });
        });
      }
    }
  });

  it('almost always leaves a work peeking in at the edge', () => {
    let peeking = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { cells } = fitStrip(shapes(seed, 8).map((ratio, i) => ({ id: String(i), ratio })), 378, 4);
      if (cells.some((c) => c.x < 378 - 20 && c.x + c.width > 378 + 20)) peeking++;
    }
    expect(peeking).toBeGreaterThan(190);
  });

  it('carries on at the height it is given', () => {
    const more = fitStrip([{ id: 'a', ratio: 1 }, { id: 'b', ratio: 1.5 }], 378, 4, 250);
    expect(more.height).toBe(250);
    more.cells.forEach((c) => expect(c.y + c.height).toBeLessThanOrEqual(250.01));
  });

  it('does not break on broken sizes', () => {
    expect(fitStrip([NaN, 0, 1, 2].map((ratio, i) => ({ id: String(i), ratio })), 378, 4).cells).toHaveLength(4);
    expect(fitStrip([], 378, 4).cells).toHaveLength(0);
  });
});
