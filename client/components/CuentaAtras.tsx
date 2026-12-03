import { useEffect, useState, type MouseEvent } from 'react';
import { ESPERA_ACTIVA, LANZAMIENTO } from '@shared/lanzamiento';
import { useI18n } from '@/lib/i18n';

// The small countdown at the top of the gallery (v1.1.45), for whoever is inside before the
// opening. A tap fades the page and opens the big countdown (/?contador), which has the way
// back in. It goes away on its own when the site opens.

const OPENS = Date.parse(LANZAMIENTO);
const pad = (n: number) => String(n).padStart(2, '0');

/** «8 d 03 h 12 min», then «03 h 12 min», then «12 min». */
export function tiempoHastaApertura(now: number): string | null {
  const left = Math.floor((OPENS - now) / 60000);
  if (!Number.isFinite(left) || left < 0) return null;
  const d = Math.floor(left / 1440);
  const h = Math.floor((left % 1440) / 60);
  const m = left % 60;
  if (d > 0) return `${d} d ${pad(h)} h ${pad(m)} min`;
  if (h > 0) return `${pad(h)} h ${pad(m)} min`;
  return `${m} min`;
}

export default function CuentaAtras() {
  const { language } = useI18n();
  const es = language === 'es';
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!ESPERA_ACTIVA) return;
    // Every few seconds is enough for minutes; back from another app it is put right at once.
    const id = window.setInterval(() => setNow(Date.now()), 10_000);
    const back = () => { if (!document.hidden) setNow(Date.now()); };
    // Coming back with the browser's back button: the page shows again, not faded.
    const shown = () => document.documentElement.classList.remove('leaving-to-count');
    document.addEventListener('visibilitychange', back);
    window.addEventListener('pageshow', shown);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('pageshow', shown);
    };
  }, []);

  const text = ESPERA_ACTIVA ? tiempoHastaApertura(now) : null;
  if (!text) return null;

  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    document.documentElement.classList.add('leaving-to-count');
    window.setTimeout(() => { window.location.href = '/?contador'; }, 380);
  };

  return (
    <div className="cuenta-atras-row">
      <a href="/?contador" onClick={open} className="cuenta-atras ios-press" aria-label={es ? `Abrimos en ${text}. Ver la cuenta atrás` : `Opening in ${text}. See the countdown`}>
        <span className="cuenta-atras-dot" aria-hidden="true" />
        <span>{es ? 'Abrimos en' : 'Opening in'}</span>
        <b key={text} className="cuenta-atras-time">{text}</b>
      </a>
    </div>
  );
}
