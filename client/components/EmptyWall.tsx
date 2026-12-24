import type { ReactNode } from 'react';

const SHAPES = ['4 / 5', '1 / 1', '3 / 4', '5 / 4', '2 / 3', '1 / 1'];

/** Where works would hang and there are none yet: empty frames, what will go there and what to do. */
export default function EmptyWall({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="wall-empty">
      <div className="wall-frames" aria-hidden="true">
        {SHAPES.map((shape, i) => (
          <span key={i} className="wall-frame" style={{ aspectRatio: shape, ['--i' as string]: i, ['--tilt' as string]: `${i % 2 ? -1.4 : 1.4}deg` }} />
        ))}
      </div>
      <div className="wall-words">
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {children}
      </div>
    </div>
  );
}
