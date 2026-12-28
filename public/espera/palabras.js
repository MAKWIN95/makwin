// What the waiting room says while it works, in English and Portuguese; in Spanish it is written
// in espera.js itself. {0} is where something goes. A test fails if a sentence is missing.
(function () {
  var DICE = {
    en: {
      'Ya hemos abierto. Entrar': 'We are open. Come in',
      'Escribe la contraseña.': 'Type the password.',
      'Esa no es. Sigue buscando.': 'That’s not it. Keep looking.',
      'Demasiados intentos. Espera unos minutos.': 'Too many tries. Wait a few minutes.',
      'No hay conexión. Prueba otra vez.': 'No connection. Try again.',
      'Ya puedes entrar con tu cuenta cuando quieras.': 'You can go in with your account whenever you like.',
      'El correo o la contraseña no son correctos. Si creaste tu cuenta con Google, usa el botón de Google.': 'The email or the password is not right. If you joined with Google, use the Google button.',
      'Antes confirma tu correo: abre el enlace que te enviamos al crear la cuenta.': 'Confirm your email first: open the link we sent you when you created the account.',
      'Ese nombre de usuario ya está en uso.': 'That username is already taken.',
      'Este correo ya tiene una cuenta. Inicia sesión.': 'This email already has an account. Sign in.',
      'No hemos podido comprobar que eres una persona. Recarga la página y prueba otra vez.': 'We could not check that you are a person. Reload the page and try again.',
      'Demasiados intentos. Espera unos minutos y vuelve a probar.': 'Too many tries. Wait a few minutes and try again.',
      'La contraseña no vale. Usa al menos 8 caracteres, sin espacios.': 'That password won’t do. Use at least 8 characters, no spaces.',
      'Revisa la dirección de correo.': 'Check the email address.',
      'Algo ha fallado. Prueba otra vez.': 'Something went wrong. Try again.',
      'Iniciar sesión': 'Sign in', 'Crear cuenta': 'Create account', 'Ver': 'Show', 'Ocultar': 'Hide',
      'Entre 3 y 24 caracteres.': 'Between 3 and 24 characters.',
      'Solo letras, números, puntos y guion bajo. Sin punto al principio ni al final.': 'Only letters, numbers, dots and underscores. No dot at the start or the end.',
      'Ese nombre ya está en uso.': 'That name is already taken.',
      '{0} está libre.': '{0} is free.',
      'Has iniciado sesión como ': 'You are signed in as ', 'tu cuenta': 'your account',
      'Abriendo Google…': 'Opening Google…', 'Entrando con Google…': 'Signing in with Google…',
      'Google no deja entrar desde {0}. Usa tu correo aquí mismo, o abre esta página en tu navegador (menú ··· y «Abrir en el navegador»).': 'Google doesn’t allow signing in from {0}. Use your email right here, or open this page in your browser (menu ··· and “Open in browser”).',
      'Tu navegador no deja guardar la sesión (¿modo privado?).': 'Your browser won’t let us keep you signed in (private mode?).',
      'Te hemos enviado un correo a {0}. Abre el enlace para confirmar tu cuenta y quedará la sesión iniciada aquí.': 'We have sent an email to {0}. Open the link to confirm your account and you will be signed in here.',
      'Escribe tu nombre.': 'Type your name.', 'Elige un nombre de usuario.': 'Choose a username.',
      'La contraseña debe tener al menos 8 caracteres.': 'The password needs at least 8 characters.',
      'La contraseña no puede tener espacios.': 'The password can’t have spaces.',
      'Creando tu cuenta…': 'Creating your account…', 'Escribe la contraseña de tu cuenta.': 'Type the password of your account.', 'Entrando…': 'Signing in…',
      'Has cancelado el inicio con Google.': 'You cancelled signing in with Google.',
      'No hemos podido entrar con Google. Prueba otra vez.': 'We could not sign you in with Google. Try again.',
      'Ese enlace ya no vale. Inicia sesión, o crea la cuenta otra vez si no llegaste a confirmarla.': 'That link is no longer valid. Sign in, or create the account again if you never confirmed it.',
      'No hemos podido confirmar la cuenta con ese enlace.': 'We could not confirm the account with that link.',
      'Confirmando tu cuenta…': 'Confirming your account…',
      'No hemos podido confirmar la cuenta. Inicia sesión.': 'We could not confirm the account. Sign in.',
      'Cuenta confirmada. Ya está la sesión iniciada.': 'Account confirmed. You are signed in.',
      'No hay conexión. Inicia sesión cuando puedas.': 'No connection. Sign in when you can.',
    },
    pt: {
      'Ya hemos abierto. Entrar': 'Já abrimos. Entrar',
      'Escribe la contraseña.': 'Digite a senha.',
      'Esa no es. Sigue buscando.': 'Não é essa. Continue procurando.',
      'Demasiados intentos. Espera unos minutos.': 'Muitas tentativas. Espere alguns minutos.',
      'No hay conexión. Prueba otra vez.': 'Sem conexão. Tente de novo.',
      'Ya puedes entrar con tu cuenta cuando quieras.': 'Você já pode entrar com sua conta quando quiser.',
      'El correo o la contraseña no son correctos. Si creaste tu cuenta con Google, usa el botón de Google.': 'O e-mail ou a senha não estão corretos. Se você criou a conta com o Google, use o botão do Google.',
      'Antes confirma tu correo: abre el enlace que te enviamos al crear la cuenta.': 'Antes confirme seu e-mail: abra o link que enviamos quando você criou a conta.',
      'Ese nombre de usuario ya está en uso.': 'Esse nome de usuário já está em uso.',
      'Este correo ya tiene una cuenta. Inicia sesión.': 'Este e-mail já tem uma conta. É só entrar.',
      'No hemos podido comprobar que eres una persona. Recarga la página y prueba otra vez.': 'Não conseguimos confirmar que você é uma pessoa. Recarregue a página e tente de novo.',
      'Demasiados intentos. Espera unos minutos y vuelve a probar.': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
      'La contraseña no vale. Usa al menos 8 caracteres, sin espacios.': 'Essa senha não serve. Use pelo menos 8 caracteres, sem espaços.',
      'Revisa la dirección de correo.': 'Confira o endereço de e-mail.',
      'Algo ha fallado. Prueba otra vez.': 'Algo deu errado. Tente de novo.',
      'Iniciar sesión': 'Entrar', 'Crear cuenta': 'Criar conta', 'Ver': 'Ver', 'Ocultar': 'Ocultar',
      'Entre 3 y 24 caracteres.': 'Entre 3 e 24 caracteres.',
      'Solo letras, números, puntos y guion bajo. Sin punto al principio ni al final.': 'Só letras, números, pontos e sublinhado. Sem ponto no começo nem no fim.',
      'Ese nombre ya está en uso.': 'Esse nome já está em uso.',
      '{0} está libre.': '{0} está livre.',
      'Has iniciado sesión como ': 'Você entrou como ', 'tu cuenta': 'sua conta',
      'Abriendo Google…': 'Abrindo o Google…', 'Entrando con Google…': 'Entrando com o Google…',
      'Google no deja entrar desde {0}. Usa tu correo aquí mismo, o abre esta página en tu navegador (menú ··· y «Abrir en el navegador»).': 'O Google não deixa entrar pelo {0}. Use seu e-mail aqui mesmo, ou abra esta página no seu navegador (menu ··· e «Abrir no navegador»).',
      'Tu navegador no deja guardar la sesión (¿modo privado?).': 'Seu navegador não deixa manter você conectado (modo privado?).',
      'Te hemos enviado un correo a {0}. Abre el enlace para confirmar tu cuenta y quedará la sesión iniciada aquí.': 'Enviamos um e-mail para {0}. Abra o link para confirmar sua conta e você já entra por aqui.',
      'Escribe tu nombre.': 'Digite seu nome.', 'Elige un nombre de usuario.': 'Escolha um nome de usuário.',
      'La contraseña debe tener al menos 8 caracteres.': 'A senha precisa ter pelo menos 8 caracteres.',
      'La contraseña no puede tener espacios.': 'A senha não pode ter espaços.',
      'Creando tu cuenta…': 'Criando sua conta…', 'Escribe la contraseña de tu cuenta.': 'Digite a senha da sua conta.', 'Entrando…': 'Entrando…',
      'Has cancelado el inicio con Google.': 'Você cancelou a entrada com o Google.',
      'No hemos podido entrar con Google. Prueba otra vez.': 'Não conseguimos entrar com o Google. Tente de novo.',
      'Ese enlace ya no vale. Inicia sesión, o crea la cuenta otra vez si no llegaste a confirmarla.': 'Esse link já não vale. Entre, ou crie a conta de novo se não chegou a confirmá-la.',
      'No hemos podido confirmar la cuenta con ese enlace.': 'Não conseguimos confirmar a conta com esse link.',
      'Confirmando tu cuenta…': 'Confirmando sua conta…',
      'No hemos podido confirmar la cuenta. Inicia sesión.': 'Não conseguimos confirmar a conta. Tente entrar.',
      'Cuenta confirmada. Ya está la sesión iniciada.': 'Conta confirmada. Você já entrou.',
      'No hay conexión. Inicia sesión cuando puedas.': 'Sem conexão. Entre quando puder.',
    },
  };
  var di = DICE[document.documentElement.lang.slice(0, 2)];
  window.makwinDiceEspera = DICE;
  window.makwinT = function (frase, que) { return (di && di[frase] || frase).replace('{0}', function () { return que; }); };
  // The selector folds back when somebody touches anywhere else or presses Escape.
  var pliega = function (e) {
    var abierto = document.querySelector('.idiomas[open]');
    if (abierto && (e.type === 'keydown' ? e.key === 'Escape' : !abierto.contains(e.target))) abierto.open = false;
  };
  document.addEventListener('click', pliega);
  document.addEventListener('keydown', pliega);
  // The choice is already remembered: the address goes back to being the plain one.
  if (/[?&]idioma=/.test(location.search)) {
    var resto = location.search.replace(/^\?/, '').split('&').filter(function (p) { return p.indexOf('idioma=') !== 0; }).join('&');
    history.replaceState(history.state, '', location.pathname + (resto ? '?' + resto : '') + location.hash);
  }
})();
