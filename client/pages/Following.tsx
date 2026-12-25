import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase, Work } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ArtistWall, { byArtist } from '@/components/ArtistWall';
import MasonryGrid, { type MasonryColumns } from '@/components/MasonryGrid';
import { Loader2, Heart, Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useWorks } from '@/lib/WorksContext';
import { useStarsBackground } from '@/hooks/use-stars-background';
import EmptyWall from '@/components/EmptyWall';
import LoadFailed from '@/components/LoadFailed';
import GuestActions from '@/components/GuestActions';
import AppHead from '@/components/AppHead';
import { Link, useNavigate } from 'react-router-dom';

const PAGE_SIZE = 40;

// Artist by artist (v1.1.50): one under another, in two columns on a computer.
const ARTIST_COLUMNS: MasonryColumns = { base: 1, lg: 2 };

export default function Following() {
  const { guest } = useRequireAuth({ guests: true });
  const { user } = useAuth();
  const worksContext = useWorks();
  const { language: currentLang, t } = useI18n();
  const [works, setWorks] = useState<Work[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showItems, setShowItems] = useState(false);
  const [failed, setFailed] = useState(false);
  const loaderRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  // Each page of the feed is grouped on its own: what is already on screen never moves.
  const groups = useMemo(() => {
    const pages = Array.from({ length: Math.ceil(works.length / PAGE_SIZE) }, (_, i) => works.slice(i * PAGE_SIZE, (i + 1) * PAGE_SIZE));
    return pages.flatMap((list, i) => byArtist(list, i));
  }, [works]);

  useStarsBackground('following-stars-background');

  // Fetch works from followed authors
  const fetchFollowingFeed = useCallback(async (pageNum: number, replace = false) => {
    if (!user) return;

    setFailed(false);
    if (pageNum === 0) setLoading(true);
    else setLoadingMore(true);

    try {
      // Get list of users being followed
      const { data: following, error: followingError } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', user.id);
      if (followingError) throw followingError;

      if (!following || following.length === 0) {
        setWorks([]);
        setHasMore(false);
        setLoading(false);
        setLoadingMore(false);
        setShowItems(true);
        return;
      }

      const followingIds = following.map((f: any) => f.following_id);

      // Fetch works from followed users
      const { data, error } = await supabase
        .from('works')
        .select(`
          id,
          user_id,
          title,
          description,
          work_type,
          file_url,
          cover_url,
          lyrics,
          hashtags,
          is_for_sale,
          price,
          status,
          like_count,
          view_count,
          language,
          created_at,
          updated_at,
          profiles!user_id(id, username, display_name, bio, avatar_url, website, instagram_url, tiktok_url, is_verified, is_banned)
        `)
        .in('user_id', followingIds)
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .range(pageNum * PAGE_SIZE, (pageNum + 1) * PAGE_SIZE - 1);

      if (error) throw error;

      const workIds = (data ?? []).map((w: any) => w.id);

      // Transform data
      const fetched = (data ?? []).map((work: any) => ({
        ...work,
        profiles: work.profiles,
        liked_by_me: false,
        saved_by_me: false,
      })) as Work[];
      await worksContext.loadUserInteractions(
        workIds,
        user.id,
        Object.fromEntries(fetched.map(work => [work.id, Number(work.like_count) || 0]))
      );
      // A work uploaded meanwhile pushes the rest along: one may come again on the next page.
      setWorks(prev => replace ? fetched : [...prev, ...fetched.filter(w => !prev.some(p => p.id === w.id))]);
      setHasMore(fetched.length === PAGE_SIZE);
      setPage(pageNum);
    } catch (err) {
      console.error('[Following] fetch error:', err);
      setFailed(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setTimeout(() => setShowItems(true), 100);
    }
  }, [user]);

  useEffect(() => {
    fetchFollowingFeed(0, true);
  }, [fetchFollowingFeed]);

  // Infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore && !failed) {
          fetchFollowingFeed(page + 1, false);
        }
      },
      { threshold: 0.1 }
    );

    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [page, hasMore, loading, loadingMore, failed, fetchFollowingFeed]);

  return (
    <div className="min-h-screen bg-[hsl(var(--background))]">
      <div id="following-stars-background" className="fixed inset-0 pointer-events-none z-0 stars-background" />

      <div className="contents phone:hidden"><Header showSearchCentered breadcrumb={currentLang === 'es' ? 'Siguiendo' : 'Following'} /></div>

      <main className="app-page relative z-10 max-w-6xl mx-auto px-4 sm:px-8 pb-10 page-enter">
        <AppHead title={currentLang === 'es' ? 'Siguiendo' : 'Following'}>
          <button
            type="button"
            className="ios-press phone-only"
            aria-label={currentLang === 'es' ? 'Buscar obras y artistas' : 'Search works and artists'}
            onClick={() => {
              navigate('/');
              setTimeout(() => document.getElementById('site-search-input')?.focus(), 350);
            }}
          >
            <Search />
          </button>
        </AppHead>

        {guest && (
          <EmptyWall
            title={currentLang === 'es' ? 'Aquí colgarán tus artistas' : 'Your artists will hang here'}
            text={currentLang === 'es' ? 'Cuando sigas a alguien, sus obras nuevas aparecerán en esta pared. Para seguir a artistas necesitas una cuenta.' : 'When you follow someone, their new works show up on this wall. You need an account to follow artists.'}
          >
            <GuestActions explore />
          </EmptyWall>
        )}

        {!guest && loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[hsl(var(--muted-foreground))]" />
          </div>
        )}

        {!loading && !failed && works.length === 0 && (
          <div className="page-empty">
            <Heart className="w-10 h-10 text-[hsl(var(--muted-foreground))] mx-auto mb-3" />
            <p className="text-[hsl(var(--muted-foreground))] text-sm mb-4">
              {currentLang === 'es' ? 'Aquí saldrán las obras de los artistas que sigas. Encuentra a uno que te guste y síguelo.' : 'Works by the artists you follow will show up here. Find one you like and follow them.'}
            </p>
            <Link to="/" className="tap-area text-sm text-[hsl(var(--foreground))] underline underline-offset-2">
              {currentLang === 'es' ? 'Descubrir artistas →' : 'Discover artists →'}
            </Link>
          </div>
        )}

        {showItems && works.length > 0 && (
          <MasonryGrid
            items={groups}
            columns={ARTIST_COLUMNS}
            gap="2.5rem"
            getKey={(group) => group.key}
            renderItem={(group, index) => <ArtistWall works={group.works} index={index} />}
          />
        )}

        {loadingMore && (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-[hsl(var(--muted-foreground))]" />
          </div>
        )}

        {!guest && failed && (
          <LoadFailed es={currentLang === 'es'} onRetry={() => void fetchFollowingFeed(works.length ? page + 1 : 0, !works.length)} />
        )}

        <div ref={loaderRef} className="h-4" />
      </main>

      <Footer />
    </div>
  );
}
