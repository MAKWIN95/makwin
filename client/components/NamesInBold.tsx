import type { ReactNode } from 'react';

/** The person and the work stand out from the rest of the sentence. */
export function withNamesInBold(sentence: string, names: (string | null | undefined)[]): ReactNode {
  let parts: ReactNode[] = [sentence];
  names.forEach((name, n) => {
    if (!name) return;
    parts = parts.flatMap((part): ReactNode[] => {
      if (typeof part !== 'string') return [part];
      const at = part.indexOf(name);
      return at < 0 ? [part] : [part.slice(0, at), <b key={n}>{name}</b>, part.slice(at + name.length)];
    });
  });
  return parts;
}
