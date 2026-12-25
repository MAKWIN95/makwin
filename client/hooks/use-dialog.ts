import { useEffect, useRef, type RefObject } from 'react';

const REACHABLE = 'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Tab goes round inside the window instead of wandering off to the page behind it. */
export function keepTabInside(event: KeyboardEvent, panel: HTMLElement | null) {
  if (event.key !== 'Tab' || !panel) return;
  const all = [...panel.querySelectorAll<HTMLElement>(REACHABLE)].filter((el) => el.getClientRects().length > 0);
  if (!all.length) { event.preventDefault(); return; }
  const at = all.indexOf(document.activeElement as HTMLElement);
  if (event.shiftKey ? at <= 0 : at === all.length - 1 || at === -1) {
    event.preventDefault();
    all[event.shiftKey ? all.length - 1 : 0].focus();
  }
}

/**
 * What every window owes to whoever uses the keyboard or a screen reader: the focus goes in when it
 * opens, Tab stays inside, Escape closes it and the focus goes back where it was. Nothing changes to
 * the eye, and on a phone it never brings the keyboard up.
 */
export function useDialog(open: boolean, onClose: () => void): RefObject<HTMLDivElement> {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    if (!panel.current?.contains(before)) panel.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); close.current(); }
      else keepTabInside(event, panel.current);
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      before?.focus?.({ preventScroll: true });
    };
  }, [open]);

  return panel;
}
