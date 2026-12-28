import { useEffect, useRef, useState } from 'react';
import Reveal from '@/components/Reveal';
import { mountGoogleTwin } from '@/lib/google-id';
import { googleNotHere, inAppBrowser } from '@/lib/in-app-browser';

interface Props {
  open: boolean;
  es: boolean;
  /** The way through Supabase, where Google's own button is not on the page. */
  onGoogle: () => void;
  onMakePassword: () => void;
}

const LINK = 'inline-link';

/**
 * The email and password did not work. It never says which of the two, nor whether the address has
 * an account, and it gives the way out to whoever joined with Google and has no password.
 */
export default function SignInFailed({ open, es, onGoogle, onMakePassword }: Props) {
  const google = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const app = inAppBrowser();
  const [told, setTold] = useState(false);

  useEffect(() => {
    if (!open) { setTold(false); return; }
    if (app || !google.current) return;
    setReady(mountGoogleTwin(google.current, es ? 'es' : 'en'));
  }, [open, es, app]);

  const word = es ? 'botón de Google' : 'Google button';
  return (
    <Reveal open={open} className="!mt-0">
      <div role="alert" className="pt-4 space-y-3 text-sm leading-relaxed text-[hsl(var(--foreground))]">
        {open && (
          <>
            <p className="text-red-500">{es ? 'No hemos podido entrar con esos datos.' : 'We could not sign you in with those details.'}</p>
            <p>
              {es ? '¿Creaste tu cuenta con Google? Entra con el ' : 'Did you join with Google? Sign in with the '}
              <span className="relative inline-block whitespace-nowrap">
                <button type="button" tabIndex={ready ? -1 : 0} aria-hidden={ready} onClick={() => (app ? setTold(true) : onGoogle())} className={LINK}>{word}</button>
                {/* Google's real button, nearly invisible, over the words: the same tap as the big one. */}
                <span
                  ref={google}
                  aria-label={word}
                  className={`absolute -inset-x-1 -inset-y-1.5 flex items-center justify-center overflow-hidden opacity-[0.011] ${ready ? 'pointer-events-auto' : 'pointer-events-none'}`}
                />
              </span>
              .
            </p>
            {app && <Reveal open={told} className="!mt-0"><p role="status" className="pt-3">{told && googleNotHere(app, es)}</p></Reveal>}
            <p>
              {es ? 'Si prefieres usar contraseña, ' : 'If you prefer a password, '}
              <button type="button" onClick={onMakePassword} className={`${LINK} text-left`}>
                {es ? 'te mandamos un correo para crearla' : 'we will email you a link to create one'}
              </button>
              .
            </p>
          </>
        )}
      </div>
    </Reveal>
  );
}
