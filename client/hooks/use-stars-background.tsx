import { useEffect } from 'react';

/**
 * How a star twinkles (v1.1.54): in tiny steps that fall on the same tenth of a second for all of
 * them. Eighty stars each going at their own pace made the whole page be drawn again sixty times a
 * second, even with nobody touching it; this way it rests between one step and the next.
 */
const BEAT = 0.1;
export function twinkle(): { duration: string; delay: string; steps: string } {
  const beats = 10 + Math.floor(Math.random() * 16);
  return {
    duration: `${(beats * 2 * BEAT).toFixed(1)}s`,
    delay: `${(Math.floor(Math.random() * 10) * BEAT).toFixed(1)}s`,
    steps: `steps(${beats})`,
  };
}

// Runs after every render on purpose: a page may only show its container once it
// has finished loading, and a container that already has its stars is left alone.
// The stars carry no theme: the styles show them in dark mode and hide them in light.
export function useStarsBackground(containerId: string = 'stars-background') {
  useEffect(() => {
    const container = document.getElementById(containerId);
    if (!container || container.childElementCount > 0) return;

    // Every star is a running animation: phones get fewer so scrolling stays smooth.
    const mainStars = window.matchMedia('(max-width: 640px), (pointer: coarse)').matches ? 30 : 80;
    for (let i = 0; i < mainStars; i++) {
      const star = document.createElement('div');
      star.className = 'star';

      // bias more stars towards the left side for composition
      let x: number;
      if (i < mainStars * 0.75) {
        x = Math.random() * 40; // left-heavy
      } else {
        x = 40 + Math.random() * 60;
      }

      const y = Math.random() * 100;
      const size = Math.random() * 2 + 0.5;
      const { duration, delay, steps } = twinkle();

      star.style.left = x + '%';
      star.style.top = y + '%';
      star.style.width = size + 'px';
      star.style.height = size + 'px';
      star.style.setProperty('--duration', duration);
      star.style.setProperty('--delay', delay);
      star.style.animationTimingFunction = steps;

      container.appendChild(star);
    }
  });
}
