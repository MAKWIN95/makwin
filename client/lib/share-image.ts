import type { Work } from '@/lib/supabase';
import { MARK_CENTRE, MARK_PATH, MARK_STROKE } from '@shared/logo';
import { isProse, loadPoemFont, poemFont } from '@/lib/poem-fonts';
import { esPrimeraObra } from '@shared/lanzamiento';

// The picture an artist shares when a work goes up (v1.1.48): the work hanging on MAKWIN's
// dark wall, its label under it and the artist's address. Drawn here, in the browser, at the
// size of a story. Everything that matters stays clear of the top and bottom strips where
// Instagram and TikTok put their own buttons.
const WIDTH = 1080;
const HEIGHT = 1920;
const ART = { top: 260, width: 860, height: 830 };
const LIGHT = '#F2F2F0';
const LOAD_MS = 8000;

export const isPhotoWork = (work: Pick<Work, 'work_type'>) => work.work_type === 'pintura' || work.work_type === 'fotografia';
export const pictureOfWork = (work: Pick<Work, 'work_type' | 'cover_url' | 'file_url'>) => work.cover_url || (isPhotoWork(work) ? work.file_url : null) || null;

function loadPicture(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = window.setTimeout(() => reject(new Error('picture took too long')), LOAD_MS);
    // Its own address: the copy the page already holds was fetched without permission to draw it.
    image.crossOrigin = 'anonymous';
    image.onload = () => { window.clearTimeout(timer); resolve(image); };
    image.onerror = () => { window.clearTimeout(timer); reject(new Error('picture did not load')); };
    image.src = /^https?:/.test(src) ? `${src}${src.includes('?') ? '&' : '?'}para=imagen` : src;
  });
}

/** Breaks a text into lines that fit; what does not fit in `max` lines ends in «…». */
export function wrapLines(text: string, fits: (line: string) => boolean, max: number): string[] {
  const lines: string[] = [];
  let cut = false;
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      let rest = word;
      if (line && fits(`${line} ${rest}`)) { line = `${line} ${rest}`; continue; }
      if (line) lines.push(line);
      // A single word longer than the line is cut by letters.
      while (rest.length > 1 && !fits(rest)) {
        let size = rest.length - 1;
        while (size > 1 && !fits(rest.slice(0, size))) size -= 1;
        lines.push(rest.slice(0, size));
        rest = rest.slice(size);
      }
      line = rest;
    }
    lines.push(line);
    if (lines.length > max) { cut = true; break; }
  }
  if (!cut && lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1].replace(/[\s.,;:]+$/, '');
  while (last && !fits(`${last}…`)) last = last.slice(0, -1);
  kept[max - 1] = `${last}…`;
  return kept;
}

function drawWall(c: CanvasRenderingContext2D) {
  c.fillStyle = '#0E0E0F';
  c.fillRect(0, 0, WIDTH, HEIGHT);
  // The lamp over the work.
  const lamp = c.createRadialGradient(WIDTH / 2, 620, 60, WIDTH / 2, 700, 1050);
  lamp.addColorStop(0, 'rgba(255,255,255,0.20)');
  lamp.addColorStop(0.45, 'rgba(255,255,255,0.08)');
  lamp.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = lamp;
  c.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawWires(c: CanvasRenderingContext2D, x: number, y: number, w: number) {
  c.strokeStyle = 'rgba(255,255,255,0.28)';
  c.lineWidth = 2;
  for (const at of [x + w * 0.2, x + w * 0.8]) {
    c.beginPath();
    c.moveTo(at, 0);
    c.lineTo(at, y);
    c.stroke();
  }
}

function withShadow(c: CanvasRenderingContext2D, draw: () => void) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.65)';
  c.shadowBlur = 70;
  c.shadowOffsetY = 34;
  draw();
  c.restore();
}

/** Hangs the work and returns where it ends. */
async function drawArt(c: CanvasRenderingContext2D, work: Work): Promise<number> {
  const src = pictureOfWork(work);
  if (src) {
    const image = await loadPicture(src);
    const scale = Math.min(ART.width / image.naturalWidth, ART.height / image.naturalHeight);
    const w = Math.round(image.naturalWidth * scale);
    const h = Math.round(image.naturalHeight * scale);
    const x = Math.round((WIDTH - w) / 2);
    const y = ART.top + Math.round((ART.height - h) / 2);
    drawWires(c, x, y, w);
    withShadow(c, () => c.drawImage(image, x, y, w, h));
    return y + h;
  }
  // A poem hangs as its page; a song or a video with no cover, as a poster with its name.
  const poem = work.work_type === 'poema' && !!work.description;
  const family = poem ? poemFont(work.poem_font).family : 'Inter, sans-serif';
  const size = poem ? Math.round(40 * poemFont(work.poem_font).scale) : 92;
  if (poem) loadPoemFont(work.poem_font);
  const font = `${poem ? 400 : 800} ${size}px ${family}`;
  await document.fonts.load(font).catch(() => undefined);
  c.font = font;
  const lineHeight = Math.round(size * (poem ? 1.55 : 1.05));
  const lines = wrapLines(poem ? work.description!.trim() : work.title, (line) => c.measureText(line).width <= ART.width - 160, poem ? 12 : 5);
  const h = Math.min(ART.height, Math.max(620, lines.length * lineHeight + 200));
  const x = (WIDTH - ART.width) / 2;
  const y = ART.top + Math.round((ART.height - h) / 2);
  drawWires(c, x, y, ART.width);
  withShadow(c, () => { c.fillStyle = poem ? '#F7F7F5' : '#1B1C1E'; c.fillRect(x, y, ART.width, h); });
  c.fillStyle = poem ? '#0E0E0F' : LIGHT;
  const prose = poem && isProse(work.description);
  c.textAlign = prose ? 'left' : 'center';
  c.textBaseline = 'middle';
  const first = y + h / 2 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => c.fillText(line, prose ? x + 80 : WIDTH / 2, first + i * lineHeight));
  return y + h;
}

function drawSeal(c: CanvasRenderingContext2D, y: number, words: string) {
  c.font = '600 30px Inter, sans-serif';
  const text = c.measureText(words).width;
  const h = 64;
  const w = 58 + text + 34;
  const x = (WIDTH - w) / 2;
  c.beginPath();
  c.roundRect(x, y, w, h, h / 2);
  c.fillStyle = LIGHT;
  c.fill();
  c.save();
  c.translate(x + 36, y + h / 2);
  c.scale(0.27, 0.27);
  c.translate(-MARK_CENTRE.x, -MARK_CENTRE.y);
  c.fillStyle = '#0E0E0F';
  c.strokeStyle = '#0E0E0F';
  c.lineWidth = MARK_STROKE;
  c.lineJoin = 'round';
  const mark = new Path2D(MARK_PATH);
  c.fill(mark);
  c.stroke(mark);
  c.restore();
  c.fillStyle = '#0E0E0F';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(words, x + 58, y + h / 2 + 1);
}

export async function makeShareImage(work: Work, artist: { username: string; display_name?: string | null }, es: boolean): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('no canvas');
  await Promise.all(['400 34px Inter', '600 30px Inter', '700 54px Inter', '800 56px Inter'].map((font) => document.fonts.load(font).catch(() => undefined)));

  drawWall(c);
  const bottom = await drawArt(c, work);

  // The label, like the one beside a painting in a museum.
  let y = Math.max(bottom + 70, 1090);
  c.textAlign = 'center';
  c.textBaseline = 'top';
  c.fillStyle = LIGHT;
  if (pictureOfWork(work) || work.work_type === 'poema') {
    c.font = '700 54px Inter, sans-serif';
    for (const line of wrapLines(work.title, (text) => c.measureText(text).width <= 900, 2)) {
      c.fillText(line, WIDTH / 2, y);
      y += 64;
    }
  }
  c.font = '400 36px Inter, sans-serif';
  c.globalAlpha = 0.72;
  c.fillText(wrapLines(artist.display_name || `@${artist.username}`, (text) => c.measureText(text).width <= 900, 1)[0], WIDTH / 2, y + 6);
  c.globalAlpha = 1;
  if (esPrimeraObra(work.created_at)) drawSeal(c, y + 78, es ? 'Primeras obras' : 'First works');

  c.fillStyle = LIGHT;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = '800 56px Inter, sans-serif';
  c.letterSpacing = '-1.7px';
  c.fillText('makwin', WIDTH / 2, 1570);
  c.letterSpacing = '0px';
  c.font = '400 32px Inter, sans-serif';
  c.globalAlpha = 0.72;
  c.fillText(`makwin.art/u/${artist.username}`, WIDTH / 2, 1622);
  c.globalAlpha = 1;

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('could not make the picture');
  return new File([blob], `makwin-${artist.username}.jpg`, { type: 'image/jpeg' });
}
