import type { Guia } from '../tipos';

export const cuantoCobrarCuadro: Guia = {
  slug: 'cuanto-cobrar-por-un-cuadro',
  grupo: 'vender',
  titulo: 'Cuánto cobrar por un cuadro pintado a mano (con calculadora)',
  corto: 'Poner precio a un cuadro',
  descripcion: 'Una tabla de precios por medidas, de 20 × 30 a 100 × 150 cm, y una calculadora con tus horas y tus materiales. Y qué cambia si lo vende una galería.',
  creada: '2026-12-25',
  actualizada: '2026-12-26',
  texto: `
No hay una tarifa oficial para los cuadros. Lo que sí hay son dos cuentas que te sacan de dudas: **cuánto te ha costado hacerlo** y **cuánto se paga por cuadros parecidos al tuyo**. La primera te dice el precio por debajo del cual pierdes dinero. La segunda, el precio que tiene sentido pedir.

{{calculadora}}

## Precios de ejemplo por medidas

Son el resultado de la regla del tamaño, (alto + ancho) × tu cifra, con tres cifras distintas. No son precios de mercado: busca primero tu cifra, un poco más abajo.

| Medidas | Con 2 € | Con 4 € | Con 6 € |
|---|---|---|---|
| 20 × 30 cm | 100 € | 200 € | 300 € |
| 30 × 40 cm | 140 € | 280 € | 420 € |
| 40 × 50 cm | 180 € | 360 € | 540 € |
| 50 × 70 cm | 240 € | 480 € | 720 € |
| 60 × 80 cm | 280 € | 560 € | 840 € |
| 80 × 100 cm | 360 € | 720 € | 1.080 € |
| 100 × 150 cm | 500 € | 1.000 € | 1.500 € |

Si con tu cifra no cubres las horas y el material, el precio es el de las horas.

## Cómo funciona la calculadora

Te da el mayor de estos dos precios y lo redondea hacia arriba. Si no sabes por cuánto se venden cuadros parecidos, usa solo el primero.

### Lo mínimo para no perder

Horas × lo que quieres ganar por hora + materiales.

Si has tardado 12 horas, quieres ganar 12 € la hora y has gastado 35 € en lienzo y pintura: 12 × 12 + 35 = **179 €**. Por debajo de eso, estás pagando tú por vender.

Cuenta también lo que no se ve: preparar el lienzo, hacer las fotos, escribir al comprador y embalar.

### El precio por tamaño

Casi todos los artistas que venden a menudo usan una regla para que sus precios tengan sentido entre sí: suman el alto y el ancho en centímetros y lo multiplican por una cifra propia.

(alto + ancho) × tu cifra = precio

Con una cifra de 4 €, un cuadro de 50 × 70 cm sale a (50 + 70) × 4 = **480 €**.

**¿De dónde sale tu cifra?** De una venta real. Coge un cuadro que hayas vendido, o uno vendido por alguien con un recorrido parecido al tuyo, y divide su precio entre la suma de sus medidas. Si se vendió a 300 € y medía 40 × 60 cm, tu cifra es 300 ÷ 100 = 3 €.

> ¿Por qué se suma en vez de multiplicar alto por ancho? Porque con la superficie los precios se disparan: un cuadro del doble de alto y de ancho costaría cuatro veces más. Sumando, cuesta el doble.

### Si los dos números no se parecen

Si pones los dos datos, puede pasar esto:

- **El mínimo sale más alto que el precio por tamaño.** Tardas mucho para ese formato, o tu cifra se ha quedado baja. Puedes pintar más suelto, trabajar en más grande o subir la cifra.
- **El precio por tamaño sale mucho más alto.** Buena señal. Quédate con el del tamaño: a quien compra le da igual si tardaste tres horas o treinta.

## Si lo vende otro, su parte va dentro del precio

Las galerías y las webs de venta se quedan un porcentaje. En las galerías es habitual que sea la mitad, y hay webs que cobran lo mismo: Singulart, por ejemplo, se queda el 50 % de cada venta, además de una cuota al mes.

Para que a ti te lleguen 300 € cuando el otro se queda el 50 %, el cuadro tiene que costar 600 €: 300 ÷ (1 − 0,50).

**El precio al público debe ser el mismo en todas partes.** Si en la galería cuesta 600 € y por mensaje lo das a 300 €, la galería dejará de trabajar contigo y el comprador se sentirá engañado.

## Cinco reglas para no arrepentirte

1. **Tu tiempo cuenta desde el primer cuadro.** Aunque estés empezando, aunque lo pases bien pintando.
2. **Es más fácil subir que bajar.** Empieza por un precio que puedas mantener. Bajarlo molesta a quien ya te compró.
3. **Sube poco y a menudo.** Un 10 % cuando vendas casi todo lo que enseñas, no el doble de golpe.
4. **Mismo tamaño, mismo precio.** Que uno te guste más no lo hace más caro. Si le tienes mucho cariño, no lo vendas.
5. **El marco, aparte.** Di siempre si va incluido.

## Qué responder cuando te piden rebaja

- **«¿Me lo dejas en 100?»** → «Ese es su precio. Si quieres gastar 100, tengo dibujos de ese precio. ¿Te los enseño?»
- **«Hazlo gratis y te doy visibilidad.»** → «Ahora mismo solo hago encargos pagados. Cuando tengáis presupuesto, escríbeme.»
- **«Mi sobrino lo haría por menos.»** → No hace falta contestar.

Puedes hacer una excepción con alguien que te compra varios a la vez. Que sea por eso y que se note: «Son 480 cada uno; los dos, 860».

## Encargos: tres cosas por escrito

Un mensaje basta, pero que quede escrito:

- qué vas a hacer, de qué tamaño y para cuándo
- el precio y una señal antes de empezar (la mitad es lo más común)
- cuántos cambios entran en el precio

Con el cuadro, entrega un [certificado de autenticidad](/guias/certificado-de-autenticidad). Se rellena en un minuto y hace que la compra se sienta seria.

*Los impuestos dependen de tu caso. Si vas a vender con frecuencia, pregunta antes en un Punto de Atención al Emprendedor o a un gestor.*
`,
  guino: 'Ya tiene precio. Ahora le falta una pared donde la vean.',
  fuentes: [
    ['Cómo poner precio a tus obras, Skillshare', 'https://www.skillshare.com/es/blog/consejos-de-expertos-como-poner-precio-a-tus-obras-de-arte/'],
    ['Cómo poner precio a las obras de arte, Format', 'https://www.format.com/es/magazine/resources/art/how-to-price-your-art/'],
    ['Condiciones para artistas de Singulart (en inglés)', 'https://www.singulart.com/en/application'],
  ],
  relacionadas: ['cuanto-cobrar-por-un-dibujo', 'vender-cuadros-por-internet', 'certificado-de-autenticidad', 'medidas-de-lienzos'],
};
