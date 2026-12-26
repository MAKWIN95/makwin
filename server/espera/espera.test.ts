import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import middleware, { ACCOUNT_FLAG, ACCOUNT_PATH, COOKIE, ENTRY_PATH, PASS_HOURS, makePass, normalise, passState, rightPassword, validPass } from '../../middleware';
import { PISTA_EN_VIDEOS, paginaEspera } from './pagina';

// The waiting room must let nobody in without the password: no page, no code, no API, no file.
const SECRET = 'secreto-de-prueba-para-firmar-pases-0123456789';
const PASSWORD = 'Lienzo Azul';
const CRON = 'cron-de-prueba';

const site = 'https://www.makwin.art';
const get = (path: string, headers: Record<string, string> = {}) =>
  new Request(site + path, { headers: { accept: 'text/html', ...headers } });
const passes = (res: Response) => res.headers.get('x-middleware-next') === '1';

let saved: Record<string, string | undefined>;
beforeEach(() => {
  saved = { ...process.env };
  process.env.GATE_SECRET = SECRET;
  process.env.EARLY_ACCESS_PASSWORD = PASSWORD;
  process.env.CRON_SECRET = CRON;
  delete process.env.STORAGE_KV_REST_API_URL;
  delete process.env.STORAGE_KV_REST_API_TOKEN;
});
afterEach(() => { process.env = saved; });

async function enter(clave: unknown) {
  return middleware(new Request(site + ENTRY_PATH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clave }) }));
}

describe('sin contraseña no se ve nada', () => {
  it.each(['/', '/galeria', '/u/alguien', '/work/123', '/beats', '/beats/index.html', '/index.html', '/subir-obra', '/portfolio/x?t=c1'])(
    '%s enseña la página de espera',
    async (path) => {
      const res = await middleware(get(path));
      expect(passes(res)).toBe(false);
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toContain('no-store');
      const html = await res.text();
      expect(html).toContain('Abrimos en');
      expect(html).not.toContain('/assets/');
    },
  );

  it.each(['/assets/index-abc.js', '/assets/index.css', '/submissions/x.jpg', '/version.json', '/mkwn-beats.html.map'])(
    '%s no se sirve',
    async (path) => {
      const res = await middleware(get(path, { accept: '*/*' }));
      expect(passes(res)).toBe(false);
      expect(res.status).toBe(401);
    },
  );

  it.each([['GET', '/api/get-submissions'], ['POST', '/api/publish-work'], ['GET', '/api/reports?action=backup']])('%s %s queda cerrada', async (method, path) => {
    const res = await middleware(new Request(site + path, { method }));
    expect(passes(res)).toBe(false);
    expect(res.status).toBe(401);
  });

  it('solo abre los archivos exactos de la página de espera, no lo que cuelga de ellos', async () => {
    expect(passes(await middleware(get('/espera/espera.js')))).toBe(true);
    expect(passes(await middleware(get('/favicon.svg')))).toBe(true);
    for (const trick of ['/espera/..%2fassets/index.js', '/espera/espera.js/../../assets/a.js', '/espera/otra.js', '/espera/', '/%65spera/espera.js', '/favicon.svg%00.js']) {
      expect(passes(await middleware(get(trick))), trick).toBe(false);
    }
    expect(passes(await middleware(new Request(site + '/espera/espera.js', { method: 'POST' })))).toBe(false);
  });
});

describe('los buscadores mientras está cerrada', () => {
  it('solo la portada se puede guardar, con el nombre de la web', async () => {
    const front = await middleware(get('/'));
    expect(front.headers.get('x-robots-tag')).toBeNull();
    const html = await front.text();
    expect(html).not.toContain('noindex');
    expect(html).toContain('<link rel="canonical" href="https://www.makwin.art/" />');
    expect(() => JSON.parse(html.match(/ld\+json">([\s\S]*?)<\/script>/)![1])).not.toThrow();
    // The front page is the only one others link to: from it, search engines reach what is open.
    expect(html).toContain('href="/guias"');
    expect(html).toContain('href="/convocatorias"');
    expect(html).toContain('<h1 class="name">');
    // Whoever arrives knowing nothing reads what MAKWIN is and sees what already works.
    expect(html).toContain('La red social para artistas:');
    expect(html).toContain('Esto ya puedes usarlo');
    for (const other of ['/galeria', '/?acceso', '/?t=c1', '/work/123']) {
      const res = await middleware(get(other));
      expect(res.headers.get('x-robots-tag'), other).toBe('noindex');
      expect(await res.text(), other).toContain('content="noindex"');
    }
  });
});

describe('el pase', () => {
  it('la contraseña buena da un pase que abre toda la web', async () => {
    const res = await enter('lienzo-azul');
    expect(res.status).toBe(200);
    const cookie = res.headers.get('set-cookie') || '';
    expect(cookie).toContain(`${COOKIE}=`);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    const value = cookie.split(';')[0];
    for (const path of ['/', '/u/alguien', '/assets/index.js', '/api/get-submissions']) {
      expect(passes(await middleware(get(path, { cookie: `otra=1; ${value}` }))), path).toBe(true);
    }
  });

  it('una contraseña mala no da pase', async () => {
    for (const clave of ['lienzo', 'lienzo azul!', '', '   ', null, 42, { a: 1 }, 'x'.repeat(500)]) {
      const res = await enter(clave);
      expect(res.status, String(clave)).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
    }
  });

  it('un pase inventado, cambiado o caducado no vale', async () => {
    const good = await makePass(SECRET);
    const [until, sig] = good.split('.');
    const fakes = [
      'si',
      '1',
      `${until}.${'A'.repeat(43)}`,
      `${Number(until) + 999}.${sig}`,
      `${until}.${sig.slice(0, -1)}${sig.endsWith('A') ? 'B' : 'A'}`,
      await makePass('otro-secreto'),
      await makePass(SECRET, Date.now() - 200 * 86400 * 1000),
    ];
    for (const fake of fakes) {
      expect(await validPass(fake, SECRET), fake).toBe(false);
      expect(passes(await middleware(get('/', { cookie: `${COOKIE}=${fake}` }))), fake).toBe(false);
    }
    expect(await validPass(good, SECRET)).toBe(true);
  });

  it('sin secreto en el servidor no entra nadie, ni con la contraseña', async () => {
    delete process.env.GATE_SECRET;
    expect((await enter(PASSWORD)).status).toBe(401);
    expect(await validPass(await makePass(SECRET), undefined)).toBe(false);
  });

  it('sin contraseña configurada no entra nadie', async () => {
    delete process.env.EARLY_ACCESS_PASSWORD;
    expect((await enter('')).status).toBe(401);
    expect((await enter('lienzo azul')).status).toBe(401);
  });

  it('la entrada solo acepta el formulario', async () => {
    expect((await middleware(get(ENTRY_PATH))).status).toBe(405);
  });
});

describe('la copia nocturna sigue funcionando', () => {
  it('pasa con la clave del programador de Vercel y con nada más', async () => {
    const at = (auth: string, path = '/api/reports?action=backup') => middleware(new Request(site + path, { headers: { authorization: auth } }));
    expect(passes(await at(`Bearer ${CRON}`))).toBe(true);
    expect(passes(await at('Bearer otra'))).toBe(false);
    expect(passes(await at(`Bearer ${CRON}`, '/api/publish-work'))).toBe(false);
    delete process.env.CRON_SECRET;
    expect(passes(await at('Bearer undefined'))).toBe(false);
  });
});

describe('contraseñas', () => {
  it('perdona mayúsculas, tildes, espacios y guiones', async () => {
    expect(normalise('  Lienzo-Azúl ')).toBe('lienzoazul');
    expect(await rightPassword('LIENZOAZUL', PASSWORD)).toBe(true);
    expect(await rightPassword('otra', 'una, otra')).toBe(true);
    expect(await rightPassword('09/06/2006', '09062006')).toBe(true);
    expect(await rightPassword('09-06-2006', '09062006')).toBe(true);
    expect(await rightPassword('0906200', '09062006')).toBe(false);
    expect(await rightPassword('', 'una, ,otra')).toBe(false);
  });
});

describe('la pista de la contraseña, apagada hasta el primer vídeo (v1.1.43)', () => {
  it('la página no habla de una contraseña escondida ni enseña la casilla', async () => {
    expect(PISTA_EN_VIDEOS).toBe(false);
    const html = await (await middleware(get('/'))).text();
    expect(html).not.toContain('escondida');
    expect(html).not.toContain('Acceso anticipado');
    expect(html).not.toContain('id="clave"');
    expect(html).toContain('@makwin.art');
  });

  it('con /?acceso sale la casilla, sin la pista, y la contraseña sigue abriendo', async () => {
    const html = await (await middleware(get('/?acceso'))).text();
    expect(html).toContain('id="clave"');
    expect(html).toContain('Escribe la contraseña para entrar.');
    expect(html).not.toContain('escondida');
    expect(passes(await enter(PASSWORD))).toBe(false);
    expect((await enter(PASSWORD)).status).toBe(200);
  });

  it('la casilla sale solo si se pide', () => {
    expect(paginaEspera('2026-12-12T19:00:00Z')).not.toContain('class="pass"');
    expect(paginaEspera('2026-12-12T19:00:00Z', null, { acceso: true })).toContain('class="pass"');
  });
});

describe('enlace de invitación con la contraseña (v1.1.44)', () => {
  it('con la contraseña en el enlace, da el pase y quita la contraseña de la dirección', async () => {
    const res = await middleware(get('/galeria?clave=lienzo-azul&t=c1'));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/galeria?t=c1');
    const cookie = (res.headers.get('set-cookie') || '').split(';')[0];
    expect(cookie.startsWith(COOKIE + '=')).toBe(true);
    expect(res.headers.get('set-cookie')).toContain('HttpOnly');
    expect(passes(await middleware(get('/galeria', { cookie })))).toBe(true);
  });

  it('con una contraseña mala, o sin secreto, solo se ve la sala de espera', async () => {
    const away = await middleware(get('//otra.web/x?clave=lienzo-azul'));
    expect(away.headers.get('location')).toBe('/otra.web/x');
    const bad = await middleware(get('/?clave=otra'));
    expect(bad.status).toBe(200);
    expect(bad.headers.get('set-cookie')).toBeNull();
    expect(await bad.text()).toContain('Abrimos en');
    delete process.env.GATE_SECRET;
    const none = await middleware(get('/?clave=lienzo-azul'));
    expect(none.status).toBe(200);
    expect(none.headers.get('set-cookie')).toBeNull();
  });

  it('solo con GET: un POST con la contraseña en la dirección no entra', async () => {
    const res = await middleware(new Request(site + '/?clave=lienzo-azul', { method: 'POST' }));
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});

describe('las tarjetas impresas (no se pueden cambiar)', () => {
  it.each(['/?t=c1', '/?t=c2'])('%s enseña la página de espera, que cuenta la tarjeta', async (path) => {
    const res = await middleware(get(path));
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('Abrimos en');
    expect(html).toContain('/espera/espera.js');
  });
});

describe('cuentas en la sala de espera', () => {
  const URL_OK = 'https://abcdefghijklmnop.supabase.co';
  const KEY_OK = 'clave-publica-de-prueba.0123456789abcdef';

  it('los correos de las cuentas (Supabase) pasan sin pase; nada más de la API', async () => {
    expect(passes(await middleware(new Request(site + '/api/auth-email', { method: 'POST', body: '{}' })))).toBe(true);
    expect(passes(await middleware(new Request(site + '/api/auth-email', { method: 'GET' })))).toBe(false);
    expect(passes(await middleware(new Request(site + '/api/auth-email/x', { method: 'POST' })))).toBe(false);
    expect(passes(await middleware(new Request(site + '/api/check-email-exists', { method: 'POST' })))).toBe(false);
  });

  it('con el servicio configurado, la página trae el recuadro de cuenta', async () => {
    process.env.VITE_SUPABASE_URL = URL_OK;
    process.env.VITE_SUPABASE_ANON_KEY = KEY_OK;
    const html = await (await middleware(get('/login'))).text();
    expect(html).toContain('class="account"');
    expect(html).toContain(`data-sb-url="${URL_OK}"`);
    expect(html).toContain('href="/condiciones"');
  });

  it('el recuadro invita a crear la cuenta antes de abrir, con Google o con correo (v1.1.43)', async () => {
    process.env.VITE_SUPABASE_URL = URL_OK;
    process.env.VITE_SUPABASE_ANON_KEY = KEY_OK;
    const html = await (await middleware(get('/'))).text();
    expect(html).toContain('Crea tu cuenta con antelación');
    expect(html).not.toContain('Tu cuenta, ya');
    expect(html).toContain('Continuar con Google');
    expect(html).toContain('o con tu correo');
    expect(html).toContain('data-mode="registro"');
    expect(html).toContain('data-mode="entrar"');
    expect(html).not.toContain('encuentres la contraseña');
  });

  it('sin servicio, o con valores raros, no hay recuadro', async () => {
    delete process.env.VITE_SUPABASE_URL;
    delete process.env.SUPABASE_URL;
    expect(await (await middleware(get('/'))).text()).not.toContain('class="account"');
    process.env.VITE_SUPABASE_URL = 'https://evil.example.com"><script>';
    process.env.VITE_SUPABASE_ANON_KEY = KEY_OK;
    const html = await (await middleware(get('/'))).text();
    expect(html).not.toContain('class="account"');
    expect(html).not.toContain('evil');
  });

  it.each(['/condiciones', '/privacidad', '/cookies', '/aviso-legal'])('%s se puede leer sin pase', async (path) => {
    const res = await middleware(get(path));
    expect(passes(res)).toBe(false);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('class="legal"');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('/assets/');
  });

  it('con pase, los textos legales son los de la web', async () => {
    const value = ((await enter('lienzo azul')).headers.get('set-cookie') || '').split(';')[0];
    expect(passes(await middleware(get('/condiciones', { cookie: value })))).toBe(true);
  });
});

describe('counting who gets in (v1.1.42)', () => {
  const calls: string[][][] = [];
  let realFetch: typeof fetch;
  beforeEach(() => {
    calls.length = 0;
    process.env.STORAGE_KV_REST_API_URL = 'https://kv.test';
    process.env.STORAGE_KV_REST_API_TOKEN = 'token';
    realFetch = globalThis.fetch;
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '[]')) as string[][];
      calls.push(body);
      return new Response(JSON.stringify(body.map(() => ({ result: 1 }))), { status: 200 });
    }) as typeof fetch;
  });
  afterEach(() => { globalThis.fetch = realFetch; });

  const counted = () => calls.flat().filter((c) => c[0] === 'INCR' && !c[1].startsWith('rl:')).map((c) => c[1]);

  it('adds one to the total and to the day when the password is right', async () => {
    expect((await enter(PASSWORD)).status).toBe(200);
    const keys = counted();
    expect(keys).toContain('espera:entradas');
    expect(keys.some((k) => /^espera:entradas:\d{4}-\d{2}-\d{2}$/.test(k))).toBe(true);
    expect(keys.some((k) => k.startsWith('espera:fallos'))).toBe(false);
  });

  it('counts a wrong try apart, and an empty box not at all', async () => {
    expect((await enter('otra cosa')).status).toBe(401);
    expect(counted()).toContain('espera:fallos');
    calls.length = 0;
    expect((await enter('   ')).status).toBe(401);
    expect(counted()).toEqual([]);
  });

  it('still lets people in when the counter cannot be reached', async () => {
    globalThis.fetch = (async () => { throw new Error('down'); }) as typeof fetch;
    expect((await enter(PASSWORD)).status).toBe(200);
  });
});

describe('el pase dura un día (v1.1.45)', () => {
  const HOUR = 3600 * 1000;
  const at = (value: string, path: string, accept = 'text/html') => middleware(get(path, { cookie: `${COOKIE}=${value}`, accept }));

  it('la contraseña da un pase de 24 horas', async () => {
    expect(PASS_HOURS).toBe(24);
    const cookie = (await enter(PASSWORD)).headers.get('set-cookie') || '';
    expect(cookie).toContain(`Max-Age=${24 * 3600}`);
    const value = cookie.split(';')[0].split('=')[1];
    expect(await passState(value, SECRET)).toBe('ok');
    expect(await passState(value, SECRET, Date.now() + 23 * HOUR)).toBe('ok');
    expect(await passState(value, SECRET, Date.now() + 25 * HOUR)).toBe('grace');
    expect(await passState(value, SECRET, Date.now() + 37 * HOUR)).toBe('none');
  });

  it('los pases largos de antes ya no abren páginas: vuelve a salir el contador', async () => {
    const old = await makePass(SECRET, Date.now(), 120 * 24);
    expect(await validPass(old, SECRET)).toBe(false);
    const page = await at(old, '/galeria');
    expect(passes(page)).toBe(false);
    expect(await page.text()).toContain('Abrimos en');
  });

  it('una página ya abierta sigue funcionando un rato tras acabar el pase; una nueva no', async () => {
    const ended = await makePass(SECRET, Date.now() - 26 * HOUR);
    expect(passes(await at(ended, '/api/get-submissions', 'application/json'))).toBe(true);
    expect(passes(await at(ended, '/assets/index-abc.js', '*/*'))).toBe(true);
    expect(passes(await at(ended, '/'))).toBe(false);
    const long = await makePass(SECRET, Date.now() - 40 * HOUR);
    expect(passes(await at(long, '/api/get-submissions', 'application/json'))).toBe(false);
  });
});

describe('ver el contador estando dentro (v1.1.45)', () => {
  it('con pase, /?contador enseña el contador con el botón para volver a entrar y sin casilla', async () => {
    const value = ((await enter(PASSWORD)).headers.get('set-cookie') || '').split(';')[0];
    const res = await middleware(get('/?contador', { cookie: value }));
    expect(passes(res)).toBe(false);
    const html = await res.text();
    expect(html).toContain('Abrimos en');
    expect(html).toContain('class="enter" data-pase');
    expect(html).toContain('Entrar a MAKWIN');
    expect(html).not.toContain('class="early"');
    // without asking for it, the pass goes straight in
    expect(passes(await middleware(get('/', { cookie: value })))).toBe(true);
  });

  it('sin pase, /?contador es la sala de siempre, sin botón visible', async () => {
    const html = await (await middleware(get('/?contador'))).text();
    expect(html).toContain('Abrimos en');
    expect(html).not.toContain('data-pase');
  });
});

describe('el acceso guardado en la cuenta (v1.1.45)', () => {
  const SB = 'https://abcdefghijklmnop.supabase.co';
  let realFetch: typeof fetch;
  let account: { id: string; app_metadata: Record<string, unknown> } | null;
  let marked: Array<Record<string, unknown>>;
  beforeEach(() => {
    process.env.SUPABASE_URL = SB;
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'clave-de-servicio-de-prueba';
    process.env.VITE_SUPABASE_ANON_KEY = 'clave-publica-de-prueba.0123456789abcdef';
    account = { id: 'cuenta-1', app_metadata: { provider: 'email' } };
    marked = [];
    realFetch = globalThis.fetch;
    globalThis.fetch = (async (url: unknown, init?: RequestInit) => {
      const u = String(url);
      const auth = new Headers(init?.headers).get('authorization');
      if (u === `${SB}/auth/v1/user`) {
        return auth === 'Bearer sesion-buena' && account ? new Response(JSON.stringify(account)) : new Response('{}', { status: 401 });
      }
      if (u === `${SB}/auth/v1/admin/users/cuenta-1` && init?.method === 'PUT' && auth === 'Bearer clave-de-servicio-de-prueba') {
        const body = JSON.parse(String(init.body)) as { app_metadata: Record<string, unknown> };
        marked.push(body.app_metadata);
        if (account) account.app_metadata = body.app_metadata;
        return new Response('{}');
      }
      return new Response('{}', { status: 404 });
    }) as typeof fetch;
  });
  afterEach(() => { globalThis.fetch = realFetch; });

  const ask = (body: unknown, headers: Record<string, string> = {}) =>
    middleware(new Request(site + ACCOUNT_PATH, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer sesion-buena', ...headers }, body: JSON.stringify(body) }));
  const passFrom = (res: Response) => (res.headers.get('set-cookie') || '').split(';')[0];

  it('crear una cuenta no basta: sin haber entrado nunca, no hay acceso ni pase', async () => {
    const res = await ask({ entrar: true });
    expect(await res.json()).toEqual({ acceso: false });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(marked).toEqual([]);
  });

  it('quien está dentro con pase deja el acceso guardado en su cuenta, sin tocar lo demás', async () => {
    const value = passFrom(await enter(PASSWORD));
    const res = await ask({}, { cookie: value });
    expect(await res.json()).toEqual({ acceso: true });
    expect(marked).toEqual([{ provider: 'email', [ACCOUNT_FLAG]: true }]);
  });

  it('un pase largo de antes también deja el acceso en la cuenta', async () => {
    const old = await makePass(SECRET, Date.now(), 120 * 24);
    expect(await (await ask({}, { cookie: `${COOKIE}=${old}` })).json()).toEqual({ acceso: true });
  });

  it('con la cuenta, «Entrar» da un pase nuevo de un día en otro navegador', async () => {
    account!.app_metadata[ACCOUNT_FLAG] = true;
    const res = await ask({ entrar: true });
    expect(await res.json()).toEqual({ acceso: true, ok: true });
    const value = passFrom(res);
    expect(res.headers.get('set-cookie')).toContain(`Max-Age=${24 * 3600}`);
    expect(passes(await middleware(get('/', { cookie: value })))).toBe(true);
    expect(marked).toEqual([]);
  });

  it('solo preguntando no da pase', async () => {
    account!.app_metadata[ACCOUNT_FLAG] = true;
    const res = await ask({});
    expect(await res.json()).toEqual({ acceso: true });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('una sesión falsa, sin sesión, o con la marca escrita por el usuario, no entra', async () => {
    expect((await ask({ entrar: true }, { authorization: 'Bearer inventada' })).status).toBe(401);
    expect((await ask({ entrar: true }, { authorization: '' })).status).toBe(401);
    // user_metadata is the user's own; only app_metadata counts
    account = { id: 'cuenta-1', app_metadata: {}, user_metadata: { [ACCOUNT_FLAG]: true } } as never;
    expect(await (await ask({ entrar: true })).json()).toEqual({ acceso: false });
  });

  it('sin secreto o sin servicio no da nada; y solo acepta POST', async () => {
    account!.app_metadata[ACCOUNT_FLAG] = true;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    expect((await ask({ entrar: true })).headers.get('set-cookie')).toBeNull();
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'clave-de-servicio-de-prueba';
    delete process.env.GATE_SECRET;
    expect((await ask({ entrar: true })).headers.get('set-cookie')).toBeNull();
    expect((await middleware(get(ACCOUNT_PATH))).status).toBe(405);
  });

  it('la página trae el botón escondido, para quien inicie sesión con acceso', async () => {
    process.env.VITE_SUPABASE_URL = SB;
    const html = await (await middleware(get('/'))).text();
    expect(html).toContain('class="enter" hidden');
    expect(html).toContain('Tu cuenta tiene acceso anticipado.');
  });
});
