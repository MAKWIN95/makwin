// Which open calls are still open, and how long is left: for their own page and for the guides'.
import { CONVOCATORIAS, type Convocatoria } from './lista';

export const hoyEn = (now: number) => new Date(now).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
export const diaDe = (iso: string, year = false) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' as const } : {}), timeZone: 'UTC' });
export const noches = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

export const abiertas = (now: number = Date.now(), lista: Convocatoria[] = CONVOCATORIAS) => {
  const hoy = hoyEn(now);
  return lista.filter((c) => c.cierra >= hoy).sort((a, b) => a.cierra.localeCompare(b.cierra));
};

export function cuandoCierra(c: Convocatoria, hoy: string): string {
  if (c.abre && c.abre > hoy) return `Se abre el ${diaDe(c.abre)}`;
  const left = noches(hoy, c.cierra);
  return left === 0 ? 'Cierra hoy' : left === 1 ? 'Cierra mañana' : `Quedan ${left} días`;
}
