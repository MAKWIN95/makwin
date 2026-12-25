/**
 * «Historia de una obra»: a real artist answers five questions about one work of theirs. Only with
 * their written yes to these exact words and pictures. Nothing here may ever be invented.
 */
export interface Historia {
  /** «ventana-de-la-cocina-marta-gil»: the work and who made it. */
  slug: string;
  obra: { titulo: string; ano: string; tecnica: string; medidas?: string; imagen: string; ancho: number; alto: number; id?: string };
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

/** The same five for everyone, so they can be answered from the phone in ten minutes. */
export const PREGUNTAS = [
  '¿Qué estaba pasando en tu vida cuando la empezaste?',
  '¿Cuál fue la parte más difícil?',
  '¿Qué hay en ella que casi nadie ve?',
  '¿Cuándo supiste que estaba terminada?',
  '¿Qué te gustaría que hiciera quien la mira?',
];
