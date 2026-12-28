import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Mail, X } from 'lucide-react';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { inertIf } from '@/lib/inert';
import { rowsOf } from '@/lib/wall';
import type { PortfolioInfo } from '@/lib/portfolio';
import WorkArt, { hungRatio, useShapes, type Hung } from './WorkArt';

const CLOSE_MS = 260;
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

/** How the works of one page fit best: side by side or one over another, whichever leaves them larger. */
export function fitPage(ratios: number[], room: { width: number; height: number }, gap: number, under: number) {
  const count = ratios.length;
  const across = ratios.reduce((sum, ratio) => sum + ratio, 0);
  const down = ratios.reduce((sum, ratio) => sum + 1 / ratio, 0);
  const high = Math.max(40, Math.min(room.height - under, (room.width - gap * (count - 1)) / across));
  const wide = Math.max(40, Math.min(room.width, (room.height - under * count - gap * (count - 1)) / down));
  // The areas they would fill in each case.
  const stacked = wide * wide * down > high * high * across;
  return { stacked, sizes: ratios.map((ratio) => (stacked ? { w: wide, h: wide / ratio } : { w: high * ratio, h: high })) };
}

interface Props {
  es: boolean;
  name: string;
  info: PortfolioInfo;
  /** Each part with works, in order. */
  walls: Hung[][];
  onClose: () => void;
}

/**
 * The same wall, one row at a time, like the pages of a book. Nothing to set up: whatever
 * hangs together on the wall shares a page. The page follows the hand, and there are arrows.
 */
export default function Book({ es, name, info, walls, onClose }: Props) {
  const everything = walls.flat();
  useShapes(everything);
  const pages = walls.flatMap((hung) => rowsOf(hung.map((it) => ({ size: it.item.size, ratio: hungRatio(it) }))).map((row) => row.indexes.map((index) => hung[index])));
  const total = pages.length + 1; // the name goes first
  const [at, setAt] = useState(0);
  const [closing, setClosing] = useState(false);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const page = useRef(0);
  page.current = at;
  useBodyScrollLock(true);

  const close = useCallback(() => {
    setClosing(true);
    window.setTimeout(onClose, CLOSE_MS);
  }, [onClose]);

  const rest = useCallback((index: number, glide = true) => {
    const element = strip.current;
    if (!element) return;
    const quiet = !glide || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.style.transition = quiet ? 'none' : `transform 0.52s ${EASE}`;
    element.style.transform = `translateX(${-index * 100}%)`;
  }, []);

  const go = useCallback((index: number) => {
    const next = Math.max(0, Math.min(total - 1, index));
    setAt(next);
    rest(next);
  }, [rest, total]);

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => {
      // What is left inside the page's own margins.
      const style = getComputedStyle(element);
      const side = parseFloat(style.getPropertyValue('--pf-book-side')) || 24;
      setRoom({ width: element.clientWidth - side * 2, height: element.clientHeight - 24 });
      rest(page.current, false);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => watch.disconnect();
  }, [rest]);

  useEffect(() => {
    const came = document.activeElement as HTMLElement | null;
    root.current?.focus({ preventScroll: true });
    return () => came?.focus?.({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      else if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); go(page.current + 1); }
      else if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); go(page.current - 1); }
      else if (event.key === 'Tab') {
        // The page behind is covered: the keyboard stays in here.
        const stops = [...(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]') ?? [])].filter((it) => !it.closest('[inert]'));
        const first = stops[0];
        const last = stops[stops.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close, go]);

  // Two fingers sideways on a laptop turn one page each time.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    let quiet = 0;
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const time = performance.now();
      if (time < quiet) { quiet = Math.max(quiet, time + 120); return; }
      if (Math.abs(event.deltaX) < 12) return;
      quiet = time + 480;
      go(page.current + Math.sign(event.deltaX));
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [go]);

  // ---- The hand ------------------------------------------------------------------------

  const hand = useRef<{ id: number; x: number; y: number; dx: number; held: boolean; when: number; speed: number } | null>(null);
  const dragged = useRef(false);

  const down = (event: ReactPointerEvent) => {
    if (event.button || !event.isPrimary) return;
    dragged.current = false;
    hand.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, held: false, when: performance.now(), speed: 0 };
  };
  const move = (event: ReactPointerEvent) => {
    const it = hand.current;
    const element = strip.current;
    if (!it || it.id !== event.pointerId || !element) return;
    const dx = event.clientX - it.x;
    if (!it.held) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - it.y)) return;
      it.held = true;
      dragged.current = true;
      stage.current?.setPointerCapture(event.pointerId);
      if (stage.current) stage.current.dataset.held = '';
      element.style.transition = 'none';
    }
    const time = performance.now();
    if (time > it.when) it.speed = 0.6 * ((dx - it.dx) / (time - it.when)) + 0.4 * it.speed;
    it.when = time;
    it.dx = dx;
    // Past the first and the last page it gives a little and pulls back.
    const end = (at === 0 && dx > 0) || (at === total - 1 && dx < 0);
    element.style.transform = `translateX(calc(${-at * 100}% + ${end ? dx * 0.28 : dx}px))`;
  };
  const up = (event: ReactPointerEvent) => {
    const it = hand.current;
    hand.current = null;
    if (stage.current) delete stage.current.dataset.held;
    if (!it?.held) return;
    const width = stage.current?.clientWidth || 1;
    const quick = performance.now() - it.when < 90 ? it.speed : 0;
    const turned = event.type === 'pointerup' && (Math.abs(it.dx) > width * 0.18 || Math.abs(quick) > 0.35) && (Math.abs(quick) <= 0.35 || Math.sign(quick) === Math.sign(it.dx));
    go(at + (turned ? -Math.sign(it.dx) : 0));
  };

  const phone = room.width < 600;

  return (
    <div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label={es ? `Portfolio de ${name}, como libro` : `${name}'s portfolio, as a book`}
      className="pf-book" data-closing={closing || undefined}>
      <div className="pf-book-top">
        <span className="pf-book-name" data-shown={at > 0 || undefined}>{name}</span>
        <button type="button" onClick={close} className="pf-round ios-press" aria-label={es ? 'Cerrar el libro' : 'Close the book'}><X className="h-5 w-5" /></button>
      </div>

      <div ref={stage} className="pf-book-stage"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => { if (dragged.current) { event.preventDefault(); event.stopPropagation(); dragged.current = false; } }}>
        <div ref={strip} className="pf-book-strip">
          <section className="pf-book-page" {...inertIf(at !== 0)} aria-label={name}>
            <div className="pf-book-cover">
              <h2 className="pf-name">{name}</h2>
              {info.headline && <p className="pf-headline">{info.headline}{info.location && `, ${info.location}`}</p>}
              {info.email && <a href={`mailto:${info.email}`} className="pf-contact ios-press"><Mail className="h-4 w-4" />{es ? 'Contactar' : 'Get in touch'}</a>}
            </div>
          </section>
          {pages.map((hung, index) => {
            const number = index + 1;
            const near = Math.abs(number - at) <= 2;
            const gap = phone ? 12 : 28;
            const fit = room.width > 0 ? fitPage(hung.map(hungRatio), room, gap, 46) : null;
            return (
              <section key={hung[0].item.id} className="pf-book-page" {...inertIf(at !== number)} aria-label={`${number + 1} / ${total}`}>
                {near && fit && (
                  <div className="pf-book-works" data-stacked={fit.stacked || undefined} style={{ gap }}>
                    {hung.map((it, order) => (
                      <figure key={it.item.id} style={{ width: fit.sizes[order].w }}>
                        <div className="pf-book-art" style={{ height: fit.sizes[order].h }}>
                          <WorkArt hung={it} es={es} share={fit.sizes[order].w / Math.max(room.width, 1)} eager />
                        </div>
                        <figcaption>
                          <Link to={`/work/${it.work.id}`} draggable={false} className="pf-work-title">{it.item.title || it.work.title}</Link>
                          {it.item.note && <span className="pf-work-note">{it.item.note}</span>}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>

      <div className="pf-book-bar">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} className="pf-round pf-book-arrow ios-press" data-side="left" aria-label={es ? 'Página anterior' : 'Previous page'}><ChevronLeft className="h-6 w-6" /></button>
        <span className="pf-book-count" role="status" aria-live="polite">{at + 1} / {total}</span>
        <button type="button" onClick={() => go(at + 1)} disabled={at === total - 1} className="pf-round pf-book-arrow ios-press" data-side="right" aria-label={es ? 'Página siguiente' : 'Next page'}><ChevronRight className="h-6 w-6" /></button>
      </div>
    </div>
  );
}
