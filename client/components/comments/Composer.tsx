import { forwardRef, useImperativeHandle, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Loader2, X } from 'lucide-react';
import Reveal from '@/components/Reveal';
import { CommentError } from '@/lib/use-comments';
import { useI18n } from '@/lib/i18n';
import { COMMENT_MAX, cleanComment, lengthOf } from '@shared/comments';
import { refusalWords } from './words';

export interface ComposerHandle { focus: () => void }

interface Props {
  placeholder: string;
  /** Throws a CommentError when it is not accepted: the words stay, and the reason is said under them. */
  onSend: (body: string) => Promise<unknown>;
  /** Without an account: asked before writing anything. */
  onGuest?: () => void;
  /** Whom it answers, with how to stop answering. */
  answering?: { name: string; onStop: () => void } | null;
}

const SAY_LEFT_FROM = 60;

const Composer = forwardRef<ComposerHandle, Props>(function Composer({ placeholder, onSend, onGuest, answering }, ref) {
  const { language } = useI18n();
  const es = language === 'es';
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  const area = useRef<HTMLTextAreaElement>(null);
  const box = useRef<HTMLFormElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => area.current?.focus({ preventScroll: true }) }));

  const left = COMMENT_MAX - lengthOf(text);
  const canSend = !!text.trim() && left >= 0 && !sending;
  const note = problem || (left < SAY_LEFT_FROM ? (left < 0 ? (es ? `Sobran ${-left} letras` : `${-left} too many`) : es ? `Te quedan ${left} letras` : `${left} left`) : '');
  // The last words stay while the line folds away.
  const said = useRef('');
  if (note) said.current = note;

  // The last whom, too: the line folds with its name still in it.
  const who = useRef('');
  if (answering) who.current = answering.name;

  const grow = () => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  };

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (onGuest) return onGuest();
    if (sending) return;
    if (!text.trim()) return area.current?.focus();
    if (left < 0) return;
    setSending(true);
    setProblem('');
    try {
      await onSend(cleanComment(text));
      setText('');
      requestAnimationFrame(grow);
      area.current?.blur();
    } catch (error) {
      setProblem(refusalWords(error instanceof CommentError ? error.code : 'failed', es));
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        box.current?.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <form ref={box} className="cm-composer" onSubmit={submit} data-full={canSend || undefined} data-problem={!!problem || undefined}>
      <Reveal open={!!answering}>
        <div className="cm-answering">
          <span>{es ? 'Respondiendo a' : 'Answering'} <b>{who.current}</b></span>
          <button type="button" onClick={answering?.onStop} aria-label={es ? 'Dejar de responder' : 'Stop answering'}><X /></button>
        </div>
      </Reveal>
      <div className="cm-composer-row">
        <textarea
          ref={area}
          rows={1}
          value={text}
          readOnly={!!onGuest}
          placeholder={placeholder}
          aria-label={placeholder}
          enterKeyHint="send"
          onFocus={(event) => { if (onGuest) { event.currentTarget.blur(); onGuest(); } }}
          onChange={(event) => { setText(event.target.value); setProblem(''); grow(); }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void submit(); }
          }}
        />
        <button type="submit" className="cm-send" aria-label={es ? 'Enviar' : 'Send'} disabled={sending}>
          <ArrowUp data-on={!sending || undefined} />
          <Loader2 data-on={sending || undefined} className="animate-spin" />
        </button>
      </div>
      <Reveal open={!!note}><p className="cm-note" role={problem ? 'alert' : undefined}>{said.current}</p></Reveal>
    </form>
  );
});
export default Composer;
