/**
 * «Historia de una obra»: a real artist answers three questions about one work of theirs. Only with
 * their written yes to these exact words and pictures. Nothing here may ever be invented.
 */
export interface Historia {
  /** «ventana-de-la-cocina-marta-gil»: the work and who made it. */
  slug: string;
  obra: {
    titulo: string; ano: string; tecnica: string; medidas?: string; id?: string;
    /** The picture of a painting or a photo, or the cover of a song. A poem may have none. */
    imagen?: string; ancho?: number; alto?: number;
    /** The poem itself, or the song to listen to. */
    poema?: string; audio?: string;
  };
  artista: { nombre: string; usuario: string; lugar?: string; frase: string };
  /** One sentence that makes you want to read it, in the artist's own words when possible. */
  entrada: string;
  /** The artist's answers as they gave them; only typos are corrected. */
  preguntas: { p: string; r: string }[];
  /** Pictures of the process, if there are any. */
  proceso?: { imagen: string; ancho: number; alto: number; pie: string }[];
  /** The day it was published, and the day the artist said yes to it. */
  publicada: string;
  permiso: string;
}

/** Asked one first and two later, by message, so nobody is faced with a form. «ve» becomes «oye» or «nota» as the work asks. */
export const PREGUNTAS = [
  '¿Qué hay en ella que casi nadie ve?',
  '¿Qué estaba pasando en tu vida cuando la empezaste?',
  '¿Cuál fue la parte más difícil?',
];
