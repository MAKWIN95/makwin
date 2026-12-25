import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isSearchRobot, mapaDelSitio, paginaParaBuscador } from './buscadores';

const SOURCE = { url: 'https://prueba.supabase.co', key: 'clave-publica' };
const ID = '11111111-2222-4333-8444-555555555555';
const SHELL = readFileSync('index.html', 'utf8');
const GOOGLE = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const ask = (path: string, agent = GOOGLE) => paginaParaBuscador(new Request(`https://www.makwin.art${path}`, { headers: { 'user-agent': agent } }), SOURCE);

const artist = { id: 'u1', username: 'marta', display_name: 'Marta <Ruiz>', bio: 'Óleo y paciencia', avatar_url: 'https://x.es/a.jpg', is_banned: false, created_at: '2026-12-01T10:00:00Z', website: 'https://marta.es', instagram_url: 'javascript:1', tiktok_url: null };
const work = { id: ID, user_id: 'u1', title: 'Cuesta $& «50»', description: 'Uno\ndos </script>', work_type: 'pintura', file_url: 'https://media.makwin.art/u/1.jpg', cover_url: null, created_at: '2026-12-20T10:00:00Z', profiles: artist };
let works: unknown[], profiles: unknown[], down: boolean;
beforeEach(() => {
  works = [work]; profiles = [artist]; down = false;
  vi.stubGlobal('fetch', async (input: string | URL) => {
    const url = String(input);
    if (url.endsWith('/index.html')) return new Response(SHELL);
    if (down) return new Response('', { status: 500 });
    if (url.includes('/profiles?')) return Response.json(profiles);
    return Response.json(url.includes('id=neq.') ? [] : works);
  });
});
afterEach(() => vi.unstubAllGlobals());

it('solo los buscadores: una persona recibe la web normal', async () => {
  expect(isSearchRobot('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Safari/604.1')).toBe(false);
  expect(isSearchRobot('Mozilla/5.0 (compatible; bingbot/2.0)')).toBe(true);
  expect(await ask(`/work/${ID}`, 'Mozilla/5.0 Chrome/140 Safari/537')).toBeNull();
  expect(await ask('/siguiendo')).toBeNull();
});

it('una obra: título, artista, foto y sus palabras, sin romper nada', async () => {
  const res = (await ask(`/work/${ID}`))!;
  const html = await res.text();
  expect(res.status).toBe(200);
  expect(html).toContain('<title>Cuesta $&amp; «50», de Marta &lt;Ruiz&gt; · Pintura · MAKWIN</title>');
  expect(html).toContain(`<link rel="canonical" href="https://www.makwin.art/work/${ID}" />`);
  expect(html).toContain('<meta property="og:image" content="https://media.makwin.art/u/1.jpg" />');
  expect(html).not.toContain('og:image:width');
  expect(html).toContain('<div id="root"><main><article><h1>');
  expect(html).toContain('src="/client/App.tsx"');
  expect(html.match(/<title>/g)).toHaveLength(1);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  expect(blocks[1]).toMatchObject({ '@type': 'VisualArtwork', creator: { url: 'https://www.makwin.art/u/marta' } });
});

it('un perfil: quién es y sus obras; un enlace raro no pasa', async () => {
  const html = await (await ask('/u/marta'))!.text();
  expect(html).toContain('"@type":"ProfilePage"');
  expect(html).toContain(`href="/work/${ID}"`);
  expect(html).toContain('"sameAs":["https://marta.es"]');
});

it('lo que ya no está, lo expulsado y las cuentas de prueba: 404 de verdad', async () => {
  works = [];
  expect((await ask(`/work/${ID}`))!.status).toBe(404);
  works = [{ ...work, profiles: { ...artist, is_banned: true } }];
  expect((await ask(`/work/${ID}`))!.status).toBe(404);
  profiles = [{ ...artist, username: 'ejemplo_ana' }];
  expect((await ask('/u/ejemplo_ana'))!.status).toBe(404);
});

it('si la base no contesta no dice que la obra no existe', async () => {
  down = true;
  expect(await ask(`/work/${ID}`)).toBeNull();
});

it('la portada enlaza obras y guías', async () => {
  const html = await (await ask('/'))!.text();
  expect(html).toContain(`href="/work/${ID}"`);
  expect(html).toContain('href="/guias/portfolio-artistico"');
});

describe('el mapa', () => {
  it('cerrada: solo portada y guías', async () => {
    const xml = await mapaDelSitio(SOURCE, true);
    expect(xml).toContain('/guias/portfolio-artistico');
    expect(xml).not.toContain('/work/');
  });
  it('abierta: obras y artistas con su fecha, sin cuentas de prueba', async () => {
    works = [work, { ...work, id: 'x', profiles: { ...artist, username: 'ejemplo_ana' } }];
    const xml = await mapaDelSitio(SOURCE, false);
    expect(xml).toContain(`<loc>https://www.makwin.art/work/${ID}</loc><lastmod>2026-12-20</lastmod>`);
    expect(xml).toContain('/u/marta');
    expect(xml).not.toContain('ejemplo_');
    down = true;
    expect(await mapaDelSitio(SOURCE, false)).toContain('</urlset>');
  });
});
