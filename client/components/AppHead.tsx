import { useContext, useLayoutEffect, type ReactNode } from 'react';
import { PageShown, headerLeaves } from '@/lib/header-morph';

/**
 * The top of an app-like page (v1.1.50): on a phone, the page's name in big letters and its own
 * button instead of the site's bar; the bar at the bottom already takes you everywhere.
 */
export default function AppHead({ title, children }: { title: string; children?: ReactNode }) {
  useBareTop();
  return (
    <div className="app-head">
      <h1>{title}</h1>
      {children && <div className="app-head-side">{children}</div>}
    </div>
  );
}

/** The site's bar slides away as a page without it comes in. */
export function useBareTop() {
  const shown = useContext(PageShown);
  useLayoutEffect(() => {
    if (shown) headerLeaves();
  }, [shown]);
}
