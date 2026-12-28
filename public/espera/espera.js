// The waiting room: countdown, early-access password, and the visit statistics
// (Umami: no cookies, nothing about who visits). The password is checked only on the server.
(function () {
  var room = document.querySelector('.room');
  // The words, in the language of the page (palabras.js); Spanish if there are none.
  var T = window.makwinT || function (frase) { return frase; }, lengua = document.documentElement.lang.slice(0, 2);
  if (!room) return;

  /* ---------- countdown ---------- */
  var launch = Date.parse(room.getAttribute('data-launch') || '');
  var shown = {};
  var timer = 0;
  var instant = false;

  /** Shows the number at once, with no roll: one single figure in the box. */
  function place(box, text) {
    var only = document.createElement('span');
    only.className = 'd';
    only.textContent = text;
    box.replaceChildren(only);
  }

  function roll(box, text) {
    // In the background (app switched away) the browser pauses the animation frames, and
    // queued rolls used to pile figures on top of each other: place the number instead.
    if (document.hidden || instant) { place(box, text); return; }
    var all = box.querySelectorAll('.d');
    var current = all[all.length - 1];
    // anything older than the figure on show is gone at once, so there are never more than two
    for (var i = 0; i < all.length - 1; i++) all[i].remove();
    if (current) current.classList.remove('coming', 'leaving');
    if (current && current.textContent === text) return;
    var next = document.createElement('span');
    next.className = 'd coming';
    next.textContent = text;
    box.appendChild(next);
    // two frames so the browser sees the start position before moving
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        next.classList.remove('coming');
        if (current) {
          current.classList.add('leaving');
          setTimeout(function () { current.remove(); }, 600);
        }
      });
    });
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function tick() {
    var left = Math.max(0, Math.floor((launch - Date.now()) / 1000));
    var parts = {
      d: Math.floor(left / 86400),
      h: Math.floor((left % 86400) / 3600),
      m: Math.floor((left % 3600) / 60),
      s: left % 60,
    };
    Object.keys(parts).forEach(function (k) {
      var text = pad(parts[k]);
      if (shown[k] === text) return;
      shown[k] = text;
      var box = room.querySelector('[data-u="' + k + '"]');
      if (box) roll(box, text);
    });
    var soon = room.querySelector('.soon');
    if (soon) soon.hidden = left > 0;
    clearTimeout(timer);
    if (left > 0) timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    else waitForDoor();
  }

  /* ---------- the opening ---------- */
  // At zero the page keeps knocking until the site answers, then goes in by itself. Everybody's
  // clock and moment differ a little, so not all of them arrive in the same second. Whoever is
  // halfway through making an account is not taken away from it: they get the way in instead.
  var knocking = false;
  function waitForDoor() {
    if (knocking) return;
    knocking = true;
    setTimeout(knock, Math.random() * 3000);
  }
  function knock() {
    if (document.hidden) { setTimeout(knock, 4000); return; }
    fetch('/version.json', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (body) { if (body && body.build) opened(); else setTimeout(knock, 4000 + Math.random() * 4000); })
      .catch(function () { setTimeout(knock, 6000 + Math.random() * 4000); });
  }
  // makwin.art//other.site is an address of ours, but «//other.site» on its own is not.
  function samePlace(path) { return path.replace(/^[/\\]+/, '/'); }
  function goIn() {
    document.documentElement.classList.add('opening');
    setTimeout(function () { location.replace(samePlace(location.pathname) + location.search.replace(/([?&])(contador|acceso)(=[^&]*)?(?=&|$)/g, '$1').replace(/[?&]+$/, '') + location.hash); }, 480);
  }
  function opened() {
    var busy = Array.prototype.some.call(room.querySelectorAll('.acc-form input:not([type="checkbox"])'), function (i) { return i.value; });
    if (!busy) { goIn(); return; }
    var soon = room.querySelector('.soon');
    if (!soon) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'soon-in';
    button.textContent = T('Ya hemos abierto. Entrar');
    button.addEventListener('click', goIn);
    soon.replaceChildren(button);
  }
  // Back to the page (app switched back, or Safari restoring it from memory): put every
  // number straight in place, then carry on rolling from there.
  function resume() {
    if (document.hidden || isNaN(launch)) return;
    shown = {};
    instant = true;
    tick();
    instant = false;
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', function (e) { if (e.persisted) resume(); });
  if (!isNaN(launch)) tick();

  /* ---------- statistics (only on the real site) ---------- */
  var HOSTS = ['www.makwin.art', 'makwin.art', 'makwin.vercel.app'];
  var counted = HOSTS.indexOf(location.hostname) !== -1;
  function track(name, data) {
    if (counted) (window.makwinCola = window.makwinCola || []).push([name, data]);
    try { if (window.umami) window.umami.track(name, data); } catch (e) { /* never break the page */ }
  }
  function whenReady(fn, tries) {
    if (window.umami) return fn();
    if ((tries || 0) < 30) setTimeout(function () { whenReady(fn, (tries || 0) + 1); }, 500);
  }
  if (counted) {
    var s = document.createElement('script');
    s.defer = true;
    s.src = 'https://cloud.umami.is/script.js';
    s.setAttribute('data-website-id', '637ee074-4b15-4ec8-bef0-38aba142b482');
    s.setAttribute('data-domains', HOSTS.join(','));
    // What follows # can be a session key: it must never leave the site.
    s.setAttribute('data-exclude-hash', 'true');
    document.head.appendChild(s);
    var c = document.createElement('script');
    c.defer = true;
    c.src = '/contador.js';
    document.head.appendChild(c);
  }

  // Business cards (printed QR codes ?t=c1, ?t=c2): count the scan here, keep it for a sign-up
  // later in this visit, and tidy the address so the site doesn't count it twice after entering.
  var card = null;
  try {
    var t = new URLSearchParams(location.search).get('t');
    card = t && /^[a-z0-9-]{1,24}$/.test(t) ? t : null;
  } catch (e) { card = null; }
  if (card) {
    try { sessionStorage.setItem('makwin-tarjeta', card); } catch (e) { /* private mode */ }
    if (counted) { (window.makwinCola = window.makwinCola || []).push(['tarjeta', { modelo: card }]); whenReady(function () { window.umami.track('tarjeta', { modelo: card }); }); }
    try {
      var clean = new URL(location.href);
      clean.searchParams.delete('t');
      history.replaceState(history.state, '', clean.pathname + clean.search + clean.hash);
    } catch (e) { /* keep the address */ }
  }

  /* ---------- the way in for whoever already has the access (v1.1.45) ---------- */
  var enterBox = room.querySelector('.enter');
  var enterGo = enterBox && enterBox.querySelector('.enter-go');
  var early = room.querySelector('.early');
  // Back to the address that was asked for, without the words that brought the countdown up.
  function backHref() {
    try {
      var u = new URL(location.href);
      u.searchParams.delete('contador');
      u.searchParams.delete('acceso');
      return samePlace(u.pathname) + u.search + u.hash;
    } catch (e) { return '/'; }
  }
  if (enterGo) enterGo.setAttribute('href', backHref());
  function walkIn() {
    room.classList.add('opening');
    setTimeout(function () { location.replace(backHref()); }, 550);
  }
  // Set by the account box: asks for a new day's pass with the account, true if it got one.
  var enterWithAccount = null;
  if (enterGo) enterGo.addEventListener('click', function (e) {
    e.preventDefault();
    if (enterGo.classList.contains('busy')) return;
    // Already holding a pass (came to look at the countdown): just go back in.
    if (enterBox.hasAttribute('data-pase') || !enterWithAccount) { walkIn(); return; }
    enterGo.classList.add('busy');
    enterWithAccount().then(function (ok) {
      if (ok) { if (counted) track('entrar-cuenta'); walkIn(); return; }
      enterGo.classList.remove('busy');
      showEnter(false);
    });
  });
  function showEnter(on) {
    if (!enterBox || enterBox.hasAttribute('data-pase')) return;
    if (on && enterBox.hidden) {
      enterBox.classList.add('late');
      enterBox.hidden = false;
      // No password needed any more: its box folds away.
      if (early && !early.hidden) {
        early.style.maxHeight = early.scrollHeight + 'px';
        void early.offsetWidth;
        early.classList.add('gone');
        setTimeout(function () { early.hidden = true; }, 520);
      }
    } else if (!on && !enterBox.hidden) {
      enterBox.hidden = true;
      if (early && early.hidden) {
        early.hidden = false;
        void early.offsetWidth;
        early.classList.remove('gone');
        setTimeout(function () { early.style.maxHeight = ''; }, 520);
      }
    }
  }

  /* ---------- early access ---------- */
  // Set by the account box: once the password lets you in, the account keeps the access too.
  var keepInAccount = function () { return Promise.resolve(); };
  var form = room.querySelector('.pass');
  var input = room.querySelector('#clave');
  var button = form && form.querySelector('button');
  var msg = room.querySelector('.msg');
  var busy = false;

  function say(text, bad) {
    msg.classList.remove('show');
    setTimeout(function () {
      msg.textContent = text;
      msg.classList.toggle('bad', !!bad);
      if (text) msg.classList.add('show');
    }, text && msg.textContent ? 180 : 0);
  }

  function wrong(text) {
    form.classList.remove('wrong');
    void form.offsetWidth; // restart the shake
    form.classList.add('wrong');
    say(text, true);
    input.select();
  }

  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var clave = (input.value || '').trim();
    if (!clave) { wrong(T('Escribe la contraseña.')); return; }
    busy = true;
    button.disabled = true;
    say('Comprobando…');
    fetch('/__acceso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ clave: clave }),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; });
      })
      .then(function (r) {
        if (r.ok && r.body && r.body.ok) {
          say('Dentro. Bienvenido.');
          if (counted) track('acceso-anticipado');
          setTimeout(function () { room.classList.add('opening'); }, 350);
          // same address, so a link to a work or a profile opens right where it pointed
          var started = Date.now();
          keepInAccount().then(function () {
            setTimeout(function () { location.replace(backHref()); }, Math.max(0, 900 - (Date.now() - started)));
          });
          return;
        }
        wrong(T((r.body && r.body.error) || 'Esa no es. Sigue buscando.'));
      })
      .catch(function () { wrong(T('No hay conexión. Prueba otra vez.')); })
      .then(function () { busy = false; button.disabled = false; });
  });

  /* ---------- your account, made now (v1.1.40) ---------- */
  // Make an account or sign in while the site is closed, with Google or an email. The session
  // is kept exactly where the site keeps it, so on opening day you walk in already signed in.
  var SB_URL = room.getAttribute('data-sb-url');
  var SB_KEY = room.getAttribute('data-sb-key');
  var acc = room.querySelector('.account');
  if (acc && SB_URL && SB_KEY) setupAccount();

  function setupAccount() {
    var STORE = 'sb-token'; // the same place the site keeps its session
    var DEFAULT_AVATAR = 'https://ui-avatars.com/api/?name=MAKWIN&background=0F172A&color=F8FAFC&rounded=true&size=240';
    var TURNSTILE_KEY = '0x4AAAAAAGAPknSn2C0u2yCr';
    var out = acc.querySelector('.acc-out');
    var inside = acc.querySelector('.acc-in');
    var tabs = acc.querySelectorAll('[data-mode]');
    var pill = acc.querySelector('.acc-pill');
    var fold = acc.querySelector('.acc-fold');
    var aform = acc.querySelector('.acc-form');
    var nombre = acc.querySelector('#acc-nombre');
    var usuario = acc.querySelector('#acc-usuario');
    var correo = acc.querySelector('#acc-correo');
    var clave = acc.querySelector('#acc-clave');
    var see = acc.querySelector('.acc-see');
    var go = acc.querySelector('.acc-go');
    var goTxt = go.querySelector('.txt');
    var note = acc.querySelector('.acc-note');
    var amsg = acc.querySelector('.acc-msg');
    var hello = acc.querySelector('.acc-hello');
    var avatar = acc.querySelector('.acc-avatar');
    var leave = acc.querySelector('.acc-leave');
    var mode = null;
    var working = false;

    function call(method, path, body, token) {
      var headers = { apikey: SB_KEY, Authorization: 'Bearer ' + (token || SB_KEY) };
      if (body) headers['Content-Type'] = 'application/json';
      return fetch(SB_URL + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (b) { return { ok: res.ok, status: res.status, body: b || {} }; });
        });
    }

    function readSession() {
      try {
        var s = JSON.parse(localStorage.getItem(STORE) || 'null');
        return s && s.access_token && s.refresh_token && s.user && s.user.id ? s : null;
      } catch (e) { return null; }
    }
    function saveSession(b, user) {
      var now = Math.floor(Date.now() / 1000);
      var s = {
        access_token: b.access_token,
        token_type: b.token_type || 'bearer',
        expires_in: Number(b.expires_in) || 3600,
        expires_at: Number(b.expires_at) || now + (Number(b.expires_in) || 3600),
        refresh_token: b.refresh_token,
        user: user || b.user,
      };
      try { localStorage.setItem(STORE, JSON.stringify(s)); return true; } catch (e) { return false; }
    }

    /* ----- the access kept in the account (v1.1.45) ----- */
    // A token that is still good for a minute, renewed with the kept session if it ran out.
    function freshToken() {
      var s = readSession();
      if (!s) return Promise.resolve(null);
      if (Number(s.expires_at) > Math.floor(Date.now() / 1000) + 60) return Promise.resolve(s.access_token);
      return call('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token })
        .then(function (r) {
          if (!r.ok || !r.body.access_token || !saveSession(r.body, r.body.user || s.user)) return null;
          return r.body.access_token;
        })
        .catch(function () { return null; });
    }
    // Asks the server whether this account has the access; with `entrar`, also takes a new day's pass.
    function askAccess(entrar) {
      return freshToken().then(function (token) {
        if (!token) return { acceso: false };
        return fetch('/__acceso/cuenta', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          credentials: 'same-origin',
          body: JSON.stringify({ entrar: !!entrar }),
        }).then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (b) { return res.ok && b ? b : { acceso: false }; });
        });
      }).catch(function () { return { acceso: false }; });
    }
    var signedHint = inside.querySelector('.hint');
    var signedHintText = signedHint ? signedHint.textContent : '';
    function checkAccess() {
      askAccess(false).then(function (b) {
        if (!readSession()) return;
        var yes = !!(b && b.acceso);
        if (signedHint) signedHint.textContent = yes ? T('Ya puedes entrar con tu cuenta cuando quieras.') : signedHintText;
        showEnter(yes);
      });
    }
    enterWithAccount = function () { return askAccess(true).then(function (b) { return !!(b && b.ok); }); };
    keepInAccount = function () {
      if (!readSession()) return Promise.resolve();
      // Never keeps anyone waiting at the door for more than a moment.
      return Promise.race([askAccess(false), new Promise(function (r) { setTimeout(r, 2500); })]);
    };

    /* Cloudflare's check that a person, not a bot, is asking (the same as on the site). */
    var turnstileLoading = null;
    function loadTurnstile() {
      if (window.turnstile) return Promise.resolve(window.turnstile);
      if (turnstileLoading) return turnstileLoading;
      turnstileLoading = new Promise(function (resolve) {
        var sc = document.createElement('script');
        sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        sc.async = true;
        sc.onload = function () { resolve(window.turnstile || null); };
        sc.onerror = function () { turnstileLoading = null; resolve(null); };
        document.head.appendChild(sc);
      });
      return turnstileLoading;
    }
    function captcha() {
      return loadTurnstile().then(function (ts) {
        if (!ts) return undefined;
        var el = document.createElement('div');
        el.className = 'acc-captcha';
        document.body.appendChild(el);
        return new Promise(function (resolve) {
          var id = '';
          var done = false;
          function finish(token) {
            if (done) return;
            done = true;
            el.classList.remove('show');
            setTimeout(function () { try { if (id) ts.remove(id); } catch (e) { /* gone */ } el.remove(); }, 260);
            resolve(token);
          }
          var timer = setTimeout(function () { finish(undefined); }, 120000);
          try {
            id = ts.render(el, {
              sitekey: TURNSTILE_KEY,
              appearance: 'interaction-only',
              language: lengua,
              theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
              'before-interactive-callback': function () { el.classList.add('show'); },
              'after-interactive-callback': function () { el.classList.remove('show'); },
              callback: function (t) { clearTimeout(timer); finish(t); },
              'error-callback': function () { clearTimeout(timer); finish(undefined); },
              'expired-callback': function () { clearTimeout(timer); finish(undefined); },
            });
          } catch (e) { clearTimeout(timer); finish(undefined); }
        });
      });
    }

    function errorText(b) {
      var raw = String((b && (b.error_code || '')) + ' ' + (b && (b.msg || b.error_description || b.message || b.error || ''))).toLowerCase();
      if (raw.indexOf('invalid_credentials') !== -1 || raw.indexOf('invalid login') !== -1) return T('El correo o la contraseña no son correctos. Si creaste tu cuenta con Google, usa el botón de Google.');
      if (raw.indexOf('email_not_confirmed') !== -1 || raw.indexOf('not confirmed') !== -1) return T('Antes confirma tu correo: abre el enlace que te enviamos al crear la cuenta.');
      if (raw.indexOf('profiles_username') !== -1 || raw.indexOf('database error saving new user') !== -1) return T('Ese nombre de usuario ya está en uso.');
      if (raw.indexOf('already registered') !== -1 || raw.indexOf('already exists') !== -1 || raw.indexOf('user_already_exists') !== -1) return T('Este correo ya tiene una cuenta. Inicia sesión.');
      if (raw.indexOf('captcha') !== -1) return T('No hemos podido comprobar que eres una persona. Recarga la página y prueba otra vez.');
      if (raw.indexOf('rate limit') !== -1 || raw.indexOf('too many') !== -1 || raw.indexOf('security purposes') !== -1 || raw.indexOf('over_') !== -1) return T('Demasiados intentos. Espera unos minutos y vuelve a probar.');
      if (raw.indexOf('weak_password') !== -1 || raw.indexOf('password') !== -1) return T('La contraseña no vale. Usa al menos 8 caracteres, sin espacios.');
      if (raw.indexOf('email') !== -1) return T('Revisa la dirección de correo.');
      return T('Algo ha fallado. Prueba otra vez.');
    }

    function tell(text, kind) {
      amsg.classList.remove('show');
      setTimeout(function () {
        amsg.textContent = text;
        amsg.classList.toggle('bad', kind === 'bad');
        amsg.classList.toggle('good', kind === 'good');
        if (text) amsg.classList.add('show');
      }, text && amsg.textContent ? 180 : 0);
    }
    function shake() {
      aform.classList.remove('wrong');
      void aform.offsetWidth;
      aform.classList.add('wrong');
    }
    function fail(text, field) {
      shake();
      tell(text, 'bad');
      if (field) field.focus();
    }

    /* ----- the switch: Crear cuenta / Iniciar sesión ----- */
    function placePill(animate) {
      var on = acc.querySelector('[data-mode][aria-selected="true"]');
      if (!on) { pill.classList.remove('on'); return; }
      if (!animate) pill.classList.add('instant');
      pill.style.width = on.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + on.offsetLeft + 'px)';
      pill.classList.add('on');
      if (!animate) { void pill.offsetWidth; pill.classList.remove('instant'); }
    }
    function setMode(next) {
      var opening = !mode;
      mode = next;
      for (var i = 0; i < tabs.length; i++) tabs[i].setAttribute('aria-selected', String(tabs[i].getAttribute('data-mode') === next));
      placePill(!opening);
      aform.classList.toggle('is-login', next === 'entrar');
      goTxt.textContent = next === 'entrar' ? T('Iniciar sesión') : T('Crear cuenta');
      clave.setAttribute('autocomplete', next === 'entrar' ? 'current-password' : 'new-password');
      fold.classList.add('open');
      tell('');
      if (opening) setTimeout(function () { (next === 'entrar' ? correo : nombre).focus({ preventScroll: true }); }, 380);
    }
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].addEventListener('click', function (e) { if (!working) setMode(e.currentTarget.getAttribute('data-mode')); });
    }
    window.addEventListener('resize', function () { placePill(false); });

    see.addEventListener('click', function () {
      var showing = clave.type === 'text';
      clave.type = showing ? 'password' : 'text';
      see.textContent = showing ? T('Ver') : T('Ocultar');
      see.setAttribute('aria-pressed', String(!showing));
    });

    /* ----- the username: small letters only, and whether it is free ----- */
    var USER_RE = /^[a-z0-9](?:[a-z0-9_.]*[a-z0-9])?$/;
    var checkTimer = 0;
    var lastChecked = '';
    function noteSay(text, kind) {
      note.textContent = text;
      note.classList.toggle('bad', kind === 'bad');
      note.classList.toggle('show', !!text);
    }
    // The same names as shared/username.ts: nobody can pass for MAKWIN itself.
    var RESERVED = /^(makwin(art|web|app|oficial|official|soporte|support|ayuda|help|team|equipo|admin)?|admin|administrador|administrator|soporte|support|ayuda|moderador|moderacion|moderator|oficial|official)$/;
    function userProblem(u) {
      if (u.length < 3 || u.length > 24) return T('Entre 3 y 24 caracteres.');
      if (!USER_RE.test(u)) return T('Solo letras, números, puntos y guion bajo. Sin punto al principio ni al final.');
      return '';
    }
    function isTaken(u) {
      if (RESERVED.test(u.replace(/[._]/g, ''))) return Promise.resolve(true);
      return call('GET', '/rest/v1/profiles?select=id&username=eq.' + encodeURIComponent(u) + '&limit=1')
        .then(function (r) { return r.ok && Array.isArray(r.body) && r.body.length > 0; })
        .catch(function () { return false; });
    }
    usuario.addEventListener('input', function () {
      var clean = usuario.value.toLowerCase().replace(/\s+/g, '').replace(/^@+/, '');
      if (clean !== usuario.value) usuario.value = clean;
      clearTimeout(checkTimer);
      if (!clean) { noteSay(''); return; }
      var problem = userProblem(clean);
      if (problem) { checkTimer = setTimeout(function () { noteSay(problem, 'bad'); }, 500); return; }
      checkTimer = setTimeout(function () {
        lastChecked = clean;
        isTaken(clean).then(function (taken) {
          if (usuario.value !== lastChecked) return;
          noteSay(taken ? T('Ese nombre ya está en uso.') : T('{0} está libre.', '@' + clean), taken ? 'bad' : '');
        });
      }, 450);
    });

    /* ----- signed in / signed out ----- */
    function swap(showIn) {
      var from = showIn ? out : inside;
      var to = showIn ? inside : out;
      if (!from.hidden) {
        from.classList.add('acc-leaving');
        setTimeout(function () {
          from.hidden = true;
          from.classList.remove('acc-leaving');
          to.hidden = false;
          to.classList.add('acc-coming');
          void to.offsetWidth;
          to.classList.remove('acc-coming');
          if (!showIn) placePill(false);
        }, 260);
      } else {
        to.hidden = false;
      }
    }
    function showSignedIn(user, animate) {
      var meta = (user && user.user_metadata) || {};
      function paint(name, username, picture) {
        hello.replaceChildren();
        hello.appendChild(document.createTextNode(T('Has iniciado sesión como ')));
        var b = document.createElement('strong');
        b.textContent = username ? '@' + username : (name || (user && user.email) || T('tu cuenta'));
        hello.appendChild(b);
        avatar.replaceChildren();
        if (picture && /^https:\/\//.test(picture)) {
          var img = document.createElement('img');
          img.src = picture;
          img.alt = '';
          img.referrerPolicy = 'no-referrer';
          avatar.appendChild(img);
        } else {
          avatar.textContent = String(name || username || 'M').charAt(0).toUpperCase();
        }
      }
      paint(meta.display_name || meta.full_name, /^user_[0-9a-f]{32}$/.test(meta.username || '') ? '' : meta.username, meta.avatar_url);
      // The profile has the final word (name changed later, Google accounts, a new photo).
      if (user && user.id) {
        call('GET', '/rest/v1/profiles?select=username,display_name,avatar_url&id=eq.' + encodeURIComponent(user.id) + '&limit=1')
          .then(function (r) {
            var p = r.ok && Array.isArray(r.body) ? r.body[0] : null;
            if (p) paint(p.display_name, /^user_[0-9a-f]{32}$/.test(p.username || '') ? '' : p.username, p.avatar_url);
          })
          .catch(function () { /* the name from the account is enough */ });
      }
      if (animate) swap(true);
      else { out.hidden = true; inside.hidden = false; }
      checkAccess();
    }

    leave.addEventListener('click', function () {
      var s = readSession();
      try { localStorage.removeItem(STORE); } catch (e) { /* nothing kept */ }
      if (s) call('POST', '/auth/v1/logout?scope=local', null, s.access_token).catch(function () {});
      mode = null;
      for (var i = 0; i < tabs.length; i++) tabs[i].setAttribute('aria-selected', 'false');
      pill.classList.remove('on');
      fold.classList.remove('open');
      aform.reset();
      noteSay('');
      tell('');
      if (signedHint) signedHint.textContent = signedHintText;
      showEnter(false);
      swap(false);
    });

    /* ----- Continue with Google (v1.1.43), the same two ways as on the site ----- */
    // Where Google allows it, Google's own button sits almost invisible on ours and its window
    // names makwin.art; it hands back a signed token and the accounts service opens the session.
    // Anywhere else (or if that fails) the tap goes to Google through the accounts service and
    // comes back here with the session in the address.
    var GOOGLE_CLIENT_ID = '552878038782-a0m21tsttlmk5uu021lco8i3kvkov692.apps.googleusercontent.com';
    var GOOGLE_ORIGINS = ['https://www.makwin.art', 'https://makwin.art', 'https://makwin.vercel.app', 'http://localhost:3010'];
    var gbox = acc.querySelector('.acc-google');
    var gbtn = acc.querySelector('.acc-google-btn');
    var gover = acc.querySelector('.acc-google-over');
    var GOOGLE_BACK = 'makwin-espera-google';

    // The little browser inside TikTok, Instagram… Google refuses to sign anyone in from there, so the
    // first tap says what does work instead of leading to Google's error page. The same list as
    // client/lib/in-app-browser.ts.
    var APPS = [[/musical_ly|BytedanceWebview|trill_|TikTok/i, 'TikTok'], [/Instagram/i, 'Instagram'], [/FBAN|FBAV|FB_IAB|Messenger/i, 'Facebook'], [/Barcelona/, 'Threads'], [/Snapchat/i, 'Snapchat'], [/Pinterest/i, 'Pinterest'], [/LinkedInApp/i, 'LinkedIn'], [/Twitter/i, 'X'], [/; wv\)/, 'esta aplicación']];
    var insideApp = '';
    for (var ap = 0; ap < APPS.length && !insideApp; ap++) if (APPS[ap][0].test(navigator.userAgent)) insideApp = APPS[ap][1];
    var toldGoogle = false;

    function googleRedirect() {
      if (working) return;
      working = true;
      gbox.classList.add('busy');
      tell(T('Abriendo Google…'));
      try { sessionStorage.setItem(GOOGLE_BACK, '1'); } catch (e) { /* private mode: still works */ }
      // The same return address the site uses, already allowed by the accounts service.
      var back = location.origin + '/galeria?makwin_oauth=google';
      location.href = SB_URL + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back);
    }
    gbtn.addEventListener('click', function () {
      if (gbox.classList.contains('ready')) return;
      if (insideApp && !toldGoogle) {
        toldGoogle = true;
        tell(T('Google no deja entrar desde {0}. Usa tu correo aquí mismo, o abre esta página en tu navegador (menú ··· y «Abrir en el navegador»).', insideApp));
        return;
      }
      googleRedirect();
    });

    function hex(bytes) {
      return Array.prototype.map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }
    function makeNonce() {
      var raw = hex(crypto.getRandomValues(new Uint8Array(24)));
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)).then(function (d) {
        return { raw: raw, hashed: hex(new Uint8Array(d)) };
      });
    }
    function loadGoogle() {
      if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve(window.google);
      return new Promise(function (resolve, reject) {
        var sc = document.createElement('script');
        sc.src = 'https://accounts.google.com/gsi/client';
        sc.async = true;
        sc.onload = function () { window.google && window.google.accounts && window.google.accounts.id ? resolve(window.google) : reject(new Error('no google')); };
        sc.onerror = function () { reject(new Error('no google')); };
        document.head.appendChild(sc);
      });
    }
    function googleToken(token, nonce) {
      if (working) return;
      working = true;
      gbox.classList.add('busy');
      tell(T('Entrando con Google…'));
      call('POST', '/auth/v1/token?grant_type=id_token', { provider: 'google', id_token: token, nonce: nonce })
        .then(function (r) {
          if (!r.ok || !r.body.access_token || !saveSession(r.body)) throw new Error('refused');
          if (counted) track('google-espera');
          tell('');
          showSignedIn(r.body.user, true);
          working = false;
          gbox.classList.remove('busy');
        })
        // Never leave anyone stuck: take the other road.
        .catch(function () { working = false; googleRedirect(); });
    }
    function mountGoogle() {
      if (insideApp || GOOGLE_ORIGINS.indexOf(location.origin) === -1 || !window.crypto || !crypto.subtle) return;
      Promise.all([loadGoogle(), makeNonce()]).then(function (got) {
        var g = got[0];
        var nonce = got[1];
        g.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: nonce.hashed,
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
          itp_support: true,
          use_fedcm_for_button: false,
          callback: function (res) { if (res && res.credential) googleToken(res.credential, nonce.raw); },
        });
        gover.replaceChildren();
        // Google's widest; the box clips it, so every part of ours is Google's tap.
        g.accounts.id.renderButton(gover, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', width: 400, locale: lengua });
        gbox.classList.add('ready');
        gbtn.setAttribute('tabindex', '-1');
        gbtn.setAttribute('aria-hidden', 'true');
      }).catch(function () { /* our button takes the redirect */ });
    }
    mountGoogle();

    /* ----- sending the form ----- */
    function signIn(email, password) {
      return captcha().then(function (token) {
        return call('POST', '/auth/v1/token?grant_type=password', { email: email, password: password, gotrue_meta_security: { captcha_token: token } });
      }).then(function (r) {
        if (!r.ok || !r.body.access_token) { fail(errorText(r.body), clave); return; }
        if (!saveSession(r.body)) { fail(T('Tu navegador no deja guardar la sesión (¿modo privado?).')); return; }
        if (counted) track('inicio-sesion-espera');
        tell('');
        showSignedIn(r.body.user, true);
      });
    }

    function signUp(name, username, email, password) {
      return isTaken(username).then(function (taken) {
        if (taken) { noteSay(T('Ese nombre ya está en uso.'), 'bad'); fail(T('Ese nombre de usuario ya está en uso.'), usuario); return; }
        return captcha().then(function (token) {
          return call('POST', '/auth/v1/signup?redirect_to=' + encodeURIComponent(location.origin + '/login'), {
            email: email,
            password: password,
            data: { username: username, display_name: name, language_preference: lengua === 'es' ? 'es' : 'en', avatar_url: DEFAULT_AVATAR },
            gotrue_meta_security: { captcha_token: token },
          });
        }).then(function (r) {
          if (!r.ok) { fail(errorText(r.body)); return; }
          var card = null;
          try { card = sessionStorage.getItem('makwin-tarjeta'); } catch (e) { card = null; }
          // An email that already has an account comes back with no ways to sign in.
          var user = r.body.user || r.body;
          if (!r.body.access_token && user && Array.isArray(user.identities) && user.identities.length === 0) {
            setMode('entrar');
            fail(T('Este correo ya tiene una cuenta. Inicia sesión.'), clave);
            return;
          }
          if (counted) track('registro', card ? { metodo: 'email-espera', tarjeta: card } : { metodo: 'email-espera' });
          if (r.body.access_token && saveSession(r.body)) { showSignedIn(r.body.user, true); return; }
          fold.classList.remove('open');
          for (var i = 0; i < tabs.length; i++) tabs[i].setAttribute('aria-selected', 'false');
          pill.classList.remove('on');
          mode = null;
          aform.reset();
          noteSay('');
          tell(T('Te hemos enviado un correo a {0}. Abre el enlace para confirmar tu cuenta y quedará la sesión iniciada aquí.', email), 'good');
        });
      });
    }

    aform.addEventListener('submit', function (e) {
      e.preventDefault();
      if (working || !mode) return;
      var email = (correo.value || '').trim();
      var password = clave.value || '';
      var job;
      if (mode === 'registro') {
        var name = (nombre.value || '').replace(/\s+/g, ' ').trim();
        var username = (usuario.value || '').trim().toLowerCase();
        if (!name) return fail(T('Escribe tu nombre.'), nombre);
        var problem = userProblem(username);
        if (problem) return fail(username ? problem : T('Elige un nombre de usuario.'), usuario);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(T('Revisa la dirección de correo.'), correo);
        if (password.length < 8) return fail(T('La contraseña debe tener al menos 8 caracteres.'), clave);
        if (/\s/.test(password)) return fail(T('La contraseña no puede tener espacios.'), clave);
        tell(T('Creando tu cuenta…'));
        job = signUp(name, username, email, password);
      } else {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(T('Revisa la dirección de correo.'), correo);
        if (!password) return fail(T('Escribe la contraseña de tu cuenta.'), clave);
        tell(T('Entrando…'));
        job = signIn(email, password);
      }
      working = true;
      go.disabled = true;
      job.catch(function () { fail(T('No hay conexión. Prueba otra vez.')); })
        .then(function () { working = false; go.disabled = false; });
    });

    /* ----- coming back from the confirmation email (…/login#access_token=…) or from Google ----- */
    function fromEmail() {
      var hash = location.hash.replace(/^#/, '');
      var search = new URLSearchParams(location.search);
      var google = search.get('makwin_oauth') === 'google';
      try { google = google || sessionStorage.getItem(GOOGLE_BACK) === '1'; sessionStorage.removeItem(GOOGLE_BACK); } catch (e) { /* private mode */ }
      var tidy = function () {
        search.delete('makwin_oauth');
        // Google's errors come back in the query; the session comes back after the #.
        search.delete('error'); search.delete('error_code'); search.delete('error_description');
        var rest = search.toString();
        try { history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '')); } catch (e) { /* keep it */ }
      };
      var q = new URLSearchParams(hash);
      // A copy: tidying the address must not wipe what is read from it.
      if (google && !q.get('access_token') && !q.get('error') && search.get('error')) q = new URLSearchParams(search.toString());
      if (!hash && !(google && q.get('error'))) {
        if (google) tidy();
        return false;
      }
      if (q.get('error') || q.get('error_code')) {
        tidy();
        if (google) {
          var cancelled = /access_denied/i.test(q.get('error') || '');
          tell(cancelled ? T('Has cancelado el inicio con Google.') : T('No hemos podido entrar con Google. Prueba otra vez.'), cancelled ? '' : 'bad');
          return false;
        }
        var expired = /expired|otp/i.test((q.get('error_code') || '') + ' ' + (q.get('error_description') || ''));
        tell(expired ? T('Ese enlace ya no vale. Inicia sesión, o crea la cuenta otra vez si no llegaste a confirmarla.') : T('No hemos podido confirmar la cuenta con ese enlace.'), 'bad');
        return false;
      }
      // A new-password link is left for the site itself, once inside.
      if (!q.get('access_token') || !q.get('refresh_token') || q.get('type') === 'recovery') return false;
      var b = {
        access_token: q.get('access_token'),
        refresh_token: q.get('refresh_token'),
        expires_in: q.get('expires_in'),
        expires_at: q.get('expires_at'),
        token_type: q.get('token_type'),
      };
      tidy();
      tell(google ? T('Entrando con Google…') : T('Confirmando tu cuenta…'));
      call('GET', '/auth/v1/user', null, b.access_token).then(function (r) {
        if (!r.ok || !r.body || !r.body.id || !saveSession(b, r.body)) {
          tell(google ? T('No hemos podido entrar con Google. Prueba otra vez.') : T('No hemos podido confirmar la cuenta. Inicia sesión.'), 'bad');
          return;
        }
        if (google && counted) track('google-espera');
        tell(google ? '' : T('Cuenta confirmada. Ya está la sesión iniciada.'), 'good');
        showSignedIn(r.body, true);
      }).catch(function () { tell(T('No hay conexión. Inicia sesión cuando puedas.'), 'bad'); });
      return true;
    }

    var confirming = fromEmail();
    var kept = readSession();
    if (kept && !confirming) showSignedIn(kept.user, false);
    acc.hidden = false;
  }
})();
