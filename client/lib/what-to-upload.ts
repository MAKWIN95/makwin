// What belongs on MAKWIN and what does not. The window before uploading and the
// rules page say the same thing in the same words, so nobody reads two versions.

/** The point of the rules that explains it all, with examples of what a series is. */
export const RULES_LINK = '/condiciones#solo-obras';

export interface WhatToUpload {
  title: string;
  test: string;
  yesTitle: string;
  yes: string[];
  noTitle: string;
  no: string[];
  carousel: string;
  /** What a video must be (v1.1.46): cinema, not everyday clips. In the window before uploading. */
  video: string;
  /** The same, short, under a video being uploaded. */
  videoShort: string;
  /** Under «Cuadro o pieza» / «Fotografía» (v1.1.96): which one, before and after choosing. */
  kinds: { ask: string; pintura: string; fotografia: string };
  nuance: string;
  more: string;
  ok: string;
}

export const WHAT_TO_UPLOAD: Record<'es' | 'en', WhatToUpload> = {
  es: {
    title: 'MAKWIN es para obras',
    test: 'Sube lo que colgarías en una exposición o pondrías en tu portfolio.',
    yesTitle: 'Sí',
    yes: ['Una obra o una serie', 'Lo que creas con las manos: escultura, cerámica, ropa, repostería…', 'El proceso y los detalles de una obra'],
    noTitle: 'Mejor en otra red',
    no: ['Selfis y fotos del día a día', 'Viajes, fiestas y bodas', 'Memes y capturas de pantalla'],
    carousel: 'En un carrusel, todas las fotos deben ser de la misma obra, también desde varios lados, o de la misma serie.',
    video: 'Un vídeo tiene que ser una obra: un corto, un videoclip, videoarte o un montaje con mirada de cine. Nada de vlogs ni vídeos del día a día.',
    videoShort: 'Sube vídeos que sean obra: un corto, un videoclip, videoarte o un montaje cuidado, con mirada de cine. Nada de vlogs ni del día a día.',
    kinds: {
      ask: '¿Enseñas algo que has creado o la obra es la propia foto?',
      pintura: 'Algo que has creado y enseñas en imagen: un cuadro, un dibujo, una escultura, una miniatura, un vestido, un postre…',
      fotografia: 'La obra es la propia foto. Si la foto enseña algo que has creado, elige «Cuadro o pieza».',
    },
    nuance: 'Un autorretrato, una foto de un viaje o un plato sí pueden ser una obra, si los has creado tú con intención artística.',
    more: 'Más información',
    ok: 'Entendido',
  },
  en: {
    title: 'MAKWIN is for artworks',
    test: 'Share what you would hang in an exhibition or put in your portfolio.',
    yesTitle: 'Yes',
    yes: ['An artwork or a series', 'What you make by hand: sculpture, ceramics, clothes, cakes…', 'The process and the details of a work'],
    noTitle: 'Better on another network',
    no: ['Selfies and everyday photos', 'Trips, parties and weddings', 'Memes and screenshots'],
    carousel: 'In a carousel, every photo must belong to the same work, from any side, or to the same series.',
    video: 'A video must be an artwork: a short film, a music video, video art or an edit with a filmmaker’s eye. No vlogs or everyday clips.',
    videoShort: 'Share videos that are artworks: a short film, a music video, video art or a careful edit with a filmmaker’s eye. No vlogs or everyday clips.',
    kinds: {
      ask: 'Are you showing something you made, or is the photo itself the work?',
      pintura: 'Something you made, shown in a picture: a painting, a drawing, a sculpture, a miniature, a dress, a cake…',
      fotografia: 'The photo itself is the work. If it shows something you made, choose “Art piece”.',
    },
    nuance: 'A self-portrait, a photo from a trip or a dish can be an artwork, if you made it with artistic intent.',
    more: 'More information',
    ok: 'Got it',
  },
};
