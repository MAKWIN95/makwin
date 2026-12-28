import { cn } from '@/lib/utils';

export interface FieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  className?: string;
  multiline?: boolean;
  /** Wraps when it is long, but Enter ends it instead of starting a new line. */
  oneLine?: boolean;
  maxLength: number;
  type?: 'text' | 'email' | 'url';
  autoFocus?: boolean;
}

/** A text of the portfolio that is written right where it reads, in the same letters. */
export function Field({ value, onChange, placeholder, label, className, multiline = false, oneLine = false, maxLength, type = 'text', autoFocus }: FieldProps) {
  if (multiline) {
    // It grows with what is written, in any letters and any width: an unseen copy of the text
    // holds the room and the box fills it. Nothing to measure, so it is never cut.
    return (
      <span className={cn('pf-grow', className)} data-text={`${value || placeholder} `}>
      <textarea
        rows={1}
        value={value}
        maxLength={maxLength}
        aria-label={label}
        placeholder={placeholder}
        autoFocus={autoFocus}
        enterKeyHint={oneLine ? 'done' : undefined}
        spellCheck={oneLine ? false : undefined}
        onKeyDown={oneLine ? (event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } } : undefined}
        onChange={(event) => onChange(oneLine ? event.target.value.replace(/\s*\n\s*/g, ' ') : event.target.value)}
        className="pf-field pf-field--area"
      />
      </span>
    );
  }
  return (
    <input
      type={type}
      value={value}
      maxLength={maxLength}
      aria-label={label}
      placeholder={placeholder}
      autoFocus={autoFocus}
      enterKeyHint="done"
      inputMode={type === 'email' ? 'email' : type === 'url' ? 'url' : undefined}
      autoCapitalize={type === 'text' ? 'sentences' : 'none'}
      autoCorrect={type === 'text' ? 'on' : 'off'}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
      onChange={(event) => onChange(event.target.value)}
      className={cn('pf-field', className)}
    />
  );
}
