// The colour of a work, made deep enough to be a wall with light letters over it.

const asked = new Map<string, Promise<string | null>>();

function hsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, s, l];
}

function hex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  return `#${[0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  }).join('')}`;
}

/** The hue that fills most of a picture, as a deep wall colour. Exported apart so it can be tested. */
export function wallColor(pixels: ArrayLike<number>): string {
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, x: 0, y: 0, s: 0 }));
  let seen = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue;
    seen += 1;
    const [h, s, l] = hsl(pixels[i], pixels[i + 1], pixels[i + 2]);
    // Almost black, white or grey says little about its colour.
    if (l < 0.06 || l > 0.94 || s < 0.12) continue;
    const bin = bins[Math.floor(h / 15) % 24];
    const weight = s * (1 - Math.abs(l - 0.45));
    bin.weight += weight;
    bin.x += Math.cos((h * Math.PI) / 180) * weight;
    bin.y += Math.sin((h * Math.PI) / 180) * weight;
    bin.s += s * weight;
  }
  const best = bins.reduce((a, b) => (b.weight > a.weight ? b : a));
  if (!seen || best.weight < seen * 0.01) return '#1b1b1c'; // black and white works keep a black wall
  const hue = ((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360;
  // Greens and yellows look lighter than blues at the same number: they go a little deeper.
  const light = hue > 40 && hue < 190 ? 0.15 : 0.19;
  return hex(hue, Math.min(0.58, Math.max(0.24, best.s / best.weight)), light);
}

export function artColor(url: string): Promise<string | null> {
  const before = asked.get(url);
  if (before) return before;
  const job = (async () => {
    // Its own address: a copy kept without permission to be read would be refused.
    const answer = await fetch(`${url}${url.includes('?') ? '&' : '?'}color=1`, { mode: 'cors' });
    if (!answer.ok) throw new Error(`http_${answer.status}`);
    const image = await createImageBitmap(await answer.blob());
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 40;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('no canvas');
    context.drawImage(image, 0, 0, 40, 40);
    return wallColor(context.getImageData(0, 0, 40, 40).data);
  })().catch(() => { asked.delete(url); return null; });
  asked.set(url, job);
  return job;
}
