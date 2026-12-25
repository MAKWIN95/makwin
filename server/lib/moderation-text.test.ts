import { describe, expect, it } from 'vitest';
import { findBlockedTerms } from './moderation-text.js';

describe('findBlockedTerms', () => {
  it('lets ordinary artistic text through', () => {
    for (const text of [
      'Paisaje al atardecer con cono de luz sobre el mar',
      'Un poema sobre la casa de mi abuela y las pollitas del corral',
      'Before summer ends, a song about leaving home',
      'Óleo sobre lienzo, técnica mixta. Inspirado en Picasso.',
      'Te acompañaré hasta que amanezca',
      'La assassin creed class on the classic Scunthorpe road',
    ]) {
      expect(findBlockedTerms(text), text).toEqual([]);
    }
  });

  it('catches Spanish terms with accents, capitals and tricks', () => {
    expect(findBlockedTerms('Vídeo PORNOGRAFÍA gratis')).not.toEqual([]);
    expect(findBlockedTerms('p0rno gratis')).not.toEqual([]);
    expect(findBlockedTerms('pooorno')).not.toEqual([]);
    expect(findBlockedTerms('Enseño el coño')).not.toEqual([]);
    expect(findBlockedTerms('heil  hitler')).not.toEqual([]);
  });

  it('catches English terms', () => {
    expect(findBlockedTerms('free porn here')).not.toEqual([]);
    expect(findBlockedTerms('kill yourself')).not.toEqual([]);
  });

  it('lets the colour through but not the insults', () => {
    expect(findBlockedTerms('Cisne negro')).toEqual([]);
    expect(findBlockedTerms('Fondo Negro y blanco')).toEqual([]);
    expect(findBlockedTerms('negro de mierda')).not.toEqual([]);
    expect(findBlockedTerms('negrata')).not.toEqual([]);
    expect(findBlockedTerms('nigger')).not.toEqual([]);
  });

  it('does not hold everyday Spanish words that hide an English insult', () => {
    for (const text of [
      'Fotografía analógica en 35 mm', '#fotografiaanalogica #analogico', 'Para el cumpleaños de mi madre', 'Cúmplelo', 'Un análisis del color, analizando la luz',
      'Los anales de la ciudad', 'Concierto para fagot', 'Inspirado en Pissarro', 'Después de leer a Emily Dickinson #emilydickinson', 'Retrato de Kike',
      'Acompáñala hasta la puerta', 'Moby Dick, la ballena', 'El retardo de la cinta', 'Summa cum laude',
    ]) {
      expect(findBlockedTerms(text), text).toEqual([]);
    }
    expect(findBlockedTerms('anal sex')).not.toEqual([]);
    expect(findBlockedTerms('cum shot')).not.toEqual([]);
    expect(findBlockedTerms('suck my dick')).not.toEqual([]);
    expect(findBlockedTerms('faggot')).not.toEqual([]);
  });

  it('handles empty text', () => {
    expect(findBlockedTerms('')).toEqual([]);
  });
});
