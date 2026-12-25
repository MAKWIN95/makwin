// Where each canvas of a profile stands (v1.1.54): side by side with the same clear space between
// what you see of them, whatever their shape and however they are turned, at every moment of a slide.
// It is worked out on the picture the eye gets, perspective and thickness included, so none can
// ever cover another.

export interface StageItem {
  /** How many places from the middle: 0 in front, 1 the next one to the right, -1 to the left. */
  away: number;
  width: number;
}

export interface StageRoom {
  height: number;
  /** How thick the canvases are. */
  depth: number;
  /** The CSS perspective of the stage. */
  perspective: number;
  /** Clear space between two canvases, as seen. */
  gap: number;
}

export interface StagePlace { x: number; z: number; turn: number }

const TURN = 40;

/** The one in front looks straight at you; the ones beside turn away, their outer edge further back. */
export function poseOf(away: number, height: number): { z: number; turn: number } {
  const far = Math.abs(away);
  return { z: -Math.min(far, 3) * height * 0.42, turn: Math.sign(away) * Math.min(far, 1) * TURN };
}

/** Each corner of the block: how far it is to the side, and how much smaller the distance makes it. */
function cornersOf(item: StageItem, room: StageRoom) {
  const { z, turn } = poseOf(item.away, room.height);
  const angle = (turn * Math.PI) / 180;
  const corners: { dx: number; scale: number }[] = [];
  for (const side of [-item.width / 2, item.width / 2]) {
    for (const deep of [-room.depth / 2, room.depth / 2]) {
      const dx = side * Math.cos(angle) + deep * Math.sin(angle);
      const dz = -side * Math.sin(angle) + deep * Math.cos(angle);
      corners.push({ dx, scale: room.perspective / (room.perspective - z - dz) });
    }
  }
  return corners;
}

/** From where to where it is seen, measured from the middle of the stage. */
export function seenEdges(item: StageItem, x: number, room: StageRoom): [number, number] {
  const seen = cornersOf(item, room).map((corner) => (x + corner.dx) * corner.scale);
  return [Math.min(...seen), Math.max(...seen)];
}

const startingAt = (item: StageItem, left: number, room: StageRoom) =>
  Math.max(...cornersOf(item, room).map((corner) => left / corner.scale - corner.dx));
const endingAt = (item: StageItem, right: number, room: StageRoom) =>
  Math.min(...cornersOf(item, room).map((corner) => right / corner.scale - corner.dx));

/** The places of the canvases, given from left to right (`away` growing). */
export function placeOnStage(items: StageItem[], room: StageRoom): StagePlace[] {
  if (!items.length) return [];
  const after = (index: number, x: number) => startingAt(items[index + 1], seenEdges(items[index], x, room)[1] + room.gap, room);
  const before = (index: number, x: number) => endingAt(items[index - 1], seenEdges(items[index], x, room)[0] - room.gap, room);

  const xs = new Array<number>(items.length).fill(0);
  let first = 0;
  while (first + 1 < items.length && items[first + 1].away <= 0) first += 1;
  const second = items[first + 1];
  if (second && items[first].away <= 0) {
    // Two share the middle: the closer one of them is to it, the more it decides.
    const share = -items[first].away / (second.away - items[first].away);
    const off = (x: number) => (1 - share) * x + share * after(first, x);
    let low = -room.height * 12;
    let high = 0;
    for (let i = 0; i < 26; i += 1) {
      const middle = (low + high) / 2;
      if (off(middle) > 0) high = middle; else low = middle;
    }
    xs[first] = share ? (low + high) / 2 : 0;
  } else {
    // Pulled past the first or the last one.
    xs[first] = items[first].away * (items[first].width + room.gap);
  }
  for (let i = first; i + 1 < items.length; i += 1) xs[i + 1] = after(i, xs[i]);
  for (let i = first; i > 0; i -= 1) xs[i - 1] = before(i, xs[i]);
  return items.map((item, index) => ({ x: xs[index], ...poseOf(item.away, room.height) }));
}
