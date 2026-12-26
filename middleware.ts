import { ESPERA_ACTIVA, LANZAMIENTO, estaCerrada } from './shared/lanzamiento';
import { DIA_SECONDS, ENTRADAS_KEY, FALLOS_KEY, diaMadrid } from './shared/entradas';
import { next } from '@vercel/functions/middleware';
import { paginaEspera, type CuentaConfig } from './server/espera/pagina';
import { LEGAL_PATHS, paginaLegal } from './server/espera/legal';
import { cardFor } from './server/compartir/tarjeta';
import type { LegalDoc } from './client/lib/legal-texts';
import { GUIAS_FILES, guiasEn } from './server/guias/pagina';
import { CONVOCATORIAS_PATH, paginaConvocatorias } from './server/convocatorias/pagina';
import { enEn } from './server/en/pagina';
import { ptEn } from './server/pt/pagina';
import { historiasEn } from './server/historias/pagina';
import { visitasEn } from './server/visitas/visitas';
import { eligeIdioma, lenguaDelVisitante, recuerda, LENGUAS, type Lengua } from './server/guias/idiomas';
import { isSearchRobot, mapaDelSitio, paginaParaBuscador } from './server/buscadores/buscadores';

// The waiting room (v1.1.33). While it is on, makwin.art is closed: every address answers
// with the countdown page and its early-access password box, and nothing else of the site
// (pages, code, API, files) is served until the visitor has entered the password.
//
// Why it can't be skipped: this runs on Vercel before anything is served or cached, so the
// site's code never reaches a visitor without the pass. The pass is a cookie the browser
// can't read or write by script (HttpOnly), signed with a server secret (HMAC-SHA256) and
// dated; changing a letter or the date breaks the signature. The password is only compared
// here, on the server, and each address gets a few tries per 10 minutes.
//
// It opens by itself at LANZAMIENTO. To open it before: set ESPERA_ACTIVA (in shared/lanzamiento.ts) to false and publish.
//
// Since v1.1.45 the pass in the browser lasts 24 hours, and an account that has once got in
// (with the password, the invitation link, or by being inside with a pass) keeps the access:
// back in the waiting room it gets a button «Entrar a MAKWIN» instead of the password.

export { ESPERA_ACTIVA };

/** When the countdown reaches zero: Wed 20 Jan 2027, 20:00 in Madrid. The site opens by itself then (SE_ABRE_SOLA). */
export { LANZAMIENTO };

export const COOKIE = 'makwin_acceso';
/** How long the pass in the browser lasts: once a day the countdown greets you again. */
export const PASS_HOURS = 24;
/** Code and API calls still answer this long after the pass ends, so nothing open is cut halfway. */
const GRACE_HOURS = 12;
export const ENTRY_PATH = '/__acceso';
/** Where an account asks whether it has the access, and uses it (v1.1.45). */
export const ACCOUNT_PATH = '/__acceso/cuenta';
/** The mark on an account that got in early. Lives in app_metadata, which only the server can write. */
export const ACCOUNT_FLAG = 'acceso_espera';
const passCookie = (pass: string) => `${COOKIE}=${pass}; Path=/; Max-Age=${PASS_HOURS * 3600}; HttpOnly; Secure; SameSite=Lax`;
const TRIES = { max: 8, seconds: 10 * 60 };

/** The only files a visitor without the pass may load: exactly these addresses, nothing below them. */
const OPEN_FILES = new Set([
  '/espera/espera.css',
  '/espera/espera.js',
  '/espera/palabras.js',
  '/contador.js',
  '/espera/inter-400.woff2',
  '/espera/inter-600.woff2',
  '/espera/inter-800.woff2',
  '/theme-boot.js',
  '/favicon.ico',
  '/favicon.svg',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/manifest.json',
  '/compartir.png',
  '/robots.txt',
  // Proves to Bing (IndexNow) that the addresses we tell it about are ours. Public on purpose.
  '/478df23d3d8ae67267e5f547657656ec.txt',
  '/.well-known/tdmrep.json',
  ...GUIAS_FILES,
]);

type Env = Record<string, string | undefined>;
const env = (): Env => (typeof process !== 'undefined' ? process.env : {}) as Env;

const enc = new TextEncoder();

function b64url(bytes: ArrayBuffer): string {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(secret: string, text: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}

/** Same-length comparison that takes the same time wherever the first difference is. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** A new signed pass, valid for PASS_HOURS. */
export async function makePass(secret: string, now = Date.now(), hours = PASS_HOURS): Promise<string> {
  const until = Math.floor(now / 1000) + hours * 3600;
  return `${until}.${await hmac(secret, `acceso:${until}`)}`;
}

/**
 * What a pass is worth now:
 * - 'ok': signed here, not over, and no longer than a day (the 120-day passes given before
 *   v1.1.45 no longer open pages: the countdown greets their owners again);
 * - 'grace': signed here and over less than GRACE_HOURS ago, or one of those old long ones: it
 *   still opens code and API calls, so a page already open keeps working, but no new page;
 * - 'none': anything else.
 */
export async function passState(value: string | undefined, secret: string | undefined, now = Date.now()): Promise<'ok' | 'grace' | 'none'> {
  if (!value || !secret) return 'none';
  const m = /^(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(value);
  if (!m || !sameText(m[2], await hmac(secret, `acceso:${m[1]}`))) return 'none';
  const until = Number(m[1]) * 1000;
  if (until > now && until <= now + (PASS_HOURS * 3600 + 300) * 1000) return 'ok';
  return until > now - GRACE_HOURS * 3600 * 1000 ? 'grace' : 'none';
}

/** True only for a pass that opens pages now. */
export async function validPass(value: string | undefined, secret: string | undefined, now = Date.now()): Promise<boolean> {
  return (await passState(value, secret, now)) === 'ok';
}

/** Passwords are forgiving about capitals, accents, spaces and dashes: «Lienzo Azul» = «lienzo-azul». */
export function normalise(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s\-_.·/]+/g, '');
}

/** Compares the typed password with every accepted one (comma-separated in the setting). */
export async function rightPassword(typed: string, setting: string | undefined): Promise<boolean> {
  if (!setting || typeof typed !== 'string' || typed.length > 200) return false;
  const digest = async (t: string) => b64url(await crypto.subtle.digest('SHA-256', enc.encode(normalise(t))));
  const mine = await digest(typed);
  let ok = false;
  for (const p of setting.split(',')) {
    if (normalise(p)) ok = sameText(mine, await digest(p)) || ok;
  }
  return ok && normalise(typed).length > 0;
}

function cookieFrom(req: Request, name: string): string | undefined {
  const raw = req.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return undefined;
}

function visitorAddress(req: Request): string {
  const first = (h: string) => req.headers.get(h)?.split(',')[0]?.trim() || '';
  return first('x-vercel-forwarded-for') || first('x-real-ip') || first('x-forwarded-for') || 'desconocida';
}

/** Counts one try for this address in Redis; true while it is within the limit. Without Redis the password still guards the door. */
async function mayTry(req: Request, kind = 'espera', max = TRIES.max): Promise<boolean> {
  const { STORAGE_KV_REST_API_URL: url, STORAGE_KV_REST_API_TOKEN: token } = env();
  if (!url || !token) return true;
  const key = `rl:${kind}:${visitorAddress(req)}:${Math.floor(Date.now() / 1000 / TRIES.seconds)}`;
  try {
    const res = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['INCR', key], ['EXPIRE', key, String(TRIES.seconds)]]),
    });
    const out = (await res.json()) as Array<{ result?: number }>;
    const count = Number(out?.[0]?.result ?? 0);
    return count <= max;
  } catch {
    return true;
  }
}

/** Adds one to the total and to today's count of right (or wrong) passwords. Never stops anyone getting in. */
async function countEntry(right: boolean): Promise<void> {
  const { STORAGE_KV_REST_API_URL: url, STORAGE_KV_REST_API_TOKEN: token } = env();
  if (!url || !token) return;
  const total = right ? ENTRADAS_KEY : FALLOS_KEY;
  const day = `${total}:${diaMadrid()}`;
  try {
    await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['INCR', total], ['INCR', day], ['EXPIRE', day, String(DIA_SECONDS)]]),
    });
  } catch { /* a lost count is better than a closed door */ }
}

const json = (status: number, body: unknown, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });

async function enter(req: Request): Promise<Response> {
  const { EARLY_ACCESS_PASSWORD: password, GATE_SECRET: secret } = env();
  if (!(await mayTry(req))) return json(429, { error: 'Demasiados intentos. Espera unos minutos.' }, { 'Retry-After': String(TRIES.seconds) });
  let typed = '';
  try {
    const body = (await req.json()) as { clave?: unknown };
    typed = typeof body?.clave === 'string' ? body.clave : '';
  } catch { /* an empty or broken body is just a wrong password */ }
  if (!secret || !(await rightPassword(typed, password))) {
    // Only real tries count: an empty box is not someone looking for the password.
    if (secret && typed.trim()) await countEntry(false);
    return json(401, { error: 'Esa no es. Sigue buscando.' });
  }
  await countEntry(true);
  const pass = await makePass(secret);
  return json(200, { ok: true }, { 'Set-Cookie': passCookie(pass) });
}

/**
 * An invitation link (v1.1.44): www.makwin.art/?clave=<password> does exactly what typing the
 * password does (same limit of tries, same count, same pass), then sends the visitor on to the
 * same address without the password in it. A wrong one just shows the waiting room.
 */
async function enterFromLink(req: Request, url: URL): Promise<Response | null> {
  const typed = url.searchParams.get('clave');
  if (typed === null || req.method !== 'GET') return null;
  const { EARLY_ACCESS_PASSWORD: password, GATE_SECRET: secret } = env();
  if (!secret || !(await mayTry(req))) return null;
  if (!(await rightPassword(typed, password))) {
    if (typed.trim()) await countEntry(false);
    return null;
  }
  await countEntry(true);
  const pass = await makePass(secret);
  const clean = new URL(url);
  clean.searchParams.delete('clave');
  return new Response(null, {
    status: 303,
    headers: {
      // «//other.site» on its own would leave MAKWIN.
      Location: clean.pathname.replace(/^[/\\]+/, '/') + clean.search + clean.hash,
      'Set-Cookie': passCookie(pass),
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

/** The accounts service as the server sees it: its address, its public key and its service key. */
function accountsServer(): { url: string; anon: string; service: string } | null {
  const e = env();
  const url = (e.SUPABASE_URL || e.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const service = (e.SUPABASE_SERVICE_ROLE_KEY || e.SUPABASE_SECRET_KEY || '').trim();
  const anon = (e.VITE_SUPABASE_ANON_KEY || e.SUPABASE_ANON_KEY || '').trim() || service;
  if (!/^https?:\/\/[^/\s]+$/.test(url) || !service) return null;
  return { url, anon, service };
}

type Account = { id: string; app_metadata?: Record<string, unknown> };

/** The account behind a session token, asked to the accounts service itself; null if it is not a real one. */
async function accountOf(server: { url: string; anon: string }, token: string): Promise<Account | null> {
  try {
    const res = await fetch(`${server.url}/auth/v1/user`, { headers: { apikey: server.anon, Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const user = (await res.json()) as Account | null;
    return user && typeof user.id === 'string' ? user : null;
  } catch {
    return null;
  }
}

/** Marks the account as one that got in early. Only adds the mark; everything else in it stays. */
async function markAccount(server: { url: string; service: string }, user: Account): Promise<boolean> {
  try {
    const res = await fetch(`${server.url}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
      method: 'PUT',
      headers: { apikey: server.service, Authorization: `Bearer ${server.service}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ app_metadata: { ...(user.app_metadata || {}), [ACCOUNT_FLAG]: true } }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * The access kept in the account (v1.1.45). The waiting room and the site call this with the
 * session of whoever is signed in:
 * - with a pass in this browser, the account gets the mark (so it keeps the access everywhere);
 * - it answers whether the account has the access;
 * - with { entrar: true } and the access, it gives this browser a new day's pass.
 * Creating an account is not enough: it has to have got in once with a pass.
 */
async function enterWithAccount(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json(405, { error: 'Solo desde la página.' }, { Allow: 'POST' });
  if (!(await mayTry(req, 'espera-cuenta', 40))) return json(429, { error: 'Demasiados intentos. Espera unos minutos.' }, { 'Retry-After': String(TRIES.seconds) });
  const secret = env().GATE_SECRET;
  const server = accountsServer();
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!secret || !server || !token || token.length > 4000) return json(401, { acceso: false });
  let entrar = false;
  try {
    entrar = ((await req.json()) as { entrar?: unknown })?.entrar === true;
  } catch { /* no body: just asking */ }
  const user = await accountOf(server, token);
  if (!user) return json(401, { acceso: false });
  let acceso = user.app_metadata?.[ACCOUNT_FLAG] === true;
  if (!acceso && (await passState(cookieFrom(req, COOKIE), secret)) !== 'none') acceso = await markAccount(server, user);
  if (!entrar || !acceso) return json(200, { acceso });
  return json(200, { acceso, ok: true }, { 'Set-Cookie': passCookie(await makePass(secret)) });
}

/** The public address and public key of the accounts service, for the waiting room's sign-up box. */
function cuenta(): CuentaConfig | null {
  const e = env();
  const url = (e.VITE_SUPABASE_URL || e.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (e.VITE_SUPABASE_ANON_KEY || e.SUPABASE_ANON_KEY || '').trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !/^[A-Za-z0-9._-]{20,}$/.test(key)) return null;
  return { url, key };
}

/** Vercel's nightly schedule calls the backup with CRON_SECRET; it has no browser and no pass. */
function fromSchedule(req: Request, url: URL): boolean {
  const secret = env().CRON_SECRET;
  return Boolean(secret) && url.pathname === '/api/reports' && sameText(req.headers.get('authorization') || '', `Bearer ${secret}`);
}

/** The guides and the map of the site: open to everyone, also while the site is closed. */
async function siempreAbierto(req: Request): Promise<Response | null> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return null;
  const path = new URL(req.url).pathname;
  const answer = (status: number, type: string, body: string, extra: HeadersInit = {}) =>
    new Response(req.method === 'HEAD' ? null : body, { status, headers: { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'public, max-age=0, must-revalidate', ...extra } });
  if (path === '/sitemap.xml') return answer(200, 'application/xml', await mapaDelSitio(cuenta(), estaCerrada()));
  if (GUIAS_FILES.includes(path)) return null;
  if (path === CONVOCATORIAS_PATH) return answer(200, 'text/html', paginaConvocatorias({ cerrada: estaCerrada() }));
  const historia = historiasEn(path, { cerrada: estaCerrada() });
  if (historia) return answer(historia.status, 'text/html', historia.html);
  const guia = guiasEn(path, { cerrada: estaCerrada() }) ?? enEn(path, { cerrada: estaCerrada() }) ?? ptEn(path, { cerrada: estaCerrada() });
  if (!guia) return null;
  // Everybody gets the page in their language when there is one, unless they chose another.
  const idioma = guia.status === 200 ? eligeIdioma(req, isSearchRobot(req.headers.get('user-agent'))) : null;
  if (idioma) {
    const headers = { Vary: 'Accept-Language, Cookie, Referer, X-Vercel-IP-Country', 'Cache-Control': 'private, no-cache', ...(idioma.cookie ? { 'Set-Cookie': idioma.cookie } : {}) };
    // 302: for this visitor and this time. Every address stays what it is.
    return idioma.a ? answer(302, 'text/html', '', { ...headers, Location: idioma.a }) : answer(200, 'text/html', guia.html, headers);
  }
  return answer(guia.status, 'text/html', guia.html, guia.a ? { Location: guia.a } : {});
}

export default async function middleware(req: Request): Promise<Response> {
  // Our own visit counter, open or closed: it also counts the waiting room and the guides.
  const visitas = await visitasEn(req, env(), visitorAddress(req), accountsServer());
  if (visitas) return visitas;
  const abierto = await siempreAbierto(req);
  if (abierto) return abierto;
  // Shared links show the work itself (v1.1.48). While the site is closed the countdown answers, as to anyone.
  if (!estaCerrada()) return (await cardFor(req, cuenta())) ?? (await paginaParaBuscador(req, cuenta())) ?? next();
  const url = new URL(req.url);
  const path = url.pathname;

  if (path === ENTRY_PATH) {
    return req.method === 'POST' ? enter(req) : json(405, { error: 'Solo con el formulario.' }, { Allow: 'POST' });
  }
  if (path === ACCOUNT_PATH) return enterWithAccount(req);
  if ((req.method === 'GET' || req.method === 'HEAD') && OPEN_FILES.has(path)) return next();
  if (fromSchedule(req, url)) return next();
  // Supabase sends the account emails (confirm, new password) through this one address, with
  // no browser and no pass. It checks Supabase's signature itself and only sends emails.
  if (req.method === 'POST' && path === '/api/auth-email') return next();

  const lastPart = path.split('/').pop() || '';
  const isFile = /\.[a-z0-9]{1,8}$/i.test(lastPart);
  const wantsPage = (req.method === 'GET' || req.method === 'HEAD') && !path.startsWith('/api/') && (!isFile || lastPart.endsWith('.html'));
  const pass = await passState(cookieFrom(req, COOKIE), env().GATE_SECRET);
  // /?contador: whoever is inside can look at the countdown whenever they like (the small one
  // in the gallery leads here); the page then offers the way back in.
  const lookingAtCount = wantsPage && url.searchParams.has('contador');
  if (pass === 'ok' && !lookingAtCount) return next();
  // A page already open keeps loading its code and talking to the API until its pass is well
  // over; only a new page asks for the countdown again.
  if (pass === 'grace' && !wantsPage) return next();
  const invited = await enterFromLink(req, url);
  if (invited) return invited;

  // The language: chosen with the selector (?idioma=en, remembered), or the one the browser says.
  const pedida = url.searchParams.get('idioma');
  const elegida = pedida && Object.keys(LENGUAS).includes(pedida) ? (pedida as Lengua) : null;
  const lengua: Lengua = isSearchRobot(req.headers.get('user-agent')) ? 'es' : elegida ?? lenguaDelVisitante(req) ?? 'es';

  // Accounts can be made in the waiting room, so the terms and privacy policy must be readable.
  if ((req.method === 'GET' || req.method === 'HEAD') && LEGAL_PATHS.has(path)) {
    const e = env();
    const owner = { name: (e.VITE_LEGAL_NAME || '').trim(), taxId: (e.VITE_LEGAL_TAX_ID || '').trim(), address: (e.VITE_LEGAL_ADDRESS || '').trim(), email: 'help@makwin.art' };
    return new Response(req.method === 'HEAD' ? null : paginaLegal(path.slice(1) as LegalDoc, owner, lengua === 'es' ? 'es' : 'en'), {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex' },
    });
  }

  // No pass: the site's code, files and API stay shut.
  if (path.startsWith('/api/')) return json(401, { error: 'La web está cerrada hasta el lanzamiento.', code: 'espera' });
  if (!wantsPage) return new Response('La web está cerrada hasta el lanzamiento.', { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

  // Only the plain front page may be kept by search engines; every other address says the same.
  const portada = path === '/' && !url.search;
  return new Response(req.method === 'HEAD' ? null : paginaEspera(LANZAMIENTO, cuenta(), { acceso: url.searchParams.has('acceso'), dentro: pass === 'ok', portada, lengua }), {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, private',
      ...(portada ? {} : { 'X-Robots-Tag': 'noindex' }),
      ...(elegida ? { 'Set-Cookie': recuerda(elegida) } : {}),
    },
  });
}
