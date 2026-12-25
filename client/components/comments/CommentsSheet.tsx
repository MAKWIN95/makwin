import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { keepTabInside } from '@/hooks/use-dialog';

const MOVE_MS = 460;
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The picture of the work that is on screen right now, to keep it in sight above the comments. */
function pictureOnScreen(): HTMLImageElement | null {
  const middle = window.innerWidth / 2;
  return [...document.querySelectorAll<HTMLImageElement>('[data-work-hero] img')].find((img) => {
    const box = img.getBoundingClientRect();
    return img.complete && img.naturalWidth > 0 && box.width > 60 && box.left < middle && box.right > middle;
  }) ?? null;
}

/**
 * On a phone the comments rise from the bottom and the work itself goes up with them, small and
 * whole, so you talk about it while looking at it. With the keyboard out, the sheet takes the
 * room there is. Drag it down, tap the picture, the X or the dark to go back.
 */
export default function CommentsSheet({ title, closeLabel, onClose, children, footer }: { title: string; closeLabel: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  const [closing, setClosing] = useState(false);
  const [hero] = useState(pictureOnScreen);
  const [typing, setTyping] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const flying = useRef<HTMLImageElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: number; at: number; time: number } | null>(null);
  const leaving = useRef(false);
  useBodyScrollLock(true);

  /** Where the small picture goes: the middle of the room above the sheet. */
  const place = useCallback(() => {
    if (!hero || !flying.current || !overlay.current) return null;
    const box = hero.getBoundingClientRect();
    const room = overlay.current.clientHeight - (sheet.current?.offsetHeight ?? 0);
    const width = overlay.current.clientWidth;
    const scale = Math.min((room - 32) / box.height, (width - 40) / box.width);
    return { box, scale, x: (width - box.width * scale) / 2, y: (room - box.height * scale) / 2 };
  }, [hero]);

  useLayoutEffect(() => {
    const img = flying.current;
    const to = place();
    if (!img || !to || !hero) return;
    img.style.width = `${to.box.width}px`;
    img.style.height = `${to.box.height}px`;
    const end = `translate(${to.x}px, ${to.y}px) scale(${to.scale})`;
    img.style.transform = end;
    hero.style.visibility = 'hidden';
    if (!still()) img.animate([{ transform: `translate(${to.box.left}px, ${to.box.top}px)` }, { transform: end }], { duration: MOVE_MS, easing: EASE });
    return () => { hero.style.visibility = ''; };
  }, [hero, place]);

  const close = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    setClosing(true);
    const img = flying.current;
    if (img && hero && !still()) {
      const box = hero.getBoundingClientRect();
      const now = getComputedStyle(img);
      img.animate([{ transform: now.transform, opacity: now.opacity }, { transform: `translate(${box.left}px, ${box.top}px)`, opacity: 1 }], { duration: MOVE_MS - 80, easing: EASE, fill: 'forwards' });
    }
    window.setTimeout(onClose, still() ? 0 : MOVE_MS - 80);
  }, [hero, onClose]);

  // The keyboard covers the page without telling it: the sheet follows what is really seen.
  useEffect(() => {
    const view = window.visualViewport;
    const el = overlay.current;
    if (!view || !el) return;
    const follow = () => {
      el.style.height = `${view.height}px`;
      el.style.transform = view.offsetTop ? `translateY(${view.offsetTop}px)` : '';
      setTyping(window.innerHeight - view.height > 140 || view.height < 420);
    };
    follow();
    view.addEventListener('resize', follow);
    view.addEventListener('scroll', follow);
    return () => { view.removeEventListener('resize', follow); view.removeEventListener('scroll', follow); };
  }, []);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    sheet.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      // Another window on top (sign in) has the keyboard now.
      if (document.activeElement?.closest('[role="dialog"]') && !sheet.current?.contains(document.activeElement)) return;
      if (event.key === 'Escape') close(); else keepTabInside(event, sheet.current);
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); before?.focus?.({ preventScroll: true }); };
  }, [close]);

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    drag.current = { from: event.clientY, at: event.clientY, time: event.timeStamp };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (sheet.current) sheet.current.style.transition = 'none';
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !sheet.current) return;
    drag.current.at = event.clientY;
    sheet.current.style.transform = `translateY(${Math.max(0, event.clientY - drag.current.from)}px)`;
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !sheet.current) return;
    const { from, time } = drag.current;
    drag.current = null;
    const moved = event.clientY - from;
    sheet.current.style.transition = '';
    if (moved > 110 || (moved > 30 && moved / Math.max(1, event.timeStamp - time) > 0.5)) close();
    else sheet.current.style.transform = '';
  };

  return createPortal(
    <div ref={overlay} className="cm-overlay" data-closing={closing || undefined} data-typing={typing || undefined}>
      <div className="cm-dark" aria-hidden="true" onClick={close} />
      {hero && <img ref={flying} src={hero.currentSrc || hero.src} alt="" className="cm-flying" onClick={close} />}
      <div ref={sheet} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="cm-sheet glass-panel" data-alone={!hero || undefined}>
        <div className="cm-sheet-head" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <span className="glass-sheet-grip" aria-hidden="true" />
          <div>
            <h2>{title}</h2>
            <button type="button" onClick={close} className="glass-sheet-x ios-press" aria-label={closeLabel}><X /></button>
          </div>
        </div>
        <div className="cm-sheet-list">{children}</div>
        <div className="cm-sheet-foot">{footer}</div>
      </div>
    </div>,
    document.body,
  );
}
