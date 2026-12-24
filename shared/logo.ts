// The makwin mark (chosen by the owner on 24 Dec 2026): a solid block with two uneven ears, the M
// and the Picos at once. Always drawn filled AND outlined with MARK_STROKE and round joins, which is
// what rounds its corners. In a 100×100 box it covers x 3–95 and y 11–85, so its middle is MARK_CENTRE.
// The printed cards keep the older bolt M.
export const MARK_PATH = 'M10 78L28 24L49 50L88 18L84 78Z';
export const MARK_STROKE = 14;
export const MARK_CENTRE = { x: 49, y: 48 } as const;
