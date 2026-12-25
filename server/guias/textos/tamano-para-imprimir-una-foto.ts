import type { Guia } from '../tipos';

export const imprimirFoto: Guia = {
  slug: 'tamano-para-imprimir-una-foto',
  grupo: 'crear',
  titulo: 'De píxeles a centímetros: a qué tamaño puedes imprimir tu foto',
  corto: 'Saber a qué tamaño imprimir una foto',
  descripcion: 'Elige tu foto y mira hasta qué tamaño se imprime nítida: 10 × 15, A4, A3, 50 × 70… O escribe los píxeles y pásalos a centímetros.',
  creada: '2026-12-25',
  actualizada: '2026-12-25',
  guino: 'Las buenas merecen algo más que el carrete.',
  texto: `
Elige la foto y te decimos hasta dónde aguanta. No tienes que saber cuántos píxeles tiene: se miran solos.

{{imprimir}}

## La cuenta, por si la quieres hacer a mano

píxeles ÷ 300 × 2,54 = centímetros

Una foto de 4000 × 3000 píxeles: 4000 ÷ 300 × 2,54 = **34 cm** de ancho, y 3000 ÷ 300 × 2,54 = **25 cm** de alto.

El 300 son los **puntos por pulgada** (ppp, o dpi en inglés): cuántos píxeles se aprietan en cada 2,54 cm de papel. Cuantos más, más fino.

## ¿Siempre a 300?

No. Depende de lo lejos que esté quien mira.

| Dónde se verá | Puntos por pulgada |
|---|---|
| En la mano: álbum, libro, postal | 300 |
| Enmarcada en una pared | 150 a 200 |
| Un cartel, desde unos metros | 100 a 150 |
| Una lona en una fachada | Menos de 100 |

Una valla publicitaria vista de cerca es un montón de puntos. Nadie la mira de cerca.

Para una **lámina que vas a vender**, no bajes de 200. Quien la compra sí se acerca.

## Píxeles que hacen falta para cada papel

| Papel | A 300 ppp | A 150 ppp |
|---|---|---|
| 10 × 15 cm | 1181 × 1772 | 591 × 886 |
| A4 (21 × 29,7) | 2480 × 3508 | 1240 × 1754 |
| A3 (29,7 × 42) | 3508 × 4961 | 1754 × 2480 |
| 50 × 70 cm | 5906 × 8268 | 2953 × 4134 |
| 70 × 100 cm | 8268 × 11811 | 4134 × 5906 |

## «Pero si en el móvil se ve perfecta»

En el móvil todo se ve perfecto: la pantalla es pequeña. Estas son las tres sorpresas de siempre:

- **La foto te llegó por WhatsApp o la bajaste de una red.** Viene encogida. Pide la original, por correo o en un enlace.
- **Es una captura de pantalla.** Mide lo que mide la pantalla, y ni un punto más.
- **La recortaste mucho.** Si te quedas con la cuarta parte de la foto, te quedas con la cuarta parte de los píxeles.

## Subirle los píxeles no la arregla

Cambiar el número de 72 a 300 en el programa no añade nada: es la misma foto con otra etiqueta. Y ampliarla hace que el programa **se invente** los puntos que faltan. Un poco se puede. Si hay que doblarla, se nota.

Mejor: imprímela más pequeña y con un buen margen blanco. Una foto de 20 × 30 en un marco de 40 × 50 luce más que la misma foto borrosa a 40 × 50.

## Antes de mandarla a la imprenta

- [ ] La forma de la foto es la del papel. Una foto de móvil (4:3) no llena un 10 × 15 (3:2) sin recorte
- [ ] JPG a la máxima calidad, o TIFF si te lo piden
- [ ] Colores en sRGB, salvo que la imprenta diga otra cosa
- [ ] Un poco más clara que en pantalla: el papel no tiene luz
- [ ] Una prueba pequeña antes de la grande

¿Vas a imprimir una foto de un cuadro? Empieza por [hacerla bien](/guias/fotografiar-un-cuadro).
`,
  fuentes: [
    ['Resolución para imprimir carteles, HP (en inglés)', 'https://largeformat.hp.com/au-en/blog/what-is-the-best-image-resolution-for-printing-posters'],
    ['Preparar un cartel para la imprenta, Vistaprint (en inglés)', 'https://vistaprint.com/hub/poster-printing-preparation-guide'],
  ],
  relacionadas: ['fotografiar-un-cuadro', 'medidas-de-lienzos', 'vender-cuadros-por-internet'],
};
