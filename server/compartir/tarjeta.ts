import { isPhotoPath, isWorkFileUrl, smallPathOf } from '../../shared/photo-paths';

// What a shared link shows (v1.1.48). WhatsApp, Instagram, TikTok's messages, X, Telegram…
// send a robot to read the page and make the little card. MAKWIN's pages are drawn in the
// browser, which those robots do not run, so every link used to show the same MAKWIN picture.
// Here those robots, and only them, get a tiny page that says what the link is: the work
// itself, the artist or the portfolio. People always get the normal site, untouched.
//
// It reads with the public key, exactly what a visitor with no account may see: a work in
// review or taken down, a banned artist or a private portfolio keeps the general card.

const SITE = 'https://www.makwin.art';
const WAIT_MS = 2500;

/** Only the robots that make link cards. Never an app's own browser (Instagram, Pinterest…): those are people. */
const CARD_ROBOTS = /facebookexternalhit|facebot|twitterbot|^whatsapp\/|telegrambot|discordbot|slackbot|linkedinbot|pinterestbot|skypeuripreview|redditbot|mastodon\/|cardyb|iframely|embedly/i;

export function isCardRobot(userAgent: string | null): boolean {
  return CARD_ROBOTS.test(userAgent ?? '');
}

export interface Source { url: string; key: string }

interface Card { title: string; description: string; image: string | null; alt: string; big: boolean; path: string; hidden?: boolean }

interface WorkRow {
  title: string | null;
  description: string | null;
  work_type: string;
  file_url: string | null;
  cover_url: string | null;
  profiles: { username: string; display_name: string | null; is_banned: boolean | null } | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USERNAME = /^[a-z0-9._]{1,40}$/;
const WORK_FIELDS = 'title,description,work_type,file_url,cover_url,profiles!user_id(username,display_name,is_banned)';
const KINDS: Record<string, string> = { pintura: 'Pintura', fotografia: 'Fotografía', poema: 'Poema', cancion: 'Canción', video: 'Vídeo' };

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function short(text: string | null | undefined, max = 180): string {
  const line = (text ?? '').replace(/\s+/g, ' ').trim();
  const letters = [...line];
  return letters.length > max ? `${letters.slice(0, max - 1).join('').trimEnd()}…` : line;
}

const webImage = (url: string | null | undefined) => (url && /^https:\/\//i.test(url) ? url : null);

async function ask<T>(source: Source, path: string, body?: unknown): Promise<T | null> {
  const res = await fetch(`${source.url}/rest/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: source.key, Authorization: `Bearer ${source.key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(WAIT_MS),
  });
  return res.ok ? ((await res.json()) as T) : null;
}

/** The light copy when it exists (WhatsApp ignores heavy pictures), otherwise the full one. */
async function lightest(url: string | null): Promise<string | null> {
  if (!url || !isWorkFileUrl(url) || !isPhotoPath(url)) return url;
  const small = smallPathOf(url);
  try {
    const res = await fetch(small, { method: 'HEAD', signal: AbortSignal.timeout(WAIT_MS) });
    return res.ok ? small : url;
  } catch {
    return url;
  }
}

/** The picture of a work. A song, a poem or a video only has one if it has a cover. */
const pictureOf = (work: Pick<WorkRow, 'cover_url' | 'file_url' | 'work_type'>) =>
  webImage(work.cover_url) ?? (work.work_type === 'pintura' || work.work_type === 'fotografia' ? webImage(work.file_url) : null);

async function workCard(source: Source, id: string): Promise<Card | null> {
  const work = (await ask<WorkRow[]>(source, `works?id=eq.${id}&status=eq.published&select=${WORK_FIELDS}&limit=1`))?.[0];
  if (!work?.profiles || work.profiles.is_banned) return null;
  const name = work.profiles.display_name || `@${work.profiles.username}`;
  const title = short(work.title, 90) || 'Una obra';
  const kind = KINDS[work.work_type] ?? 'Obra';
  return {
    title: `«${title}», de ${name}`,
    description: short(work.description) || `${kind} de ${name} en MAKWIN, la red social para artistas.`,
    image: await lightest(pictureOf(work)),
    alt: `«${title}», de ${name}`,
    big: true,
    path: `/work/${id}`,
  };
}

interface ProfileRow { id: string; username: string; display_name: string | null; bio: string | null; avatar_url: string | null; is_banned: boolean | null }

const profileOf = async (source: Source, username: string) => {
  const profile = (await ask<ProfileRow[]>(source, `profiles?username=eq.${username}&select=id,username,display_name,bio,avatar_url,is_banned&limit=1`))?.[0];
  return profile && !profile.is_banned ? profile : null;
};

/** The newest published picture of an artist: what best says who they are. */
async function newestPicture(source: Source, userId: string): Promise<string | null> {
  const works = await ask<WorkRow[]>(source, `works?user_id=eq.${userId}&status=eq.published&select=work_type,file_url,cover_url&order=created_at.desc&limit=12`);
  for (const work of works ?? []) {
    const picture = pictureOf(work);
    if (picture) return picture;
  }
  return null;
}

async function profileCard(source: Source, username: string): Promise<Card | null> {
  const profile = await profileOf(source, username);
  if (!profile) return null;
  const name = profile.display_name || `@${profile.username}`;
  const picture = await lightest(await newestPicture(source, profile.id));
  return {
    title: `${name} (@${profile.username})`,
    description: short(profile.bio) || `Las obras de ${name}, en MAKWIN.`,
    image: picture ?? webImage(profile.avatar_url),
    alt: picture ? `Una obra de ${name}` : name,
    big: !!picture,
    path: `/u/${profile.username}`,
  };
}

interface PortfolioRow { user_id: string; visibility: string; content: { info?: { headline?: string; heroImage?: string | null; heroWork?: string | null; name?: string }; sections?: Array<{ type?: string; items?: Array<{ id?: string }> }> } | null }

async function portfolioCard(source: Source, username: string, key: string | null): Promise<Card | null> {
  // The database decides who may see it: private, or by link without its key, answers nothing.
  const [portfolio, profile] = await Promise.all([
    ask<PortfolioRow | null>(source, 'rpc/get_portfolio', { p_username: username, p_key: key }),
    profileOf(source, username),
  ]);
  if (!portfolio?.user_id || !profile) return null;
  const info = portfolio.content?.info;
  const name = short(info?.name, 80) || profile.display_name || `@${profile.username}`;
  let picture = webImage(info?.heroImage);
  // With no cover, the work they chose to go first.
  const first = info?.heroWork ?? portfolio.content?.sections?.find((section) => section?.type === 'works' && section.items?.length)?.items?.[0]?.id;
  if (!picture && first && UUID.test(first)) {
    const hero = (await ask<WorkRow[]>(source, `works?id=eq.${first}&status=eq.published&select=work_type,file_url,cover_url&limit=1`))?.[0];
    picture = hero ? pictureOf(hero) : null;
  }
  picture = await lightest(picture ?? (await newestPicture(source, profile.id)));
  const byLink = portfolio.visibility !== 'public';
  return {
    title: `Portfolio de ${name}`,
    description: short(info?.headline) || short(profile.bio) || `El trabajo de ${name}, en un enlace.`,
    image: picture ?? webImage(profile.avatar_url),
    alt: picture ? `Una obra de ${name}` : name,
    big: !!picture,
    path: `/p/${profile.username}${byLink && key ? `?k=${encodeURIComponent(key)}` : ''}`,
    hidden: byLink,
  };
}

function pageFor(card: Card): string {
  const title = escape(card.title);
  const description = escape(card.description);
  const url = escape(SITE + card.path);
  // Without a picture of its own (a poem, a song with no cover) it keeps MAKWIN's.
  const image = escape(card.image ?? `${SITE}/compartir.png?v=3`);
  const size = card.image ? '' : '\n<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />';
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>${title} · MAKWIN</title>
<meta name="description" content="${description}" />${card.hidden ? '\n<meta name="robots" content="noindex" />' : ''}
<link rel="canonical" href="${url}" />
<meta property="og:site_name" content="MAKWIN" />
<meta property="og:type" content="website" />
<meta property="og:locale" content="es_ES" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:image" content="${image}" />${size}
<meta property="og:image:alt" content="${escape(card.alt)}" />
<meta name="twitter:card" content="${card.big || !card.image ? 'summary_large_image' : 'summary'}" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${description}" />
<meta name="twitter:image" content="${image}" />
</head>
<body><a href="${url}">${title}</a></body>
</html>`;
}

/** The card page for a robot asking about a work, an artist or a portfolio; null for everything else (or if anything fails). */
export async function cardFor(req: Request, source: Source | null): Promise<Response | null> {
  if (!source || (req.method !== 'GET' && req.method !== 'HEAD') || !isCardRobot(req.headers.get('user-agent'))) return null;
  const url = new URL(req.url);
  const [, section, rawId] = url.pathname.split('/');
  if (!rawId) return null;
  try {
    const id = decodeURIComponent(rawId).toLowerCase();
    let card: Card | null = null;
    if (section === 'work' && UUID.test(id)) card = await workCard(source, id);
    else if (section === 'u' && USERNAME.test(id)) card = await profileCard(source, id);
    else if (section === 'p' && USERNAME.test(id)) card = await portfolioCard(source, id, url.searchParams.get('k')?.slice(0, 100) || null);
    if (!card) return null;
    return new Response(req.method === 'HEAD' ? null : pageFor(card), {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...(card.hidden ? { 'X-Robots-Tag': 'noindex' } : {}) },
    });
  } catch {
    return null;
  }
}
