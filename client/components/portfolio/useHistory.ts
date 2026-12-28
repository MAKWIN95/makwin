import { useCallback, useRef, useState } from 'react';

const KEEP = 100;
/** Letters typed without a pause longer than this are undone together, not one by one. */
const TYPING_MS = 1200;

/**
 * Every change can be undone and done again. The portfolio is never changed in place, so
 * each step is just the one there was before.
 */
export function useHistory<T>() {
  const past = useRef<T[]>([]);
  const future = useRef<T[]>([]);
  const last = useRef<{ tag: string; at: number } | null>(null);
  const [can, setCan] = useState({ undo: false, redo: false });
  const show = useCallback(() => setCan((now) => {
    const next = { undo: past.current.length > 0, redo: future.current.length > 0 };
    return next.undo === now.undo && next.redo === now.redo ? now : next;
  }), []);

  /** `tag`: changes in a row with the same one are a single step. */
  const note = useCallback((before: T, tag: string | null) => {
    const now = Date.now();
    const same = !!tag && last.current?.tag === tag && (!tag.startsWith('text:') || now - last.current.at < TYPING_MS);
    last.current = tag ? { tag, at: now } : null;
    if (!same) {
      past.current.push(before);
      if (past.current.length > KEEP) past.current.shift();
    }
    future.current = [];
    show();
  }, [show]);

  const step = useCallback((from: T[], to: T[], current: T): T | null => {
    const found = from.pop();
    if (found === undefined) return null;
    to.push(current);
    last.current = null;
    show();
    return found;
  }, [show]);

  const undo = useCallback((current: T) => step(past.current, future.current, current), [step]);
  const redo = useCallback((current: T) => step(future.current, past.current, current), [step]);
  const clear = useCallback(() => { past.current = []; future.current = []; last.current = null; show(); }, [show]);
  return { can, note, undo, redo, clear };
}

const names = new WeakMap<Element, string>();
let count = 0;
/** One name for each box being typed in, so what is written there in a row is one step. */
export function typingTag(): string | null {
  const element = document.activeElement;
  if (!element?.matches('textarea, input:not([type=range]):not([type=file])')) return null;
  if (!names.has(element)) names.set(element, `text:${count += 1}`);
  return names.get(element)!;
}
