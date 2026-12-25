import { initialOf } from '@/lib/utils';
import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, ChevronDown, Heart, Loader2, MessageCircle, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/lib/AuthContext';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useI18n } from '@/lib/i18n';
import { useStarsBackground } from '@/hooks/use-stars-background';
import { loadNotifications, markAllRead, type AppNotification } from '@/lib/notifications';
import { ICONS, linkFor, pictureOf, whenFor, wordsFor } from '@/lib/notification-words';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GuestActions from '@/components/GuestActions';
import AppHead from '@/components/AppHead';
import { useFollow } from '@/lib/FollowContext';
import { smallImage } from '@/lib/small-photo';
import { rememberOpening } from '@/lib/work-opening';

// «Novedades» (v1.1.50): on top, your works that were liked this week, to slide through; under
// them the people, one row each with their face, today first and then the week. Everything older
// folds into one row («Anteriores») that opens when you want it, so it never gets in the way.

const WEEK_MS = 7 * 86400000;

interface LikedWork { id: string; title: string; picture: string | null; likes: number }

/** Your works with likes this week, the most liked first. Each notice says how many people it is about. */
function likedThisWeek(items: AppNotification[]): LikedWork[] {
  const works = new Map<string, LikedWork>();
  items.forEach((item) => {
    if (item.kind !== 'work_liked' || !item.work_id || !item.work) return;
    if (Date.now() - new Date(item.created_at).getTime() >= WEEK_MS) return;
    const known = works.get(item.work_id) ?? { id: item.work_id, title: item.work.title, picture: pictureOf(item), likes: 0 };
    known.likes += item.amount ?? 1;
    works.set(item.work_id, known);
  });
  return [...works.values()].sort((a, b) => b.likes - a.likes);
}

export default function Notifications() {
  const { guest } = useRequireAuth({ guests: true });
  useStarsBackground('notifications-stars-background');
  const { user } = useAuth();
  const { language } = useI18n();
  const es = language === 'es';
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [olderOpen, setOlderOpen] = useState(false);

  // What was new stays marked for this visit, and is already read the next one.
  useEffect(() => {
    if (!user) return;
    let current = true;
    loadNotifications(user.id)
      .then((list) => {
        if (!current) return;
        // A kind this version does not know yet is skipped, not a broken page.
        setItems(list.filter((item) => ICONS[item.kind]));
        if (list.some((item) => !item.read_at)) void markAllRead(user.id);
      })
      .catch((error) => {
        console.error('[Notifications] Could not load:', error);
        if (current) setFailed(true);
      });
    return () => { current = false; };
  }, [user?.id]);

  const now = Date.now();
  const midnight = new Date().setHours(0, 0, 0, 0);
  const at = (item: AppNotification) => new Date(item.created_at).getTime();
  const today = items?.filter((item) => at(item) >= midnight) ?? [];
  const week = items?.filter((item) => at(item) < midnight && now - at(item) < WEEK_MS) ?? [];
  const older = items?.filter((item) => at(item) < midnight && now - at(item) >= WEEK_MS) ?? [];
  // With nothing newer the old ones are all there is; and what was not seen yet is never folded away.
  const showOlder = olderOpen || older.some((item) => !item.read_at);
  const liked = useMemo(() => likedThisWeek(items ?? []), [items]);

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] relative">
      <div id="notifications-stars-background" className="absolute inset-0 z-0 stars-background" />
      <div className="relative z-10">
        <div className="contents phone:hidden"><Header showSearchCentered hideSearch breadcrumb={es ? 'Novedades' : 'News'} /></div>
        <main className="app-page max-w-2xl mx-auto px-4 sm:px-8 pb-10 page-enter">
          <AppHead title={es ? 'Novedades' : 'News'} />

          {guest ? (
            <GuestView es={es} />
          ) : failed ? (
            <p role="alert" className="py-16 text-center text-sm text-[hsl(var(--muted-foreground))]">
              {es ? 'No se han podido cargar. Vuelve a intentarlo en un momento.' : 'They could not be loaded. Try again in a moment.'}
            </p>
          ) : !items ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-[hsl(var(--muted-foreground))]" />
            </div>
          ) : items.length === 0 ? (
            <div className="page-empty">
              <Bell className="w-10 h-10 text-[hsl(var(--muted-foreground))] mx-auto mb-3" />
              <p className="text-[hsl(var(--muted-foreground))] text-sm">
                {es ? 'Todo tranquilo por ahora. Cuando a alguien le guste una obra tuya, la comente o empiece a seguirte, lo verás aquí.' : 'All quiet for now. When someone likes a work of yours, comments on it or starts following you, you will see it here.'}
              </p>
            </div>
          ) : (
            <div className="notif-sections">
              {liked.length > 0 && (
                <section className="notif-section">
                  <h2 className="notif-section-title">{es ? 'Tus obras esta semana' : 'Your works this week'}</h2>
                  <ul className="liked-strip thumb-strip">
                    {liked.map((work, i) => (
                      <li key={work.id} style={{ ['--i' as string]: Math.min(i, 8) }}>
                        <Link
                          to={`/work/${work.id}`}
                          onClick={(event) => rememberOpening(work.id, event.currentTarget.querySelector('.liked-picture'))}
                          aria-label={es ? `${work.title}: ${work.likes} me gusta` : `${work.title}: ${work.likes} likes`}
                          className="ios-press"
                        >
                          <span className="liked-picture">
                            {work.picture ? <img {...smallImage(work.picture)} alt="" loading="lazy" decoding="async" draggable={false} /> : <span className="liked-words">{work.title}</span>}
                            <span className="liked-count"><Heart />{work.likes.toLocaleString(es ? 'es-ES' : 'en-US')}</span>
                          </span>
                          <span className="liked-title">{work.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {today.length > 0 && <Section title={es ? 'Hoy' : 'Today'} items={today} es={es} language={language} delay={1} />}
              {week.length > 0 && <Section title={es ? 'Esta semana' : 'This week'} items={week} es={es} language={language} delay={today.length + 1} />}
              {older.length > 0 && (
                today.length === 0 && week.length === 0 ? (
                  <Section title={es ? 'Anteriores' : 'Earlier'} items={older} es={es} language={language} />
                ) : (
                  <section className="notif-section" style={{ ['--i' as string]: Math.min(today.length + week.length, 10) }}>
                    <button
                      type="button"
                      className="notif-list notif-older"
                      aria-expanded={showOlder}
                      onClick={() => setOlderOpen((open) => !open)}
                    >
                      <span className="notif-stack" aria-hidden="true">
                        {older.slice(0, 3).map((item) => {
                          const Icon = ICONS[item.kind];
                          return <span key={item.id} className="notif-icon"><Icon /></span>;
                        })}
                      </span>
                      <span className="min-w-0 flex-1 text-left">
                        <span className="notif-title">{es ? 'Anteriores' : 'Earlier'}</span>
                        <span className="notif-meta">
                          {es
                            ? `${older.length} ${older.length === 1 ? 'notificación antigua' : 'notificaciones antiguas'}`
                            : `${older.length} older ${older.length === 1 ? 'notification' : 'notifications'}`}
                        </span>
                      </span>
                      <ChevronDown className="notif-chevron" aria-hidden="true" />
                    </button>
                    <div className="notif-more" data-open={showOlder || undefined}>
                      <div className="notif-more-inner">
                        <ul className="notif-list notif-more-list">{older.map((item, i) => <Row key={item.id} item={item} index={i} es={es} language={language} />)}</ul>
                      </div>
                    </div>
                  </section>
                )
              )}
            </div>
          )}
        </main>
        <Footer />
      </div>
    </div>
  );
}

/** Without an account: what this page is for, with four made-up rows that say so. */
function GuestView({ es }: { es: boolean }) {
  const examples = [
    { Icon: Heart, title: es ? 'A alguien le gusta tu obra' : 'Someone likes your work', meta: es ? 'Es su primer me gusta' : 'Its very first like' },
    { Icon: MessageCircle, title: es ? 'Alguien ha comentado tu obra' : 'Someone commented on your work', meta: es ? 'Lee lo que dice y contesta' : 'Read what they say and answer' },
    { Icon: UserPlus, title: es ? 'Alguien ha empezado a seguirte' : 'Someone started following you', meta: es ? 'Verá tus obras nuevas' : 'They will see your new works' },
    { Icon: CheckCircle2, title: es ? 'Tu obra ya está publicada' : 'Your work is now published', meta: es ? 'Ya cuelga en la galería' : 'It is up in the gallery' },
  ];
  return (
    <div className="notif-sections">
      <section className="notif-section">
        <h2 className="notif-section-title">{es ? 'Ejemplos de lo que verás aquí' : 'Examples of what you will see here'}</h2>
        <ul className="notif-list">
          {examples.map(({ Icon, title, meta }, i) => (
            <li key={title} className="notif-row" style={{ ['--i' as string]: i }}>
              <div className="notif-body">
                <span className="notif-icon"><Icon /></span>
                <span className="min-w-0 flex-1">
                  <span className="notif-title">{title}</span>
                  <span className="notif-meta">{meta}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <div className="guest-note">
        <p>{es ? 'Inicia sesión para ver tus notificaciones.' : 'Sign in to see your notifications.'}</p>
        <GuestActions />
      </div>
    </div>
  );
}

function Section({ title, items, es, language, delay = 0 }: { title: string; items: AppNotification[]; es: boolean; language: string; delay?: number }) {
  return (
    <section className="notif-section" style={{ ['--i' as string]: Math.min(delay, 10) }}>
      <h2 className="notif-section-title">{title}</h2>
      <ul className="notif-list">
        {items.map((item, i) => <Row key={item.id} item={item} index={delay + i} es={es} language={language} />)}
      </ul>
    </section>
  );
}

function Row({ item, index, es, language }: { item: AppNotification; index: number; es: boolean; language: string }) {
  const Icon = ICONS[item.kind];
  const { title, detail } = wordsFor(item, es);
  const to = linkFor(item);
  const picture = pictureOf(item);
  const when = whenFor(item.created_at, language);
  const warm = item.kind === 'work_liked' || item.kind === 'work_milestone';
  const actor = item.actor;
  const words = withNamesInBold(title, [actor?.display_name || actor?.username, item.work?.title ?? item.title]);
  const follower = item.kind === 'new_follower' && actor?.id ? actor.id : null;

  return (
    <li className={`notif-row ${item.read_at ? '' : 'notif-row-new'}`} style={{ ['--i' as string]: Math.min(index, 12) }}>
      <div className="notif-body">
        {actor ? (
          <span className="notif-face">
            {actor.avatar_url
              ? <img src={actor.avatar_url} referrerPolicy="no-referrer" alt="" loading="lazy" decoding="async" />
              : <span>{initialOf(actor.display_name, actor.username)}</span>}
            <span className={`notif-badge ${warm ? 'notif-badge-warm' : ''}`}><Icon /></span>
          </span>
        ) : (
          <span className={`notif-icon ${warm ? 'notif-icon-warm' : ''}`}><Icon /></span>
        )}
        <span className="min-w-0 flex-1">
          {/* The link covers the whole row; the button beside it stays its own. */}
          {to ? <Link to={to} className="notif-title notif-link">{words}</Link> : <span className="notif-title">{words}</span>}
          {item.comment && <span className="notif-said">{item.comment.body}</span>}
          <span className="notif-meta">{!item.read_at && <span className="sr-only">{es ? 'Nueva. ' : 'New. '}</span>}{detail && !follower ? `${detail} · ${when}` : when}</span>
        </span>
        {follower && <FollowBack id={follower} es={es} />}
        {picture && <img {...smallImage(picture)} alt="" loading="lazy" decoding="async" draggable={false} className="notif-picture" />}
      </div>
    </li>
  );
}

/** The person and the work stand out from the rest of the sentence. */
function withNamesInBold(sentence: string, names: (string | null | undefined)[]): ReactNode {
  let parts: ReactNode[] = [sentence];
  names.forEach((name, n) => {
    if (!name) return;
    parts = parts.flatMap((part): ReactNode[] => {
      if (typeof part !== 'string') return [part];
      const at = part.indexOf(name);
      return at < 0 ? [part] : [part.slice(0, at), <b key={n}>{name}</b>, part.slice(at + name.length)];
    });
  });
  return parts;
}

/** Following back without leaving the page. */
function FollowBack({ id, es }: { id: string; es: boolean }) {
  const { isFollowing, setFollowing } = useFollow();
  const [busy, setBusy] = useState(false);
  const following = isFollowing(id);
  const toggle = async (event: MouseEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await setFollowing(id, !following);
    } catch {
      toast.error(es ? 'No se pudo actualizar. Inténtalo de nuevo.' : 'Could not update. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={following} className={`notif-follow tap-area pill-button pill-button--small ios-press ${following ? '' : 'pill-button--main'}`}>
      {following ? (es ? 'Siguiendo' : 'Following') : (es ? 'Seguir' : 'Follow')}
    </button>
  );
}
