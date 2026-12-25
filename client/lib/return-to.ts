// Whoever signs in or makes an account from a page comes back to it: the work they wanted to like,
// the artist they wanted to follow. Kept on the device for a while because the way there may go
// through another page (choosing a username) or another tab (the confirmation email).

const KEY = 'makwin:volver';
const KEPT_MS = 60 * 60 * 1000;
const DOORS = /^\/(login|registro|reset-password|completar-perfil)(\/|$)/;

/** Only an address of MAKWIN itself, and never the doors. */
export function safeReturn(path: unknown): string | null {
  if (typeof path !== 'string' || !/^\/(?![/\\])/.test(path) || path.length > 500) return null;
  return DOORS.test(path.split(/[?#]/)[0]) ? null : path;
}

export function rememberReturn(path: string, now = Date.now()) {
  const safe = safeReturn(path);
  try {
    if (safe) localStorage.setItem(KEY, JSON.stringify({ path: safe, at: now }));
  } catch { /* private mode: they land in the gallery, as before */ }
}

/** Where to go back to, once: it is forgotten as it is given. */
export function takeReturn(now = Date.now()): string | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { path?: unknown; at?: number } | null;
    localStorage.removeItem(KEY);
    return kept && now - Number(kept.at) < KEPT_MS ? safeReturn(kept.path) : null;
  } catch {
    return null;
  }
}
