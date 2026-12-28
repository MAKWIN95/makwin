import { useContext, useState, useMemo, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase, Work } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { useWorks } from '@/lib/WorksContext';
import Header from '@/components/Header';
import CuentaAtras from '@/components/CuentaAtras';
import Footer from '@/components/Footer';
import WorkCard from '@/components/WorkCard';
import EmptyWall from '@/components/EmptyWall';
import LoadFailed from '@/components/LoadFailed';
import MasonryGrid, { type MasonryColumns } from '@/components/MasonryGrid';
import { useI18n } from '@/lib/i18n';
import { useStarsBackground } from '@/hooks/use-stars-background';
import { PageShown, returnToPage } from '@/lib/header-morph';
import { smallUrl } from '@/lib/small-photo';
import { LANZAMIENTO, primerasArriba } from '@shared/lanzamiento';
import { CARD_FIELDS, asCard, matches, useFoundWorks } from '@/lib/search-works';

const PAGE_SIZE = 40;

function preloadImage(src: string): Promise<{ width: number; height: number } | null> {
  return new Promise(resolve => {
    const image = new Image();
    let finished = false;
    let fallbackTimer: number;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(fallbackTimer);
      resolve(image.naturalWidth > 0 && image.naturalHeight > 0
        ? { width: image.naturalWidth, height: image.naturalHeight }
        : null);
    };
    image.fetchPriority = 'high';
    image.decoding = 'async';
    const decodeAndFinish = () => {
      void image.decode().catch(() => undefined).then(finish);
    };
    image.onload = decodeAndFinish;
    image.onerror = finish;
    fallbackTimer = window.setTimeout(finish, 3000);
    image.src = src;
    if (image.complete) {
      if (image.naturalWidth > 0) decodeAndFinish();
      else finish();
    }
  });
}

// The works uploaded before the opening stay at the top of the home page for the first week
// (v1.1.41). The feed ranks new works higher, so without this they would sink at once.
const FIRST_WORKS_KEPT = 120;

async function fetchFirstWorks(): Promise<Work[]> {
  const { data, error } = await supabase
    .from('works')
    .select(CARD_FIELDS)
    .eq('status', 'published')
    .lt('created_at', LANZAMIENTO)
    .order('created_at', { ascending: false })
    .limit(FIRST_WORKS_KEPT);
  if (error) throw error;
  return ((data ?? []) as any[])
    .filter(item => item.profiles && !item.profiles.is_banned)
    .map(asCard);
}

const GRID_COLUMNS: MasonryColumns = { base: 2, sm: 3, lg: 4, xl: 5, '2xl': 6 };
const SKELETON_ITEMS = Array.from({ length: 12 }, (_, i) => i);

export default function Gallery() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { loadUserInteractions } = useWorks();
  const { language: currentLang, t } = useI18n();
  const [works, setWorks] = useState<Work[]>([]);
  const [firstWorks, setFirstWorks] = useState<Work[]>([]);
  const [imageDimensions, setImageDimensions] = useState<Record<string, { width: number; height: number }>>({});
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [deleted, setDeleted] = useState<ReadonlySet<string>>(new Set());
  // The address is the single source of the search, so it survives reloads and shared links.
  const searchTerm = (new URLSearchParams(location.search).get('search') ?? '').replace(/^#/, '').trim();
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const workType = new URLSearchParams(location.search).get('tipo') ?? '';
  const [showItems, setShowItems] = useState(false);
  const loaderRef = useRef<HTMLDivElement>(null);
  const requestSequenceRef = useRef(0);
  const activeUserIdRef = useRef<string | null>(user?.id ?? null);
  activeUserIdRef.current = user?.id ?? null;
  const shown = useContext(PageShown);
  const main = useRef<HTMLElement>(null);
  const pageRef = useRef(0);
  pageRef.current = page;
  // Coming back is not arriving: the entrance only plays the first time.
  const beenAway = useRef(false);
  const wasAway = beenAway.current;
  if (!shown) beenAway.current = true;

  useStarsBackground('gallery-stars-background');

  // ── Fetch feed from Supabase ──────────────────────────────────────────────
  const fetchWorks = useCallback(async (pageNum: number, replace = false, silently = false) => {
    const requestSequence = ++requestSequenceRef.current;
    const requestUserId = user?.id ?? null;
    if (!silently) setLoadError(false);
    // Silently, what is on screen stays until the fresh list arrives.
    if (!silently) {
      if (pageNum === 0) setLoadingInitial(true);
      else setLoadingMore(true);
    }
    // Everything already scrolled through comes back, so the page keeps its length.
    const limit = silently ? (pageRef.current + 1) * PAGE_SIZE : PAGE_SIZE;

    try {
      const keepFirst = pageNum === 0 && primerasArriba();
      const [{ data, error }, first] = await Promise.all([
        supabase.rpc('get_feed', {
          p_user_id: user?.id ?? null,
          p_limit: limit,
          p_offset: pageNum * PAGE_SIZE,
        }),
        // A failure here only means the first works are not pinned this time.
        keepFirst ? fetchFirstWorks().catch(() => null) : Promise.resolve(null),
      ]);

      if (error) throw error;

      // Transform RPC data to expected Work type with profiles object
      const fetched = (data ?? []).map((item: any) => ({
        id: item.id,
        user_id: item.user_id,
        title: item.title,
        description: item.description,
        work_type: item.work_type,
        file_url: item.file_url,
        cover_url: item.cover_url,
        lyrics: item.lyrics,
        hashtags: item.hashtags || [],
        is_for_sale: item.is_for_sale,
        price: item.price,
        status: item.status,
        like_count: item.like_count,
        view_count: item.view_count,
        language: item.language,
        created_at: item.created_at,
        updated_at: item.updated_at,
        policy_flags: item.policy_flags || [],
        profiles: {
          id: item.user_id,
          username: item.username,
          display_name: item.display_name,
          bio: null,
          avatar_url: item.avatar_url,
          website: null,
          instagram_url: null,
          tiktok_url: null,
          is_verified: false,
          is_banned: false,
          language_preference: 'es' as const,
          created_at: '',
          last_name_change: null,
          last_username_change: null,
        },
        liked_by_me: item.liked_by_me || false,
        saved_by_me: item.saved_by_me || false,
      })) as Work[];

      if (requestSequence !== requestSequenceRef.current || requestUserId !== activeUserIdRef.current) return;

      // Decode the first visible masonry row before inserting it. Natural-height
      // images otherwise begin at zero height and reflow the columns/footer as
      // they load, which is especially noticeable when the first card is hovered.
      const preloadedDimensions = await Promise.all(
        (silently ? [] as Work[] : (first && first.length > 0 ? first : fetched).slice(0, 3)).map(async work => {
          const src = work.cover_url ?? (
            work.work_type === 'pintura' || work.work_type === 'fotografia'
              ? work.file_url
              : null
          );
          return src ? [work.id, (await preloadImage(smallUrl(src))) ?? (await preloadImage(src))] as const : null;
        })
      );

      if (requestSequence !== requestSequenceRef.current || requestUserId !== activeUserIdRef.current) return;

      setImageDimensions(prev => ({
        ...prev,
        ...Object.fromEntries(preloadedDimensions.filter(
          (entry): entry is readonly [string, { width: number; height: number }] => entry?.[1] != null
        )),
      }));

      if (first) setFirstWorks(first);
      else if (pageNum === 0 && !primerasArriba()) setFirstWorks([]);
      // The order changes as works arrive and get likes: one may come again on the next page.
      setWorks(prev => replace ? fetched : [...prev, ...fetched.filter(w => !prev.some(p => p.id === w.id))]);
      setHasMore(fetched.length === limit);
      if (!silently) setPage(pageNum);

      // The feed is the render-critical request. Hydrate user-specific
      // interactions independently so a delayed likes/saves query cannot leave
      // a valid public Gallery blank or trigger a feed refresh.
      const withFirst = first ? [...fetched, ...first.filter(w => !fetched.some(f => f.id === w.id))] : fetched;
      if (requestUserId && withFirst.length > 0) {
        const workIds = withFirst.map(w => w.id);
        const likeCounts = Object.fromEntries(
          withFirst.map(work => [work.id, Number(work.like_count) || 0])
        );
        void loadUserInteractions(workIds, requestUserId, likeCounts);
      }
    } catch (err) {
      if (requestSequence === requestSequenceRef.current && requestUserId === activeUserIdRef.current) {
        console.error('[Gallery] Feed request failed:', err);
        if (!silently) setLoadError(true);
      }
    } finally {
      if (requestSequence === requestSequenceRef.current && requestUserId === activeUserIdRef.current) {
        setLoadingInitial(false);
        setLoadingMore(false);
        setTimeout(() => setShowItems(true), 100);
      }
    }
  }, [user?.id, loadUserInteractions]);

  useEffect(() => { fetchWorks(0, true); }, [fetchWorks]);

  // Back in view straight away, as it was left; anything new arrives by itself.
  useEffect(() => {
    if (shown && wasAway) void fetchWorks(0, true, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  useLayoutEffect(() => {
    if (shown && wasAway) returnToPage(main.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  // Deleted from its own page: it must not reappear for a moment on the way back.
  useEffect(() => {
    const onDeleted = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      setWorks(current => current.filter(work => work.id !== id));
      setFirstWorks(current => current.filter(work => work.id !== id));
      setDeleted(current => new Set(current).add(id));
    };
    document.addEventListener('workDeleted', onDeleted);
    return () => document.removeEventListener('workDeleted', onDeleted);
  }, []);

  // Reload on header MAKWIN click
  useEffect(() => {
    const onReload = () => fetchWorks(0, true);
    document.addEventListener('reloadGallery', onReload as EventListener);
    return () => document.removeEventListener('reloadGallery', onReload as EventListener);
  }, [fetchWorks]);

  // Searching or filtering: the database answers with everything there is.
  const looking = !!(debouncedSearch || workType);
  const found = useFoundWorks(debouncedSearch, workType);
  useEffect(() => {
    if (!user?.id || !found.works.length) return;
    void loadUserInteractions(found.works.map(w => w.id), user.id, Object.fromEntries(found.works.map(w => [w.id, Number(w.like_count) || 0])));
  }, [found.works, user?.id, loadUserInteractions]);

  // ── Infinite scroll ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!loaderRef.current) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      if (looking) found.next();
      // After a failure it waits to be asked: trying by itself would call a struggling server without rest.
      else if (hasMore && !loadingMore && !loadingInitial && !loadError) fetchWorks(page + 1);
    }, { threshold: 0.1 });
    observer.observe(loaderRef.current);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMore, loadingMore, loadingInitial, loadError, page, fetchWorks, looking, found.next]);

  // ── Search debounce ────────────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(t);
  }, [searchTerm]);

  // The first works go first while they are kept at the top; the feed follows without them.
  const ordered = useMemo(() => {
    if (firstWorks.length === 0) return works;
    const pinned = new Set(firstWorks.map(w => w.id));
    return [...firstWorks, ...works.filter(w => !pinned.has(w.id))];
  }, [works, firstWorks]);

  // What is already here answers at once; what the database finds joins it below.
  const filtered = useMemo(() => {
    if (!looking) return ordered;
    const here = ordered.filter(item => matches(item, debouncedSearch, workType));
    const shown = new Set(here.map(w => w.id));
    return [...here, ...found.works.filter(w => !shown.has(w.id) && !deleted.has(w.id))];
  }, [ordered, looking, debouncedSearch, workType, found.works, deleted]);

  // Fade on filter/search change
  useEffect(() => {
    setShowItems(false);
    const t = setTimeout(() => setShowItems(true), 300);
    return () => clearTimeout(t);
  }, [debouncedSearch, workType]);

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const formatDate = (item: any) => {
    const ds = item.releaseDate || item.created_at;
    if (!ds) return '';
    const d = new Date(ds);
    if (isNaN(d.getTime())) return '';
    const dd = pad2(d.getDate()), mm = pad2(d.getMonth() + 1), yy = String(d.getFullYear()).slice(-2);
    return currentLang === 'es' ? `${dd}/${mm}/${yy}` : `${mm}/${dd}/${yy}`;
  };

  return (
    <div className="relative min-h-screen bg-[hsl(var(--background))]">
      <div id="gallery-stars-background" className="absolute inset-0 z-0 stars-background" />
      <div className={`relative z-10 ${beenAway.current ? '' : 'page-enter'}`}>
        <CuentaAtras />
        <Header showSearchCentered />

        <main ref={main} className={`w-full ${beenAway.current ? '' : 'page-enter'}`}>
          <h1 className="sr-only">{currentLang === 'es' ? 'Galería de MAKWIN' : 'MAKWIN gallery'}</h1>
          <div className="px-4 sm:px-8 py-4 sm:py-6">

            {/* Loading skeleton - only show if we don't have cached data */}
            {loadingInitial && ordered.length === 0 && (
              <MasonryGrid
                items={SKELETON_ITEMS}
                columns={GRID_COLUMNS}
                getKey={String}
                renderItem={(i) => (
                  <div className="mb-4 phone:mb-3 w-full">
                    <div className={`rounded-2xl bg-[hsl(var(--muted))] animate-pulse ${i % 3 === 0 ? 'h-56' : i % 3 === 1 ? 'h-40' : 'h-72'}`} />
                    <div className="mt-2 h-3 bg-[hsl(var(--muted))] rounded animate-pulse w-3/4" />
                    <div className="mt-1 h-2 bg-[hsl(var(--muted))] rounded animate-pulse w-1/2" />
                  </div>
                )}
              />
            )}

            {((loadError && ordered.length === 0) || found.failed) && (
              <LoadFailed es={currentLang === 'es'} onRetry={() => { if (loadError) void fetchWorks(0, true); if (found.failed) found.retry(); }} />
            )}

            {/* No results message */}
            {!loadingInitial && !found.searching && !found.failed && filtered.length === 0 && debouncedSearch && (
              <div className="w-full py-16 text-center">
                <p className="text-[hsl(var(--muted-foreground))] text-lg mb-4">
                  {t('search.noResults')} <span className="font-semibold text-[hsl(var(--foreground))]">"{debouncedSearch}"</span>
                </p>
                <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6">
                  {t('search.tryAgain')}
                </p>
                <button
                  onClick={() => navigate({ search: '' }, { replace: true })}
                  className="px-4 py-2 border border-[hsl(var(--border))] rounded-lg text-sm hover:bg-[hsl(var(--muted))] transition-colors"
                >
                  {t('search.clear')}
                </button>
              </div>
            )}

            {!loadingInitial && !loadError && !found.searching && !found.failed && filtered.length === 0 && !debouncedSearch && (
              <EmptyWall
                key={workType}
                title={workType
                  ? (currentLang === 'es' ? 'De esto aún no hay nada colgado' : 'Nothing of this kind is hanging yet')
                  : (currentLang === 'es' ? 'Esta pared espera la primera obra' : 'This wall is waiting for its first work')}
                text={workType
                  ? (currentLang === 'es' ? 'La primera que llegue se quedará con toda la pared.' : 'The first one to arrive gets the whole wall.')
                  : (currentLang === 'es' ? 'Un cuadro, una escultura, un postre, una foto, un poema, una canción. Puede ser la tuya.' : 'A painting, a sculpture, a cake, a photo, a poem, a song. It could be yours.')}
              >
                <div className="flex flex-wrap justify-center gap-x-3">
                  <Link to="/subir-obra" className="glass-button glass-button--primary">{currentLang === 'es' ? 'Colgar mi obra' : 'Hang my work'}</Link>
                  {workType && (
                    <button
                      onClick={() => {
                        const params = new URLSearchParams(location.search);
                        params.delete('tipo');
                        navigate({ search: params.toString() }, { replace: true });
                      }}
                      className="glass-button"
                    >
                      {currentLang === 'es' ? 'Ver todo' : 'See everything'}
                    </button>
                  )}
                </div>
              </EmptyWall>
            )}

            {/* Natural-height masonry columns keep each artwork's original ratio. */}
            {filtered.length > 0 && (
              <MasonryGrid
                items={filtered}
                columns={GRID_COLUMNS}
                getKey={(item: any) => item.id}
                renderItem={(item: any, index) => (
                  <div className={`mb-4 phone:mb-3 w-full transition-opacity duration-300 ${showItems ? 'opacity-100' : 'opacity-0'}`}>
                    <WorkCard work={item as Work} priorityImage={index < 3} imageDimensions={imageDimensions[item.id]} />
                  </div>
                )}
              />
            )}

            {/* The next page did not arrive: said here, where whoever is scrolling is looking. */}
            {loadError && ordered.length > 0 && !looking && (
              <LoadFailed es={currentLang === 'es'} onRetry={() => void fetchWorks(works.length ? page + 1 : 0, !works.length)} />
            )}

            {/* Infinite scroll trigger */}
            <div ref={loaderRef} className="h-8 flex items-center justify-center">
              {(loadingMore || found.searching || found.loadingMore) && (
                <div className="w-5 h-5 border-2 border-[hsl(var(--muted-foreground))] border-t-[hsl(var(--foreground))] rounded-full animate-spin" />
              )}
            </div>

          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
