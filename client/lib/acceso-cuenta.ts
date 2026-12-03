import { ESPERA_ACTIVA } from '@shared/lanzamiento';

// The access kept in the account (v1.1.45). Whoever is inside with a pass and signed in gets
// the mark on their account, so on another phone or browser the waiting room lets them in with
// one tap («Entrar a MAKWIN») instead of the password. Once per account per visit; never in the way.

const asked = new Set<string>();

export function guardarAccesoEnCuenta(userId: string | undefined, token: string | undefined): void {
  if (!ESPERA_ACTIVA || !userId || !token || asked.has(userId)) return;
  asked.add(userId);
  const key = `makwin-acceso-cuenta:${userId}`;
  try { if (sessionStorage.getItem(key)) return; } catch { /* private mode: just ask */ }
  void fetch('/__acceso/cuenta', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'same-origin',
    body: '{}',
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((body: { acceso?: boolean } | null) => {
      if (body?.acceso) { try { sessionStorage.setItem(key, '1'); } catch { /* fine */ } }
    })
    .catch(() => { /* next visit tries again */ });
}
