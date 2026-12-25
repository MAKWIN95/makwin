import type { Guia } from '../tipos';

export const fotografiar: Guia = {
  slug: 'fotografiar-un-cuadro',
  grupo: 'ensenar',
  titulo: 'Cómo fotografiar un cuadro con el móvil: sin brillos, recto y con su color',
  corto: 'Fotografiar un cuadro',
  descripcion: 'Dónde ponerlo, qué luz usar y qué ajustes tocar para que la foto se parezca al cuadro. Con óleo, acuarela, dibujo y cristal.',
  creada: '2026-12-25',
  actualizada: '2026-12-25',
  texto: `
Para fotografiar bien un cuadro necesitas una ventana, un día nublado y diez minutos. No hace falta una cámara buena. Lo que estropea estas fotos casi nunca es el móvil: es la luz, el ángulo y el color.

## En cuatro pasos

1. **Cuelga el cuadro en una pared** o apóyalo bien vertical, a la altura de tu pecho. En el suelo sale siempre torcido.
2. **Ponlo cerca de una ventana sin sol directo,** con la luz entrando de lado. Apaga todas las luces de la habitación.
3. **Aléjate dos pasos y usa el zoom ×2.** De cerca, el móvil curva los bordes.
4. **Ponte justo delante,** con el móvil a la altura del centro del cuadro, y dispara con el temporizador.

## La luz

**La mejor: un día nublado, junto a una ventana.** Las nubes reparten la luz por igual y no hay sombras.

Si un lado del cuadro sale más oscuro, pon una cartulina blanca grande en ese lado, fuera de la foto. Devuelve luz y lo iguala.

**De noche o sin ventana:** dos lámparas iguales, una a cada lado, a unos 45 grados y a la misma distancia. Con una sola, medio cuadro se queda en sombra.

**Nunca el flash.** Deja una mancha blanca en el centro.

## Los brillos

El óleo barnizado, el acrílico brillante y todo lo que lleva cristal reflejan. Si ves un brillo:

- **mueve la luz, no el móvil.** Gira el cuadro un poco respecto a la ventana hasta que desaparezca
- **aléjate más** y acércate con el zoom
- **viste de oscuro.** Una camiseta blanca se refleja en el cristal
- si tiene cristal y puedes, **quítalo**
- barniza **después** de hacer la foto

## Que salga recto

Los cuatro lados del cuadro tienen que quedar paralelos a los bordes de la foto. Activa la cuadrícula en los ajustes de la cámara y úsala de guía.

Si aun así sale un poco torcido, casi todos los móviles lo arreglan: *Editar → Recortar → Perspectiva*. Corrige ahí las líneas que se abren o se cierran y recorta al borde del lienzo, sin pared.

## El color

Es lo más difícil, y lo que más molesta a quien compra: «en la foto era más azul».

1. Pon un **folio blanco** al lado del cuadro y haz una foto con él dentro.
2. En la edición, mueve **Temperatura** hasta que el folio se vea blanco, ni azul ni amarillo.
3. Copia ese ajuste a la foto buena, sin el folio.
4. Compara con el cuadro delante, en la misma habitación, con el brillo de la pantalla al máximo.

No subas la saturación ni pongas filtros. Queda más bonito y deja de ser tu cuadro.

## Según lo que fotografías

| Obra | Lo que cambia |
|---|---|
| Óleo con mucha pasta | Luz más de lado: así se ve el relieve |
| Acuarela y lápiz | Sube un poco la exposición: el papel tiene que verse blanco, no gris |
| Dibujo pequeño | Escanéalo a 300 ppp o más. Queda mejor que cualquier foto |
| Metálicos y dorados | Haz varias desde ángulos distintos: en una sola no se ve cómo cambian |
| Escultura y cerámica | Fondo liso, luz de lado y al menos tres vistas |
| Obra muy grande | Desde lejos y con zoom. Si no cabe, no la fotografíes por trozos |

## Las fotos que te van a pedir

- [ ] La obra entera, de frente, recortada al borde.
- [ ] Un detalle de cerca, donde se vea la pincelada.
- [ ] La obra en una pared, con algo que dé la escala.
- [ ] El lateral y la parte de atrás, si la vendes.
- [ ] La firma.

## Cómo guardarlas

**El original, siempre, sin recortar ni comprimir.** Para enviar o subir, una copia de unos 2.000 píxeles en el lado largo. Y un nombre que se entienda dentro de un año: \`ventana-cocina-2026-50x70.jpg\`, no \`IMG_4417.jpg\`.

Con la foto hecha, escribe [su ficha](/guias/ficha-tecnica-obra) y métela en tu [portfolio](/guias/portfolio-artistico).
`,
  fuentes: [
    ['Cómo fotografiar obras de arte, Format', 'https://www.format.com/es/magazine/resources/fotografia/photograph-artwork/'],
    ['Fotografiar pinturas y grabados con luz de copia, Envato Tuts+', 'https://photography.tutsplus.com/es/tutorials/how-to-photograph-paintings-and-prints-with-copy-lighting--cms-22925'],
  ],
  relacionadas: ['tamano-para-imprimir-una-foto', 'portfolio-artistico', 'ficha-tecnica-obra', 'vender-cuadros-por-internet'],
};
