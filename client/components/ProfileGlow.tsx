import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { softPicture } from '@/lib/soft-picture';
import { useTheme } from '@/hooks/use-theme';

// The light behind a profile takes the colours of the canvas in front (v1.1.54). It is painted on
// a tiny canvas (one dot for every 18 of the screen) already soft, dark and faded at the bottom,
// and the browser only stretches it: no blur to work out on every frame, on any device.

const DOT = 18;
const SOFT = 2.5;
const REACH = 6;
const FADE_MS = 700;
/** Colours melting need no more than this; the canvases sliding over them keep every frame for themselves. */
const STEP_MS = 45;
/** The picture goes past the edges, so its own borders never show. */
const PAST = 0.12;

const sheet = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

/** Averages a canvas with itself moved a few dots each way: a soft blur every browser can do. */
function soften(source: HTMLCanvasElement, across: boolean): HTMLCanvasElement {
  const canvas = sheet(source.width, source.height);
  const context = canvas.getContext('2d')!;
  context.drawImage(source, 0, 0);
  let total = 1;
  for (let step = 1; step <= REACH; step += 1) {
    const weight = Math.exp(-(step * step) / (2 * SOFT * SOFT));
    for (const way of [-step, step]) {
      total += weight;
      context.globalAlpha = weight / total;
      context.drawImage(source, across ? way : 0, across ? 0 : way);
    }
  }
  return canvas;
}

function paint(picture: HTMLCanvasElement, width: number, height: number, isDark: boolean): HTMLCanvasElement {
  const pad = Math.max(REACH, Math.ceil(Math.max(width, height) * PAST));
  const wide = sheet(width + pad * 2, height + pad * 2);
  const context = wide.getContext('2d')!;
  const scale = Math.max(wide.width / picture.width, wide.height / picture.height);
  const w = picture.width * scale;
  const h = picture.height * scale;
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, (wide.width - w) / 2, (wide.height - h) / 2, w, h);
  const soft = soften(soften(wide, true), false);

  const done = sheet(width, height);
  const last = done.getContext('2d')!;
  last.drawImage(soft, -pad, -pad);
  // A touch more colour, and the brightness each theme needs for the words to read well.
  last.globalCompositeOperation = 'saturation';
  last.globalAlpha = 0.1;
  last.fillStyle = '#f00';
  last.fillRect(0, 0, width, height);
  last.globalCompositeOperation = 'source-over';
  last.globalAlpha = isDark ? 0.38 : 0.1;
  last.fillStyle = isDark ? '#000' : '#fff';
  last.fillRect(0, 0, width, height);
  return done;
}

export interface ProfileGlowHandle {
  /** The picture to take the colours from, or nothing for no light. */
  show: (picture: string | null) => void;
}

const ProfileGlow = forwardRef<ProfileGlowHandle>(function ProfileGlow(_, ref) {
  const { isDark } = useTheme();
  const canvas = useRef<HTMLCanvasElement>(null);
  const wanted = useRef<string | null>(null);
  const dark = useRef(isDark);
  const frame = useRef(0);
  /** What is on screen right now, before the fade at the bottom. */
  const now = useRef<HTMLCanvasElement | null>(null);

  const go = async (slowly: boolean) => {
    const picture = wanted.current;
    const soft = picture ? await softPicture(picture) : null;
    const element = canvas.current;
    // Another one was asked for meanwhile, or the page is gone.
    if (!element || picture !== wanted.current || (picture && !soft)) return;
    const width = Math.max(8, Math.round(element.clientWidth / DOT));
    const height = Math.max(8, Math.round(element.clientHeight / DOT));
    const to = soft ? paint(soft, width, height, dark.current) : null;
    const from = now.current;
    if (element.width !== width || element.height !== height) { element.width = width; element.height = height; }
    const context = element.getContext('2d');
    if (!context) return;
    const fade = context.createLinearGradient(0, 0, 0, height);
    fade.addColorStop(0.3, '#000');
    fade.addColorStop(1, 'transparent');

    const mix = sheet(width, height);
    const mixing = mix.getContext('2d')!;
    const draw = (share: number) => {
      mixing.clearRect(0, 0, width, height);
      if (from) {
        mixing.globalAlpha = to ? 1 : 1 - share;
        mixing.drawImage(from, 0, 0, width, height);
      }
      if (to) {
        mixing.globalAlpha = share;
        mixing.drawImage(to, 0, 0);
      }
      now.current = mix;
      context.globalCompositeOperation = 'copy';
      context.drawImage(mix, 0, 0);
      context.globalCompositeOperation = 'destination-in';
      context.fillStyle = fade;
      context.fillRect(0, 0, width, height);
    };

    cancelAnimationFrame(frame.current);
    if (!slowly || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(1); return; }
    let start = 0;
    let last = 0;
    const step = (at: number) => {
      start ||= at;
      const spent = Math.min(1, (at - start) / FADE_MS);
      if (spent < 1 && at - last < STEP_MS) { frame.current = requestAnimationFrame(step); return; }
      last = at;
      draw(spent * spent * (3 - 2 * spent));
      if (spent < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  useImperativeHandle(ref, () => ({
    show: (picture) => {
      if (picture === wanted.current) return;
      wanted.current = picture;
      void go(true);
    },
  }));

  useEffect(() => {
    if (dark.current === isDark) return;
    dark.current = isDark;
    void go(true);
  }, [isDark]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const watcher = new ResizeObserver(() => {
      if (Math.max(8, Math.round(element.clientWidth / DOT)) !== element.width && now.current) void go(false);
    });
    watcher.observe(element);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  return <canvas ref={canvas} width={8} height={8} className="profile-glow" aria-hidden="true" />;
});

export default ProfileGlow;
