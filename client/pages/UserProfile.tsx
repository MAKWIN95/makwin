import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase, Profile, Work } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { useFollow } from '@/lib/FollowContext';
import { useI18n } from '@/lib/i18n';
import { usePageTitle } from '@/lib/page-title';
import { getAuthErrorMessage } from '@/lib/authErrors';
import { isValidUsername, normalizeUsername } from '@shared/username';
import { toast } from 'sonner';
import { useStarsBackground } from '@/hooks/use-stars-background';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WorkCard from '@/components/WorkCard';
import AuthModal from '@/components/AuthModal';
import EmptyWall from '@/components/EmptyWall';
import MasonryGrid, { type MasonryColumns } from '@/components/MasonryGrid';
import ProfileWorksBar, { type WorksChoice } from '@/components/ProfileWorksBar';
import type { TranslationKey } from '@/lib/i18n/translations';
import FollowersModal from '@/components/FollowersModal';
import { Briefcase, Camera, Check, X, ExternalLink, Loader2, Pencil, Plus, Bookmark } from 'lucide-react';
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

const GRID_COLUMNS: MasonryColumns = { base: 2, sm: 3, lg: 4 };
// Only the 512 px square cut from it is uploaded, so a big phone photo is fine.
const MAX_AVATAR_MB = 20;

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
  const { username } = useParams<{ username: string }>();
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
  usePageTitle(profile?.username ? (profile.display_name ? `${profile.display_name} (@${profile.username})` : `@${profile.username}`) : null);
  // In the address, so coming back from a work finds the same view.
  const [searchParams, setSearchParams] = useSearchParams();
  const wanted = searchParams.get('ver') ?? '';
  const [followerCount, setFollowerCount] = useState(kept?.followers ?? 0);
  const [followingCount, setFollowingCount] = useState(kept?.following ?? 0);
  const [editing, setEditing] = useState(false);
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
    const bannedKeywords = ['gore', 'porn', '+18', '18+', 'xxx', 'adult', 'nsfw'];
    return !bannedKeywords.some(keyword => url.toLowerCase().includes(keyword));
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

  useEffect(() => {
    if (!username) return;
    loadProfile();
  }, [username, user?.id]);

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
    setEditForm({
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
      if (load === latestLoad.current && !kept && !alreadyShown) setLoading(false);
      return;
    }
    if (load !== latestLoad.current) return;
    if (!snap) { setProfile(null); setLoading(false); return; }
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

  const handleSaveEdit = async () => {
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

    const { error } = await updateProfile({ ...editForm, username: newUsername, display_name: editForm.display_name.trim() });
    setSaving(false);
    if (error) { setEditError(getAuthErrorMessage(error, language)); return; }
    await refreshProfile();
    setEditing(false);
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
      <Header showSearchCentered hideSearch />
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
          <p className="text-[hsl(var(--foreground))] mb-4">{es ? 'Usuario no encontrado' : 'User not found'}</p>
          <Link to="/galeria" className="tap-area text-sm underline text-[hsl(var(--muted-foreground))]">← {es ? 'Volver a la galería' : 'Back to the gallery'}</Link>
        </div>
      </div>
      <Footer />
    </div>
  );

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] relative">
      <div id="profile-stars-background" className="stars-background" />
      <div className="relative z-10">
      <Header showSearchCentered hideSearch />

      <main key="profile" className="max-w-4xl mx-auto px-4 sm:px-8 py-10 max-sm:pt-4 page-enter">

        {/* Profile header */}
        <div className="profile-head flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-10">

          {/* Avatar */}
          <div className="profile-head-avatar relative shrink-0">
            <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[hsl(var(--muted))] border-2 border-[hsl(var(--border))]">
              {profile.avatar_url
                ? <img src={profile.avatar_url} referrerPolicy="no-referrer" alt={profile.display_name ?? profile.username} className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-3xl font-light text-[hsl(var(--muted-foreground))]">
                    {(profile.display_name ?? profile.username).charAt(0).toUpperCase()}
                  </div>
              }
            </div>
            {isOwnProfile && (
              <label className="tap-area absolute -bottom-1 -right-1 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[hsl(var(--foreground))] text-[hsl(var(--background))] flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity">
                {avatarUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleAvatarChange} className="hidden" aria-label={es ? 'Cambiar foto de perfil' : 'Change profile photo'} />
              </label>
            )}
            {/* On a phone, following is the same corner of the photo where your own has its camera */}
            {!isOwnProfile && (
              <button
                type="button"
                onClick={handleFollow}
                aria-pressed={isFollowing}
                aria-label={isFollowing ? (es ? 'Dejar de seguir' : 'Unfollow') : (es ? 'Seguir' : 'Follow')}
                className={`profile-follow-badge tap-area sm:hidden absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-200 ${isFollowing
                  ? 'bg-[hsl(var(--muted))] text-[hsl(var(--foreground))] border border-[hsl(var(--border))]'
                  : 'bg-[hsl(var(--foreground))] text-[hsl(var(--background))]'}`}
              >
                {isFollowing
                  ? <Check key="on" className="icon-pop w-4 h-4" />
                  : <Plus key="off" className="icon-pop w-4 h-4" />}
              </button>
            )}
          </div>

          {/* Info */}
          <div className="profile-head-info flex-1 min-w-0 text-center sm:text-left">
            {editing ? (
              <div className="profile-head-edit space-y-3 max-w-sm text-left">
                <div>
                  <label className="text-xs font-medium text-[hsl(var(--muted-foreground))] mb-1 block">
                    {es ? 'Nombre de usuario' : 'Username'}
                  </label>
                  <div className="flex items-center border border-[hsl(var(--border))] rounded-lg overflow-hidden bg-[hsl(var(--input))]">
                    <span className="px-3 py-2 text-sm text-[hsl(var(--muted-foreground))] font-medium">@</span>
                    <input value={editForm.username} onChange={e => setEditForm(p => ({ ...p, username: e.target.value.toLowerCase() }))}
                      placeholder={es ? 'tu_usuario' : 'your_username'}
                      className="flex-1 px-0 py-2 bg-transparent text-sm border-0 focus:outline-none" />
                  </div>
                </div>
                <input value={editForm.display_name} onChange={e => setEditForm(p => ({ ...p, display_name: e.target.value }))}
                  placeholder={es ? 'Nombre visible' : 'Display name'}
                  className="w-full px-3 py-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] text-sm" />
                <textarea value={editForm.bio} onChange={e => setEditForm(p => ({ ...p, bio: e.target.value }))}
                  placeholder={es ? 'Bio (opcional)' : 'Bio (optional)'} rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] text-sm resize-none" />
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
                <div className="flex gap-2">
                  <button onClick={handleSaveEdit} disabled={saving}
                    className="glass-button glass-button--primary disabled:opacity-50">
                    <Check className="w-4 h-4" /> {es ? 'Guardar' : 'Save'}
                  </button>
                  <button onClick={() => setEditing(false)}
                    className="phone:min-h-11 flex items-center gap-1 px-4 py-2 rounded-lg border border-[hsl(var(--border))] text-sm hover:bg-[hsl(var(--muted))]">
                    <X className="w-4 h-4" /> {es ? 'Cancelar' : 'Cancel'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="profile-head-name max-sm:relative max-sm:max-w-[calc(100%-4.5rem)]">
                  <h1 className="text-xl sm:text-2xl font-light text-[hsl(var(--foreground))] break-words phone:line-clamp-2 sm:mb-1" title={profile.display_name ?? profile.username}>
                    {profile.display_name ?? profile.username}
                    {profile.is_verified && <span className="ml-2 text-blue-500 text-sm">✓</span>}
                  </h1>
                  <p className="max-sm:hidden text-sm text-[hsl(var(--muted-foreground))] truncate sm:mb-2">@{profile.username || username}</p>
                  {isOwnProfile && (
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      aria-label={es ? 'Editar perfil' : 'Edit profile'}
                      className="tap-area sm:hidden !absolute left-full top-1/2 -translate-y-1/2 ml-2 w-6 h-6 flex items-center justify-center text-[hsl(var(--muted-foreground))]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="profile-head-about">
                {profile.bio && <p className="text-sm text-[hsl(var(--foreground))] mb-2 max-w-md max-sm:mx-auto break-words">{profile.bio}</p>}
                {profile.website && websiteUrl && (
                  <a 
                    href={websiteUrl}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] flex items-center max-sm:justify-center gap-1 mb-2"
                  >
                    <ExternalLink className="w-3 h-3" /> {profile.website.replace(/^https?:\/\//, '')}
                  </a>
                )}

                {/* Social Media Links */}
                {(instagramUrl || tiktokUrl) && (
                <div className="flex max-sm:justify-center gap-3 mb-3 phone:mb-0">
                  {instagramUrl && (
                    <a 
                      href={instagramUrl}
                      target="_blank" 
                      rel="noopener noreferrer"
                      title="Instagram"
                      className="text-xs text-[hsl(var(--muted-foreground))] hover:text-pink-500 transition-colors"
                    >
                      📷 Instagram
                    </a>
                  )}
                  {tiktokUrl && (
                    <a 
                      href={tiktokUrl}
                      target="_blank" 
                      rel="noopener noreferrer"
                      title="TikTok"
                      className="text-xs text-[hsl(var(--muted-foreground))] hover:text-black dark:hover:text-white transition-colors"
                    >
                      🎵 TikTok
                    </a>
                  )}
                </div>
                )}
                {(hasPortfolio || isOwnProfile) && (
                  <div className="page-enter flex flex-wrap gap-2 max-sm:justify-center mt-1 mb-3 phone:mb-1">
                    {(hasPortfolio || (isOwnProfile && hasPortfolio === false)) && (
                    <Link
                      to={`/p/${profile.username}`}
                      className="ios-press inline-flex items-center gap-2 min-h-9 px-3.5 rounded-full border border-[hsl(var(--foreground)/0.16)] text-xs font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--foreground)/0.06)] transition-colors"
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      {hasPortfolio
                        ? (isOwnProfile ? (es ? 'Mi portfolio' : 'My portfolio') : 'Portfolio')
                        : (es ? 'Crear mi portfolio' : 'Create my portfolio')}
                    </Link>
                    )}
                    {/* What you saved lives in your own profile, like on Instagram: always at hand, out of the bar. */}
                    {isOwnProfile && (
                      <Link
                        to="/favoritos"
                        className="ios-press inline-flex items-center gap-2 min-h-9 px-3.5 rounded-full border border-[hsl(var(--foreground)/0.16)] text-xs font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--foreground)/0.06)] transition-colors"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        {es ? 'Guardados' : 'Saved'}
                      </Link>
                    )}
                  </div>
                )}
                </div>

                <div className="profile-head-side">
                {/* Stats */}
                <div className="flex items-center max-sm:justify-center gap-5 sm:gap-6 text-sm sm:mb-4">
                  <span className="max-sm:hidden"><strong>{standingCount}</strong> <span className="text-[hsl(var(--muted-foreground))]">{standingCount === 1 ? (es ? 'obra' : 'work') : (es ? 'obras' : 'works')}</span></span>
                  <button onClick={() => setShowFollowersModal('followers')} className="tap-area group transition-all duration-200 ease-out cursor-pointer">
                    <strong className="group-hover:text-[hsl(var(--foreground))] text-[hsl(var(--foreground))] transition-colors">{followerCount}</strong> <span className="text-[hsl(var(--muted-foreground))] group-hover:text-[hsl(var(--foreground))] transition-colors">{followerCount === 1 ? (es ? 'seguidor' : 'follower') : (es ? 'seguidores' : 'followers')}</span>
                  </button>
                  <button onClick={() => setShowFollowersModal('following')} className="tap-area group transition-all duration-200 ease-out cursor-pointer">
                    <strong className="group-hover:text-[hsl(var(--foreground))] text-[hsl(var(--foreground))] transition-colors">{followingCount}</strong> <span className="text-[hsl(var(--muted-foreground))] group-hover:text-[hsl(var(--foreground))] transition-colors">{es ? 'siguiendo' : 'following'}</span>
                  </button>
                </div>

                {/* Actions */}
                <div className="flex gap-2 max-sm:hidden">
                  {isOwnProfile ? (
                    <button onClick={() => setEditing(true)}
                      className="phone:min-h-11 px-4 py-2 rounded-lg border border-[hsl(var(--border))] text-sm hover:bg-[hsl(var(--muted))] transition-colors">
                      {es ? 'Editar perfil' : 'Edit profile'}
                    </button>
                  ) : (
                    <button onClick={handleFollow}
                      className={`glass-button ${isFollowing
                        ? ''
                        : 'glass-button--primary'}`}>
                      {isFollowing ? (es ? 'Siguiendo' : 'Following') : (es ? 'Seguir' : 'Follow')}
                    </button>
                  )}
                </div>

                </div>

                {/* Social Media Suggestion Banner */}
                {isOwnProfile && !profile?.instagram_url && !profile?.tiktok_url && (
                  <div className="profile-head-hint mt-4 phone:mt-2 p-4 phone:px-3 phone:py-2.5 phone:flex phone:items-center phone:justify-between phone:gap-3 rounded-lg bg-[hsl(var(--foreground)/0.04)] border border-[hsl(var(--foreground)/0.12)] text-[hsl(var(--muted-foreground))] text-xs">
                    <p className="font-medium mb-2 phone:mb-0">
                      {es ? 'Enlaza tus redes' : 'Link your social media'}
                    </p>
                    <p className="mb-3 phone:hidden">
                      {es 
                        ? 'Pon tu Instagram o TikTok y quien descubra tu obra sabrá dónde seguirte.'
                        : 'Add your Instagram or TikTok, so whoever finds your work knows where to follow you.'}
                    </p>
                    <button 
                      onClick={() => setEditing(true)}
                      className="tap-area shrink-0 text-xs underline hover:opacity-80 transition-opacity"
                    >
                      {es ? 'Editar perfil →' : 'Edit profile →'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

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
            <ProfileWorksBar choices={choices} value={shown} onChange={setView} />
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
                renderItem={work => (
                  <div className="mb-4 phone:mb-3 w-full">
                    <WorkCard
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
        title={es ? `Inicia sesión para seguir a ${profile.display_name ?? profile.username}` : `Sign in to follow ${profile.display_name ?? profile.username}`}
        description={es ? 'Verás sus obras nuevas en tu página de siguiendo.' : 'You will see their new works on your following page.'}
        returnTo={`/u/${profile.username}`}
      />
      {avatarFile && profile && (
        <AvatarCropModal
          file={avatarFile}
          name={profile.display_name ?? profile.username}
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
