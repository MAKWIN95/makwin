import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Loader2, MoreHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import Reveal from '@/components/Reveal';
import { initialOf } from '@/lib/utils';
import { reportComment, UNDO_MS, type CommentsState, type Shown } from '@/lib/use-comments';
import { COMMENT_REPORT_REASONS, type CommentAuthor, type CommentReportReason } from '@shared/comments';
import Composer, { type ComposerHandle } from './Composer';
import { refusalWords, shortWhen } from './words';

export function Face({ author }: { author: CommentAuthor | null }) {
  return (
    <span className="cm-face" aria-hidden="true">
      {author?.avatar_url
        ? <img src={author.avatar_url} referrerPolicy="no-referrer" alt="" loading="lazy" decoding="async" />
        : initialOf(author?.display_name ?? null, author?.username ?? '')}
    </span>
  );
}

export const nameOf = (author: { display_name: string | null; username: string } | null, es: boolean) => author?.display_name || author?.username || (es ? 'Alguien' : 'Someone');

interface Shared {
  comments: CommentsState;
  artistId: string;
  userId: string | undefined;
  closed: boolean;
  es: boolean;
  focusId: string | null;
  /** Without an account, before answering or reporting. */
  onGuest: (why: 'comment' | 'report') => void;
  /** On a phone the answer is written in the bar below; on a computer, right under the comment. */
  onAnswer?: (comment: Shown) => void;
}

export default function CommentList(props: Shared) {
  const { comments, es } = props;
  const { top, status, more, loadingMore } = comments;
  if (status === 'loading' && !top.length) return <div className="cm-wait"><Loader2 className="w-5 h-5 animate-spin" /></div>;
  if (status === 'failed') {
    return (
      <div className="cm-empty" role="alert">
        <p>{es ? 'No se han podido cargar los comentarios.' : 'The comments could not be loaded.'}</p>
        <button type="button" className="cm-more" onClick={() => void comments.load()}>{es ? 'Reintentar' : 'Try again'}</button>
      </div>
    );
  }
  return (
    <>
      <Reveal open={!top.some((one) => !one.leaving)}>
        <p className="cm-empty">{props.closed ? (es ? 'Esta obra no tiene comentarios.' : 'This work has no comments.') : es ? 'Nadie ha dicho nada todavía. Basta una frase.' : 'Nobody has said anything yet. One sentence is enough.'}</p>
      </Reveal>
      <ul className="cm-list">{top.map((one) => <Thread key={one.id} {...props} comment={one} />)}</ul>
      <Reveal open={more}>
        <button type="button" className="cm-more" onClick={() => void comments.loadMore()} disabled={loadingMore}>
          {loadingMore ? (es ? 'Cargando…' : 'Loading…') : es ? 'Ver más comentarios' : 'More comments'}
        </button>
      </Reveal>
    </>
  );
}

/** Unfolds into its place when it is new, and folds away when it goes. */
function Unfold({ comment, children }: { comment: Shown; children: React.ReactNode }) {
  const [open, setOpen] = useState(!comment.fresh);
  useEffect(() => {
    if (open) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <li><Reveal open={open && !comment.leaving}>{children}</Reveal></li>;
}

function Thread({ comment, ...shared }: Shared & { comment: Shown }) {
  const { comments, es } = shared;
  const answers = comments.answers[comment.id];
  const shown = answers?.list.filter((one) => !one.leaving).length ?? 0;
  const total = Math.max(comment.reply_count, 0);
  const open = !!answers?.open;
  return (
    <Unfold comment={comment}>
      <One comment={comment} {...shared} />
      <Reveal open={total > 0 || shown > 0}>
        <button type="button" className="cm-answers" aria-expanded={open} onClick={() => comments.toggleAnswers(comment)}>
          <span>{open ? (es ? 'Ocultar respuestas' : 'Hide answers') : es ? `Ver ${total === 1 ? 'la respuesta' : `${total} respuestas`}` : `${total === 1 ? 'See the answer' : `${total} answers`}`}</span>
          {answers?.loading ? <Loader2 className="animate-spin" /> : <ChevronDown />}
        </button>
      </Reveal>
      <Reveal open={open && shown > 0}>
        <ul className="cm-thread">
          {answers?.list.map((one) => <Unfold key={one.id} comment={one}><One comment={one} {...shared} /></Unfold>)}
        </ul>
        <Reveal open={!!answers?.more}>
          <button type="button" className="cm-answers" onClick={() => void comments.loadAnswers(comment.id)}><span>{es ? 'Ver más respuestas' : 'More answers'}</span></button>
        </Reveal>
      </Reveal>
    </Unfold>
  );
}

function One({ comment, comments, artistId, userId, closed, es, focusId, onGuest, onAnswer }: Shared & { comment: Shown }) {
  const [options, setOptions] = useState<'none' | 'options' | 'reasons'>('none');
  const [answering, setAnswering] = useState(false);
  const composer = useRef<ComposerHandle>(null);
  const row = useRef<HTMLDivElement>(null);
  const mine = comment.user_id === userId;
  const isArtist = userId === artistId;
  const name = nameOf(comment.author, es);
  const focused = comment.id === focusId;

  useEffect(() => {
    if (!focused) return;
    const t = window.setTimeout(() => row.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 450);
    return () => window.clearTimeout(t);
  }, [focused]);

  // What opens under the last one in sight must not stay hidden below.
  useEffect(() => {
    if (options === 'none' && !answering) return;
    const t = window.setTimeout(() => row.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 360);
    return () => window.clearTimeout(t);
  }, [options, answering]);

  const answer = () => {
    if (!userId) return onGuest('comment');
    if (onAnswer) return onAnswer(comment);
    setAnswering((now) => !now);
    if (!answering) window.setTimeout(() => composer.current?.focus(), 60);
  };

  const remove = () => {
    setOptions('none');
    const undo = comments.remove(comment, () => toast.error(es ? 'No se ha podido borrar. Prueba otra vez.' : 'It could not be deleted. Try again.'));
    toast(mine ? (es ? 'Comentario borrado' : 'Comment deleted') : es ? 'Comentario quitado de tu obra' : 'Comment removed from your work', { duration: UNDO_MS - 300, ...(onAnswer ? { position: 'top-center' as const } : {}), action: { label: es ? 'Deshacer' : 'Undo', onClick: undo } });
  };

  const report = async (reason: CommentReportReason) => {
    setOptions('none');
    try {
      await reportComment(comment.id, reason);
      toast(es ? 'Gracias. Lo va a mirar una persona.' : 'Thank you. A person will look at it.');
    } catch {
      toast.error(refusalWords('failed', es));
    }
  };

  return (
    <div ref={row} className="cm-one" data-focused={focused || undefined}>
      {comment.author ? <Link to={`/u/${comment.author.username}`} tabIndex={-1} aria-hidden="true"><Face author={comment.author} /></Link> : <Face author={null} />}
      <div className="cm-body">
        <div className="cm-who">
          {comment.author ? <Link to={`/u/${comment.author.username}`} className="cm-name">{name}</Link> : <span className="cm-name">{name}</span>}
          {comment.user_id === artistId && <span className="cm-artist">{es ? 'Artista' : 'Artist'}</span>}
          <time dateTime={comment.created_at} title={new Date(comment.created_at).toLocaleString(es ? 'es-ES' : 'en-GB')}>{shortWhen(comment.created_at, es)}</time>
          <button type="button" className="cm-dots" aria-label={es ? `Opciones del comentario de ${name}` : `Options for the comment by ${name}`} aria-expanded={options !== 'none'} onClick={() => setOptions((now) => (now === 'none' ? 'options' : 'none'))}><MoreHorizontal /></button>
        </div>
        <p className="cm-text">{comment.to && <Link to={`/u/${comment.to.username}`} className="cm-to">{nameOf(comment.to, es)}</Link>}{comment.to && ' '}{comment.body}</p>
        {!closed && <button type="button" className="cm-answer" onClick={answer}>{es ? 'Responder' : 'Answer'}</button>}
        <Reveal open={options === 'options'}>
          <div className="cm-options">
            {(mine || isArtist) && <button type="button" className="cm-danger" onClick={remove}>{mine ? (es ? 'Borrar' : 'Delete') : es ? 'Quitar' : 'Remove'}</button>}
            {!mine && <button type="button" onClick={() => (userId ? setOptions('reasons') : onGuest('report'))}>{es ? 'Denunciar' : 'Report'}</button>}
          </div>
        </Reveal>
        <Reveal open={options === 'reasons'}>
          <div className="cm-options" role="group" aria-label={es ? '¿Qué pasa con este comentario?' : 'What is wrong with this comment?'}>
            {COMMENT_REPORT_REASONS.map((reason) => <button key={reason.value} type="button" onClick={() => void report(reason.value)}>{es ? reason.es : reason.en}</button>)}
          </div>
        </Reveal>
        {!onAnswer && userId && (
          <Reveal open={answering && !closed}>
            <div className="cm-inline"><Composer ref={composer} placeholder={es ? `Responde a ${name}…` : `Answer ${name}…`} onSend={async (body) => { await comments.send(body, comment); setAnswering(false); }} /></div>
          </Reveal>
        )}
      </div>
    </div>
  );
}
