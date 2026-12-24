import { cn } from '@/lib/utils';
import { MARK_CENTRE, MARK_PATH, MARK_STROKE } from '@shared/logo';

// The «Primeras obras» seal (v1.1.41): every work uploaded before MAKWIN opened carries it for
// ever. Black and white with the makwin mark; it fades and settles in with the work.

export function SealMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path d={MARK_PATH} fill="currentColor" stroke="currentColor" strokeWidth={MARK_STROKE} strokeLinejoin="round" transform={`translate(${50 - MARK_CENTRE.x} ${50 - MARK_CENTRE.y})`} />
    </svg>
  );
}

/** The small seal over a work in a grid. */
export default function FirstWorkSeal({ es, className }: { es: boolean; className?: string }) {
  const label = es ? 'Primeras obras' : 'First works';
  return (
    <span
      className={cn(
        'first-seal pointer-events-none inline-flex items-center gap-1 rounded-full bg-black/55 py-0.5 pl-1.5 pr-2 text-[10.5px] font-medium leading-4 text-white backdrop-blur-sm',
        className,
      )}
      title={es ? 'Subida antes de que MAKWIN abriera' : 'Uploaded before MAKWIN opened'}
    >
      <SealMark className="h-2.5 w-2.5" />
      {label}
    </span>
  );
}

/** The seal inside a work's own page. */
export function FirstWorkSealLine({ es }: { es: boolean }) {
  return (
    <p title={es ? 'Subida antes de que MAKWIN abriera' : 'Uploaded before MAKWIN opened'} className="first-seal mt-3 inline-flex items-center gap-2 rounded-full border border-[rgba(120,120,120,0.25)] py-1 pl-2 pr-3 text-xs text-[hsl(var(--muted-foreground))]">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[hsl(var(--foreground))] text-[hsl(var(--background))]">
        <SealMark className="h-3 w-3" />
      </span>
      <span className="font-medium text-[hsl(var(--foreground))]">{es ? 'Primeras obras de MAKWIN' : 'First works of MAKWIN'}</span>
    </p>
  );
}
