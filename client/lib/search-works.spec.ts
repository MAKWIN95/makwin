import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/supabase', () => ({ supabase: {} }));
import { asCard, matches, patternFor } from './search-works';

const work = { title: 'Óleo de la mañana', hashtags: ['Retrato'], work_type: 'pintura', profiles: { username: 'marta', display_name: 'Marta Núñez' } };

describe('buscar en el muro', () => {
  it('no distingue tildes ni mayúsculas, en el título, el nombre y las etiquetas', () => {
    for (const term of ['oleo', 'ÓLEO', 'manana', 'nunez', 'MARTA', 'retr']) expect(matches(work, term, ''), term).toBe(true);
    expect(matches(work, 'acuarela', '')).toBe(false);
    expect(matches(work, 'oleo', 'poema')).toBe(false);
    expect(matches(work, '', 'pintura')).toBe(true);
  });
  it('lo que se escribe nunca cambia la pregunta a la base', () => {
    expect(patternFor('Óleo')).toBe('_l__');
    expect(patternFor('x"),id.not.is.null,(a%_*\\')).not.toMatch(/["%*\\(),]/);
    expect(patternFor('"%()"')).toBe('');
  });
  it('una tarjeta conserva su artista', () => {
    expect(asCard({ id: '1', title: 'a', hashtags: null, profiles: { id: 'u', username: 'marta', display_name: null, avatar_url: null, is_banned: false } })).toMatchObject({ hashtags: [], profiles: { username: 'marta', is_banned: false } });
  });
});
