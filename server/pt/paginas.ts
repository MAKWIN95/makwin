// The Portuguese pages, written for Brazil first and readable in Portugal. Four, by hand.
export interface PaginaPt {
  slug: string;
  titulo: string;
  curto: string;
  descricao: string;
  criada: string;
  atualizada: string;
  texto: string;
  /** The quiet line that leads to MAKWIN. */
  convite: string;
  fontes: [string, string][];
  /** The Spanish page about the same thing, so that search engines show each one its own. */
  es?: string;
}

export const PAGINAS_PT: PaginaPt[] = [
  {
    slug: 'contador-de-silabas-poeticas',
    titulo: 'Contador de sílabas poéticas online: escansão do seu poema',
    curto: 'Contar as sílabas poéticas',
    descricao: 'Cole o poema e veja quantas sílabas poéticas tem cada verso, com as elisões marcadas. E aprenda a fazer a escansão à mão.',
    criada: '2026-12-25', atualizada: '2026-12-25',
    convite: 'Os versos já estão medidos. Falta alguém ler.',
    es: 'contador-de-silabas',
    texto: `
Escreva ou cole um verso por linha. O arco ‿ junta duas vogais que se dizem de uma vez só. Se você não lê assim, toque nele e elas se separam.

{{silabas}}

## Como contar à mão

Com um verso de Gonçalves Dias: *Minha terra tem palmeiras*.

1. **Separe as sílabas:** mi-nha-ter-ra-tem-pal-mei-ras. São 8.
2. **Junte as vogais que se encontram** entre uma palavra e outra. Aqui não há nenhuma.
3. **Pare na última sílaba forte.** Em «palmeiras» é *mei*. O *ras* fica de fora: são **7**.

É por isso que a conta da gramática e a do poema quase nunca batem.

### Onde parar

| O verso termina em… | Deixe de fora | Exemplo |
|---|---|---|
| Oxítona | Nada | sabi**á**, am**or**, luz |
| Paroxítona | 1 sílaba | pal**mei**ras, **vi**da |
| Proparoxítona | 2 sílabas | **lá**grima, **pás**saro |

### A elisão

Quando uma palavra termina em vogal e a seguinte começa por vogal, as duas costumam se juntar: «canta‿o sabiá», «que‿arde». O **h** não atrapalha, porque não tem som.

Não se juntam quando a primeira palavra já termina deslizando, como em «dói | e» ou «meu | amor». Algumas pessoas juntam mesmo assim. Quem manda é o ouvido.

## Quando a conta não fecha

O poeta pode esticar ou apertar uma palavra, e isso tem nome:

- **Hiato:** não juntar duas palavras que poderiam se juntar. É o que você faz ao tocar no arco. Fernando Pessoa faz isso em «Se a | alma não é pequena».
- **Sinérese:** dizer em uma sílaba o que são duas. «Poe-ta» em vez de «po-e-ta».
- **Diérese:** o contrário. «Sa-u-da-de», em quatro.

O contador não adivinha as duas últimas, porque dependem de como você diz. Se um verso ficou com 11 e os outros têm 10, leia em voz alta antes de mudar.

## O nome de cada verso

| Sílabas | Nome | Onde você já ouviu |
|---|---|---|
| 5 | Redondilha menor | «Meu canto de morte, / Guerreiros, ouvi», de Gonçalves Dias |
| 7 | Redondilha maior | *Canção do Exílio*, quadrinhas, cordel e muita música popular |
| 10 | Decassílabo | Os sonetos e *Os Lusíadas*, de Camões |
| 12 | Alexandrino | Muitos poemas parnasianos |

**Vai fazer uma prova?** Conte primeiro à mão e depois confira aqui. Testamos o contador com *Os Lusíadas* inteiros: são mais de 8.800 versos e todos deveriam ter 10 sílabas. Sozinho, sem ninguém tocar nos arcos, acertou 9 de cada 10. O resto são liberdades do poeta, que só se resolvem lendo em voz alta.

**E em espanhol?** A conta muda: lá se soma uma sílaba quando o verso termina em oxítona, e o nosso decassílabo se chama *endecasílabo*. Existe um [contador em espanhol](/guias/contador-de-silabas).

**E o verso livre?** Não conta sílabas, mas tem ritmo. Medir alguns poemas seus ajuda a descobrir por que um corre e outro tropeça.
`,
    fontes: [
      ['Escansão, Quero Bolsa', 'https://querobolsa.com.br/enem/literatura/escansao'],
      ['Sílabas poéticas: o que são e como contar, Estratégia Vestibulares', 'https://vestibulares.estrategia.com/portal/materias/literatura/silabas-poeticas/'],
    ],
  },
  {
    slug: 'quanto-cobrar-por-um-quadro',
    titulo: 'Quanto cobrar por um quadro pintado à mão (com calculadora)',
    curto: 'Dar preço a um quadro',
    descricao: 'Coloque as medidas, as horas e o material: veja quanto pedir pelo quadro e saia com uma tabela de preços para os outros tamanhos.',
    criada: '2026-12-25', atualizada: '2026-12-25',
    convite: 'O preço já está. Falta uma parede onde vejam o quadro.',
    es: 'cuanto-cobrar-por-un-cuadro',
    texto: `
Pense no último quadro que você terminou. Com as horas e o que gastou nele, a calculadora diz quanto pedir. Depois usa esse preço para montar a tabela dos outros tamanhos.

{{preco}}

*Os números que aparecem são um exemplo. Troque pelos seus.*

## Como a conta é feita

Horas × quanto você quer ganhar por hora + tela e tinta.

Doze horas a R$ 40, mais R$ 90 de material, dão **R$ 570**. Por menos que isso, é você quem está pagando para vender.

Conte também o que ninguém vê: preparar a tela, fotografar, responder mensagens e embalar.

### E para os outros tamanhos

Some a altura e a largura e divida o preço por essa soma. O resultado é o seu **valor por centímetro**, e serve para todos os seus quadros:

570 ÷ (50 + 70) = R$ 4,75 por centímetro

Um quadro de 30 × 40 sai por (30 + 40) × 4,75, uns R$ 335.

> Por que somar, e não multiplicar altura por largura? Porque pela área o preço dispara: uma tela com o dobro de altura e de largura custaria quatro vezes mais. Somando, custa o dobro.

## O preço está certo?

A calculadora diz o **mínimo**. O mercado diz o resto. Procure três artistas com um caminho parecido com o seu, que vendam de verdade, e compare quadros do mesmo tamanho.

- **Eles vendem mais caro:** suba. Quem compra não pergunta quantas horas você levou.
- **Eles vendem mais barato:** você demora muito para esse formato, ou eles estão perdendo dinheiro. Tente um tamanho maior ou uma pintura mais solta.

## Se outra pessoa vende

Galerias e sites ficam com uma parte, muitas vezes a metade. Essa parte tem que estar **dentro** do preço. Para você receber R$ 570 quando a galeria fica com 50 %, o quadro precisa custar R$ 1.140.

E o preço tem que ser o mesmo em todo lugar. Se na galeria custa 1.140 e no seu direct sai por 570, você perde a galeria.

## Cinco regras para não se arrepender

1. **Seu tempo vale desde o primeiro quadro.** Mesmo começando, mesmo se divertindo.
2. **É mais fácil subir do que baixar.** Comece por um preço que você consiga manter.
3. **Suba pouco e sempre.** Uns 10 % quando estiver vendendo quase tudo o que mostra.
4. **Mesmo tamanho, mesmo preço.** Gostar mais de um não o deixa mais caro. Se tem muito carinho por ele, não venda.
5. **Moldura e frete à parte.** Diga isso antes que perguntem.

## O que responder

- **«Faz por menos?»** → «Esse é o preço dele. Se quiser gastar menos, tenho trabalhos menores. Quer ver?»
- **«Faz de graça que eu divulgo.»** → «Agora só estou pegando encomendas pagas. Quando tiver verba, me chama.»
- **«Meu sobrinho faz mais barato.»** → Não precisa responder.

## Encomenda: combine por escrito

Uma mensagem já resolve:

- [ ] O que você vai pintar, de que tamanho e para quando
- [ ] Metade para começar, metade na entrega
- [ ] Quantas mudanças estão incluídas
- [ ] Quem paga o frete e a moldura

*Impostos e nota fiscal dependem do seu caso e do seu país. Se vai vender com frequência, pergunte a um contador.*
`,
    fontes: [
      ['Como definir o preço das obras de arte, Format', 'https://www.format.com/pt/magazine/resources/art/how-to-price-your-art/'],
      ['Como precificar sua arte, Skillshare', 'https://www.skillshare.com/pt/blog/conselhos-especializados-como-precificar-sua-arte/'],
    ],
  },
  {
    slug: 'grade-para-desenho',
    titulo: 'Grade para desenho online: quadricule sua foto',
    curto: 'Colocar uma grade na foto',
    descricao: 'Escolha a foto, coloque a grade com letras e números e veja de quantos centímetros fazer cada quadrado no A4, no A3 ou na tela.',
    criada: '2026-12-25', atualizada: '2026-12-25',
    convite: 'Quando terminar o desenho, mostre.',
    es: 'cuadricula-para-dibujar',
    texto: `
Escolha uma foto e diga quantos quadrados você quer. Embaixo aparece de quantos centímetros fazer cada um no papel, para o desenho sair com as mesmas proporções.

{{grade}}

## Como usar

1. **Faça a mesma grade no papel,** com lápis duro (H ou 2H) e sem apertar. Depois se apaga.
2. **Marque as letras em cima e os números do lado,** como na foto. Assim você não se perde.
3. **Copie um quadrado de cada vez,** olhando onde cada linha corta a borda. Não desenhe «um olho»: desenhe a curva que passa pelo B3.
4. **Comece pelas linhas grandes.** Contorno, ombros, horizonte. Os detalhes ficam para o fim.
5. **Apague a grade antes de sombrear,** com borracha limpa-tipos. Depois já não sai.

## Quantos quadrados?

| O que você vai desenhar | Quadrados na largura |
|---|---|
| Uma paisagem, algo simples | 4 ou 5 |
| Um retrato | 6 a 8 |
| Um grupo, um prédio com detalhes | 10 a 12 |
| Uma parede | Os que precisar para cada um ter de 20 a 50 cm |

Poucos quadrados obrigam a olhar. Muitos fazem copiar sem entender. Se está aprendendo, use cada vez menos.

**Um truque:** no retrato, divida em quatro só os quadrados dos olhos e da boca.

## Por que o desenho sai menor que o papel

A foto e o papel quase nunca têm a mesma forma. Uma foto de celular é mais curta que um A4 em pé, então sobra um pedaço. A ferramenta já dá a medida que cabe inteira: marque esse retângulo e deixe o resto de margem.

Quer encher a folha? Recorte a foto antes, na proporção do papel. Para o A4 é 21 × 29,7.

## Usar grade é trapaça?

Não. É um jeito muito antigo de passar um esboço pequeno para um formato grande, e ainda se usa para pintar paredes. Ela resolve as proporções, que é a parte mecânica. A luz, a linha e o que você decide deixar de fora continuam sendo seus.

Outra coisa é a foto. Se foi outra pessoa que tirou, peça licença antes de mostrar ou vender o desenho.

Vai passar para uma tela? Veja [os tamanhos de telas](/pt/ferramentas/tamanhos-de-telas-para-pintura) que têm a mesma forma.
`,
    fontes: [],
  },
  {
    slug: 'tamanhos-de-telas-para-pintura',
    titulo: 'Tamanhos de telas para pintura: medidas padrão em cm',
    curto: 'Escolher o tamanho da tela',
    descricao: 'Veja cada tamanho de tela ao lado de uma pessoa, se existe pronta na loja e quais outras têm a mesma proporção. Com tabela em cm.',
    criada: '2026-12-25', atualizada: '2026-12-25',
    convite: 'Já pintou? Mostre.',
    es: 'medidas-de-lienzos',
    texto: `
Toque em um tamanho ou escreva o seu. A pessoa tem 1,70 m, e a tela está pendurada na altura dos olhos, como em um museu.

{{telas}}

## Os tamanhos que quase sempre há na loja

Cada marca tem os seus, mas estes são os mais comuns, já esticados no chassi.

| Tamanho | Medidas em centímetros |
|---|---|
| Pequeno | 10 × 10, 10 × 15, 20 × 20, 20 × 30 |
| Médio | 30 × 40, 40 × 40, 40 × 50, 50 × 50, 50 × 60, 50 × 70 |
| Grande | 60 × 80, 60 × 90, 70 × 100, 80 × 100 |
| Muito grande | 90 × 120, 100 × 100, 100 × 150 |

**Está começando?** 30 × 40 ou 40 × 50. Menor que isso pede pincel muito fino. Maior assusta e gasta muita tinta.

**Um retrato?** Uma cabeça em tamanho real cabe bem em 30 × 40 ou 40 × 50. Para meio corpo, 60 × 80.

## Figura, paisagem e marinha

Em algumas lojas de arte você vai ver números em vez de medidas: «um 20 figura». Vem da França, do século XIX. O número indica o lado maior. A palavra diz se é mais quadrada (**figura**) ou mais comprida (**marinha**).

| N.º | Figura | Paisagem | Marinha |
|---|---|---|---|
| 5 | 35 × 27 | 35 × 24 | 35 × 22 |
| 8 | 46 × 38 | 46 × 33 | 46 × 27 |
| 10 | 55 × 46 | 55 × 38 | 55 × 33 |
| 15 | 65 × 54 | 65 × 50 | 65 × 46 |
| 20 | 73 × 60 | 73 × 54 | 73 × 50 |
| 30 | 92 × 73 | 92 × 65 | 92 × 60 |
| 40 | 100 × 81 | 100 × 73 | 100 × 65 |
| 60 | 130 × 97 | 130 × 89 | 130 × 81 |
| 100 | 162 × 130 | 162 × 114 | 162 × 97 |

Pode mudar um centímetro de uma marca para outra. **Meça a sua antes de encomendar a moldura.**

## Altura ou largura primeiro?

Na ficha de uma obra, **primeiro a altura**: 70 × 50 está em pé, 50 × 70 está deitada. As lojas escrevem de qualquer jeito, então olhe a foto antes de comprar pela internet.

## Pense no que vem depois

- **Para emoldurar gastando pouco,** fique nos tamanhos de loja. Moldura sob medida pode custar mais que a tela.
- **Para enviar pelo correio,** até 50 × 70 é tranquilo. A partir de um metro, o frete dispara.
- **Para passar o esboço sem deformar,** o papel e a tela precisam ter a mesma proporção. A ferramenta mostra quais servem. Depois, [uma grade na foto](/pt/ferramentas/grade-para-desenho).
- **Para dar preço,** some a altura e a largura: [assim se calcula](/pt/ferramentas/quanto-cobrar-por-um-quadro).
`,
    fontes: [
      ['Formatos franceses para pintura a óleo, Wikipedia (em inglês)', 'https://en.wikipedia.org/wiki/French_standard_sizes_for_oil_paintings'],
      ['Guia de telas para pintura, mybest Brasil', 'https://br.my-best.com/20227'],
    ],
  },
];
