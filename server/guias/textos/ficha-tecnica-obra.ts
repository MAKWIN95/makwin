import type { Guia } from '../tipos';

export const fichaTecnica: Guia = {
  slug: 'ficha-tecnica-obra',
  grupo: 'ensenar',
  titulo: 'Ficha técnica de una obra de arte: ejemplos y cómo escribirla',
  corto: 'Escribir la ficha de una obra',
  descripcion: 'El orden de los datos, ejemplos de pintura, foto, escultura y vídeo, y unas casillas que te escriben la ficha lista para copiar.',
  creada: '2026-12-25',
  actualizada: '2026-12-25',
  texto: `
La ficha técnica es el texto corto que acompaña a una obra y dice quién la hizo, cómo se llama, de cuándo es, de qué está hecha y cuánto mide. Es la misma que ves en los museos al lado de cada cuadro. Allí la tarjeta se llama **cartela**.

{{ficha}}

## El orden de los datos

> Autor
> *Título*, año
> Técnica sobre soporte
> Alto × ancho (× fondo) cm

Un ejemplo real, de un cuadro que conoces:

> Johannes Vermeer
> *La joven de la perla*, hacia 1665
> Óleo sobre lienzo
> 44,5 × 39 cm
> Mauritshuis, La Haya

El último renglón, dónde está la obra, solo se pone si es de una colección. En tu portfolio puedes cambiarlo por «Disponible» o «Colección particular».

## Cinco dudas que tiene todo el mundo

**¿Primero el alto o el ancho?** El alto. Siempre. «50 × 70 cm» es un cuadro apaisado; «70 × 50 cm», uno vertical.

**¿Con marco o sin marco?** Sin marco. Si el marco cuenta, dilo aparte: «50 × 70 cm (63 × 83 cm con marco)».

**¿Y si no tiene título?** «Sin título». Si tienes varias, añade algo que las distinga: «Sin título (ventana azul)».

**¿Y si tardé dos años?** «2025–2026». Si no te acuerdas, «hacia 2019».

**¿Qué pongo si mezclé materiales?** «Técnica mixta» vale, pero dice poco. Mejor: «Acrílico, carboncillo y papel de periódico sobre tabla».

## Ejemplos según la obra

| Obra | Cómo se escribe |
|---|---|
| Óleo | Óleo sobre lienzo, 92 × 73 cm |
| Acuarela | Acuarela sobre papel de 300 g, 24 × 32 cm |
| Dibujo | Grafito y tinta sobre papel, 29,7 × 21 cm |
| Arte digital | Ilustración digital, 4000 × 5000 px. Impresión en papel de algodón, 40 × 50 cm |
| Fotografía | Impresión de tintas pigmentadas sobre papel de algodón, 60 × 40 cm. Edición 3/30 |
| Grabado | Aguafuerte sobre papel, plancha de 20 × 15 cm, papel de 38 × 28 cm. Edición 12/50 |
| Escultura | Barro cocido y esmalte, 34 × 18 × 15 cm |
| Cerámica | Gres torneado, 21 cm de alto, 14 cm de diámetro |
| Vídeo | Vídeo en color con sonido, 4 min 12 s |
| Canción | Voz, guitarra y sintetizador, 3 min 05 s. Letra, música y producción: tu nombre |

## Si la cuelgas en una exposición

- **A la derecha de la obra,** a la altura del pecho, siempre en el mismo sitio.
- **Letra grande.** Se lee de pie y a un metro: el texto, a partir de 16 puntos.
- **Todas iguales.** Mismo tamaño, misma letra, mismo orden.
- **El precio, en una lista aparte** o en la propia cartela, pero igual en todas.

Si además quieres contar la obra, que sean dos o tres frases debajo de la ficha: por qué la hiciste o qué hay que mirar. Lo que ya se ve no hace falta explicarlo.
`,
  guino: 'Con su ficha hecha, ya puede entrar en tu portfolio.',
  fuentes: [
    ['La joven de la perla, ficha del Mauritshuis (en inglés)', 'https://www.mauritshuis.nl/en/our-collection/artworks/670-girl-with-a-pearl-earring'],
  ],
  relacionadas: ['portfolio-artistico', 'certificado-de-autenticidad', 'statement-artistico'],
};
