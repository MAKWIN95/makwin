import type { Guia } from '../guias/tipos';

/** A guide in English. `es` is the Spanish page about the same thing, whose scene it also wears. */
export type GuiaEn = Guia & { es: string };
