import { describe, expect, it } from 'vitest';
import { findBlockedInComment, findBlockedTerms, hasLink } from './moderation-text.js';

const SLURS = ['nigger', 'nigga', 'Niggas', 'NIGGA!!', 'n1gger', 'n1gg4', 'niggaaa', 'ni99er', 'ni66a', 'n i g g e r', 'n.i.g.g.a', 'n-i-g-g-a', 'nig.ger', 'n*gger', 'n***a', 'nıgger', 'niqqa', 'nіgga', 'ni\u200bgga', 'n!gga', 'negrata', 'faggot', 'maric0n', 'eres un subnormal', 'spic'];
const INSULTS = ['gilipollas', 'G I L I P O L L A S', 'imbécil', 'idiota', 'hijo de puta', 'hijoputa', 'hdp', 'cabrón', 'eres una mierda', 'm1erda', 'p u t a', 'p.u.t.a', 'p*ta', 'put@', 'рuta', 'das asco', 'muérete', 'te voy a matar', 'kys', 'fuck you', 'asshole', 'bitch', 'caralho', 'pendejo', 'eres retrasado'];
const FINE = [
  'La silla parece que espera a alguien.', 'Qué negro tan profundo, precioso', 'Un cuadro negro sobre negro', 'Me encanta el Níger', 'Nigeria', 'Vengo de Níger', 'Qué guay!!', '¡Me muero de amor!', 'Me mata esta canción',
  'El tren llegó con retraso', 'Montenegro', 'Reputación', 'Disputa', 'computadora', 'Mari con su perro', 'Cono de luz', 'La perra duerme', 'Me recuerda a Dickinson', 'fotografía analógica', 'cumpleaños', 'Los nazis bombardearon Guernica',
  'Judith y la decapitación de Holofernes', 'Kike, te ha quedado genial', 'Pissarro', '¿Qué medida tiene? 50x70', '100% sí', 'A mí me gusta. Y a ti?', 'Bravo 👏👏', 'O sea, me encanta', 'y a mí 6 veces', 'Es de 1889 y sigue vivo', 'Le doy un 9!', 'a, e, i, o, u', 'R.E.M.', 'Me ha dejado sin palabras...', 'Vaya foca más bonita', 'Un payaso triste, me encanta', 'Está feo a propósito y funciona', '** precioso **', 'La asistenta', 'Qué bien pintas, macho',
];
const LINKS = ['mira www.algo.com', 'https://x.y', 'algo.com', 'mi web algo punto com', 'algo (dot) com', 'hola@correo.com', 'bit.ly/abc', 'sigueme en t.me/x', 'entra en algo.es', 'algo.es/obra'];
const NOT_LINKS = ['Me encanta. Es precioso', 'Me encanta.Es precioso', 'me encanta.es precioso', 'el punto es que me gusta', 'Bonito...de verdad', '3.5 metros', 'Sr. de la casa', 'Qué paz.', 'punto de fuga', 'el punto de fuga', '@marta qué bonito', 'Un punto de luz'];

describe('comments', () => {
  it.each(SLURS)('never lets through %s, in a comment or in a work', (text) => {
    expect(findBlockedInComment(text)).not.toEqual([]);
    expect(findBlockedTerms(text)).not.toEqual([]);
  });
  it.each(INSULTS)('stops %s', (text) => expect(findBlockedInComment(`Hola, ${text}`)).not.toEqual([]));
  it.each(FINE)('leaves alone: %s', (text) => {
    expect(findBlockedInComment(text)).toEqual([]);
  });
  it.each(LINKS)('sees the link in: %s', (text) => expect(hasLink(text)).toBe(true));
  it.each(NOT_LINKS)('sees no link in: %s', (text) => expect(hasLink(text)).toBe(false));
});
