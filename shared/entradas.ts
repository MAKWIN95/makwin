// How many people get in with the early-access password (v1.1.42). The gate adds one to a total
// and to the day's count each time someone types it right (and counts wrong tries too), so the
// admin panel can say whether the password is being found or a hint is needed.

export const ENTRADAS_KEY = 'espera:entradas';
export const FALLOS_KEY = 'espera:fallos';
/** Daily counts are kept this long; the totals are kept for ever. */
export const DIA_SECONDS = 60 * 24 * 60 * 60;

/** Today's date in Madrid as YYYY-MM-DD. */
export function diaMadrid(at: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
}

/** The last `n` days in Madrid, newest first. */
export function ultimosDias(n: number, now: Date = new Date()): string[] {
  return Array.from({ length: n }, (_, i) => diaMadrid(new Date(now.getTime() - i * 86400000)));
}

export type EsperaStats = {
  entradas: number;
  fallos: number;
  /** Right-password entries for each of the last days, newest first. */
  dias: { dia: string; entradas: number; fallos: number }[];
  /** Accounts made so far, and works that carry the «Primeras obras» seal. */
  cuentas: number | null;
  primerasObras: number | null;
};
