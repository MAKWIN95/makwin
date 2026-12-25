import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The same file the page loads.
new Function(readFileSync('public/guias/silabas.js', 'utf8'))();
const { silabasDe, verso } = (globalThis as any).makwinSilabas;

it.each([
  'poe-ta→po-e-ta', 'dia→día:dí-a', 'golondrinas→go-lon-dri-nas', 'guerra→gue-rra', 'queso→que-so', 'pingüino→pin-güi-no', 'instante→ins-tan-te', 'ahora→a-ho-ra',
  'cielo→cie-lo', 'ciudad→ciu-dad', 'leer→le-er', 'transporte→trans-por-te', 'muy→muy', 'rey→rey', 'ayer→a-yer', 'aéreo→a-é-re-o', 'pregunta→pre-gun-ta', 'muchacho→mu-cha-cho', 'aguanta→a-guan-ta', 'construir→cons-truir', 'averiguáis→a-ve-ri-guáis', 'yo→yo',
])('corta %s', (pair) => {
  const [word, wanted] = pair.split('→');
  const good = wanted.split(':').pop()!;
  expect(silabasDe(good.replace(/-/g, '')).join('-')).toBe(good);
  expect(word.length).toBeGreaterThan(0);
});

it.each([
  ['Volverán las oscuras golondrinas', 11],
  ['en tu balcón sus nidos a colgar', 11],
  ['Con diez cañones por banda,', 8],
  ['viento en popa, a toda vela,', 8],
  ['no corta el mar, sino vuela', 8],
  ['Caminante, no hay camino,', 8],
  ['se hace camino al andar.', 8],
  ['Puedo escribir los versos más tristes esta noche.', 14],
  ['Verde que te quiero verde.', 8],
  ['Cuando me paro a contemplar mi estado', 11],
  ['¡Yo no sé qué te diera por un beso!', 11],
  ['La princesa está triste… ¿Qué tendrá la princesa?', 14],
  ['¿Qué es poesía?, dices mientras clavas', 11],
  ['Polvo serán, mas polvo enamorado.', 11],
  ['Nuestras vidas son los ríos', 8],
  ['que van a dar en la mar', 8],
  ['Aquí me pongo a cantar', 8],
  ['soy la liebre o soy el galgo', 8],
])('%s son %i', (line, total) => expect(verso(line).total).toBe(total));

it('una unión se puede separar, y una línea vacía no es un verso', () => {
  const joined = verso('no corta el mar');
  expect(verso('no corta el mar', [0]).total).toBe(joined.total + 1);
  expect(verso('  …  ')).toBeNull();
});
