import { useState, type Dispatch, type SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import '@/comments.css';
import Reveal from '@/components/Reveal';
import Composer from '@/components/comments/Composer';
import { shortWhen } from '@/components/comments/words';
import { Button } from '@/components/ui/button';
import { authHeaders } from '@/lib/adminApi';
import { useI18n } from '@/lib/i18n';
import { smallImage } from '@/lib/small-photo';
import { sendComment } from '@/lib/use-comments';
import { COMMENT_REPORT_REASONS } from '@shared/comments';

export interface SilentWork { id: string; title: string; work_type: string; file_url: string | null; cover_url: string | null; description: string | null; created_at: string; user: { username: string; display_name: string | null } | null }
export interface ReportedComment { id: string; body: string; hidden: boolean; work_id: string; reasons: string[]; people: number; author: { username: string } | null; work: { title: string } | null }

interface Props {
  silent: SilentWork[];
  setSilent: Dispatch<SetStateAction<SilentWork[] | undefined>>;
  reported: ReportedComment[];
  setReported: Dispatch<SetStateAction<ReportedComment[] | undefined>>;
}

const FOLD_MS = 360;

/** The new works that nobody has spoken about, to be the first to do it, and the comments somebody has reported. */
export default function AdminComments({ silent, setSilent, reported, setReported }: Props) {
  const { language } = useI18n();
  const es = language === 'es';
  const [gone, setGone] = useState<Set<string>>(new Set());

  // Each one folds away before it leaves the list.
  const drop = (id: string, really: () => void) => {
    setGone((now) => new Set(now).add(id));
    window.setTimeout(really, FOLD_MS);
  };

  const decide = async (comment: ReportedComment, decision: 'keep' | 'delete') => {
    try {
      const response = await fetch('/api/reports?area=comentarios', { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...(await authHeaders()) }, body: JSON.stringify({ commentId: comment.id, decision }) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      drop(comment.id, () => setReported((now) => now?.filter((one) => one.id !== comment.id)));
    } catch (error) {
      console.error('[AdminComments] Could not decide:', error);
      toast.error(es ? 'No se pudo actualizar' : 'Could not update');
    }
  };

  const pictureOf = (work: SilentWork) => work.cover_url || (work.work_type === 'pintura' || work.work_type === 'fotografia' ? work.file_url : null);

  return (
    <div className="max-w-2xl space-y-10">
      {reported.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-2">{es ? 'Comentarios denunciados' : 'Reported comments'}</h2>
          <ul>
            {reported.map((comment) => (
              <li key={comment.id}>
                <Reveal open={!gone.has(comment.id)}>
                  <div className="cma-row cma-row--stacked">
                    <p className="cm-text">{comment.body}</p>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      {comment.author ? `@${comment.author.username}` : ''} · <Link className="hover:underline" to={`/work/${comment.work_id}?comentario=${comment.id}`}>{comment.work?.title}</Link> · {comment.reasons.map((reason) => { const known = COMMENT_REPORT_REASONS.find(({ value }) => value === reason); return known ? (es ? known.es : known.en) : reason; }).join(' + ')} · {comment.people} {es ? (comment.people === 1 ? 'persona' : 'personas') : comment.people === 1 ? 'person' : 'people'}
                      {comment.hidden ? (es ? ' · escondido' : ' · hidden') : ''}
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => void decide(comment, 'keep')}>{es ? 'Está bien' : 'It is fine'}</Button>
                      <Button size="sm" variant="outline" className="text-red-500" onClick={() => void decide(comment, 'delete')}>{es ? 'Borrar comentario' : 'Delete comment'}</Button>
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="text-xl font-bold">{es ? 'Obras que nadie ha comentado' : 'Works nobody has commented on'}</h2>
        <p className="mt-1 mb-3 text-sm text-[hsl(var(--muted-foreground))]">{es ? 'Las nuevas primero. Escribe aquí mismo: le llegará un aviso al artista.' : 'Newest first. Write right here: the artist gets a notice.'}</p>
        <Reveal open={silent.length === 0}><p className="cm-empty">{es ? 'Todas tienen ya algún comentario.' : 'They all have a comment already.'}</p></Reveal>
        <ul>
          {silent.map((work) => {
            const picture = pictureOf(work);
            return (
              <li key={work.id}>
                <Reveal open={!gone.has(work.id)}>
                  <div className="cma-row">
                    <Link to={`/work/${work.id}`} className="cma-picture" aria-label={work.title}>
                      {picture ? <img {...smallImage(picture)} alt="" loading="lazy" decoding="async" /> : <span>{work.description || work.title}</span>}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/work/${work.id}`} className="block truncate font-semibold hover:underline">{work.title}</Link>
                      <p className="mb-2 truncate text-sm text-[hsl(var(--muted-foreground))]">{work.user?.display_name || work.user?.username} · {shortWhen(work.created_at, es)}</p>
                      <Composer
                        placeholder={es ? 'Dile algo de su obra…' : 'Say something about it…'}
                        onSend={async (body) => {
                          await sendComment(work.id, body);
                          toast(es ? 'Enviado. Ya le ha llegado el aviso.' : 'Sent. The artist has been told.');
                          drop(work.id, () => setSilent((now) => now?.filter((one) => one.id !== work.id)));
                        }}
                      />
                    </div>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
