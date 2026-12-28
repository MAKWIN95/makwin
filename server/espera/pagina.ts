// The waiting-room page, served by middleware.ts at every address while the site is closed.
// No inline script or style (the site's security rules forbid them): the look is in
// /espera/espera.css and the countdown and password box in /espera/espera.js.

import { LENGUAS, selector, type Lengua } from '../guias/idiomas';
import { traduce } from './palabras';
import { MARK_CENTRE, MARK_PATH, MARK_STROKE } from '../../shared/logo';

const MARK =
  `<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><path d="${MARK_PATH}" fill="currentColor" stroke="currentColor" stroke-width="${MARK_STROKE}" stroke-linejoin="round" transform="translate(${50 - MARK_CENTRE.x} ${50 - MARK_CENTRE.y})"/></svg>`;

// Google's coloured G, the same as on the site's own sign-in button.
const GOOGLE_G =
  '<svg class="g" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/><path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z" fill="#EA4335"/></svg>';

/**
 * The hint that a password is hidden in the videos. Off until the first video that carries it
 * is out (the owner will say): until then the password box only shows at /?acceso, for the team.
 */
export const PISTA_EN_VIDEOS = false;

const DESCRIPTION = 'MAKWIN, la red social para artistas, abre muy pronto. Todo tu arte, en un enlace.';

// What a search engine needs to show «MAKWIN» by its name. Data, not code.
const BUSCADORES = `<link rel="canonical" href="https://www.makwin.art/" />
<script type="application/ld+json">${JSON.stringify([
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'MAKWIN', alternateName: ['makwin', 'makwin.art'], url: 'https://www.makwin.art/', inLanguage: ['es', 'en'], description: DESCRIPTION },
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'MAKWIN', url: 'https://www.makwin.art/', logo: 'https://www.makwin.art/icon-512.png', sameAs: ['https://www.tiktok.com/@makwin.art', 'https://www.instagram.com/makwin.art', 'https://ko-fi.com/makwin'] },
  ])}</script>`;

/** Public address and public key of the accounts service (the site's code carries the same). */
export type CuentaConfig = { url: string; key: string };

const attr = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Make an account now, enter with it later (v1.1.40; Google since v1.1.43): on opening day
// whoever has one walks in already signed in. Hidden until the script is ready, and left out
// without the service.
function cuentaHtml(): string {
  return `
  <section class="account" hidden>
    <div class="acc-out">
      <h2>Crea tu cuenta con antelación</h2>
      <p class="hint">Así, en cuanto abramos, ya la tendrás lista y entrarás directamente.</p>
      <div class="acc-google">
        <button type="button" class="acc-google-btn">${GOOGLE_G}<span>Continuar con Google</span></button>
        <div class="acc-google-over" aria-label="Continuar con Google"></div>
      </div>
      <div class="acc-or" aria-hidden="true"><span>o con tu correo</span></div>
      <div class="acc-switch" role="tablist" aria-label="Cuenta">
        <span class="acc-pill" aria-hidden="true"></span>
        <button type="button" role="tab" data-mode="registro" aria-selected="false">Crear cuenta</button>
        <button type="button" role="tab" data-mode="entrar" aria-selected="false">Iniciar sesión</button>
      </div>
      <div class="acc-fold">
        <div class="acc-fold-in">
          <form class="acc-form" novalidate>
            <div class="acc-only-new"><div class="acc-only-in">
              <label class="sr" for="acc-nombre">Tu nombre</label>
              <input id="acc-nombre" name="nombre" type="text" autocomplete="name" placeholder="Tu nombre" maxlength="60" />
              <div class="acc-user">
                <span aria-hidden="true">@</span>
                <label class="sr" for="acc-usuario">Nombre de usuario</label>
                <input id="acc-usuario" name="usuario" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="usuario" maxlength="24" />
              </div>
              <p class="acc-note" aria-live="polite"></p>
            </div></div>
            <label class="sr" for="acc-correo">Correo</label>
            <input id="acc-correo" name="correo" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="Correo" maxlength="200" />
            <div class="acc-secret">
              <label class="sr" for="acc-clave">Contraseña de tu cuenta</label>
              <input id="acc-clave" name="clave-cuenta" type="password" autocomplete="new-password" placeholder="Contraseña de tu cuenta" maxlength="200" />
              <button type="button" class="acc-see" aria-pressed="false">Ver</button>
            </div>
            <button type="submit" class="acc-go"><span class="txt">Crear cuenta</span></button>
          </form>
        </div>
      </div>
      <p class="acc-msg" role="status" aria-live="polite"></p>
      <p class="acc-legal">Al crear tu cuenta, con Google o con tu correo, confirmas que tienes al menos 14 años y aceptas las <a href="/condiciones" target="_blank" rel="noopener">Condiciones de uso</a> y la <a href="/privacidad" target="_blank" rel="noopener">Política de privacidad</a>.</p>
    </div>
    <div class="acc-in" hidden>
      <span class="acc-avatar" aria-hidden="true"></span>
      <div class="acc-who">
        <p class="acc-hello"></p>
        <p class="hint">Cuando abramos, entrarás directamente con tu cuenta.</p>
      </div>
      <button type="button" class="acc-leave">Cerrar sesión</button>
    </div>
  </section>`;
}

// What already works while the site is closed (v1.1.83): two solid pieces, before the account, so whoever
// arrives knowing nothing leaves with something useful. Search engines reach the open pages from here too.
const IR = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const YA = `
  <section class="ya">
    <h2>Esto ya puedes usarlo</h2>
    <div class="ya-dos">
      <a href="/guias"><strong>Herramientas y guías</strong><span>Pon precio a tu obra, saca una paleta, haz tu certificado…</span><i>${IR}</i></a>
      <a href="/convocatorias"><strong>Convocatorias abiertas</strong><span>Premios y concursos, con lo que cuestan y lo que cedes.</span><i>${IR}</i></a>
    </div>
  </section>`;

// The early-access password. With the hint off it is only the box, for whoever has the link.
function earlyHtml(pista: boolean): string {
  return `
  <section class="early">
    <h1>Acceso anticipado</h1>
    <p class="hint">${pista ? 'Hay una contraseña escondida en nuestros vídeos. Quien la encuentre entra antes que nadie.' : 'Escribe la contraseña para entrar.'}</p>
    <form class="pass" novalidate>
      <label class="sr" for="clave">Contraseña</label>
      <input id="clave" name="clave" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Contraseña" maxlength="200" required />
      <button type="submit"><span class="txt">Entrar</span></button>
    </form>
    <p class="msg" role="status" aria-live="polite"></p>
  </section>`;
}

// The way in for whoever already has the access (v1.1.45): shown at once to someone with a pass
// who came to look at the countdown (/?contador), and by the script to a signed-in account that
// got in early. One tap and the site opens, no password.
function entrarHtml(dentro: boolean): string {
  return `
  <section class="enter"${dentro ? ' data-pase' : ' hidden'}>
    <a class="enter-go" href="/"><span>Entrar a MAKWIN</span><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
    <p class="enter-note">${dentro ? 'Ya tienes acceso anticipado.' : 'Tu cuenta tiene acceso anticipado.'}</p>
  </section>`;
}

/**
 * `acceso`: the address asked for the password box (/?acceso), even with the hint off.
 * `dentro`: whoever asks already has a pass (they came to look at the countdown): no password
 * box, just the way back in.
 * `portada`: the front page itself, the only one search engines may keep while the site is closed:
 * whoever hears of MAKWIN and looks for the name has to find it.
 * `lengua`: the one its visitor reads (server/guias/idiomas.ts). Search engines get Spanish.
 */
export function paginaEspera(launchIso: string, cuenta: CuentaConfig | null = null, opciones: { acceso?: boolean; dentro?: boolean; portada?: boolean; lengua?: Lengua } = {}): string {
  const lengua = opciones.lengua ?? 'es', es = paginaEs(launchIso, cuenta, opciones);
  if (lengua === 'es') return es;
  return traduce(es, lengua)
    .replace('<html lang="es">', `<html lang="${LENGUAS[lengua].html}">`).replace('content="es_ES"', `content="${LENGUAS[lengua].og}"`)
    .replace('href="/guias"', `href="${LENGUAS[lengua].inicio}"`)
    // After the translation: the names of the languages are each in their own.
    .replace(/<details class="idiomas">[\s\S]*?<\/details>/, selector(lengua, eligeAqui));
}
/** Here the page is one for all the languages: choosing is this address, which remembers it. */
const eligeAqui = (l: Lengua) => `/?idioma=${l}`;

function paginaEs(launchIso: string, cuenta: CuentaConfig | null, opciones: { acceso?: boolean; dentro?: boolean; portada?: boolean }): string {
  const unit = (name: string, label: string) =>
    `<div class="unit"><div class="digits" data-u="${name}"><span class="d">00</span></div><div class="label">${label}</div></div>`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>MAKWIN · La red social para artistas</title>
<meta name="description" content="${DESCRIPTION}" />
${opciones.portada ? BUSCADORES : '<meta name="robots" content="noindex" />'}
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#fbfaf8" />
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0b0b0c" />
<meta property="og:site_name" content="MAKWIN" />
<meta property="og:title" content="MAKWIN · Abrimos muy pronto" />
<meta property="og:description" content="${DESCRIPTION}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://www.makwin.art/" />
<meta property="og:locale" content="es_ES" />
<meta property="og:image" content="https://www.makwin.art/compartir.png?v=3" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="https://www.makwin.art/compartir.png?v=3" />
<link rel="icon" href="/favicon.ico?v=3" sizes="16x16 32x32 48x48" />
<link rel="icon" href="/favicon.svg?v=3" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
<link rel="manifest" href="/manifest.json" />
<link rel="preload" href="/espera/inter-800.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/espera/espera.css" />
<script src="/theme-boot.js"></script>
</head>
<body>
<main class="room" data-launch="${launchIso}"${cuenta ? ` data-sb-url="${attr(cuenta.url)}" data-sb-key="${attr(cuenta.key)}"` : ''}>
  ${selector('es', eligeAqui)}
  <header class="brand">${MARK}<h1 class="name">makwin</h1></header>

  <section class="count" aria-live="off">
    <p class="kicker">Abrimos en</p>
    <div class="clock" role="timer" aria-label="Cuenta atrás hasta la apertura">
      ${unit('d', 'días')}<span class="sep">:</span>${unit('h', 'horas')}<span class="sep">:</span>${unit('m', 'min')}<span class="sep">:</span>${unit('s', 'seg')}
    </div>
    <p class="soon" hidden>Ya casi. Abrimos en nada.</p>
    <p class="slogan">Todo tu arte, en un enlace.</p>
    <p class="que-es">La red social para artistas: pintura, ilustración, escultura, foto, música, poesía y vídeo.</p>
  </section>

${opciones.dentro || cuenta ? entrarHtml(!!opciones.dentro) : ''}
${YA}
${!opciones.dentro && (PISTA_EN_VIDEOS || opciones.acceso) ? earlyHtml(PISTA_EN_VIDEOS) : ''}
${cuenta ? cuentaHtml() : ''}
  <a class="tiktok" href="https://www.tiktok.com/@makwin.art" target="_blank" rel="noopener">Síguenos en TikTok · @makwin.art</a>
  <footer class="legal-links"><a href="/condiciones">Condiciones</a><a href="/privacidad">Privacidad</a><a href="/cookies">Cookies</a><a href="/aviso-legal">Aviso legal</a></footer>
</main>
<script src="/espera/palabras.js" defer></script>
<script src="/espera/espera.js" defer></script>
</body>
</html>`;
}
