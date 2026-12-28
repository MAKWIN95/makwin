import { useEffect, useReducer, useState, type CSSProperties } from 'react';
import { loadPoemFont, poemFont } from '@/lib/poem-fonts';
import { measureRatio } from '@/lib/picture-ratio';
import { smallUrl } from '@/lib/small-photo';
import { poemShape, ratioOf, shapeKnown } from '@/lib/wall';
import { workPicture, type PortfolioWork, type WorkPick } from '@/lib/portfolio';

/** A work with its place in the portfolio. */
export interface Hung { item: WorkPick; work: PortfolioWork }

/** Once every picture has said its shape. Only the ones nobody noted down are asked. */
export function useShapes(hung: Hung[]): boolean {
  const [, again] = useReducer((n: number) => n + 1, 0);
  const missing = hung.filter(({ work, item }) => !shapeKnown(work, item)).map(({ work }) => workPicture(work) as string);
  const waiting = missing.join('|');
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    let gone = false;
    Promise.all(waiting.split('|').map((url) => measureRatio(smallUrl(url), url))).then(() => { if (!gone) again(); });
    // A slow connection does not keep the wall hidden: it settles as the pictures arrive.
    const timer = window.setTimeout(() => setLate(true), 1500);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [waiting]);
  return !waiting || late;
}

/**
 * The work itself, always whole. A song or a video with no cover is a quiet card with
 * its name, and a poem is set like a print: its letters grow and shrink with the frame.
 */
export default function WorkArt({ hung, es, share = 1, eager = false }: { hung: Hung; es: boolean; share?: number; eager?: boolean }) {
  const { work, item } = hung;
  const picture = workPicture(work);
  const poem = !picture && work.work_type === 'poema';
  useEffect(() => { if (poem && work.poem_font) loadPoemFont(work.poem_font); }, [poem, work.poem_font]);

  if (picture) {
    const small = smallUrl(picture);
    // The light copy is 720 across: bigger places on a computer ask for the full one.
    const wide = Math.max(8, Math.round(share * 100));
    return (
      <img
        src={small}
        srcSet={small !== picture && share > 0.4 ? `${small} 720w, ${picture} 1800w` : undefined}
        sizes={`(min-width: 1160px) ${Math.round(1120 * share)}px, ${wide}vw`}
        alt={item.title || work.title}
        draggable={false}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        ref={(element) => { if (element?.complete && element.naturalWidth) element.dataset.ready = ''; }}
        onLoad={(event) => { event.currentTarget.dataset.ready = ''; }}
        onError={(event) => {
          const image = event.currentTarget;
          if (image.hasAttribute('srcset') || image.getAttribute('src') !== picture) {
            image.removeAttribute('srcset');
            image.src = picture;
          }
        }}
      />
    );
  }
  if (poem) {
    const text = (work.description || work.title).trim();
    const shape = poemShape(text, work.poem_font);
    const font = poemFont(work.poem_font);
    return (
      <span className="pf-art-poem" data-cut={!shape.whole || undefined}
        style={{ '--pf-ems': shape.ems, fontFamily: font.family, WebkitLineClamp: shape.lines } as CSSProperties}>
        <span>{text}</span>
      </span>
    );
  }
  return (
    <span className="pf-art-card">
      <span className="pf-art-card-kind">{work.work_type === 'cancion' ? (es ? 'Canción' : 'Song') : work.work_type === 'video' ? (es ? 'Vídeo' : 'Video') : (es ? 'Obra' : 'Work')}</span>
      <span className="pf-art-card-title">{item.title || work.title}</span>
    </span>
  );
}

export const hungRatio = ({ work, item }: Hung) => ratioOf(work, item);
