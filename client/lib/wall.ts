import type { PortfolioWork } from './portfolio';
import { workPicture } from './portfolio';
import { poemFont } from './poem-fonts';
import { knownRatio } from './picture-ratio';
import { smallUrl } from './small-photo';
import type { WorkPick, WorkSize } from '@shared/portfolio';

// The wall where the works hang. An artist only decides the order and the size of each
// one; the rows fill themselves with whole pictures. Nothing has a position of its own,
// so nothing can end up out of place, on any screen or on paper.

/** Of the six parts a row has, how many each size takes. */
const UNITS: Record<WorkSize, number> = { s: 2, m: 3, l: 6 };
const ROW = 6;

export const sizeOf = (item: { size?: WorkSize }): WorkSize => item.size ?? 'm';

export interface Row {
  indexes: number[];
  /** The widths of its pictures when all are one high. */
  ratio: number;
  /** How much of the wall it may take: 1, or less when it is not full. */
  share: number;
}

export function rowsOf(items: Array<{ size?: WorkSize; ratio: number }>): Row[] {
  const rows: Row[] = [];
  let indexes: number[] = [];
  let units = 0;
  const close = () => {
    if (!indexes.length) return;
    const ratio = indexes.reduce((sum, index) => sum + items[index].ratio, 0);
    // Two small ones alone would look lost at a third each: they grow a little.
    rows.push({ indexes, ratio, share: units >= ROW - 1 ? 1 : (units / ROW) * (indexes.length === 1 ? 1 : 1.25) });
    indexes = [];
    units = 0;
  };
  items.forEach((item, index) => {
    const wide = UNITS[sizeOf(item)];
    if (units + wide > ROW) close();
    indexes.push(index);
    units += wide;
  });
  close();
  return rows;
}

/** A picture is never taller than this many times the width of the wall. */
const TALLEST = 1.25;

export interface Spot { x: number; y: number; w: number; h: number }

/** Where each work goes, in pixels: the same arithmetic as `rowWidth`, for the wall that is being edited. */
export function placeAll(items: Array<{ size?: WorkSize; ratio: number }>, wall: { width: number; tallest: number; gap: number; under: number[]; between: number }) {
  const spots: Spot[] = [];
  let y = 0;
  rowsOf(items).forEach((row, at, all) => {
    const gaps = wall.gap * (row.indexes.length - 1);
    const h = Math.min(
      (wall.width - gaps) / row.ratio,
      row.share < 1 ? (wall.width * row.share) / row.ratio : Infinity,
      wall.tallest,
      wall.width * TALLEST,
    );
    let x = (wall.width - h * row.ratio - gaps) / 2;
    let under = 0;
    row.indexes.forEach((index) => {
      const w = h * items[index].ratio;
      spots[index] = { x, y, w, h };
      x += w + wall.gap;
      under = Math.max(under, wall.under[index] ?? 0);
    });
    y += h + under + (at < all.length - 1 ? wall.between : 0);
  });
  return { spots, height: y };
}

/** The same row for who looks at it: written for the browser, so it is right on any screen and on paper without measuring. */
export function rowWidth(row: Row): string {
  const gaps = `var(--pf-gap) * ${row.indexes.length - 1}`;
  const r = row.ratio.toFixed(4);
  return `min(100%, calc(var(--pf-tallest) * ${r} + ${gaps}), calc(${(row.ratio * TALLEST * 100).toFixed(2)}% + ${gaps})${row.share < 1 ? `, calc(${(row.share * 100).toFixed(2)}% + ${gaps})` : ''})`;
}

// ---- The shape of each work ---------------------------------------------------------

const POEM = { across: [16, 40], lines: 22, letter: 0.52, line: 1.55, margin: 2.2 };

/** A poem hangs like a picture: as wide as its longest line and as tall as its verses. */
export function poemShape(text: string, font?: string | null) {
  // Typewriter letters are all as wide as an «m».
  const letter = poemFont(font).family.includes('Courier') ? 0.63 : POEM.letter;
  const lines = text.trim().split('\n');
  const across = Math.max(POEM.across[0], Math.min(POEM.across[1], Math.max(...lines.map((it) => it.length))));
  const tall = lines.reduce((sum, it) => sum + Math.max(1, Math.ceil(it.length / across)), 0);
  const shown = Math.min(tall, POEM.lines);
  const width = across * letter + POEM.margin * 2;
  return { ratio: width / (shown * POEM.line + POEM.margin * 2), ems: width, lines: shown, whole: tall <= POEM.lines };
}

export function ratioOf(work: PortfolioWork, item?: Pick<WorkPick, 'ratio'>): number {
  const picture = workPicture(work);
  if (!picture) {
    if (work.work_type === 'poema') return poemShape(work.description || work.title, work.poem_font).ratio;
    return work.work_type === 'video' ? 16 / 9 : 1;
  }
  return knownRatio(smallUrl(picture)) ?? item?.ratio ?? 1;
}

/** Whether the wall can be drawn right already, or a picture has to say its shape first. */
export const shapeKnown = (work: PortfolioWork, item: Pick<WorkPick, 'ratio'>): boolean => {
  const picture = workPicture(work);
  return !picture || !!item.ratio || knownRatio(smallUrl(picture)) !== undefined;
};
