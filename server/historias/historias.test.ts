import { describe, expect, it } from 'vitest';
import { HISTORIAS } from './indice';
import { historiasEn } from './pagina';
import { PREGUNTAS, type Historia } from './tipos';

const prueba: Historia = {
  slug: 'azotea-ana', obra: { titulo: 'Azotea <1>', ano: '2026', tecnica: 'Óleo sobre tabla', imagen: 'https://media.makwin.art/u/1.jpg', ancho: 900, alto: 1200 },
  artista: { nombre: 'Ana', usuario: 'ana', frase: 'Pinta azoteas.' }, entrada: 'Una azotea en agosto.',
  preguntas: PREGUNTAS.map((p) => ({ p, r: 'Uno.\n\nDos.' })), publicada: '2027-01-02', permiso: '2027-01-01',
};

describe('historias de una obra', () => {
  it('sin historias no existe', () => expect(historiasEn('/historias', { cerrada: true }, [])).toBeNull());
  it('una historia: la obra entera, sus palabras y su perfil cuando la web está abierta', () => {
    const html = historiasEn('/historias/azotea-ana', { cerrada: false }, [prueba])!.html;
    expect(html).toContain('<h1>Azotea &lt;1&gt;</h1>');
    expect(html).toContain('<p>Uno.</p>\n<p>Dos.</p>');
    expect(html).toContain('href="/u/ana"');
    expect(html).toContain('<meta property="og:image" content="https://media.makwin.art/u/1.jpg" />');
    expect(historiasEn('/historias/azotea-ana', { cerrada: true }, [prueba])!.html).not.toContain('href="/u/ana"');
    expect(historiasEn('/historias/otra', { cerrada: true }, [prueba])!.status).toBe(404);
  });
  it('un poema se lee entero, sin foto', () => {
    const { imagen, ancho, alto, ...obra } = prueba.obra;
    const poema = { ...prueba, obra: { ...obra, poema: 'Uno\ndos\n\ntres' } };
    const html = historiasEn('/historias/azotea-ana', { cerrada: true }, [poema])!.html;
    expect(html).toContain('<blockquote class="poema"><p>Uno<br />dos</p>\n<p>tres</p></blockquote>');
    expect(html).toContain('compartir.png');
    expect(html).not.toContain('undefined');
    expect(historiasEn('/historias', { cerrada: true }, [poema])!.html).not.toContain('undefined');
  });
  it.each(HISTORIAS.map((h) => [h.slug, h] as const))('%s tiene el permiso y está completa', (_, h) => {
    expect(h.permiso <= h.publicada).toBe(true);
    expect(h.preguntas.length).toBeGreaterThanOrEqual(3);
    expect(!!(h.obra.imagen || h.obra.poema || h.obra.audio)).toBe(true);
    if (h.obra.imagen) expect(h.obra.ancho! * h.obra.alto!).toBeGreaterThan(0);
  });
});
