// The four tools in Portuguese (/pt/ferramentas). Their own files in public/guias, their own words.
import { medidas, opciones } from '../guias/herramientas-nuevas';

const campo = (id: string, label: string, attrs: string, suffix = '') =>
  `<div class="campo"><label for="${id}">${label}</label><div class="caja"><input id="${id}" type="text" autocomplete="off" inputmode="decimal" ${attrs} />${suffix ? `<span aria-hidden="true">${suffix}</span>` : ''}</div></div>`;
const dinheiro = (id: string, label: string, value: string, parte: number) =>
  `<div class="campo"><label for="${id}">${label}</label><div class="caja"><input id="${id}" type="text" autocomplete="off" inputmode="decimal" value="${value}" data-dinero="${parte}" /><span class="signo" aria-hidden="true">R$</span></div></div>`;

export const FERRAMENTAS: Record<string, string> = {
  silabas: `
<section class="util" data-util="pt-silabas" aria-labelledby="sil-titulo">
  <h2 id="sil-titulo">Conte as sílabas do seu poema</h2>
  <form class="util-form"><label class="sr" for="s-texto">Seu poema, um verso por linha</label>
    <textarea id="s-texto" rows="6" autocapitalize="sentences" spellcheck="false" placeholder="Minha terra tem palmeiras&#10;Onde canta o Sabiá"></textarea></form>
  <div class="versos" id="s-versos" aria-live="polite"></div>
  <p class="util-nota" id="s-resumen"></p>
</section>`,

  preco: `
<section class="util" data-util="pt-preco" aria-labelledby="pre-titulo">
  <h2 id="pre-titulo">Calcule o preço do seu quadro</h2>
  <form class="util-form">
    <div class="campos campos-calc">${campo('q-altura', 'Altura', 'value="50"', 'cm')}${campo('q-largura', 'Largura', 'value="70"', 'cm')}${campo('q-horas', 'Horas de trabalho', 'value="12"', 'h')}${dinheiro('q-hora', 'Quer ganhar por hora', '40', 1)}${dinheiro('q-material', 'Tela e tinta', '90', 2.25)}<div class="campo"><label for="q-moeda">Moeda</label><div class="caja"><select id="q-moeda"><option value="BRL">R$ Real</option><option value="EUR">€ Euro</option><option value="USD">US$ Dólar</option></select></div></div></div>
    <details class="mas"><summary>Uma galeria ou um site vai vender?</summary>
      <div class="campos">${campo('q-comissao', 'Eles ficam com', 'value="" placeholder="50"', '%')}</div>
    </details>
  </form>
  <div class="resultado" aria-live="polite"><div class="res res-grande"><span class="res-que">Peça</span><output id="q-preco">–</output></div><p class="res-consejo" id="q-conselho"></p></div>
  <h3>Sua tabela, para os outros tamanhos</h3>
  <ul class="otros" id="q-telas"></ul>
  <div class="util-botones"><button type="button" class="boton" id="q-copiar"><span>Copiar minha tabela</span></button></div>
</section>`,

  grade: `
<section class="util" data-util="pt-grade" aria-labelledby="gra-titulo">
  <h2 id="gra-titulo">Coloque a grade na sua foto</h2>
  <form class="util-form">
    <label class="boton elige-foto"><input id="g-foto" class="sr" type="file" accept="image/*" /><span>Escolher minha foto</span></label>
    <p class="util-nota">A foto não é enviada para lugar nenhum.</p>
    <div class="campos campos-calc aparte">${campo('g-colunas', 'Quadrados na largura', 'value="6"')}</div>
    <p class="opciones-titulo">Seu papel</p>
    ${opciones('g-papel', 'Seu papel', [['21x29.7', 'A4'], ['29.7x42', 'A3'], ['42x59.4', 'A2'], ['40x50', 'Tela 40 × 50'], ['60x80', 'Tela 60 × 80']])}
    <p class="opciones-titulo">Cor das linhas</p>
    ${opciones('g-cor', 'Cor das linhas', [['#ffffff', 'Branca'], ['#111111', 'Preta'], ['#e0332a', 'Vermelha']])}
  </form>
  <canvas id="g-tela" class="lienzo-util" role="img" aria-label="Sua foto com a grade por cima"></canvas>
  <p class="res-consejo" id="g-como" aria-live="polite"></p>
  <div class="util-botones"><button type="button" class="boton" id="g-salvar">Salvar a imagem</button></div>
  <p class="util-nota util-aviso" id="g-aviso" hidden>Se não salvar, segure o dedo sobre a imagem ou abra esta página no seu navegador.</p>
</section>`,

  telas: `
<section class="util" data-util="lienzos" aria-labelledby="tel-titulo">
  <h2 id="tel-titulo">Veja o tamanho de verdade</h2>
  <div class="pared" aria-hidden="true"><svg id="l-pared" viewBox="0 0 400 226" preserveAspectRatio="xMidYMax meet"></svg></div>
  <form class="util-form">
    ${medidas(['20x30', '30x40', '40x50', '50x70', '60x80', '70x100', '100x120']).replace('Medidas corrientes', 'Medidas comuns')}
    <div class="campos campos-calc">${campo('l-alto', 'Altura', 'value="70"', 'cm')}${campo('l-ancho', 'Largura', 'value="50"', 'cm')}</div>
    <details class="mas"><summary>Vai ter moldura?</summary>
      <div class="campos">${campo('l-marco', 'Largura da moldura', 'value="" placeholder="4"', 'cm')}</div>
    </details>
  </form>
  <div class="resultado" aria-live="polite"><div class="res res-grande"><output id="l-medida">70 × 50 cm</output></div><p class="res-consejo" id="l-consejo"></p></div>
  <ul class="datos" id="l-datos"></ul>
  <div class="util-botones"><button type="button" class="boton boton-suave" id="l-gira">Virar a tela</button></div>
</section>`,
};
