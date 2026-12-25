import { smallUrl } from './small-photo';

// A thumbnail of a few dozen pixels, made once per picture. Stretched, it is already out of focus:
// the light behind a profile and the sides of its canvases use it instead of a live blur, which the
// graphics card would have to work out again on every frame.

const LONGEST = 96;
const KEEP = 80;
const made = new Map<string, Promise<HTMLCanvasElement | null>>();

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      // Read away from the page's own work when the browser can.
      if (image.decode) image.decode().then(() => resolve(image), () => resolve(image));
      else resolve(image);
    };
    image.onerror = () => reject(new Error('not found'));
    image.src = url;
  });
}

async function make(full: string): Promise<HTMLCanvasElement> {
  const small = smallUrl(full);
  const image = await load(small).catch((error) => { if (small !== full) return load(full); throw error; });
  const scale = Math.min(1, LONGEST / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('no canvas');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function softPicture(full: string): Promise<HTMLCanvasElement | null> {
  const seen = made.get(full);
  if (seen) return seen;
  if (made.size >= KEEP) made.delete(made.keys().next().value as string);
  const job = make(full).catch(() => { made.delete(full); return null; });
  made.set(full, job);
  return job;
}
