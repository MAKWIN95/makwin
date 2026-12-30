// MAKWIN's own visit counter: no cookies for visitors, nothing about who visits. It sends the page (never what
// follows ? or #), the site someone came from, and how long the page was in view.
// Other scripts count an action with: (window.makwinCola = window.makwinCola || []).push([name, data])
(function () {
  'use strict';
  if (window.makwinCola && window.makwinCola.lista) return;
  var HOSTS = ['www.makwin.art', 'makwin.art', 'makwin.vercel.app'];
  var NO = 'makwin-no-contar';
  // /?nocontar=1 leaves this browser out of the statistics (the team's own); /?nocontar=0 brings it back.
  try {
    var u = new URL(location.href), n = u.searchParams.get('nocontar');
    if (n !== null) {
      [NO, 'umami.disabled'].forEach(function (k) { if (n === '1') localStorage.setItem(k, '1'); else localStorage.removeItem(k); });
      if (n !== '1') localStorage.setItem(NO, '0');
      u.searchParams.delete('nocontar');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      alert(n === '1' ? 'Hecho: este navegador ya no cuenta en las estadísticas.' : 'Hecho: este navegador vuelve a contar.');
    }
  } catch (e) { /* private mode */ }
  var fuera = HOSTS.indexOf(location.hostname) === -1 || navigator.webdriver;
  // NO is '1' (out) or '0' (count me, whoever I am). For a few hours on 30 Dec 2026 it was a date: that is out too.
  // Whoever has managed the site from this browser is the team as well.
  function marca() { try { localStorage.setItem(NO, '1'); localStorage.setItem('umami.disabled', '1'); } catch (e) { /* private mode */ } }
  var pide = null;
  try {
    var m = localStorage.getItem(NO);
    if (Number(m) > 0 || (localStorage.getItem('makwin:admin-hint') && m !== '0')) { marca(); pide = 1; } else if (n === '0') pide = 0;
  } catch (e) { /* private mode: it counts */ }
  // The server keeps the mark too (and renews it), for when the browser forgets this one.
  if (pide !== null && !fuera) fetch('/__v', { method: 'POST', body: JSON.stringify({ nocontar: pide }), keepalive: true }).catch(function () {});
  fuera = fuera || pide === 1;

  function escuchada(res) { if (res.headers.get('X-No-Contar') === '1' && pide !== 0) { fuera = true; marca(); } }

  function manda(o, escucha) {
    if (fuera) return;
    try {
      o.p = o.p || location.pathname;
      var t = JSON.stringify(o);
      if (escucha) fetch('/__v', { method: 'POST', body: t, keepalive: true }).then(escuchada).catch(function () {});
      else if (!(navigator.sendBeacon && navigator.sendBeacon('/__v', t))) fetch('/__v', { method: 'POST', body: t, keepalive: true }).catch(function () {});
    } catch (e) { /* never break the page */ }
  }

  var pagina = null, visto = 0, desde = 0;
  function suma() { if (desde) { visto += Date.now() - desde; desde = 0; } }
  function tiempo() {
    suma();
    var s = Math.round(visto / 1000);
    if (pagina && s >= 2) { manda({ p: pagina, s: s }); visto = 0; }
  }
  function abre() {
    if (location.pathname === pagina) return;
    var antes = pagina;
    if (antes) tiempo();
    pagina = location.pathname;
    visto = 0;
    desde = document.hidden ? 0 : Date.now();
    manda(antes ? {} : { r: document.referrer }, !antes);
  }
  // The site changes page without loading again.
  ['pushState', 'replaceState'].forEach(function (k) {
    var f = history[k];
    history[k] = function () { var r = f.apply(this, arguments); setTimeout(abre, 0); return r; };
  });
  addEventListener('popstate', function () { setTimeout(abre, 0); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) tiempo(); else desde = Date.now(); });
  addEventListener('pagehide', tiempo);

  function accion(par) { if (par && par[0]) manda({ e: par[0], d: par[1] }); }
  var cola = window.makwinCola || [];
  window.makwinCola = { lista: true, push: accion };
  abre();
  [].forEach.call(cola, accion);
})();
