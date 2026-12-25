import { supabase, Profile, Work } from '@/lib/supabase';

// A profile page opens at once (v1.1.40). What was last seen of each profile stays in memory,
// so going back to it shows it straight away while a fresh copy arrives behind. Your own
// profile is fetched quietly in the background a moment after the app starts, so the first
// tap on "Mi perfil" in the bar finds it ready. Everything is asked for in one go when
// possible: before, three questions went one after another and the page waited 2–3 s.

export type ProfileSnapshot = {
  profile: Profile;
  works: Work[];
  followers: number;
  following: number;
};

const cache = new Map<string, ProfileSnapshot>();
const inFlight = new Map<string, Promise<ProfileSnapshot | null>>();
const MAX_KEPT = 40;

const keyFor = (username: string, viewerId?: string | null) => `${viewerId ?? ''}|${username}`;

export function cachedProfile(username: string | undefined, viewerId?: string | null): ProfileSnapshot | null {
  if (!username) return null;
  return cache.get(keyFor(username, viewerId)) ?? null;
}

export function rememberProfile(username: string, viewerId: string | null | undefined, snapshot: ProfileSnapshot) {
  const key = keyFor(username, viewerId);
  cache.delete(key);
  cache.set(key, snapshot);
  while (cache.size > MAX_KEPT) cache.delete(cache.keys().next().value as string);
}

function withAuthor(works: Work[], p: Profile): Work[] {
  const author = {
    id: p.id,
    username: p.username,
    display_name: p.display_name,
    avatar_url: p.avatar_url,
    bio: p.bio,
    website: p.website,
    instagram_url: p.instagram_url,
    tiktok_url: p.tiktok_url,
    is_verified: p.is_verified,
    is_banned: p.is_banned,
    language_preference: p.language_preference,
    created_at: p.created_at,
    last_name_change: p.last_name_change,
    last_username_change: p.last_username_change,
  };
  return works.map((work) => ({ ...work, profiles: author })) as Work[];
}

function worksOf(profileId: string, own: boolean) {
  return supabase
    .from('works')
    .select('*')
    .eq('user_id', profileId)
    // Your own works can be seen and changed while they wait for review.
    .in('status', own ? ['published', 'removed_policy'] : ['published'])
    .order('created_at', { ascending: false });
}

const countFollowers = (id: string) => supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', id);
const countFollowing = (id: string) => supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', id);

/**
 * Fetches a profile with its works and follow counts. With `ownId` (your own profile, whose id
 * is already known) the four questions go out together; otherwise the profile comes first and
 * the other three together. Null when there is no such profile.
 */
export function fetchProfile(username: string, viewerId?: string | null, ownId?: string | null): Promise<ProfileSnapshot | null> {
  const key = keyFor(username, viewerId);
  const running = inFlight.get(key);
  if (running) return running;
  const job = (async () => {
    const profileQuery = supabase.from('profiles').select('*').eq('username', username).maybeSingle();
    let profile: Profile | null;
    let worksRes, fwr, fwg;
    if (ownId && ownId === viewerId) {
      const [p, w, a, b] = await Promise.all([profileQuery, worksOf(ownId, true), countFollowers(ownId), countFollowing(ownId)]);
      if (p.error) throw p.error;
      profile = (p.data as Profile | null) ?? null;
      // The name in the address was not yours after all: ask again the normal way.
      if (profile && profile.id !== ownId) {
        [worksRes, fwr, fwg] = await Promise.all([worksOf(profile.id, profile.id === viewerId), countFollowers(profile.id), countFollowing(profile.id)]);
      } else {
        [worksRes, fwr, fwg] = [w, a, b];
      }
    } else {
      const p = await profileQuery;
      if (p.error) throw p.error;
      profile = (p.data as Profile | null) ?? null;
      if (!profile) return null;
      [worksRes, fwr, fwg] = await Promise.all([worksOf(profile.id, profile.id === viewerId), countFollowers(profile.id), countFollowing(profile.id)]);
    }
    if (!profile) return null;
    // «I could not ask» is not «there is nothing»: an artist with works must never look empty.
    if (worksRes.error) throw worksRes.error;
    const snapshot: ProfileSnapshot = {
      profile,
      works: withAuthor((worksRes.data ?? []) as Work[], profile),
      followers: fwr.count ?? 0,
      following: fwg.count ?? 0,
    };
    rememberProfile(username, viewerId, snapshot);
    return snapshot;
  })();
  inFlight.set(key, job);
  void job.finally(() => inFlight.delete(key)).catch(() => {});
  return job;
}

/** Fetches your own profile quietly, when the phone has a free moment. */
export function prefetchOwnProfile(username: string, userId: string) {
  if (cachedProfile(username, userId) || inFlight.has(keyFor(username, userId))) return () => {};
  const run = () => { void fetchProfile(username, userId, userId).catch(() => {}); };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(run, { timeout: 4000 });
    return () => w.cancelIdleCallback?.(id);
  }
  const t = window.setTimeout(run, 1500);
  return () => window.clearTimeout(t);
}
