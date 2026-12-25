// The day MAKWIN opens to everyone (Sun 10 Jan 2027, 20:00 in Spain; moved from 12 Dec 2026 on
// 4 Dec, v1.1.47, so TikTok has time to find our audience). The waiting room counts down to it,
// and every work uploaded before it carries the «Primeras obras» seal for ever (v1.1.41).

export const LANZAMIENTO = '2027-01-10T19:00:00Z';

/**
 * While true the site is closed behind the waiting room (middleware.ts) and, inside, the gallery
 * shows a small countdown to the opening. Set to false and publish to open MAKWIN to everyone.
 */
export const ESPERA_ACTIVA = true;

/** The first works stay at the top of the home page for the first week after opening. */
export const PRIMERAS_ARRIBA_HASTA = '2027-01-17T19:00:00Z';

/**
 * While true the site opens by itself the second LANZAMIENTO arrives, with nobody having to
 * publish anything. ESPERA_ACTIVA = false still opens it before; moving LANZAMIENTO still delays it.
 */
export const SE_ABRE_SOLA = true;

const OPENS = Date.parse(LANZAMIENTO);

/** Whether the site is closed at this moment. */
export function estaCerrada(now: number = Date.now()): boolean {
  return ESPERA_ACTIVA && !(SE_ABRE_SOLA && now >= OPENS);
}

/** True for a work uploaded before the opening: one of the first works of MAKWIN. */
export function esPrimeraObra(createdAt: string | null | undefined): boolean {
  if (!createdAt) return false;
  const at = Date.parse(createdAt);
  return Number.isFinite(at) && at < OPENS;
}

/** True while the first works are still kept at the top of the home page. */
export function primerasArriba(now: number = Date.now()): boolean {
  return now < Date.parse(PRIMERAS_ARRIBA_HASTA);
}
