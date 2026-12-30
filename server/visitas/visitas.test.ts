import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import middleware from '../../middleware';
import { aparato, limpiaOrigen, limpiaRuta, visitasEn } from './visitas';

// Our own visit counter: it writes what was opened, never who, and only the owner reads it.
const site = 'https://www.makwin.art';
const env = { GATE_SECRET: 'secreto-de-prueba', STORAGE_KV_REST_API_URL: 'https://redis.prueba', STORAGE_KV_REST_API_TOKEN: 't' };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 400';
const NOW = Date.parse('2026-12-26T23:30:00Z');
const KEY = 'a'.repeat(64);
const HASH = createHash('sha256').update(KEY).digest('hex');
let sent: string[][];
let answer: unknown;

beforeEach(() => {
  sent = [];
  answer = 1;
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => { sent.push(JSON.parse(String(init.body))); return new Response(JSON.stringify({ result: answer })); }));
});
afterEach(() => { vi.unstubAllGlobals(); });

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${site}/__v`, { method: 'POST', body: JSON.stringify(body), headers: { origin: site, 'user-agent': IPHONE, 'x-vercel-ip-country': 'ES', 'x-vercel-ip-city': 'Sant%20Boi', 'x-vercel-ip-latitude': '41.3436', 'x-vercel-ip-longitude': '2.0366', ...headers } });
const count = (body: unknown, headers = {}, ip = '1.2.3.4', now = NOW) => visitasEn(post(body, headers), env, ip, null, now);
const line = (i = 0) => JSON.parse(sent[i][5]) as unknown[];

describe('lo que se apunta', () => {
  it('una visita: página, origen, ciudad y aparato, en el día de Madrid', async () => {
    expect((await count({ p: '/galeria?clave=secreta#access_token=abc', r: 'https://l.instagram.com/x?y=1' }))!.status).toBe(204);
    expect(sent[0][4]).toBe('visitas:2026-12-27');
    expect(line().slice(2)).toEqual(['/galeria', 'instagram.com', '', 0, 0, 'ES', 'Sant Boi', 41.3, 2, 'Instagram', 'iOS', 'Móvil']);
  });

  it('nunca guarda la dirección de quien visita, ni claves', async () => {
    await count({ p: '/x#access_token=abc', r: 'https://google.com/?q=privado' });
    for (const secret of ['1.2.3.4', 'access_token', 'privado', IPHONE]) expect(JSON.stringify(sent)).not.toContain(secret);
  });

  it('la misma persona es la misma marca ese día y otra al siguiente', async () => {
    await count({ p: '/' }); await count({ p: '/guias' }); await count({ p: '/' }, {}, '1.2.3.4', NOW + 86400000); await count({ p: '/' }, {}, '5.6.7.8');
    const marks = sent.map((_, i) => line(i)[1]);
    expect(marks[1]).toBe(marks[0]);
    expect(marks[2]).not.toBe(marks[0]);
    expect(marks[3]).not.toBe(marks[0]);
  });

  it('acciones con sus datos y tiempo en la página', async () => {
    await count({ p: '/', e: 'tarjeta', d: { modelo: 'c1', '<x>': 1, objeto: {} } });
    await count({ p: '/', s: 99999 });
    expect(line(0).slice(4, 7)).toEqual(['tarjeta', { modelo: 'c1' }, 0]);
    expect(line(1)[6]).toBe(3600);
  });

  it('no cuenta robots, otras webs ni cosas rotas', async () => {
    await count({ p: '/' }, { 'user-agent': 'Googlebot/2.1' });
    await count({ p: '/' }, { origin: 'https://otra.web' });
    await count({ p: 'x'.repeat(3000) });
    await visitasEn(new Request(`${site}/__v`, { method: 'POST', body: '{mal', headers: { origin: site, 'user-agent': IPHONE } }), env, '1', null);
    expect(sent).toHaveLength(0);
  });

  it('si el contador falla, la página no se entera', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('caído'); }));
    expect((await count({ p: '/' }))!.status).toBe(204);
  });

  it('limpia rutas, orígenes y aparatos', () => {
    expect(limpiaRuta('javascript:x')).toBe('/');
    expect(limpiaOrigen('https://www.makwin.art/x')).toBe('');
    expect(limpiaOrigen('https://m.facebook.com/')).toBe('facebook.com');
    expect(limpiaOrigen('nada')).toBe('');
    expect(aparato('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/143.0 Safari/537.36')).toEqual(['Chrome', 'Mac', 'Ordenador']);
  });
});

describe('solo el dueño lee', () => {
  const read = (path: string, key?: string) => visitasEn(new Request(site + path, { headers: key ? { authorization: `Bearer ${key}` } : {} }), env, '1', null, NOW, HASH);

  it('sin su llave no hay nada', async () => {
    for (const key of [undefined, 'b'.repeat(64), HASH, '']) {
      expect((await read('/__v/datos', key))!.status).toBe(404);
      expect((await read('/__v/totales', key))!.status).toBe(404);
    }
    expect(sent).toHaveLength(0);
  });

  it('con ella, las visitas de un día desde donde se quedó', async () => {
    answer = ['[1,"a"]'];
    const res = await read('/__v/datos?dia=2026-12-26&desde=7', KEY);
    expect(await res!.json()).toEqual({ dia: '2026-12-26', desde: 7, visitas: [[1, 'a']] });
    expect(sent[0]).toEqual(['LRANGE', 'visitas:2026-12-26', '7', '-1']);
    expect((await read('/__v/datos?dia=../x', KEY))!.status).toBe(400);
  });
});

describe('los aparatos del equipo no cuentan', () => {
  it('la marca va en el navegador, dura lo máximo y se renueva', async () => {
    const res = (await count({ nocontar: 1 }))!;
    expect(res.headers.get('set-cookie')).toBe('makwin_no_contar=1; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax');
    const otra = (await count({ p: '/' }, { cookie: 'theme=x; makwin_no_contar=1' }, '7.7.7.7'))!;
    expect(otra.headers.get('x-no-contar')).toBe('1');
    expect(otra.headers.get('set-cookie')).toContain('Max-Age=34560000');
    expect(sent).toHaveLength(0);
  });

  it('otra persona en el mismo wifi sí cuenta, y nadie recibe la marca sin pedirla', async () => {
    await count({ nocontar: 1 });
    const res = (await count({ p: '/' }))!;
    expect(sent).toHaveLength(1);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect((await count({ nocontar: 0 }))!.headers.get('set-cookie')).toContain('Max-Age=0');
  });
});

describe('el contador en el navegador', () => {
  const code = readFileSync('public/contador.js', 'utf8');
  /** Opens a page with what this browser remembers; says what it sent and what it remembers afterwards. */
  async function abre(memoria: Record<string, string>, recordada = false, search = '') {
    const enviado: string[] = [], mem = { ...memoria };
    const localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } };
    const window: Record<string, any> = {};
    const nada = () => {};
    runInNewContext(code, {
      window, localStorage, URL, setTimeout, alert: nada, addEventListener: nada, history: { pushState: nada, replaceState: nada, state: null },
      location: { hostname: 'www.makwin.art', pathname: '/', href: `${site}/${search}` }, document: { hidden: false, referrer: '', addEventListener: nada },
      navigator: { sendBeacon: (_: string, t: string) => enviado.push(t) },
      fetch: async (_: string, o: { body: string }) => { enviado.push(o.body); return new Response(null, { status: 204, headers: recordada ? { 'X-No-Contar': '1' } : {} }); },
    });
    await new Promise((r) => setTimeout(r, 5));
    window.makwinCola.push(['compartir']);
    return { n: enviado.filter((t) => !t.includes('nocontar')).length, pide: enviado.filter((t) => t.includes('nocontar')), mem };
  }

  it('cuenta a la gente y deja fuera al equipo', async () => {
    expect((await abre({})).n).toBe(2);
    expect((await abre({ 'makwin-no-contar': '1' })).n).toBe(0);
    expect((await abre({ 'makwin:admin-hint': 'x' })).n).toBe(0);
    expect((await abre({ 'makwin:admin-hint': 'x' }, false, '?nocontar=0')).n).toBe(2);
  });

  it('la marca se pide, se renueva y se quita', async () => {
    const uno = await abre({}, false, '?nocontar=1');
    expect([uno.n, uno.pide, uno.mem['makwin-no-contar']]).toEqual([0, ['{"nocontar":1}'], '1']);
    expect((await abre(uno.mem)).pide).toEqual(['{"nocontar":1}']);
    const cero = await abre(uno.mem, false, '?nocontar=0');
    expect([cero.n, cero.pide]).toEqual([2, ['{"nocontar":0}']]);
    expect((await abre({})).pide).toEqual([]);
  });

  it('si el navegador la olvida, el servidor se la recuerda; la del 30 de diciembre se queda fija', async () => {
    const { n, mem } = await abre({}, true);
    expect(n).toBe(1);
    expect(mem['makwin-no-contar']).toBe('1');
    expect((await abre({ 'makwin-no-contar': '1801229000000' })).mem['makwin-no-contar']).toBe('1');
  });
});

describe('los totales de MAKWIN', () => {
  it('no cuentan las cuentas inventadas ni lo que hacen, y lo que falle queda vacío', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.startsWith('https://redis.prueba')) return new Response('{"result":"17"}');
      if (url.includes('select=id,title')) return new Response('[{"id":"x","title":"La noche"}]');
      asked.push(url);
      return url.includes('/likes') ? new Response(null, { status: 500 }) : new Response(null, { headers: { 'content-range': '0-0/4' } });
    }));
    const res = await visitasEn(new Request(`${site}/__v/totales`, { headers: { authorization: `Bearer ${KEY}` } }), env, '1', { url: 'https://base.prueba', service: 's' }, NOW, HASH);
    expect(await res!.json()).toEqual({ cuentas: 4, obras: 4, meGusta: null, guardadas: 4, seguimientos: 4, comentarios: 4, entradas: 17, titulos: { x: 'La noche' } });
    expect(asked).toHaveLength(6);
    for (const url of asked) expect(url).toContain('not.like.ejemplo_*');
  });
});

describe('en la puerta de la web', () => {
  it('el contador funciona con la web cerrada y no abre nada más', async () => {
    expect((await middleware(new Request(`${site}/contador.js`))).headers.get('x-middleware-next')).toBe('1');
    expect((await middleware(post({ p: '/' }))).status).toBe(204);
    expect((await middleware(new Request(`${site}/__v/datos`))).status).toBe(404);
    expect((await middleware(new Request(`${site}/__vx`))).headers.get('x-middleware-next')).toBeNull();
  });
});
