// The tools in English are the Spanish ones with their words changed, so that there is only one of
// each to look after. A test fails if a text has no translation here, or in public/guias/en.js for
// what the scripts say. They also gain two things Spanish pages do not need: inches and dollars.
import { HERRAMIENTAS } from '../guias/herramientas';
import { HERRAMIENTAS_NUEVAS, opciones } from '../guias/herramientas-nuevas';

export const DICE: Record<string, string> = {
  // the price of a painting
  'Calcula el precio de tu cuadro': 'Work out the price of your painting', 'Pon tu cuadro': 'Add your painting', Alto: 'Height', Ancho: 'Width', 'Horas de trabajo': 'Hours of work', 'Quieres ganar': 'You want to earn', Materiales: 'Materials',
  '¿Sabes por cuánto se vendió un cuadro parecido?': 'Do you know what a similar painting sold for?',
  'Tuyo o de alguien que empieza como tú. Con ese dato el precio se ajusta a lo que se paga de verdad. Si no lo sabes, déjalo vacío.': 'Yours, or by somebody at your stage. With that, the price moves closer to what people really pay. If you don’t know, leave it empty.',
  'Se vendió por': 'It sold for', '¿Lo vende una galería o una web?': 'Is a gallery or a website selling it?', 'Se queda': 'They keep', Pide: 'Ask for',
  // the label
  'Escribe la ficha de tu obra': 'Write the label of your work', Autor: 'Artist', Título: 'Title', Año: 'Year', 'Técnica y soporte': 'Medium and support', 'Fondo, si tiene': 'Depth, if any', 'Copia, si hay varias': 'Copy, if there are several',
  'Ventana de la cocina': 'Kitchen Window', 'Acrílico sobre lienzo': 'Acrylic on canvas', 'Marta Gil': 'Marta Gil', 'Copiar la ficha': 'Copy the label', 'Imprimir la cartela': 'Print the label',
  // the certificate
  'Rellena tu certificado': 'Fill in your certificate', 'No se envía nada: lo que escribas y la foto se quedan en tu móvil u ordenador.': 'Nothing is sent: what you type and the photo stay on your phone or computer.',
  'Tu nombre': 'Your name', 'Título de la obra': 'Title of the work', 'Medidas (alto × ancho)': 'Size (height × width)', '50 × 70 cm': '20 × 28 in', 'Foto de la obra': 'Photo of the work', 'Elegir la foto': 'Choose the photo',
  'Más datos: copia, firma, número y fecha': 'More details: copy, signature, number and date', '¿Única o copia?': 'Unique or a copy?', 'Obra única': 'Unique work', 'Dónde está la firma': 'Where the signature is', 'Abajo a la derecha': 'Bottom right', 'Número de certificado': 'Certificate number', 'Lugar y fecha': 'Place and date', 'Valencia, 25 de diciembre de 2026': 'Valencia, December 25, 2026',
  'Así queda tu certificado': 'This is your certificate', 'Imprimir o guardar en PDF': 'Print or save as PDF', 'Estás dentro de otra aplicación y aquí no se puede guardar. Toca los tres puntos y elige «Abrir en el navegador».': 'You are inside another app and it can’t be saved from here. Tap the three dots and choose “Open in browser”.',
  // the grid
  'Pon una cuadrícula a tu foto': 'Put a grid on your photo', 'La foto con la cuadrícula encima': 'The photo with the grid on top', 'Elegir mi foto': 'Choose my photo', 'La foto no se envía a ningún sitio.': 'The photo is not sent anywhere.', 'Cuadros a lo ancho': 'Squares across', 'Ancho de tu papel': 'Width of your paper',
  'Color de las líneas': 'Color of the lines', Blanca: 'White', Negra: 'Black', Roja: 'Red', 'Guardar la imagen': 'Save the image', 'Si no se guarda, mantén el dedo sobre la imagen o abre esta página en tu navegador.': 'If it doesn’t save, press and hold the image, or open this page in your browser.',
  // the colours
  'Saca los colores de una imagen': 'Get the colors of an image', 'La imagen de la que salen los colores': 'The image the colors come from', 'Elegir mi imagen': 'Choose my image', 'La imagen no se envía a ningún sitio.': 'The image is not sent anywhere.', 'Cuántos colores': 'How many colors', '4 colores': '4 colors', '6 colores': '6 colors', '9 colores': '9 colors',
  'Toca un color para copiar su código. Toca la imagen para sacar el de ese punto.': 'Tap a color to copy its code. Tap the image to get the color of that spot.',
  // a drawing
  'Haz tu lista de precios': 'Make your price list', 'Qué haces': 'What you make', 'En papel': 'On paper', Digital: 'Digital', 'Un A4 te lleva': 'A Letter or A4 takes you', 'Quieres ganar por hora': 'You want to earn per hour', 'Papel y material': 'Paper and materials', Moneda: 'Currency',
  '¿Lo va a usar una empresa?': 'Is a company going to use it?', 'No es lo mismo un retrato para casa que un dibujo para una marca, una portada o una camiseta que se vende. Suma lo que creas justo: aquí se añade a toda la lista.': 'A portrait for home is not the same as a drawing for a brand, a cover or a T-shirt that is sold. Add what you think is fair: it goes on top of the whole list.', Sumar: 'Add',
  'Por un A4 con una cara, pide': 'For a Letter or A4 with one face, ask', 'Tu lista': 'Your list', '1 cara': '1 face', '2 caras': '2 faces', '3 caras': '3 faces', 'Copiar mi lista': 'Copy my list',
  // editing a video
  'Calcula cuánto cobrar por editarlo': 'Work out what to charge for the edit', 'El vídeo acabado dura': 'The finished video lasts', 'Te dan grabados': 'Footage they give you', 'Qué lleva': 'What goes into it', 'Cortes y subtítulos': 'Cuts and subtitles', 'Música, planos y textos': 'Music, b-roll and titles', Animaciones: 'Animation',
  'Ya sé cuántas horas me va a llevar': 'I already know how many hours it will take', 'Horas en total': 'Hours in total', 'Lo mismo, con otra duración': 'The same, at another length',
  // a mural
  'Calcula el precio de tu mural': 'Work out the price of your mural', 'Pintura por metro': 'Paint per m²', 'Cómo es el dibujo': 'What the design is like', 'Formas y pocos colores': 'Shapes, few colors', 'Con figuras': 'With figures', 'Muy detallado': 'Very detailed',
  'Andamio, viaje, boceto y tus horas': 'Scaffolding, travel, sketch and your hours', 'Andamio, grúa, viaje': 'Scaffolding, lift, travel', 'Boceto y visita': 'Sketch and visit', 'Si sabes tus horas en total': 'If you know your total hours',
  // canvas sizes
  'Mira cómo es de grande': 'See how big it is', 'Medidas corrientes': 'Common sizes', '¿Lleva marco?': 'Is it framed?', 'El marco tiene de ancho': 'Width of the frame', 'Girar el lienzo': 'Turn the canvas', '70 × 50 cm': '70 × 50 cm',
  // printing a photo
  '¿Hasta qué tamaño se ve bien?': 'How big will it still look good?', 'La foto no se envía a ningún sitio: solo se cuentan sus píxeles.': 'The photo is not sent anywhere: only its pixels are counted.', 'O escribe sus píxeles:': 'Or type its pixels:',
  'Esta foto viene pequeña. WhatsApp y las redes las encogen: busca la original en el móvil o la cámara.': 'This photo is small. WhatsApp and social networks shrink them: look for the original on your phone or camera.', 'Nítida hasta': 'Sharp up to', 'Al revés: sé el tamaño y quiero los píxeles': 'The other way round: I know the size and want the pixels',
};

/** What stays the same in both languages: figures, sizes, signs and the coins themselves. */
const IGUAL = /^(?:[\d\s.,×x/%€–\-:]*|cm|m|h|min|px|€ \/ h|[A-Za-z$/€ ]*(?:Euro|México|Argentina|Colombia|Chile|Perú|Dólar)|\d+ × \d+)$/;

/** Every text of a piece of HTML through the dictionary; `falta` hears about the ones that are not in it. */
export function enIngles(html: string, falta: (text: string) => void = () => {}): string {
  const di = (text: string) => {
    const limpio = text.trim();
    if (DICE[limpio] !== undefined) return text.replace(limpio, () => DICE[limpio]);
    if (!IGUAL.test(limpio)) falta(limpio);
    return text;
  };
  return html.replace(/>([^<>]+)</g, (_, text: string) => `>${di(text)}<`).replace(/ (aria-label|placeholder)="([^"]+)"/g, (_, name: string, text: string) => ` ${name}="${di(text)}"`);
}

const MONEDAS = [['USD', '$ US dollar'], ['GBP', '£ Pound'], ['EUR', '€ Euro'], ['CAD', 'C$ Canadian dollar'], ['AUD', 'A$ Australian dollar'], ['INR', '₹ Rupee']]
  .map(([code, name]) => `<option value="${code}">${name}</option>`).join('');
const MONEDA = `<div class="campo"><label for="c-moneda">Currency</label><div class="caja"><select id="c-moneda">${MONEDAS}</select></div></div>`;
const unidad = (enPulgadas: string, enCm: string) => opciones('unidad', 'Units', [['in', enPulgadas], ['cm', enCm]], 1).replace('class="opciones"', 'class="opciones unidad"');
/** The ready-made sizes, in the order of the centimetre ones. */
const PULGADAS = ['8x10', '11x14', '16x20', '18x24', '24x30', '24x36', '36x48'];

function adapta(name: string, html: string): string {
  let out = html
    .replace(/<select id="([a-z]-moneda)">[\s\S]*?<\/select>/g, `<select id="$1">${MONEDAS}</select>`)
    .replace(/value="(\d+),(\d+)"/g, 'value="$1.$2"')
    // Every box in centimetres or metres can change its unit.
    .replace(/(<input )([^>]*>)<span aria-hidden="true">(cm|m)<\/span>/g, '$1data-u="$3" $2<span aria-hidden="true">$3</span>')
    .replace('<input id="m-material"', '<input data-u="m2" id="m-material"');
  if (name === 'calculadora') {
    // The Spanish one only speaks in euros; this one, in the money of each place.
    out = out.replace(/<input (id="c-(hora|material|ref-precio)"[^>]*)\/><span aria-hidden="true">€( \/ h)?<\/span>/g, (_, attrs: string, cual: string) =>
      `<input ${attrs}data-dinero="${{ hora: '1.33', material: '2.33' }[cual] ?? ''}" /><span class="signo" aria-hidden="true">$</span>`)
      .replace('You want to earn</label>', 'You want to earn per hour</label>')
      .replace(/(id="c-material"[\s\S]*?<\/div><\/div>)/, `$1${MONEDA}`).replace('180 €', '$275');
  }
  if (name === 'lienzos') {
    let i = 0;
    out = out.replace(/data-medida="/g, () => `data-pulgadas="${PULGADAS[i++]}" data-medida="`);
  }
  if (!/data-u="(cm|m)"/.test(out)) return out;
  const UNIDAD = name === 'mural' ? unidad('Feet', 'Meters') : unidad('Inches', 'Centimeters');
  return name === 'lienzos' ? out.replace('<form class="util-form">', `<form class="util-form">${UNIDAD}`) : out.replace('<div class="campos', `${UNIDAD}<div class="campos`);
}

const TODAS = { ...HERRAMIENTAS, ...HERRAMIENTAS_NUEVAS };
/** The two about Spanish verse stay out. */
export const TOOLS: Record<string, string> = Object.fromEntries(Object.entries(TODAS).filter(([name]) => name !== 'silabas').map(([name, html]) => [name, adapta(name, enIngles(html))]));
/** For the test: every text with no translation. */
export const sinTraducir = () => Object.entries(TODAS).filter(([name]) => name !== 'silabas').flatMap(([name, html]) => {
  const faltan: string[] = [];
  enIngles(html, (text) => faltan.push(`${name}: ${text}`));
  return faltan;
});
