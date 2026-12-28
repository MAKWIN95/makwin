import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { tick } from '@/lib/haptics';
import { placeAll, rowWidth, rowsOf, sizeOf, type Spot } from '@/lib/wall';
import { LIMITS, SIZES, type WorkPick } from '@/lib/portfolio';
import WorkArt, { hungRatio, useShapes, type Hung } from './WorkArt';
import { Field } from './Field';

// ---- For who looks at it --------------------------------------------------------------

export function WallView({ es, hung }: { es: boolean; hung: Hung[] }) {
  const ready = useShapes(hung);
  const rows = rowsOf(hung.map((it) => ({ size: it.item.size, ratio: hungRatio(it) })));
  return (
    <div className="pf-rows" data-ready={ready || undefined}>
      {rows.map((row, at) => (
        <div key={hung[row.indexes[0]].item.id} className="pf-row" style={{ width: rowWidth(row) }}>
          {row.indexes.map((index) => {
            const it = hung[index];
            const ratio = hungRatio(it);
            const part = ratio / row.ratio;
            return (
              <figure key={it.item.id} className="pf-hang" style={{ flexGrow: part }}>
                <Link to={`/work/${it.work.id}`} className="pf-hang-art" style={{ aspectRatio: String(ratio) }} aria-label={it.item.title || it.work.title}>
                  <WorkArt hung={it} es={es} share={part * row.share} eager={at === 0} />
                </Link>
                <figcaption className="pf-hang-cap">
                  <span className="pf-work-title">{it.item.title || it.work.title}</span>
                  {it.item.note && <span className="pf-work-note">{it.item.note}</span>}
                </figcaption>
              </figure>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ---- For the artist: the same wall, that can be touched ----------------------------------

const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const HOLD_MS = 230;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface EditProps {
  es: boolean;
  hung: Hung[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** The works in their new order. */
  onOrder: (ids: string[]) => void;
  /** Everything changed with one `gesture` is undone in one step. */
  onItem: (id: string, change: Partial<WorkPick>, gesture?: string) => void;
}

interface Drag {
  id: string;
  touch: boolean;
  up: boolean;
  start: { x: number; y: number; scroll: number };
  /** Where inside the picture it was picked up, from 0 to 1. */
  hold: { x: number; y: number };
  last: { x: number; y: number };
  order: string[];
  timer?: number;
  frame?: number;
  /** After two works swap, a moment before the next swap: otherwise they dance under the finger. */
  rest: number;
}

export function EditWall({ es, hung, selected, onSelect, onOrder, onItem }: EditProps) {
  const wall = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const tiles = useRef(new Map<string, HTMLElement>());
  const spots = useRef(new Map<string, Spot>());
  const under = useRef(new Map<string, number>());
  const drag = useRef<Drag | null>(null);
  const [typing, setTyping] = useState<string | null>(null);
  const ready = useShapes(hung);
  const byId = useMemo(() => new Map(hung.map((it) => [it.item.id, it])), [hung]);
  const latest = useRef({ hung, byId, selected, onSelect, onOrder, onItem });
  latest.current = { hung, byId, selected, onSelect, onOrder, onItem };

  /** Where everything is on screen this instant, halfway through a movement or not. */
  const look = useCallback(() => {
    const box = wall.current?.getBoundingClientRect();
    const seen = new Map<string, Spot>();
    if (box) tiles.current.forEach((element, id) => {
      const rect = element.getBoundingClientRect();
      seen.set(id, { x: rect.left - box.left, y: rect.top - box.top, w: rect.width, h: rect.height });
    });
    return seen;
  }, []);

  const place = useCallback((order: string[], { from, measure = true }: { from?: Map<string, Spot>; measure?: boolean } = {}) => {
    const box = wall.current;
    if (!box || !box.clientWidth) return;
    const list = order.map((id) => latest.current.byId.get(id)).filter((it): it is Hung => !!it);
    const items = list.map((it) => ({ size: it.item.size, ratio: hungRatio(it) }));
    const width = box.clientWidth;
    const narrow = width < 600;
    const room = { width, tallest: probe.current?.offsetHeight || window.innerHeight * 0.86, gap: narrow ? 8 : 20, between: narrow ? 22 : 34 };
    const first = placeAll(items, { ...room, under: [] });
    if (measure) {
      // Names wrap by the width they get, so the widths go first and then the heights are read.
      list.forEach((it, index) => {
        const element = tiles.current.get(it.item.id);
        if (!element) return;
        element.getAnimations().forEach((animation) => animation.cancel());
        element.style.width = `${first.spots[index].w}px`;
      });
      list.forEach((it) => {
        const cap = tiles.current.get(it.item.id)?.querySelector<HTMLElement>('.pf-tile-cap');
        if (cap) under.current.set(it.item.id, cap.offsetHeight);
      });
    }
    const { spots: at, height } = placeAll(items, { ...room, under: list.map((it) => under.current.get(it.item.id) ?? 0) });
    box.style.height = `${height}px`;
    const glide = from && !still();
    list.forEach((it, index) => {
      const { id } = it.item;
      const element = tiles.current.get(id);
      if (!element) return;
      const spot = at[index];
      spots.current.set(id, spot);
      element.style.width = `${spot.w}px`;
      if (drag.current?.up && drag.current.id === id) return;
      element.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
      const was = glide ? from.get(id) : undefined;
      if (was && (Math.abs(was.x - spot.x) > 0.5 || Math.abs(was.y - spot.y) > 0.5 || Math.abs(was.w - spot.w) > 0.5)) {
        element.animate(
          [{ transform: `translate(${was.x}px, ${was.y}px)`, width: `${was.w}px` }, { transform: `translate(${spot.x}px, ${spot.y}px)`, width: `${spot.w}px` }],
          { duration: 460, easing: EASE },
        );
      }
    });
  }, []);

  // Before each change is drawn, where everything was: from there it glides to its new place,
  // whoever made the change (a finger, a button, undo).
  const shown = useRef<unknown[]>([]);
  const before = useRef<Map<string, Spot> | undefined>(undefined);
  const now = [hung, selected, typing, ready];
  if (now.some((value, index) => value !== shown.current[index])) {
    if (shown.current.length && !before.current) before.current = look();
    shown.current = now;
  }
  useLayoutEffect(() => {
    const from = before.current;
    before.current = undefined;
    if (drag.current?.up) return;
    if (wall.current) delete wall.current.dataset.dragging;
    place(hung.map((it) => it.item.id), { from });
  }, [hung, selected, typing, ready, place]);

  useEffect(() => {
    const box = wall.current;
    if (!box) return;
    const settle = () => { if (!drag.current?.up) place(latest.current.hung.map((it) => it.item.id)); };
    let width = box.clientWidth;
    const watch = new ResizeObserver(() => { if (box.clientWidth !== width) { width = box.clientWidth; settle(); } });
    watch.observe(box);
    void document.fonts?.ready.then(settle);
    // A finger moving a work must not move the page as well.
    const hold = (event: TouchEvent) => { if (drag.current?.up && event.cancelable) event.preventDefault(); };
    box.addEventListener('touchmove', hold, { passive: false });
    return () => { watch.disconnect(); box.removeEventListener('touchmove', hold); };
  }, [place]);

  // Touching anywhere else closes the box where a name was being written.
  useEffect(() => {
    if (!typing) return;
    const away = (event: PointerEvent) => {
      if (!(event.target as Element).closest(`[data-tile="${typing}"]`)) setTyping(null);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [typing]);

  // ---- Picking one up ----------------------------------------------------------------------

  const stop = useRef<() => void>(() => undefined);
  useEffect(() => () => stop.current(), []);

  const pick = (event: ReactPointerEvent<HTMLElement>, id: string) => {
    if (event.button || drag.current || !event.isPrimary) return;
    const element = tiles.current.get(id);
    const art = element?.querySelector<HTMLElement>('.pf-tile-art');
    if (!element || !art) return;
    const rect = art.getBoundingClientRect();
    const touch = event.pointerType !== 'mouse';
    const current: Drag = {
      id, touch, up: false,
      start: { x: event.clientX, y: event.clientY, scroll: window.scrollY },
      hold: { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height },
      last: { x: event.clientX, y: event.clientY },
      order: latest.current.hung.map((it) => it.item.id),
      rest: 0,
    };
    drag.current = current;

    const lift = () => {
      current.up = true;
      element.dataset.up = '';
      if (wall.current) wall.current.dataset.dragging = '';
      tick();
      follow();
    };
    const follow = () => {
      if (!current.up || !wall.current) return;
      const box = wall.current.getBoundingClientRect();
      const spot = spots.current.get(id);
      if (spot) {
        const at = { x: current.last.x - box.left, y: current.last.y - box.top };
        element.style.transform = `translate(${at.x - current.hold.x * spot.w}px, ${at.y - current.hold.y * spot.h}px)`;
        if (performance.now() > current.rest) {
          // Well inside another picture, not just brushing its edge.
          const over = current.order.find((other) => {
            const o = other === id ? undefined : spots.current.get(other);
            return o && at.x > o.x + o.w * 0.15 && at.x < o.x + o.w * 0.85 && at.y > o.y + o.h * 0.1 && at.y < o.y + o.h * 0.9;
          });
          // Past the last one, in the empty space: it goes to the end.
          const end = current.order[current.order.length - 1];
          const last = spots.current.get(end);
          const past = !over && end !== id && !!last && (at.y > last.y + last.h || (at.y > last.y && at.x > last.x + last.w)) ? end : undefined;
          if (over ?? past) {
            const to = current.order.indexOf((over ?? past) as string);
            current.order = current.order.filter((it) => it !== id);
            current.order.splice(to, 0, id);
            current.rest = performance.now() + 280;
            place(current.order, { measure: false });
            tick();
          }
        }
      }
      // Near an edge the page moves by itself, faster the closer it gets.
      const low = window.innerHeight - 130 - current.last.y;
      const high = current.last.y - 90;
      const push = low < 0 ? Math.min(16, 4 - low / 8) : high < 0 ? Math.max(-16, -4 + high / 8) : 0;
      if (push) window.scrollBy(0, push);
      current.frame = requestAnimationFrame(follow);
    };
    const move = (moved: PointerEvent) => {
      current.last = { x: moved.clientX, y: moved.clientY };
      if (current.up) return;
      const far = Math.hypot(moved.clientX - current.start.x, moved.clientY - current.start.y);
      if (!touch && far > 5) lift();
      else if (touch && far > 9) finish(null); // it is a scroll, not a pick
    };
    const finish = (ended: PointerEvent | null) => {
      stop.current = () => undefined;
      window.clearTimeout(current.timer);
      if (current.frame) cancelAnimationFrame(current.frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      drag.current = null;
      if (current.up) {
        const was = latest.current.hung.map((it) => it.item.id);
        const from = look();
        delete element.dataset.up;
        if (wall.current) delete wall.current.dataset.dragging;
        element.dataset.landing = '';
        window.setTimeout(() => { delete element.dataset.landing; }, 460);
        if (ended && current.order.some((it, index) => it !== was[index])) {
          before.current = from;
          latest.current.onOrder(current.order);
        } else place(was, { from });
      } else if (ended?.type === 'pointerup' && Math.abs(window.scrollY - current.start.scroll) < 6) {
        latest.current.onSelect(latest.current.selected === id ? null : id);
      }
    };
    stop.current = () => finish(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    if (touch) current.timer = window.setTimeout(lift, HOLD_MS);
  };

  /** The corner: pulled out it grows, pushed in it shrinks. */
  const stretch = (event: ReactPointerEvent<HTMLElement>, it: Hung) => {
    if (event.button) return;
    event.preventDefault();
    event.stopPropagation();
    const start = { x: event.clientX, y: event.clientY };
    const from = SIZES.indexOf(sizeOf(it.item));
    const gesture = `size:${it.item.id}:${Date.now()}`;
    let at = from;
    const move = (moved: PointerEvent) => {
      const steps = Math.round((moved.clientX - start.x + moved.clientY - start.y) / 70);
      const next = Math.max(0, Math.min(SIZES.length - 1, from + steps));
      if (next === at) return;
      at = next;
      tick();
      latest.current.onItem(it.item.id, { size: SIZES[next] }, gesture);
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  const keys = (event: ReactKeyboardEvent, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(selected === id ? null : id);
      return;
    }
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!step || selected !== id) return;
    event.preventDefault();
    const order = hung.map((it) => it.item.id);
    const from = order.indexOf(id);
    if (from + step < 0 || from + step >= order.length) return;
    order.splice(from, 1);
    order.splice(from + step, 0, id);
    onOrder(order);
  };

  return (
    <div ref={wall} className="pf-wall" data-ready={ready || undefined} data-keep="">
      <span ref={probe} aria-hidden="true" className="pf-wall-probe" />
      {hung.map((it, index) => {
        const { item, work } = it;
        const title = item.title || work.title;
        const open = typing === item.id || selected === item.id;
        return (
          <div
            key={item.id}
            // Runs again on every render: the places worked out must survive it, or a drag would stop following.
            ref={(element) => { if (element) tiles.current.set(item.id, element); else tiles.current.delete(item.id); }}
            data-tile={item.id}
            data-selected={selected === item.id || undefined}
            className="pf-tile"
          >
            <div
              className="pf-tile-art"
              role="button"
              tabIndex={0}
              aria-pressed={selected === item.id}
              aria-label={es ? `«${title}», obra ${index + 1} de ${hung.length}` : `“${title}”, work ${index + 1} of ${hung.length}`}
              style={{ aspectRatio: String(hungRatio(it)), '--pf-turn': Math.min(index, 10) } as CSSProperties}
              onPointerDown={(event) => pick(event, item.id)}
              onContextMenu={(event) => event.preventDefault()}
              onDragStart={(event) => event.preventDefault()}
              // Screen readers press without a pointer.
              onClick={(event) => { if (event.detail === 0) onSelect(selected === item.id ? null : item.id); }}
              onKeyDown={(event) => keys(event, item.id)}
            >
              <WorkArt hung={it} es={es} share={sizeOf(item) === 'l' ? 1 : sizeOf(item) === 'm' ? 0.5 : 0.33} eager={index < 6} />
            </div>
            <span className="pf-tile-grip" aria-hidden="true" onPointerDown={(event) => stretch(event, it)} />
            <div className="pf-tile-cap" onFocus={() => setTyping(item.id)}>
              <Field multiline oneLine value={item.title ?? work.title} maxLength={LIMITS.short} className="pf-work-title"
                label={es ? `Nombre de «${work.title}»` : `Name of “${work.title}”`} placeholder={work.title}
                onChange={(next) => onItem(item.id, { title: next === work.title ? undefined : next })} />
              {(item.note || open) && (
                <Field multiline oneLine value={item.note} maxLength={LIMITS.line} className="pf-work-note pf-fade-in"
                  label={es ? `Detalles de «${title}»` : `Details of “${title}”`} placeholder={es ? 'Año, técnica, medidas' : 'Year, medium, size'}
                  onChange={(note) => onItem(item.id, { note })} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
