import type { Guia } from '../tipos';

export const certificado: Guia = {
  slug: 'certificado-de-autenticidad',
  grupo: 'vender',
  titulo: 'Certificado de autenticidad de una obra de arte: plantilla para rellenar',
  corto: 'Hacer un certificado de autenticidad',
  descripcion: 'Rellena los datos de tu obra y descarga el certificado en PDF, listo para firmar. Y qué debe llevar para que sirva.',
  creada: '2026-12-25',
  actualizada: '2026-12-25',
  texto: `
El certificado de autenticidad es una hoja firmada en la que dices: esta obra la he hecho yo, es esta y no otra. Acompaña al cuadro cuando cambia de manos. Si eres quien ha hecho la obra, **lo firmas tú**: no necesitas a nadie más.

{{certificado}}

## Qué tiene que llevar

- **Tu nombre,** y tu nombre artístico si firmas con él.
- **El título y el año** de la obra.
- **La técnica y el soporte:** óleo sobre lienzo, acuarela sobre papel.
- **Las medidas,** siempre alto × ancho, en centímetros. Si tiene fondo, al final.
- **Una foto de la obra.** Es lo que une la hoja con el cuadro.
- **Si es única o parte de una tirada.** En una serie, el número: 3/30.
- **Dónde está la firma:** delante, abajo a la derecha, detrás.
- **La fecha y tu firma a mano.** Sin firma es solo un papel impreso.

En España ninguna ley te obliga a usar un modelo concreto. Lo que le da valor es que los datos encajen con la obra y que puedas responder por ellos.

## Cómo usarlo bien

1. **Imprime dos iguales y firma los dos.** Uno va con la obra y el otro te lo quedas.
2. **Usa papel grueso,** de unos 200 gramos. Se nota al cogerlo.
3. **No lo pegues al cuadro.** Dalo en un sobre: si se pierde el cuadro, que no se pierda el papel.
4. **Numera tus certificados** y apunta en una lista a quién le vendiste cada obra. Dentro de diez años te alegrarás.
5. **No lo mandes por correo electrónico en un archivo que se pueda cambiar.** El que vale es el firmado a mano.

## Láminas, fotos y esculturas: cuántas copias son «originales»

En las obras con varias copias, el certificado tiene que decir cuántas hay. La ley española del IVA pone un límite para considerarlas objetos de arte:

| Obra | Copias como máximo | Condición |
|---|---|---|
| Fotografía | 30 en total, sumando todos los tamaños | Firmadas y numeradas |
| Grabado, estampa o litografía | 200 | Hechas a partir de láminas trabajadas a mano |
| Escultura fundida | 8 | Controladas por ti o tus herederos |

Puedes vender más copias de una lámina, claro. Solo que entonces es una reproducción y hay que decirlo así.

**Cuando digas un número, cúmplelo.** Si vendes una foto como «1 de 30», no puede haber una treinta y una.

## Lo que el certificado no hace

- **No cede tus derechos.** Quien compra el cuadro se lleva el cuadro, no el permiso para hacer camisetas con él. Lo contamos en la [guía de derechos de autor](/guias/derechos-de-autor-artistas).
- **No es una tasación.** Dice de quién es la obra, no cuánto vale. Por eso el precio va en la factura o en el recibo.
- **No sirve para obras de otros.** Si has heredado un cuadro antiguo, quien puede certificarlo es un experto en ese artista o quien gestione su legado.
`,
  guino: 'La obra ya tiene su papel. También puede tener su sitio.',
  fuentes: [
    ['Ley 37/1992 del IVA, artículo 136: qué se considera objeto de arte (BOE)', 'https://www.boe.es/buscar/act.php?id=BOE-A-1992-28740'],
  ],
  relacionadas: ['cuanto-cobrar-por-un-cuadro', 'firmar-un-cuadro', 'ficha-tecnica-obra'],
};
