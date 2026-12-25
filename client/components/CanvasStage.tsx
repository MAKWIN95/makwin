import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Work } from '@/lib/supabase';
import { useI18n } from '@/lib/i18n';
import { smallImage, smallUrl } from '@/lib/small-photo';
import { rememberOpening } from '@/lib/work-opening';
import { measureRatio, knownRatio } from '@/lib/picture-ratio';
import { placeOnStage, seenEdges } from '@/lib/stage-layout';
import { softPicture } from '@/lib/soft-picture';

// The works of a profile as real canvases (v1.1.50): blocks a finger thick with the painting
// going round their soft edges, standing in a half circle you slide with your finger. Tapping
// the one in front opens it; tapping another brings it to the front. Where each stands is worked
// out in stage-layout: there is always clear space between one and the next (v1.1.54).

const MOST_SHOWN = 10;
const POEM_RATIO = 0.78;
/** How deep a canvas is, for its height: about two centimetres of a real one. */
const DEPTH = 0.066;
/** From the front edge to the wall. */
const SHEETS = 5;
const TAP_PX = 8;
/** Clear space between two canvases, for the height of the stage. */
const GAP = 0.08;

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

/** The body of the block: the painting going round the edge out of focus, darker towards the wall.
    A flat face on each side, and a few sheets that keep the corners round. */
const Body = memo(function Body({ picture }: { picture: string | null }) {
  const body = useRef<(HTMLCanvasElement | null)[]>([]);
  useEffect(() => {
    if (!picture) return;
    let current = true;
    void softPicture(picture).then((soft) => {
      if (!current || !soft) return;
      const { width, height } = soft;
      body.current.forEach((element, at) => {
        const context = element?.getContext('2d');
        if (!element || !context) return;
        if (at < SHEETS) {
          element.width = width;
          element.height = height;
          context.drawImage(soft, 0, 0);
          context.fillStyle = `rgb(0 0 0 / ${0.08 + (at / (SHEETS - 1)) * 0.42})`;
          context.fillRect(0, 0, width, height);
          // Black behind the painting itself, so it darkens a little by letting it through.
          if (at === 0 && width > 8 && height > 8) context.clearRect(2, 2, width - 4, height - 4);
          return;
        }
        const left = at === SHEETS;
        element.width = 12;
        element.height = height;
        context.drawImage(soft, left ? 0 : Math.max(0, width - 2), 0, Math.min(2, width), height, 0, 0, 12, height);
        const shade = context.createLinearGradient(left ? 12 : 0, 0, left ? 0 : 12, 0);
        shade.addColorStop(0, 'rgb(0 0 0 / 0.08)');
        shade.addColorStop(1, 'rgb(0 0 0 / 0.5)');
        context.fillStyle = shade;
        context.fillRect(0, 0, 12, height);
      });
    });
    return () => { current = false; };
  }, [picture]);
  return (
    <>
      {Array.from({ length: SHEETS + 2 }, (_, at) => {
        const side = at === SHEETS ? 'left' : at > SHEETS ? 'right' : undefined;
        const shared = {
          className: `${side ? `canvas-side canvas-side--${side}` : 'canvas-sheet'}${picture ? '' : ' canvas-body--paper'}`,
          'data-side': side,
          'data-extra': !side && at % 2 ? true : undefined,
          'aria-hidden': true,
          style: (side ? undefined : { ['--at' as string]: at / (SHEETS - 1) }) as CSSProperties | undefined,
        };
        return picture
          ? <canvas key={at} ref={(element) => { body.current[at] = element; }} width={1} height={1} {...shared} />
          : <span key={at} {...shared} />;
      })}
    </>
  );
});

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
  const [size, setSize] = useState({ width: 0, height: 0, perspective: 1240 });
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const read = () => setSize({
      width: element.clientWidth,
      height: element.clientHeight,
      perspective: parseFloat(getComputedStyle(element).perspective) || 1240,
    });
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
  const blocks = useRef<(HTMLAnchorElement | null)[]>([]);
  /** How far a finger travels to bring the next one: what there is between the two in the middle. */
  const stride = useRef(200);
  const depth = Math.max(5, Math.round(size.height * DEPTH));
  const press = useRef<{ x: number; y: number; place: number; lastX: number; lastAt: number; speed: number; moved: boolean; travelled: boolean } | null>(null);
  const dragged = useRef(false);

  const boxOf = (id: string) => {
    const ratio = ratios[id];
    if (!ratio || !size.height) return null;
    const tallest = size.height * 0.86;
    const widest = Math.min(size.width * 0.5, size.height * 1.42);
    const height = Math.min(tallest, widest / ratio);
    return { width: height * ratio, height };
  };

  const wrapped = (slot: number) => {
    let away = slot - place.current;
    if (round) away = ((((away + count / 2) % count) + count) % count) - count / 2;
    return away;
  };

  const draw = () => {
    if (!size.height) return;
    // A wide screen has room for one more on each side.
    const reach = size.width > size.height * 3.6 ? 3.6 : 2.6;
    const limit = round ? Math.min(reach, count / 2) : reach;
    const standing = shown
      .map((work, slot) => ({ slot, away: wrapped(slot), width: boxOf(work.id)?.width ?? 0 }))
      .filter((item) => item.width && Math.abs(item.away) < limit)
      .sort((a, b) => a.away - b.away);
    const room = { height: size.height, depth, perspective: size.perspective, gap: size.height * GAP };
    const places = placeOnStage(standing, room);
    // Past the edge of the screen, shadow included, there is nothing to draw.
    const edge = size.width / 2 + 90;

    const right = standing.findIndex((item) => item.away > 0);
    if (right > 0) stride.current = Math.max(60, places[right].x - places[right - 1].x);

    const seen = new Set<number>();
    standing.forEach(({ slot, away }, index) => {
      const block = blocks.current[slot];
      const { x, z, turn } = places[index];
      const [from, to] = seenEdges(standing[index], x, room);
      if (!block || from > edge || to < -edge) return;
      seen.add(slot);
      const far = Math.abs(away);
      block.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${turn.toFixed(3)}deg)`;
      block.style.opacity = String(Math.min(1, (limit - far) / 0.45));
      block.style.visibility = 'visible';
      block.style.zIndex = String(20 - Math.round(far * 4));
      (block.lastElementChild as HTMLElement).style.opacity = String(1 - Math.min(1, far) * 0.16);
      // Far away the corners are too small to need every sheet.
      block.querySelectorAll<HTMLElement>('[data-extra]').forEach((sheet) => { sheet.style.visibility = far > 1.4 ? 'hidden' : 'inherit'; });
      // Of its two sides only the one towards the middle can be seen.
      block.querySelectorAll<HTMLElement>('[data-side]').forEach((side) => {
        side.style.visibility = turn && (side.dataset.side === 'left') === (turn > 0) ? 'inherit' : 'hidden';
      });
    });
    blocks.current.forEach((block, slot) => {
      if (block && !seen.has(slot)) block.style.visibility = 'hidden';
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

  // The ones you see from the start must know their shape, or the rest would move over when it came.
  const near = Math.min(3, Math.floor(count / 2));
  const ready = size.height > 0 && shown.every((work, slot) => !!ratios[work.id] || (slot > near && slot < count - near));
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
        press.current = { x: event.clientX, y: event.clientY, place: place.current, lastX: event.clientX, lastAt: event.timeStamp, speed: 0, moved: false, travelled: false };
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
        // The first step also catches up with what the finger moved before it counted as a slide.
        const moved = (held.travelled ? held.lastX : held.x) - event.clientX;
        held.travelled = true;
        held.lastX = event.clientX;
        held.lastAt = event.timeStamp;
        // Past the last one it gives, but much less.
        const past = !round && (place.current < 0 || place.current > count - 1);
        place.current += (moved / stride.current) * (past ? 0.3 : 1);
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
            ref={(element) => { blocks.current[slot] = element; }}
            tabIndex={inFront ? 0 : -1}
            aria-hidden={!inFront || undefined}
            aria-label={work.title}
            draggable={false}
            className="canvas-block"
            style={box ? { width: box.width, height: box.height, ['--deep' as string]: `${depth}px` } : { display: 'none' }}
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
            <Body picture={picture} />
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
