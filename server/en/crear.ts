import type { GuiaEn } from './tipos';

const DIA = '2026-12-26';

export const CREAR: GuiaEn[] = [
  {
    slug: 'grid-drawing-tool', es: 'cuadricula-para-dibujar', grupo: 'crear',
    titulo: 'Grid drawing tool: put a grid on your photo and size it for your paper',
    corto: 'Put a grid on a photo',
    descripcion: 'Upload a photo, choose how many squares and download it with the grid. It tells you how big to draw them on your paper or canvas.',
    creada: DIA, actualizada: DIA, guino: 'When the drawing is done, show it.',
    texto: `
Choose a photo and say how many squares you want. You will see how big to make them on your paper so that the drawing keeps the same proportions.

{{cuadricula}}

## How to use it

1. **Draw the same grid on your paper** with a hard pencil (2H or H), without pressing. You will erase it later.
2. **Label the squares:** letters along the top, numbers down the side. That way you never get lost.
3. **Copy square by square,** looking at where each line crosses the edge. Don't draw “an eye”: draw the curve that goes through B3.
4. **Start with the big lines.** Outline, shoulders, horizon. Details come last.
5. **Erase the grid** before you shade, with a kneaded eraser. Afterwards it won't come out.

## How many squares do I need?

| What you are drawing | Squares across |
|---|---|
| A landscape or something simple | 4 or 5 |
| A portrait | 6 to 8 |
| A group, or a building with detail | 10 to 12 |
| A mural | As many as it takes for each one to be 8 to 20 in (20 to 50 cm) |

Few squares make you look. Many let you copy without understanding. If you are learning, use fewer each time.

**A trick:** in a portrait, split into four only the squares with the eyes and the mouth. The rest doesn't need it.

## Making the sizes match

A grid only works if the paper has **the same proportions** as the photo. A vertical phone photo will not fill a Letter or A4 sheet without leaving a strip on one side.

- Look at the size the tool gives you and mark that rectangle on the paper. Whatever is left outside is margin.
- If you want to fill the paper, crop the photo first to its proportions: 8.5 × 11 for Letter, 21 × 29.7 for A4.

## Is it cheating?

No. It is a very old way to take a small sketch to a large format, and people still paint murals with it. It solves proportion, which is the mechanical part. The light, the line and what you choose to leave out are still yours.

The photo is another matter. If somebody else took it, ask before you show or sell the drawing: see the [copyright guide](/en/guides/copyright-for-artists).
`,
    fuentes: [], relacionadas: ['canvas-sizes', 'color-palette-from-image', 'how-to-photograph-a-painting', 'how-to-sign-a-painting'],
  },
  {
    slug: 'canvas-sizes', es: 'medidas-de-lienzos', grupo: 'crear',
    titulo: 'Canvas sizes in inches and cm: standard sizes, next to a person',
    corto: 'Choose a canvas size',
    descripcion: 'See how big each canvas looks next to a person, whether shops stock it and which other sizes share its shape. US and European charts.',
    creada: DIA, actualizada: DIA, guino: 'Already painted it? Let people see it.',
    texto: `
Tap a size or type your own. The person is 5 ft 7 in (1.70 m) tall, and the canvas hangs at eye level, as in a museum.

{{lienzos}}

## Standard canvas sizes in the US

These are the ones most art stores keep ready stretched, although every store has its own.

| Size | In inches | Roughly, in cm |
|---|---|---|
| Small | 5 × 7, 8 × 8, 8 × 10, 9 × 12 | 13 × 18, 20 × 20, 20 × 25, 23 × 30 |
| Medium | 11 × 14, 12 × 16, 16 × 20, 18 × 24 | 28 × 36, 30 × 41, 41 × 51, 46 × 61 |
| Large | 20 × 24, 24 × 30, 24 × 36, 30 × 40 | 51 × 61, 61 × 76, 61 × 91, 76 × 102 |
| Very large | 36 × 48, 48 × 48, 48 × 60 | 91 × 122, 122 × 122, 122 × 152 |

**Just starting?** 11 × 14 or 16 × 20. Anything smaller needs a very fine brush, and anything bigger is scary and eats paint.

**A portrait?** A life-size head fits well on 12 × 16 or 16 × 20. For half a body, 24 × 30.

## Standard canvas sizes in Europe

| Size | In centimeters |
|---|---|
| Small | 10 × 10, 13 × 18, 20 × 20, 20 × 30, 24 × 30 |
| Medium | 30 × 30, 30 × 40, 40 × 50, 50 × 50, 50 × 70 |
| Large | 60 × 80, 70 × 100, 80 × 80, 80 × 100 |
| Very large | 100 × 100, 90 × 120, 100 × 120, 100 × 150 |

In the UK you will find both: older sizes in inches and newer ones in centimeters. Check which one the frame shop means.

## The old French numbers

Some shops still say “a 20 figure” or “a 30 landscape”. It comes from 19th-century France. The number gives the long side. The word says how narrow it is: **figure** is the squarest, **marine** the longest.

| No. | Figure | Landscape | Marine |
|---|---|---|---|
| 5 | 35 × 27 | 35 × 24 | 35 × 22 |
| 10 | 55 × 46 | 55 × 38 | 55 × 33 |
| 15 | 65 × 54 | 65 × 50 | 65 × 46 |
| 20 | 73 × 60 | 73 × 54 | 73 × 50 |
| 30 | 92 × 73 | 92 × 65 | 92 × 60 |
| 50 | 116 × 89 | 116 × 81 | 116 × 73 |
| 100 | 162 × 130 | 162 × 114 | 162 × 97 |

All in centimeters. Type any of them into the tool and it will tell you its number.

## Height or width first?

On an artwork's label, **height first, then width**: 28 × 20 stands up, 20 × 28 lies down. Shops write it any way they like, so when you buy online, look at the picture. To write it properly, use the [artwork label tool](/en/guides/artwork-label).

## Choosing with the next step in mind

- **To frame it cheaply,** stay with store sizes. A custom frame can cost more than the canvas.
- **To ship it,** up to about 20 × 28 in goes in an ordinary box. From 3 ft on one side, shipping gets expensive fast.
- **To make prints,** pick a shape that repeats. From an 8 × 10 you get 16 × 20 and 24 × 30 without cropping anything.
- **To fill a wall above a sofa,** two thirds of the sofa's width usually looks right.

## Moving a sketch to canvas without stretching it

The sketch and the canvas must have **the same shape**. Divide the long side by the short one in both: if the result is the same, they match. The tool above already tells you which sizes work. Then, a [grid](/en/guides/grid-drawing-tool), and copy square by square.
`,
    fuentes: [['French standard sizes for oil paintings, Wikipedia', 'https://en.wikipedia.org/wiki/French_standard_sizes_for_oil_paintings']],
    relacionadas: ['grid-drawing-tool', 'how-to-price-a-painting', 'photo-print-size-calculator'],
  },
  {
    slug: 'color-palette-from-image', es: 'paleta-de-colores', grupo: 'crear',
    titulo: 'Color palette from an image: get the colors and their hex codes',
    corto: 'Get the colors of an image',
    descripcion: 'Upload a photo or a painting and copy the hex codes of its colors. Plus how to mix them in real paint without ending up with mud.',
    creada: DIA, actualizada: DIA, guino: 'Something worth a wall is going to come out of those colors.',
    texto: `
Choose an image and its main colors come out, from the one that takes up most space to the one that takes up least.

{{paleta}}

## What it is good for

- **For a series.** Take the palette of your best photo and edit the others towards it. That is what makes five photos look like one project.
- **To learn from a painting.** Pick one you love and see how many colors it really has. Usually far fewer than you think.
- **For a cover or a poster.** A title in a color taken from the image itself almost always works.
- **For mixing.** It tells you where to go, even if paint does not behave like a screen.

## How to share out the colors

A simple rule to start: **60, 30 and 10**. One color that takes more than half, another that goes with it, and a small one that calls attention. Look at the percentages of your image: if four colors have 25% each, the eye doesn't know where to go.

And look at light before color. Turn the image to black and white: if everything ends up the same gray, it lacks contrast, and no color will fix that.

## From the code to the paint

A code like \`#C8553D\` is light on a screen. There is no tube of it. To get close:

1. **Ask what color it is:** red, leaning to orange.
2. **Light or dark:** medium.
3. **Bright or dull:** somewhat dull.
4. **Mix in that order.** First the color, then lighten or darken it, and last dull it with a touch of its opposite: blue for orange, green for red, purple for yellow.
5. **Paint a patch, let it dry and compare.** Acrylic dries darker and watercolor dries lighter.

**To keep it clean:** don't mix more than three tubes. And to darken, try the opposite color before you reach for black.

## Common questions

**Why is a color I can see not there?** Because it takes up very little. Tap that spot on the image and you have it.

**Why does it look different on paper?** A screen gives out light and paper reflects it. Very bright blues and greens go dull in print. Ask for a proof before a full run.

**Can I use the colors of somebody else's painting?** Yes. Colors belong to nobody. The painting does.
`,
    fuentes: [], relacionadas: ['grid-drawing-tool', 'how-to-photograph-a-painting', 'art-portfolio'],
  },
  {
    slug: 'photo-print-size-calculator', es: 'tamano-para-imprimir-una-foto', grupo: 'crear',
    titulo: 'Photo print size calculator: how big can you print your photo?',
    corto: 'Find out how big a photo can print',
    descripcion: 'Choose your photo and see how big it prints sharp: 4 × 6, 8 × 10, 16 × 20, A4, A3… Or type the pixels and turn them into inches or cm.',
    creada: DIA, actualizada: DIA, guino: 'The good ones deserve more than the camera roll.',
    texto: `
Choose the photo and we tell you how far it will go. You don't need to know how many pixels it has: they are counted for you.

{{imprimir}}

## The sum, if you want to do it by hand

pixels ÷ 300 = inches (and × 2.54 for centimeters)

A photo of 4000 × 3000 pixels: 4000 ÷ 300 = **13.3 in** wide, and 3000 ÷ 300 = **10 in** tall.

The 300 is **pixels per inch** (ppi, though many people say dpi): how many pixels are packed into each inch of paper. The more, the finer.

## Always at 300?

No. It depends on how far away people stand.

| Where it will be seen | Pixels per inch |
|---|---|
| In the hand: album, book, postcard | 300 |
| Framed on a wall | 150 to 200 |
| A poster, from a few yards | 100 to 150 |
| A banner on a building | Less than 100 |

A billboard seen up close is a pile of dots. Nobody looks at it up close.

For a **print you are going to sell**, don't go under 200. The person who buys it does step closer.

## Pixels you need for each size

| Paper | At 300 ppi | At 150 ppi |
|---|---|---|
| 4 × 6 in | 1200 × 1800 | 600 × 900 |
| 8 × 10 in | 2400 × 3000 | 1200 × 1500 |
| A4 (21 × 29.7 cm) | 2480 × 3508 | 1240 × 1754 |
| 11 × 14 in | 3300 × 4200 | 1650 × 2100 |
| 16 × 20 in | 4800 × 6000 | 2400 × 3000 |
| 24 × 36 in | 7200 × 10800 | 3600 × 5400 |

## “But it looks perfect on my phone”

Everything looks perfect on a phone: the screen is small. These are the three usual surprises:

- **It came through WhatsApp or you saved it from a social network.** It has been shrunk. Ask for the original, by email or as a link.
- **It is a screenshot.** It is as big as the screen, and not one dot more.
- **You cropped it a lot.** Keep a quarter of the photo and you keep a quarter of the pixels.

## Adding pixels does not fix it

Changing 72 to 300 in the software adds nothing: it is the same photo with another label. And enlarging it makes the software **invent** the missing dots. A little is fine. If you have to double it, it shows.

Better: print it smaller, with a good white border. An 8 × 10 photo in a 16 × 20 frame looks better than the same photo blurry at 16 × 20.

## Before you send it to print

- [ ] The photo has the shape of the paper. A phone photo (4:3) will not fill a 4 × 6 (3:2) without cropping
- [ ] JPG at top quality, or TIFF if they ask for it
- [ ] Colors in sRGB, unless the printer says otherwise
- [ ] A little brighter than on screen: paper has no light of its own
- [ ] A small test before the big one

Printing a photo of a painting? Start by [taking it well](/en/guides/how-to-photograph-a-painting).
`,
    fuentes: [
      ['What is the best image resolution for printing posters, HP', 'https://largeformat.hp.com/au-en/blog/what-is-the-best-image-resolution-for-printing-posters'],
      ['Poster printing preparation guide, Vistaprint', 'https://vistaprint.com/hub/poster-printing-preparation-guide'],
    ],
    relacionadas: ['how-to-photograph-a-painting', 'canvas-sizes', 'how-to-sell-paintings-online'],
  },
];
