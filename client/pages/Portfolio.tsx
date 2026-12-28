import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, BookOpen, Ellipsis, Eye, Loader2, Plus, Redo2, Undo2 } from 'lucide-react';
import { supabase, type Profile } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { useI18n } from '@/lib/i18n';
import { usePageTitle } from '@/lib/page-title';
import { loadPoemFont } from '@/lib/poem-fonts';
import { measureRatio } from '@/lib/picture-ratio';
import { smallUrl } from '@/lib/small-photo';
import { ratioOf, shapeKnown } from '@/lib/wall';
import {
  DISCIPLINES,
  DISCIPLINE_INFO,
  LIMITS,
  PortfolioError,
  compactPortfolio,
  expandPortfolio,
  deletePortfolio,
  isEmptySection,
  keepsTogetherOnPaper,
  loadOwnWorks,
  loadPortfolio,
  loadWorks,
  makeDraft,
  mediaToCheck,
  newSection,
  portfolioLink,
  publicView,
  renewShareKey,
  savePortfolio,
  workPicture,
  type Discipline,
  type PortfolioContent,
  type PortfolioInfo,
  type PortfolioVisibility,
  type PortfolioWork,
  type Section,
  type SectionType,
  startingSizes,
  suggestedParts,
  type SavedPortfolio,
  type WorkPick,
} from '@/lib/portfolio';
import { Field } from '@/components/portfolio/Field';
import { PortfolioHero, SectionBody } from '@/components/portfolio/PortfolioSections';
import { CoverSheet, ShareSheet, WorkPickerSheet } from '@/components/portfolio/PortfolioSheets';
import PortfolioDock, { type DockMode } from '@/components/portfolio/PortfolioDock';
import Book from '@/components/portfolio/Book';
import { typingTag, useHistory } from '@/components/portfolio/useHistory';
import '@/portfolio.css';

type Sheet = null | 'share' | 'cover' | { pick: string };
type SaveState = 'saved' | 'waiting' | 'saving' | 'error';
/** What was touched last: the bar at the bottom is about it. */
type Touched = null | { work: string; section: string } | { section: string };
type PublicProfile = Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url' | 'bio' | 'website' | 'instagram_url' | 'tiktok_url' | 'is_banned'>;

// Saved half a second after the last change, and at least every 2.5 s while someone keeps typing.
const SAVE_AFTER_MS = 500;
const SAVE_AT_LEAST_EVERY_MS = 2_500;
const draftKey = (userId: string) => `makwin:portfolio-draft:${userId}`;

/** `base` is a short fingerprint of what the server had when the change was made. */
interface Draft { at: number; content: unknown; visibility: PortfolioVisibility; base?: string }

function fingerprint(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) hash = Math.imul(hash ^ value.charCodeAt(i), 0x01000193);
  return `${value.length}:${(hash >>> 0).toString(36)}`;
}

function readDraft(userId: string): Draft | null {
  try {
    const raw = localStorage.getItem(draftKey(userId));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

function forgetDraft(userId: string) {
  try { localStorage.removeItem(draftKey(userId)); } catch { /* private mode: nothing kept anyway */ }
}
const CHECK_EVERY_MS = 4000;
const CHECK_FOR_MS = 3 * 60 * 1000;

/**
 * An artist's portfolio at makwin.art/p/username: one page to send to a gallery, a
 * label or a client. Its owner edits it right there, as it looks, and it saves itself.
 */
export default function Portfolio() {
  const { username = '' } = useParams<{ username: string }>();
  const [search] = useSearchParams();
  const key = search.get('k');
  // The owner can look at it exactly as others see it: what is hidden or still being checked stays out.
  const previewing = search.get('vista') === 'visitante';
  const navigate = useNavigate();
  const { user, profile: myProfile } = useAuth();
  const { language } = useI18n();
  const es = language === 'es';
  const lang = es ? 'es' : 'en';

  const [status, setStatus] = useState<'loading' | 'ready' | 'create' | 'none' | 'error'>('loading');
  const [owner, setOwner] = useState<PublicProfile | null>(null);
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [visibility, setVisibility] = useState<PortfolioVisibility>('private');
  const [shareKey, setShareKey] = useState<string | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [held, setHeld] = useState<string[]>([]);
  const [mine, setMine] = useState(false);
  const [works, setWorks] = useState<Map<string, PortfolioWork>>(new Map());
  const [ownWorks, setOwnWorks] = useState<PortfolioWork[] | null>(null);
  const [printing, setPrinting] = useState(false);
  const [touched, setTouched] = useState<Touched>(null);
  const [dock, setDock] = useState<DockMode>('home');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [welcome, setWelcome] = useState(false);
  const [creating, setCreating] = useState<Discipline | null>(null);
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  const [fresh, setFresh] = useState<string | null>(null);

  const asVisitor = mine && previewing;
  const ownerUi = mine && !previewing;
  // Their own portfolio is always ready to be changed: there is no other page for it.
  const editing = ownerUi && !printing;
  const asBook = search.get('libro') !== null;
  const name = owner?.display_name || owner?.username || username;
  usePageTitle(owner ? `Portfolio · ${content?.info.name || name}` : null);

  // ---- Loading -------------------------------------------------------------------

  const takeSaved = (saved: Pick<SavedPortfolio, 'visibility' | 'share_key' | 'checked_media' | 'held_media'>) => {
    setVisibility(saved.visibility);
    setShareKey(saved.share_key);
    setChecked(saved.checked_media ?? []);
    setHeld(saved.held_media ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStatus('loading');
      try {
        const [{ data: profile }, record] = await Promise.all([
          supabase.from('profiles')
            .select('id, username, display_name, avatar_url, bio, website, instagram_url, tiktok_url, is_banned')
            .eq('username', username.toLowerCase())
            .maybeSingle(),
          loadPortfolio(username, key),
        ]);
        if (cancelled) return;
        if (!profile || profile.is_banned) { setStatus('none'); return; }
        setOwner(profile as PublicProfile);
        const isMine = !!user && user.id === profile.id;
        setMine(isMine);
        if (!record) {
          setStatus(isMine ? 'create' : 'none');
          if (isMine) loadOwnWorks(profile.id).then((list) => !cancelled && setOwnWorks(list));
          return;
        }
        setContent(record.content);
        takeSaved({ visibility: record.visibility, share_key: record.share_key ?? '', checked_media: record.checked_media ?? [], held_media: record.held_media ?? [] });
        lastSaved.current = snapshot(record.content, record.visibility);
        // Changes kept on this device that never reached the server come back and are sent now.
        const draft = isMine && user ? readDraft(user.id) : null;
        if (draft && user) {
          const recovered = expandPortfolio(draft.content);
          // Newer when the server still has what it had when the change was made, or saved before it.
          const newer = draft.base === fingerprint(lastSaved.current) || draft.at > Date.parse(record.updated_at ?? '');
          if (newer && snapshot(recovered, draft.visibility) !== lastSaved.current) {
            setContent(recovered);
            setVisibility(draft.visibility);
            latest.current = { content: recovered, visibility: draft.visibility };
            dirty.current = false;
            scheduleSave();
            toast.success(es ? 'Hemos recuperado cambios que no llegaron a guardarse.' : 'We recovered changes that had not been saved.');
          } else {
            forgetDraft(user.id);
          }
        }
        const ids = new Set<string>(record.content.info.heroWork ? [record.content.info.heroWork] : []);
        record.content.sections.forEach((section) => section.type === 'works' && section.items.forEach((item) => ids.add(item.id)));
        setWorks(await loadWorks([...ids]));
        if (!cancelled) setStatus('ready');
      } catch (error) {
        console.error('[Portfolio] Could not load:', error);
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, key, user?.id]);

  // The owner chooses among all their works.
  useEffect(() => {
    if (!mine || !owner || ownWorks) return;
    loadOwnWorks(owner.id).then(setOwnWorks);
  }, [mine, owner, ownWorks]);

  useEffect(() => {
    if (!ownWorks) return;
    setWorks((current) => {
      const next = new Map(current);
      ownWorks.forEach((work) => next.set(work.id, work));
      return next;
    });
  }, [ownWorks]);

  // Serif letters (the classic look, work titles, the «MAKWIN portfolio» mark) load once there is a portfolio to show.
  const hasContent = !!content;
  useEffect(() => {
    if (!hasContent) return;
    loadPoemFont('elegante');
    void import('@fontsource/cormorant-garamond/500-italic.css').catch(() => undefined);
  }, [hasContent]);
  // The tall poster letters, only for who uses them or is choosing a look.
  const poster = content?.design.style === 'cartel' || dock === 'look';
  useEffect(() => { if (poster) void import('@fontsource/bebas-neue/400.css').catch(() => undefined); }, [poster]);

  // ---- Saving itself -----------------------------------------------------------------

  const latest = useRef<{ content: PortfolioContent | null; visibility: PortfolioVisibility }>({ content: null, visibility: 'private' });
  latest.current = { content, visibility };
  const dirty = useRef(false);
  const dirtySince = useRef(0);
  const inFlight = useRef<Promise<void> | null>(null);
  const timer = useRef<number | undefined>(undefined);
  /** What the server has now, to skip sending the same thing twice. */
  const lastSaved = useRef('');
  const snapshot = (toSave: PortfolioContent, seenBy: PortfolioVisibility) => JSON.stringify([compactPortfolio(toSave), seenBy]);

  // A failed save is tried again calmly (3 s, 6 s, 12 s… up to 30 s) and said once, not on every try.
  const failures = useRef(0);
  const saveNow = useCallback(async ({ leaving = false }: { leaving?: boolean } = {}): Promise<void> => {
    window.clearTimeout(timer.current);
    if (inFlight.current) {
      // Closing while a save is on its way: a second one could arrive first and be overwritten
      // by the older one, so it waits; what is newer is safe on this device until next time.
      if (leaving) return;
      await inFlight.current;
      if (!dirty.current) return;
    }
    const { content: toSave, visibility: seenBy } = latest.current;
    if (!toSave || !dirty.current) return;
    dirty.current = false;
    const sending = snapshot(toSave, seenBy);
    if (sending === lastSaved.current) {
      // Changed and changed back: nothing new to send.
      setSaveState('saved');
      if (user) forgetDraft(user.id);
      return;
    }
    setSaveState('saving');
    let retry = false;
    let saved = false;
    const run = savePortfolio(toSave, seenBy, { leaving })
      .then((result) => {
        saved = true;
        failures.current = 0;
        lastSaved.current = sending;
        takeSaved(result);
        setSaveState(dirty.current ? 'waiting' : 'saved');
        if (!dirty.current && user) forgetDraft(user.id);
      })
      .catch((error) => {
        dirty.current = true;
        setSaveState('error');
        if (error instanceof PortfolioError && error.code === 'blocked_words') {
          // Waits for the artist to change the words; trying again alone would fail the same way.
          toast.error(es
            ? `No se ha guardado: hay palabras que no se permiten (${error.words.join(', ')}).`
            : `Not saved: some words are not allowed (${error.words.join(', ')}).`);
          return;
        }
        failures.current += 1;
        retry = true;
        if (failures.current === 1) {
          toast.error(es ? 'No se ha podido guardar. Lo vuelvo a intentar solo.' : 'Could not save. Trying again by itself.');
        }
      })
      .finally(() => { inFlight.current = null; });
    inFlight.current = run;
    await run;
    if (!dirty.current || !latest.current.content) return;
    if (retry) {
      const wait = Math.min(30_000, 3_000 * 2 ** (failures.current - 1));
      timer.current = window.setTimeout(() => void saveNow(), wait);
    } else if (saved) {
      // Changed while it was being sent: that goes too.
      timer.current = window.setTimeout(() => void saveNow(), SAVE_AFTER_MS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [es, user?.id]);

  // Back to this tab after changing the portfolio somewhere else (the phone, another tab): the newest
  // comes in before anything is typed here, or the next save would put the old one back over it.
  useEffect(() => {
    if (!mine) return;
    const quiet = () => !dirty.current && !inFlight.current && !!lastSaved.current;
    const back = async () => {
      if (document.visibilityState !== 'visible' || !quiet()) return;
      const record = await loadPortfolio(username, key).catch(() => null);
      if (!record?.mine || !quiet()) return;
      const now = snapshot(record.content, record.visibility);
      if (now === lastSaved.current) return;
      lastSaved.current = now;
      history.clear();
      setContent(record.content);
      takeSaved({ visibility: record.visibility, share_key: record.share_key ?? '', checked_media: record.checked_media ?? [], held_media: record.held_media ?? [] });
    };
    const seen = () => void back();
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, username, key]);

  // Back online: what is waiting goes at once.
  useEffect(() => {
    const online = () => { if (dirty.current) void saveNow(); };
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [saveNow]);

  const scheduleSave = useCallback(() => {
    const now = Date.now();
    if (!dirty.current) dirtySince.current = now;
    dirty.current = true;
    setSaveState('waiting');
    window.clearTimeout(timer.current);
    // Someone typing without a pause still gets saved every few seconds.
    const wait = Math.max(0, Math.min(SAVE_AFTER_MS, dirtySince.current + SAVE_AT_LEAST_EVERY_MS - now));
    timer.current = window.setTimeout(() => void saveNow(), wait);
  }, [saveNow]);

  // Every change is also kept on this device at once: if the page closes or the connection
  // drops before it reaches the server, it is recovered the next time the portfolio opens.
  useEffect(() => {
    if (!user || !content || !dirty.current) return;
    try {
      const draft: Draft = { at: Date.now(), content: compactPortfolio(content), visibility, base: fingerprint(lastSaved.current) };
      localStorage.setItem(draftKey(user.id), JSON.stringify(draft));
    } catch { /* full or private storage: the server save still runs */ }
  }, [content, visibility, user]);

  // Leaving: switching app, locking the phone or closing the tab sends what is pending
  // straight away, and the browser asks before closing while something is still on its way.
  useEffect(() => {
    const flush = () => { if (dirty.current) void saveNow({ leaving: true }); };
    const hidden = () => { if (document.visibilityState === 'hidden') flush(); };
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty.current && !inFlight.current) return;
      flush();
      event.preventDefault();
      event.returnValue = '';
    };
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', warn);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', warn);
      if (dirty.current) void saveNow();
    };
  }, [saveNow]);

  const history = useHistory<PortfolioContent>();
  const worksNow = useRef(works);
  worksNow.current = works;

  /** Changes with the same `tag` in a row (letters in one box, one pull of a corner) are undone together. */
  const change = (next: (current: PortfolioContent) => PortfolioContent, tag: string | null = typingTag()) => {
    const current = latest.current.content;
    const after = current && next(current);
    if (!current || !after || after === current) return;
    history.note(current, tag);
    put(after);
  };

  const put = (after: PortfolioContent) => {
    const noted = withShapes(after, worksNow.current);
    latest.current.content = noted;
    setContent(noted);
    scheduleSave();
  };

  const travel = (way: 'undo' | 'redo') => {
    const current = latest.current.content;
    const found = current && history[way](current);
    if (!found) return;
    remember();
    put(found);
    setTouched((it) => {
      const section = it && found.sections.find((one) => one.id === it.section);
      if (!it || !section) return null;
      return 'work' in it && !(section.type === 'works' && section.items.some((item) => item.id === it.work)) ? null : it;
    });
  };
  const travelNow = useRef(travel);
  travelNow.current = travel;
  useEffect(() => {
    if (!editing) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setTouched(null); setDock('home'); return; }
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      event.preventDefault();
      travelNow.current(key === 'y' || event.shiftKey ? 'redo' : 'undo');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing]);

  // Touching the page outside what was chosen lets go of it.
  useEffect(() => {
    if (!touched && dock === 'home') return;
    const away = (event: PointerEvent) => {
      const target = event.target as Element;
      if (target.closest('.pf-tile, [data-keep]:not(.pf-wall), [role="dialog"], [data-sonner-toaster]')) return;
      setTouched(null);
      if (!target.closest('.pf-wall')) setDock('home');
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [touched, dock]);

  const updateSection = (id: string, next: (section: Section) => Section, tag?: string) =>
    change((current) => {
      const sections = current.sections.map((section) => (section.id === id ? next(section) : section));
      return sections.some((section, index) => section !== current.sections[index]) ? { ...current, sections } : current;
    }, tag);

  const updateItem = (sectionId: string, workId: string, patch: Partial<WorkPick>, gesture?: string) =>
    updateSection(sectionId, (section) => (section.type === 'works'
      ? { ...section, items: section.items.map((item) => (item.id === workId ? { ...item, ...patch } : item)) }
      : section), gesture);

  const updateInfo = (patch: Partial<PortfolioInfo>) => change((current) => ({ ...current, info: { ...current.info, ...patch } }));

  const chooseVisibility = (next: PortfolioVisibility) => {
    setVisibility(next);
    latest.current.visibility = next;
    scheduleSave();
    void saveNow();
  };

  // ---- Pictures waiting for the automatic check --------------------------------------

  const mediaStatus = useCallback((url: string): 'ok' | 'checking' | 'held' => {
    if (held.includes(url)) return 'held';
    return checked.includes(url) ? 'ok' : 'checking';
  }, [checked, held]);

  const waitingForCheck = useMemo(() => (mine && content ? mediaToCheck(content).some(({ url }) => !checked.includes(url) && !held.includes(url)) : false), [mine, content, checked, held]);

  useEffect(() => {
    if (!waitingForCheck || saveState !== 'saved') return;
    const started = Date.now();
    const poll = window.setInterval(async () => {
      if (Date.now() - started > CHECK_FOR_MS) { window.clearInterval(poll); return; }
      try {
        const record = await loadPortfolio(username);
        if (record?.mine) {
          setChecked(record.checked_media ?? []);
          setHeld(record.held_media ?? []);
        }
      } catch { /* the next round will tell */ }
    }, CHECK_EVERY_MS);
    return () => window.clearInterval(poll);
  }, [waitingForCheck, saveState, username]);

  // ---- Moving parts around ---------------------------------------------------------

  const sectionEls = useRef(new Map<string, HTMLElement>());
  const before = useRef<Map<string, number> | null>(null);
  const remember = () => {
    before.current = new Map([...sectionEls.current].map(([id, element]) => [id, element.getBoundingClientRect().top]));
  };
  // Each part glides from where it was to where it goes.
  useLayoutEffect(() => {
    const from = before.current;
    if (!from) return;
    before.current = null;
    sectionEls.current.forEach((element, id) => {
      const top = from.get(id);
      if (top === undefined) return;
      const shift = top - element.getBoundingClientRect().top;
      if (Math.abs(shift) < 1) return;
      element.animate([{ transform: `translateY(${shift}px)` }, { transform: 'translateY(0)' }], { duration: 420, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
    });
  }, [content?.sections]);

  const moveSection = (id: string, step: -1 | 1) => {
    remember();
    change((current) => {
      const index = current.sections.findIndex((section) => section.id === id);
      const target = index + step;
      if (index < 0 || target < 0 || target >= current.sections.length) return current;
      const sections = current.sections.slice();
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, sections };
    }, null);
    // The part that moves stays in sight.
    window.setTimeout(() => {
      const box = sectionEls.current.get(id)?.getBoundingClientRect();
      if (box && (box.top < 70 || box.top > window.innerHeight * 0.6)) window.scrollBy({ top: box.top - 110, behavior: 'smooth' });
    }, 440);
  };

  const removeSection = (id: string) => {
    setTouched(null);
    setLeaving((current) => new Set(current).add(id));
    window.setTimeout(() => {
      remember();
      change((current) => ({ ...current, sections: current.sections.filter((section) => section.id !== id) }), null);
      setLeaving((current) => { const next = new Set(current); next.delete(id); return next; });
    }, 260);
  };

  const addSection = (type: SectionType, title?: string) => {
    setDock('home');
    if ((latest.current.content?.sections.length ?? 0) >= LIMITS.sections) {
      toast(es ? 'El portfolio ya tiene todas las partes que caben.' : 'The portfolio already has all the parts it can hold.');
      return;
    }
    const section = newSection(type, lang, title);
    setFresh(section.id);
    change((current) => ({ ...current, sections: [...current.sections, section] }), null);
    window.setTimeout(() => sectionEls.current.get(section.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    if (type === 'works') window.setTimeout(() => setSheet({ pick: section.id }), 420);
  };

  // ---- Starting one ------------------------------------------------------------------

  const create = async (discipline: Discipline) => {
    if (!owner || creating) return;
    setCreating(discipline);
    try {
      const list = ownWorks ?? await loadOwnWorks(owner.id);
      const plain = makeDraft(discipline, owner as Profile, list, lang);
      const known = new Map(list.map((work) => [work.id, work]));
      await shapesOf(plain, known);
      const draft = withShapes(plain, known);
      const saved = await savePortfolio(draft, 'private');
      takeSaved(saved);
      setContent(saved.content);
      lastSaved.current = snapshot(saved.content, saved.visibility);
      setOwnWorks(list);
      history.clear();
      setWelcome(true);
      setStatus('ready');
      window.scrollTo({ top: 0 });
    } catch (error) {
      console.error('[Portfolio] Could not create:', error);
      toast.error(es ? 'No se ha podido crear. Inténtalo otra vez.' : 'Could not create it. Please try again.');
    } finally {
      setCreating(null);
    }
  };

  const goTo = (param: 'vista' | 'libro', value: string | null, { replace = true } = {}) => {
    const next = new URLSearchParams(search);
    if (value === null) next.delete(param); else next.set(param, value);
    const query = next.toString();
    navigate({ search: query ? `?${query}` : '' }, { replace, preventScrollReset: true });
  };

  /** Between touching it and seeing it as others do, what is on screen stays where it is. */
  const mainRef = useRef<HTMLElement>(null);
  const modeAnchor = useRef<{ id: string; top: number } | null>(null);
  const seeAs = (visitor: boolean) => {
    if (visitor) void saveNow();
    setTouched(null);
    setDock('home');
    const found = [...sectionEls.current.entries()]
      .map(([id, el]) => ({ id, rect: el.getBoundingClientRect() }))
      .sort((a, b) => a.rect.top - b.rect.top)
      .find(({ rect }) => rect.bottom > 80);
    modeAnchor.current = found && window.scrollY > 0 ? { id: found.id, top: found.rect.top } : null;
    goTo('vista', visitor ? 'visitante' : null);
  };
  const openedBook = useRef(false);
  const wasEditing = useRef(editing);
  useLayoutEffect(() => {
    if (wasEditing.current === editing) return;
    wasEditing.current = editing;
    const anchor = modeAnchor.current;
    modeAnchor.current = null;
    if (printing) return;
    const element = anchor ? sectionEls.current.get(anchor.id) : undefined;
    if (anchor && element) window.scrollBy({ top: element.getBoundingClientRect().top - anchor.top });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    mainRef.current?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
  }, [editing, printing]);

  // On paper it is what others see, however it is printed: from the button or from the browser's menu.
  useEffect(() => {
    if (!ownerUi) return;
    const paper = () => flushSync(() => setPrinting(true));
    const screen = () => setPrinting(false);
    window.addEventListener('beforeprint', paper);
    window.addEventListener('afterprint', screen);
    return () => { window.removeEventListener('beforeprint', paper); window.removeEventListener('afterprint', screen); };
  }, [ownerUi]);

  const print = async () => {
    flushSync(() => setPrinting(true));
    // Every picture has to be there before the page goes to paper, also the ones further down.
    const pictures = [...(mainRef.current?.querySelectorAll('img') ?? [])];
    pictures.forEach((image) => { image.loading = 'eager'; });
    await Promise.race([
      Promise.all(pictures.map((image) => image.decode().catch(() => undefined))),
      new Promise((resolve) => window.setTimeout(resolve, 8000)),
    ]);
    window.print();
    // Browsers that do not say when they finish.
    window.setTimeout(() => setPrinting(false), 1500);
  };

  // ---- What shows ------------------------------------------------------------------------

  const view = (asVisitor || printing) && content ? publicView(content, checked) : content;
  const heroWork = view?.info.heroWork ? works.get(view.info.heroWork) : undefined;
  const heroPicture = view?.info.heroImage ?? (heroWork ? workPicture(heroWork) : null);
  const heroStatus = view?.info.heroImage ? mediaStatus(view.info.heroImage) : 'ok';
  // A visitor who came with the private link keeps it, so a printed copy still opens.
  const link = owner ? portfolioLink(owner.username, mine ? visibility : key ? 'link' : 'public', mine ? shareKey : key) : '';

  const shownSections = (view?.sections ?? []).filter((section) => editing || (!section.hidden && !isEmptySection(section) && !(section.type === 'works' && !section.items.some((item) => works.has(item.id)))));

  if (status === 'loading') {
    return (
      <div className="pf-shell pf-shell--plain">
        <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-7 w-7 animate-spin opacity-50" /></div>
      </div>
    );
  }

  if (status === 'none' || status === 'error' || !owner) {
    return (
      <div className="pf-shell pf-shell--plain">
        <TopBar es={es} owner={owner} />
        <main className="page-enter mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
          <p className="text-lg font-light">
            {status === 'error'
              ? (es ? 'No se ha podido abrir el portfolio.' : 'The portfolio could not be opened.')
              : key
                ? (es ? 'Este enlace ya no funciona. Pide uno nuevo a quien te lo mandó.' : 'This link no longer works. Ask whoever sent it for a new one.')
                : (es ? 'Este portfolio no es público.' : 'This portfolio is not public.')}
          </p>
          {owner && (
            <Link to={`/u/${owner.username}`} className="mt-4 text-sm underline underline-offset-4 opacity-70">
              {es ? `Ver el perfil de ${owner.display_name || owner.username}` : `See ${owner.display_name || owner.username}'s profile`}
            </Link>
          )}
        </main>
      </div>
    );
  }

  if (status === 'create') {
    return (
      <div className="pf-shell pf-shell--plain">
        <TopBar es={es} owner={owner} />
        <main className="page-enter mx-auto max-w-2xl px-5 pb-24 pt-10 sm:pt-16">
          <p className="text-xs uppercase tracking-[0.25em] opacity-60">Portfolio</p>
          <h1 className="mt-3 text-3xl font-light tracking-tight sm:text-4xl">{es ? 'Tu portfolio, listo en un minuto' : 'Your portfolio, ready in a minute'}</h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed opacity-70">
            {es
              ? 'Elige qué haces y te lo dejamos montado con lo que ya tienes en MAKWIN: tus obras, tu bio y tus enlaces. Luego lo cambias a tu gusto. Hasta que no lo compartas, solo lo ves tú.'
              : 'Choose what you do and we set it up with what you already have on MAKWIN: your works, bio and links. Then make it yours. Until you share it, only you can see it.'}
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {DISCIPLINES.map((discipline) => {
              const info = DISCIPLINE_INFO[discipline];
              return (
                <button
                  key={discipline}
                  type="button"
                  disabled={!!creating}
                  onClick={() => create(discipline)}
                  className="pf-discipline ios-press"
                  data-busy={creating === discipline || undefined}
                >
                  <span className="pf-discipline-name">{es ? info.es : info.en}</span>
                  <span className="pf-discipline-parts">{disciplineHint(discipline, es)}</span>
                  {creating === discipline && <Loader2 className="pf-discipline-wait h-4 w-4 animate-spin" />}
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  if (!content) return null;
  const design = content.design;
  const hungIn = (section: Section) => (section.type === 'works'
    ? section.items.flatMap((item) => { const work = works.get(item.id); return work ? [{ item, work }] : []; })
    : []);
  const walls = shownSections.filter((section) => !section.hidden).map(hungIn).filter((hung) => hung.length > 0);
  const canRead = walls.reduce((sum, hung) => sum + hung.length, 0) > 1;
  const openBook = () => { openedBook.current = true; goTo('libro', '1', { replace: false }); };
  // Opened here, closing goes back (as the phone's back button does); from a link, it just leaves the book.
  const closeBook = () => {
    if (openedBook.current) { openedBook.current = false; navigate(-1); } else goTo('libro', null);
  };

  const touchedSection = touched ? content.sections.find((section) => section.id === touched.section) : undefined;
  const touchedAt = touchedSection ? content.sections.indexOf(touchedSection) : -1;
  const touchedWall = touchedSection ? hungIn(touchedSection) : [];
  const touchedWorkAt = touched && 'work' in touched ? touchedWall.findIndex((it) => it.item.id === touched.work) : -1;
  const firstWall = content.sections.find((section) => section.type === 'works');
  const pictures = content.sections.flatMap(hungIn).map((it) => workPicture(it.work)).filter((url): url is string => !!url);
  const suggestions = editing ? suggestedParts(content, lang) : [];

  const stepWork = (step: -1 | 1) => {
    if (!touched || touchedWorkAt < 0) return;
    const swap = touchedWall[touchedWorkAt + step];
    if (!swap) return;
    updateSection(touched.section, (section) => {
      if (section.type !== 'works') return section;
      const items = section.items.slice();
      const a = items.findIndex((item) => item.id === touchedWall[touchedWorkAt].item.id);
      const b = items.findIndex((item) => item.id === swap.item.id);
      [items[a], items[b]] = [items[b], items[a]];
      return { ...section, items };
    });
  };

  return (
    <div className="pf-shell" data-style={design.style} data-tone={design.tone} data-accent={design.accent}
      style={design.tone === 'obra' && design.color ? ({ '--pf-bg': design.color } as CSSProperties) : undefined}>
      {design.tone === 'obra' && design.color && <style>{`@media print{@page{background:${design.color}}html:has(.pf-shell){background:${design.color} !important}}`}</style>}
      <TopBar es={es} owner={owner}>
        {editing && (
          <>
            <SaveDot es={es} state={saveState} />
            <TopButton label={es ? 'Deshacer' : 'Undo'} disabled={!history.can.undo} onClick={() => travel('undo')}><Undo2 /></TopButton>
            <TopButton label={es ? 'Rehacer' : 'Redo'} disabled={!history.can.redo} onClick={() => travel('redo')}><Redo2 /></TopButton>
          </>
        )}
        {canRead && <TopButton label={es ? 'Ver como libro' : 'See as a book'} text={editing ? undefined : (es ? 'Ver como libro' : 'See as a book')} onClick={openBook}><BookOpen /></TopButton>}
        {editing && <TopButton label={es ? 'Ver como lo ven los demás' : 'See it as others do'} onClick={() => seeAs(true)}><Eye /></TopButton>}
      </TopBar>

      <main ref={mainRef} className="pf-page" data-editing={editing || undefined}>
        <PortfolioHero
          es={es}
          editing={editing}
          name={name}
          avatar={owner.avatar_url}
          info={(view ?? content).info}
          picture={heroPicture}
          pictureStatus={heroStatus}
          onInfo={updateInfo}
          onChoosePicture={() => setSheet('cover')}
        />

        {editing && welcome && (
          <p className="pf-welcome">{es ? 'Ya está montado. Toca una obra para cambiar su tamaño, mantenla pulsada para moverla y toca cualquier texto para escribir.' : 'It is all set up. Touch a work to change its size, hold it to move it, and touch any text to write.'}</p>
        )}

        {shownSections.map((section) => (
          <section
            key={section.id}
            ref={(element) => { if (element) sectionEls.current.set(section.id, element); else sectionEls.current.delete(section.id); }}
            className="pf-section"
            data-type={section.type}
            data-print={keepsTogetherOnPaper(section) ? 'whole' : 'flow'}
            data-hidden={(editing && section.hidden) || undefined}
            data-leaving={leaving.has(section.id) || undefined}
            data-fresh={fresh === section.id || undefined}
            data-touched={(touchedSection === section && touchedWorkAt < 0) || undefined}
            aria-label={section.title}
          >
            {editing ? (
              <div className="pf-section-head">
                <h2 className="pf-section-title">
                  <Field
                    multiline
                    oneLine
                    value={section.title}
                    maxLength={LIMITS.title}
                    label={es ? 'Título de la parte' : 'Part title'}
                    placeholder={es ? 'Sin título' : 'No title'}
                    onChange={(title) => updateSection(section.id, (current) => ({ ...current, title }))}
                  />
                </h2>
                {section.hidden && <span className="pf-hidden-note pf-fade-in">{es ? 'Oculta' : 'Hidden'}</span>}
                <button type="button" className="pf-more ios-press tap-area" data-keep="" aria-pressed={touchedSection === section && touchedWorkAt < 0}
                  aria-label={es ? `Mover, ocultar o quitar «${section.title}»` : `Move, hide or remove “${section.title}”`}
                  onClick={() => setTouched((current) => (current?.section === section.id && !('work' in current) ? null : { section: section.id }))}>
                  <Ellipsis className="h-5 w-5" />
                </button>
              </div>
            ) : (
              section.title && <h2 className="pf-section-title">{section.title}</h2>
            )}
            <SectionBody
              es={es}
              editing={editing}
              section={section}
              update={(next) => updateSection(section.id, next)}
              works={works}
              onPickWorks={() => setSheet({ pick: section.id })}
              selected={touched && 'work' in touched && touched.section === section.id ? touched.work : null}
              onSelect={(id) => { setDock('home'); setTouched(id ? { work: id, section: section.id } : null); }}
              onItem={(id, patch, gesture) => updateItem(section.id, id, patch, gesture)}
              mediaStatus={mediaStatus}
              userId={user?.id ?? null}
            />
          </section>
        ))}

        {suggestions.length > 0 && (
          <div className="pf-suggest">
            <p>{es ? 'También puedes añadir' : 'You can also add'}</p>
            <div>
              {suggestions.map(({ type, title }) => (
                <button key={`${type}:${title}`} type="button" className="pf-suggest-chip ios-press" onClick={() => addSection(type, title)}><Plus className="h-4 w-4" />{title}</button>
              ))}
            </div>
          </div>
        )}

        <footer className="pf-footer">
          <p className="pf-print-only">{link.replace(/^https?:\/\//, '')}</p>
          <div className="pf-footer-row">
            <Link to={`/u/${owner.username}`} className="pf-footer-link">{es ? 'Perfil en MAKWIN' : 'Profile on MAKWIN'}</Link>
            {!ownerUi && (
              <Link to={myProfile ? `/p/${myProfile.username}` : '/registro'} className="pf-footer-link pf-footer-make">
                {es ? 'Crea tu portfolio' : 'Make your portfolio'}
              </Link>
            )}
          </div>
          <a href="https://www.makwin.art" className="pf-brand" aria-label="MAKWIN portfolio">
            <span className="pf-brand-word">makwin</span>
            <span className="pf-brand-rule" aria-hidden="true" />
            <span className="pf-brand-sub">portfolio</span>
          </a>
        </footer>
      </main>

      {asVisitor && !asBook && (
        <div className="pf-dock2">
          <div className="pf-dock2-bar pf-visitor-bar">
            <span><Eye className="h-4 w-4 shrink-0" />{es ? 'Así lo ven los demás' : 'This is what others see'}</span>
            <button type="button" className="pf-panel-done ios-press" onClick={() => seeAs(false)}>{es ? 'Volver' : 'Back'}</button>
          </div>
        </div>
      )}

      {editing && (
        <PortfolioDock
          es={es}
          mode={dock}
          onMode={(next) => { setTouched(null); setDock(next); }}
          visibility={visibility}
          design={design}
          onDesign={(next) => change((current) => ({ ...current, design: next }), null)}
          onShare={() => setSheet('share')}
          hasWall={!!firstWall}
          onWorks={(apart) => {
            setDock('home');
            if (firstWall && !apart) setSheet({ pick: firstWall.id });
            else addSection('works', apart ? (es ? 'Otra serie' : 'New series') : undefined);
          }}
          onAdd={(type) => addSection(type)}
          onCover={() => { setDock('home'); setSheet('cover'); }}
          pictures={pictures}
          work={touchedWorkAt >= 0 ? { hung: touchedWall[touchedWorkAt], first: touchedWorkAt === 0, last: touchedWorkAt === touchedWall.length - 1 } : null}
          onSize={(size) => touched && 'work' in touched && updateItem(touched.section, touched.work, { size })}
          onStep={stepWork}
          onName={() => {
            if (!touched || !('work' in touched)) return;
            const box = document.querySelector<HTMLTextAreaElement>(`[data-tile="${touched.work}"] textarea`);
            box?.focus();
            box?.select();
          }}
          onRemoveWork={() => {
            if (!touched || !('work' in touched)) return;
            const { section: sectionId, work } = touched;
            setTouched(null);
            const element = document.querySelector<HTMLElement>(`[data-tile="${work}"] .pf-tile-art`);
            element?.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.8)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
            window.setTimeout(() => updateSection(sectionId, (section) => (section.type === 'works' ? { ...section, items: section.items.filter((item) => item.id !== work) } : section)), 190);
          }}
          section={touchedSection && touchedWorkAt < 0 ? { section: touchedSection, first: touchedAt === 0, last: touchedAt === content.sections.length - 1 } : null}
          onMoveSection={(step) => touched && moveSection(touched.section, step)}
          onHideSection={() => touched && updateSection(touched.section, (section) => ({ ...section, hidden: !section.hidden || undefined }))}
          onRemoveSection={() => touched && removeSection(touched.section)}
          onDone={() => { setTouched(null); setDock('home'); }}
        />
      )}

      {asBook && canRead && !printing && (
        <Book es={es} name={content.info.name || name} info={(view ?? content).info} walls={walls} onClose={closeBook} />
      )}

      {sheet === 'share' && (
        <ShareSheet
          es={es}
          visibility={visibility}
          link={link}
          onVisibility={chooseVisibility}
          onPrint={print}
          onPreview={() => seeAs(true)}
          onClose={() => setSheet(null)}
          onRenewKey={async () => { takeSaved(await renewShareKey()); }}
          onDelete={async () => {
            window.clearTimeout(timer.current);
            dirty.current = false;
            await deletePortfolio();
            if (user) forgetDraft(user.id);
            lastSaved.current = '';
            setSheet(null);
            history.clear();
            setTouched(null);
            setContent(null);
            setStatus('create');
            toast.success(es ? 'Portfolio borrado' : 'Portfolio deleted');
          }}
        />
      )}
      {sheet === 'cover' && user && (
        <CoverSheet
          es={es}
          works={ownWorks ?? []}
          userId={user.id}
          current={{ work: content.info.heroWork, image: content.info.heroImage }}
          onChoose={({ work, image }) => { updateInfo({ heroWork: work, heroImage: image }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet && typeof sheet === 'object' && (
        <WorkPickerSheet
          es={es}
          works={ownWorks ?? []}
          chosen={(() => {
            const section = content.sections.find((it) => it.id === sheet.pick);
            return section?.type === 'works' ? section.items.map((item) => item.id) : [];
          })()}
          onClose={() => setSheet(null)}
          onDone={(ids) => updateSection(sheet.pick, (current) => {
            if (current.type !== 'works') return current;
            const had = new Map(current.items.map((item) => [item.id, item]));
            const sizes = startingSizes(had.size ? 0 : ids.length);
            return { ...current, items: ids.map((id, index) => had.get(id) ?? { id, note: '', size: sizes[index] }) };
          })}
        />
      )}
    </div>
  );
}

function disciplineHint(discipline: Discipline, es: boolean): string {
  const hints: Record<Discipline, [string, string]> = {
    musica: ['Temas, créditos, directos, prensa', 'Tracks, credits, live shows, press'],
    visual: ['Statement, obras, exposiciones, premios', 'Statement, works, exhibitions, awards'],
    piezas: ['Piezas, encargos, premios, formación', 'Pieces, commissions, awards, education'],
    fotografia: ['Proyectos, clientes, exposiciones', 'Projects, clients, exhibitions'],
    escritura: ['Textos, publicaciones, lecturas', 'Writing, publications, readings'],
    audiovisual: ['Reel, trabajos, créditos, festivales', 'Reel, work, credits, festivals'],
    otro: ['Sobre ti, obras, trayectoria', 'About you, works, track record'],
  };
  return hints[discipline][es ? 0 : 1];
}

/** Notes down the shape of each picture once it is known, so the wall is right from the first moment next time. */
function withShapes(content: PortfolioContent, works: Map<string, PortfolioWork>): PortfolioContent {
  let changed = false;
  const sections = content.sections.map((section) => {
    if (section.type !== 'works') return section;
    let touched = false;
    const items = section.items.map((item) => {
      const work = works.get(item.id);
      if (!work || !workPicture(work) || !shapeKnown(work, {})) return item;
      const ratio = Math.round(ratioOf(work) * 1000) / 1000;
      if (item.ratio === ratio || ratio < 0.1 || ratio > 10) return item;
      touched = true;
      return { ...item, ratio };
    });
    if (!touched) return section;
    changed = true;
    return { ...section, items };
  });
  return changed ? { ...content, sections } : content;
}

/** Asks every picture of a new portfolio for its shape, for two seconds at most. */
async function shapesOf(content: PortfolioContent, works: Map<string, PortfolioWork>): Promise<void> {
  const urls = content.sections.flatMap((section) => (section.type === 'works' ? section.items : []))
    .map((item) => works.get(item.id)).map((work) => work && workPicture(work)).filter((url): url is string => !!url);
  await Promise.race([
    Promise.all(urls.map((url) => measureRatio(smallUrl(url), url))),
    new Promise((resolve) => window.setTimeout(resolve, 2000)),
  ]);
}

function TopBar({ es, owner, children }: { es: boolean; owner: PublicProfile | null; children?: ReactNode }) {
  return (
    <div className="pf-top">
      <Link to={owner ? `/u/${owner.username}` : '/galeria'} className="pf-top-back ios-press" aria-label={es ? 'Volver al perfil' : 'Back to the profile'}>
        <ArrowLeft className="h-4 w-4" />
        <span className="pf-top-mark">makwin</span>
      </Link>
      {children && <div className="pf-top-tools" data-keep="">{children}</div>}
    </div>
  );
}

function TopButton({ label, text, disabled, onClick, children }: { label: string; text?: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="pf-top-button ios-press" data-text={text ? '' : undefined} aria-label={label} title={text ? undefined : label} disabled={disabled} onClick={onClick}>
      {children}
      {text && <span>{text}</span>}
    </button>
  );
}

function SaveDot({ es, state }: { es: boolean; state: SaveState }) {
  const text = state === 'saved' ? (es ? 'Guardado' : 'Saved') : state === 'error' ? (es ? 'Sin guardar' : 'Not saved') : (es ? 'Guardando' : 'Saving');
  return (
    <span className="pf-save" data-state={state} role="status" aria-live="polite" title={text}>
      <span className="pf-save-dot" aria-hidden="true" />
      <span key={text} className="pf-save-text pf-fade-in">{text}</span>
    </span>
  );
}
