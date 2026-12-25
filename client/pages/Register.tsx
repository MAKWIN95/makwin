import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { checkUsernameAvailability } from '@/lib/usernameAvailability';
import { getAuthErrorMessage } from '@/lib/authErrors';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import LegalConsent from '@/components/LegalConsent';
import { getPasswordPolicyError } from '@/lib/passwordPolicy';
import { safeReturn, takeReturn } from '@/lib/return-to';

export default function Register() {
  const { user, loading: authLoading, needsUsernameSetup, signUpWithEmail, signInWithGoogle, signInWithGoogleToken } = useAuth();
  const { language } = useI18n();
  const navigate = useNavigate();
  const es = language === 'es';
  const asked = safeReturn((useLocation().state as { returnTo?: string } | null)?.returnTo);

  useEffect(() => {
    if (!authLoading && user && !needsUsernameSetup) navigate(asked ?? takeReturn() ?? '/galeria', { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, needsUsernameSetup]);

  const [form, setForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    username: '',
    displayName: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<'weak' | 'fair' | 'good' | 'strong' | ''>('');
  const [passwordFeedback, setPasswordFeedback] = useState('');

  const calculatePasswordStrength = (pwd: string) => {
    if (!pwd) {
      setPasswordStrength('');
      setPasswordFeedback('');
      return;
    }
    
    let strength: 'weak' | 'fair' | 'good' | 'strong' = 'weak';
    let feedback = '';
    
    // Length check
    if (pwd.length >= 8) strength = 'fair';
    if (pwd.length >= 12) strength = 'good';
    
    // Complexity check
    const hasUppercase = /[A-Z]/.test(pwd);
    const hasLowercase = /[a-z]/.test(pwd);
    const hasNumbers = /\d/.test(pwd);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd);
    
    const complexityScore = [hasUppercase, hasLowercase, hasNumbers, hasSpecial].filter(Boolean).length;
    
    if (pwd.length >= 12 && complexityScore >= 3) strength = 'strong';
    else if (pwd.length >= 10 && complexityScore >= 2) strength = 'good';
    
    // Feedback
    if (pwd.length < 8) feedback = es ? 'Muy corta' : 'Too short';
    else if (strength === 'weak') feedback = es ? 'Débil' : 'Weak';
    else if (strength === 'fair') feedback = es ? 'Aceptable' : 'Fair';
    else if (strength === 'good') feedback = es ? 'Buena' : 'Good';
    else feedback = es ? 'Muy fuerte' : 'Strong';
    
    setPasswordStrength(strength);
    setPasswordFeedback(feedback);
  };

  const getStrengthColor = () => {
    switch(passwordStrength) {
      case 'weak': return 'bg-red-500';
      case 'fair': return 'bg-orange-500';
      case 'good': return 'bg-yellow-500';
      case 'strong': return 'bg-green-500';
      default: return 'bg-[hsl(var(--border))]';
    }
  };

  const getStrengthBarWidth = () => {
    switch(passwordStrength) {
      case 'weak': return 'w-1/4';
      case 'fair': return 'w-1/2';
      case 'good': return 'w-3/4';
      case 'strong': return 'w-full';
      default: return 'w-0';
    }
  };
  const usernameTimeoutRef = useRef<NodeJS.Timeout>();
  const emailTimeoutRef = useRef<NodeJS.Timeout>();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Validate username uniqueness in real-time
  useEffect(() => {
    let current = true;
    const checkUsername = async () => {
      if (!form.username || form.username.length < 3) {
        if (current) {
          setUsernameError('');
          setCheckingUsername(false);
        }
        return;
      }

      if (current) setCheckingUsername(true);
      try {
        const result = await checkUsernameAvailability(form.username);
        if (!current) return;
        if (result === 'taken') {
          setUsernameError(es ? 'Este @ ya está en uso' : 'This username is taken');
        } else if (result === 'available') {
          setUsernameError('');
        } else {
          setUsernameError(es ? 'No hemos podido comprobar el nombre de usuario. Inténtalo de nuevo.' : 'Could not verify username availability. Try again.');
        }
      } catch (err: any) {
        console.error('[Register] Error checking username:', err);
        if (current) setUsernameError(es ? 'No hemos podido comprobar el nombre de usuario. Inténtalo de nuevo.' : 'Could not verify username availability. Try again.');
      }
      if (current) setCheckingUsername(false);
    };

    if (usernameTimeoutRef.current) clearTimeout(usernameTimeoutRef.current);
    usernameTimeoutRef.current = setTimeout(checkUsername, 500);

    return () => {
      current = false;
      if (usernameTimeoutRef.current) clearTimeout(usernameTimeoutRef.current);
    };
  }, [form.username, es]);

  // Validate email uniqueness in real-time
  useEffect(() => {
    const checkEmail = async () => {
      if (!form.email || !form.email.includes('@')) {
        setEmailError('');
        setCheckingEmail(false);
        return;
      }

      setCheckingEmail(true);
      try {
        const response = await fetch('/api/check-email-exists', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: form.email }),
        });
        const { exists } = await response.json();

        if (exists) {
          setEmailError(es 
            ? 'Este correo ya tiene una cuenta registrada. ¿Quieres iniciar sesión?' 
            : 'This email already has an account. Would you like to sign in?');
        } else {
          setEmailError('');
        }
      } catch (err) {
        console.error('[Register] Error checking email:', err);
        setEmailError('');
      }
      setCheckingEmail(false);
    };

    if (emailTimeoutRef.current) clearTimeout(emailTimeoutRef.current);
    emailTimeoutRef.current = setTimeout(checkEmail, 500);

    return () => {
      if (emailTimeoutRef.current) clearTimeout(emailTimeoutRef.current);
    };
  }, [form.email, es]);

  const validate = () => {
    if (!form.email || !form.password || !form.username || !form.displayName.trim())
      return es ? 'Rellena todos los campos.' : 'Fill in all fields.';
    if (form.password !== form.confirmPassword)
      return es ? 'Las contraseñas no coinciden.' : 'Passwords do not match.';
    const passwordError = getPasswordPolicyError(form.password, language);
    if (passwordError) return passwordError;
    if (!/^[a-z0-9]([a-z0-9_.]*[a-z0-9])?$/.test(form.username.toLowerCase()))
      return es ? 'El nombre de usuario solo puede contener letras, números, puntos y guion bajo. No puede empezar ni terminar con punto.' : 'Username can only contain letters, numbers, dots and underscores. Cannot start or end with a dot.';
    if (form.username.length < 3 || form.username.length > 24)
      return es ? 'El nombre de usuario debe tener entre 3 y 24 caracteres.' : 'Username must be 3–24 characters.';
    if (usernameError)
      return usernameError;
    if (emailError)
      return emailError;
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setError('');
    setLoading(true);
    try {
      const { error } = await signUpWithEmail(form.email.trim(), form.password, form.username, form.displayName.trim(), language);
      if (error) {
        setError(getAuthErrorMessage(error, language));
      } else {
        setSuccess(true);
      }
    } catch (err: any) {
      console.error('[Register] Signup exception:', err);
      setError(es ? 'Error inesperado durante el registro.' : 'Unexpected error during signup.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-4 py-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--input))] text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))] transition-all";

  if (success) {
    return (
      <div className="min-h-screen bg-[hsl(var(--background))] flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-6">✉️</div>
          <h1 className="text-2xl font-light mb-3 text-[hsl(var(--foreground))]">
            {es ? 'Revisa tu email' : 'Check your email'}
          </h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6">
            {es
              ? `Hemos enviado un enlace de confirmación a ${form.email}. Haz clic en él para activar tu cuenta.`
              : `We sent a confirmation link to ${form.email}. Click it to activate your account.`}
          </p>
          <Link to="/login" className="tap-area text-sm text-[hsl(var(--foreground))] underline underline-offset-2">
            {es ? 'Ir al inicio de sesión' : 'Go to login'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] flex items-center justify-center px-4 py-12">
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} className="star" style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            width: `${Math.random() * 2 + 0.5}px`,
            height: `${Math.random() * 2 + 0.5}px`,
            '--duration': `${Math.random() * 3 + 2}s`,
            '--delay': `${Math.random()}s`,
          } as React.CSSProperties} />
        ))}
      </div>

      <div className="glass-ambient" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-sm page-enter">
        <Link to="/" className="block text-center mb-10">
          <span className="logo-makwin text-3xl">makwin</span>
        </Link>

        <div className="glass-panel p-8">
          <h1 className="text-xl font-light mb-6 text-[hsl(var(--foreground))]">
            {es ? 'Crear cuenta' : 'Create account'}
          </h1>

          {/* Google */}
          <GoogleSignInButton
            language={es ? 'es' : 'en'}
            disabled={loading}
            onRedirect={async () => {
              setError('');
              setLoading(true);
              try {
                await signInWithGoogle();
              } catch (err) {
                setError(getAuthErrorMessage(err, language));
                setLoading(false);
              }
            }}
            onToken={async (token, nonce) => {
              setError('');
              setLoading(true);
              try {
                await signInWithGoogleToken(token, nonce);
              } catch (err) {
                setError(getAuthErrorMessage(err, language));
                setLoading(false);
              }
            }}
          />

          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-px bg-[hsl(var(--border))]" />
            <span className="text-xs text-[hsl(var(--muted-foreground))]">{es ? 'o' : 'or'}</span>
            <div className="flex-1 h-px bg-[hsl(var(--border))]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <input type="text" name="displayName" autoComplete="name" aria-label={es ? 'Tu nombre' : 'Your name'} placeholder={es ? 'Tu nombre' : 'Your name'}
              value={form.displayName} onChange={handleChange} required maxLength={60} className={inputClass} />

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[hsl(var(--muted-foreground))]">@</span>
              <input type="text" name="username" autoComplete="username" autoCapitalize="off" spellCheck={false} aria-label={es ? 'Nombre de usuario' : 'Username'}
                placeholder={es ? 'nombre_usuario' : 'username'}
                value={form.username}
                onChange={e => setForm(prev => ({ ...prev, username: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '') }))}
                required
                className={`${inputClass} pl-8`}
              />
              {checkingUsername && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[hsl(var(--muted-foreground))]">
                  {es ? 'Verificando...' : 'Checking...'}
                </span>
              )}
            </div>
            {usernameError && (
              <p className="text-sm text-red-500 -mt-1">{usernameError}</p>
            )}

            <div className="relative">
              <input type="email" name="email" autoComplete="email" aria-label={es ? 'Correo electrónico' : 'Email'} placeholder={es ? 'Correo electrónico' : 'Email'}
                value={form.email} onChange={handleChange} required className={inputClass} />
              {checkingEmail && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[hsl(var(--muted-foreground))]">
                  {es ? 'Verificando...' : 'Checking...'}
                </span>
              )}
            </div>
            {emailError && (
              <p className="text-sm text-orange-500 -mt-1">{emailError}</p>
            )}

            <input type="password" name="password" autoComplete="new-password" aria-label={es ? 'Contraseña' : 'Password'} placeholder={es ? 'Contraseña (mín. 8 caracteres)' : 'Password (min. 8 chars)'}
              value={form.password} onChange={(e) => {
                handleChange(e);
                calculatePasswordStrength(e.target.value);
              }} required className={inputClass} />

            {form.password && (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-[hsl(var(--border))] rounded-full overflow-hidden">
                    <div className={`h-full ${getStrengthColor()} ${getStrengthBarWidth()} transition-all duration-300`} />
                  </div>
                  <span className={`text-xs font-medium ${passwordStrength === 'weak' ? 'text-red-500' : passwordStrength === 'fair' ? 'text-orange-500' : passwordStrength === 'good' ? 'text-yellow-500' : 'text-green-500'}`}>
                    {passwordFeedback}
                  </span>
                </div>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  {es ? 'Incluye mayúsculas, minúsculas, números y símbolos para más seguridad.' : 'Include uppercase, lowercase, numbers, and symbols for better security.'}
                </p>
              </div>
            )}

            <input type="password" name="confirmPassword" autoComplete="new-password" aria-label={es ? 'Repetir contraseña' : 'Confirm password'} placeholder={es ? 'Repetir contraseña' : 'Confirm password'}
              value={form.confirmPassword} onChange={handleChange} required className={inputClass} />

            {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

            <button
              type="submit"
              disabled={loading || usernameError !== '' || emailError !== '' || checkingUsername || checkingEmail}
              className="w-full glass-button glass-button--primary mt-2"
            >
              {loading ? '…' : (es ? 'Crear cuenta' : 'Create account')}
            </button>
          </form>

          <LegalConsent es={es} className="mt-5" />

          <p className="text-center text-xs text-[hsl(var(--muted-foreground))] mt-6">
            {es ? '¿Ya tienes cuenta?' : 'Already have an account?'}{' '}
            <Link to="/login" state={asked ? { returnTo: asked } : undefined} className="tap-area text-[hsl(var(--foreground))] underline underline-offset-2">
              {es ? 'Iniciar sesión' : 'Sign in'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
