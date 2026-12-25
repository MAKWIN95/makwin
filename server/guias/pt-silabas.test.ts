import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The same file the page loads.
new Function(readFileSync('public/guias/pt-silabas.js', 'utf8'))();
const { silabasDe, verso } = (globalThis as any).makwinSilabasPt;

it.each([
  'pal-mei-ras', 'sa-bi-á', 'co-ra-ção', 'ca-ir', 'ru-im', 'ra-iz', 'ra-i-nha', 'sa-ú-de', 'sa-í-da', 'pa-ís', 'gló-ria', 'á-gua', 'má-goa', 'his-tó-rias', 'po-e-si-a', 'lu-a',
  'cri-an-ça', 'a-rei-a', 'prai-a', 'mui-to', 'quei-jo', 'guer-ra', 'qua-dro', 'lín-gua', 'mi-nha', 'fo-lha', 'chu-va', 'car-ro', 'pás-sa-ro', 'nas-cer', 'mãe', 'le-ões', 'põe', 'mãos',
  'sau-da-de', 'trans-por-te', 'com-ple-ta-men-te', 'fei-ra', 'a-in-da', 'vi-o-lão', 'cha-péu', 'he-rói', 'di-a', 'bra-si-lei-ro', 'lí-rio', 'vo-o', 'i-guais',
])('corta %s', (boa) => expect(silabasDe(boa.replace(/-/g, '')).join('-')).toBe(boa));

it.each([
  // Gonçalves Dias
  ['Minha terra tem palmeiras,', 7], ['Onde canta o Sabiá;', 7], ['As aves, que aqui gorjeiam,', 7], ['Não gorjeiam como lá.', 7], ['Meu canto de morte,', 5], ['Guerreiros, ouvi:', 5],
  // Camões
  ['Amor é fogo que arde sem se ver;', 10], ['É ferida que dói e não se sente;', 10], ['É um contentamento descontente;', 10], ['As armas e os barões assinalados', 10],
  ['Que da ocidental praia Lusitana', 10], ['Alma minha gentil, que te partiste', 10],
  // Pessoa
  ['Finge tão completamente', 7], ['Que chega a fingir que é dor', 7], ['A dor que deveras sente.', 7], ['Ó mar salgado, quanto do teu sal', 10], ['São lágrimas de Portugal!', 8], ['Meu coração aberto', 6],
  // Bilac
  ['Ora (direis) ouvir estrelas! Certo', 10], ['Última flor do Lácio, inculta e bela,', 10],
  // Alphonsus de Guimaraens
  ['Quando Ismália enlouqueceu,', 7], ['Pôs-se na torre a sonhar...', 7], ['Viu uma lua no céu,', 7], ['Viu outra lua no mar.', 7],
])('%s tem %i', (linha, total) => expect(verso(linha).total).toBe(total));

it('apóstrofo, hífen e vogal repetida', () => {
  expect(verso("Um não sei quê, que nasce d'alma").sobram).toBe(1);
  expect(silabasDe('alma')).toHaveLength(2);
  expect(verso('Quem não pode experimentar').total).toBe(verso('Quem não pode experimentá-lo').total);
  expect(verso("d'ouro").pedacos.map((p: any) => p.partes[0].t)).toEqual(["d'ou", 'ro']);
  expect(verso('Já a manhã').total).toBe(3);
});

it('uma união pode ser separada, e uma linha vazia não é verso', () => {
  expect(verso('canta o sabiá', [0]).total).toBe(verso('canta o sabiá').total + 1);
  // Pessoa reads «se‿a | alma»: a tap away.
  expect(verso('Se a alma não é pequena.', [1]).total).toBe(7);
  expect(verso(' … ')).toBeNull();
});
