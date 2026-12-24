import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardFor, isCardRobot } from './tarjeta';

const SOURCE = { url: 'https://prueba.supabase.co', key: 'clave-publica' };
const ID = '11111111-2222-4333-8444-555555555555';
const USER = '99999999-2222-4333-8444-555555555555';
const ask = (path: string, agent = 'WhatsApp/2.24.1 A') => cardFor(new Request(`https://www.makwin.art${path}`, { headers: { 'user-agent': agent } }), SOURCE);

const artist = { id: USER, username: 'marta', display_name: 'Marta Ruiz', bio: 'Óleo y paciencia', avatar_url: 'https://x.es/a.jpg', is_banned: false };
const work = { title: 'Azul "tarde"', description: null as string | null, work_type: 'pintura', file_url: 'https://media.makwin.art/u/1.jpg', cover_url: null as string | null, profiles: artist };

let rows: { works: unknown[]; profiles: unknown[]; portfolio: unknown; small: boolean };
let asked: string[];
beforeEach(() => {
  rows = { works: [work], profiles: [artist], portfolio: null, small: true };
  asked = [];
  vi.stubGlobal('fetch', async (input: string) => {
    asked.push(input);
    if (input.startsWith('https://media.makwin.art/')) return new Response(null, { status: rows.small ? 200 : 404 });
    if (input.includes('/rpc/get_portfolio')) return Response.json(rows.portfolio);
    return Response.json(input.includes('/profiles?') ? rows.profiles : rows.works);
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('quién recibe la tarjeta', () => {
  it.each(['WhatsApp/2.24.1 A', 'facebookexternalhit/1.1', 'Twitterbot/1.0', 'TelegramBot (like TwitterBot)', 'Mozilla/5.0 (compatible; Discordbot/2.0)'])('%s sí', (agent) => {
    expect(isCardRobot(agent)).toBe(true);
  });
  it.each([
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300.0 (iPhone14,5)',
    'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 [Pinterest/iOS]',
    'Mozilla/5.0 (compatible; Googlebot/2.1)',
  ])('una persona o un buscador no: %s', async (agent) => {
    expect(isCardRobot(agent)).toBe(false);
    expect(await ask(`/work/${ID}`, agent)).toBeNull();
    expect(asked).toEqual([]);
  });
});

describe('qué enseña', () => {
  it('una obra: su foto ligera, su título y su artista, sin romper el HTML', async () => {
    const html = await (await ask(`/work/${ID}`))!.text();
    expect(html).toContain('<meta property="og:title" content="«Azul &quot;tarde&quot;», de Marta Ruiz" />');
    expect(html).toContain('<meta property="og:image" content="https://media.makwin.art/u/1.sm.jpg" />');
    expect(html).toContain('Pintura de Marta Ruiz en MAKWIN');
    expect(asked[0]).toContain('status=eq.published');
  });

  it('sin copia ligera usa la foto entera', async () => {
    rows.small = false;
    expect(await (await ask(`/work/${ID}`))!.text()).toContain('content="https://media.makwin.art/u/1.jpg"');
  });

  it('un poema sin portada enseña sus versos y la imagen de MAKWIN', async () => {
    rows.works = [{ ...work, work_type: 'poema', file_url: null, description: 'Volverán\nlas oscuras' }];
    const html = await (await ask(`/work/${ID}`))!.text();
    expect(html).toContain('content="Volverán las oscuras"');
    expect(html).toContain('compartir.png');
  });

  it('un vídeo sin portada nunca pone el vídeo como foto', async () => {
    rows.works = [{ ...work, work_type: 'video', file_url: 'https://media.makwin.art/u/1.mp4' }];
    expect(await (await ask(`/work/${ID}`))!.text()).not.toContain('.mp4');
  });

  it('nada de código colado en un título', async () => {
    rows.works = [{ ...work, title: '</title><script>alert(1)</script>' }];
    expect(await (await ask(`/work/${ID}`))!.text()).not.toContain('<script>');
  });

  it('un perfil: su última obra', async () => {
    const html = await (await ask('/u/Marta'))!.text();
    expect(html).toContain('Marta Ruiz (@marta)');
    expect(html).toContain('1.sm.jpg');
  });

  it('un portfolio por enlace: con su clave, y fuera de los buscadores', async () => {
    rows.portfolio = { user_id: USER, visibility: 'link', content: { info: { headline: 'Pintora' } } };
    const html = await (await ask('/p/marta?k=abc'))!.text();
    expect(html).toContain('Portfolio de Marta Ruiz');
    expect(html).toContain('noindex');
    expect(html).toContain('/p/marta?k=abc');
  });
});

describe('lo que no se puede ver no se enseña', () => {
  it('obra en revisión o borrada', async () => { rows.works = []; expect(await ask(`/work/${ID}`)).toBeNull(); });
  it('artista expulsado', async () => {
    rows.works = [{ ...work, profiles: { ...artist, is_banned: true } }];
    rows.profiles = [{ ...artist, is_banned: true }];
    expect(await ask(`/work/${ID}`)).toBeNull();
    expect(await ask('/u/marta')).toBeNull();
  });
  it('portfolio privado', async () => { expect(await ask('/p/marta')).toBeNull(); });
  it('direcciones raras ni se preguntan', async () => {
    expect(await ask('/work/1%20or%201=1')).toBeNull();
    expect(await ask('/u/a%26select=*')).toBeNull();
    expect(await ask('/')).toBeNull();
    expect(asked).toEqual([]);
  });
  it('si la base falla, sale la página de siempre', async () => {
    vi.stubGlobal('fetch', async () => { throw new Error('caída'); });
    expect(await ask(`/work/${ID}`)).toBeNull();
  });
});
