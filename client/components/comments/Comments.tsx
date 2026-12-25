import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import '@/comments.css';
import Reveal from '@/components/Reveal';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/lib/i18n';
import { track } from '@/lib/analytics';
import { closeComments, type CommentsState, type Shown } from '@/lib/use-comments';
import CommentList, { Face, nameOf } from './CommentList';
import CommentsSheet from './CommentsSheet';
import Composer, { type ComposerHandle } from './Composer';
import { countWords } from './words';

/** The same rule as Tailwind's `phone:`. */
const PHONE = '(max-width: 640px), (pointer: coarse)';
export function useMedia(rule: string) {
  const [fits, setFits] = useState(() => window.matchMedia(rule).matches);
  useEffect(() => {
    const query = window.matchMedia(rule);
    const change = () => setFits(query.matches);
    change();
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, [rule]);
  return fits;
}
export const usePhone = () => useMedia(PHONE);

interface Props {
  comments: CommentsState;
  workId: string;
  artistId: string;
  userId: string | undefined;
  closed: boolean;
  onClosedChange: (closed: boolean) => void;
  focusId: string | null;
  phone: boolean;
  /** On a phone, whether the sheet is up. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGuest: (why: 'comment' | 'report') => void;
}

/** What people say about a work: always in sight on a computer, one tap away on a phone. */
export default function Comments({ comments, workId, artistId, userId, closed, onClosedChange, focusId, phone, open, onOpenChange, onGuest }: Props) {
  const { language } = useI18n();
  const es = language === 'es';
  const isArtist = userId === artistId;
  const [answering, setAnswering] = useState<Shown | null>(null);
  const composer = useRef<ComposerHandle>(null);
  const { count, top } = comments;

  const send = async (body: string, to: Shown | null) => {
    await comments.send(body, to);
    track('comentario');
    setAnswering(null);
  };
  // A list that also counts what is said from inside a conversation.
  const counted = useMemo(() => ({ ...comments, send: async (body: string, to?: Shown | null) => { await comments.send(body, to); track('comentario'); } }), [comments]);

  const toggleClosed = async (next: boolean) => {
    onClosedChange(next);
    try {
      await closeComments(workId, next);
    } catch {
      onClosedChange(!next);
      toast.error(es ? 'No se ha podido cambiar. Prueba otra vez.' : 'It could not be changed. Try again.');
    }
  };

  const guest = !userId ? () => onGuest('comment') : undefined;
  const placeholder = isArtist ? (es ? 'Cuenta algo de tu obra…' : 'Say something about your work…') : es ? 'Di algo de esta obra…' : 'Say something about this work…';

  const write = (
    <>
      <Reveal open={!closed}>
        <div className="cm-room">
          <Composer
            ref={composer}
            placeholder={placeholder}
            onSend={(body) => send(body, answering)}
            onGuest={guest}
            answering={answering ? { name: nameOf(answering.author, es), onStop: () => setAnswering(null) } : null}
          />
        </div>
      </Reveal>
      <Reveal open={closed}><p className="cm-closed">{isArtist ? (es ? 'Has cerrado los comentarios. Los que había se quedan.' : 'You have closed the comments. The ones already here stay.') : es ? 'El artista ha cerrado los comentarios.' : 'The artist has closed the comments.'}</p></Reveal>
    </>
  );
  const ownSwitch = isArtist && (
    <label className="cm-switch"><span>{es ? 'Se puede comentar' : 'Comments open'}</span><Switch checked={!closed} onCheckedChange={(on) => void toggleClosed(!on)} /></label>
  );
  const list = (
    <CommentList
      comments={counted}
      artistId={artistId}
      userId={userId}
      closed={closed}
      es={es}
      focusId={focusId}
      onGuest={onGuest}
      onAnswer={phone ? (comment) => { setAnswering(comment); composer.current?.focus(); } : undefined}
    />
  );

  if (!phone) {
    return (
      <section className="cm-panel" aria-label={es ? 'Comentarios' : 'Comments'} data-comments>
        <div className="cm-panel-head"><h2>{count ? countWords(count, es) : es ? 'Comentarios' : 'Comments'}</h2>{ownSwitch}</div>
        {write}
        {list}
      </section>
    );
  }

  const latest = top.find((one) => !one.leaving);
  const faces = [...new Map(top.filter((one) => !one.leaving && one.author).map((one) => [one.user_id, one.author])).values()].slice(0, 3);
  return (
    <div className="!mt-0">
      {/* With nobody's words yet, the button under the work is enough. */}
      <Reveal open={count > 0}>
        <div className="cm-peek-room">
          <button type="button" className="cm-peek" onClick={() => onOpenChange(true)} aria-haspopup="dialog" data-comments>
            {faces.length > 0 && <span className="cm-faces">{faces.map((author) => <Face key={author!.id} author={author} />)}</span>}
            <span className="cm-peek-words">
              <b>{countWords(count, es)}</b>
              <span key={latest?.id ?? 'none'}>{latest ? `${nameOf(latest.author, es)}: ${latest.body}` : ''}</span>
            </span>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </Reveal>
      {open && (
        <CommentsSheet title={count ? countWords(count, es) : es ? 'Comentarios' : 'Comments'} closeLabel={es ? 'Cerrar' : 'Close'} onClose={() => { onOpenChange(false); setAnswering(null); }} footer={write}>
          {ownSwitch}
          {list}
        </CommentsSheet>
      )}
    </div>
  );
}
