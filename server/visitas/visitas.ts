import { diaMadrid } from '../../shared/entradas';

// MAKWIN's own visit counter (v1.1.88). Pages load /contador.js, which tells this door what was
// opened; each visit is one line in Redis, in a list per day. The owner's Mac app reads them.
//
// Nothing here says who somebody is: no cookies, and the address is never stored. A visitor is a
// signed mark made from address + browser + day, so it changes every day and can't be undone.

/** Where pages send a visit, and where the owner's app reads (/datos, /totales). */
export const VISITAS_PATH = '/__v';
/** SHA-256 of the owner's reading key (256 random bits, kept only on his Mac). Public on purpose. */
const LECTURA_HASH = '3caa177948c8f717714516be7f2ee503d846f574960261a4736f908c34da85d5';
export const MESES = 13;
const GUARDAR_SECONDS = MESES * 31 * 86400;
/** Per address in ten minutes, and per day in all: an attack must never fill the Redis the mail queue lives in. */
const MAX_POR_VISITA = 300;
const MAX_POR_DIA = 30000;
/** How long the owner's home stays out of the count since his app last said «I am at home». */
const CASA_SECONDS = 30 * 86400;
const HOSTS = ['www.makwin.art', 'makwin.art', 'makwin.vercel.app'];
const ROBOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|python|curl|wget|monitor|scan/i;

type Env = Record<string, string | undefined>;
export type Supa = { url: string; service: string } | null;
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, '0')).join('');

/** A page's address without what follows ? or #: those can carry passwords and session keys. */
export function limpiaRuta(value: unknown): string {
  const path = String(value ?? '').split(/[?#]/)[0].replace(/[\u0000-\u001f]/g, '').slice(0, 120);
  return path.startsWith('/') ? path : '/';
}

/** Only the site someone came from («instagram.com»), never the page. Our own site is not an origin. */
export function limpiaOrigen(value: unknown): string {
  try {
    const host = new URL(String(value)).hostname.toLowerCase().replace(/^(www|m|l|lm)\./, '').slice(0, 60);
    return HOSTS.includes(host) || !host.includes('.') ? '' : host;
  } catch {
    return '';
  }
}

function limpiaDatos(value: unknown): Record<string, string> | 0 {
  if (!value || typeof value !== 'object') return 0;
  const out = Object.entries(value).slice(0, 4)
    .filter(([k, v]) => /^[a-z0-9-]{1,24}$/i.test(k) && ['string', 'number', 'boolean'].includes(typeof v))
    .map(([k, v]) => [k, String(v).slice(0, 60)]);
  return out.length ? Object.fromEntries(out) : 0;
}

export function aparato(ua: string): [navegador: string, sistema: string, tipo: string] {
  const has = (r: RegExp) => r.test(ua);
  const sistema = has(/iPhone|iPad|iPod/) ? 'iOS' : has(/Android/) ? 'Android' : has(/Mac OS X/) ? 'Mac' : has(/Windows/) ? 'Windows' : has(/Linux|CrOS/) ? 'Linux' : 'Otro';
  const navegador = has(/Instagram/) ? 'Instagram' : has(/musical_ly|BytedanceWebview|TikTok|trill/i) ? 'TikTok' : has(/FBAN|FBAV/) ? 'Facebook'
    : has(/Edg/) ? 'Edge' : has(/OPR|Opera/) ? 'Opera' : has(/SamsungBrowser/) ? 'Samsung' : has(/Firefox|FxiOS/) ? 'Firefox' : has(/Chrome|CriOS/) ? 'Chrome' : has(/Safari/) ? 'Safari' : 'Otro';
  const tipo = has(/iPad|Tablet/) || (sistema === 'Android' && !has(/Mobile/)) ? 'Tableta' : has(/Mobi|iPhone|iPod/) ? 'Móvil' : 'Ordenador';
  return [navegador, sistema, tipo];
}

async function redis(env: Env, command: string[]): Promise<unknown> {
  const { STORAGE_KV_REST_API_URL: url, STORAGE_KV_REST_API_TOKEN: token } = env;
  if (!url || !token) throw new Error('sin contador');
  const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(command) });
  const out = (await res.json()) as { result?: unknown; error?: string };
  if (!res.ok || out.error) throw new Error('contador');
  return out.result;
}

// One trip and one command for each visit: is it the owner's home?, limit, write, keep.
const APUNTAR = `if redis.call('EXISTS',KEYS[3])==1 then return 2 end
local n=redis.call('INCR',KEYS[1])
if n==1 then redis.call('EXPIRE',KEYS[1],600) end
if n>tonumber(ARGV[2]) or redis.call('LLEN',KEYS[2])>=tonumber(ARGV[3]) then return 0 end
if redis.call('RPUSH',KEYS[2],ARGV[1])==1 then redis.call('EXPIRE',KEYS[2],ARGV[4]) end
return 1`;

async function firma(env: Env, text: string, n: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.GATE_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text))).slice(0, n);
}
/** The owner's home, signed like everything else: the address itself is never kept. */
const casaDe = async (env: Env, address: string) => `visitas:casa:${await firma(env, `casa|${address}`, 32)}`;

const listaDe = (dia: string) => `visitas:${dia}`;
const vacio = (status = 204) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

/** One visit, action or time spent. Whatever happens it answers 204: counting must never break a page. */
async function apunta(req: Request, env: Env, address: string, now: number): Promise<Response> {
  const ua = req.headers.get('user-agent') || '';
  let from = '';
  try { from = new URL(req.headers.get('origin') || '').hostname; } catch { /* not one of our pages */ }
  if (!HOSTS.includes(from) || !ua || ROBOTS.test(ua) || !env.GATE_SECRET) return vacio();
  try {
    const raw = await req.text();
    if (raw.length > 2000) return vacio();
    const b = JSON.parse(raw) as Record<string, unknown>;
    const accion = typeof b.e === 'string' && /^[a-z0-9-]{1,40}$/.test(b.e) ? b.e : '';
    const segundos = typeof b.s === 'number' && b.s > 0 ? Math.min(3600, Math.round(b.s)) : 0;
    const dia = diaMadrid(new Date(now));
    const h = (name: string) => { const v = req.headers.get(name) || ''; try { return decodeURIComponent(v).slice(0, 60); } catch { return ''; } };
    const near = (name: string) => { const n = parseFloat(h(name)); return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; };
    const linea = [
      Math.floor(now / 1000), await firma(env, `visita:${dia}|${address}|${ua}`, 12), limpiaRuta(b.p), limpiaOrigen(b.r), accion, limpiaDatos(b.d), segundos,
      h('x-vercel-ip-country').slice(0, 2), h('x-vercel-ip-city'), near('x-vercel-ip-latitude'), near('x-vercel-ip-longitude'), ...aparato(ua),
    ];
    const freno = `rl:visitas:${await firma(env, `freno:${dia}|${address}`, 16)}:${Math.floor(now / 600000)}`;
    const hecho = await redis(env, ['EVAL', APUNTAR, '3', freno, listaDe(dia), await casaDe(env, address), JSON.stringify(linea), String(MAX_POR_VISITA), String(MAX_POR_DIA), String(GUARDAR_SECONDS)]);
    // /contador.js then leaves this browser out for a while, also away from home.
    if (hecho === 2) return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store', 'X-No-Contar': '1' } });
  } catch { /* a lost count is better than a broken page */ }
  return vacio();
}

async function esElDueno(req: Request, hash: string): Promise<boolean> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  // Comparing hashes: how far a wrong one matches says nothing about the key.
  return /^[0-9a-f]{64}$/.test(token) && hex(await crypto.subtle.digest('SHA-256', enc.encode(token))) === hash;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store, private' } });

async function cuantos(supa: NonNullable<Supa>, query: string): Promise<number | null> {
  try {
    const res = await fetch(`${supa.url}/rest/v1/${query}`, { method: 'HEAD', headers: { apikey: supa.service, Authorization: `Bearer ${supa.service}`, Prefer: 'count=exact', Range: '0-0' } });
    const n = Number(res.headers.get('content-range')?.split('/')[1]);
    return res.ok && Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/** The names of the works, so the app can say «La noche» and not a number. */
async function titulos(supa: Supa): Promise<Record<string, string>> {
  if (!supa) return {};
  try {
    const res = await fetch(`${supa.url}/rest/v1/works?select=id,title&order=created_at.desc&limit=1000`, { headers: { apikey: supa.service, Authorization: `Bearer ${supa.service}` } });
    const works = res.ok ? ((await res.json()) as { id: string; title: string | null }[]) : [];
    return Object.fromEntries(works.map((w) => [w.id, String(w.title ?? '').slice(0, 80)]));
  } catch {
    return {};
  }
}

async function totales(env: Env, supa: Supa) {
  // The invented accounts (ejemplo_*) are not people: neither they nor what they do is counted.
  const de = (table: string, who: string) => `${table}?select=created_at,profiles!${who}!inner(username)&profiles.username=not.like.ejemplo_*`;
  const [cuentas, obras, meGusta, guardadas, seguimientos, comentarios, entradas, nombres] = await Promise.all([
    ...['profiles?select=id&username=not.like.ejemplo_*', `${de('works', 'user_id')}&status=eq.published`, de('likes', 'user_id'), de('saves', 'user_id'), de('follows', 'follower_id'), de('comments', 'user_id')]
      .map((q) => (supa ? cuantos(supa, q) : null)),
    redis(env, ['GET', 'espera:entradas']).then((n) => Number(n) || 0, () => null),
    titulos(supa),
  ]);
  return { cuentas, obras, meGusta, guardadas, seguimientos, comentarios, entradas, titulos: nombres };
}

/** Everything under /__v. Null when the address is not ours. */
export async function visitasEn(req: Request, env: Env, address: string, supa: Supa, now = Date.now(), hash = LECTURA_HASH): Promise<Response | null> {
  const url = new URL(req.url);
  if (url.pathname === VISITAS_PATH) return req.method === 'POST' ? apunta(req, env, address, now) : vacio(405);
  if (!url.pathname.startsWith(`${VISITAS_PATH}/`)) return null;
  if (req.method !== 'GET' || !(await esElDueno(req, hash))) return json(404, { error: 'No hay nada aquí.' });
  try {
    // His app says «this is my home» (?casa=1): what is opened from here is him, not a visitor.
    if (url.pathname === `${VISITAS_PATH}/totales` && url.searchParams.get('casa') === '1' && env.GATE_SECRET && address !== 'desconocida') {
      await redis(env, ['SET', await casaDe(env, address), '1', 'EX', String(CASA_SECONDS)]);
    }
    if (url.pathname === `${VISITAS_PATH}/totales`) return json(200, await totales(env, supa));
    if (url.pathname === `${VISITAS_PATH}/datos`) {
      const dia = url.searchParams.get('dia') || diaMadrid(new Date(now));
      const desde = Number(url.searchParams.get('desde') || 0);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !Number.isInteger(desde) || desde < 0) return json(400, { error: 'Ese día no existe.' });
      const lineas = (await redis(env, ['LRANGE', listaDe(dia), String(desde), '-1'])) as string[];
      return json(200, { dia, desde, visitas: lineas.map((l) => JSON.parse(l) as unknown) });
    }
  } catch {
    return json(503, { error: 'El contador no contesta ahora mismo.' });
  }
  return json(404, { error: 'No hay nada aquí.' });
}
