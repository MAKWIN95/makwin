import { initialOf } from '@/lib/utils';
import { useCallback, useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase, Profile, Work } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { useFollow } from '@/lib/FollowContext';
import { useI18n } from '@/lib/i18n';
import { usePageTitle } from '@/lib/page-title';
import { getAuthErrorMessage } from '@/lib/authErrors';
import { isValidUsername, normalizeUsername, USERNAME_MAX_LENGTH } from '@shared/username';
import { onlyChanged } from '@/lib/only-changed';
import { toast } from 'sonner';
import { useStarsBackground } from '@/hooks/use-stars-background';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WorkCard from '@/components/WorkCard';
import AuthModal from '@/components/AuthModal';
import EmptyWall from '@/components/EmptyWall';
import LoadFailed from '@/components/LoadFailed';
import MasonryGrid, { type MasonryColumns } from '@/components/MasonryGrid';
import WorkChips, { type WorksChoice } from '@/components/WorkChips';
import ProfileGlow, { type ProfileGlowHandle } from '@/components/ProfileGlow';
import CanvasStage, { stagePicture, worksForStage } from '@/components/CanvasStage';
import GlassSheet from '@/components/GlassSheet';
import Reveal from '@/components/Reveal';
import { useBareTop } from '@/components/AppHead';
import { useTheme } from '@/hooks/use-theme';
import { shareLink } from '@/lib/shareWork';
import type { TranslationKey } from '@/lib/i18n/translations';
import FollowersModal from '@/components/FollowersModal';
import { ArrowLeft, Bookmark, Briefcase, Camera, ExternalLink, Loader2, Menu, Moon, Pencil, Settings, Share, Sun } from 'lucide-react';
import { loadPortfolio } from '@/lib/portfolio';
import { CACHE_FOR_A_YEAR } from '@/lib/small-photo';
import AvatarCropModal from '@/components/AvatarCropModal';
import { cachedProfile, fetchProfile, rememberProfile, type ProfileSnapshot } from '@/lib/profile-cache';

const TAKEN_DOWN = 'retiradas';
const KINDS: [string, TranslationKey][] = [
  ['pintura', 'filter.painting'],
  ['fotografia', 'filter.photography'],
  ['poema', 'filter.poem'],
  ['cancion', 'filter.song'],
  ['video', 'filter.video'],
];

const GRID_COLUMNS: MasonryColumns = { base: 2, sm: 3, lg: 4, xl: 5, '2xl': 6 };
// Only the 512 px square cut from it is uploaded, so a big phone photo is fine.
const MAX_AVATAR_MB = 20;
const BIO_MAX = 500;
const NAME_MAX = 60;

// Links typed by people must only ever open as web pages.
const safeExternalUrl = (value?: string | null): string | null => {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
};

const CHECK_POLL_MS = 2500;
const CHECK_GIVEN_UP_MS = 3 * 60 * 1000;

export default function UserProfile() {
  // Written by hand or copied from elsewhere: /u/Marta and /u/@marta are @marta too.
  const username = useParams<{ username: string }>().username?.trim().replace(/^@/, '').toLowerCase();
  const { user, profile: myProfile, updateProfile, refreshProfile, patchProfile } = useAuth();
  const { isFollowing: isFollowingUser, setFollowing } = useFollow();
  const { language, t } = useI18n();
  
  // Initialize stars background animation
  useStarsBackground('profile-stars-background');
  const navigate = useNavigate();
  const es = language === 'es';

  // Seen before (or fetched ahead in the background): on screen from the very first frame.
  const [kept] = useState(() => cachedProfile(username, user?.id));
  const [profile, setProfile] = useState<Profile | null>(kept?.profile ?? null);
  const [works, setWorks] = useState<Work[]>(kept?.works ?? []);
  const [loading, setLoading] = useState(!kept);
  const [failed, setFailed] = useState(false);
  usePageTitle(profile?.username ? (profile.display_name ? `${profile.display_name} (@${profile.username})` : `@${profile.username}`) : null);
  // In the address, so coming back from a work finds the same view.
  const [searchParams, setSearchParams] = useSearchParams();
  const wanted = searchParams.get('ver') ?? '';
  const [followerCount, setFollowerCount] = useState(kept?.followers ?? 0);
  const [followingCount, setFollowingCount] = useState(kept?.following ?? 0);
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(false);
  editingRef.current = editing;
  // What the form had when it opened: only what was changed in it is saved.
  const startedFrom = useRef<typeof editForm | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bioOpen, setBioOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  useBareTop();
  // The light behind the canvases is the colour of the one in front. Told directly, so sliding never redraws the page.
  const glow = useRef<ProfileGlowHandle>(null);
  const [editForm, setEditForm] = useState({ username: '', display_name: '', bio: '', website: '', instagram_url: '', tiktok_url: '' });
  const [editError, setEditError] = useState('');
  const [askAccount, setAskAccount] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [showFollowersModal, setShowFollowersModal] = useState<'followers' | 'following' | null>(null);
  // Whether there is a portfolio to open from here: public ones for everyone, your own always.
  const [hasPortfolio, setHasPortfolio] = useState<boolean | null>(null);

  const isOwnProfile = !!profile && myProfile?.id === profile.id;
  const isFollowing = !!profile && isFollowingUser(profile.id);
  const websiteUrl = safeExternalUrl(profile?.website);
  const instagramUrl = safeExternalUrl(profile?.instagram_url);
  const tiktokUrl = safeExternalUrl(profile?.tiktok_url);

  // Validate URLs don't contain banned content
  const validateURL = (url: string): boolean => {
    if (!url) return true;
    // «gore» on its own, not inside a surname such as Goretti or Gregorena.
    return !/porn|\+18|18\+|nsfw|(^|[^a-z])(gore|xxx|adult)([^a-z]|$)/i.test(url);
  };

  const setView = (value: string) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set('ver', value);
      else next.delete('ver');
      return next;
    }, { replace: true, preventScrollReset: true });
  };

  // What was taken down does not live with the rest: it has its own place at the end.
  const isTakenDown = (work: Work) => work.status === 'removed_policy' && !work.policy_flags?.includes('pending_review');
  const standing = useMemo(() => works.filter((work) => !isTakenDown(work)), [works]);
  const takenDown = useMemo(() => (isOwnProfile ? works.filter(isTakenDown) : []), [works, isOwnProfile]);
  const choices = useMemo<WorksChoice[]>(() => {
    const list: WorksChoice[] = [{ value: '', label: es ? 'Todas' : 'All', count: standing.length }];
    KINDS.forEach(([kind, label]) => {
      const count = standing.filter((work) => work.work_type === kind).length;
      if (count) list.push({ value: kind, label: t(label), count });
    });
    if (takenDown.length) list.push({ value: TAKEN_DOWN, label: es ? 'Retiradas' : 'Taken down', count: takenDown.length });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standing, takenDown, es]);
  const shown = choices.some((choice) => choice.value === wanted) ? wanted : '';
  const visible = shown === TAKEN_DOWN ? takenDown : shown ? standing.filter((work) => work.work_type === shown) : standing;
  const standingCount = standing.length;
  const onStage = useMemo(() => worksForStage(standing).length > 0, [standing]);
  const onFront = useCallback((work: Work) => {
    const picture = stagePicture(work);
    if (picture) glow.current?.show(picture);
  }, []);
  useEffect(() => { if (!onStage) glow.current?.show(null); }, [onStage]);

  useEffect(() => {
    if (!username) return;
    loadProfile();
  }, [username, user?.id]);

  useEffect(() => { setBioOpen(false); }, [username]);

  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    setHasPortfolio(null);
    loadPortfolio(username)
      .then((record) => { if (!cancelled) setHasPortfolio(!!record && (record.mine || record.visibility === 'public')); })
      .catch(() => { if (!cancelled) setHasPortfolio(false); });
    return () => { cancelled = true; };
  }, [username, user?.id]);

  // Refreshing after an edit keeps the page on screen instead of flashing a spinner.
  // A work being checked comes back on its own, with no need to reload the page.
  useEffect(() => {
    const beingChecked = works.some((work) => work.policy_flags?.includes('checking') && Date.now() - Date.parse(work.updated_at) < CHECK_GIVEN_UP_MS);
    if (!beingChecked) return;
    const timer = setTimeout(() => loadProfile(true), CHECK_POLL_MS);
    return () => clearTimeout(timer);
  }, [works]);

  // Who is looking is only known a moment after loading, so this runs twice: the
  // first answer must not replace the second, or your own held works would vanish.
  // Whatever is already on screen (or kept from the last visit) stays while it refreshes.
  const latestLoad = useRef(0);
  const shownFor = useRef<string | null>(null);
  const showSnapshot = (snap: ProfileSnapshot) => {
    setProfile(snap.profile);
    // Never under the fingers of whoever is writing in it.
    if (!editingRef.current) setEditForm(startedFrom.current = {
      username: snap.profile.username ?? '',
      display_name: snap.profile.display_name ?? '',
      bio: snap.profile.bio ?? '',
      website: snap.profile.website ?? '',
      instagram_url: snap.profile.instagram_url ?? '',
      tiktok_url: snap.profile.tiktok_url ?? ''
    });
    setWorks(snap.works);
    setFollowerCount(snap.followers);
    setFollowingCount(snap.following);
    setFailed(false);
    setLoading(false);
  };
  const loadProfile = async (silent = false) => {
    if (!username) return;
    const load = ++latestLoad.current;
    const kept = cachedProfile(username, user?.id);
    const alreadyShown = shownFor.current === username;
    if (kept) showSnapshot(kept);
    else if (!silent && !alreadyShown) setLoading(true);
    shownFor.current = username;

    const own = myProfile && user && myProfile.id === user.id && myProfile.username === username ? user.id : null;
    let snap: ProfileSnapshot | null = null;
    try {
      snap = await fetchProfile(username, user?.id, own);
    } catch (error) {
      console.error('[UserProfile] Could not load:', error);
      if (load === latestLoad.current) { setFailed(true); setLoading(false); }
      return;
    }
    if (load !== latestLoad.current) return;
    if (!snap) { setProfile(null); setFailed(false); setLoading(false); return; }
    showSnapshot(snap);
  };

  // What is on screen is kept for the next visit, follows and edits included.
  useEffect(() => {
    if (!username || !profile || profile.username !== username) return;
    rememberProfile(username, user?.id, { profile, works, followers: followerCount, following: followingCount });
  }, [profile, works, followerCount, followingCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFollow = async () => {
    if (!profile) return;
    if (!user) { setAskAccount(true); return; }
    const next = !isFollowing;
    try {
      await setFollowing(profile.id, next);
      setFollowerCount(c => Math.max(c + (next ? 1 : -1), 0));
    } catch {
      toast.error(es ? 'No se pudo actualizar. Inténtalo de nuevo.' : 'Could not update. Please try again.');
    }
  };

  const handleSaveEdit = async (close: () => void) => {
    setSaving(true);
    setEditError('');

    const newUsernameValue = normalizeUsername(editForm.username);
    if (!isValidUsername(newUsernameValue)) {
      setEditError(getAuthErrorMessage('invalid_username', language));
      setSaving(false);
      return;
    }

    if (!editForm.display_name.trim()) {
      setEditError(es ? 'Escribe tu nombre visible.' : 'Please enter your display name.');
      setSaving(false);
      return;
    }

    const links = [editForm.website, editForm.instagram_url, editForm.tiktok_url];
    if (links.some(link => link.trim() && !safeExternalUrl(link))) {
      setEditError(es ? 'Revisa los enlaces: alguno no es una dirección web válida.' : 'Please check the links: one of them is not a valid web address.');
      setSaving(false);
      return;
    }

    // Validate URLs don't contain banned content
    if (!validateURL(editForm.website) || !validateURL(editForm.instagram_url) || !validateURL(editForm.tiktok_url)) {
      setEditError(es 
        ? 'Una o más URLs contienen contenido no permitido'
        : 'One or more URLs contain restricted content');
      setSaving(false);
      return;
    }

    // Check change limits
    if (profile?.display_name !== editForm.display_name && profile?.last_name_change) {
      const lastChange = new Date(profile.last_name_change);
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      if (lastChange > twoDaysAgo) {
        const daysRemaining = Math.ceil((lastChange.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) + 2;
        setEditError(es 
          ? `Puedes cambiar tu nombre nuevamente en ${daysRemaining} día(s)`
          : `You can change your name again in ${daysRemaining} day(s)`);
        setSaving(false);
        return;
      }
    }

    if (profile?.username !== editForm.username && profile?.last_username_change) {
      const lastChange = new Date(profile.last_username_change);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      if (lastChange > thirtyDaysAgo) {
        const daysRemaining = Math.ceil((lastChange.getTime() - Date.now() + 30 * 24 * 60 * 60 * 1000) / (1000 * 60 * 60 * 24));
        setEditError(es 
          ? `Puedes cambiar tu nombre de usuario en ${daysRemaining} día(s)`
          : `You can change your username in ${daysRemaining} day(s)`);
        setSaving(false);
        return;
      }
    }

    // Store old username to detect changes
    const oldUsername = profile?.username;
    const newUsername = newUsernameValue;

    const { error } = await updateProfile(onlyChanged(startedFrom.current, { ...editForm, username: newUsername, display_name: editForm.display_name.trim() }));
    setSaving(false);
    if (error) { setEditError(getAuthErrorMessage(error, language)); return; }
    await refreshProfile();
    close();
    toast.success(es ? 'Perfil actualizado' : 'Profile updated');

    // If username changed, redirect to new profile URL
    if (oldUsername !== newUsername) {
      navigate(`/u/${newUsername}`, { replace: true });
      return;
    }

    loadProfile(true);
  };

  const acceptAvatar = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'gif' || file.type === 'image/gif') {
      toast.error(es ? 'Los GIFs no están permitidos en el avatar. Solo PNG, JPG o WebP.' : 'GIFs are not allowed. Only PNG, JPG, or WebP.');
      return false;
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      toast.error(es ? `La imagen no puede superar ${MAX_AVATAR_MB} MB.` : `The image cannot exceed ${MAX_AVATAR_MB} MB.`);
      return false;
    }
    return true;
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && user && acceptAvatar(file)) setAvatarFile(file);
  };

  // The new face shows at once, here and in the bar, while it goes up behind.
  // Only the photo changes, so nothing else of the profile is fetched again.
  const saveAvatar = async (photo: Blob) => {
    if (!user) return;
    const previous = profile?.avatar_url ?? null;
    const local = URL.createObjectURL(photo);
    const show = (avatar_url: string | null) => {
      setProfile((current) => (current ? { ...current, avatar_url } : current));
      patchProfile({ avatar_url });
    };
    show(local);
    setAvatarUploading(true);

    const path = `${user.id}/avatar.jpg`;
    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, photo, {
      upsert: true,
      cacheControl: CACHE_FOR_A_YEAR,
      contentType: 'image/jpeg',
    });
    if (uploadError) {
      console.error('[Avatar] Upload failed:', uploadError);
      show(previous);
      URL.revokeObjectURL(local);
      setAvatarUploading(false);
      toast.error(es ? 'No se pudo subir la imagen. Inténtalo de nuevo.' : 'The image could not be uploaded. Please try again.');
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
    const saved = `${publicUrl}?t=${Date.now()}`;
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ avatar_url: saved, updated_at: new Date().toISOString() })
      .eq('id', user.id);
    if (profileError) {
      show(previous);
      URL.revokeObjectURL(local);
      setAvatarUploading(false);
      toast.error(getAuthErrorMessage(profileError.message, language));
      return;
    }

    // The saved copy takes over only once it is in the browser, so the picture never blinks.
    const ready = new Image();
    ready.onload = ready.onerror = () => {
      show(saved);
      setTimeout(() => URL.revokeObjectURL(local), 1000);
    };
    ready.src = saved;
    setAvatarUploading(false);
    toast.success(es ? 'Foto actualizada' : 'Photo updated');
  };

  // The bar and the sky stay where they are while the profile arrives: only what is below it waits.
  if (loading) return (
    <div className="min-h-screen bg-[hsl(var(--background))] relative">
      <div id="profile-stars-background" className="stars-background" />
      <div className="relative z-10">
      <div className="contents phone:hidden"><Header showSearchCentered hideSearch /></div>
      <main key="waiting" className="min-h-[60vh] flex items-center justify-center">
        <span className="profile-wait"><Loader2 className="w-8 h-8 animate-spin text-[hsl(var(--muted-foreground))]" /></span>
      </main>
      </div>
    </div>
  );

  if (!profile) return (
    <div className="min-h-screen bg-[hsl(var(--background))] flex flex-col">
      <Header hideSearch />
      <div className="flex-1 flex items-center justify-center text-center px-4">
        <div>
          {failed
            ? <LoadFailed es={es} what={es ? 'Este perfil no ha llegado. Suele ser la conexión.' : 'This profile did not arrive. It is usually the connection.'} onRetry={() => { setLoading(true); void loadProfile(); }} />
            : <p className="text-[hsl(var(--foreground))] mb-4">{es ? 'Usuario no encontrado' : 'User not found'}</p>}
          <Link to="/galeria" className="tap-area text-sm underline text-[hsl(var(--muted-foreground))]">← {es ? 'Volver a la galería' : 'Back to the gallery'}</Link>
        </div>
      </div>
      <Footer />
    </div>
  );

  const name = profile.display_name || profile.username;
  const goBack = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate('/', { replace: true });
  };
  const face = profile.avatar_url
    ? <img src={profile.avatar_url} referrerPolicy="no-referrer" alt={name} />
    : <span>{initialOf(name)}</span>;

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] relative overflow-x-clip">
      <div id="profile-stars-background" className="stars-background" />
      <ProfileGlow ref={glow} />
      <div className="relative z-10">
      <div className="contents phone:hidden"><Header showSearchCentered hideSearch /></div>

      <main key="profile" className="profile-page px-4 sm:px-8 pb-10 page-enter">

        {/* The top of a profile (v1.1.50): the works as canvases right away, then one line with who it is. */}
        <div className="profile-corner profile-corner--left">
          {!isOwnProfile && (
            <button type="button" onClick={goBack} aria-label={es ? 'Atrás' : 'Back'} className="round-button ios-press phone-only"><ArrowLeft /></button>
          )}
          {isOwnProfile ? (
            <label className="profile-face ios-press cursor-pointer" title={es ? 'Cambiar foto de perfil' : 'Change profile photo'}>
              {face}
              <span className="profile-face-camera">{avatarUploading ? <Loader2 className="animate-spin" /> : <Camera />}</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleAvatarChange} className="sr-only" aria-label={es ? 'Cambiar foto de perfil' : 'Change profile photo'} />
            </label>
          ) : (
            <span className="profile-face">{face}</span>
          )}
        </div>
        <div className="profile-corner profile-corner--right">
          <button type="button" onClick={() => shareLink(`${name} · MAKWIN`, `/u/${profile.username}`, es)} aria-label={es ? 'Compartir perfil' : 'Share profile'} className="round-button ios-press phone-only"><Share /></button>
          {isOwnProfile && (
            <button type="button" onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-label={es ? 'Menú' : 'Menu'} className="round-button ios-press phone-only"><Menu /></button>
          )}
        </div>
        {onStage ? <CanvasStage works={standing} onFront={onFront} /> : <div className="profile-no-stage" />}

        <div className="profile-line">
          <div className="min-w-0 flex-1">
            <h1 title={name}>
              {name}
              {profile.is_verified && <span className="ml-1.5 text-blue-500 text-sm">✓</span>}
            </h1>
            <div className="profile-counts">
              <span className="max-sm:hidden"><b>{standingCount}</b> {standingCount === 1 ? (es ? 'obra' : 'work') : (es ? 'obras' : 'works')}</span>
              <button type="button" className="tap-area" onClick={() => setShowFollowersModal('followers')}>
                <b>{followerCount}</b> {followerCount === 1 ? (es ? 'seguidor' : 'follower') : (es ? 'seguidores' : 'followers')}
              </button>
              <button type="button" className="tap-area" onClick={() => setShowFollowersModal('following')}>
                <b>{followingCount}</b> {es ? 'siguiendo' : 'following'}
              </button>
            </div>
          </div>
          {isOwnProfile ? (
            <>
              {hasPortfolio !== null && (
                <Link to={`/p/${profile.username}`} className="pill-button pill-button--main ios-press page-enter">
                  Portfolio
                </Link>
              )}
              <button type="button" onClick={() => setEditing(true)} aria-haspopup="dialog" aria-label={es ? 'Editar perfil' : 'Edit profile'} className="round-button round-button--flat ios-press"><Pencil /></button>
            </>
          ) : (
            <>
              <button type="button" onClick={handleFollow} aria-pressed={isFollowing} className={`pill-button ios-press ${isFollowing ? '' : 'pill-button--main'}`}>
                {isFollowing ? (es ? 'Siguiendo' : 'Following') : (es ? 'Seguir' : 'Follow')}
              </button>
              {hasPortfolio && (
                <Link to={`/p/${profile.username}`} aria-label="Portfolio" title="Portfolio" className="round-button round-button--flat ios-press page-enter"><Briefcase /></Link>
              )}
            </>
          )}
          {/* On a computer sharing sits with the other buttons; on a phone, in the corner. */}
          <button type="button" onClick={() => shareLink(`${name} · MAKWIN`, `/u/${profile.username}`, es)} aria-label={es ? 'Compartir perfil' : 'Share profile'} className="round-button round-button--flat ios-press profile-share"><Share /></button>
        </div>

        {(profile.bio || websiteUrl || instagramUrl || tiktokUrl) && (
          <div className="profile-about">
            {profile.bio && (
              <p className={bioOpen ? '' : 'line-clamp-2'} onClick={() => setBioOpen((open) => !open)}>{profile.bio}</p>
            )}
            {(websiteUrl || instagramUrl || tiktokUrl) && (
              <div className="profile-links">
                {websiteUrl && <a href={websiteUrl} target="_blank" rel="noopener noreferrer nofollow ugc"><ExternalLink />{profile.website!.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>}
                {instagramUrl && <a href={instagramUrl} target="_blank" rel="noopener noreferrer nofollow ugc">Instagram</a>}
                {tiktokUrl && <a href={tiktokUrl} target="_blank" rel="noopener noreferrer nofollow ugc">TikTok</a>}
              </div>
            )}
          </div>
        )}

        {/* Works grid */}
        {works.length === 0 ? (
          <EmptyWall
            title={isOwnProfile
              ? (es ? 'Tu pared está lista' : 'Your wall is ready')
              : (es ? 'Aquí aún no cuelga nada' : 'Nothing is hanging here yet')}
            text={isOwnProfile
              ? (es ? 'Empieza por la obra que enseñarías primero.' : 'Start with the work you would show first.')
              : (es ? 'Sigue a este artista y verás su primera obra en cuanto la suba.' : 'Follow this artist and you will see their first work as soon as it is up.')}
          >
            {isOwnProfile && (
              <Link to="/subir-obra" className="glass-button glass-button--primary">
                {es ? 'Colgar mi primera obra' : 'Hang my first work'}
              </Link>
            )}
          </EmptyWall>
        ) : (
          <>
            <WorkChips choices={choices} value={shown} onChange={setView}>
              {isOwnProfile && <Link to="/favoritos" className="work-chip">{es ? 'Guardados' : 'Saved'}</Link>}
            </WorkChips>
            {visible.length === 0 ? (
              <p className="py-16 text-center text-sm text-[hsl(var(--muted-foreground))]">
                {es ? 'Aquí no hay obras ahora mismo.' : 'There are no works here right now.'}
              </p>
            ) : (
              <div key={shown} className="works-shelf">
              <MasonryGrid
                items={visible}
                columns={GRID_COLUMNS}
                getKey={work => work.id}
                gap="0.5rem"
                renderItem={work => (
                  <div className="mb-2 w-full">
                    <WorkCard
                      bare
                      work={work}
                      onWorkChange={() => loadProfile(true)}
                    />
                  </div>
                )}
              />
              </div>
            )}
          </>
        )}
      </main>

      <AuthModal
        isOpen={askAccount}
        onClose={() => setAskAccount(false)}
        title={es ? `Inicia sesión para seguir a ${profile.display_name || profile.username}` : `Sign in to follow ${profile.display_name || profile.username}`}
        description={es ? 'Verás sus obras nuevas en tu página de siguiendo.' : 'You will see their new works on your following page.'}
        returnTo={`/u/${profile.username}`}
      />
      {editing && (
        <GlassSheet
          title={es ? 'Editar perfil' : 'Edit profile'}
          onClose={() => { setEditing(false); setEditError(''); }}
          footer={(close) => (
            <button type="button" onClick={() => handleSaveEdit(close)} disabled={saving} className="glass-button glass-button--primary w-full justify-center disabled:opacity-50">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} {es ? 'Guardar' : 'Save'}
            </button>
          )}
        >
          {() => (
            <div className="space-y-3 text-left">
            <div>
              <label className="text-xs font-medium text-[hsl(var(--muted-foreground))] mb-1 block">
                {es ? 'Nombre de usuario' : 'Username'}
              </label>
              <div className="flex items-center border border-[hsl(var(--border))] rounded-lg overflow-hidden bg-[hsl(var(--input))]">
                <span className="px-3 py-2 text-sm text-[hsl(var(--muted-foreground))] font-medium">@</span>
                <input value={editForm.username} onChange={e => setEditForm(p => ({ ...p, username: e.target.value.toLowerCase() }))}
                  placeholder={es ? 'tu_usuario' : 'your_username'} maxLength={USERNAME_MAX_LENGTH}
                  className="flex-1 px-0 py-2 bg-transparent text-sm border-0 focus:outline-none" />
              </div>
            </div>
            <input value={editForm.display_name} onChange={e => setEditForm(p => ({ ...p, display_name: e.target.value }))}
              placeholder={es ? 'Nombre visible' : 'Display name'} maxLength={NAME_MAX}
              className="w-full px-3 py-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] text-sm" />
            <textarea value={editForm.bio} onChange={e => setEditForm(p => ({ ...p, bio: e.target.value }))}
              placeholder={es ? 'Bio (opcional)' : 'Bio (optional)'} rows={3} maxLength={BIO_MAX}
              className="w-full px-3 py-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] text-sm resize-none" />
            <Reveal open={editForm.bio.length > BIO_MAX * 0.8}>
              <p className="text-right text-xs tabular-nums text-[hsl(var(--muted-foreground))]">{editForm.bio.length}/{BIO_MAX}</p>
            </Reveal>
            <input value={editForm.website} onChange={e => setEditForm(p => ({ ...p, website: e.target.value }))}
              placeholder={es ? 'Tu web (https://...)' : 'Your website (https://...)'} type="url"
              className="w-full px-3 py-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] text-sm" />
            <input value={editForm.instagram_url} onChange={e => setEditForm(p => ({ ...p, instagram_url: e.target.value }))}
              placeholder="https://instagram.com/..." type="url"
              className="w-full px-3 py-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] text-sm" />
            <input value={editForm.tiktok_url} onChange={e => setEditForm(p => ({ ...p, tiktok_url: e.target.value }))}
              placeholder="https://tiktok.com/..." type="url"
              className="w-full px-3 py-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] text-sm" />
            {editError && <p className="text-xs text-red-500">{editError}</p>}
            </div>
          )}
        </GlassSheet>
      )}

      {menuOpen && (
        <GlassSheet title={name} onClose={() => setMenuOpen(false)}>
          {(close) => (
            <div className="profile-menu">
              <Link to={`/p/${profile.username}`}><Briefcase />{es ? 'Mi portfolio' : 'My portfolio'}</Link>
              <Link to="/favoritos"><Bookmark />{es ? 'Guardados' : 'Saved'}</Link>
              <button type="button" onClick={() => { toggleTheme(); close(); }}>
                {isDark ? <Sun /> : <Moon />}{isDark ? (es ? 'Modo claro' : 'Light mode') : (es ? 'Modo oscuro' : 'Dark mode')}
              </button>
              <Link to="/configuracion"><Settings />{es ? 'Configuración y cerrar sesión' : 'Settings and sign out'}</Link>
            </div>
          )}
        </GlassSheet>
      )}

      {avatarFile && profile && (
        <AvatarCropModal
          file={avatarFile}
          name={profile.display_name || profile.username}
          username={profile.username}
          accept={acceptAvatar}
          onSave={saveAvatar}
          onClose={() => setAvatarFile(null)}
        />
      )}

      {profile && showFollowersModal && (
        <FollowersModal
          isOpen={!!showFollowersModal}
          onClose={() => setShowFollowersModal(null)}
          userId={profile.id}
          type={showFollowersModal}
          userName={profile.display_name || profile.username}
        />
      )}

      <Footer />
      </div>
    </div>
  );
}
