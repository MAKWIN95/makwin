import { describe, expect, it } from 'vitest';
import { placeOnStage, seenEdges, type StageItem, type StageRoom } from './stage-layout';

const computer: StageRoom = { height: 300, depth: 20, perspective: 1240, gap: 24 };
const phone: StageRoom = { height: 184, depth: 12, perspective: 760, gap: 14 };
// Very wide, very narrow and everything between.
const widths = [426, 60, 300, 90, 426, 210, 426, 70, 258, 330];

const around = (place: number, room: StageRoom, limit = 3.6): StageItem[] => {
  const scale = room.height / 300;
  return widths
    .map((width, slot) => {
      const count = widths.length;
      const away = ((((slot - place + count / 2) % count) + count) % count) - count / 2;
      return { away, width: width * scale };
    })
    .filter((item) => Math.abs(item.away) < limit)
    .sort((a, b) => a.away - b.away);
};

describe('placeOnStage', () => {
  it.each([['computer', computer], ['phone', phone]])('keeps the same clear space between all of them at every moment (%s)', (_, room) => {
    for (let place = 0; place < 10; place += 0.05) {
      const items = around(place, room);
      const places = placeOnStage(items, room);
      const edges = items.map((item, i) => seenEdges(item, places[i].x, room));
      for (let i = 1; i < edges.length; i += 1) expect(edges[i][0] - edges[i - 1][1]).toBeCloseTo(room.gap, 3);
    }
  });

  it('leaves the chosen one exactly in the middle, looking straight at you', () => {
    for (let place = 0; place < 10; place += 1) {
      const items = around(place, computer);
      const front = placeOnStage(items, computer)[items.findIndex((item) => Math.abs(item.away) < 1e-9)];
      expect(front.x).toBeCloseTo(0, 5);
      expect(Math.abs(front.turn)).toBe(0);
    }
  });

  it('never jumps: a small move of the finger is a small move of the canvases', () => {
    const seen = (place: number) => {
      const items = around(place, computer);
      return placeOnStage(items, computer)[items.findIndex((item) => Math.abs(item.away) < 0.51)].x;
    };
    for (let place = 0; place < 10; place += 0.01) {
      if (Math.abs((place % 1) - 0.5) < 0.03) continue;
      expect(Math.abs(seen(place + 0.01) - seen(place))).toBeLessThan(12);
    }
  });

  it('copes with one alone, two, none, and being pulled past the end', () => {
    expect(placeOnStage([], computer)).toEqual([]);
    expect(placeOnStage([{ away: 0, width: 300 }], computer)[0].x).toBeCloseTo(0);
    expect(placeOnStage([{ away: 0.2, width: 300 }], computer)[0].x).toBeGreaterThan(0);
    expect(placeOnStage([{ away: -0.2, width: 300 }], computer)[0].x).toBeLessThan(0);
    const [left, right] = placeOnStage([{ away: 0, width: 300 }, { away: 1, width: 80 }], computer);
    expect(left.x).toBeCloseTo(0, 5);
    expect(right.x).toBeGreaterThan(150);
  });
});
