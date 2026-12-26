import type { Guia } from '../tipos';

export const cuantoCobrarMural: Guia = {
  slug: 'cuanto-cobrar-por-un-mural',
  grupo: 'vender',
  titulo: 'Cuánto cobrar por un mural: precio por metro cuadrado',
  corto: 'Poner precio a un mural',
  descripcion: 'Mide la pared, di cómo es el dibujo y calcula cuánto pedir por pintar un mural, con el boceto, la pintura y el andamio dentro.',
  creada: '2026-12-25',
  actualizada: '2026-12-26',
  guino: 'Un mural solo lo ve quien pasa por esa calle.',
  texto: `
Pon las medidas de la pared y elige cómo es el dibujo. La persona de al lado mide 1,70: sirve para ver enseguida si vas a necesitar escalera.

{{mural}}

*Las cifras que vienen puestas son un ejemplo. Cámbialas por las tuyas y por lo que cuesta la pintura donde vives.*

## Precios de ejemplo de un mural

Ganando 20 € por hora, con 8 € de pintura por metro y el boceto incluido. Sin andamio, viaje ni impuestos:

| Pared | Sencillo | Con figuras | Muy detallado |
|---|---|---|---|
| Persiana, 2 × 2 m | 275 € | 395 € | 640 € |
| Pared de una habitación, 2,5 × 4 m | 500 € | 800 € | 1.400 € |
| Local, 3 × 8 m | 990 € | 1.660 € | 3.000 € |
| Fachada, 6 × 8 m | 1.610 € | 2.750 € | 4.950 € |

Son cuentas hechas con la calculadora, no precios oficiales.

## Cómo está hecha la cuenta

| Dibujo | Horas por metro cuadrado |
|---|---|
| Formas grandes y pocos colores | 1,5 |
| Con figuras, letras o varias capas | 3 |
| Muy detallado: caras, luces, sombras | 6 |

A eso se suman 6 horas de boceto y visita, y la pintura. A partir de 20 m² cada metro lleva menos, porque la brocha también es más grande.

Son tiempos para empezar, no una norma. Si ya has pintado uno, divide las horas que te llevó entre sus metros: esa es tu cifra buena.

## ¿Se paga eso?

En **España** hay una referencia pública: la web de reformas Habitissimo dice a quien quiere encargar un mural que cuente con **entre 35 y 150 € el metro cuadrado**, unos 100 de media, y que uno complejo puede llegar al doble. Si tu precio sale ahí, el cliente no se va a asustar.

En **América** no hemos encontrado una cifra fiable por país, así que no la damos. Fíate de tus horas, de lo que cuesta la pintura y de la altura. Y para comprobar si el precio está en su sitio, pregunta a dos muralistas de tu ciudad.

**No te compares con el precio de pintar una pared.** Es lo que hará el cliente. Un pintor cubre, tú diseñas.

## Los muros pequeños salen más caros por metro

Una persiana de 4 m² lleva el mismo boceto, las mismas reuniones y el mismo viaje que una fachada de 40. Por eso conviene tener un **precio mínimo**, el que no bajas aunque la pared sea diminuta. Una buena medida es lo que ganas en dos días de trabajo.

## Lo que se olvida al hacer el presupuesto

- [ ] La pared: ¿está lisa, seca y limpia? Si hay que arreglarla, ¿quién lo paga?
- [ ] La altura: por encima de 3 metros hace falta andamio o plataforma
- [ ] La lluvia: en la calle, deja días de sobra
- [ ] El permiso: en una fachada suele pedirlo el dueño, no tú. Que quede escrito
- [ ] Una capa final que proteja del sol y de las pintadas
- [ ] El transporte, la comida y dormir si es fuera
- [ ] Un seguro, si trabajas en alto o pasa gente por debajo

## Cobra el boceto

El boceto es trabajo, y es lo que más se regala. Hazlo así: enseñas ideas sueltas o murales anteriores para que se decidan y, si quieren ver **su** pared dibujada, lo cobras. Si al final te lo encargan, se descuenta.

Un buen reparto: un 40 % al aceptar, con lo que compras la pintura, un 30 % a la mitad y el resto al acabar.

## Si te lo piden «por la visibilidad»

Pasa mucho con los murales, porque se ven. Antes de decir que no, mira quién lo pide:

- **Un negocio** que va a salir en fotos gracias a tu pared: se cobra.
- **Un ayuntamiento o un festival:** suelen tener dinero para esto. Pregunta con qué partida cuentan.
- **Un colegio o una asociación** sin dinero: puede merecer la pena si te apetece de verdad. Que paguen al menos la pintura y la comida, y que tú decidas el dibujo.

Cuando acabes, hazle fotos de frente, sin coches y con una persona al lado que dé la escala. En unos años la pared cambiará de color, y la foto será lo que te quede: [así se fotografía una obra](/guias/fotografiar-un-cuadro).
`,
  fuentes: [
    ['Precios de murales pintados a mano en España, Habitissimo', 'https://www.habitissimo.es/presupuestos/pintar-mural'],
  ],
  relacionadas: ['cuanto-cobrar-por-un-dibujo', 'cuadricula-para-dibujar', 'cuanto-cobrar-por-un-cuadro'],
};
