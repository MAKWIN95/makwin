import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getRequestUser, roleOf } from '../lib/admin-auth.js';
import { alertIfBacklogReached } from '../lib/admin-backlog.js';
import { requestBaseUrl } from '../lib/email.js';
import { findBlockedInComment, hasLink } from '../lib/moderation-text.js';
import { LIMITS, allow } from '../lib/rate-limit.js';
import { COMMENT_FIELDS, COMMENT_MAX, COMMENT_REPORT_REASONS, cleanComment, lengthOf, type CommentRefusal } from '../../shared/comments.js';

// Everything that writes comments (v1.1.74). It has no file of its own in api/ because the hosting
// plan allows twelve and there are twelve: it is reached at /api/reports?area=comentarios.

const admin = createClient(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '',
);

const STATUS: Record<CommentRefusal, number> = { empty: 400, long: 400, words: 422, link: 422, too_fast: 429, repeated: 429, closed: 403, banned: 403, gone: 404, signed_out: 401, failed: 500 };
const refuse = (res: VercelResponse, code: CommentRefusal) => res.status(STATUS[code]).json({ code });

// Counted in the comments themselves, so these hold even if the shared counter is down.
export const PER_MINUTE = 5;
export const PER_HOUR = 60;
/** The same words again: once per work, and three times in all in a day. */
export const SAME_ANYWHERE = 3;
const REPORTS_TO_HIDE = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);
const since = (ms: number) => new Date(Date.now() - ms).toISOString();

type Recent = { work_id: string; body: string; created_at: string };
const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '');

/** Whether this person is going too fast or saying the same everywhere. */
export function spamIn(recent: Recent[], workId: string, body: string, now = Date.now()): 'too_fast' | 'repeated' | null {
  const age = (row: Recent) => now - Date.parse(row.created_at);
  if (recent.filter((row) => age(row) < 60_000).length >= PER_MINUTE || recent.filter((row) => age(row) < 3_600_000).length >= PER_HOUR) return 'too_fast';
  const words = plain(body);
  // Short praise («precioso», «👏») is said many times in good faith: only the same work counts.
  const same = recent.filter((row) => (words ? plain(row.body) === words : row.body === body));
  if (same.some((row) => row.work_id === workId) || (words.length > 14 && same.length >= SAME_ANYWHERE)) return 'repeated';
  return null;
}

async function write(req: VercelRequest, res: VercelResponse, userId: string) {
  const { workId, answers } = req.body as { workId?: string; answers?: string | null };
  const body = cleanComment(req.body.body);
  if (!body) return refuse(res, 'empty');
  if (lengthOf(body) > COMMENT_MAX) return refuse(res, 'long');
  if (!isId(workId) || (answers && !isId(answers))) return refuse(res, 'gone');
  if (hasLink(body)) return refuse(res, 'link');
  if (findBlockedInComment(body).length) return refuse(res, 'words');

  const [{ data: work }, { data: me }, { data: recent, error: recentError }, { data: answered }] = await Promise.all([
    admin.from('works').select('id, user_id, title, status, comments_closed').eq('id', workId).maybeSingle(),
    admin.from('profiles').select('id, is_banned').eq('id', userId).maybeSingle(),
    admin.from('comments').select('work_id, body, created_at').eq('user_id', userId).gte('created_at', since(86_400_000)).order('created_at', { ascending: false }).limit(200),
    answers ? admin.from('comments').select('id, work_id, user_id, parent_id, hidden').eq('id', answers).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (recentError) throw recentError;
  if (!work || work.status !== 'published') return refuse(res, 'gone');
  if (!me || me.is_banned) return refuse(res, 'banned');
  if (work.comments_closed) return refuse(res, 'closed');
  if (answers && (!answered || answered.hidden || answered.work_id !== workId)) return refuse(res, 'gone');
  const spam = spamIn(recent ?? [], workId, body);
  if (spam) return refuse(res, spam);

  const { data: made, error } = await admin
    .from('comments')
    .insert({
      work_id: workId,
      user_id: userId,
      parent_id: answered ? answered.parent_id ?? answered.id : null,
      reply_to: answered?.parent_id ? answered.user_id : null,
      body,
    })
    .select(COMMENT_FIELDS)
    .single();
  if (error) throw error;

  await tell(work, (made as unknown as { id: string }).id, userId, answered?.user_id ?? null);
  return res.status(200).json({ comment: made });
}

/** Who hears about it: the one answered, and the artist. Nobody twice, and nobody about themselves. */
export function listeners(artistId: string, writerId: string, answeredId: string | null): { user_id: string; kind: 'work_commented' | 'comment_reply' }[] {
  const heard: { user_id: string; kind: 'work_commented' | 'comment_reply' }[] = [];
  if (answeredId && answeredId !== writerId) heard.push({ user_id: answeredId, kind: 'comment_reply' });
  if (artistId !== writerId && artistId !== answeredId) heard.push({ user_id: artistId, kind: 'work_commented' });
  return heard;
}

// The comment is already there: a notice that fails must not look like a comment that failed.
async function tell(work: { id: string; user_id: string; title: string }, commentId: string, writerId: string, answeredId: string | null) {
  const rows = listeners(work.user_id, writerId, answeredId).map((row) => ({ ...row, work_id: work.id, title: work.title, actor_id: writerId, comment_id: commentId }));
  if (!rows.length) return;
  const { error } = await admin.from('notifications').insert(rows);
  if (error) return void console.error('[COMMENTS] Could not leave the notice:', error.message);
  // What was read long ago does not pile up for ever.
  await admin.from('notifications').delete().in('user_id', rows.map((row) => row.user_id)).in('kind', ['work_commented', 'comment_reply']).lt('read_at', since(60 * 86_400_000));
}

async function remove(req: VercelRequest, res: VercelResponse, userId: string, isAdmin: boolean) {
  const id = req.query?.id;
  if (!isId(id)) return refuse(res, 'gone');
  const { data: comment } = await admin.from('comments').select('id, user_id, work:works!comments_work_id_fkey(user_id)').eq('id', id).maybeSingle();
  // Already gone is what was wanted.
  if (!comment) return res.status(200).json({ success: true });
  const artist = (comment.work as unknown as { user_id: string } | null)?.user_id;
  if (comment.user_id !== userId && artist !== userId && !isAdmin) return res.status(403).json({ code: 'failed' });
  const { error } = await admin.from('comments').delete().eq('id', id);
  if (error) throw error;
  return res.status(200).json({ success: true });
}

async function report(req: VercelRequest, res: VercelResponse, userId: string) {
  const { report: id, reason } = req.body as { report?: string; reason?: string };
  if (!isId(id) || !COMMENT_REPORT_REASONS.some(({ value }) => value === reason)) return res.status(400).json({ code: 'failed' });
  if (!(await allow(LIMITS.report, userId))) return refuse(res, 'too_fast');
  const { data: comment } = await admin.from('comments').select('id, user_id, hidden').eq('id', id).maybeSingle();
  if (!comment || comment.user_id === userId) return res.status(200).json({ success: true });
  const { error } = await admin.from('comment_reports').upsert({ comment_id: id, reporter_id: userId, reason }, { onConflict: 'comment_id,reporter_id', ignoreDuplicates: true });
  if (error) throw error;
  const { count } = await admin.from('comment_reports').select('reporter_id', { count: 'exact', head: true }).eq('comment_id', id);
  if ((count ?? 0) >= REPORTS_TO_HIDE && !comment.hidden) await admin.from('comments').update({ hidden: true }).eq('id', id);
  await alertIfBacklogReached(requestBaseUrl(req.headers));
  return res.status(200).json({ success: true });
}

async function close(req: VercelRequest, res: VercelResponse, userId: string) {
  const { workId, closed } = req.body as { workId?: string; closed?: boolean };
  if (!isId(workId) || typeof closed !== 'boolean') return res.status(400).json({ code: 'failed' });
  const { data, error } = await admin.from('works').update({ comments_closed: closed }).eq('id', workId).eq('user_id', userId).select('id');
  if (error) throw error;
  return data?.length ? res.status(200).json({ success: true }) : refuse(res, 'gone');
}

/** A person has looked at a reported comment: it stays (and comes back), or it goes. */
async function decide(req: VercelRequest, res: VercelResponse) {
  const { commentId, decision } = req.body as { commentId?: string; decision?: string };
  if (!isId(commentId) || (decision !== 'keep' && decision !== 'delete')) return res.status(400).json({ code: 'failed' });
  if (decision === 'delete') {
    const { error } = await admin.from('comments').delete().eq('id', commentId);
    if (error) throw error;
  } else {
    const { error } = await admin.from('comment_reports').delete().eq('comment_id', commentId);
    if (error) throw error;
    const { error: backError } = await admin.from('comments').update({ hidden: false }).eq('id', commentId);
    if (backError) throw backError;
  }
  return res.status(200).json({ success: true });
}

const NEW_FOR_DAYS = 60;

/** For the panel: new works nobody has said a word about, and the comments somebody has reported. */
export async function loadCommentsPanel(ownId: string) {
  const [works, reported] = await Promise.all([
    admin
      .from('works')
      .select('id, title, work_type, file_url, cover_url, description, created_at, user:profiles!works_user_id_fkey(username, display_name)')
      .eq('status', 'published').eq('comment_count', 0).eq('comments_closed', false).neq('user_id', ownId)
      .gte('created_at', since(NEW_FOR_DAYS * 86_400_000))
      .order('created_at', { ascending: false })
      .limit(60),
    admin
      .from('comment_reports')
      .select('reason, created_at, comment:comments(id, body, hidden, work_id, author:profiles!comments_user_id_fkey(username), work:works!comments_work_id_fkey(title))')
      .order('created_at', { ascending: false })
      .limit(200),
  ]);
  if (works.error) throw works.error;
  if (reported.error) throw reported.error;
  const byComment = new Map<string, any>();
  for (const row of (reported.data ?? []) as any[]) {
    if (!row.comment) continue;
    const known = byComment.get(row.comment.id) ?? { ...row.comment, reasons: [], people: 0 };
    known.people += 1;
    if (!known.reasons.includes(row.reason)) known.reasons.push(row.reason);
    byComment.set(row.comment.id, known);
  }
  // The example accounts are ours: nobody is waiting for an answer there.
  const silent = ((works.data ?? []) as any[]).filter((work) => !work.user?.username?.startsWith('ejemplo_'));
  return { silent, reportedComments: [...byComment.values()] };
}

export async function commentsHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const user = await getRequestUser(req.headers.authorization);
    if (!user) return refuse(res, 'signed_out');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const isAdmin = roleOf(user) !== null;
    if (req.method === 'POST') return body.report ? await report(req, res, user.id) : await write(req, res, user.id);
    if (req.method === 'DELETE') return await remove(req, res, user.id, isAdmin);
    if (req.method === 'PATCH') {
      if (!body.commentId) return await close(req, res, user.id);
      return isAdmin ? await decide(req, res) : res.status(401).json({ code: 'failed' });
    }
    return res.status(405).json({ code: 'failed' });
  } catch (error: any) {
    console.error('[COMMENTS]', error?.message || error);
    return refuse(res, 'failed');
  }
}
