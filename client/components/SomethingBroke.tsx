import { Component, type ErrorInfo, type ReactNode } from 'react';

// If a page breaks, whoever is looking gets words and a way out, never a blank screen. The bar and
// the rest of MAKWIN stay up; going to another page (`where` changes) starts clean.
const RELOADED_KEY = 'makwin:recargada-por-fallo';
const RELOAD_AGAIN_AFTER_MS = 60 * 1000;

/** A piece of the site that is no longer online: a newer version came out, and loading the page brings it. */
export const isMissingPiece = (error: unknown) => /dynamically imported module|module script failed|importing a module|reading 'default'|undefined is not an object.*default|property "default"|Unable to preload|ChunkLoad/i.test(String((error as Error)?.message ?? error));

/** True when it is worth loading the page again by itself: once, never in a circle. */
export function mayReload(now = Date.now()): boolean {
  try {
    if (now - (Number(sessionStorage.getItem(RELOADED_KEY)) || 0) < RELOAD_AGAIN_AFTER_MS) return false;
    sessionStorage.setItem(RELOADED_KEY, String(now));
    return true;
  } catch {
    return false;
  }
}

interface Props { children: ReactNode; where: string; es: boolean }

export default class SomethingBroke extends Component<Props, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[SomethingBroke]', error, info.componentStack);
    if (isMissingPiece(error) && mayReload()) window.location.reload();
  }

  componentDidUpdate(before: Props) {
    if (this.state.broken && before.where !== this.props.where) this.setState({ broken: false });
  }

  render() {
    if (!this.state.broken) return this.props.children;
    const { es } = this.props;
    return (
      <div role="alert" className="min-h-screen flex items-center justify-center bg-[hsl(var(--background))] px-6">
        <div className="wall-words page-enter">
          <h1>{es ? 'Esta página se ha descolgado' : 'This page fell off the wall'}</h1>
          <p>{es ? 'Ha fallado algo por nuestra parte. Vuelve a cargarla y seguramente se arregle.' : 'Something failed on our side. Load it again and it will most likely be fine.'}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => window.location.reload()} className="glass-button glass-button--primary">{es ? 'Volver a cargar' : 'Load it again'}</button>
            <a href="/" className="glass-button">{es ? 'Ir a la galería' : 'Go to the gallery'}</a>
          </div>
        </div>
      </div>
    );
  }
}
