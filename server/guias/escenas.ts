// The pictures of the guides: our clay people at work, one scene for each page, by day and by
// night. They stand on the lines of the page: the edge of the tool, a rule, a shelf. How they are
// made: docs/disenos-guias-25dic/LEEME.md. The measures come from there too (MEDIDAS).
import { PAGINAS_EN } from '../en/paginas';
import { PAGINAS_PT } from '../pt/paginas';
import { MEDIDAS } from './escenas-medidas';

export type Escena = keyof typeof MEDIDAS;

/** Which scene tells each page, and what is seen in it. */
export const ESCENAS: Record<string, [Escena, string]> = {
  'cuadricula-para-dibujar': ['cuadricula', 'Una chica copia a lápiz la foto de un gato con ayuda de una cuadrícula'],
  'medidas-de-lienzos': ['lienzos', 'Un chico piensa delante de varios lienzos, del más grande al más pequeño'],
  'paleta-de-colores': ['paleta', 'Una chica pinta un cuadro abstracto rojo, azul y ocre'],
  'tamano-para-imprimir-una-foto': ['imprimir', 'Una chica hace una foto entre tres copias de distinto tamaño'],
  'contador-de-silabas': ['silabas', 'Un poeta escribe en su mesa entre libros, una vela y un tintero'],
  'portfolio-artistico': ['portfolio', 'Una chica se aparta a mirar la pared de cuadros que acaba de colgar'],
  'statement-artistico': ['statement', 'Un hombre arruga un papel junto a su máquina de escribir, con el suelo lleno de intentos'],
  'fotografiar-un-cuadro': ['fotografiar', 'Un chico fotografía un cuadro apoyado en un caballete'],
  'ficha-tecnica-obra': ['ficha', 'Una señora se inclina a leer la cartela de un cuadro'],
  'redes-sociales-para-artistas': ['redes', 'Tres personas miran cada una su móvil'],
  'donde-publicar-poemas': ['poemas', 'Una chica recita con un micrófono para dos personas sentadas'],
  'cuanto-cobrar-por-un-cuadro': ['cuadro', 'Un chico piensa qué pedir por el cuadro que tiene en el caballete'],
  'cuanto-cobrar-por-un-dibujo': ['dibujo', 'Una chica dibuja en su cuaderno; a su lado, tres montones de monedas'],
  'cuanto-cobrar-por-un-mural': ['mural', 'Un chico pinta con espray una pared enorme'],
  'cuanto-cobrar-por-editar-un-video': ['video', 'Un hombre edita en su portátil, con una claqueta y un rollo de película en la mesa'],
  'vender-cuadros-por-internet': ['vender', 'Un chico entrega un cuadro y la mujer que lo recibe aplaude'],
  'certificado-de-autenticidad': ['certificado', 'Un pintor mayor firma un papel al lado de su cuadro'],
  'firmar-un-cuadro': ['firmar', 'Un pintor se agacha a firmar su cuadro abajo a la derecha'],
  'derechos-de-autor-artistas': ['derechos', 'Dos personas discuten entre dos cuadros idénticos'],
  convocatorias: ['convocatorias', 'Una chica levanta los brazos entre su cuadro y un calendario'],
};

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
/** One scene in its two lights. The night one is hidden until it is needed, and then it is fetched. */
export function escena(name: Escena, alt: string, sizes: string, primera = false): string {
  const { w, h, an } = MEDIDAS[name];
  const img = (luz: 'dia' | 'noche') => {
    const de = (width: number) => `/guias/img/${name}-${luz}-${width}.webp`;
    return `<img class="${luz}" src="${de(an[an.length > 1 ? 1 : 0])}" srcset="${an.map((width) => `${de(width)} ${width}w`).join(', ')}" sizes="${sizes}" width="${w}" height="${h}" alt="${luz === 'dia' ? esc(alt) : ''}"${luz === 'noche' ? ' aria-hidden="true"' : ''}${primera && luz === 'dia' ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async" />`;
  };
  return `<span class="escena escena-${name}">${img('dia')}${img('noche')}</span>`;
}

/** Everything the pages show, and the picture each link carries: open while the site is closed. */
export const IMAGENES = [
  ...[...Object.keys(ESCENAS), ...PAGINAS_PT.map((p) => p.slug), ...PAGINAS_EN.map((p) => p.slug), 'guias', 'ferramentas', 'guides'].map((name) => `/guias/compartir/${name}.jpg`),
  '/guias/img/ventana.webp',
  ...(Object.keys(MEDIDAS) as Escena[]).flatMap((name) => MEDIDAS[name].an.flatMap((width) => ['dia', 'noche'].map((luz) => `/guias/img/${name}-${luz}-${width}.webp`))),
];
