import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Work } from '@/lib/supabase';
import { useI18n } from '@/lib/i18n';
import { smallImage, smallUrl } from '@/lib/small-photo';
import { rememberOpening } from '@/lib/work-opening';
import { measureRatio, knownRatio } from '@/lib/picture-ratio';

// The works of a profile as real canvases (v1.1.50): blocks a finger thick with the painting
// going round their soft edges, standing in a half circle you slide with your finger. Tapping
// the one in front opens it; tapping another brings it to the front.

const MOST_SHOWN = 10;
const POEM_RATIO = 0.78;
/** How deep a canvas is, for its height: about two centimetres of a real one. */
const DEPTH = 0.066;
/** The sheets that make up the sides, from the front edge to the wall. */
const SHEETS = 7;
const TAP_PX = 8;

export const stagePicture = (work: Work): string | null =>
  work.cover_url ?? (work.work_type === 'pintura' || work.work_type === 'fotografia' ? work.file_url : null);

/** What can stand on the stage: anything with a picture, and poems on their sheet of paper. */
export function worksForStage(works: Work[]): Work[] {
  return works.filter((work) => stagePicture(work) || (work.work_type === 'poema' && work.description)).slice(0, MOST_SHOWN);
}

function useRatios(works: Work[]): Record<string, number> {
  const read = () => Object.fromEntries(works.map((work) => {
    const picture = stagePicture(work);
    return [work.id, picture ? knownRatio(smallUrl(picture)) ?? 0 : POEM_RATIO];
  }));
  const [ratios, setRatios] = useState<Record<string, number>>(read);
  useEffect(() => {
    let current = true;
    setRatios(read());
    works.forEach((work) => {
      const picture = stagePicture(work);
      if (!picture || knownRatio(smallUrl(picture))) return;
      void measureRatio(smallUrl(picture), picture).then((ratio) => {
        if (current) setRatios((before) => ({ ...before, [work.id]: ratio }));
      });
    });
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [works]);
  return ratios;
}

const between = (a: number, b: number, amount: number) => a + (b - a) * amount;

export default function CanvasStage({ works, onFront }: { works: Work[]; onFront?: (work: Work) => void }) {
  const { language } = useI18n();
  const es = language === 'es';
  const navigate = useNavigate();
  const shown = useMemo(() => worksForStage(works), [works]);
  const ratios = useRatios(shown);
  const count = shown.length;
  // With three or more they go round and round; one or two just stand there.
  const round = count >= 3;

  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const read = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    read();
    const watcher = new ResizeObserver(read);
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  // They come in turning, and stop with the newest one in front.
  const place = useRef(0.9);
  const target = useRef(0);
  const frame = useRef(0);
  const [front, setFront] = useState(0);
  const press = useRef<{ x: number; y: number; place: number; lastX: number; lastAt: number; speed: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const boxOf = (id: string) => {
    const ratio = ratios[id];
    if (!ratio || !size.height) return null;
    const tallest = size.height * 0.86;
    const widest = Math.min(size.width * 0.56, size.height * 1.42);
    const height = Math.min(tallest, widest / ratio);
    return { width: height * ratio, height };
  };

  const wrapped = (slot: number) => {
    let away = slot - place.current;
    if (round) away = ((((away + count / 2) % count) + count) % count) - count / 2;
    return away;
  };

  const draw = () => {
    const element = stage.current;
    if (!element || !size.height) return;
    const limit = round ? Math.min(2.6, count / 2) : 2.6;
    const step = Math.min(size.width * 0.41, size.height * 1.08);
    element.querySelectorAll<HTMLElement>('[data-canvas]').forEach((canvas, slot) => {
      const away = wrapped(slot);
      const far = Math.abs(away);
      const side = Math.sign(away);
      const near = Math.min(far, 1);
      // Turned a little even in front, so its depth is seen; the ones beside look towards it.
      const turn = side < 0 ? between(27, 42, near) : between(27, -42, near);
      const x = side * (Math.min(far, 1) * step + Math.max(0, far - 1) * step * 0.72);
      const z = -Math.min(far, 3) * size.height * 0.42;
      canvas.style.transform = `translate(-50%, -50%) translate3d(${x}px, 0, ${z}px) rotateY(${turn}deg)`;
      const opacity = Math.max(0, Math.min(1, (limit - far) / 0.45));
      canvas.style.opacity = String(opacity);
      canvas.style.visibility = opacity ? 'visible' : 'hidden';
      canvas.style.zIndex = String(20 - Math.round(far * 4));
      canvas.style.setProperty('--away', String(Math.min(1, far)));
    });
    const now = ((Math.round(place.current) % count) + count) % count;
    setFront((before) => (before === now ? before : now));
  };

  const settle = () => {
    cancelAnimationFrame(frame.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place.current = target.current;
      draw();
      return;
    }
    let before = performance.now();
    const step = (now: number) => {
      const spent = Math.min(34, Math.max(0, now - before));
      before = now;
      place.current += (target.current - place.current) * (1 - Math.exp(-spent / 150));
      if (Math.abs(target.current - place.current) < 0.001) place.current = target.current;
      draw();
      if (place.current !== target.current) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  const goTo = (next: number) => {
    target.current = round ? next : Math.max(0, Math.min(count - 1, next));
    settle();
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useLayoutEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, ratios, count]);

  const ready = size.height > 0 && !!ratios[shown[0]?.id];
  useEffect(() => {
    if (ready) settle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Fewer works than before (one deleted): the front one must still exist.
  useEffect(() => {
    if (!round && target.current > count - 1) goTo(count - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  useEffect(() => {
    if (shown[front]) onFront?.(shown[front]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [front, shown]);

  // A trackpad slides them too.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    let travelled = 0;
    let restUntil = 0;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (performance.now() < restUntil) return;
      travelled += event.deltaX;
      if (Math.abs(travelled) < 30) return;
      goTo(Math.round(target.current) + Math.sign(travelled));
      travelled = 0;
      restUntil = performance.now() + 320;
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  if (!count) return null;

  return (
    <div
      ref={stage}
      role="group"
      aria-roledescription={es ? 'carrusel' : 'carousel'}
      aria-label={es ? 'Obras' : 'Works'}
      className="canvas-stage"
      data-ready={ready || undefined}
      onPointerDown={(event) => {
        if (event.button) return;
        dragged.current = false;
        cancelAnimationFrame(frame.current);
        press.current = { x: event.clientX, y: event.clientY, place: place.current, lastX: event.clientX, lastAt: event.timeStamp, speed: 0, moved: false };
      }}
      onPointerMove={(event) => {
        const held = press.current;
        if (!held) return;
        const dx = event.clientX - held.x;
        if (!held.moved) {
          if (Math.abs(dx) < TAP_PX) return;
          held.moved = true;
          dragged.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        held.speed = (held.lastX - event.clientX) / Math.max(1, event.timeStamp - held.lastAt);
        held.lastX = event.clientX;
        held.lastAt = event.timeStamp;
        let next = held.place - dx / Math.min(size.width * 0.41, size.height * 1.08);
        // Past the last one it gives, but less and less.
        if (!round) next = next < 0 ? next * 0.3 : next > count - 1 ? count - 1 + (next - count + 1) * 0.3 : next;
        place.current = next;
        draw();
      }}
      onPointerUp={() => {
        const held = press.current;
        press.current = null;
        if (!held) return;
        if (!held.moved) { settle(); return; }
        const nearest = Math.round(place.current);
        const flicked = Math.abs(held.speed) > 0.35 && nearest === Math.round(held.place);
        goTo(flicked ? nearest + Math.sign(held.speed) : nearest);
      }}
      onPointerCancel={() => {
        press.current = null;
        goTo(Math.round(place.current));
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') goTo(Math.round(target.current) + 1);
        if (event.key === 'ArrowLeft') goTo(Math.round(target.current) - 1);
      }}
    >
      {shown.map((work, slot) => {
        const box = boxOf(work.id);
        const picture = stagePicture(work);
        const inFront = slot === front;
        return (
          <Link
            key={work.id}
            to={`/work/${work.id}`}
            state={{ from: 'gallery', work }}
            data-canvas
            tabIndex={inFront ? 0 : -1}
            aria-hidden={!inFront || undefined}
            aria-label={work.title}
            draggable={false}
            className="canvas-block"
            style={box ? { width: box.width, height: box.height, ['--deep' as string]: `${Math.max(5, Math.round(size.height * DEPTH))}px` } : { display: 'none' }}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              if (dragged.current) { dragged.current = false; return; }
              if (event.detail !== 0 && !inFront) {
                const away = Math.round(wrapped(slot));
                goTo(Math.round(place.current) + away);
                return;
              }
              rememberOpening(work.id, event.currentTarget.querySelector('.canvas-front'));
              navigate(`/work/${work.id}`, { state: { from: 'gallery', work } });
            }}
          >
            <span className="canvas-shadow" aria-hidden="true" />
            {Array.from({ length: SHEETS }, (_, sheet) => (
              <span key={sheet} className="canvas-sheet" aria-hidden="true" style={{ ['--at' as string]: sheet / (SHEETS - 1) } as CSSProperties}>
                {picture && <img {...smallImage(picture)} alt="" draggable={false} decoding="async" />}
              </span>
            ))}
            {picture ? (
              <img {...smallImage(picture)} alt="" draggable={false} decoding="async" className="canvas-front" />
            ) : (
              <span className="canvas-front canvas-paper"><b>{work.title}</b><span>{work.description}</span></span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
