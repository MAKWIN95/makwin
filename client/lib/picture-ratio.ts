// The shape of a picture, asked for once: whoever lays pictures out needs it before drawing.
const known = new Map<string, number>();
const asking = new Map<string, Promise<number>>();
const GIVE_UP_MS = 6000;

export const knownRatio = (url: string): number | undefined => known.get(url);

function look(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => reject(new Error('too slow')), GIVE_UP_MS);
    image.onload = () => {
      clearTimeout(timer);
      if (image.naturalWidth && image.naturalHeight) resolve(image.naturalWidth / image.naturalHeight);
      else reject(new Error('no size'));
    };
    image.onerror = () => { clearTimeout(timer); reject(new Error('not found')); };
    image.src = url;
  });
}

/** Width divided by height. `fallback` is the full photo, for works without a light copy; a square if nothing answers. */
export function measureRatio(url: string, fallback?: string): Promise<number> {
  const seen = known.get(url);
  if (seen) return Promise.resolve(seen);
  const running = asking.get(url);
  if (running) return running;
  const job = look(url)
    .catch((error) => { if (fallback && fallback !== url) return look(fallback); throw error; })
    .then((ratio) => { known.set(url, ratio); return ratio; })
    // Not remembered, so the next visit asks again.
    .catch(() => 1)
    .finally(() => asking.delete(url));
  asking.set(url, job);
  return job;
}
