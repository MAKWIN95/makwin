import type { Guia, GrupoGuia } from './tipos';
import { portfolioArtistico } from './textos/portfolio-artistico';
import { statement } from './textos/statement-artistico';
import { fotografiar } from './textos/fotografiar-un-cuadro';
import { fichaTecnica } from './textos/ficha-tecnica-obra';
import { redes } from './textos/redes-sociales-para-artistas';
import { poemas } from './textos/donde-publicar-poemas';
import { cuantoCobrarCuadro } from './textos/cuanto-cobrar-por-un-cuadro';
import { vender } from './textos/vender-cuadros-por-internet';
import { certificado } from './textos/certificado-de-autenticidad';
import { firmar } from './textos/firmar-un-cuadro';
import { derechos } from './textos/derechos-de-autor-artistas';
import { contadorSilabas } from './textos/contador-de-silabas';
import { cuadricula } from './textos/cuadricula-para-dibujar';
import { paleta } from './textos/paleta-de-colores';
import { cuantoCobrarDibujo } from './textos/cuanto-cobrar-por-un-dibujo';
import { cuantoCobrarVideo } from './textos/cuanto-cobrar-por-editar-un-video';
import { cuantoCobrarMural } from './textos/cuanto-cobrar-por-un-mural';
import { medidasLienzos } from './textos/medidas-de-lienzos';
import { imprimirFoto } from './textos/tamano-para-imprimir-una-foto';

export const GRUPOS: { id: GrupoGuia; titulo: string }[] = [
  { id: 'crear', titulo: 'Crear' },
  { id: 'ensenar', titulo: 'Enseñar tu obra' },
  { id: 'vender', titulo: 'Venderla' },
  { id: 'proteger', titulo: 'Protegerla' },
];

export const GUIAS: Guia[] = [
  cuadricula, medidasLienzos, paleta, imprimirFoto, contadorSilabas,
  portfolioArtistico, statement, fotografiar, fichaTecnica, redes, poemas,
  cuantoCobrarCuadro, cuantoCobrarDibujo, cuantoCobrarMural, cuantoCobrarVideo, vender, certificado,
  firmar, derechos,
];

export const guiaPorSlug = new Map(GUIAS.map((guia) => [guia.slug, guia]));
