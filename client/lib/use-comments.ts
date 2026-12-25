import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { authHeaders } from '@/lib/adminApi';
import { COMMENT_FIELDS, type CommentRefusal, type CommentReportReason, type WorkComment } from '@shared/comments';

// The comments of one work (v1.1.74): read straight from the database, a few at a time, and
// written through the server. Answers are only asked for when somebody opens them.

const FIRST = 8;
const NEXT = 20;
const ANSWERS = 10;
/** Time to change your mind before a comment really goes. */
export const UNDO_MS = 5000;
const API = '/api/reports?area=comentarios';

export interface Shown extends WorkComment {
  /** Just written: it unfolds into its place. */
  fresh?: boolean;
  /** On its way out: it folds away. */
  leaving?: boolean;
}

export interface Answers { list: Shown[]; open: boolean; loading: boolean; more: boolean }

export class CommentError extends Error {
  constructor(public code: CommentRefusal) { super(code); }
}

async function call(method: string, body?: unknown, query = '') {
  let response: Response;
  try {
    response = await fetch(API + query, { method, headers: { 'Content-Type': 'application/json', ...(await authHeaders()) }, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new CommentError('failed');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new CommentError((data?.code as CommentRefusal) || 'failed');
  return data;
}

export const sendComment = async (workId: string, body: string, answers?: string | null): Promise<WorkComment> => (await call('POST', { workId, body, answers: answers ?? null })).comment;
export const reportComment = (id: string, reason: CommentReportReason) => call('POST', { report: id, reason });
export const closeComments = (workId: string, closed: boolean) => call('PATCH', { workId, closed });

const query = () => supabase.from('comments').select(COMMENT_FIELDS);
const rows = (data: unknown) => (data ?? []) as Shown[];

// Taken away but still undoable: if the page closes before the time is up, they go then.
const waiting = new Map<string, () => void>();
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => waiting.forEach((go) => go()));

export function useComments(workId: string | undefined, known: number | undefined, focusId: string | null) {
  const [top, setTop] = useState<Shown[]>([]);
  const [answers, setAnswers] = useState<Record<string, Answers>>({});
  const [count, setCount] = useState(known ?? 0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [more, setMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const generation = useRef(0);
  const busy = useRef(false);

  const patchAnswers = (root: string, change: (current: Answers) => Answers) =>
    setAnswers((all) => ({ ...all, [root]: change(all[root] ?? { list: [], open: false, loading: false, more: false }) }));

  const load = useCallback(async () => {
    if (!workId || known === undefined) return;
    const mine = ++generation.current;
    setCount(known);
    // A work with none costs no question at all.
    if (!known && !focusId) { setTop([]); setMore(false); setStatus('ready'); return; }
    setStatus('loading');
    try {
      const [{ data, error }, focused] = await Promise.all([
        query().eq('work_id', workId).is('parent_id', null).order('created_at', { ascending: false }).order('id').range(0, FIRST - 1),
        focusId ? findFocused(workId, focusId) : null,
      ]);
      if (error) throw error;
      if (mine !== generation.current) return;
      const list = rows(data);
      setMore(list.length === FIRST);
      // The one a notice talks about comes first, with its conversation open.
      setTop(focused ? [focused.root, ...list.filter((one) => one.id !== focused.root.id)] : list);
      if (focused?.answers) patchAnswers(focused.root.id, () => ({ list: focused.answers!, open: true, loading: false, more: focused.root.reply_count > focused.answers!.length }));
      setStatus('ready');
    } catch (error: any) {
      console.error('[Comments] Could not load:', error?.message || error);
      if (mine === generation.current) setStatus('failed');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workId, known === undefined, focusId]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);

  const loadMore = async () => {
    const last = top.filter((one) => !one.fresh).slice(-1)[0];
    if (busy.current || !workId || !last) return;
    busy.current = true;
    setLoadingMore(true);
    const oldest = top.reduce((min, one) => (one.created_at < min ? one.created_at : min), last.created_at);
    const { data, error } = await query().eq('work_id', workId).is('parent_id', null).lte('created_at', focusId ? last.created_at : oldest).order('created_at', { ascending: false }).order('id').range(0, NEXT);
    busy.current = false;
    setLoadingMore(false);
    if (error) return void setMore(true);
    const list = rows(data);
    setTop((now) => [...now, ...list.filter((one) => !now.some((known) => known.id === one.id)).map((one) => ({ ...one, fresh: true }))]);
    setMore(list.length > NEXT);
  };

  const loadAnswers = async (root: string) => {
    const now = answers[root]?.list ?? [];
    const last = now.filter((one) => !one.fresh).slice(-1)[0];
    patchAnswers(root, (current) => ({ ...current, open: true, loading: true }));
    let ask = query().eq('parent_id', root).order('created_at', { ascending: true }).order('id').range(0, ANSWERS);
    if (last) ask = ask.gte('created_at', last.created_at);
    const { data, error } = await ask;
    patchAnswers(root, (current) => {
      if (error) return { ...current, loading: false, open: current.list.length > 0 };
      const added = rows(data).filter((one) => !current.list.some((known) => known.id === one.id));
      return { list: [...current.list, ...added].sort((a, b) => (a.created_at < b.created_at ? -1 : 1)), open: true, loading: false, more: rows(data).length > ANSWERS };
    });
  };
  const toggleAnswers = (root: Shown) => {
    const current = answers[root.id];
    if (current?.open) return patchAnswers(root.id, (now) => ({ ...now, open: false }));
    const kept = current?.list.length ?? 0;
    if (kept && kept >= root.reply_count) return patchAnswers(root.id, (now) => ({ ...now, open: true }));
    void loadAnswers(root.id);
  };

  /** Throws a CommentError with the reason when it is not accepted. */
  const send = async (body: string, answering?: Shown | null) => {
    if (!workId) return;
    const made: Shown = { ...(await sendComment(workId, body, answering?.id)), fresh: true };
    setCount((n) => n + 1);
    if (!made.parent_id) return setTop((now) => [made, ...now]);
    const root = made.parent_id;
    setTop((now) => now.map((one) => (one.id === root ? { ...one, reply_count: one.reply_count + 1 } : one)));
    patchAnswers(root, (current) => ({ ...current, open: true, list: [...current.list, made] }));
  };

  /** Folds it away at once and gives back how to undo it; it really goes a few seconds later. */
  const remove = (comment: Shown, onFailed: () => void): (() => void) => {
    const root = comment.parent_id;
    const gone = 1 + (root ? 0 : comment.reply_count);
    const mark = (leaving: boolean) => {
      const change = (list: Shown[]) => list.map((one) => (one.id === comment.id ? { ...one, leaving, fresh: !leaving } : one));
      if (root) {
        patchAnswers(root, (current) => ({ ...current, list: change(current.list) }));
        setTop((now) => now.map((one) => (one.id === root ? { ...one, reply_count: Math.max(0, one.reply_count + (leaving ? -1 : 1)) } : one)));
      } else setTop(change);
      setCount((n) => Math.max(0, n + (leaving ? -gone : gone)));
    };
    mark(true);
    let done = false;
    const token = authHeaders();
    let ready: Record<string, string> = {};
    void token.then((headers) => { ready = headers; });
    const go = async () => {
      if (done) return;
      done = true;
      waiting.delete(comment.id);
      window.clearTimeout(timer);
      try {
        // `keepalive`: it still arrives if the page is closing.
        const response = await fetch(`${API}&id=${comment.id}`, { method: 'DELETE', headers: ready, keepalive: true });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
      } catch (error) {
        console.error('[Comments] Could not remove:', error);
        mark(false);
        onFailed();
      }
    };
    const timer = window.setTimeout(go, UNDO_MS);
    waiting.set(comment.id, go);
    return () => {
      if (done) return;
      done = true;
      waiting.delete(comment.id);
      window.clearTimeout(timer);
      mark(false);
    };
  };

  return { top, answers, count, status, more, loadingMore, load, loadMore, loadAnswers, toggleAnswers, send, remove };
}

export type CommentsState = ReturnType<typeof useComments>;

async function findFocused(workId: string, id: string): Promise<{ root: Shown; answers: Shown[] | null } | null> {
  const { data } = await query().eq('id', id).eq('work_id', workId).maybeSingle();
  const one = data as unknown as Shown | null;
  if (!one) return null;
  if (!one.parent_id) return { root: one, answers: null };
  const [{ data: root }, { data: before }] = await Promise.all([
    query().eq('id', one.parent_id).maybeSingle(),
    query().eq('parent_id', one.parent_id).lte('created_at', one.created_at).order('created_at', { ascending: false }).limit(ANSWERS),
  ]);
  return root ? { root: root as unknown as Shown, answers: rows(before).reverse() } : null;
}
