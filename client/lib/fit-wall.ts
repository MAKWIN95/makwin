// How the works of an artist share a wall (v1.1.50). Every work keeps its own shape: instead of
// cutting pictures to fit a grid, the grid is worked out from the pictures. The works are split
// into blocks (a row of works, or a tall one beside two or three stacked ones, or two columns);
// inside each block the sizes come from solving for the one height at which everything lines
// up to the edges with nothing cut. All the ways of splitting them are scored and the best wins.
// Only a work that would come out absurdly tall or flat gives way, and only by a little; if
// that is not enough it is shown whole, on a soft version of itself.

export interface WallItem {
  id: string;
  /** Width divided by height. */
  ratio: number;
  /** Words can take several shapes; a picture has only its own. */
  flexible?: boolean;
}

export interface WallCell {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Shown whole on a soft background, because filling the space would cut too much. */
  whole: boolean;
}

export interface Wall {
  height: number;
  cells: WallCell[];
}

/** The most that may be cut from a work, of its width or its height. */
export const MOST_CUT = 0.12;
const FLEXIBLE_RATIOS = [0.8, 1, 1.35];
const MOST_IN_A_BLOCK = 4;

interface Block extends Wall {
  cost: number;
  shape: string;
}

interface Sizes {
  width: number;
  gap: number;
  ideal: number;
  tallest: number;
  flattest: number;
  narrowest: number;
}

function sizesFor(width: number, gap: number): Sizes {
  return {
    width,
    gap,
    ideal: width * 0.56,
    tallest: width * 1.12,
    flattest: Math.max(84, width * 0.24),
    narrowest: Math.max(92, width * 0.25),
  };
}

/** Each column is a list of works, one under another; the widths are what makes all columns equally tall. */
function solve(columns: WallItem[][], sizes: Sizes): { height: number; widths: number[] } | null {
  // A column of width w is as tall as w * slope + rest, so w = (height - rest) / slope.
  const slopes = columns.map((column) => column.reduce((sum, item) => sum + 1 / item.ratio, 0));
  const rests = columns.map((column) => (column.length - 1) * sizes.gap);
  const free = sizes.width - (columns.length - 1) * sizes.gap;
  const perHeight = slopes.reduce((sum, slope) => sum + 1 / slope, 0);
  const taken = slopes.reduce((sum, slope, i) => sum + rests[i] / slope, 0);
  const height = (free + taken) / perHeight;
  const widths = slopes.map((slope, i) => (height - rests[i]) / slope);
  return widths.some((width) => width <= 0) ? null : { height, widths };
}

function place(columns: WallItem[][], sizes: Sizes): Block | null {
  const solved = solve(columns, sizes);
  if (!solved) return null;
  const natural = solved.height;
  const height = Math.min(sizes.tallest, Math.max(sizes.flattest, natural));
  // How much each work loses if the block is squeezed or stretched to a sensible height.
  const cut = 1 - Math.min(natural, height) / Math.max(natural, height);
  const alone = columns.length === 1 && columns[0].length === 1;
  const flexible = columns.every((column) => column.every((item) => item.flexible));
  const whole = cut > MOST_CUT && !flexible;
  // Only a work on its own can be shown whole on a background; several must fit by themselves.
  if (whole && !alone) return null;

  const cells: WallCell[] = [];
  let x = 0;
  let cost = 0;
  const count = columns.reduce((sum, column) => sum + column.length, 0);
  const areas: number[] = [];
  columns.forEach((column, i) => {
    const width = solved.widths[i];
    const room = height - (column.length - 1) * sizes.gap;
    const naturalRoom = natural - (column.length - 1) * sizes.gap;
    let y = 0;
    column.forEach((item) => {
      const cellHeight = (width / item.ratio) * (room / naturalRoom);
      cells.push({ id: item.id, x, y, width, height: cellHeight, whole });
      areas.push(width * cellHeight);
      const small = Math.min(width, cellHeight) / sizes.narrowest;
      if (small < 1) cost += (1 - small) * 14 + 1;
      y += cellHeight + sizes.gap;
    });
    x += width + sizes.gap;
  });

  // Close to a comfortable height; more works together may be taller, since they fill it.
  const comfortable = sizes.ideal * (count >= 3 ? 1.2 : 1);
  cost += Math.abs(Math.log(height / comfortable)) * 2.2;
  cost += cut * 9 + (whole ? 1.6 : 0);
  // No work should look like an afterthought beside another.
  const uneven = Math.max(...areas) / Math.min(...areas);
  if (uneven > 3) cost += (uneven - 3) * 0.5;
  // The newest one deserves room.
  cost -= 0.35 * (areas[0] / (sizes.width * height));
  return { height, cells, cost, shape: columns.map((column) => column.length).join('-') };
}

/** The ways of dealing a few works, in their order, into columns. */
function dealings(items: WallItem[]): WallItem[][][] {
  const n = items.length;
  if (n === 1) return [[items]];
  const all: WallItem[][][] = [items.map((item) => [item])];
  if (n === 2) all.push([items]);
  if (n === 3) {
    // Any of the three can be the tall one, on either side; the other two are stacked.
    items.forEach((tall) => {
      const rest = items.filter((item) => item !== tall);
      all.push([[tall], rest], [rest, [tall]]);
    });
  }
  if (n === 4) {
    items.forEach((tall) => {
      const rest = items.filter((item) => item !== tall);
      all.push([[tall], rest], [rest, [tall]]);
    });
    const [a, b, c, d] = items;
    all.push([[a, b], [c, d]], [[a, c], [b, d]], [[a, d], [b, c]]);
  }
  return all;
}

/** Tries words in each of their shapes; pictures as they are. */
function shapes(items: WallItem[]): WallItem[][] {
  return items.reduce<WallItem[][]>((lists, item) => {
    const options = item.flexible ? FLEXIBLE_RATIOS.map((ratio) => ({ ...item, ratio })) : [item];
    return lists.flatMap((list) => options.map((option) => [...list, option]));
  }, [[]]);
}

function bestBlock(items: WallItem[], sizes: Sizes): Block | null {
  let best: Block | null = null;
  for (const shaped of shapes(items)) {
    for (const columns of dealings(shaped)) {
      const block = place(columns, sizes);
      if (block && (!best || block.cost < best.cost)) best = block;
    }
  }
  return best;
}

/** The best wall for these works, in this width. The order is kept from block to block. */
export function fitWall(works: WallItem[], width: number, gap: number): Wall {
  if (!works.length || width <= 0) return { height: 0, cells: [] };
  const items = works.map((item) => ({ ...item, ratio: Number.isFinite(item.ratio) && item.ratio > 0 ? item.ratio : 1 }));
  const sizes = sizesFor(width, gap);
  const best: ({ cost: number; blocks: Block[] } | null)[] = [{ cost: 0, blocks: [] }];
  for (let end = 1; end <= items.length; end++) {
    best[end] = null;
    for (let size = 1; size <= Math.min(MOST_IN_A_BLOCK, end); size++) {
      const before = best[end - size];
      const block = before && bestBlock(items.slice(end - size, end), sizes);
      if (!before || !block) continue;
      // Two blocks alike in a row look like a grid; a work alone among others is a lot of room.
      const same = before.blocks[before.blocks.length - 1]?.shape === block.shape ? 0.4 : 0;
      const alone = size === 1 && items.length > 1 ? 0.9 : 0;
      const cost = before.cost + block.cost + same + alone;
      const known = best[end];
      if (!known || cost < known.cost) best[end] = { cost, blocks: [...before.blocks, block] };
    }
  }
  const cells: WallCell[] = [];
  let y = 0;
  best[items.length]!.blocks.forEach((block) => {
    block.cells.forEach((cell) => cells.push({ ...cell, y: cell.y + y }));
    y += block.height + gap;
  });
  return { height: y - gap, cells };
}
