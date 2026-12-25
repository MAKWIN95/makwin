import { useRef, useState, type ReactNode } from 'react';
import { Check, Ellipsis, Image as ImageIcon, Link2, Send } from 'lucide-react';
import { toast } from 'sonner';
import GlassSheet from '@/components/GlassSheet';
import { useI18n } from '@/lib/i18n';
import { track } from '@/lib/analytics';

const COPIED_MS = 1100;

export interface ShareExtra {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  danger?: boolean;
}

/** A speech bubble with a telephone, drawn in the same line as the other icons. */
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <path transform="translate(6.9 6.9) scale(0.43)" strokeWidth="3.4" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

/**
 * Behind «Compartir» (v1.1.76), like TikTok: the ways to send a work, large, and below and apart
 * what is seldom needed (report it, or edit and delete your own).
 */
export default function ShareSheet({ work, artistName, canSend, onPicture, extras, onClose }: {
  work: { id: string; title: string };
  artistName: string | null;
  /** Only a published work can be opened by whoever gets its link. */
  canSend: boolean;
  /** Your own work: the wall with its picture ready to share. */
  onPicture?: () => void;
  extras: ShareExtra[];
  onClose: () => void;
}) {
  const { language } = useI18n();
  const es = language === 'es';
  const [copied, setCopied] = useState(false);
  // What was chosen opens once this window has gone, never one over the other.
  const next = useRef<(() => void) | null>(null);

  const url = `${window.location.origin}/work/${work.id}`;
  const words = artistName ? `«${work.title}», ${es ? 'de' : 'by'} ${artistName}` : `«${work.title}»`;
  const count = (way: string) => track('compartir', { por: way });

  const copy = async (close: () => void) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      count('enlace');
      window.setTimeout(close, COPIED_MS);
    } catch {
      toast.error(es ? 'No se ha podido copiar el enlace.' : 'The link could not be copied.');
    }
  };

  const more = async (close: () => void) => {
    try {
      await navigator.share({ title: work.title, url });
      count('otras');
      close();
    } catch (error) {
      // Closing the phone's own window is not a failure.
      if ((error as Error)?.name !== 'AbortError') toast.error(es ? 'No se ha podido compartir. Prueba a copiar el enlace.' : 'It could not be shared. Try copying the link.');
    }
  };

  return (
    <GlassSheet title={canSend ? (es ? 'Compartir' : 'Share') : es ? 'Opciones' : 'Options'} onClose={() => { onClose(); next.current?.(); }}>
      {(close) => {
        const then = (action: () => void) => { next.current = action; close(); };
        return (
          <>
            {canSend && (
              <div className="share-ways">
                {onPicture && <button type="button" onClick={() => then(onPicture)}><i><ImageIcon /></i>{es ? 'Imagen' : 'Picture'}</button>}
                <button type="button" onClick={() => void copy(close)} data-done={copied || undefined}>
                  <i key={String(copied)} className={copied ? 'icon-pop' : undefined}>{copied ? <Check /> : <Link2 />}</i>
                  <span aria-live="polite">{copied ? (es ? 'Copiado' : 'Copied') : es ? 'Copiar enlace' : 'Copy link'}</span>
                </button>
                <a href={`https://wa.me/?text=${encodeURIComponent(`${words}\n${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => { count('whatsapp'); close(); }}><i><WhatsAppIcon /></i>WhatsApp</a>
                <a href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(words)}`} target="_blank" rel="noopener noreferrer" onClick={() => { count('telegram'); close(); }}><i><Send /></i>Telegram</a>
                {'share' in navigator && <button type="button" onClick={() => void more(close)}><i><Ellipsis /></i>{es ? 'Más' : 'More'}</button>}
              </div>
            )}
            {extras.length > 0 && (
              <div className="profile-menu share-extras" data-alone={!canSend || undefined}>
                {extras.map((extra) => <button key={extra.label} type="button" data-danger={extra.danger || undefined} onClick={() => then(extra.onSelect)}>{extra.icon}{extra.label}</button>)}
              </div>
            )}
          </>
        );
      }}
    </GlassSheet>
  );
}
