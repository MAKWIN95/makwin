import { describe, expect, it } from 'vitest';
import { isProse } from '../../client/lib/poem-fonts';
import { findBlockedTerms } from '../../server/lib/moderation-text';
import { maxText } from '../../shared/work-text';

describe('poems and stories', () => {
  it('reads paragraphs from the left and verses in the middle', () => {
    expect(isProse('Volverán las oscuras golondrinas\nen tu balcón sus nidos a colgar')).toBe(false);
    expect(isProse('Cuando despertó, la casa seguía llena de agua y nadie en el pueblo recordaba haber tenido nunca una ventana que diese al mar.')).toBe(true);
    expect(isProse(null)).toBe(false);
  });

  it('has room for a whole short story, checked quickly', () => {
    expect(maxText('poema')).toBe(20_000);
    expect(maxText('pintura')).toBe(5_000);
    const story = 'La mujer del faro contaba las olas despacio, una a una, hasta dormirse. '.repeat(280).slice(0, 20_000);
    const start = performance.now();
    expect(findBlockedTerms(story)).toEqual([]);
    expect(performance.now() - start).toBeLessThan(1500);
  });
});
