/** The longest text of a work, the same for who writes it and for the server. A poem or a story
 * is the work itself, so a whole short story fits; for the rest it is what is said about it. */
export const maxText = (workType?: string | null) => (workType === 'poema' ? 20_000 : 5_000);
