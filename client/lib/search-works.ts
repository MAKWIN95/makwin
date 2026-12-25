import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, type Work } from '@/lib/supabase';

// The search and the filter of the wall ask the database, so they find everything there is and
// not only what this screen had already loaded (until v1.1.53 a search for something old pulled
// the whole wall down, page by page, to look through it).

const PAGE = 40;
const MAX_ARTISTS = 60;
/** Everything a card needs, and nothing else: no lyrics, no whole profile. */
export const CARD_FIELDS = 'id,user_id,title,description,work_type,file_url,cover_url,hashtags,is_for_sale,price,status,like_count,view_count,language,created_at,updated_at,profiles!user_id(id,username,display_name,avatar_url,is_banned)';

/** «Óleo» and «oleo» are the same word to whoever searches. */
export const fold = (text: string | null | undefined) => (text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** The words as the database looks for them: any letter where there may be an accent, and nothing that means something else to it. */
export function patternFor(term: string): string {
  return fold(term).replace(/[%*_"\\(),]/g, ' ').trim().replace(/\s+/g, ' ').replace(/[aeioun]/g, '_');
}

export function matches(work: Pick<Work, 'title' | 'hashtags' | 'work_type'> & { profiles?: { username: string; display_name: string | null } | null }, term: string, type: string): boolean {
  if (type && work.work_type !== type) return false;
  const wanted = fold(term).trim();
  if (!wanted) return true;
  return [work.title, work.profiles?.display_name, work.profiles?.username, ...(work.hashtags ?? [])].some((text) => fold(text).includes(wanted));
}

/** A work as the wall shows it, from a row with only the fields of a card. */
export function asCard(row: any): Work {
  return {
    lyrics: null, policy_flags: [], ...row,
    hashtags: row.hashtags ?? [],
    profiles: { bio: null, website: null, instagram_url: null, tiktok_url: null, is_verified: false, language_preference: 'es', created_at: '', last_name_change: null, last_username_change: null, ...row.profiles },
    liked_by_me: false,
    saved_by_me: false,
  } as Work;
}

async function ask(term: string, type: string, page: number): Promise<{ works: Work[]; more: boolean }> {
  let query = supabase.from('works').select(CARD_FIELDS).eq('status', 'published');
  if (type) query = query.eq('work_type', type);
  const pattern = patternFor(term);
  if (term && !pattern) return { works: [], more: false };
  if (pattern) {
    const { data: artists, error } = await supabase.from('profiles').select('id').eq('is_banned', false)
      .or(`username.ilike."%${pattern}%",display_name.ilike."%${pattern}%"`).limit(MAX_ARTISTS);
    if (error) throw error;
    const tag = term.replace(/[{}"\\,()]/g, '').trim();
    query = query.or([
      `title.ilike."%${pattern}%"`,
      // A tag has to be the whole word: the database cannot look inside a list of them.
      ...(tag ? [...new Set([tag, tag.toLowerCase()])].map((t) => `hashtags.cs.{"${t}"}`) : []),
      ...(artists?.length ? [`user_id.in.(${artists.map((a) => a.id).join(',')})`] : []),
    ].join(','));
  }
  const { data, error } = await query.order('created_at', { ascending: false }).order('id').range(page * PAGE, (page + 1) * PAGE - 1);
  if (error) throw error;
  const rows = (data ?? []) as any[];
  return { works: rows.filter((row) => row.profiles && !row.profiles.is_banned).map(asCard).filter((work) => matches(work as any, term, type)), more: rows.length === PAGE };
}

export interface FoundWorks {
  works: Work[];
  /** The first answer for these words has not arrived yet. */
  searching: boolean;
  loadingMore: boolean;
  more: boolean;
  failed: boolean;
  next: () => void;
  retry: () => void;
}

/** What the database has for these words and this kind; nothing at all while neither is used. */
export function useFoundWorks(term: string, type: string): FoundWorks {
  const active = !!(term || type);
  const key = `${type}|${term}`;
  const [state, setState] = useState({ key: '', works: [] as Work[], page: 0, more: false, failed: false });
  const [loadingMore, setLoadingMore] = useState(false);
  const [tries, setTries] = useState(0);
  const latest = useRef(key);
  latest.current = key;

  useEffect(() => {
    if (!active) return;
    let gone = false;
    setLoadingMore(false);
    setState((now) => (now.key === key && now.failed ? { ...now, key: '', failed: false } : now));
    ask(term, type, 0)
      .then(({ works, more }) => { if (!gone) setState({ key, works, page: 0, more, failed: false }); })
      .catch((error) => { console.error('[search] Failed:', error); if (!gone) setState({ key, works: [], page: 0, more: false, failed: true }); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tries]);

  const next = useCallback(() => {
    if (!active || loadingMore || state.key !== key || !state.more) return;
    setLoadingMore(true);
    ask(term, type, state.page + 1)
      .then(({ works, more }) => {
        if (latest.current !== key) return;
        setState((now) => ({ ...now, page: now.page + 1, more, works: [...now.works, ...works.filter((w) => !now.works.some((n) => n.id === w.id))] }));
      })
      .catch((error) => { console.error('[search] More failed:', error); if (latest.current === key) setState((now) => ({ ...now, more: false })); })
      .finally(() => { if (latest.current === key) setLoadingMore(false); });
  }, [active, key, loadingMore, state, term, type]);

  const mine = active && state.key === key;
  return {
    works: mine ? state.works : [],
    searching: active && !mine,
    loadingMore,
    more: mine && state.more,
    failed: mine && state.failed,
    next,
    retry: () => setTries((n) => n + 1),
  };
}
