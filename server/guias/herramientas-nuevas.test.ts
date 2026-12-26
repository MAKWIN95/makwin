import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GUIAS } from './indice';
import { ARCHIVOS_NUEVOS, HERRAMIENTAS_NUEVAS } from './herramientas-nuevas';
import { paginaGuia } from './pagina';

// The same files the pages load; without a page they only leave their sums.
const root = globalThis as any;
for (const name of ['comun', 'cobrar', 'lienzos', 'imprimir']) new Function(readFileSync(`public/guias/${name}.js`, 'utf8'))();
const { lista, video, mural } = root.makwinCobrar;

describe('cuánto cobrar', () => {
  it('la lista sale de un solo dibujo', () => {
    const papel = lista({ digital: false, horas: 4, hora: 15, material: 4, empresa: 0 });
    expect(papel.map((f: any) => f.nombre)).toEqual(['A5', 'A4', 'A3', 'A2']);
    expect(papel[1].precios[0]).toBe(64);
    for (const fila of papel) expect([...fila.precios].sort((a, b) => a - b)).toEqual(fila.precios);
    const marca = lista({ digital: true, horas: 4, hora: 15, material: 4, empresa: 50 });
    expect(marca[0].precios[0]).toBe(90);
  });
  it('un vídeo de diez minutos con cuarenta grabados', () => {
    const v = video({ minutos: 10, bruto: 40, tipo: 'medio', hora: 15, horas: 0 });
    expect(v.horas).toBeCloseTo(8.8);
    expect(v.precio).toBeCloseTo(132);
    expect(video({ minutos: 10, bruto: 40, tipo: 'medio', hora: 15, horas: 5 }).precio).toBe(75);
    // Twice as long costs more, but not twice.
    const largo = video({ minutos: 20, bruto: 80, tipo: 'medio', hora: 15, horas: 0 }).precio;
    expect(largo).toBeGreaterThan(v.precio);
    expect(largo).toBeLessThan(v.precio * 2);
    expect(video({ minutos: 0, bruto: 0, tipo: 'medio', hora: 15, horas: 0 }).precio).toBe(0);
  });
  it('un mural cae dentro de lo que se paga en España', () => {
    const base = { alto: 2.5, ancho: 4, hora: 20, material: 8, boceto: 6, extras: 0, horas: 0 };
    for (const tipo of ['sencillo', 'medio', 'detallado']) {
      const m = mural({ ...base, tipo });
      expect(m.metros).toBe(10);
      expect(m.precio / m.metros).toBeGreaterThan(35);
      expect(m.precio / m.metros).toBeLessThan(150);
    }
    expect(mural({ ...base, tipo: 'medio', alto: 0 }).precio).toBe(0);
  });
});

describe('las tablas de ejemplo dicen lo mismo que la calculadora', () => {
  const { redondo } = root.makwinUtil;
  const filas = (slug: string) => [...GUIAS.find((g) => g.slug === slug)!.texto.matchAll(/^\| ([^|]+) \| ([\d.]+) € \| ([\d.]+) € \| ([\d.]+) € \|$/gm)]
    .map(([, que, ...precios]) => ({ que, precios: precios.map((p) => Number(p.replace('.', ''))) }));
  it('cuadro', () => {
    const tabla = filas('cuanto-cobrar-por-un-cuadro');
    expect(tabla).toHaveLength(7);
    for (const { que, precios } of tabla) {
      const [alto, ancho] = que.match(/\d+/g)!.map(Number);
      expect(precios).toEqual([2, 4, 6].map((k) => (alto + ancho) * k));
    }
  });
  it('dibujo', () => {
    const tabla = filas('cuanto-cobrar-por-un-dibujo');
    expect(tabla).toHaveLength(6);
    for (const { que, precios } of tabla) {
      expect(precios).toEqual([2, 4, 8].map((horas) => redondo(lista({ digital: false, horas, hora: 15, material: 4, empresa: 0 })
        .find((f: any) => que.startsWith(f.nombre)).precios[que.includes('dos caras') ? 1 : 0])));
    }
  });
  it('mural', () => {
    const tabla = filas('cuanto-cobrar-por-un-mural');
    expect(tabla).toHaveLength(4);
    for (const { que, precios } of tabla) {
      const [alto, ancho] = que.match(/([\d,]+)\s×\s([\d,]+)\sm/)!.slice(1).map((n) => Number(n.replace(',', '.')));
      expect(precios).toEqual(['sencillo', 'medio', 'detallado'].map((tipo) => redondo(mural({ alto, ancho, tipo, hora: 20, material: 8, boceto: 6, extras: 0, horas: 0 }).precio)));
    }
  });
});

describe('números y dinero', () => {
  const { lee, redondo, dinero, deAqui } = root.makwinUtil;
  it.each([['1.250,5', 1250.5], ['1,250.5', 1250.5], ['1.250', 1250], ['1,250', 1250], ['12.000.000', 12000000], ['2,5', 2.5], ['2.5', 2.5], ['0,75', 0.75], [' 35 € ', 35], ['hola', 0], ['-3', 0], ['', 0]])('lee «%s»', (texto, vale) => expect(lee(texto)).toBe(vale));
  it('redondea hacia arriba a cifras que se dicen', () => {
    expect([41.2, 183, 1013, 4120, 41320, 1230000].map(redondo)).toEqual([42, 185, 1020, 4150, 41500, 1250000]);
  });
  it('cada moneda se escribe como allí', () => {
    expect(dinero(1200, 'EUR')).toBe('1.200\u00a0€');
    expect(dinero(1200, 'MXN')).toBe('$\u00a01,200');
    expect(dinero(35000, 'COP')).toBe('$\u00a035.000');
    expect(['America/Mexico_City', 'America/Argentina/Cordoba', 'America/Bogota', 'America/Santiago', 'America/Lima', 'America/Sao_Paulo', 'America/New_York', 'Europe/Madrid', undefined].map(deAqui)).toEqual(['MXN', 'ARS', 'COP', 'CLP', 'PEN', 'BRL', 'USD', 'EUR', 'EUR']);
  });
});

describe('lienzos', () => {
  const { mira, TIENDA, FRANCES } = root.makwinLienzos;
  it('sabe si se vende hecho, de pie o tumbado', () => {
    expect(mira(70, 50).hecho).toBe(true);
    expect(mira(50, 70).hecho).toBe(true);
    expect(mira(73, 60)).toMatchObject({ hecho: true, frances: { numero: 20, serie: 0 } });
    expect(mira(52, 71)).toMatchObject({ hecho: false, cerca: [50, 70] });
  });
  it('encuentra las de la misma forma y no se nombra a sí misma', () => {
    expect(mira(30, 40).iguales).toContainEqual([60, 80]);
    expect(mira(30, 40).iguales).not.toContainEqual([30, 40]);
  });
  it('las medidas están bien escritas', () => {
    for (const [a, b] of TIENDA) expect(a).toBeLessThanOrEqual(b);
    for (const [, largo, f, p, m] of FRANCES) expect(largo > f && f > p && p > m).toBe(true);
  });
});

describe('imprimir', () => {
  const { dpi, nota, tamano } = root.makwinImprimir;
  it('cuenta los puntos sin que importe cómo está girada', () => {
    expect(Math.round(dpi(4000, 3000, 21, 29.7))).toBe(342);
    expect(dpi(3000, 4000, 21, 29.7)).toBe(dpi(4000, 3000, 21, 29.7));
    expect(Math.round(tamano(4000, 300))).toBe(34);
    expect(nota(dpi(4000, 3000, 10, 15), 15)).toBe(2);
    expect(nota(dpi(1600, 1200, 50, 70), 70)).toBe(0);
  });
});

it('cada herramienta está en una guía, y su página carga lo suyo', () => {
  for (const name of Object.keys(HERRAMIENTAS_NUEVAS)) {
    const guia = GUIAS.find((g) => g.texto.includes(`{{${name}}}`))!;
    const html = paginaGuia(guia, { cerrada: true });
    expect(html).toContain('/guias/nuevas.css');
    expect(html.indexOf('/guias/comun.js')).toBeGreaterThan(0);
    // The shared one goes before the one that uses it.
    const suyos = ARCHIVOS_NUEVOS.filter((f) => f.endsWith('.js') && html.includes(f));
    expect(suyos.length).toBe(2);
    for (const [, id] of html.matchAll(/ for="([^"]+)"/g)) expect(html).toContain(` id="${id}"`);
  }
});
