// The little browser inside TikTok, Instagram and others. Google refuses to sign anyone in from
// there («disallowed_useragent»), and most people reach MAKWIN from a TikTok video: instead of
// Google's error page they are told what does work. public/espera/espera.js carries the same list.

const APPS: [RegExp, string][] = [
  [/musical_ly|BytedanceWebview|BytedanceWebView|trill_|TikTok/i, 'TikTok'],
  [/Instagram/i, 'Instagram'],
  [/FBAN|FBAV|FB_IAB|Messenger/i, 'Facebook'],
  [/Barcelona/, 'Threads'],
  [/Snapchat/i, 'Snapchat'],
  [/Pinterest/i, 'Pinterest'],
  [/LinkedInApp/i, 'LinkedIn'],
  [/Twitter/i, 'X'],
];

/** The app whose own browser this is, or null in a normal one. */
export function inAppBrowser(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): string | null {
  return APPS.find(([mark]) => mark.test(ua))?.[1] ?? (/; wv\)/.test(ua) ? 'app' : null);
}

export function googleNotHere(app: string, es: boolean): string {
  const where = app === 'app' ? (es ? 'esta aplicación' : 'this app') : app;
  return es
    ? `Google no deja entrar desde ${where}. Usa tu correo aquí mismo, o abre esta página en tu navegador (menú ··· y «Abrir en el navegador»).`
    : `Google does not allow signing in from ${where}. Use your email right here, or open this page in your browser (··· menu, “Open in browser”).`;
}
