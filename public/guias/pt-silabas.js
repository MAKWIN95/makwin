// Counts the poetic syllables of a verse in Portuguese as it is taught there: vowels that meet
// between two words are said together, and the count stops at the last strong syllable.
(function (root) {
  'use strict';
  var es = function (set, c) { return !!c && set.indexOf(c) > -1; };
  var VOGAL = 'aeiouáéíóúâêôàãõü', TOM = 'áéíóúâêô', FORTE = 'aeoáéóâêôãõà';

  /** Where the syllables of a word start and what each one holds. */
  function silabasDe(palavra) {
    var p = palavra.toLowerCase(), n = [], i;
    // «ao» and «aos» are said in one go.
    if (p === 'ao' || p === 'aos') return [palavra];
    var muda = function (k) { return es('uü', p[k]) && (p[k - 1] === 'q' || p[k - 1] === 'g') && es(VOGAL, p[k + 1]); };
    var temTom = p.split('').some(function (c) { return es(TOM, c); });
    for (i = 0; i < p.length; i++) {
      if (!es(VOGAL, p[i]) || muda(i)) continue;
      var u = n[n.length - 1];
      if (u && u.fim === i - 1 && !u.cheio) {
        var a = p[u.fim], b = p[i], c = p[i + 1], d = p[i + 2];
        // «ra-iz», «ru-im», «ca-ir», «ra-i-nha»: a closed i or u stands alone.
        var fecha = es('mnlrz', c) && (!d || !es(VOGAL, d)) && !(c === 'n' && d === 's' && !p[i + 3]);
        var nasal = (a === 'ã' && es('eo', b)) || (a === 'õ' && b === 'e');
        var cai = (es('iu', b) && a !== b && (es(FORTE, a) || es('iu', a)) && !fecha);
        // «gló-ria», «á-gua», «má-goa»: at the end of a word already stressed before.
        var sobe = temTom && !es(TOM, a) && es('iueo', a) && es('aeo', b) && a !== b && /^s?$/.test(p.slice(i + 1)) && p.slice(0, u.ini).split('').some(function (x) { return es(TOM, x); });
        if (nasal || cai || sobe) { u.fim = i; u.cheio = true; u.cai = cai; continue; }
      }
      n.push({ ini: i, fim: i });
    }
    if (n.length < 2) return [palavra];
    var cortes = [0];
    for (i = 1; i < n.length; i++) {
      var de = n[i - 1].fim + 1, ate = n[i].ini, meio = p.slice(de, ate), calada = /[qg][uü]$/.test(meio) ? 1 : 0, cons = meio.length - calada;
      if (cons <= 1) cortes.push(de);
      else cortes.push(ate - calada - (/^(?:[bcdfgptv][lr]|[cln]h)$/.test(meio.slice(cons - 2, cons)) ? 2 : 1));
    }
    return cortes.map(function (c, x) { return palavra.slice(c, cortes[x + 1]); });
  }

  /** How many syllables come after the strong one: 0 «amor», 1 «vida», 2 «lágrima». */
  function depois(silabas) {
    var ultima = silabas.length - 1, tem = function (set) { for (var i = ultima; i >= 0; i--) if (silabas[i].toLowerCase().split('').some(function (c) { return es(set, c); })) return ultima - i; return -1; };
    var t = tem(TOM);
    if (t < 0) t = tem('ãõ');
    if (t >= 0) return Math.min(t, 2);
    if (!ultima) return 0;
    return /(?:[iu]s?|[iu]ns?|[iu]m|[lrzx])$/i.test(silabas[ultima]) ? 0 : 1;
  }

  // «meu amor», «dói e»: a word that ends sliding does not melt into the next one. Nor does «é».
  function cola(antes, p) {
    if (!antes || !/^h?[aeiouáéíóúâêôàãõ]/.test(p)) return false;
    // «já a», «será amor»: the same vowel twice is one.
    if (/á$/.test(antes) && /^h?a/.test(p)) return true;
    return /[aeiouà]$/.test(antes) && !/(?:[aeoáéóâêôãõ][iu]|[iu][iu]|ã[eo]|õe|^ao)$/.test(antes);
  }

  /** «d'alma» is one word: cut without the apostrophe, shown with it. */
  function corta(palavra) {
    var onde = palavra.search(/['’]/);
    if (onde < 0) return silabasDe(palavra);
    if (/^co['’][oa]s?$/i.test(palavra)) return [palavra];
    var sil = silabasDe(palavra.replace(/['’]/g, ''));
    sil[0] = sil[0].slice(0, onde) + palavra[onde] + sil[0].slice(onde);
    return sil;
  }
  var ATONO = /^(?:me|te|se|lhes?|[nv]os|[ln]?[oa]s?)$/;

  function verso(linha, separadas) {
    var achadas = linha.match(/[\p{L}]+(?:['’](?=\p{L})[\p{L}]+)*-?/gu) || [], pedacos = [], unioes = 0;
    if (!achadas.length) return null;
    var palavras = achadas.map(function (p) { return p.replace(/-$/, ''); });
    palavras.forEach(function (palavra, w) {
      var sil = corta(palavra);
      if (w && cola((palavras[w - 1] || '').toLowerCase(), palavra.toLowerCase())) {
        // Measured on the 8.800 lines of «Os Lusíadas»: melting also three in a row gets more of them right.
        var id = unioes++;
        if ((separadas || []).indexOf(id) < 0) { pedacos[pedacos.length - 1].partes.push({ une: id }, { t: sil[0] }); sil = sil.slice(1); }
        else { pedacos.push({ partes: [{ une: id, rota: true }, { t: sil[0] }], palavra: true }); sil = sil.slice(1); }
        sil.forEach(function (t) { pedacos.push({ partes: [{ t: t }] }); });
      } else sil.forEach(function (t, i) { pedacos.push({ partes: [{ t: t }], palavra: i === 0 }); });
    });
    // «dizer-se»: the pronoun after the hyphen has no strength of its own.
    var ultima = palavras.length - 1, sobram = 0;
    while (ultima > 0 && /-$/.test(achadas[ultima - 1]) && ATONO.test(palavras[ultima].toLowerCase())) { ultima--; sobram++; }
    sobram += depois(corta(palavras[ultima]));
    return { pedacos: pedacos, sobram: sobram, total: pedacos.length - sobram };
  }

  root.makwinSilabasPt = { silabasDe: silabasDe, depois: depois, verso: verso };
  if (typeof document === 'undefined') return;

  var u = root.makwinUtil, caixa = document.querySelector('[data-util="pt-silabas"]');
  if (!caixa) return;
  var campo = u.$('s-texto'), lista = u.$('s-versos'), abertas = {};
  var NOMES = { 1: 'monossílabo', 2: 'dissílabo', 3: 'trissílabo', 4: 'tetrassílabo', 5: 'redondilha menor', 6: 'hexassílabo', 7: 'redondilha maior', 8: 'octossílabo', 9: 'eneassílabo', 10: 'decassílabo', 11: 'hendecassílabo', 12: 'alexandrino' };
  function pinta() {
    var meu = !!campo.value.trim(), contas = [];
    lista.replaceChildren();
    lista.classList.toggle('ejemplo', !meu);
    (meu ? campo.value : campo.placeholder).split('\n').forEach(function (linha) {
      var v = verso(linha, abertas[linha]);
      if (!v) return;
      contas.push(v.total);
      var fila = u.texto('div', undefined, 'verso'), p = document.createElement('p'), lado = document.createElement('div');
      v.pedacos.forEach(function (ped, i) {
        var onde = p;
        if (i) p.appendChild(document.createTextNode(ped.palavra ? '  ' : '·'));
        if (i >= v.pedacos.length - v.sobram) { onde = u.texto('span', undefined, 'sobra'); p.appendChild(onde); }
        ped.partes.forEach(function (parte) {
          if (parte.t) { onde.appendChild(document.createTextNode(parte.t)); return; }
          var liga = u.texto('button', parte.rota ? '|' : '‿', 'union');
          liga.type = 'button';
          liga.setAttribute('aria-label', parte.rota ? 'Juntar de novo' : 'Separar estas duas vogais');
          liga.addEventListener('click', function () {
            var ja = abertas[linha] || [];
            abertas[linha] = parte.rota ? ja.filter(function (x) { return x !== parte.une; }) : ja.concat(parte.une);
            pinta();
          });
          onde.appendChild(liga);
        });
      });
      fila.appendChild(u.texto('strong', String(v.total)));
      lado.appendChild(p);
      lado.appendChild(u.texto('span', NOMES[v.total] || ''));
      fila.appendChild(lado);
      lista.appendChild(fila);
    });
    var iguais = contas.length > 1 && contas.every(function (n) { return n === contas[0]; });
    u.$('s-resumen').textContent = (contas.length > 1 ? (iguais ? 'Todos os versos têm ' + contas[0] + ' sílabas. ' : 'Os versos têm tamanhos diferentes: ' + contas.join(', ') + '. ') : '') + 'O que está apagado vem depois da última sílaba forte e não conta. Você lê de outro jeito? Toque no arco ‿ para separar.';
  }
  campo.addEventListener('input', function () {
    campo.style.height = 'auto';
    campo.style.height = campo.scrollHeight + 2 + 'px';
    pinta(); u.cuenta('pt-silabas');
  });
  pinta();
})(typeof window === 'undefined' ? globalThis : window);
