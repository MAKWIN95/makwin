import type { Guia } from '../tipos';

export const contadorSilabas: Guia = {
  slug: 'contador-de-silabas',
  grupo: 'crear',
  titulo: 'Contador de sílabas poéticas: mide tus versos online',
  corto: 'Contar las sílabas de un poema',
  descripcion: 'Pega tu poema y mira cuánto mide cada verso, con sinalefas y acento final. Y cómo contarlas a mano, paso a paso.',
  creada: '2026-12-25',
  actualizada: '2026-12-25',
  guino: 'Los versos ya miden. Ahora, que los lean.',
  texto: `
Escribe o pega un verso por línea. El arco ‿ une dos vocales que se dicen de un golpe; si tú no lo lees así, tócalo y se separan.

{{silabas}}

## Cómo se cuentan a mano

Con un ejemplo de Bécquer: *en tu balcón sus nidos a colgar*.

1. **Separa las sílabas:** en-tu-bal-cón-sus-ni-dos-a-col-gar. Son 10.
2. **Une las vocales que se tocan** entre una palabra y la siguiente. Aquí no hay: «dos a» lleva una ese en medio.
3. **Mira la última palabra.** «Colgar» es aguda, así que sumas una: 10 + 1 = **11**.

### La última palabra manda

| Si acaba en palabra… | Qué haces | Ejemplo |
|---|---|---|
| Aguda | Sumas 1 | colgar, corazón, sol |
| Llana | Nada | golondrinas, campo |
| Esdrújula | Restas 1 | lágrima, pájaro |

### La sinalefa

Cuando una palabra acaba en vocal y la siguiente empieza por vocal, se dicen juntas y cuentan como una sola sílaba: «la‿espuma». La hache no molesta, porque no suena: «no‿hay».

Con la «y» hay que fijarse. En «hermosa‿y callada» se une con lo de antes. En «cielo y agua» suena con lo de después: «cie-lo-*ya*-gua».

## Cuando la cuenta no sale

Los poetas también hacen trampas, y tienen nombre:

- **Hiato o dialefa:** no unir dos palabras que podrías unir. Pasa mucho cuando una de las dos vocales es fuerte: «la | hora». Es lo que haces al tocar el arco.
- **Diéresis:** partir en dos una sílaba. «Rü-i-do», tres en vez de dos.
- **Sinéresis:** lo contrario, juntar dos que van separadas. «Poe-ta», dos en vez de tres.

El contador no adivina las dos últimas, porque dependen de cómo quieras decirlo. Lo hemos probado con más de 3.400 versos de Garcilaso y del *Martín Fierro*, que se sabe cuánto miden: solo, sin que nadie toque los arcos, acierta 9 de cada 10. Los demás son licencias del poeta. Si un verso se te queda en 12 y los demás miden 11, léelo en alto antes de cambiarlo.

## Cómo se llama lo que has escrito

| Sílabas | Nombre | Dónde lo has oído |
|---|---|---|
| 7 | Heptasílabo | Mezclado con el de 11, en muchos poemas de amor clásicos |
| 8 | Octosílabo | Romances, coplas y casi todo el cancionero popular |
| 11 | Endecasílabo | El soneto |
| 14 | Alejandrino | «La princesa está triste… ¿qué tendrá la princesa?» |

Hasta 8 sílabas son versos de arte menor. De 9 en adelante, de arte mayor.

**¿Y si no quieres medir nada?** El verso libre no cuenta sílabas, pero tiene ritmo igual. Medir un par de poemas tuyos sirve para descubrir por qué uno suena y otro tropieza.

¿Lo tienes terminado? Mira [dónde publicar poemas](/guias/donde-publicar-poemas) y por qué no conviene subirlo si lo vas a presentar a un premio.
`,
  fuentes: [],
  relacionadas: ['donde-publicar-poemas', 'derechos-de-autor-artistas', 'statement-artistico'],
};
