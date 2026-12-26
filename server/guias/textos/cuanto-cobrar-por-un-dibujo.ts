import type { Guia } from '../tipos';

export const cuantoCobrarDibujo: Guia = {
  slug: 'cuanto-cobrar-por-un-dibujo',
  grupo: 'vender',
  titulo: 'Cuánto cobrar por un dibujo, un retrato o una ilustración',
  corto: 'Hacer tu lista de precios de dibujos',
  descripcion: 'Di cuánto tardas en un dibujo y sal con la lista de precios hecha: a lápiz, a color o digital, por tamaño y por número de caras.',
  creada: '2026-12-25',
  actualizada: '2026-12-26',
  guino: 'Ya tienes precios. Ahora, un sitio donde vean lo que haces.',
  texto: `
Piensa en el último dibujo que hiciste y di cuántas horas te llevó. De ahí salen todos los demás precios. Cuando estés conforme, copia la lista y pégala donde te piden encargos.

{{dibujo}}

*Las cifras que vienen puestas son un ejemplo para que veas cómo funciona. Cámbialas por las tuyas.*

## Precios de ejemplo de un dibujo a mano

Ganando 15 € por hora y con 4 € de papel y material en un A4. Busca la columna de lo que tardas tú en un A4 con una cara:

| Dibujo | Si tardas 2 h | Si tardas 4 h | Si tardas 8 h |
|---|---|---|---|
| A5, una cara | 21 € | 39 € | 75 € |
| A4, una cara | 34 € | 64 € | 125 € |
| A4, dos caras | 55 € | 110 € | 210 € |
| A3, una cara | 58 € | 110 € | 215 € |
| A3, dos caras | 94 € | 185 € | 355 € |
| A2, una cara | 96 € | 180 € | 350 € |

Son cuentas, no una tarifa oficial: esa no existe.

## De dónde salen los precios

Horas × lo que quieres ganar por hora + materiales. Con eso tienes un dibujo. Los demás se sacan de ese:

| Si cambia… | El trabajo se multiplica por |
|---|---|
| A5 (media carta) | 0,6 |
| A3 (doble carta) | 1,7 |
| A2 | 2,8 |
| Dos caras | 1,7 |
| Tres caras | 2,4 |

¿Por qué un A3 no cuesta el doble, si es el doble de papel? Porque lo que más tiempo pide es el parecido, y eso cuesta casi lo mismo en grande que en pequeño. Son proporciones para empezar: si un A3 te lleva justo el doble, haz caso a tu reloj.

## Cuánto quieres ganar por hora

Es la única cifra que de verdad decides tú. Para no inventarla:

1. **Mira cuánto necesitas al mes,** contando material, alquiler y lo que se lleven los impuestos.
2. **Cuenta las horas que cobras,** no las que trabajas. Contestar mensajes, hacer fotos y empaquetar no te lo paga nadie. Si trabajas 40 horas a la semana, es normal cobrar unas 20.
3. **Divide.** Si necesitas 1.200 al mes y cobras 80 horas, son 15 la hora.

Si estás empezando y tardas el triple que alguien con práctica, no cobres el triple: cuenta las horas que tardarás cuando le cojas el ritmo. Lo que falta es aprendizaje, y eso no lo paga el cliente. Pero **tampoco lo hagas por debajo del material y de un sueldo mínimo:** a ese precio te llenarás de encargos que no querrás hacer.

## Dibujo digital: se cobra por cuánto se ve

En digital el tamaño da igual. Lo que cambia el trabajo es si haces un busto, medio cuerpo o cuerpo entero, y si lleva fondo. Un fondo con perspectiva puede llevar más tiempo que el personaje: por eso en la lista vale el triple que un busto. Si tus fondos son un color liso, no los cobres.

Di siempre qué entregas: el archivo, a qué tamaño y en qué formato.

## Un retrato para casa y un dibujo para una marca no valen lo mismo

Quien te encarga un retrato lo cuelga en el salón. Una empresa gana dinero con tu dibujo: vende la camiseta, el disco o el libro. Por eso las agencias de ilustración no miran solo las horas. Preguntan **dónde se va a usar, en qué países y durante cuánto tiempo**, y con eso ponen el precio.

Si te escribe una empresa, pregunta esas tres cosas antes de dar una cifra. Y escribe en el presupuesto para qué puede usarlo. Lo que no pongas se discute después. En la [guía de derechos de autor](/guias/derechos-de-autor-artistas) tienes cómo se escribe.

## Antes de coger el lápiz

- [ ] La mitad pagada al empezar
- [ ] Una foto buena, no una captura de pantalla borrosa
- [ ] Tamaño, técnica y si lleva fondo, por escrito
- [ ] Cuántos cambios entran (dos pequeños es lo razonable)
- [ ] Para cuándo es, sobre todo si es un regalo
- [ ] Quién paga el envío y el marco

Enseña el boceto antes de entrar en los detalles. Cambiar un boceto son cinco minutos; cambiar un retrato terminado es hacerlo otra vez.

## Lo que te van a decir

- **«¿Solo por un dibujo a lápiz?»** → «Son seis horas de trabajo. Si quieres algo más pequeño, en A5 te sale por menos.»
- **«Es para un regalo, ¿me haces precio?»** → «Todos los encargos son para un regalo. El precio es este, y lo tendrás a tiempo.»
- **«Te etiqueto y te sale trabajo.»** → «Encantado de que me etiquetes. El precio es el mismo.»

¿Es un cuadro y no un dibujo? Tiene su propia cuenta: [cuánto cobrar por un cuadro](/guias/cuanto-cobrar-por-un-cuadro).
`,
  fuentes: [
    ['Cómo poner precio a las obras de arte, Format', 'https://www.format.com/es/magazine/resources/art/how-to-price-your-art/'],
    ['Guía para encargos privados de la agencia Illustration X (PDF)', 'https://media.illustrationx.com/mediastore/commissioning/illx_privatecommissionsguide_es.pdf'],
  ],
  relacionadas: ['cuanto-cobrar-por-un-cuadro', 'cuanto-cobrar-por-un-mural', 'cuadricula-para-dibujar', 'derechos-de-autor-artistas'],
};
