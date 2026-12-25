export type GrupoGuia = 'crear' | 'ensenar' | 'vender' | 'proteger';

export interface Guia {
  slug: string;
  grupo: GrupoGuia;
  /** The page's own heading and title in search results. */
  titulo: string;
  /** How it is called in lists: what you will be able to do. */
  corto: string;
  descripcion: string;
  /** Days, AAAA-MM-DD. `actualizada` only changes when the text really does: search engines trust it. */
  creada: string;
  actualizada: string;
  texto: string;
  /** For the ones with a tool: the line that leads from it to MAKWIN. */
  guino?: string;
  /** Name and address of what was consulted. */
  fuentes: [string, string][];
  relacionadas: string[];
}
