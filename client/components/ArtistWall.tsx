import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Work } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { useWorks } from '@/lib/WorksContext';
import { useI18n } from '@/lib/i18n';
import { useDoubleTap } from '@/hooks/use-double-tap';
import { useWorkExtras } from '@/lib/work-extras';
import { loadPoemFont, poemFontStyle } from '@/lib/poem-fonts';
import { smallImage, smallUrl } from '@/lib/small-photo';
import { rememberOpening } from '@/lib/work-opening';
import { fitWall, type WallCell, type WallItem } from '@/lib/fit-wall';
import { knownRatio, measureRatio } from '@/lib/picture-ratio';
import { stagePicture } from '@/components/CanvasStage';
import LikeBurst from '@/components/LikeBurst';
import { Heart, Music, Play } from 'lucide-react';

const GAP = 4;
const WEEK_MS = 7 * 86400000;
/** Shown at once; the rest are one tap away, on the artist's own page. */
const MOST_ON_A_WALL = 7;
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

/** One artist you follow: who it is and their works sharing one wall, each with its own shape. */
export default function ArtistWall({ works: all, index = 0 }: { works: Work[]; index?: number }) {
  const { language } = useI18n();
  const es = language === 'es';
  const works = useMemo(() => all.slice(0, MOST_ON_A_WALL), [all]);
  const left = all.length - works.length;
  const artist = all[0]?.profiles;
  const wall = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [near, setNear] = useState(false);
  const [measured, setMeasured] = useState(() => works.every((work) => !stagePicture(work) || knownRatio(smallUrl(stagePicture(work)!))));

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

  // The wall is hung once, when the shape of all its works is known, so nothing jumps.
  useEffect(() => {
    if (!near) return;
    let current = true;
    void Promise.all(works.map((work) => {
      const picture = stagePicture(work);
      return picture ? measureRatio(smallUrl(picture), picture) : null;
    })).then(() => { if (current) setMeasured(true); });
    return () => { current = false; };
  }, [near, works]);

  const layout = useMemo(() => {
    if (!width || !measured) return null;
    const items: WallItem[] = works.map((work) => {
      const picture = stagePicture(work);
      if (picture) return { id: work.id, ratio: knownRatio(smallUrl(picture)) ?? 1 };
      return { id: work.id, ratio: 1, flexible: true };
    });
    return fitWall(items, width, GAP);
  }, [width, measured, works]);

  if (!artist) return null;
  const name = artist.display_name || artist.username;

  return (
    <section className="artist-wall" style={{ ['--i' as string]: Math.min(index, 6) }}>
      <Link to={`/u/${artist.username}`} className="artist-wall-head ios-press">
        <span className="artist-wall-face">
          {artist.avatar_url
            ? <img src={artist.avatar_url} referrerPolicy="no-referrer" alt="" loading="lazy" decoding="async" />
            : <span>{name.charAt(0).toUpperCase()}</span>}
        </span>
        <span className="min-w-0">
          <b>{name}</b>
          <i>{countWords(all, es)}</i>
        </span>
      </Link>
      <div ref={wall} className="artist-wall-works" data-ready={!!layout || undefined} style={{ height: layout ? layout.height : width * 0.56 }}>
        {layout?.cells.map((cell, i) => {
          const work = works.find((one) => one.id === cell.id)!;
          const last = left > 0 && i === layout.cells.length - 1;
          return <WallWork key={cell.id} work={work} cell={cell} index={i} es={es} more={last ? left : 0} />;
        })}
      </div>
    </section>
  );
}

function WallWork({ work, cell, index, es, more }: { work: Work; cell: WallCell; index: number; es: boolean; more: number }) {
  const { user } = useAuth();
  const worksContext = useWorks();
  const navigate = useNavigate();
  const extras = useWorkExtras(work);
  const [bursts, setBursts] = useState(0);
  const box = useRef<HTMLAnchorElement>(null);
  const picture = stagePicture(work);
  const liked = worksContext.isLiked(work.id);
  const photos = picture && !work.cover_url ? (extras?.extra_images?.length ?? 0) + 1 : 1;
  const to = more ? `/u/${work.profiles?.username}` : `/work/${work.id}`;
  const state = more ? undefined : { from: 'gallery', work: extras ? { ...work, ...extras } : work };
  const font = work.work_type === 'poema' ? extras?.poem_font : null;
  useEffect(() => { if (font) loadPoemFont(font); }, [font]);

  // The same as everywhere: once opens it, twice likes it.
  const onTap = useDoubleTap(
    () => {
      if (!user || more) return;
      setBursts((count) => count + 1);
      if (!liked && !worksContext.isPendingLike(work.id)) void worksContext.toggleLike(work.id, user.id);
    },
    () => {
      if (!more) rememberOpening(work.id, box.current);
      navigate(to, { state });
    },
  );

  return (
    <Link
      ref={box}
      to={to}
      state={state}
      onClick={onTap}
      aria-label={more ? (es ? `Ver ${more} obras más` : `See ${more} more works`) : work.title}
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
      {photos > 1 && !more && <span className="wall-work-count">1/{photos}</span>}
      {liked && !more && <span className="wall-work-liked"><Heart /></span>}
      {more > 0 && <span className="wall-work-more">+{more}</span>}
      <LikeBurst count={bursts} className="absolute" />
    </Link>
  );
}
