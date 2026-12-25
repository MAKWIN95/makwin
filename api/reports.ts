import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { LIMITS, allow, tooMany } from '../server/lib/rate-limit.js';
import { getRequestUser, roleOf, signedInRecently, type AdminRole } from '../server/lib/admin-auth.js';
import { alertIfBacklogReached } from '../server/lib/admin-backlog.js';
import { HELP_ADDRESS, requestBaseUrl, sendEmail } from '../server/lib/email.js';
import { notify } from '../server/lib/notify.js';
import { keyOf, r2Config, removeObjects } from '../server/lib/r2.js';
import { commentsHandler, loadCommentsPanel } from '../server/comments/handler.js';
import { runBackup } from '../server/lib/backup.js';
import { forgetWork } from '../server/lib/forget-work.js';
import { sweepOrphanFiles } from '../server/lib/orphan-files.js';
import { withSmallCopies } from '../shared/photo-paths.js';
import { ENTRADAS_KEY, FALLOS_KEY, ultimosDias, type EsperaStats } from '../shared/entradas.js';
import { LANZAMIENTO } from '../shared/lanzamiento.js';

// policy_reports only lets reporters read their own rows, so moderators and the
// team notification go through this endpoint.
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '',
);

const PENDING_REVIEW_FLAG = 'pending_review';
const CHECKING_FLAG = 'checking';
// Taken out of sight by several reports: only a person may put it back, never its author by editing it.
const REPORTED_FLAG = 'reported';
// A check that has not finished by then was cut short, and a person has to look.
const CHECK_GIVEN_UP_MS = 3 * 60 * 1000;
const REVIEWED_KEPT_MS = 48 * 60 * 60 * 1000;

const REASONS: Record<string, string> = {
  porno: 'Contenido +18',
  gore: 'Violencia gráfica',
  spam: 'Spam',
  acoso: 'Acoso o abuso',
  ia: 'Hecho con IA',
  copia: 'Es una copia',
  no_obra: 'No es una obra',
  otro: 'Otro',
};

// The only values the reason column accepts. Newer reasons travel in the details.
const COLUMN_REASONS = ['porno', 'gore', 'spam', 'acoso', 'otro'];

/**
 * How a report's reasons are stored: the first one the column accepts goes in `reason`
 * ("otro" stands in when there is none) and the rest lead the details as "[a+b] ".
 * "-only" at the end means the stored reason is just that stand-in.
 */
export function storedReport(chosen: string[], details: string): { reason: string; details: string | null } {
  const reason = chosen.find((value) => COLUMN_REASONS.includes(value));
  const rest = chosen.filter((value) => value !== reason);
  const marker = rest.length ? `[${rest.join('+')}${reason ? '' : '-only'}]` : '';
  return { reason: reason ?? 'otro', details: [marker, details].filter(Boolean).join(' ') || null };
}

const MAX_REASONS = 2;

async function createReport(req: VercelRequest, res: VercelResponse) {
  const user = await getRequestUser(req.headers.authorization);
  if (!user) return res.status(401).json({ error: 'No autorizado' });
  if (!(await allow(LIMITS.report, user.id))) return tooMany(res, LIMITS.report);

  const { workId, reasons, details } = (req.body || {}) as { workId?: string; reasons?: unknown; details?: string };
  const chosen = Array.isArray(reasons) ? [...new Set(reasons.map(String))] : [];
  const cleanDetails = String(details ?? '').trim().slice(0, 1000);
  if (
    !workId || chosen.length === 0 || chosen.length > MAX_REASONS ||
    chosen.some((reason) => !Object.keys(REASONS).includes(reason)) ||
    ((chosen.includes('otro') || chosen.includes('copia')) && !cleanDetails)
  ) {
    return res.status(400).json({ error: 'Datos no válidos' });
  }

  const { data: work } = await supabaseAdmin.from('works').select('id').eq('id', workId).maybeSingle();
  if (!work) return res.status(404).json({ error: 'Obra no encontrada' });

  // One report per person and work, so insisting never counts twice towards the automatic removal.
  const { data: existing } = await supabaseAdmin
    .from('policy_reports')
    .select('id')
    .eq('work_id', workId)
    .eq('reporter_id', user.id)
    .maybeSingle();
  if (existing) return res.status(200).json({ success: true });

  const stored = storedReport(chosen, cleanDetails);
  const { error } = await supabaseAdmin.from('policy_reports').insert({
    work_id: workId,
    reporter_id: user.id,
    reason: stored.reason,
    details: stored.details,
  });
  if (error) throw error;

  await reviewIfTakenDown(workId);
  await alertIfBacklogReached(requestBaseUrl(req.headers));
  return res.status(200).json({ success: true });
}

/**
 * The database hides a work when several people have reported it. Until v1.1.62 it just vanished: its
 * author read «the team has taken it down» with nobody having looked. Now it waits in the panel with
 * the held ones, and its author is told that a person will look at it.
 */
async function reviewIfTakenDown(workId: string) {
  const { data: work } = await supabaseAdmin.from('works').select('user_id, title, status, policy_flags').eq('id', workId).maybeSingle();
  const flags: string[] = work?.policy_flags ?? [];
  if (!work || work.status !== 'removed_policy' || flags.includes(PENDING_REVIEW_FLAG) || !flags.length) return;
  const { data: moved, error } = await supabaseAdmin
    .from('works')
    .update({ policy_flags: [PENDING_REVIEW_FLAG, REPORTED_FLAG] })
    .eq('id', workId)
    .eq('status', 'removed_policy')
    .not('policy_flags', 'cs', `{${PENDING_REVIEW_FLAG}}`)
    .select('id');
  if (error) { console.error('[REPORTS] Could not queue a reported work:', error.message); return; }
  if (moved?.length) await notify(supabaseAdmin, work.user_id, 'work_held', { id: workId, title: work.title });
}

/** A person has looked at the work and it stays: the reports about it are answered, and do not count again. */
async function answerReports(workId: string) {
  const { error } = await supabaseAdmin.from('policy_reports').update({ reviewed: true, reviewed_at: new Date().toISOString() }).eq('work_id', workId).eq('reviewed', false);
  if (error) console.warn('[REPORTS] Could not close the reports of a work:', error.message);
}

// There is no schedule to run this on: opening the panel is the only moment they could be seen.
async function deleteOldReviewedReports() {
  const { error } = await supabaseAdmin
    .from('policy_reports')
    .delete()
    .eq('reviewed', true)
    .lt('reviewed_at', new Date(Date.now() - REVIEWED_KEPT_MS).toISOString());
  if (error) console.warn('[REPORTS] Could not delete old reports:', error.message);
}

const REPORTS_QUERY = 'id, reason, details, reviewed, created_at, work:works(id, title, status), reporter:profiles(username)';

const DAYS_SHOWN = 7;

// The early-access numbers (v1.1.42): people who got in with the password, wrong tries, accounts
// made and works with the «Primeras obras» seal. A missing number is shown as unknown, never 0.
async function loadEspera(): Promise<EsperaStats> {
  const url = process.env.STORAGE_KV_REST_API_URL;
  const token = process.env.STORAGE_KV_REST_API_TOKEN;
  const days = ultimosDias(DAYS_SHOWN);
  const keys = [ENTRADAS_KEY, FALLOS_KEY, ...days.flatMap((day) => [`${ENTRADAS_KEY}:${day}`, `${FALLOS_KEY}:${day}`])];
  const counts: number[] = new Array(keys.length).fill(0);
  if (url && token) {
    try {
      const res = await fetch(`${url}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify([['MGET', ...keys]]),
      });
      const out = (await res.json()) as Array<{ result?: Array<string | null> }>;
      (out?.[0]?.result ?? []).forEach((value, i) => { counts[i] = Number(value) || 0; });
    } catch (err) {
      console.warn('[REPORTS] Could not read the early-access counts:', err);
    }
  }
  const [accounts, firstWorks] = await Promise.all([
    supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('works').select('id', { count: 'exact', head: true }).eq('status', 'published').lt('created_at', LANZAMIENTO),
  ]);
  return {
    entradas: counts[0],
    fallos: counts[1],
    dias: days.map((dia, i) => ({ dia, entradas: counts[2 + i * 2], fallos: counts[3 + i * 2] })),
    cuentas: accounts.error ? null : accounts.count ?? null,
    primerasObras: firstWorks.error ? null : firstWorks.count ?? null,
  };
}

// Everything the admin panel shows, in one request: one cold start and one
// session check instead of three, and the tabs then open instantly.
async function loadPanel(res: VercelResponse, role: AdminRole, userId: string) {
  await deleteOldReviewedReports();
  const [messages, reports, held, espera, talk] = await Promise.all([
    supabaseAdmin.from('help_messages').select('*').order('created_at', { ascending: false }),
    supabaseAdmin.from('policy_reports').select(REPORTS_QUERY).order('created_at', { ascending: false }),
    supabaseAdmin
      .from('works')
      .select('id, title, description, lyrics, hashtags, work_type, file_url, cover_url, extra_images, policy_flags, created_at, updated_at, user:profiles!works_user_id_fkey(username)')
      .eq('status', 'removed_policy')
      .contains('policy_flags', [PENDING_REVIEW_FLAG])
      .order('created_at', { ascending: false }),
    loadEspera().catch((err) => { console.warn('[REPORTS] Early-access numbers failed:', err); return null; }),
    // The rest of the panel must open even if this part fails.
    loadCommentsPanel(userId).catch((err) => { console.warn('[REPORTS] Comments failed:', err?.message || err); return { silent: [], reportedComments: [] }; }),
  ]);
  const failed = messages.error || reports.error || held.error;
  if (failed) throw failed;
  const decided = (held.data ?? []).filter((work) => (
    !work.policy_flags?.includes(CHECKING_FLAG) || Date.now() - Date.parse(work.updated_at ?? work.created_at) > CHECK_GIVEN_UP_MS
  ));
  return res.status(200).json({ role, messages: messages.data, reports: reports.data, held: decided, espera, ...talk });
}

function storagePath(url: string | null): string | null {
  const marker = '/object/public/works/';
  const at = url?.indexOf(marker) ?? -1;
  return url && at >= 0 ? decodeURIComponent(url.slice(at + marker.length)) : null;
}

// A removal is rare and serious enough to also be worth an email: its author may
// never come back to read it. Everything else only waits in the app.
async function emailRemoval(userId: string, title: string) {
  const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
  const email = data?.user?.email;
  if (!email) return;
  const language = data.user?.user_metadata?.language_preference === 'en' ? 'en' : 'es';
  const es = language === 'es';
  await sendEmail({
    to: email,
    subject: es ? `Tu obra «${title}» no se ha publicado` : `Your work "${title}" was not published`,
    content: {
      language,
      title: es ? 'Tu obra no se ha publicado' : 'Your work was not published',
      preheader: title,
      blocks: [
        { type: 'text', text: es ? `Hemos revisado «${title}» y no cumple las normas de MAKWIN, así que la hemos eliminado.` : `We have reviewed "${title}" and it does not follow the MAKWIN rules, so we have removed it.` },
        { type: 'note', text: es ? `Si crees que es un error, escríbenos a ${HELP_ADDRESS}.` : `If you think this is a mistake, write to us at ${HELP_ADDRESS}.` },
      ],
    },
  });
}

async function decideHeldWork(req: VercelRequest, res: VercelResponse) {
  const { heldWorkId: id, decision } = (req.body || {}) as { heldWorkId?: string; decision?: string };
  if (!id || (decision !== 'approve' && decision !== 'delete')) return res.status(400).json({ error: 'Datos no válidos' });

  const { data: work, error } = await supabaseAdmin
    .from('works')
    .select('id, user_id, title, file_url, cover_url, extra_images, policy_flags')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!work || !work.policy_flags?.includes(PENDING_REVIEW_FLAG)) return res.status(404).json({ error: 'Obra no encontrada' });

  if (decision === 'approve') {
    const { error: updateError } = await supabaseAdmin.from('works').update({ status: 'published', policy_flags: [] }).eq('id', id);
    if (updateError) throw updateError;
    await answerReports(id);
  } else {
    await forgetWork(supabaseAdmin, id, work.user_id);
    const { error: deleteError } = await supabaseAdmin.from('works').delete().eq('id', id);
    if (deleteError) throw deleteError;
    const urls = [work.file_url, work.cover_url, ...(work.extra_images ?? [])];
    const r2 = r2Config();
    const keys = urls.map((url) => keyOf(r2, url)).filter((key): key is string => !!key);
    if (r2 && keys.length) await removeObjects(r2, withSmallCopies(keys));
    const paths = urls.map(storagePath).filter((path): path is string => !!path);
    if (paths.length) {
      const { error: storageError } = await supabaseAdmin.storage.from('works').remove(withSmallCopies(paths));
      if (storageError) console.warn('[REPORTS] Could not remove held files:', storageError.message);
    }
  }
  if (decision === 'approve') {
    await notify(supabaseAdmin, work.user_id, 'work_approved', { id: work.id, title: work.title });
  } else {
    await notify(supabaseAdmin, work.user_id, 'work_rejected', { id: null, title: work.title });
    await emailRemoval(work.user_id, work.title);
  }
  return res.status(200).json({ success: true });
}

async function listAdmins(res: VercelResponse) {
  const users = [];
  for (let page = 1; ; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 200) break;
  }
  const admins = users.filter((user) => roleOf(user));
  const { data: profiles, error } = await supabaseAdmin
    .from('profiles')
    .select('id, username')
    .in('id', admins.map((user) => user.id));
  if (error) throw error;
  const usernames = new Map((profiles ?? []).map((profile) => [profile.id, profile.username]));
  return res.status(200).json({
    admins: admins
      .map((user) => ({ id: user.id, username: usernames.get(user.id) ?? null, role: roleOf(user) }))
      .sort((a, b) => (a.role === b.role ? 0 : a.role === 'owner' ? -1 : 1)),
  });
}

// Owner only, and only after a recent sign-in. The flag lives in app_metadata,
// which users cannot edit themselves.
async function changeAdmin(req: VercelRequest, res: VercelResponse, actorId: string) {
  const { adminAction, username } = (req.body || {}) as { adminAction?: string; username?: string };
  const clean = String(username ?? '').trim().replace(/^@/, '');
  if ((adminAction !== 'grant' && adminAction !== 'revoke') || !/^[a-zA-Z0-9_.-]{1,40}$/.test(clean)) {
    return res.status(400).json({ code: 'invalid_username' });
  }

  const pattern = clean.replace(/[\\%_]/g, '\\$&');
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('id, username, is_banned')
    .ilike('username', pattern)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return res.status(404).json({ code: 'user_not_found' });

  const { data: target, error: targetError } = await supabaseAdmin.auth.admin.getUserById(profile.id);
  if (targetError || !target?.user) return res.status(404).json({ code: 'user_not_found' });
  if (roleOf(target.user) === 'owner') return res.status(400).json({ code: 'is_owner' });

  const granting = adminAction === 'grant';
  if (granting && !target.user.email_confirmed_at) return res.status(400).json({ code: 'email_not_confirmed' });
  if (granting && profile.is_banned) return res.status(400).json({ code: 'banned_user' });

  const { error } = await supabaseAdmin.auth.admin.updateUserById(profile.id, {
    app_metadata: { ...target.user.app_metadata, makwin_admin: granting },
  });
  if (error) throw error;
  console.info(`[ADMIN-ACCESS] ${actorId} ${adminAction} ${profile.id}`);

  await notify(supabaseAdmin, profile.id, granting ? 'admin_granted' : 'admin_revoked');
  return res.status(200).json({ success: true });
}

// The nightly copy of the database. Vercel's schedule calls it with CRON_SECRET; the
// owner can also start it from a signed-in admin session.
async function backupNow(res: VercelResponse) {
  const storage = r2Config();
  if (!storage) return res.status(503).json({ error: 'storage not configured' });
  const result = await runBackup(
    {
      url: process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '',
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '',
      admin: supabaseAdmin,
    },
    storage,
  );
  console.log('[backup]', JSON.stringify(result));
  // Then the files nobody uses any more; it never stops the copy from being reported.
  try {
    console.log('[orphans]', JSON.stringify(await sweepOrphanFiles(supabaseAdmin, storage)));
  } catch (error: any) {
    console.error('[orphans] Not swept:', error?.message || error);
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(result);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.query?.area === 'comentarios') return await commentsHandler(req, res);
    if (req.method === 'POST') return await createReport(req, res);

    const cronSecret = process.env.CRON_SECRET;
    const fromSchedule = Boolean(cronSecret) && req.headers.authorization === `Bearer ${cronSecret}`;
    if (req.method === 'GET' && req.query?.action === 'backup' && fromSchedule) return await backupNow(res);

    const user = await getRequestUser(req.headers.authorization);
    const role = roleOf(user);

    if (req.method === 'GET' && req.query?.action === 'backup') {
      if (!user || role !== 'owner' || !signedInRecently(user)) return res.status(403).json({ error: 'forbidden' });
      return await backupNow(res);
    }

    // Lets the menu know whether to show the panel; the role alone reveals nothing.
    if (req.method === 'GET' && req.query?.scope === 'access') {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ role });
    }

    if (!user || !role) return res.status(401).json({ error: 'No autorizado' });
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'GET' && req.query?.scope === 'panel') return await loadPanel(res, role, user.id);

    if (req.method === 'GET' && req.query?.scope === 'admins') {
      if (role !== 'owner') return res.status(403).json({ error: 'No autorizado' });
      return await listAdmins(res);
    }

    if (req.method === 'PATCH' && req.body?.adminAction) {
      if (role !== 'owner') return res.status(403).json({ error: 'No autorizado' });
      if (!signedInRecently(user)) return res.status(403).json({ code: 'recent_login_required' });
      return await changeAdmin(req, res, user.id);
    }

    if (req.method === 'PATCH' && req.body?.heldWorkId) return await decideHeldWork(req, res);

    if (req.method === 'GET') {
      await deleteOldReviewedReports();
      const { data, error } = await supabaseAdmin
        .from('policy_reports')
        .select(REPORTS_QUERY)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json({ reports: data || [] });
    }

    if (req.method === 'PATCH') {
      const { id, reviewed, workId, workStatus } = (req.body || {}) as {
        id?: string;
        reviewed?: boolean;
        workId?: string;
        workStatus?: string;
      };
      if (workId) {
        if (workStatus !== 'published' && workStatus !== 'removed_policy') {
          return res.status(400).json({ error: 'Datos no válidos' });
        }
        const back = workStatus === 'published';
        const { error } = await supabaseAdmin.from('works').update({ status: workStatus, policy_flags: [] }).eq('id', workId);
        if (error) throw error;
        if (back) await answerReports(workId);
        return res.status(200).json({ success: true });
      }
      if (!id || typeof reviewed !== 'boolean') return res.status(400).json({ error: 'Datos no válidos' });
      const { error } = await supabaseAdmin.from('policy_reports').update({ reviewed, reviewed_at: reviewed ? new Date().toISOString() : null }).eq('id', id);
      if (error) throw error;
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('[REPORTS] Error:', error);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}
