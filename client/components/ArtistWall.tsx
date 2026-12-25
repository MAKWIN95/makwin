import { initialOf } from '@/lib/utils';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useNavigationType } from 'react-router-dom';
import type { Work } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { useWorks } from '@/lib/WorksContext';
import { useI18n } from '@/lib/i18n';
import { useDoubleTap } from '@/hooks/use-double-tap';
import { useWorkExtras } from '@/lib/work-extras';
import { loadPoemFont, poemFontStyle } from '@/lib/poem-fonts';
import { smallImage, smallUrl } from '@/lib/small-photo';
import { rememberOpening } from '@/lib/work-opening';
import { fitStrip, fitWall, type WallCell, type WallItem } from '@/lib/fit-wall';
import { knownRatio, measureRatio } from '@/lib/picture-ratio';
import { stagePicture } from '@/components/CanvasStage';
import LikeBurst from '@/components/LikeBurst';
import { ChevronLeft, ChevronRight, Heart, Music, Play } from 'lucide-react';

const GAP = 4;
const WEEK_MS = 7 * 86400000;
/** With more works than these the wall goes on sideways (v1.1.53) instead of growing down the page. */
const MOST_IN_VIEW = 3;
/** A long wall is hung in stretches: the next one is measured, and downloaded, when you get near it. */
const STRETCH = 8;
/** The wall reaches the edges of the phone's screen, so its works slide off it and not off a box. */
const BLEED = 6;
/** Works are measured, and so downloaded, when they are about to come into view. */
const AHEAD = '900px 0px';

export interface ArtistGroup {
  key: string;
  works: Work[];
}

/** The works of a page of the feed, together by artist, in the order their newest one came. */
export function byArtist(works: Work[], page: number): ArtistGroup[] {
  const groups = new Map<string, Work[]>();
  works.forEach((work) => groups.set(work.user_id, [...(groups.get(work.user_id) ?? []), work]));
  return [...groups].map(([artist, list]) => ({ key: `${page}-${artist}`, works: list }));
}

function countWords(works: Work[], es: boolean): string {
  const fresh = works.filter((work) => Date.now() - new Date(work.created_at).getTime() < WEEK_MS).length;
  const count = fresh || works.length;
  const noun = es ? (count === 1 ? 'obra' : 'obras') : (count === 1 ? 'work' : 'works');
  if (!fresh) return `${count} ${noun}`;
  return es ? `${count} ${noun} ${count === 1 ? 'nueva' : 'nuevas'}` : `${count} new ${noun}`;
}

// Where each wall had been slid to, for when you open a work and come back.
const slidTo = new Map<string, { left: number; stretches: number }>();

const itemOf = (work: Work): WallItem => {
  const picture = stagePicture(work);
  if (picture) return { id: work.id, ratio: knownRatio(smallUrl(picture)) ?? 1 };
  return { id: work.id, ratio: 1, flexible: true };
};
const isMeasured = (work: Work) => !stagePicture(work) || !!knownRatio(smallUrl(stagePicture(work)!));

/** One artist you follow: who it is and their works sharing one wall, each with its own shape. */
export default function ArtistWall({ works: all, index = 0 }: { works: Work[]; index?: number }) {
  const { language } = useI18n();
  const es = language === 'es';
  const long = all.length > MOST_IN_VIEW;
  const artist = all[0]?.profiles;
  const place = `${all[0]?.user_id}-${all[0]?.id}`;
  const cameBack = useNavigationType() === 'POP';
  const [back] = useState(() => (cameBack ? slidTo.get(place) : undefined));
  const wall = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [near, setNear] = useState(false);
  const [stretches, setStretches] = useState(back?.stretches ?? 1);
  const wanted = useMemo(() => (long ? all.slice(0, stretches * STRETCH) : all), [all, long, stretches]);
  // How many are already measured: they are hung, and stay where they are when more come.
  const [measured, setMeasured] = useState(() => (wanted.every(isMeasured) ? wanted.length : 0));
  const [ends, setEnds] = useState({ before: false, after: true });

  useLayoutEffect(() => {
    const element = wall.current;
    if (!element) return;
    const read = () => setWidth(element.clientWidth);
    read();
    const watcher = new ResizeObserver(read);
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const element = wall.current;
    if (!element || near) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true); }, { rootMargin: AHEAD });
    observer.observe(element);
    return () => observer.disconnect();
  }, [near]);

  // Works are hung when the shape of all of their stretch is known, so nothing jumps.
  useEffect(() => {
    if (!near) return;
    let current = true;
    void Promise.all(wanted.map((work) => {
      const picture = stagePicture(work);
      return picture ? measureRatio(smallUrl(picture), picture) : null;
    })).then(() => { if (current) setMeasured(wanted.length); });
    return () => { current = false; };
  }, [near, wanted]);

  const layout = useMemo(() => {
    if (!width || !measured) return null;
    const works = all.slice(0, measured);
    if (!long) return { ...fitWall(works.map(itemOf), width, GAP), width, slides: false };
    const first = fitStrip(works.slice(0, STRETCH).map(itemOf), width, GAP);
    // A few narrow works that fit as they are need no sliding.
    if (measured === all.length && first.cells.length === all.length && first.width <= width) {
      return { ...fitWall(works.map(itemOf), width, GAP), width, slides: false };
    }
    const cells = [...first.cells];
    let end = first.width;
    for (let from = STRETCH; from < works.length; from += STRETCH) {
      const next = fitStrip(works.slice(from, from + STRETCH).map(itemOf), width, GAP, first.height);
      next.cells.forEach((cell) => cells.push({ ...cell, x: cell.x + end + GAP }));
      end += GAP + next.width;
    }
    return { height: first.height, cells, width: end, slides: true };
  }, [width, measured, all, long]);

  const slides = !!layout?.slides;
  const onSlide = () => {
    const element = strip.current;
    if (!element) return;
    const after = element.scrollWidth - element.clientWidth - element.scrollLeft;
    setEnds((was) => {
      const now = { before: element.scrollLeft > 8, after: after > 8 };
      return was.before === now.before && was.after === now.after ? was : now;
    });
    slidTo.set(place, { left: element.scrollLeft, stretches });
    if (after < element.clientWidth * 2 && measured === wanted.length && wanted.length < all.length) setStretches((count) => count + 1);
  };

  // Back from a work, the wall is where it was.
  useLayoutEffect(() => {
    if (slides && back && strip.current) strip.current.scrollLeft = back.left;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides]);

  const slideBy = (way: 1 | -1) => strip.current?.scrollBy({ left: way * width * 0.8, behavior: 'smooth' });

  if (!artist) return null;
  const name = artist.display_name || artist.username;

  return (
    <section className="artist-wall" style={{ ['--i' as string]: Math.min(index, 6) }}>
      <Link to={`/u/${artist.username}`} className="artist-wall-head ios-press">
        <span className="artist-wall-face">
          {artist.avatar_url
            ? <img src={artist.avatar_url} referrerPolicy="no-referrer" alt="" loading="lazy" decoding="async" />
            : <span>{initialOf(name)}</span>}
        </span>
        <span className="min-w-0">
          <b>{name}</b>
          <i>{countWords(all, es)}</i>
        </span>
      </Link>
      <div ref={wall} className="artist-wall-works" data-ready={!!layout || undefined} data-slides={slides || undefined} style={{ height: layout ? layout.height : width * (long ? 0.7 : 0.56) }}>
        {layout && !slides && layout.cells.map((cell, i) => (
          <WallWork key={cell.id} work={all.find((one) => one.id === cell.id)!} cell={cell} index={i} />
        ))}
        {layout && slides && (
          <>
            <div ref={strip} className="artist-wall-strip thumb-strip" onScroll={onSlide}>
              <div className="artist-wall-long" style={{ width: layout.width + (measured === all.length ? GAP + width * 0.34 : 0) + BLEED * 2 }}>
                {layout.cells.map((cell, i) => (
                  <WallWork key={cell.id} work={all.find((one) => one.id === cell.id)!} cell={{ ...cell, x: cell.x + BLEED }} index={i % STRETCH} />
                ))}
                {measured === all.length && (
                  <Link to={`/u/${artist.username}`} draggable={false} className="wall-work wall-work-end" style={{ left: BLEED + layout.width + GAP, top: 0, width: width * 0.34, height: layout.height }}>
                    <ChevronRight />
                    <b>{es ? 'Ver su perfil' : 'See their profile'}</b>
                  </Link>
                )}
              </div>
            </div>
            <button type="button" tabIndex={-1} aria-hidden="true" className="wall-arrow wall-arrow--before" data-on={ends.before || undefined} onClick={() => slideBy(-1)}><ChevronLeft /></button>
            <button type="button" tabIndex={-1} aria-hidden="true" className="wall-arrow wall-arrow--after" data-on={ends.after || undefined} onClick={() => slideBy(1)}><ChevronRight /></button>
          </>
        )}
      </div>
    </section>
  );
}

function WallWork({ work, cell, index }: { work: Work; cell: WallCell; index: number }) {
  const { user } = useAuth();
  const worksContext = useWorks();
  const navigate = useNavigate();
  const extras = useWorkExtras(work);
  const [bursts, setBursts] = useState(0);
  const box = useRef<HTMLAnchorElement>(null);
  const picture = stagePicture(work);
  const liked = worksContext.isLiked(work.id);
  const photos = picture && !work.cover_url ? (extras?.extra_images?.length ?? 0) + 1 : 1;
  const state = { from: 'gallery', work: extras ? { ...work, ...extras } : work };
  const font = work.work_type === 'poema' ? extras?.poem_font : null;
  useEffect(() => { if (font) loadPoemFont(font); }, [font]);

  // The same as everywhere: once opens it, twice likes it.
  const onTap = useDoubleTap(
    () => {
      if (!user) return;
      setBursts((count) => count + 1);
      if (!liked && !worksContext.isPendingLike(work.id)) void worksContext.toggleLike(work.id, user.id);
    },
    () => {
      rememberOpening(work.id, box.current);
      navigate(`/work/${work.id}`, { state });
    },
  );

  return (
    <Link
      ref={box}
      to={`/work/${work.id}`}
      state={state}
      onClick={onTap}
      draggable={false}
      aria-label={work.title}
      className="wall-work"
      style={{ left: cell.x, top: cell.y, width: cell.width, height: cell.height, ['--i' as string]: index }}
    >
      {picture ? (
        <>
          {cell.whole && <img {...smallImage(picture)} alt="" aria-hidden="true" className="wall-work-soft" />}
          <img {...smallImage(picture)} alt="" decoding="async" draggable={false} className={cell.whole ? 'wall-work-whole' : undefined} />
        </>
      ) : (
        <span className="wall-work-words">
          {work.work_type === 'cancion' && <Music />}
          {work.work_type === 'video' && <Play />}
          <b>{work.title}</b>
          {work.work_type === 'poema' && work.description && <span style={font ? poemFontStyle(font, 0.8) : undefined}>{work.description}</span>}
        </span>
      )}
      {photos > 1 && <span className="wall-work-count">1/{photos}</span>}
      {liked && <span className="wall-work-liked"><Heart /></span>}
      <LikeBurst count={bursts} className="absolute" />
    </Link>
  );
}
