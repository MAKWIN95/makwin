// What to charge for a painting, and from it a price for every other size. In Portuguese.
(function (root) {
  'use strict';
  var TELAS = [[20, 30], [30, 40], [40, 50], [50, 70], [60, 80], [70, 100]];
  /** By adding height and width, twice the canvas costs twice as much and not four times. */
  function preco(d) {
    var custo = d.horas * d.hora + d.material, cheio = custo / (1 - Math.min(d.comissao, 95) / 100), taxa = d.altura + d.largura ? cheio / (d.altura + d.largura) : 0;
    return { custo: custo, cheio: cheio, taxa: taxa, telas: TELAS.map(function (t) { return { nome: t[0] + ' × ' + t[1] + ' cm', preco: taxa * (t[0] + t[1]) }; }) };
  }
  root.makwinPreco = { preco: preco };
  if (typeof document === 'undefined') return;

  var u = root.makwinUtil, $ = u.$, caixa = document.querySelector('[data-util="pt-preco"]');
  if (!caixa) return;
  var dinheiro;
  function dados() { return preco({ altura: u.campo('q-altura'), largura: u.campo('q-largura'), horas: u.campo('q-horas'), hora: u.campo('q-hora'), material: u.campo('q-material'), comissao: u.campo('q-comissao') }); }
  function pinta() {
    var p = dados(), diz = [], com = Math.min(u.campo('q-comissao'), 95), final = u.redondo(p.cheio);
    u.rueda('q-preco', final, dinheiro);
    if (!p.custo) diz.push('Coloque suas horas e o material.');
    else {
      diz.push('Seu trabalho e o material somam ' + dinheiro(p.custo) + ': abaixo disso você paga para vender.');
      if (com) diz.push('Quem vende fica com ' + dinheiro(final * com / 100) + ' e você recebe ' + dinheiro(final * (1 - com / 100)) + '.');
    }
    $('q-conselho').textContent = diz.join(' ');
    $('q-telas').replaceChildren.apply($('q-telas'), p.telas.map(function (t) {
      var li = document.createElement('li');
      li.appendChild(u.texto('span', t.nome));
      li.appendChild(u.texto('strong', p.taxa ? dinheiro(u.redondo(t.preco)) : '–'));
      return li;
    }));
  }
  dinheiro = u.moneda($('q-moeda'), pinta);
  caixa.querySelector('form').addEventListener('input', function () { pinta(); u.cuenta('pt-preco'); });
  $('q-copiar').addEventListener('click', function () {
    u.cuenta('pt-preco-copiar');
    u.copia(this, ['Preços dos meus quadros', ''].concat(dados().telas.map(function (t) { return t.nome + ': ' + dinheiro(u.redondo(t.preco)).replace(/\u00a0/g, ' '); }), ['', 'Metade para começar e metade na entrega. Moldura e frete à parte.']).join('\n'), 'Copiada', 'Não deu para copiar');
  });
  pinta();
})(typeof window === 'undefined' ? globalThis : window);
