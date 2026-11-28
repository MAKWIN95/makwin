import type { EsperaStats } from '@shared/entradas';
import { SealBolt } from '@/components/FirstWorkSeal';

// The early-access numbers at the top of the admin panel (v1.1.42): how many people have got in
// with the password, day by day, so it is clear whether it is being found or a hint is needed.

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

function dayLabel(dia: string, index: number): string {
  if (index === 0) return 'hoy';
  if (index === 1) return 'ayer';
  const [y, m, d] = dia.split('-').map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay()]} ${d}`;
}

const shown = (n: number | null) => (n == null ? '—' : n.toLocaleString('es-ES'));

export default function AdminEspera({ stats }: { stats: EsperaStats }) {
  const days = [...stats.dias].reverse(); // oldest first, today on the right
  const top = Math.max(1, ...days.map((d) => d.entradas + d.fallos));
  const today = stats.dias[0];
  return (
    <section className="espera-stats mb-8 rounded-2xl border border-[rgba(120,120,120,0.25)] p-5 sm:p-6" aria-label="Acceso anticipado">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[hsl(var(--foreground))] text-[hsl(var(--background))]">
          <SealBolt className="h-3 w-3" />
        </span>
        Acceso anticipado
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-10 gap-y-4">
        <div>
          <p className="text-5xl font-light tracking-tight text-[hsl(var(--foreground))]">{shown(stats.entradas)}</p>
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
            {stats.entradas === 1 ? 'vez han entrado con la contraseña' : 'veces han entrado con la contraseña'}
            {today ? ` · hoy ${shown(today.entradas)}` : ''}
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-x-8 gap-y-1 text-sm">
          <dt className="text-[hsl(var(--muted-foreground))]">Intentos fallidos</dt>
          <dt className="text-[hsl(var(--muted-foreground))]">Cuentas</dt>
          <dt className="text-[hsl(var(--muted-foreground))]">Primeras obras</dt>
          <dd className="text-xl text-[hsl(var(--foreground))]">{shown(stats.fallos)}</dd>
          <dd className="text-xl text-[hsl(var(--foreground))]">{shown(stats.cuentas)}</dd>
          <dd className="text-xl text-[hsl(var(--foreground))]">{shown(stats.primerasObras)}</dd>
        </dl>
      </div>

      <div className="mt-6" aria-label="Últimos 7 días">
        <div className="flex h-24 items-end gap-2">
          {days.map((d, i) => (
            <div key={d.dia} className="flex h-full flex-1 flex-col justify-end" title={`${d.entradas} entradas · ${d.fallos} fallos`}>
              <div
                className="espera-bar flex w-full flex-col justify-end overflow-hidden rounded-md"
                style={{ height: `${Math.max(4, ((d.entradas + d.fallos) / top) * 100)}%`, animationDelay: `${i * 50}ms` }}
              >
                <div className="w-full bg-[hsl(var(--muted))]" style={{ flexGrow: d.fallos }} />
                <div className="w-full bg-[hsl(var(--foreground))]" style={{ flexGrow: d.entradas || (d.fallos ? 0 : 1) , opacity: d.entradas ? 1 : 0.12 }} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          {days.map((d, i) => (
            <div key={d.dia} className="flex-1 text-center text-[11px] leading-tight text-[hsl(var(--muted-foreground))]">
              <span className="block font-medium text-[hsl(var(--foreground))]">{d.entradas}</span>
              {dayLabel(d.dia, days.length - 1 - i)}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-[hsl(var(--muted-foreground))]">
          Parte fuerte: entradas con la contraseña. Parte suave: intentos fallidos. Si alguien entra desde dos aparatos, cuenta dos veces.
        </p>
      </div>
    </section>
  );
}
