import type { GuiaEn } from './tipos';

const DIA = '2026-12-26';

export const VENDER: GuiaEn[] = [
  {
    slug: 'how-to-price-a-painting', es: 'cuanto-cobrar-por-un-cuadro', grupo: 'vender',
    titulo: 'How to price a painting: calculator and price chart by size',
    corto: 'Price a painting',
    descripcion: 'A price chart by size, from 8 × 10 to 40 × 60 in, and a calculator with your hours and materials. And what changes if a gallery sells it.',
    creada: DIA, actualizada: DIA, guino: 'It has a price. Now it needs a wall where people can see it.',
    texto: `
There is no official rate for paintings. What there is are two sums that settle it: **what it cost you to make** and **what people pay for paintings like yours**. The first gives you the price below which you lose money. The second, the price that makes sense to ask.

{{calculadora}}

## Example prices by size

They come from the size rule, (height + width) × your rate, with three different rates per inch. They are not market prices: find your own rate first, a little further down.

| Size | At $5 | At $10 | At $15 |
|---|---|---|---|
| 8 × 10 in | $90 | $180 | $270 |
| 11 × 14 in | $125 | $250 | $375 |
| 16 × 20 in | $180 | $360 | $540 |
| 18 × 24 in | $210 | $420 | $630 |
| 24 × 30 in | $270 | $540 | $810 |
| 24 × 36 in | $300 | $600 | $900 |
| 36 × 48 in | $420 | $840 | $1,260 |
| 40 × 60 in | $500 | $1,000 | $1,500 |

If your rate doesn't cover the hours and the materials, the price is the one from the hours.

## How the calculator works

It gives you the higher of these two prices, rounded up. If you don't know what similar paintings sell for, use only the first.

### The least you can ask without losing

Hours × what you want to earn per hour + materials.

If it took you 12 hours, you want to earn $20 an hour and you spent $35 on canvas and paint: 12 × 20 + 35 = **$275**. Below that, you are paying to sell.

Count what nobody sees too: preparing the canvas, taking the photos, writing to the buyer and packing.

### The price by size

Many artists who sell often use one rule so that their prices make sense together: they add the height and the width and multiply by a rate of their own.

(height + width) × your rate = price

With a rate of $10 an inch, a 16 × 20 in painting comes to (16 + 20) × 10 = **$360**.

**Where does your rate come from?** From a real sale. Take a painting you have sold, or one sold by somebody with a career like yours, and divide its price by the sum of its sides. If it sold for $320 and measured 16 × 24 in, your rate is 320 ÷ 40 = $8.

> Why add instead of multiplying height by width? Because with area, prices shoot up: a painting twice as tall and twice as wide would cost four times as much. Adding, it costs double.

### If the two numbers don't match

- **The minimum is higher than the price by size.** You take long for that format, or your rate has fallen behind. You can paint looser, work bigger or raise the rate.
- **The price by size is much higher.** A good sign. Keep the one by size: the buyer doesn't care if it took you three hours or thirty.

## If somebody else sells it, their share goes inside the price

Galleries and art websites keep a percentage. In galleries half is common, and some websites charge the same: Singulart, for example, keeps 50% of each sale, plus a monthly fee.

For you to get $300 when they keep 50%, the painting has to cost $600: 300 ÷ (1 − 0.50).

**The public price must be the same everywhere.** If the gallery asks $600 and you sell it for $300 by message, the gallery will stop working with you and the buyer will feel cheated.

## Five rules so you don't regret it

1. **Your time counts from the first painting.** Even if you are starting out, even if you enjoy it.
2. **Going up is easier than going down.** Start with a price you can keep. Lowering it upsets whoever already bought from you.
3. **Raise it a little and often.** 10% when you sell almost everything you show, not double overnight.
4. **Same size, same price.** Liking one more doesn't make it more expensive. If you are very fond of it, don't sell it.
5. **The frame, separate.** Always say whether it is included.

## What to answer when they ask for a discount

- **“Would you do it for 100?”** → “That is its price. If you'd like to spend 100, I have drawings at that price. Shall I show you?”
- **“Do it for exposure.”** → “Right now I only take paid commissions. When you have a budget, write to me.”
- **“My nephew would do it for less.”** → No answer needed.

You can make an exception for somebody who buys several at once. Let that be the reason, and say so: “They're 480 each; both for 860”.

## Commissions: three things in writing

A message is enough, but have it written down:

- what you are going to make, how big and by when
- the price, and a deposit before you start (half is the most common)
- how many changes the price includes

With the painting, hand over a [certificate of authenticity](/en/guides/certificate-of-authenticity). It takes a minute to fill in and makes the purchase feel serious.

*Taxes depend on where you live and how much you sell. If you are going to sell often, ask an accountant first.*
`,
    fuentes: [
      ['How to price your art, Format', 'https://www.format.com/magazine/resources/art/how-to-price-your-art'],
      ['Terms for artists, Singulart', 'https://www.singulart.com/en/application'],
    ],
    relacionadas: ['how-much-to-charge-for-a-drawing', 'how-to-sell-paintings-online', 'certificate-of-authenticity', 'canvas-sizes'],
  },
  {
    slug: 'how-much-to-charge-for-a-drawing', es: 'cuanto-cobrar-por-un-dibujo', grupo: 'vender',
    titulo: 'How much to charge for a drawing, a portrait or an art commission',
    corto: 'Make your commission price list',
    descripcion: 'Say how long a drawing takes you and leave with your commission price list done: pencil, color or digital, by size and number of people.',
    creada: DIA, actualizada: DIA, guino: 'You have prices. Now, a place where people see what you do.',
    texto: `
Think of the last drawing you made and say how many hours it took. Every other price comes from there. When you are happy with it, copy the list and paste it wherever people ask you for commissions.

{{dibujo}}

*The numbers already there are an example, to show you how it works. Change them for yours.*

## Example prices for a drawing on paper

Earning $15 an hour, with $4 of paper and materials for a Letter or A4 sheet. Look for the column with how long one face takes you at that size:

| Drawing | If it takes 2 h | If it takes 4 h | If it takes 8 h |
|---|---|---|---|
| Half letter (A5), one face | $21 | $39 | $75 |
| Letter (A4), one face | $34 | $64 | $125 |
| Letter (A4), two faces | $55 | $110 | $210 |
| Tabloid (A3), one face | $58 | $110 | $215 |
| Tabloid (A3), two faces | $94 | $185 | $355 |
| A2 (about 17 × 23 in), one face | $96 | $180 | $350 |

They are sums, not an official rate: there isn't one.

## Where the prices come from

Hours × what you want to earn per hour + materials. That gives you one drawing. The others come from it:

| If this changes… | The work is multiplied by |
|---|---|
| Half letter (A5) | 0.6 |
| Tabloid (A3) | 1.7 |
| A2 | 2.8 |
| Two faces | 1.7 |
| Three faces | 2.4 |

Why doesn't a tabloid sheet cost double, if it is twice the paper? Because what takes longest is the likeness, and that costs almost the same large or small. These are proportions to start with: if it takes you exactly double, trust your clock.

## How much you want to earn per hour

It is the only number that is really your decision. So that you don't make it up:

1. **See how much you need a month,** counting materials, rent and what taxes will take.
2. **Count the hours you bill,** not the ones you work. Nobody pays you for answering messages, taking photos and packing. If you work 40 hours a week, billing about 20 is normal.
3. **Divide.** If you need 1,200 a month and you bill 80 hours, that is 15 an hour.

If you are starting out and take three times as long as somebody with practice, don't charge three times as much: count the hours it will take you once you get the pace. The rest is learning, and the client doesn't pay for that. But **don't go below materials and a minimum wage either:** at that price you will fill up with commissions you won't want to do.

## Digital drawing: you charge for how much shows

In digital work the size doesn't matter. What changes the work is whether you draw a bust, half a body or a full body, and whether it has a background. A background in perspective can take longer than the character: that is why on the list it costs three times a bust. If your backgrounds are one flat color, don't charge for them.

Always say what you deliver: the file, how big and in what format.

## A portrait for home and a drawing for a brand are not worth the same

Whoever orders a portrait hangs it in the living room. A company makes money with your drawing: it sells the shirt, the record or the book. That is why illustration agencies don't look only at hours. They ask **where it will be used, in which countries and for how long**, and set the price from that.

If a company writes to you, ask those three things before you give a number. And write in the quote what they may use it for. Whatever you leave out is argued about later. The [copyright guide](/en/guides/copyright-for-artists) shows how to write it.

## Before you pick up the pencil

- [ ] Half paid up front
- [ ] A good photo, not a blurry screenshot
- [ ] Size, medium and whether it has a background, in writing
- [ ] How many changes are included (two small ones is reasonable)
- [ ] When it is for, above all if it is a gift
- [ ] Who pays for shipping and the frame

Show the sketch before you go into detail. Changing a sketch takes five minutes; changing a finished portrait means doing it again.

## What people will say

- **“Just for a pencil drawing?”** → “It's six hours of work. If you'd like something smaller, half the size costs less.”
- **“It's a gift, can you do me a price?”** → “Every commission is a gift. This is the price, and you'll have it in time.”
- **“I'll tag you and you'll get work.”** → “I'd love you to tag me. The price is the same.”

Is it a painting, not a drawing? It has its own sum: [how to price a painting](/en/guides/how-to-price-a-painting).
`,
    fuentes: [['How to price your art, Format', 'https://www.format.com/magazine/resources/art/how-to-price-your-art']],
    relacionadas: ['how-to-price-a-painting', 'mural-pricing-calculator', 'grid-drawing-tool', 'copyright-for-artists'],
  },
  {
    slug: 'mural-pricing-calculator', es: 'cuanto-cobrar-por-un-mural', grupo: 'vender',
    titulo: 'Mural pricing calculator: how much to charge per square foot',
    corto: 'Price a mural',
    descripcion: 'Measure the wall, say what the design is like and work out what to charge for a mural, with the sketch, the paint and the scaffolding included.',
    creada: DIA, actualizada: DIA, guino: 'Only people who walk down that street see a mural.',
    texto: `
Type in the size of the wall and choose what the design is like. The person beside it is 5 ft 7 in (1.70 m): you will see right away whether you need a ladder.

{{mural}}

*The numbers already there are an example. Change them for yours, and for what paint costs where you live.*

## Example mural prices

Earning $20 an hour, with about 75 cents of paint per square foot ($8 per m²) and the sketch included. No scaffolding, travel or taxes:

| Wall | Simple | With figures | Very detailed |
|---|---|---|---|
| Shutter, 6.5 × 6.5 ft (2 × 2 m) | $275 | $395 | $640 |
| Bedroom wall, 8 × 13 ft (2.5 × 4 m) | $500 | $800 | $1,400 |
| Storefront, 10 × 26 ft (3 × 8 m) | $990 | $1,660 | $3,000 |
| Building side, 20 × 26 ft (6 × 8 m) | $1,610 | $2,750 | $4,950 |

They are sums done with the calculator, not official prices.

## How the sum works

| Design | Hours per 10 sq ft | Hours per m² |
|---|---|---|
| Large shapes, few colors | 1.4 | 1.5 |
| With figures, lettering or several layers | 2.8 | 3 |
| Very detailed: faces, light, shadow | 5.6 | 6 |

Add 6 hours for the sketch and the visit, and the paint. From about 215 sq ft (20 m²) on, each one takes less, because the brush gets bigger too.

They are times to start with, not a rule. If you have already painted one, divide the hours it took by its area: that is your real number.

## Do people pay that?

In the **United States**, the guides that homeowners read say to expect roughly **$10 to $50 per square foot**: that is the range on Angi, and HomeAdvisor puts it at $10 to $40. The example prices above, at $20 an hour, come out below that. If yours do too, you probably have room to charge more per hour.

In other countries we haven't found a figure we trust, so we don't give one. Go by your hours, the cost of paint and the height. To check that your price is in the right place, ask two muralists in your city.

**Don't compare yourself with the price of painting a wall.** The client will. A house painter covers; you design.

## Small walls cost more per square foot

A 40 sq ft shutter takes the same sketch, the same meetings and the same trip as a wall ten times bigger. That is why you want a **minimum price**, one you don't go below even if the wall is tiny. A good measure is what you earn in two days of work.

## What people forget in the quote

- [ ] The wall: is it smooth, dry and clean? If it needs fixing, who pays?
- [ ] The height: above 10 ft (3 m) you need scaffolding or a lift
- [ ] The rain: outdoors, leave spare days
- [ ] The permit: for an outside wall the owner usually asks for it, not you. Get it in writing
- [ ] A final coat against sun and graffiti
- [ ] Transport, food and somewhere to sleep if it is away
- [ ] Insurance, if you work up high or people walk below

## Charge for the sketch

The sketch is work, and it is what people give away most. Do it like this: show loose ideas or earlier murals so they can decide and, if they want to see **their** wall drawn, you charge for it. If they then hire you, you take it off the price.

A good split: 40% when they accept, which buys the paint, 30% halfway and the rest at the end.

## If they ask “for the exposure”

It happens a lot with murals, because people see them. Before you say no, look at who is asking:

- **A business** that will be in photos thanks to your wall: charge.
- **A city council or a festival:** they usually have money for this. Ask what budget they have.
- **A school or a charity** with no money: it can be worth it if you really feel like it. They should at least pay for paint and food, and you should choose the design.

When you finish, photograph it from the front, with no cars and with a person beside it for scale. In a few years the wall will change color, and the photo is what you will have left: [this is how to photograph a work](/en/guides/how-to-photograph-a-painting).
`,
    fuentes: [
      ['How much does a mural cost, Angi', 'https://www.angi.com/articles/mural-cost.htm'],
      ['How much does a mural cost, HomeAdvisor', 'https://www.homeadvisor.com/cost/painting/paint-a-mural-or-tromp-loeil'],
    ],
    relacionadas: ['how-much-to-charge-for-a-drawing', 'grid-drawing-tool', 'how-to-price-a-painting'],
  },
  {
    slug: 'how-much-to-charge-for-video-editing', es: 'cuanto-cobrar-por-editar-un-video', grupo: 'vender',
    titulo: 'How much to charge for video editing: calculator by the minute',
    corto: 'Price a video edit',
    descripcion: 'A video of 1, 5, 10 or 20 minutes: work out what to charge from its length, the footage they give you and what goes into it.',
    creada: DIA, actualizada: DIA, guino: 'What you edit is work too. Show it.',
    texto: `
Type how long the finished video will be and how much footage they will send you. The second matters more than it seems: somebody has to watch all of it, and that is you.

{{video}}

*The numbers already there are an example. Change them for yours.*

## How the sum works

| Part | Time counted |
|---|---|
| Watching and sorting the footage | Its length, plus a little more for stopping and taking notes |
| Editing cuts and subtitles | 20 minutes for each finished minute |
| Editing with music, b-roll and titles | 40 minutes for each finished minute |
| Editing with animation | 2 hours for each finished minute |
| Exporting, uploading and small changes | 1 hour |

After 10 minutes, each minute takes less: the titles, the color and the pace are already decided.

It matches what people who live from this say. One editing company counts **30 to 60 minutes of work for each finished minute**. But it is an average and it fails at both ends: an hour-long podcast is cut in an afternoon, and thirty very polished seconds can take a day.

**Is your pace different?** Time yourself on the next two. With two videos measured you will know more than any table can tell you. Then type your hours in “I already know how many hours it will take”.

## By the minute, by the hour or by the video

- **By the video, whenever you can.** The client knows what they pay and, if one day you are faster, good for you.
- **By the hour, when nobody knows what will happen.** Three unsorted hard drives, a wedding, a documentary.
- **By the finished minute, only to compare.** A one-minute video doesn't cost a tenth of a ten-minute one. You have to start it and finish it all the same.

## Short videos for social media

One at a time they are expensive: opening the project, understanding the brand and exporting cost the same as for a long video. **Offer them in packs** of four or eight a month, in the same style. You work in one go and the client pays less for each.

An example message:

> Four videos a month of up to one minute, with subtitles and music. You send me the footage on Monday and you have them on Friday. Two changes per video included. The month is paid in advance.

## What to put in writing

- [ ] Final length and number of versions (horizontal, vertical, without text…)
- [ ] How many hours of footage they send, and how it is sorted
- [ ] How many rounds of changes are included, and what the next one costs
- [ ] Who pays for music and stock footage
- [ ] Whether you deliver only the video or the project too (the project is charged separately)
- [ ] Half up front

**A change is not a new idea.** “Turn the music down” is a change. “Let's make it vertical, with another interview” is another job. Say so on the first day and there is no argument on the last.

## And if it is for a company

A TV ad is not the same as a birthday video, even if they last the same. Ask where it will be shown and for how long, and ask more for the first. And make sure the music can be used: if somebody claims it, you are the one they will call.
`,
    fuentes: [
      ['How long does it take to edit a video, Tasty Edits', 'https://www.tastyedits.com/how-long-does-it-take-to-edit-a-video/'],
      ['Why the “one hour per minute” rule fails, Vidrush', 'https://vidrush.ai/blog/how-long-does-it-take-to-edit-a-youtube-video'],
    ],
    relacionadas: ['how-much-to-charge-for-a-drawing', 'art-portfolio', 'copyright-for-artists'],
  },
  {
    slug: 'how-to-sell-paintings-online', es: 'vender-cuadros-por-internet', grupo: 'vender',
    titulo: 'How to sell paintings online: where, what they keep and how to ship them',
    corto: 'Sell your paintings online',
    descripcion: 'Selling directly or on an art website, what commission each one takes, what to write in the listing and how to pack a painting.',
    creada: DIA, actualizada: DIA,
    texto: `
The first paintings are almost never sold to strangers. They are sold to people who already follow you, or who know somebody who does. So the first step is not opening a shop: it is making sure that people who know you **know that you sell, what you sell and for how much**.

## Where to sell

### Directly, by message

You show the work, they write to you, you get paid and you ship it. There is no commission and you meet your buyer. In return, you do everything yourself.

It works if you make it easy: price in plain sight, size, and “write to me to reserve it”. **“DM for price” scares people away**: many are too shy to ask.

### On an art website

They provide the storefront and the payment. You provide the work and part of the price.

| Website | What it keeps | How you get in |
|---|---|---|
| **Etsy** | 6.5% of the sale (shipping included), $0.20 per listing, and payment processing: in the US, 3% + $0.25 | Open to everybody |
| **Saatchi Art** | 40% of the sale of an original | Open, with review |
| **Singulart** | 50%, plus a monthly fee | They choose |

Terms change often: look at the official page before you upload anything. Figures from December 2026.

**Is it worth it?** If they bring you buyers you wouldn't have, yes. If you are the one who has to take people there, sell on your own.

### In your own shop

It makes sense once you sell every month. Before that, it is a lot of work for few visits.

## The listing: what it has to say

1. **Five photos:** the whole work from the front, a close detail, the side, the signature, and the work on a wall with something beside it for scale, such as a chair.
2. **The details:** title, year, medium and size. You can write them [here](/en/guides/artwork-label).
3. **Two sentences** about the work. Where it comes from, not what the viewer has to feel.
4. **The price,** and what it includes: frame, shipping, certificate.
5. **How long it takes to arrive.**

> **Kitchen Window, 2026.** Acrylic on canvas, 20 × 28 in. I painted it from the table where I have breakfast, at seven on a Sunday morning. $480, unframed. With a signed certificate. It ships on Monday.

Not sure what price to put? Use the [calculator](/en/guides/how-to-price-a-painting).

## Getting paid without surprises

- **Get paid before you ship.** Always.
- **Be wary of anybody who offers more than you ask.** “I'll pay you 200 extra and you give it to my shipper” is a very old scam: the payment is cancelled and you have already sent your money.
- **Wait until you see the money in your account,** not a screenshot of the transfer.
- **Keep the conversation.**

## How to pack a painting

1. **Glassine or acid-free tissue** over the paint. Never bubble wrap directly: it leaves marks.
2. **Cardboard or foam corners.**
3. **Bubble wrap** with the bubbles facing out, two turns.
4. **A sheet of stiff cardboard** on each side, a little larger than the painting.
5. **A box with an inch or two of room** on every side, filled so that nothing moves. Shake it: if you hear something, it needs more filling.
6. **Take photos** before you close it. They are your proof if it arrives broken.

An oil has to be completely dry. Large canvases without stretcher bars travel best rolled in a wide tube, with the paint facing out.

Insure it for the price of the work, and check first what the insurance leaves out: many carriers don't cover works of art.

## If the buyer changes their mind

When you sell as a business to somebody in the European Union or the UK, they have 14 days to return it. It doesn't apply to work made to order. In the United States there is no general rule for online sales: your own policy counts. Say it clearly in the listing.

## After the sale

- **Write when it arrives.** “Did it get there safely? Where are you going to hang it?”
- **Ask for a photo** of the painting in its place, and permission to show it. It sells more than any ad.
- **Write down who has it.** Whoever buys once is the most likely to buy again.

*If you sell often, find out what you have to declare where you live.*
`,
    fuentes: [
      ['Fees policy, Etsy', 'https://www.etsy.com/legal/fees'],
      ['Tips for pricing your artwork, Saatchi Art', 'https://support.saatchiart.com/hc/en-us/articles/14666580850203'],
      ['Terms for artists, Singulart', 'https://www.singulart.com/en/application'],
    ],
    relacionadas: ['how-to-price-a-painting', 'how-to-photograph-a-painting', 'certificate-of-authenticity'],
  },
  {
    slug: 'certificate-of-authenticity', es: 'certificado-de-autenticidad', grupo: 'vender',
    titulo: 'Certificate of authenticity for artwork: template to fill in and print',
    corto: 'Make a certificate of authenticity',
    descripcion: 'Fill in the details of your work and download the certificate as a PDF, ready to sign. And what it must include to be worth something.',
    creada: DIA, actualizada: DIA, guino: 'The work has its paper. It can have its place too.',
    texto: `
A certificate of authenticity is a signed page where you say: I made this work, it is this one and no other. It goes with the painting when it changes hands. If you made the work, **you sign it**: you don't need anybody else.

{{certificado}}

## What it has to include

- **Your name,** and your artist name if you sign with it.
- **The title and the year** of the work.
- **The medium and the support:** oil on canvas, watercolor on paper.
- **The size,** always height × width. If it has depth, at the end.
- **A photo of the work.** It is what ties the page to the painting.
- **Whether it is unique or part of an edition.** In an edition, the number: 3/30.
- **Where the signature is:** front, bottom right, back.
- **The date and your signature by hand.** Without a signature it is just a printed page.

There is no official form you have to use. What gives it value is that the details match the work and that you can answer for them.

## How to use it well

1. **Print two and sign both.** One goes with the work and you keep the other.
2. **Use heavy paper,** around 80 lb cover (200 g). You notice it in the hand.
3. **Don't glue it to the painting.** Give it in an envelope: if the painting is lost, the paper shouldn't be.
4. **Number your certificates** and keep a list of who bought each work. In ten years you will be glad.
5. **Don't email it in a file that can be changed.** The one that counts is signed by hand.

## Prints, photos and sculptures: how many copies are “original”

When there are several copies, the certificate has to say how many. There is no single rule in the world, but some laws set a limit, and they are a good reference:

| Work | United States: “visual art” in copyright law | Spain: “art” for sales tax |
|---|---|---|
| Photography | Up to 200, signed and numbered, taken for exhibition | Up to 30, signed and numbered |
| Prints | Up to 200, signed and numbered | Up to 200, from plates worked by hand |
| Sculpture | Up to 200, numbered, with the artist's mark | Up to 8 casts |

You can sell more copies, of course. It is just that then it is an open edition or a reproduction, and you have to say so.

**When you say a number, keep it.** If you sell a photo as “1 of 30”, there can never be a thirty-first.

## What a certificate doesn't do

- **It doesn't hand over your rights.** Whoever buys the painting takes the painting, not the permission to make T-shirts with it. We explain it in the [copyright guide](/en/guides/copyright-for-artists).
- **It isn't an appraisal.** It says who made the work, not what it is worth. That is why the price goes on the invoice or the receipt.
- **It doesn't work for other people's art.** If you have inherited an old painting, the one who can certify it is an expert in that artist or whoever manages their estate.
`,
    fuentes: [
      ['17 U.S.C. § 101, “work of visual art” (Cornell Law School)', 'https://www.law.cornell.edu/uscode/text/17/101'],
      ['Spanish VAT law 37/1992, article 136 (in Spanish)', 'https://www.boe.es/buscar/act.php?id=BOE-A-1992-28740'],
    ],
    relacionadas: ['how-to-price-a-painting', 'how-to-sign-a-painting', 'artwork-label'],
  },
];

export const PROTEGER: GuiaEn[] = [
  {
    slug: 'how-to-sign-a-painting', es: 'firmar-un-cuadro', grupo: 'proteger',
    titulo: 'How to sign a painting: where, with what and when',
    corto: 'Sign a painting',
    descripcion: 'Front or back, brush or marker, before or after the varnish. Oil, acrylic, watercolor, prints, photos and digital art.',
    creada: DIA, actualizada: DIA,
    texto: `
The most common way is to sign **at the bottom right, with the same paint as the painting, when it is finished and before you varnish it**. From there you can do it any other way, as long as two things hold: people can read who you are, and it doesn't come off.

## With what, for each kind of work

| Work | What to sign with | When |
|---|---|---|
| Oil | Slightly thinned oil and a fine long-haired brush | When it is dry to the touch. If you slip, a cloth wipes it off |
| Acrylic | Acrylic with a little water, or an acrylic marker | When it is dry |
| Watercolor | Pencil, or the watercolor itself | When the paper is completely dry |
| Drawing | The same pencil or the same ink | Before you fix it |
| Pastel and charcoal | A sharpened pastel pencil | Before you fix it |
| Prints | Pencil, in the margin, under the image | When the ink is dry |
| Photography | On the back, with an acid-free marker, or on a signed label | When the print is dry |
| Digital art | A layer of its own, so you can remove it | At the end. On the printed copy, by hand |

**Don't sign with a ballpoint or an ordinary marker.** Light fades it, and it can bleed through the canvas.

## Where

- **Bottom right** is where everybody looks first. Bottom left is just as good if the right gets in the way.
- **Leave about an inch to the edge.** If it is too close, the frame covers it.
- **On the side of the canvas,** if you don't want it to show from the front.
- **Only on the back,** if the signature breaks the picture. It is very common in abstract painting.

## So that it doesn't eat the painting

- **A color already in the work,** a little lighter or darker than the background.
- **Small.** If it is the first thing you see when you walk into the room, it is too big.
- **Along the bottom edge,** straight, even if your usual signature climbs.

## First name, last name or artist name?

Whatever you like, but **always the same**. Somebody who finds a painting of yours in thirty years must be able to look you up. “M. G.” helps nobody; “Marta Gil” does.

Don't use the signature you have on your ID or at the bank. Everybody is going to see the one on your paintings.

## What goes on the back

The back is where you really write. In pencil or acrylic marker, on the stretcher bars and not on the canvas:

> Marta Gil
> *Kitchen Window*
> 2026
> Acrylic on canvas, 20 × 28 in

That way, even if the papers are lost, the painting still says who it is. It is the same information as the [artwork label](/en/guides/artwork-label).

**The year on the front?** Better on the back. A painting with “2023” in plain sight looks old if it takes you three years to sell it.

## Prints and numbered editions

In pencil, under the image and in this order: the number on the left, the title in the middle and the signature on the right.

> 3/30 · *Rooftop* · Marta Gil

“3/30” means copy number 3 of an edition of 30. The proofs you keep are marked “A/P”, artist's proof.

## What if it is already varnished?

Sign on the back. If you want it on the front, use an acrylic marker and put a thin coat of varnish over it, only there, and test it first in a corner.

## What it is for, apart from looking good

In many countries the law takes the person named on the work as its author unless somebody proves otherwise. It is so in Spain and in the UK. It doesn't replace keeping your sketches, but it is a good start. If you are going to sell it, add a [certificate of authenticity](/en/guides/certificate-of-authenticity).
`,
    fuentes: [
      ['Copyright, Designs and Patents Act 1988, section 104 (UK)', 'https://www.legislation.gov.uk/ukpga/1988/48/section/104'],
      ['Spanish copyright law, article 6 (in Spanish)', 'https://www.boe.es/buscar/act.php?id=BOE-A-1996-8930'],
    ],
    relacionadas: ['certificate-of-authenticity', 'copyright-for-artists', 'artwork-label'],
  },
  {
    slug: 'copyright-for-artists', es: 'derechos-de-autor-artistas', grupo: 'proteger',
    titulo: 'Copyright for artists: your drawings, paintings, photos and songs (US and UK)',
    corto: 'Know your copyright',
    descripcion: 'Your work is yours from the moment you make it. What registering changes, what a buyer really takes home and what to do if you are copied.',
    creada: DIA, actualizada: DIA,
    texto: `
**Your work is yours from the moment you make it.** You don't have to register it, put a © on it or publish it. It is so in the United States, in the United Kingdom and in almost every country in the world.

What does help is being able to prove you made it, and knowing what you give away when you sell it.

## If I sell a painting, what does the buyer get?

The painting. They can hang it, lend it and sell it again. **They can't make copies**: no prints, no T-shirts, no book cover. For that they need your permission, separately and in writing.

## How long it lasts

Your whole life plus 70 years, in the US and in the UK.

## Is it worth registering?

**In the United States, often yes.** The work is protected without it, but you have to register before you can sue over a US work. And timing matters: if you register before somebody copies it, or within three months of publishing it, you can claim statutory damages and attorney's fees. If you do it later, normally you can't, and proving how much you lost is hard.

- It is done online at the **US Copyright Office**. One work by one author costs $45; the standard application, $65 (December 2026; new fees are being studied).
- Several works can sometimes go in one application. Look at their group options.

**In the United Kingdom there is no register.** Nobody can sell you an official one.

Ideas, techniques and styles can't be registered. They don't belong to anybody either.

## Commissions: who owns the work?

- **In the UK,** the artist who made it, unless you agree something else in writing. It is different if you are an employee and it is part of your job.
- **In the US,** also the artist, unless you are an employee or you sign a paper saying it is a **“work made for hire”**. Look for those words before you sign: with them, the law treats the client as the author.

When somebody pays you for an illustration, a photo or a song, they are not “buying the work”: they are buying permission to use it in one way. Write it down:

- **What for:** “the album cover and its promotion on social media”
- **Where:** one country, Europe, the whole world
- **For how long:** two years, five years
- **Whether it is exclusive** or you can use it too
- **How much it costs** and when it is paid

Watch out for “all rights, in all media, in perpetuity”. Don't sign that for the price of a website illustration.

## The right to your name

In the **UK** you have the right to be named as the author, but you have to say so: write “Marta Gil asserts her right to be identified as the author of this work” in the contract or next to the work. In the **US**, that right covers paintings, drawings, sculptures and signed limited editions of 200 or fewer. For everything else, put it in the contract.

## If it is resold, part of it may be yours

In the **UK**, when a gallery, an auction house or another art professional takes part in the resale of your work for £1,000 or more, you are owed a royalty. It starts at 4% for the part of the price up to £50,000. A collecting society, such as DACS, collects it for you.

In the **US** there is no such right in federal law.

## How to keep proof without registering anything

- **Keep the process:** sketches, photos of the painting half done, the file with its layers, the separate tracks of the song. It is what a copycat doesn't have.
- **Keep the originals:** the RAW photo, the uncompressed file.
- **Publish with your name and the date.**
- **Sign your work.** There is a guide on [how to sign a painting](/en/guides/how-to-sign-a-painting).

## I have been copied: what do I do?

1. **Capture everything:** the whole page, with the address and the date in view. Do it before you write to anybody.
2. **Write politely.** Often it is somebody who didn't know. “Hi, this work is mine. Please take it down or add my name and a link before Friday.”
3. **Report it on the site where it is.** They all have a copyright form. In the US it is called a DMCA notice. Paste the link to your original post.
4. **If there is money involved,** such as a brand selling your drawing, talk to a copyright lawyer before you accept anything.

## Can I use other people's work?

- **Artists who died more than 70 years ago:** in the UK, almost always. In the US, look at the date instead: what was published more than 95 years ago is free to use.
- **“I found it on Google”:** no. Being able to see it doesn't mean you can use it.
- **With a Creative Commons license:** yes, if you do what it asks. Almost always, say whose it is.
- **Painting from somebody else's photo:** ask first. Your painting is an adaptation of their photo.

*This is general information, not legal advice. If there is money at stake, talk to a lawyer.*
`,
    fuentes: [
      ['Copyright in general, US Copyright Office', 'https://www.copyright.gov/help/faq/faq-general.html'],
      ['Fees, US Copyright Office', 'https://www.copyright.gov/about/fees.html'],
      ['17 U.S.C. § 412, registration and damages (Cornell Law School)', 'https://www.law.cornell.edu/uscode/text/17/412'],
      ['How copyright protects your work, GOV.UK', 'https://www.gov.uk/copyright'],
      ['Ownership of copyright works, GOV.UK', 'https://www.gov.uk/guidance/ownership-of-copyright-works'],
      ['Artist\'s Resale Right, GOV.UK', 'https://www.gov.uk/guidance/artists-resale-right'],
    ],
    relacionadas: ['how-to-sign-a-painting', 'certificate-of-authenticity', 'how-to-price-a-painting'],
  },
];
