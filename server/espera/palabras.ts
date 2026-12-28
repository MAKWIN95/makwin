// The waiting room in English and Portuguese: its words, changed one by one. The page stays the
// only one there is (server/espera/pagina.ts), in Spanish. What its script says is in
// public/espera/palabras.js. A test fails if a text has no translation.
export const PALABRAS: Record<'en' | 'pt', Record<string, string>> = {
  en: {
    'MAKWIN · La red social para artistas': 'MAKWIN · The social network for artists', 'MAKWIN · Abrimos muy pronto': 'MAKWIN · Opening very soon',
    'MAKWIN, la red social para artistas, abre muy pronto. Todo tu arte, en un enlace.': 'MAKWIN, the social network for artists, opens very soon. All your art, in one link.',
    'Abrimos en': 'We open in', 'Cuenta atrás hasta la apertura': 'Countdown to the opening', días: 'days', horas: 'hours', min: 'min', seg: 'sec', 'Ya casi. Abrimos en nada.': 'Almost there. We open any moment.',
    'Todo tu arte, en un enlace.': 'All your art, in one link.', 'La red social para artistas: pintura, ilustración, escultura, foto, música, poesía y vídeo.': 'The social network for artists: painting, illustration, sculpture, photo, music, poetry and video.',
    'Entrar a MAKWIN': 'Enter MAKWIN', 'Ya tienes acceso anticipado.': 'You already have early access.', 'Tu cuenta tiene acceso anticipado.': 'Your account has early access.',
    'Esto ya puedes usarlo': 'You can already use this', 'Herramientas y guías': 'Tools and guides', 'Pon precio a tu obra, saca una paleta, haz tu certificado…': 'Price your work, get a palette, make your certificate…',
    'Convocatorias abiertas': 'Open calls (in Spanish)', 'Premios y concursos, con lo que cuestan y lo que cedes.': 'Prizes and contests, mostly in Spain and Latin America.',
    'Acceso anticipado': 'Early access', 'Hay una contraseña escondida en nuestros vídeos. Quien la encuentre entra antes que nadie.': 'There is a password hidden in our videos. Whoever finds it gets in before anybody else.', 'Escribe la contraseña para entrar.': 'Type the password to get in.', Contraseña: 'Password', Entrar: 'Enter',
    'Crea tu cuenta con antelación': 'Create your account early', 'Así, en cuanto abramos, ya la tendrás lista y entrarás directamente.': 'As soon as we open it will be ready, and you will go straight in.', 'Continuar con Google': 'Continue with Google', 'o con tu correo': 'or with your email', Cuenta: 'Account', 'Crear cuenta': 'Create account', 'Iniciar sesión': 'Sign in',
    'Tu nombre': 'Your name', 'Nombre de usuario': 'Username', usuario: 'username', Correo: 'Email', 'Contraseña de tu cuenta': 'Password for your account', Ver: 'Show',
    'Al crear tu cuenta, con Google o con tu correo, confirmas que tienes al menos 14 años y aceptas las': 'By creating your account, with Google or with your email, you confirm that you are at least 14 and accept the', 'Condiciones de uso': 'Terms of use', 'y la': 'and the', 'Política de privacidad': 'Privacy policy',
    'Cuando abramos, entrarás directamente con tu cuenta.': 'When we open, you will go straight in with your account.', 'Cerrar sesión': 'Sign out', 'Síguenos en TikTok · @makwin.art': 'Follow us on TikTok · @makwin.art', Condiciones: 'Terms', Privacidad: 'Privacy', Cookies: 'Cookies', 'Aviso legal': 'Legal notice',
  },
  pt: {
    'MAKWIN · La red social para artistas': 'MAKWIN · A rede social para artistas', 'MAKWIN · Abrimos muy pronto': 'MAKWIN · Abrimos muito em breve',
    'MAKWIN, la red social para artistas, abre muy pronto. Todo tu arte, en un enlace.': 'MAKWIN, a rede social para artistas, abre muito em breve. Toda a sua arte, em um link.',
    'Abrimos en': 'Abrimos em', 'Cuenta atrás hasta la apertura': 'Contagem regressiva até a abertura', días: 'dias', horas: 'horas', min: 'min', seg: 'seg', 'Ya casi. Abrimos en nada.': 'Quase lá. Abrimos já já.',
    'Todo tu arte, en un enlace.': 'Toda a sua arte, em um link.', 'La red social para artistas: pintura, ilustración, escultura, foto, música, poesía y vídeo.': 'A rede social para artistas: pintura, ilustração, escultura, foto, música, poesia e vídeo.',
    'Entrar a MAKWIN': 'Entrar no MAKWIN', 'Ya tienes acceso anticipado.': 'Você já tem acesso antecipado.', 'Tu cuenta tiene acceso anticipado.': 'Sua conta tem acesso antecipado.',
    'Esto ya puedes usarlo': 'Isto você já pode usar', 'Herramientas y guías': 'Ferramentas', 'Pon precio a tu obra, saca una paleta, haz tu certificado…': 'Dê preço ao seu quadro, conte as sílabas de um poema…',
    'Convocatorias abiertas': 'Concursos abertos (em espanhol)', 'Premios y concursos, con lo que cuestan y lo que cedes.': 'Prêmios e concursos, quase todos na Espanha e na América Latina.',
    'Acceso anticipado': 'Acesso antecipado', 'Hay una contraseña escondida en nuestros vídeos. Quien la encuentre entra antes que nadie.': 'Há uma senha escondida nos nossos vídeos. Quem a encontrar entra antes de todo mundo.', 'Escribe la contraseña para entrar.': 'Digite a senha para entrar.', Contraseña: 'Senha', Entrar: 'Entrar',
    'Crea tu cuenta con antelación': 'Crie sua conta antes', 'Así, en cuanto abramos, ya la tendrás lista y entrarás directamente.': 'Assim, quando abrirmos, ela já estará pronta e você entra direto.', 'Continuar con Google': 'Continuar com o Google', 'o con tu correo': 'ou com seu e-mail', Cuenta: 'Conta', 'Crear cuenta': 'Criar conta', 'Iniciar sesión': 'Entrar',
    'Tu nombre': 'Seu nome', 'Nombre de usuario': 'Nome de usuário', usuario: 'usuario', Correo: 'E-mail', 'Contraseña de tu cuenta': 'Senha da sua conta', Ver: 'Ver',
    'Al crear tu cuenta, con Google o con tu correo, confirmas que tienes al menos 14 años y aceptas las': 'Ao criar sua conta, com o Google ou com seu e-mail, você confirma que tem pelo menos 14 anos e aceita as', 'Condiciones de uso': 'Condições de uso', 'y la': 'e a', 'Política de privacidad': 'Política de privacidade (em inglês)',
    'Cuando abramos, entrarás directamente con tu cuenta.': 'Quando abrirmos, você entra direto com sua conta.', 'Cerrar sesión': 'Sair', 'Síguenos en TikTok · @makwin.art': 'Siga a gente no TikTok · @makwin.art', Condiciones: 'Condições', Privacidad: 'Privacidade', Cookies: 'Cookies', 'Aviso legal': 'Aviso legal',
  },
};
const IGUAL = /^(?:makwin|00|:|@)$/;

/** The page in another language; `falta` hears about every text that has no translation. */
export function traduce(html: string, lengua: 'en' | 'pt', falta: (text: string) => void = () => {}): string {
  const di = (text: string) => {
    const limpio = text.trim();
    if (!limpio || !/\p{L}/u.test(limpio)) return text;
    const dicho = PALABRAS[lengua][limpio];
    if (dicho === undefined) { if (!IGUAL.test(limpio)) falta(limpio); return text; }
    return text.replace(limpio, () => dicho);
  };
  // What is for machines (the data block) stays as it is.
  return html.split(/(<script[\s\S]*?<\/script>)/).map((parte, i) => (i % 2 ? parte : parte
    .replace(/>([^<>]+)</g, (_, text: string) => `>${di(text)}<`)
    .replace(/ (aria-label|placeholder)="([^"]+)"/g, (_, name: string, text: string) => ` ${name}="${di(text)}"`)
    .replace(/(<meta (?:name="description"|property="og:(?:title|description)") content=")([^"]+)"/g, (_, tag: string, text: string) => `${tag}${di(text)}"`))).join('');
}
