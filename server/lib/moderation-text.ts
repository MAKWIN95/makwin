import { DataSet, RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';

// Text filter for titles, descriptions, lyrics and tags. A match never deletes
// anything: it only sends the work to the admin panel for a human decision.
// "negro" is an everyday colour in Spanish, so only its insulting uses are blocked.
const dataset = new DataSet<{ originalWord: string }>()
  .addAll(englishDataset)
  .removePhrasesIf((phrase) => phrase.metadata?.originalWord === 'negro');
const english = new RegExpMatcher({ ...dataset.build(), ...englishRecommendedTransformers });

// Written like normalizeText leaves them: lowercase, no accents, "ñ" kept.
const SPANISH_AND_EXTRA_TERMS = [
  // Sexual
  'porno', 'pornografia', 'pornografica', 'pornografico', 'xxx', 'follar', 'follando', 'follame', 'polla', 'pollas',
  'coño', 'tetas', 'mamada', 'mamadas', 'masturbar', 'masturbacion', 'masturbandose', 'felacion', 'orgia', 'orgias',
  'puta', 'putas', 'puto', 'putos', 'zorra', 'zorras', 'desnudos integrales', 'onlyfans', 'sexo explicito', 'nudes',
  // Minors
  'pedofilia', 'pedofilo', 'pedofila', 'pederasta', 'pedophile', 'pedophilia', 'child porn', 'loli', 'lolicon', 'shota',
  // Hate
  'nazi', 'nazis', 'heil hitler', 'maricon', 'maricones', 'negrata', 'negratas', 'sudaca', 'sudacas', 'moro de mierda', 'negro de mierda', 'negra de mierda',
  // Violence and self-harm
  'gore', 'snuff', 'decapitacion', 'decapitar', 'descuartizar', 'descuartizado', 'beheading', 'dismembered',
  'matate', 'suicidate', 'kill yourself',
];

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's' };

export function normalizeText(text: string): string {
  // "ñ" is a different letter, not an accent: "coño" must never read as "cono" (cone).
  return text
    .toLowerCase()
    .replace(/ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[013457@$]/g, (char) => LEET[char])
    .replace(/\u0001/g, 'ñ');
}

// Every letter may repeat ("pooorno") and multi-word terms allow any spacing.
const SPANISH_PATTERN = new RegExp(
  `(?<![a-z])(?:${SPANISH_AND_EXTRA_TERMS.map((term) =>
    term
      .split(' ')
      .map((word) => word.split('').map((letter) => `${letter}+`).join(''))
      .join('[\\s._-]+'),
  ).join('|')})(?![a-z])`,
  'g',
);

// Everyday Spanish words and names of artists that hide an English insult: «cumpleaños»,
// «fotografía analógica», «Pissarro». The English list must not see them (until v1.1.57 each
// one sent the work to wait for a person, and a portfolio could not even be saved).
const ORDINARY_WORDS = new RegExp(
  `(?<![a-z])(?:${[
    'cumpl[a-z]*', 'cum laude', 'analis[a-z]*', 'analit[a-z]*', 'analiz[a-z]*', 'analog[a-z]*', 'anales',
    'fagot(?:e?s|istas?)?', 'retard(?:ar|os?|an?|ando|ad[oa]s?)', 'semental(?:es)?', 'bestial(?:es|mente)?', 'incestos?', 'bastard[oa]s?',
    'moby dick', 'kikes?', 'pussy riot', 'john lee hooker', 'scat jazz', 'jazz scat', '[a-z]{2,}anal[ao]s?',
  ].join('|')})(?![a-z])|dickinson|pissarro|cumplean|analog|analis|analiz`,
  'g',
);
const forEnglish = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(ORDINARY_WORDS, ' ');

// ---------- Words written to slip past ----------

/** Letters from other alphabets and digits that pass for ours: «nıgga», «ni99er», «рuta». */
const DISGUISES: Record<string, string> = {
  'ı': 'i', 'і': 'i', 'ⅰ': 'i', '|': 'i', '!': 'i', 'а': 'a', 'α': 'a', 'е': 'e', 'ε': 'e', 'о': 'o', 'ο': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'т': 't', 'к': 'k', 'ɡ': 'g',
  '6': 'g', '8': 'b', '9': 'g', '2': 'z', '+': 't', '€': 'e',
};

/** The text as an ill-meaning reader would hear it. A «*» stays: it stands for any letter. */
function unmask(text: string): string {
  const plain = normalizeText(text.normalize('NFKC').replace(/[\u200b-\u200f\u00ad\u2060\ufeff]/g, ''))
    // Punctuation at the end of a word is punctuation: «¡Qué guay!» has no i.
    .replace(/[!|+€2698ıіⅰаαеεоοрсухткɡ]+(?=[\p{L}*])|(?<=[a-z])[269]+(?![\w*])/gu, (run) => [...run].map((char) => DISGUISES[char] ?? char).join(''));
  // Letters one by one, «p u t a» or «p.u.t.a», are one word.
  return plain.replace(/(?<![a-zñ*])[a-zñ*](?:[\s._,\-]+[a-zñ*](?![a-zñ*])){2,}/g, (run) => run.replace(/[\s._,\-]+/g, ''))
    .replace(/(?<=[a-zñ])[._\-]+(?=[a-zñ])/g, (dots, at: number, whole: string) => (/[a-zñ]{4}$/.test(whole.slice(0, at)) ? dots : ''));
}

const patternOf = (terms: string[]) => new RegExp(
  `(?<![a-zñ*])(?:${terms.map((term) => term.split(' ').map((word) => [...word].map((letter, i) => (i ? `[${letter}*]+` : `${letter}+`)).join('')).join('\\s+')).join('|')})(?![a-zñ*])`,
  'g',
);

// Insults against people for what they are. Never fine anywhere, in a work or in a comment.
const SLURS = patternOf([
  ...['nigger', 'nigga', 'niga', 'niger', 'nigar', 'niggah', 'nigguh', 'nigge', 'nigglet', 'nibba', 'niqqa', 'niqqer', 'neger'].flatMap((word) => [word, `${word}s`]),
  'negrata', 'negratas', 'sudaca', 'sudacas', 'faggot', 'faggots', 'fag', 'fags', 'maricon', 'maricones', 'marica', 'maricas', 'bollera', 'bolleras', 'travelo', 'travelos',
  'mongolo', 'mongolos', 'mongolito', 'subnormal', 'subnormales', 'retrasado mental', 'retrasada mental', 'tranny', 'trannies', 'spic', 'spics', 'wetback', 'chink', 'chinks',
  'gitano de mierda', 'gitana de mierda', 'moro de mierda', 'mora de mierda', 'panchito de mierda', 'viado', 'sapatao',
]);
// «Níger» is a country and «niger» is Latin for black: only the ones written that way on purpose count.
const NOT_SLURS = /\b(?:n[ií]ger|(?:aspergillus|helleborus|sambucus|r[ií]o|el|del|en|de) n[ií]ger)\b/gi;

function slursIn(text: string): string[] {
  return [...unmask(text.replace(NOT_SLURS, ' ')).matchAll(SLURS)].map((match) => match[0]);
}

// Returns the words that matched, so the admin can see why a work was held.
export function findBlockedTerms(text: string): string[] {
  if (!text) return [];
  const found = new Set<string>(slursIn(text));
  for (const match of normalizeText(text).matchAll(SPANISH_PATTERN)) {
    found.add(match[0].replace(/\s+/g, ' '));
  }
  for (const match of english.getAllMatches(forEnglish(text))) {
    const { phraseMetadata } = dataset.getPayloadWithPhraseMetadata(match);
    found.add(phraseMetadata?.originalWord ?? 'english');
  }
  return [...found];
}

// ---------- Comments ----------

// A comment talks to somebody, so what would be fine in a title is an insult here. It is never
// published and never held: whoever writes reads why at once, and changes the word.
const INSULTS = patternOf([
  'gilipollas', 'gilipolla', 'jilipollas', 'imbecil', 'imbeciles', 'idiota', 'idiotas', 'estupido', 'estupida', 'estupidos', 'estupidas', 'capullo', 'capullos', 'tontolaba', 'anormal', 'anormales',
  'cabron', 'cabrona', 'cabrones', 'mierda', 'mierdas', 'mierdoso', 'mierdosa', 'hijoputa', 'hijaputa', 'hijueputa', 'hijo de puta', 'hija de puta', 'hdp', 'hijo de perra', 'malparido', 'malparida', 'pendejo', 'pendeja', 'pelotudo', 'pelotuda', 'boludo de mierda', 'culero', 'pinche',
  'puta', 'putas', 'puto', 'putos', 'coño', 'polla', 'pollas', 'zorra', 'zorras', 'follar', 'follarte', 'mamada',
  'comemierda', 'lameculos', 'chupapollas', 'comepollas', 'soplapollas', 'tocapelotas', 'cerdo asqueroso', 'cerda asquerosa', 'das asco', 'dais asco', 'me das pena', 'eres basura', 'eres escoria', 'escoria',
  'eres retrasado', 'eres retrasada', 'eres un retrasado', 'eres una retrasada', 'puto retrasado', 'puta retrasada',
  'asshole', 'assholes', 'bitch', 'bitches', 'fuck', 'fucking', 'fucker', 'motherfucker', 'cunt', 'cunts', 'bastard', 'dickhead', 'moron', 'retard', 'retarded', 'whore', 'slut', 'shit', 'bullshit', 'stfu',
  'caralho', 'porra', 'buceta', 'arrombado', 'cuzao', 'otario', 'filho da puta', 'filha da puta',
  // Threats, and telling someone to hurt themselves.
  'kys', 'kill yourself', 'go die', 'muerete', 'muerase', 'ojala te mueras', 'ojala te mates', 'deberias morirte', 'te voy a matar', 'os voy a matar', 'voy a matarte', 'te voy a rajar', 'te voy a reventar', 'se donde vives', 'pegate un tiro', 'tirate por la ventana', 'tirate de un puente',
]);

// People here talk about paintings: these are subjects of works, not insults.
const FINE_IN_COMMENTS = new Set(['nazi', 'nazis', 'gore', 'decapitacion', 'decapitar', 'desnudos integrales']);
const isFine = (term: string) => FINE_IN_COMMENTS.has(term.toLowerCase());

export function findBlockedInComment(text: string): string[] {
  if (!text) return [];
  const heard = unmask(text);
  return [...new Set([
    ...slursIn(text),
    ...[...heard.matchAll(INSULTS)].map((match) => match[0]),
    ...[...heard.matchAll(SPANISH_PATTERN)].map((match) => match[0].replace(/\s+/g, ' ')),
    ...findBlockedTerms(text),
  ])].filter((term) => !isFine(term));
}

const SURE_ENDINGS = 'com|net|org|io|info|link|shop|store|xyz|site|online|club|gg|app|bio|ly|eu|top|vip|ru|cn|uk|fr|mx|ar|br|pt';
// Also Spanish or English words («Me encanta.es precioso»): only an address when nothing is said after them.
const WORD_ENDINGS = 'es|me|to|it|de|co|tv|art|cat|cl|pe';
const LINK = new RegExp([
  'https?:', 'www\\s*\\.', '[\\w.+-]+@[\\w-]+\\.\\w',
  `[a-z0-9][\\w-]*\\s?\\.(?:${SURE_ENDINGS})(?![\\p{L}\\d])`,
  `[a-z0-9][\\w-]*\\.(?:${WORD_ENDINGS})(?:/|[\\s.!?)]*$)`,
  `[a-z0-9][\\w-]*\\s*(?:[([]\\s*(?:dot|punto)\\s*[)\\]]|\\s(?:dot|punto))\\s*(?:com|net|org|io|shop)(?![\\p{L}\\d])`,
].join('|'), 'iu');

/** An address, a mail or a way round them («mi web punto com»). */
export const hasLink = (text: string): boolean => LINK.test(text.normalize('NFKC'));
