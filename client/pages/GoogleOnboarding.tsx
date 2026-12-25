import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { useI18n } from '@/lib/i18n';
import { getPasswordPolicyError, getPasswordStrengthScore } from '@/lib/passwordPolicy';
import { checkUsernameAvailability, type UsernameAvailability } from '@/lib/usernameAvailability';
import { isValidUsername, normalizeUsername, USERNAME_MAX_LENGTH } from '@shared/username';
import { getAuthErrorMessage } from '@/lib/authErrors';
import { useStarsBackground } from '@/hooks/use-stars-background';
import LegalConsent from '@/components/LegalConsent';
import { takeReturn } from '@/lib/return-to';

function parseSuggestedUsername(email?: string) {
  if (!email) return '';
  const local = email.split('@')[0] || '';
  return local.replace(/[^a-z0-9_.]/gi, '').replace(/^[._]+|[._]+$/g, '').toLowerCase();
}

function validateUsername(username: string) {
  return isValidUsername(username);
}

async function findAvailableUsername(base: string, accessToken?: string): Promise<{ username: string | null; status: 'available' | 'taken' | 'error' }> {
  const cleanedBase = (base || '').replace(/[^a-z0-9_.]/gi, '').replace(/^[._]+|[._]+$/g, '').toLowerCase();
  const sanitized = (cleanedBase.length >= 3 ? cleanedBase : 'artista').slice(0, USERNAME_MAX_LENGTH);
  const candidates = sanitized ? [sanitized, `${sanitized}1`, `${sanitized}_1`, `${sanitized}art`, `${sanitized}.art`] : ['artista', 'artista1'];

  for (const candidate of candidates) {
    if (!candidate || !validateUsername(candidate)) continue;
    const availability = await checkUsernameAvailability(candidate, accessToken);
    if (availability === 'available') return { username: candidate, status: 'available' };
    if (availability === 'error') return { username: null, status: 'error' };
  }

  let index = 2;
  while (index < 30) {
    const candidate = `${sanitized.slice(0, USERNAME_MAX_LENGTH - 2)}${index}`;
    if (!validateUsername(candidate)) {
      index += 1;
      continue;
    }
    const availability = await checkUsernameAvailability(candidate, accessToken);
    if (availability === 'available') return { username: candidate, status: 'available' };
    if (availability === 'error') return { username: null, status: 'error' };
    index += 1;
  }

  return { username: null, status: 'taken' };
}

export default function GoogleOnboardingPage() {
  const { user, session, completeGoogleSignUp, needsUsernameSetup, signOut } = useAuth();
  const { language } = useI18n();
  const es = language === 'es';
  const navigate = useNavigate();

  const suggested = useMemo(() => parseSuggestedUsername(user?.email), [user?.email]);

  const [username, setUsername] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>(user?.user_metadata?.full_name || user?.user_metadata?.name || '');
  const [password, setPassword] = useState<string>('');
  const [confirm, setConfirm] = useState<string>('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availability, setAvailability] = useState<UsernameAvailability>('idle');
  const usernameEditedRef = useRef(false);

  useStarsBackground('google-onboarding-stars-background');

  useEffect(() => {
    let isMounted = true;

    const prepareSuggestedUsername = async () => {
      const base = parseSuggestedUsername(user?.email);
      if (!base) {
        setUsername('');
        return;
      }
      const suggestion = await findAvailableUsername(base, session?.access_token);
      // The email-based search may finish after the user starts typing. Its
      // result belongs only to the suggested value; never apply it to the
      // current input's availability state.
      if (!isMounted || usernameEditedRef.current) return;
      if (suggestion.username) setUsername(suggestion.username);
      else setAvailability(suggestion.status);
    };

    prepareSuggestedUsername();
    return () => { isMounted = false; };
  }, [user?.email, session?.access_token]);

  useEffect(() => {
    if (!needsUsernameSetup) {
      navigate(takeReturn() ?? '/galeria', { replace: true });
    }
  }, [needsUsernameSetup, navigate]);

  useEffect(() => {
    let current = true;
    const id = setTimeout(async () => {
      if (!username || username.length < 3) {
        setAvailability('idle');
        return;
      }
      if (!validateUsername(username)) {
        setAvailability('invalid');
        return;
      }
      setAvailability('checking');
      try {
        const result = await checkUsernameAvailability(username, session?.access_token);
        if (current) setAvailability(result);
      } catch (err) {
        if (current) setAvailability('error');
      }
    }, 500);
    return () => {
      current = false;
      clearTimeout(id);
    };
  }, [username, session?.access_token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const finalUsername = normalizeUsername(username);

    if (!finalUsername || !displayName.trim() || !password.trim() || !confirm.trim()) {
      setError(es ? 'Todos los campos son obligatorios.' : 'All fields are required.');
      return;
    }

    if (!validateUsername(finalUsername)) {
      setError(es ? 'Nombre de usuario inválido.' : 'Invalid username.');
      return;
    }

    if (availability === 'invalid') {
      setError(es ? 'Solo letras, números, puntos y guion bajo.' : 'Invalid username format.');
      return;
    }

    if (availability === 'taken') {
      setError(es ? 'Este nombre de usuario ya está en uso.' : 'This username is already in use.');
      return;
    }

    if (availability === 'error') {
      setError(es ? 'No hemos podido comprobar el nombre de usuario. Inténtalo de nuevo.' : 'Could not verify username availability. Try again.');
      return;
    }

    const passwordPolicyError = getPasswordPolicyError(password, language);
    if (passwordPolicyError) {
      setError(passwordPolicyError);
      return;
    }

    if (password !== confirm) {
      setError(es ? 'Las contraseñas no coinciden.' : "Passwords don't match.");
      return;
    }

    setLoading(true);
    const res = await completeGoogleSignUp(finalUsername, password, displayName.trim());
    setLoading(false);

    if (res.error) {
      if (res.error === 'USERNAME_TAKEN') {
        setAvailability('taken');
        setError(es ? 'Este nombre de usuario ya está en uso.' : 'This username is already taken.');
      } else if (res.error === 'USERNAME_CHECK_FAILED') {
        setAvailability('error');
        setError(es ? 'No hemos podido comprobar el nombre de usuario. Inténtalo de nuevo.' : 'Could not verify username availability. Try again.');
      } else {
        setError(getAuthErrorMessage(res.error, es ? 'es' : 'en'));
      }
      return;
    }
    // The page they came from opens by itself as soon as the account is complete.
  };

  const handleUseAnotherAccount = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const score = getPasswordStrengthScore(password);
  const strengthLabel = score <= 1 ? (es ? 'Débil' : 'Weak') : score === 2 ? (es ? 'Media' : 'Fair') : (es ? 'Fuerte' : 'Strong');

  return (
    <div className="relative min-h-screen bg-black flex items-center justify-center px-4 py-10">
      <div id="google-onboarding-stars-background" className="pointer-events-none absolute inset-0 z-0 overflow-hidden stars-background" />
      <div className="relative z-10 w-full max-w-lg">
        <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--popover))]/90 p-6 shadow-[0_0_40px_rgba(255,255,255,0.05)] backdrop-blur-sm">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-[hsl(var(--foreground))]">{es ? 'Completa tu cuenta' : 'Complete your account'}</h1>
            <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">{es ? 'Tu acceso a MAKWIN está casi listo.' : 'Your MAKWIN access is almost ready.'}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-[hsl(var(--foreground))]">{es ? 'Nombre de usuario' : 'Username'}</label>
              <div className="mb-2 inline-flex items-center rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] px-2.5 py-1.5 text-xs text-[hsl(var(--muted-foreground))]">
                @
                <span className="ml-1">{username || suggested || (es ? 'usuario' : 'username')}</span>
              </div>
              <input
                aria-label={es ? 'Nombre de usuario' : 'Username'}
                autoCapitalize="off"
                spellCheck={false}
                value={username}
                onChange={(e) => {
                  usernameEditedRef.current = true;
                  setAvailability('checking');
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, USERNAME_MAX_LENGTH));
                }}
                className="w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] px-3 py-2.5 text-sm outline-none ring-0 transition focus:border-[hsl(var(--ring))]"
                placeholder={es ? 'tu_usuario' : 'your_handle'}
              />
              {availability === 'invalid' && <div className="mt-2 text-xs text-red-500">{es ? 'Solo letras, números, puntos y guion bajo.' : 'Invalid username format.'}</div>}
              {availability === 'taken' && <div className="mt-2 text-xs text-red-500">{es ? 'Este nombre de usuario ya está en uso.' : 'This username is already taken.'}</div>}
              {availability === 'available' && <div className="mt-2 text-xs text-emerald-400">{es ? 'Está libre.' : 'Username available.'}</div>}
              {availability === 'checking' && <div className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">{es ? 'Comprobando…' : 'Checking username…'}</div>}
              {availability === 'error' && <div className="mt-2 text-xs text-amber-400">{es ? 'No hemos podido comprobarlo.' : 'Username availability could not be verified.'}</div>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[hsl(var(--foreground))]">{es ? 'Nombre a mostrar' : 'Display name'}</label>
              <input aria-label={es ? 'Nombre a mostrar' : 'Display name'} autoComplete="name" maxLength={60} value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] px-3 py-2.5 text-sm outline-none transition focus:border-[hsl(var(--ring))]" placeholder={es ? 'Tu nombre' : 'Your name'} />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[hsl(var(--foreground))]">{es ? 'Establece una contraseña' : 'Set a password'}</label>
              <div className="relative">
                <input aria-label={es ? 'Contraseña' : 'Password'} autoComplete="new-password" type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] px-3 py-2.5 pr-10 text-sm outline-none transition focus:border-[hsl(var(--ring))]" placeholder={es ? '••••••••' : '••••••••'} />
                <button type="button" aria-label={showPw ? (es ? 'Ocultar contraseña' : 'Hide password') : (es ? 'Mostrar contraseña' : 'Show password')} onClick={() => setShowPw(s => !s)} className="absolute inset-y-0 right-3 flex items-center text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[hsl(var(--muted))]">
                  <div className={`h-full rounded-full transition-all ${score <= 1 ? 'bg-red-500' : score === 2 ? 'bg-yellow-400' : 'bg-emerald-400'}`} style={{ width: `${(score / 4) * 100}%` }} />
                </div>
                <span className="text-[10px] uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">{strengthLabel}</span>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[hsl(var(--foreground))]">{es ? 'Repite la contraseña' : 'Confirm password'}</label>
              <div className="relative">
                <input aria-label={es ? 'Repite la contraseña' : 'Confirm password'} autoComplete="new-password" type={showConfirm ? 'text' : 'password'} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--input))] px-3 py-2.5 pr-10 text-sm outline-none transition focus:border-[hsl(var(--ring))]" placeholder={es ? '••••••••' : '••••••••'} />
                <button type="button" aria-label={showConfirm ? (es ? 'Ocultar confirmación' : 'Hide confirmation') : (es ? 'Mostrar confirmación' : 'Show confirmation')} onClick={() => setShowConfirm(s => !s)} className="absolute inset-y-0 right-3 flex items-center text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]">
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</div>}

            <button
              type="submit"
              disabled={loading || availability !== 'available' || !username || !displayName.trim() || !password || !confirm || !!getPasswordPolicyError(password, language) || password !== confirm}
              className="w-full rounded-xl bg-[hsl(var(--foreground))] px-4 py-3 text-sm font-medium text-[hsl(var(--background))] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (es ? 'Guardando...' : 'Saving...') : (es ? 'Continuar' : 'Continue')}
            </button>
          </form>

          <LegalConsent es={es} className="mt-5" />

          {/* Every route redirects here until onboarding is done, so this is
              the only way out for someone who picked the wrong Google account. */}
          <p className="mt-5 text-center text-xs text-[hsl(var(--muted-foreground))]">
            {user?.email && <span className="block mb-1">{es ? 'Has entrado como' : 'Signed in as'} {user.email}</span>}
            <button type="button" onClick={handleUseAnotherAccount} disabled={loading} className="tap-area underline underline-offset-2 hover:text-[hsl(var(--foreground))] disabled:opacity-50">
              {es ? 'Usar otra cuenta' : 'Use another account'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
