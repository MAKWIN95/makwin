import { useEffect, useLayoutEffect, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, CircleHelp, Clapperboard, ImagePlus, Images, Loader2, Mic, Music, X } from 'lucide-react';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { prepareImage, readImage } from '@/lib/compress-image';
import { DEFAULT_FRAME, framePhoto, frameRatio, needsFraming, NO_EDIT, type FrameStyle, type PhotoEdit } from '@/lib/frame-photo';
import { DEFAULT_POEM_FONT, isProse, loadPoemFont, poemFontStyle, POEM_FONTS } from '@/lib/poem-fonts';
import { supabase } from '@/lib/supabase';
import { UploadRefused, uploadWorkFile } from '@/lib/work-storage';
import { useAuth } from '@/lib/AuthContext';
import { useI18n } from '@/lib/i18n';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AuthModal from '@/components/AuthModal';
import GuestActions from '@/components/GuestActions';
import AppHead from '@/components/AppHead';
import photosDark from '@/assets/nueva-obra/fotos-oscuro.webp';
import photosLight from '@/assets/nueva-obra/fotos-claro.webp';
import cameraDark from '@/assets/nueva-obra/camara-oscuro.webp';
import cameraLight from '@/assets/nueva-obra/camara-claro.webp';
import poemDark from '@/assets/nueva-obra/poema-oscuro.webp';
import poemLight from '@/assets/nueva-obra/poema-claro.webp';
import poemWideDark from '@/assets/nueva-obra/poema-ancho-oscuro.webp';
import poemWideLight from '@/assets/nueva-obra/poema-ancho-claro.webp';
import videoDark from '@/assets/nueva-obra/video-oscuro.webp';
import videoLight from '@/assets/nueva-obra/video-claro.webp';
import PhotoEditor from '@/components/PhotoEditor';
import UploadThumbs, { type UploadMedia } from '@/components/UploadThumbs';
import { Switch } from '@/components/ui/switch';
import Reveal from '@/components/Reveal';
import WhatToUploadSheet from '@/components/WhatToUploadSheet';
import { maxText } from '@shared/work-text';
import { RULES_LINK, WHAT_TO_UPLOAD } from '@/lib/what-to-upload';
import { cn, normalizeHashtags, splitHashtags } from '@/lib/utils';
import { toast } from 'sonner';
import { track as countEvent } from '@/lib/analytics';
import { holdUpdates } from '@/lib/app-update';

// Room for a full song in good MP3/AAC and about a minute of phone video in 1080p:
// the free storage holds a thousand photos, so one file must not eat fifty of them.
const MAX_AUDIO_MB = 20;
const MAX_VIDEO_MB = 25;
const MAX_PHOTOS = 10;
const PARALLEL_UPLOADS = 3;
const SELLABLE_TYPES = ['pintura', 'cancion'];
// What the server keeps of each text. Said before publishing: a poem must never be cut in silence.
const MAX_LYRICS = 20000;

// What was picked decides the rest: photos become a carousel, one video or one
// audio stands alone, and a poem starts from its text.
type Kind = 'photos' | 'video' | 'audio' | 'poem';
// On a phone, like Instagram: first the work itself (edit), then what you say about it (details).
// On a computer both are side by side.
type Step = 'edit' | 'details';
type Progress = { step: 'preparing' | 'uploading'; done: number; total: number } | { step: 'publishing' } | null;

/** The work someone was preparing when they left this page (to sign in, or with the phone's back button): it waits here, in memory, for them to come back. */
interface Draft {
  /** Whose it is; nobody's yet when a guest prepared it. */
  owner: string | null;
  /** What already went up, so that publishing again never makes a second copy. */
  sent: Map<string, string>;
  kind: Kind; photos: UploadMedia[]; frame: FrameStyle; edits: Record<string, PhotoEdit>; media: UploadMedia | null; cover: UploadMedia | null;
  workType: string; title: string; description: string; lyrics: string; tags: string[]; isForSale: boolean; price: string; poemFontId: string;
}
let waiting: Draft | null = null;
const KEPT_MS = 20 * 60 * 1000;
const letGo = (draft: Draft) => [...draft.photos, draft.media, draft.cover].forEach((item) => item && URL.revokeObjectURL(item.url));
// On a phone «details» has its own place in the browser's history, so that «back» goes to the work and not out of it.
const onDetailsEntry = () => window.history.state?.pasoObra === 'datos';

const newMedia = (file: File): UploadMedia => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) });
const extensionOf = (file: File) => file.name.split('.').pop();
const notify = (message: string) => toast.error(message, { position: 'top-center' });
// Each account sees what belongs on MAKWIN once on each device, before its first upload there.
const rulesSeenKey = (userId: string) => `makwin:que-subir:${userId}`;

async function inParallel<T>(tasks: Array<() => Promise<T>>): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const position = next++;
      results[position] = await tasks[position]();
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, worker));
  return results;
}

export default function UploadWork() {
  const { guest } = useRequireAuth({ guests: true });
  const { user, profile } = useAuth();
  const { language } = useI18n();
  const navigate = useNavigate();
  const es = language === 'es';

  const [draft] = useState(() => (waiting && (!waiting.owner || waiting.owner === user?.id) ? waiting : null));
  const [kind, setKind] = useState<Kind | null>(draft?.kind ?? null);
  const [photos, setPhotos] = useState<UploadMedia[]>(draft?.photos ?? []);
  const [selected, setSelected] = useState(0);
  const [frame, setFrame] = useState<FrameStyle>(draft?.frame ?? DEFAULT_FRAME);
  const [edits, setEdits] = useState<Record<string, PhotoEdit>>(draft?.edits ?? {});
  const [media, setMedia] = useState<UploadMedia | null>(draft?.media ?? null);
  const [cover, setCover] = useState<UploadMedia | null>(draft?.cover ?? null);
  const [workType, setWorkType] = useState(draft?.workType ?? '');
  const [title, setTitle] = useState(draft?.title ?? '');
  const [description, setDescription] = useState(draft?.description ?? '');
  const [lyrics, setLyrics] = useState(draft?.lyrics ?? '');
  const [tags, setTags] = useState<string[]>(draft?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [isForSale, setIsForSale] = useState(draft?.isForSale ?? false);
  const [price, setPrice] = useState(draft?.price ?? '');
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState<Progress>(null);
  const [poemFontId, setPoemFontId] = useState(draft?.poemFontId ?? DEFAULT_POEM_FONT);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [step, setStep] = useState<Step>(() => (draft && onDetailsEntry() ? 'details' : 'edit'));
  const [stepMotion, setStepMotion] = useState<'forward' | 'back' | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [askAccount, setAskAccount] = useState(false);

  const pickInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const startVideoInput = useRef<HTMLInputElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  // A failed publish can be retried without sending the same files again.
  const uploaded = useRef(draft?.sent ?? new Map<string, string>());
  const previews = useRef(new Set<string>());

  const track = (item: UploadMedia) => {
    previews.current.add(item.url);
    return item;
  };

  // Leaving this page, whichever way, keeps the work in memory until they come back.
  const now = useRef<Draft | null>(null);
  now.current = kind ? { owner: user?.id ?? null, sent: uploaded.current, kind, photos, frame, edits, media, cover, workType, title, description, lyrics, tags: normalizeHashtags([...tags, tagDraft]), isForSale, price, poemFontId } : null;
  const words = useRef({ kept: '', failed: '' });
  words.current = {
    kept: es ? 'Tu obra te espera en «Subir obra», tal como la has dejado.' : 'Your work is waiting in “Upload work”, just as you left it.',
    failed: es ? 'Tu obra no se ha podido subir, pero no se ha perdido: te espera en «Subir obra».' : 'Your work could not be uploaded, but it is not lost: it is waiting in “Upload work”.',
  };
  const signingIn = useRef(false);
  // While it is being sent the page can be left: it is published all the same, without dragging anybody back.
  const publishing = useRef(false);
  const published = useRef(false);
  const gone = useRef(false);
  useLayoutEffect(() => {
    gone.current = false;
    if (waiting && !draft) letGo(waiting);
    // Back from signing in: its pictures belong to this page again.
    if (draft) [...draft.photos, draft.media, draft.cover].forEach((item) => item && previews.current.add(item.url));
    waiting = null;
    holdUpdates(0);
    const urls = previews.current;
    return () => {
      gone.current = true;
      if (publishing.current) return;
      if (!now.current || published.current) {
        urls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }
      waiting = now.current;
      holdUpdates(KEPT_MS);
      if (!signingIn.current) toast(words.current.kept, { position: 'top-center' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Closing or reloading with a work half prepared: the browser asks first. Let go of before the
  // next page is drawn, so publishing never brings the question up.
  useLayoutEffect(() => {
    if (!kind) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [kind]);

  useEffect(() => {
    if (kind) window.scrollTo({ top: 0 });
  }, [kind]);

  // The phone's back (and forward) buttons move between the work and its details.
  useEffect(() => {
    const moved = () => {
      if (!kind || publishing.current || window.location.pathname !== '/subir-obra') return;
      slideTo(onDetailsEntry() ? 'details' : 'edit');
    };
    window.addEventListener('popstate', moved);
    return () => window.removeEventListener('popstate', moved);
  });

  const goStep = (next: Step) => {
    if (next === step || leaving) return;
    if (next === 'edit' && onDetailsEntry()) { window.history.back(); return; }
    if (next === 'details' && !onDetailsEntry()) window.history.pushState({ ...window.history.state, pasoObra: 'datos' }, '');
    slideTo(next);
  };

  /** Phone only: the current step slides out and the next one slides in from its side. */
  const slideTo = (next: Step) => {
    if (next === step || leaving) return;
    setLeaving(true);
    window.setTimeout(() => {
      setLeaving(false);
      setStepMotion(next === 'details' ? 'forward' : 'back');
      setStep(next);
      window.scrollTo({ top: 0 });
    }, 160);
  };

  useEffect(() => {
    if (!user) return;
    let seen = false;
    try { seen = localStorage.getItem(rulesSeenKey(user.id)) === '1'; } catch { /* private mode: show it */ }
    if (!seen) setShowRules(true);
  }, [user?.id]);

  const closeRules = () => {
    setShowRules(false);
    if (!user) return;
    try { localStorage.setItem(rulesSeenKey(user.id), '1'); } catch { /* nothing to remember */ }
  };


  const fileProblem = (file: File): string | null => {
    const mb = file.size / 1024 / 1024;
    if (file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif')) return es ? 'Los GIF no están permitidos. Usa PNG, JPG o WebP.' : 'GIFs are not allowed. Use PNG, JPG or WebP.';
    if (file.type.startsWith('video/') && mb > MAX_VIDEO_MB) return es ? `El vídeo no puede superar ${MAX_VIDEO_MB} MB. Grábalo en 1080p o recórtalo un poco.` : `The video cannot exceed ${MAX_VIDEO_MB} MB. Record it in 1080p or trim it a little.`;
    if (file.type.startsWith('audio/') && mb > MAX_AUDIO_MB) return es ? `El audio no puede superar ${MAX_AUDIO_MB} MB. Expórtalo en MP3 o AAC en lugar de WAV.` : `The audio cannot exceed ${MAX_AUDIO_MB} MB. Export it as MP3 or AAC instead of WAV.`;
    return null;
  };

  const addPhotos = async (files: File[]) => {
    const valid: File[] = [];
    for (const file of files) {
      const problem = file.type.startsWith('image/') ? fileProblem(file) : (es ? `${file.name} no es una imagen.` : `${file.name} is not an image.`);
      if (problem) notify(problem);
      else valid.push(file);
    }
    const room = MAX_PHOTOS - photos.length;
    if (valid.length > room) notify(es ? `Un carrusel puede tener hasta ${MAX_PHOTOS} fotos.` : `A carousel can have up to ${MAX_PHOTOS} photos.`);
    const chosen = valid.slice(0, Math.max(0, room));
    const added: UploadMedia[] = [];
    // One at a time: a phone cannot hold several huge photos open at once.
    for (const [position, file] of chosen.entries()) {
      setProgress({ step: 'preparing', done: position, total: chosen.length });
      try {
        const ready = await prepareImage(file);
        const { naturalWidth: width, naturalHeight: height } = await readImage(ready);
        added.push({ ...track(newMedia(ready)), width, height });
      } catch {
        notify(es ? `No hemos podido abrir ${file.name}.` : `We could not open ${file.name}.`);
      }
    }
    setProgress(null);
    if (!added.length) return;
    setPhotos((current) => [...current, ...added]);
    setKind('photos');
  };

  const handleFiles = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    const first = files[0];
    if (!first) return;
    if (first.type.startsWith('image/')) {
      void addPhotos(files);
      return;
    }

    const isVideo = first.type.startsWith('video/');
    if (!isVideo && !first.type.startsWith('audio/')) {
      notify(es ? 'Ese tipo de archivo no se puede subir.' : 'That type of file cannot be uploaded.');
      return;
    }
    const problem = fileProblem(first);
    if (problem) {
      notify(problem);
      return;
    }
    setMedia(track(newMedia(first)));
    setKind(isVideo ? 'video' : 'audio');
    setWorkType(isVideo ? 'video' : 'cancion');
  };

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    handleFiles(event.dataTransfer.files);
  };

  const pickCover = async (list: FileList | null) => {
    const file = list?.[0];
    if (!file) return;
    const problem = file.type.startsWith('image/') ? fileProblem(file) : (es ? 'La portada tiene que ser una imagen.' : 'The cover must be an image.');
    if (problem) {
      notify(problem);
      return;
    }
    setProgress({ step: 'preparing', done: 0, total: 1 });
    try {
      setCover(track(newMedia(await prepareImage(file))));
    } catch {
      notify(es ? `No hemos podido abrir ${file.name}.` : `We could not open ${file.name}.`);
    }
    setProgress(null);
  };

  const pickRecital = (list: FileList | null) => {
    const file = list?.[0];
    if (!file) return;
    const problem = file.type.startsWith('audio/') ? fileProblem(file) : (es ? 'Tiene que ser un archivo de audio.' : 'It must be an audio file.');
    if (problem) {
      notify(problem);
      return;
    }
    setMedia(track(newMedia(file)));
  };

  // Only what can be sold online can be put up for sale: paintings and songs (beats), not photos or poems.
  const sellable = SELLABLE_TYPES.includes(workType);
  useEffect(() => {
    if (!sellable) setIsForSale(false);
  }, [sellable]);

  const startPoem = () => {
    setKind('poem');
    setWorkType('poema');
  };

  const startOver = () => {
    setKind(null);
    setPhotos([]);
    setSelected(0);
    setFrame(DEFAULT_FRAME);
    setEdits({});
    setMedia(null);
    setCover(null);
    setWorkType('');
    setStep('edit');
    setStepMotion(null);
    setConfirmDiscard(false);
    uploaded.current.clear();
  };

  const movePhoto = (from: number, to: number) => {
    setPhotos((current) => {
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setSelected(to);
  };

  const removePhoto = (index: number) => {
    const next = photos.filter((_, position) => position !== index);
    setPhotos(next);
    setSelected((current) => Math.min(current > index ? current - 1 : current, Math.max(0, next.length - 1)));
    if (!next.length) startOver();
  };

  const commitTag = () => {
    const added = normalizeHashtags(tagDraft);
    if (added.length) setTags((current) => Array.from(new Set([...current, ...added])));
    setTagDraft('');
  };

  const handleTagKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',' || event.key === ' ') {
      event.preventDefault();
      commitTag();
    } else if (event.key === 'Backspace' && !tagDraft) {
      setTags((current) => current.slice(0, -1));
    }
  };

  const uploadOnce = async (item: UploadMedia, path: string): Promise<string> => {
    const known = uploaded.current.get(item.id);
    if (known) return known;
    const publicUrl = await uploadWorkFile(item.file, path);
    uploaded.current.set(item.id, publicUrl);
    return publicUrl;
  };

  const missing = (): { message: string; field: string } | null => {
    if (!title.trim()) return { field: 'title', message: es ? 'Ponle un título a tu obra.' : 'Give your work a title.' };
    if (!workType) return { field: 'type', message: es ? 'Elige si es un cuadro o pieza, o una fotografía.' : 'Choose whether it is an art piece or a photograph.' };
    if (!(kind === 'poem' ? description : splitHashtags(description).text).trim()) {
      if (workType === 'poema' && kind === 'poem') return { field: 'description', message: es ? 'Escribe tu poema o relato.' : 'Write your poem or story.' };
      return { field: 'description', message: es ? 'Cuenta qué hay detrás de esta obra.' : 'Tell us what is behind this work.' };
    }
    const most = maxText(workType);
    const tooLong = (name: string, max: number, length: number) => (es ? `${name} pasa de ${max.toLocaleString('es-ES')} caracteres (tiene ${length.toLocaleString('es-ES')}). Acórtalo un poco para que no se corte.` : `${name} is over ${max.toLocaleString('en-GB')} characters (it has ${length.toLocaleString('en-GB')}). Shorten it a little so it is not cut.`);
    if (description.trim().length > most) return { field: 'description', message: tooLong(kind === 'poem' ? (es ? 'Tu texto' : 'Your text') : (es ? 'El texto' : 'The text'), most, description.trim().length) };
    if (workType === 'cancion' && lyrics.trim().length > MAX_LYRICS) return { field: 'lyrics', message: tooLong(es ? 'El texto de la letra' : 'The lyrics text', MAX_LYRICS, lyrics.trim().length) };
    if (workType === 'cancion' && !lyrics.trim()) return { field: 'lyrics', message: es ? 'Añade la letra de la canción.' : 'Add the song lyrics.' };
    if (sellable && isForSale && !(Number(price) > 0)) return { field: 'price', message: es ? 'Indica un precio mayor que cero.' : 'Enter a price above zero.' };
    return null;
  };

  // Every photo takes the chosen shape. A retry after a failure reuses what already went up.
  const paintPhotos = async (): Promise<UploadMedia[]> => {
    const first = photos[0];
    if (!first?.width || !first.height) return photos;
    const ratio = frameRatio(frame, { width: first.width, height: first.height });
    const result: UploadMedia[] = [];
    for (const [position, photo] of photos.entries()) {
      const edit = edits[photo.id] ?? NO_EDIT;
      if (!needsFraming({ width: photo.width!, height: photo.height! }, ratio, edit)) {
        result.push(photo);
        continue;
      }
      const id = `${photo.id}|${ratio}|${frame.fit}|${frame.border}|${edit.zoom}|${edit.x}|${edit.y}`;
      setProgress({ step: 'preparing', done: position, total: photos.length });
      result.push({ ...photo, id, file: uploaded.current.has(id) ? photo.file : await framePhoto(photo.file, ratio, frame, edit) });
    }
    return result;
  };

  /** It could not be sent and they are already somewhere else: it waits for them, unless another one does. */
  const keepForLater = () => {
    if (!now.current) return;
    if (waiting) letGo(now.current);
    else waiting = now.current;
    holdUpdates(KEPT_MS);
    notify(words.current.failed);
  };

  const publish = async () => {
    if (guest) {
      setAskAccount(true);
      return;
    }
    const problem = missing();
    if (problem) {
      notify(problem.message);
      // On a phone the missing field may be on the other step: go there first.
      const fieldStep: Step = problem.field === 'description' && kind === 'poem' ? 'edit' : 'details';
      const phone = window.matchMedia('(max-width: 1023px)').matches;
      if (phone && fieldStep !== step) goStep(fieldStep);
      window.setTimeout(() => {
        document.querySelector(`[data-field="${problem.field}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, phone && fieldStep !== step ? 260 : 0);
      return;
    }
    if (!user || publishing.current) return;
    publishing.current = true;

    // Hashtags are written in the description and shown apart, as tags. A poem keeps its own
    // tags line, since its description is the poem itself.
    const written = kind === 'poem'
      ? { text: description, tags: normalizeHashtags([...tags, tagDraft]) }
      : splitHashtags(description);

    const stamp = Date.now();
    let finalPhotos = photos;
    try {
      finalPhotos = await paintPhotos();
    } catch (err) {
      console.error('[UploadWork] Could not paint a photo:', err);
      publishing.current = false;
      if (gone.current) { keepForLater(); return; }
      setProgress(null);
      notify(es ? 'Una de las fotos se nos ha resistido. Quítala y vuelve a añadirla.' : 'One of the photos would not open. Remove it and add it again.');
      return;
    }
    const files = [...finalPhotos, ...(media ? [media] : []), ...(cover ? [cover] : [])];
    let done = 0;
    setProgress({ step: 'uploading', done, total: files.length });
    const send = async (item: UploadMedia, path: string) => {
      const url = await uploadOnce(item, path);
      done += 1;
      setProgress({ step: 'uploading', done, total: files.length });
      return url;
    };

    try {
      const photoUrls = await inParallel(finalPhotos.map((photo, position) => () => send(photo, `${user.id}/${stamp}-${position}.${extensionOf(photo.file)}`)));
      const mediaUrl = media ? await send(media, `${user.id}/${stamp}.${extensionOf(media.file)}`) : null;
      const coverUrl = cover ? await send(cover, `${user.id}/covers/${stamp}.${extensionOf(cover.file)}`) : null;

      setProgress({ step: 'publishing' });
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch('/api/publish-work', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          title,
          description: written.text,
          workType,
          fileUrl: photoUrls[0] ?? mediaUrl,
          extraImages: photoUrls.slice(1),
          coverUrl,
          lyrics,
          hashtags: written.tags,
          isForSale: sellable && isForSale,
          price: sellable && isForSale && price ? Number(price) : null,
          poemFont: workType === 'poema' ? poemFontId : null,
          language,
        }),
      });
      if (response.status === 401) throw new UploadRefused('session');
      if (response.status === 429) throw new UploadRefused('too_many');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      countEvent('obra-publicada', { tipo: workType, venta: sellable && isForSale ? 'sí' : 'no' });
      const { id } = await response.json();
      publishing.current = false;
      published.current = true;
      const see = (replace: boolean) => navigate(`/work/${id}`, { replace, state: { estreno: true } });
      if (gone.current) {
        previews.current.forEach((url) => URL.revokeObjectURL(url));
        toast.success(es ? `«${title.trim()}» ya está subida.` : `“${title.trim()}” is uploaded.`, { position: 'top-center', action: { label: es ? 'Verla' : 'See it', onClick: () => see(false) } });
        return;
      }
      // Its opening night waits there, for when the check has passed.
      see(onDetailsEntry());
    } catch (err: any) {
      console.error('[UploadWork] Could not publish:', err);
      publishing.current = false;
      if (gone.current) { keepForLater(); return; }
      setProgress(null);
      if (err instanceof UploadRefused) {
        notify(err.reason === 'session'
          ? (es ? 'Tu sesión ha caducado, pero tu obra sigue aquí. Inicia sesión en otra pestaña y vuelve a darle a Publicar.' : 'Your session has expired, but your work is still here. Sign in on another tab and press Publish again.')
          : (es ? 'Has publicado mucho en poco rato. Tu obra sigue aquí: prueba otra vez dentro de una hora.' : 'You have published a lot in a short time. Your work is still here: try again in an hour.'));
        return;
      }
      const tooBig = /exceeded|too large|payload/i.test(err?.message ?? '');
      notify(tooBig
        ? (es ? 'Algún archivo es demasiado grande.' : 'A file is too large.')
        : (es ? 'Tu obra aún no se ha publicado, pero sigue aquí. Mira tu conexión y vuelve a darle a Publicar.' : 'Your work is not published yet, but it is still here. Check your connection and press Publish again.'));
    }
  };

  const typeChips = kind === 'photos'
    ? [['pintura', es ? 'Cuadro o pieza' : 'Art piece'], ['fotografia', es ? 'Fotografía' : 'Photography']]
    : kind === 'audio'
      ? [['cancion', es ? 'Canción' : 'Song'], ['poema', es ? 'Texto recitado' : 'Spoken text']]
      : [];

  const fieldText = 'w-full bg-transparent text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] !outline-none';
  const section = 'px-5 py-4';

  const publishLabel = es ? 'Publicar' : 'Publish';
  const busy = !!progress;
  useBodyScrollLock(busy);

  useEffect(() => {
    if (workType === 'poema') POEM_FONTS.forEach((font) => loadPoemFont(font.id));
  }, [workType]);

  return (
    <div className="min-h-screen bg-[hsl(var(--background))]">
      {/* On a phone, choosing what to upload is an app-like page; once chosen, the bar is back. */}
      <div className={kind ? 'contents' : 'contents phone:hidden'}><Header hideSearch /></div>
      <input
        ref={pickInput}
        type="file"
        multiple
        accept={kind === 'photos' ? 'image/*' : 'image/*,video/*,audio/*'}
        className="hidden"
        data-testid="pick-files"
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = '';
        }}
      />
      <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={(event) => { void pickCover(event.target.files); event.target.value = ''; }} />
      <input ref={audioInput} type="file" accept="audio/*" className="hidden" onChange={(event) => { pickRecital(event.target.files); event.target.value = ''; }} />
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => { handleFiles(event.target.files); event.target.value = ''; }} />
      <input ref={startVideoInput} type="file" accept="video/*" className="hidden" onChange={(event) => { handleFiles(event.target.files); event.target.value = ''; }} />

      <main className="w-full page-enter">
        <div className={cn('sm:px-8 sm:py-10', !kind && 'px-4 py-6')}>
          {!kind ? (
            /* Like opening "new post" in a social app: where the work comes from, in big tiles. */
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={cn('create-start mx-auto max-w-2xl', dragOver && 'create-start--over')}
            >
              <AppHead title={es ? 'Nueva obra' : 'New work'}>
                <button type="button" className="ios-press" onClick={() => setShowRules(true)} aria-haspopup="dialog" aria-label={es ? '¿Qué puedo subir?' : 'What can I share?'}>
                  <CircleHelp />
                </button>
              </AppHead>

              {/* Our own objects, photographed in 3D (v1.1.50), each on its light and its dark table. */}
              <div className="create-tiles">
                <button type="button" onClick={() => pickInput.current?.click()} className="create-tile create-tile--photos" style={{ ['--i' as string]: 0 }}>
                  <TilePicture dark={photosDark} light={photosLight} />
                  <span className="create-tile-title">{es ? 'Fotos de tu obra' : 'Photos of your work'}</span>
                  <span className="create-tile-sub">{es ? `Hasta ${MAX_PHOTOS}` : `Up to ${MAX_PHOTOS}`}</span>
                </button>
                <button type="button" onClick={() => cameraInput.current?.click()} className="create-tile create-tile-camera" style={{ ['--i' as string]: 1 }}>
                  <TilePicture dark={cameraDark} light={cameraLight} />
                  <span className="create-tile-title">{es ? 'Cámara' : 'Camera'}</span>
                </button>
                <button type="button" onClick={startPoem} className="create-tile create-tile--poem" style={{ ['--i' as string]: 2 }}>
                  <TilePicture dark={poemDark} light={poemLight} className="create-tile-tall" />
                  <TilePicture dark={poemWideDark} light={poemWideLight} className="create-tile-wide" />
                  <span className="create-tile-title">{es ? 'Poema o relato' : 'Poem or story'}</span>
                </button>
                {/* Cinema, not everyday clips: the rules show up with the video itself (v1.1.46). */}
                <button type="button" onClick={() => startVideoInput.current?.click()} className="create-tile create-tile--video" style={{ ['--i' as string]: 3 }}>
                  <TilePicture dark={videoDark} light={videoLight} />
                  <span className="create-tile-title">{es ? 'Vídeo' : 'Video'}</span>
                  <span className="create-tile-sub">{es ? 'Corto, videoclip o videoarte' : 'Short film, music video or video art'}</span>
                </button>
              </div>

              <p className="create-drop-hint phone:hidden">
                {es ? 'También puedes arrastrar tus archivos a esta ventana.' : 'You can also drop your files on this window.'}
              </p>
              <p className="create-rules">
                {es ? 'MAKWIN es para obras, no para tu día a día.' : 'MAKWIN is for artworks, not your everyday life.'}{' '}
                <button type="button" onClick={() => setShowRules(true)} className="ios-press inline-flex items-center min-h-11 -my-3 text-[hsl(var(--foreground))] underline underline-offset-4 decoration-[hsl(var(--foreground)/0.3)]">
                  {es ? '¿Qué puedo subir?' : 'What can I share?'}
                </button>
              </p>
              {guest && (
                <div className="guest-note">
                  <p>{es ? 'Puedes mirar y probar. Para publicar una obra tienes que iniciar sesión, y lo que prepares te espera si lo haces en esta misma pestaña.' : 'Look around and try it. To publish a work you need to sign in, and what you prepare waits for you if you do it in this same tab.'}</p>
                  <GuestActions />
                </div>
              )}
            </div>
          ) : (
            <div className="relative glass-panel max-sm:!rounded-none max-sm:!border-x-0 max-sm:!border-t-0 max-sm:!shadow-none mx-auto max-w-5xl overflow-hidden" data-kind={kind}>
              {/* Top bar */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 h-14 border-b border-[hsl(var(--foreground)/0.1)]">
                <div className="justify-self-start flex items-center">
                  {step === 'details' && (
                    <button type="button" onClick={() => goStep('edit')} className="lg:hidden ios-press header-button w-10 h-10 inline-flex items-center justify-center -ml-1" aria-label={es ? 'Volver a la obra' : 'Back to the work'}>
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                  )}
                  <div className={cn(step === 'details' && 'max-lg:hidden')}>
                    <DiscardButton es={es} open={confirmDiscard} onOpen={setConfirmDiscard} onDiscard={startOver} />
                  </div>
                </div>
                <h1 className="text-sm font-medium text-[hsl(var(--foreground))]">
                  <span key={step} className="create-title-swap lg:hidden">{step === 'details' ? (es ? 'Detalles' : 'Details') : (es ? 'Nueva obra' : 'New work')}</span>
                  <span className="max-lg:hidden">{es ? 'Nueva obra' : 'New work'}</span>
                </h1>
                <div className="justify-self-end flex items-center">
                  {step === 'edit' ? (
                    <button type="button" onClick={() => goStep('details')} className="lg:hidden glass-button glass-button--primary !min-h-9 !px-4">
                      {es ? 'Siguiente' : 'Next'}
                    </button>
                  ) : (
                    <button type="button" onClick={publish} disabled={busy} className="lg:hidden glass-button glass-button--primary !min-h-9 !px-4">
                      {publishLabel}
                    </button>
                  )}
                  <button type="button" onClick={publish} disabled={busy} className="glass-button glass-button--primary !min-h-9 !px-4 max-lg:hidden">
                    {publishLabel}
                  </button>
                </div>
              </div>

              <div className="lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                {/* Left: the work itself */}
                <div className={cn(
                  'p-4 sm:p-5 lg:border-r border-[hsl(var(--foreground)/0.1)] flex flex-col gap-4 min-w-0',
                  step === 'details' && 'max-lg:hidden',
                  step === 'edit' && stepMotion === 'back' && 'create-step-back',
                  step === 'edit' && leaving && 'create-step-leave',
                )}>
                  {kind === 'photos' && (
                    <>
                      {photos[selected]?.width && photos[0]?.width && (
                        <PhotoEditor
                          key={photos[selected].id}
                          url={photos[selected].url}
                          size={{ width: photos[selected].width!, height: photos[selected].height! }}
                          ratio={frameRatio(frame, { width: photos[0].width!, height: photos[0].height! })}
                          style={frame}
                          edit={edits[photos[selected].id] ?? NO_EDIT}
                          onEdit={(edit) => setEdits((current) => ({ ...current, [photos[selected].id]: edit }))}
                          onStyle={setFrame}
                          shapes={photos.filter((photo) => photo.width && photo.height).map((photo) => ({ width: photo.width!, height: photo.height! }))}
                        />
                      )}
                      <UploadThumbs
                        photos={photos}
                        selected={selected}
                        max={MAX_PHOTOS}
                        onSelect={setSelected}
                        onMove={movePhoto}
                        onRemove={removePhoto}
                        onAdd={() => pickInput.current?.click()}
                      />
                      <Reveal open={photos.length > 1} className="-mt-3">
                        <p className="flex items-start gap-2 text-xs text-[hsl(var(--foreground))]">
                          <Images aria-hidden="true" className="w-3.5 h-3.5 shrink-0 mt-px" strokeWidth={1.75} />
                          <span>
                            {es ? 'Todas las fotos del carrusel deben ser de la misma obra: la serie, sus detalles o su proceso.' : 'Every photo in the carousel must belong to the same work: the series, its details or its process.'}{' '}
                            {/* In a new tab, so the work being prepared stays exactly as it is. */}
                            <a href={RULES_LINK} target="_blank" rel="noopener" className="ios-press inline-flex items-center min-h-11 -my-3.5 underline underline-offset-4 decoration-[hsl(var(--foreground)/0.3)]">
                              {es ? 'Más información' : 'More information'}
                            </a>
                          </span>
                        </p>
                        <p className="mt-1.5 text-xs text-[hsl(var(--muted-foreground))]">
                          {es ? 'Mantén pulsada una foto y arrástrala para cambiar el orden. La primera es la portada.' : 'Hold a photo and drag it to change the order. The first one is the cover.'}
                        </p>
                      </Reveal>
                    </>
                  )}

                  {kind === 'video' && media && (
                    <>
                      <video src={media.url} controls playsInline className="w-full max-h-[70vh] rounded-lg bg-black/40" />
                      {/* The same kind of reminder as a carousel's, under the work it is about. */}
                      <p className="create-rule-in flex items-start gap-2 text-xs text-[hsl(var(--foreground))]">
                        <Clapperboard aria-hidden="true" className="w-3.5 h-3.5 shrink-0 mt-px" strokeWidth={1.75} />
                        <span>
                          {es ? WHAT_TO_UPLOAD.es.videoShort : WHAT_TO_UPLOAD.en.videoShort}{' '}
                          {/* In a new tab, so the work being prepared stays exactly as it is. */}
                          <a href={RULES_LINK} target="_blank" rel="noopener" className="ios-press inline-flex items-center min-h-11 -my-3.5 underline underline-offset-4 decoration-[hsl(var(--foreground)/0.3)]">
                            {es ? 'Más información' : 'More information'}
                          </a>
                        </span>
                      </p>
                    </>
                  )}

                  {kind === 'audio' && media && (
                    <div className="flex flex-col items-center gap-4 py-10">
                      <div className="w-40 h-40 rounded-2xl overflow-hidden flex items-center justify-center bg-[hsl(var(--foreground)/0.06)]">
                        {cover ? <img src={cover.url} alt="" className="w-full h-full object-cover" /> : <Music className="w-10 h-10 text-[hsl(var(--muted-foreground))]" strokeWidth={1.25} />}
                      </div>
                      <p className="text-xs text-[hsl(var(--muted-foreground))] truncate max-w-full">{media.file.name}</p>
                      <audio src={media.url} controls className="w-full" />
                    </div>
                  )}

                  {kind === 'poem' && (
                    <textarea
                      aria-label={es ? 'Tu poema o relato' : 'Your poem or story'}
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder={es ? 'Escribe aquí tu poema o relato…' : 'Write your poem or story here…'}
                      data-field="description"
                      style={poemFontStyle(poemFontId, 1.125)}
                      className={cn(fieldText, 'resize-none leading-relaxed min-h-[45vh] p-4', isProse(description) ? 'text-left' : 'text-center')}
                    />
                  )}

                  {(kind === 'video' || kind === 'audio' || kind === 'poem') && (
                    <div className="flex flex-wrap gap-2">
                      {cover ? (
                        <button type="button" onClick={() => setCover(null)} className="glass-button !min-h-9 !px-3 text-xs">
                          <X className="w-3.5 h-3.5" />{es ? 'Quitar portada' : 'Remove cover'}
                        </button>
                      ) : (
                        <button type="button" onClick={() => coverInput.current?.click()} className="glass-button !min-h-9 !px-3 text-xs">
                          <ImagePlus className="w-3.5 h-3.5" />{es ? 'Añadir portada' : 'Add cover'}
                        </button>
                      )}
                      {kind === 'poem' && (media ? (
                        <button type="button" onClick={() => setMedia(null)} className="glass-button !min-h-9 !px-3 text-xs">
                          <X className="w-3.5 h-3.5" />{es ? 'Quitar recitado' : 'Remove recital'}
                        </button>
                      ) : (
                        <button type="button" onClick={() => audioInput.current?.click()} className="glass-button !min-h-9 !px-3 text-xs">
                          <Mic className="w-3.5 h-3.5" />{es ? 'Añadir recitado' : 'Add recital'}
                        </button>
                      ))}
                    </div>
                  )}

                  {kind === 'poem' && cover && (
                    <img src={cover.url} alt="" className="w-24 h-24 rounded-xl object-cover" />
                  )}
                  {kind === 'poem' && media && <audio src={media.url} controls className="w-full" />}
                  {kind === 'video' && cover && (
                    <img src={cover.url} alt="" className="w-24 h-24 rounded-xl object-cover" />
                  )}
                </div>

                {/* Right: what you say about it */}
                <div className={cn(
                  'min-w-0 divide-y divide-[hsl(var(--foreground)/0.1)]',
                  step === 'edit' && 'max-lg:hidden',
                  step === 'details' && stepMotion === 'forward' && 'create-step-forward',
                  step === 'details' && leaving && 'create-step-leave',
                )}>
                  <div className={cn(section, 'flex gap-3')}>
                    {/* Phone: the work in small, next to what you write, like a social app's last step. */}
                    <WorkThumb kind={kind} photo={photos[0]?.url} media={media} cover={cover?.url} poem={description} />
                    <div className="flex-1 min-w-0">
                    {profile?.username && <p className="text-xs text-[hsl(var(--muted-foreground))] mb-2">@{profile.username}</p>}
                    <input
                      ref={titleInput}
                      data-field="title"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      maxLength={200}
                      aria-label={es ? 'Título' : 'Title'}
                      placeholder={es ? 'Ponle un título' : 'Give it a title'}
                      className={cn(fieldText, 'text-xl font-light')}
                    />
                    {kind !== 'poem' && (
                      <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        rows={4}
                        maxLength={maxText(workType)}
                        aria-label={es ? 'Descripción' : 'Description'}
                        data-field="description"
                        placeholder={es ? 'Cuenta qué hay detrás de esta obra… y añade #hashtags' : 'Tell us what is behind this work… and add #hashtags'}
                        className={cn(fieldText, 'mt-3 text-sm resize-none leading-relaxed')}
                      />
                    )}
                    {kind !== 'poem' && <WrittenTags tags={splitHashtags(description).tags} />}
                    </div>
                  </div>

                  {typeChips.length > 0 && (
                    <div data-field="type" className={cn(section, 'flex flex-wrap gap-2')} role="radiogroup" aria-label={es ? 'Tipo de obra' : 'Type of work'}>
                      {typeChips.map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={workType === value}
                          onClick={() => setWorkType(value)}
                          className={cn('glass-button !min-h-9 !px-4', workType === value && 'glass-button--primary')}
                        >
                          {workType === value && <Check className="w-3.5 h-3.5" />}
                          {label}
                        </button>
                      ))}
                      {/* The three lines share one place, so changing between them moves nothing below. */}
                      {kind === 'photos' && (
                        <div className="grid w-full text-xs leading-relaxed text-[hsl(var(--muted-foreground))]" aria-live="polite">
                          {(['ask', 'pintura', 'fotografia'] as const).map((which) => {
                            const shown = which === (workType || 'ask');
                            return (
                              <p
                                key={which}
                                aria-hidden={!shown}
                                className={cn('[grid-area:1/1] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none', !shown && 'opacity-0 translate-y-1')}
                              >
                                {WHAT_TO_UPLOAD[es ? 'es' : 'en'].kinds[which]}
                              </p>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {workType === 'poema' && (
                    <div className={cn(section, 'flex flex-wrap gap-2')} role="radiogroup" aria-label={es ? 'Letra del texto' : 'Typeface'}>
                      {POEM_FONTS.map((font) => (
                        <button
                          key={font.id}
                          type="button"
                          role="radio"
                          aria-checked={poemFontId === font.id}
                          onClick={() => setPoemFontId(font.id)}
                          style={{ fontFamily: font.family }}
                          className={cn('glass-button !min-h-9 !px-4', poemFontId === font.id && 'glass-button--primary')}
                        >
                          {es ? font.es : font.en}
                        </button>
                      ))}
                    </div>
                  )}

                  {workType === 'cancion' && (
                    <div className={section} data-field="lyrics">
                      <textarea
                        value={lyrics}
                        onChange={(event) => setLyrics(event.target.value)}
                        rows={6}
                        aria-label={es ? 'Letra' : 'Lyrics'}
                        placeholder={es ? 'Pega aquí la letra…' : 'Paste the lyrics here…'}
                        className={cn(fieldText, 'text-sm resize-none leading-relaxed')}
                      />
                    </div>
                  )}

                  {kind === 'poem' && (
                  <div className={cn(section, 'flex flex-wrap items-center gap-1.5')}>
                    {tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        aria-label={es ? `Quitar #${tag}` : `Remove #${tag}`}
                        onClick={() => setTags((current) => current.filter((item) => item !== tag))}
                        className="work-tag ios-press inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[hsl(var(--foreground))]"
                      >
                        #{tag}
                        <X className="w-3 h-3 opacity-60" />
                      </button>
                    ))}
                    <input
                      value={tagDraft}
                      onChange={(event) => setTagDraft(event.target.value)}
                      onKeyDown={handleTagKey}
                      onBlur={commitTag}
                      aria-label={es ? 'Etiquetas' : 'Tags'}
                      placeholder={tags.length ? '' : (es ? 'Añade #hashtags' : 'Add #hashtags')}
                      className={cn(fieldText, 'flex-1 min-w-24 text-sm py-1')}
                    />
                  </div>
                  )}

                  <Reveal open={sellable}>
                  <SaleRow es={es} isForSale={isForSale} setIsForSale={setIsForSale}>
                    <Reveal open={isForSale}>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0.01"
                        step="0.01"
                        value={price}
                        onChange={(event) => setPrice(event.target.value)}
                        aria-label={es ? 'Precio en euros' : 'Price in euros'}
                        data-field="price"
                        placeholder={es ? 'Precio (€)' : 'Price (€)'}
                        className={cn(fieldText, 'pt-3 text-sm')}
                      />
                    </Reveal>
                  </SaleRow>
                  </Reveal>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* While it is on its way: the whole screen, and the page stays still */}
      {progress && (
        <div role="status" className="upload-progress fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 p-6 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[hsl(var(--foreground))]" strokeWidth={1.5} />
          <p className="text-sm text-[hsl(var(--foreground))]">
            {progress.step === 'preparing' && (progress.total > 1
              ? (es ? `Preparando fotos ${progress.done + 1} de ${progress.total}…` : `Preparing photos ${progress.done + 1} of ${progress.total}…`)
              : (es ? 'Preparando la foto…' : 'Preparing the photo…'))}
            {progress.step === 'uploading' && (progress.total > 1
              ? (es ? `Subiendo ${Math.min(progress.done + 1, progress.total)} de ${progress.total}…` : `Uploading ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`)
              : (es ? 'Subiendo…' : 'Uploading…'))}
            {progress.step === 'publishing' && (es ? 'Publicando…' : 'Publishing…')}
          </p>
          {progress.step !== 'publishing' && progress.total > 1 && (
            <div className="w-48 h-1 rounded-full overflow-hidden bg-[hsl(var(--foreground)/0.15)]">
              <div className="h-full rounded-full bg-[hsl(var(--foreground))] transition-[width] duration-300 ease-out" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          )}
        </div>
      )}

      <AuthModal
        isOpen={askAccount}
        onClose={() => setAskAccount(false)}
        title={es ? 'Inicia sesión para publicar' : 'Sign in to publish'}
        description={es ? 'Si inicias sesión ahora, tu obra te espera tal como está. Si creas la cuenta con tu correo, tendrás que volver a prepararla.' : 'If you sign in now, your work waits for you just as it is. If you make an account with your email, you will have to prepare it again.'}
        returnTo="/subir-obra"
        onLeave={() => { signingIn.current = true; holdUpdates(KEPT_MS); }}
      />
      {showRules && <WhatToUploadSheet onClose={closeRules} />}
      <Footer />
    </div>
  );
}

/** A tile's object on both tables, dark and light: changing the theme melts one into the other. */
function TilePicture({ dark, light, className }: { dark: string; light: string; className?: string }) {
  return (
    <span className={cn('create-tile-picture', className)} aria-hidden="true">
      <img src={dark} alt="" className="create-tile-dark" decoding="async" draggable={false} />
      <img src={light} alt="" className="create-tile-light" decoding="async" draggable={false} />
    </span>
  );
}

/** The work in small, beside the title on a phone's details step. */
function WorkThumb({ kind, photo, media, cover, poem }: { kind: Kind | null; photo?: string; media: UploadMedia | null; cover?: string; poem: string }) {
  return (
    <div aria-hidden="true" className="lg:hidden shrink-0 w-[72px] h-[72px] rounded-xl overflow-hidden bg-[hsl(var(--foreground)/0.06)] flex items-center justify-center">
      {kind === 'photos' && photo && <img src={photo} alt="" className="w-full h-full object-cover" />}
      {kind === 'video' && (cover ? <img src={cover} alt="" className="w-full h-full object-cover" /> : media && <video src={media.url} muted playsInline preload="metadata" className="w-full h-full object-cover" />)}
      {kind === 'audio' && (cover ? <img src={cover} alt="" className="w-full h-full object-cover" /> : <Music className="w-6 h-6 text-[hsl(var(--muted-foreground))]" strokeWidth={1.5} />)}
      {kind === 'poem' && (cover
        ? <img src={cover} alt="" className="w-full h-full object-cover" />
        : <span className="px-1.5 text-[8px] leading-tight text-center text-[hsl(var(--muted-foreground))] line-clamp-5 whitespace-pre-line">{poem.trim() || '…'}</span>)}
    </div>
  );
}

/** The hashtags found in the description, shown as tags as they are typed: this is how the work will show them. */
function WrittenTags({ tags }: { tags: string[] }) {
  return (
    <Reveal open={tags.length > 0}>
      <div className="flex flex-wrap gap-1.5 pt-3">
        {tags.map((tag) => (
          <span key={tag} className="work-tag create-tag-in inline-flex items-center rounded-full px-2.5 py-1 text-xs text-[hsl(var(--foreground))]">#{tag}</span>
        ))}
      </div>
    </Reveal>
  );
}

function SaleRow({ es, isForSale, setIsForSale, children }: { es: boolean; isForSale: boolean; setIsForSale: (value: boolean) => void; children: ReactNode }) {
  return (
    <div className="px-5 py-4">
      <label className="flex items-center justify-between gap-3 cursor-pointer">
        <span className="text-sm text-[hsl(var(--foreground))]">{es ? 'Poner en venta' : 'Put up for sale'}</span>
        <Switch checked={isForSale} onCheckedChange={setIsForSale} />
      </label>
      {children}
    </div>
  );
}

// The X turns into the question itself, and back into an X, turning, if you look elsewhere.
function DiscardButton({ es, open, onOpen, onDiscard }: { es: boolean; open: boolean; onOpen: (open: boolean) => void; onDiscard: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const words = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (button.current && words.current) button.current.style.setProperty('--open-w', `${words.current.offsetWidth + 32}px`);
  }, [es]);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (!button.current?.contains(event.target as Node)) onOpen(false);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onOpen(false);
    };
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('keydown', escape);
    };
  }, [open, onOpen]);

  return (
    <button
      ref={button}
      type="button"
      onClick={() => (open ? onDiscard() : onOpen(true))}
      aria-label={open ? (es ? 'Sí, descartar la obra' : 'Yes, discard the work') : (es ? 'Descartar' : 'Discard')}
      data-open={open || undefined}
      className="discard-morph justify-self-start"
    >
      <X aria-hidden="true" className="discard-morph-x w-5 h-5" />
      <span ref={words} aria-hidden="true" className="discard-morph-words">{es ? 'Descartar' : 'Discard'}</span>
    </button>
  );
}
