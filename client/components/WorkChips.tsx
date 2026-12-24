import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';

export interface WorksChoice {
  value: string;
  label: string;
  count: number;
}

/** The kinds of work there are, side by side: one tap shows only those. It slides if they do not fit. */
export default function WorkChips({ choices, value, onChange, children }: {
  choices: WorksChoice[];
  value: string;
  onChange: (value: string) => void;
  children?: ReactNode;
}) {
  const { language } = useI18n();
  const strip = useRef<HTMLDivElement>(null);

  // The chosen one is always in sight, moving only the strip and never the page.
  useEffect(() => {
    const element = strip.current;
    const on = element?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!element || !on) return;
    const left = on.offsetLeft - (element.clientWidth - on.offsetWidth) / 2;
    element.scrollTo({ left, behavior: 'smooth' });
  }, [value]);

  return (
    <div ref={strip} role="group" aria-label={language === 'es' ? 'Filtrar obras' : 'Filter works'} className="work-chips thumb-strip">
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={choice.value === value}
          aria-label={`${choice.label}: ${choice.count}`}
          onClick={() => onChange(choice.value)}
          className="work-chip"
        >
          {choice.label}
        </button>
      ))}
      {children}
    </div>
  );
}
