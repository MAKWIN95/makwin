import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, Link2, Loader2, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Work } from '@/lib/supabase';
import { SealMark } from '@/components/FirstWorkSeal';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { track as countEvent } from '@/lib/analytics';
import { isProse, poemFontStyle } from '@/lib/poem-fonts';
import { makeShareImage, pictureOfWork } from '@/lib/share-image';
import { esPrimeraObra } from '@shared/lanzamiento';

// The opening night of a work (v1.1.48). Right after publishing, the work comes down on its two
// wires, swings a little and rests; the lamp comes on, its label and the seal appear, and there
// is a picture ready to share. Closing it carries the work to its own place on the page.
// The same wall opens from «Compartir» on your own works, without the words of the first day.
const LEAVE_MS = 460;
const PICTURE_WAIT_MS = 4000;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Inauguracion({ work, artist, fresh, es, onClose }: {
  work: Work;
  artist: { username: string; display_name?: string | null };
  /** Just published: it says so. */
  fresh: boolean;
  es: boolean;
  onClose: () => void;
}) {
  const picture = pictureOfWork(work);
  const [ready, setReady] = useState(!picture);
  const [leaving, setLeaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const wall = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const left = useRef(false);
  const poem = !picture && work.work_type === 'poema' && !!work.description;
  const first = esPrimeraObra(work.created_at);
  const canShareFiles = !!file && !!navigator.canShare?.({ files: [file] }) && window.matchMedia('(pointer: coarse)').matches;
  useBodyScrollLock(true);

  // The work only comes down once it can be seen; a slow one does not keep the wall empty for long.
  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setReady(true), PICTURE_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [ready]);

  // Made beforehand: phones only open their share window straight from the tap.
  useEffect(() => {
    let gone = false;
    makeShareImage(work, artist, es)
      .then((made) => { if (!gone) setFile(made); })
      .catch((error) => { console.error('[Inauguracion] Could not make the picture:', error); if (!gone) setFailed(true); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.id, es]);

  const close = useCallback(() => {
    if (left.current) return;
    left.current = true;
    setLeaving(true);
    // The hanging work travels to where the page has it.
    const target = document.querySelector<HTMLElement>('[data-work-hero]');
    const to = (target?.querySelector<HTMLElement>('img, video') ?? target)?.getBoundingClientRect();
    const from = art.current?.getBoundingClientRect();
    if (picture && to?.width && from?.width && !calm()) {
      // The one on the page waits out of sight, or there would be two for a moment.
      target!.style.visibility = 'hidden';
      window.setTimeout(() => { target!.style.visibility = ''; }, LEAVE_MS);
      art.current!.animate(
        [{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top + to.height / 2 - from.top - from.height / 2}px) scale(${to.width / from.width})` }],
        { duration: LEAVE_MS, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' },
      );
    }
    window.setTimeout(onClose, calm() ? 0 : LEAVE_MS);
  }, [onClose, picture]);

  // The keyboard stays on the wall while it is up, and goes back where it was afterwards.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    wall.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.key !== 'Tab') return;
      const buttons = [...(wall.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
      if (!buttons.length) return;
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      event.preventDefault();
      buttons[(at + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); before?.focus?.({ preventScroll: true }); };
  }, [close]);

  const share = async () => {
    if (!file) return;
    if (canShareFiles) {
      try {
        await navigator.share({ files: [file] });
        countEvent('imagen-compartida');
      } catch (error) {
        // Closing the phone's share window is not a failure.
        if ((error as Error)?.name !== 'AbortError') toast.error(es ? 'No se ha podido compartir. Prueba a copiar el enlace.' : 'It could not be shared. Try copying the link.');
      }
      return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    countEvent('imagen-compartida');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/work/${work.id}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error(es ? 'No se ha podido copiar el enlace.' : 'The link could not be copied.');
    }
  };

  const heading = fresh ? (es ? 'Tu obra ya está colgada' : 'Your work is on the wall') : (es ? 'Compartir tu obra' : 'Share your work');

  return createPortal(
    <div ref={wall} tabIndex={-1} role="dialog" aria-modal="true" aria-label={heading} className="estreno" data-ready={ready || undefined} data-leaving={leaving || undefined}>
      <div className="estreno-lamp" aria-hidden="true" />
      <p className="estreno-heading">{heading}</p>
      <div className="estreno-room">
        <div className="estreno-hang">
          <span className="estreno-wires" aria-hidden="true" />
          <div ref={art} className="estreno-art">
            {picture ? (
              <img src={picture} alt={work.title} onLoad={() => setReady(true)} onError={() => setReady(true)} />
            ) : poem ? (
              <p className="estreno-poem" data-prose={isProse(work.description) || undefined} data-long={(work.description?.length ?? 0) > 900 || undefined} style={poemFontStyle(work.poem_font, 1)}>{work.description}</p>
            ) : (
              <p className="estreno-poster">{work.title}</p>
            )}
          </div>
        </div>
      </div>
      <div className="estreno-label">
        {/* A poster already is its title. */}
        {(picture || poem) && <p className="estreno-title">{work.title}</p>}
        <p className="estreno-by">{artist.display_name || `@${artist.username}`}</p>
        {first && (
          <p className="estreno-seal"><SealMark className="h-3.5 w-3.5" />{es ? 'Primeras obras' : 'First works'}</p>
        )}
      </div>
      <div className="estreno-actions">
        {!failed && (
          <button type="button" onClick={share} disabled={!file} className="glass-button estreno-main">
            {!file ? <Loader2 className="h-4 w-4 animate-spin" /> : canShareFiles ? <Share2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}
            {canShareFiles || (!file && window.matchMedia('(pointer: coarse)').matches) ? (es ? 'Compartir imagen' : 'Share picture') : (es ? 'Guardar imagen' : 'Save picture')}
          </button>
        )}
        <button type="button" onClick={copy} className="glass-button">
          <span key={String(copied)} className="estreno-swap">
            {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
            {copied ? (es ? 'Copiado' : 'Copied') : (es ? 'Copiar enlace' : 'Copy link')}
          </span>
        </button>
        <button type="button" onClick={close} className="estreno-close">{fresh ? (es ? 'Ver mi obra' : 'See my work') : (es ? 'Cerrar' : 'Close')}</button>
      </div>
    </div>,
    document.body,
  );
}
