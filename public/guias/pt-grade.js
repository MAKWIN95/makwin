// A grid over a photo, with its letters and numbers, and how big to draw the squares on paper. In
// Portuguese. The photo is opened here and goes nowhere.
(function (root) {
  'use strict';
  /** The drawing that fits whole on the paper with the shape of the photo, and its squares. */
  function grade(d) {
    var forma = d.w / d.h, largura = Math.min(d.papelL, d.papelA * forma), lado = largura / d.colunas;
    return { largura: largura, altura: largura / forma, lado: lado, linhas: Math.ceil(d.h / (d.w / d.colunas) - 0.01) };
  }
  /** A, B… Z, AA, AB… */
  function letra(n) { return (n >= 26 ? String.fromCharCode(64 + Math.floor(n / 26)) : '') + String.fromCharCode(65 + n % 26); }
  root.makwinGrade = { grade: grade, letra: letra };
  if (typeof document === 'undefined') return;

  var u = root.makwinUtil, $ = u.$, caixa = document.querySelector('[data-util="pt-grade"]');
  if (!caixa) return;
  var tela = $('g-tela'), c = tela.getContext('2d'), foto = null, cor, papel;
  var noApp = /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance|Snapchat|Twitter/i.test(navigator.userAgent);
  function pinta() {
    if (!foto) return;
    var n = Math.max(1, Math.min(40, Math.round(u.campo('g-colunas')) || 1)), lado = tela.width / n, x, y, i;
    c.drawImage(foto, 0, 0, tela.width, tela.height);
    c.strokeStyle = cor(); c.lineWidth = Math.max(1.5, tela.width / 500);
    c.beginPath();
    for (x = 1; x < n; x++) { c.moveTo(x * lado, 0); c.lineTo(x * lado, tela.height); }
    for (y = lado; y < tela.height - 1; y += lado) { c.moveTo(0, y); c.lineTo(tela.width, y); }
    c.stroke();
    var corpo = Math.max(tela.width / 60, Math.min(lado / 4, tela.width / 32)), marca = function (t, px, py) { c.strokeText(t, px, py); c.fillText(t, px, py); };
    c.font = '700 ' + corpo + 'px Inter, sans-serif'; c.fillStyle = cor(); c.textBaseline = 'top'; c.lineJoin = 'round';
    c.strokeStyle = cor() === '#ffffff' ? '#111111' : '#ffffff'; c.lineWidth = corpo / 5;
    for (i = 0; i < n; i++) marca(i ? letra(i) : 'A1', i * lado + corpo * 0.35, corpo * 0.25);
    for (i = 1; i * lado < tela.height - 1; i++) marca(String(i + 1), corpo * 0.35, i * lado + corpo * 0.25);
    var p = papel().split('x').map(Number), deitado = tela.width > tela.height;
    var g = grade({ w: tela.width, h: tela.height, colunas: n, papelL: deitado ? p[1] : p[0], papelA: deitado ? p[0] : p[1] });
    $('g-como').textContent = 'No papel, faça quadrados de ' + u.numero(g.lado) + ' cm: ' + n + ' na largura e ' + g.linhas + ' na altura. O desenho vai ter ' + u.numero(g.largura) + ' × ' + u.numero(g.altura) + ' cm.';
  }
  cor = u.elige($('g-cor'), pinta);
  papel = u.elige($('g-papel'), pinta);
  $('g-foto').addEventListener('change', function () {
    var campo = this, file = campo.files && campo.files[0];
    if (!file) return;
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
      tela.width = Math.round(img.naturalWidth * k); tela.height = Math.round(img.naturalHeight * k);
      foto = img; caixa.classList.add('con-foto'); pinta(); u.rotulo(campo, 'Trocar foto'); u.cuenta('pt-grade');
    };
    img.onerror = function () { URL.revokeObjectURL(url); campo.value = ''; campo.setCustomValidity('Não dá para abrir essa imagem. Tente com uma JPG ou PNG.'); campo.reportValidity(); campo.setCustomValidity(''); };
    img.src = url;
  });
  caixa.querySelector('form').addEventListener('input', pinta);
  $('g-salvar').addEventListener('click', function () {
    u.cuenta('pt-grade-salvar');
    if (noApp) $('g-aviso').hidden = false;
    tela.toBlob(function (blob) {
      var file = new File([blob], 'foto-com-grade.jpg', { type: 'image/jpeg' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, 'image/jpeg', 0.92);
  });
})(typeof window === 'undefined' ? globalThis : window);
