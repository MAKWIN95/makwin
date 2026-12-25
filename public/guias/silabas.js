// Counts the syllables of a Spanish verse the way it is taught: words cut into syllables, vowels
// that meet between two words joined (sinalefa), and one more or one less for the last word.
(function (root) {
  'use strict';
  var VOCAL = 'aeiouáéíóúüàèòïy', FUERTE = 'aeoáéóàèò', DEBIL = 'iuüïy', TILDE = 'áéíóúàèò';
  var JUNTAS = /^(?:[bcfgp][lr]|[dt]r|ch|ll|rr|tl)$/;
  var es = function (set, c) { return c !== undefined && c !== '' && set.indexOf(c) > -1; };

  /** Marks what sounds as a vowel: not the u of «que» and «guerra», not a y before a vowel. */
  function vocales(p) {
    return p.split('').map(function (c, i) {
      if (!es(VOCAL, c)) return false;
      if (c === 'y') return i === p.length - 1;
      if (c === 'u' && (p[i - 1] === 'q' || (p[i - 1] === 'g' && es('eiéí', p[i + 1])))) return false;
      return true;
    });
  }
  /** Two vowels in a row that belong to different syllables: po-e-ta, dí-a, le-er. */
  function hiato(a, b) {
    if (es(FUERTE, a) && es(FUERTE, b)) return true;
    if ((es('íú', a) && es(FUERTE, b)) || (es(FUERTE, a) && es('íú', b))) return true;
    return a === b;
  }

  function silabasDe(palabra) {
    var p = palabra.toLowerCase(), v = vocales(p), nucleos = [];
    for (var i = 0; i < p.length; i++) {
      if (!v[i]) continue;
      var ultimo = nucleos[nucleos.length - 1];
      // An h in between is not heard: «prohi-bir», but «a-ho-ra».
      var seguida = ultimo && (ultimo.fin === i - 1 || (ultimo.fin === i - 2 && p[i - 1] === 'h' && p[i - 2] !== 'c'));
      if (seguida && !hiato(p[ultimo.fin], p[i])) ultimo.fin = i;
      else nucleos.push({ ini: i, fin: i });
    }
    if (nucleos.length < 2) return [palabra];
    var cortes = [0];
    for (var n = 1; n < nucleos.length; n++) {
      var desde = nucleos[n - 1].fin + 1, hasta = nucleos[n].ini, medio = p.slice(desde, hasta);
      // The silent u goes with its consonant.
      var k = medio.length, muda = /[qg]u$/.test(medio) ? 1 : 0, cons = k - muda;
      if (cons <= 1) cortes.push(desde);
      else cortes.push(hasta - muda - (JUNTAS.test(medio.slice(cons - 2, cons)) ? 2 : 1));
    }
    return cortes.map(function (c, x) { return palabra.slice(c, cortes[x + 1]); });
  }

  /** 0: the last syllable is the strong one; 1: the one before; 2: two before. */
  function acento(silabas) {
    for (var i = 0; i < silabas.length; i++) if (silabas[i].toLowerCase().split('').some(function (c) { return es(TILDE, c); })) return Math.min(2, silabas.length - 1 - i);
    if (silabas.length === 1) return 0;
    return /[aeiouns]$/i.test(silabas[silabas.length - 1]) ? 1 : 0;
  }

  function verso(linea, separadas) {
    var palabras = linea.match(/[\p{L}]+/gu) || [], trozos = [], uniones = [];
    palabras.forEach(function (palabra, w) {
      var sil = silabasDe(palabra), p = palabra.toLowerCase(), antes = (palabras[w - 1] || '').toLowerCase();
      // «soy el», «hoy es»: a word that ends sliding does not melt into the next one.
      var acaba = es(VOCAL, antes[antes.length - 1]) && !/[aeou]y$/.test(antes), empieza = /^(?:h?[aeiouáéíóúü]|y$)/.test(p) && !/^h?[iu][eaoéáó]/.test(p);
      var siguiente = (palabras[w + 1] || '').toLowerCase();
      // «cielo y agua»: that y sounds with what follows, not with what comes before.
      if (p === 'y' && /^h?[aeiouáéíóú]/.test(siguiente)) empieza = false;
      if (w && acaba && empieza) {
        var id = uniones.length, junta = (separadas || []).indexOf(id) < 0;
        uniones.push({ id: id, junta: junta });
        if (junta) {
          trozos[trozos.length - 1].partes.push({ une: id }, { t: sil[0] });
          sil = sil.slice(1);
        } else if (sil.length) { trozos.push({ partes: [{ une: id, rota: true }, { t: sil[0] }], palabra: true }); sil = sil.slice(1); }
        sil.forEach(function (t) { trozos.push({ partes: [{ t: t }] }); });
      } else sil.forEach(function (t, i) { trozos.push({ partes: [{ t: t }], palabra: i === 0 }); });
    });
    if (!palabras.length) return null;
    var ultima = acento(silabasDe(palabras[palabras.length - 1])), ajuste = ultima === 0 ? 1 : ultima === 2 ? -1 : 0;
    return { trozos: trozos, sonidos: trozos.length, ajuste: ajuste, total: trozos.length + ajuste };
  }

  root.makwinSilabas = { silabasDe: silabasDe, acento: acento, verso: verso };
})(typeof window === 'undefined' ? globalThis : window);
