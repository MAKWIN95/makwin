import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { track, cardOrigin } from '@/lib/analytics';
import { User, Session } from '@supabase/supabase-js';
import { supabase, Profile, DEFAULT_USER_AVATAR } from './supabase';
import { getPasswordPolicyError } from './passwordPolicy';
import { captchaToken } from './captcha';
import { isPlaceholderUsername, isReservedUsername, isValidUsername, isUsernameUniqueViolation, normalizeUsername } from '@shared/username';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  initializationError: boolean;
  retryInitialization: () => void;
  needsUsernameSetup: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleToken: (token: string, nonce: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (email: string, password: string, username: string, displayName: string, language?: 'es' | 'en') => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updateProfile: (updates: Partial<Pick<Profile, 'username' | 'display_name' | 'bio' | 'website' | 'avatar_url' | 'instagram_url' | 'tiktok_url'>>) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
  /** Shows a change everywhere at once, before the database has answered. */
  patchProfile: (updates: Partial<Profile>) => void;
  completeGoogleSignUp: (username: string, password: string, displayName: string) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextType | null>(null);

/**
 * Supabase says «signed in» again every time the tab comes back into view. The same person must stay
 * the same object, or every page would load its list again and lose its place.
 */
export const sameUser = (now: User | null, next: User): User => (now && now.id === next.id && JSON.stringify(now) === JSON.stringify(next) ? now : next);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [initializationError, setInitializationError] = useState(false);
  const [initializationAttempt, setInitializationAttempt] = useState(0);
  const [needsUsernameSetup, setNeedsUsernameSetup] = useState(false);
  const [onboardingUser, setOnboardingUser] = useState<User | null>(null);
  const sessionSequenceRef = useRef(0);
  const shownUserRef = useRef<string | null>(null);
  const authEventSequenceRef = useRef(0);
  const profileRequestSequenceRef = useRef(0);
  const googleOAuthPendingKey = 'makwin-google-oauth-pending';

  // Fetch profile without being a dependency
  const fetchProfile = useCallback(async (userId: string) => {
    const requestSequence = ++profileRequestSequenceRef.current;
    const sessionSequence = sessionSequenceRef.current;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (!error && data && requestSequence === profileRequestSequenceRef.current && sessionSequence === sessionSequenceRef.current) {
        setProfile(data as Profile);
      }
    } catch (err) {
      console.error('[AuthContext] Error fetching profile:', err);
    }
  }, []);

  const retryInitialization = useCallback(() => {
    setInitializationError(false);
    setLoading(true);
    setInitializationAttempt((attempt) => attempt + 1);
  }, []);

  // Prefer the established profile setting, and use Auth metadata as the
  // persisted fallback for deployments where profiles has no language column.
  useEffect(() => {
    const profileLanguage = profile?.language_preference;
    const metadataLanguage = user?.user_metadata?.language_preference;
    const preferredLanguage = profileLanguage === 'en' || profileLanguage === 'es'
      ? profileLanguage
      : metadataLanguage === 'en' || metadataLanguage === 'es'
        ? metadataLanguage
        : null;

    if (preferredLanguage) {
      localStorage.setItem('language', preferredLanguage);
      document.dispatchEvent(new CustomEvent('profileLanguageLoaded', {
        detail: { language: preferredLanguage }
      }));
    }
  }, [profile?.language_preference, user?.user_metadata?.language_preference]);

  const isGoogleOAuthFlow = useCallback(() => {
    try {
      if (typeof window === 'undefined') return false;
      const params = new URLSearchParams(window.location.search);
      if (params.get('makwin_oauth') === 'google') {
        window.sessionStorage.setItem(googleOAuthPendingKey, 'true');
        params.delete('makwin_oauth');
        const query = params.toString();
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
        );
      }
      return window.sessionStorage.getItem(googleOAuthPendingKey) === 'true';
    } catch (err) {
      console.warn('[AuthContext] Error reading Google OAuth marker:', err);
      return false;
    }
  }, []);

  const isGoogleSession = useCallback((currentSession: Session | null) => {
    const pendingOAuthFlow = isGoogleOAuthFlow();
    const appMetadata = currentSession?.user?.app_metadata;
    const provider = appMetadata?.provider;
    const providers = Array.isArray(appMetadata?.providers) ? appMetadata.providers : [];

    if (provider === 'google' || providers.includes('google')) return true;
    // Do not let a stale OAuth marker classify an explicitly email-authenticated
    // session as Google. The marker is only a fallback for missing provider data.
    if (provider === 'email' || providers.includes('email')) return false;
    return pendingOAuthFlow;
  }, [isGoogleOAuthFlow]);

  const isProfileCompleteForSession = useCallback((session: Session | null, profileData: any) => {
    if (!profileData) return false;
    if (isPlaceholderUsername(profileData.username)) return false;

    const googleUser = isGoogleSession(session);

    // For Google sessions the profile is only complete after the user finishes onboarding explicitly.
    // The DB trigger may create a row and populate username/display_name/avatar_url automatically,
    // but those values are not a valid completion signal for a Google account.
    if (googleUser) {
      return profileData.google_setup_completed === true;
    }

    const usernameExists = !!(profileData.username && String(profileData.username).trim().length > 0);
    const displayNameExists = !!(profileData.display_name && String(profileData.display_name).trim().length > 0);
    return usernameExists && displayNameExists;
  }, [isGoogleSession]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    await fetchProfile(user.id);
  }, [user, fetchProfile]);

  const clearOnboardingState = useCallback(() => {
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem('makwin-onboarding-incomplete');
        window.sessionStorage.removeItem(googleOAuthPendingKey);
      }
    } catch (err) {
      console.warn('[AuthContext] Error clearing sessionStorage:', err);
    }
  }, []);

  const setIncompleteGoogleState = useCallback((currentSession: Session, currentUser: User) => {
    setSession(currentSession);
    setUser((now) => sameUser(now, currentUser));
    setProfile(null);
    setNeedsUsernameSetup(true);
    setOnboardingUser(currentUser);
    try {
      if (typeof window !== 'undefined') {
        const storedUserId = window.sessionStorage.getItem('makwin-onboarding-incomplete');
        if (storedUserId !== currentUser.id) {
          window.sessionStorage.setItem('makwin-onboarding-incomplete', currentUser.id);
        }
      }
    } catch (err) {
      console.warn('[AuthContext] Error setting sessionStorage:', err);
    }
  }, []);

  const handleSession = useCallback(async (session: Session | null) => {
    const sequence = ++sessionSequenceRef.current;
    const isLatest = () => sequence === sessionSequenceRef.current;

    if (!session?.user) {
      if (!isLatest()) return;
      shownUserRef.current = null;
      setSession(null);
      setUser(null);
      setProfile(null);
      setNeedsUsernameSetup(false);
      setOnboardingUser(null);
      clearOnboardingState();
      return;
    }

    // Auth owns authentication. Publish a valid Supabase session immediately;
    // profile hydration must never invalidate or sign out that session.
    setSession(session);
    setUser((now) => sameUser(now, session.user));
    setProfile((current) => current?.id === session.user.id ? current : null);
    // Someone halfway through choosing their username stays there while this is asked again.
    if (shownUserRef.current !== session.user.id) {
      setNeedsUsernameSetup(false);
      setOnboardingUser(null);
    }
    shownUserRef.current = session.user.id;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!isLatest()) return;

      const isGoogleUser = isGoogleSession(session);

      if (!error && data) {
        const profileComplete = isProfileCompleteForSession(session, data);

        // A placeholder username means onboarding never finished, even when the
        // session's provider metadata does not say Google (e.g. a later email link).
        if (!profileComplete && (isGoogleUser || isPlaceholderUsername(data.username))) {
          setIncompleteGoogleState(session, session.user);
          return;
        }

        setSession(session);
        setUser((now) => sameUser(now, session.user));
        setProfile(data as Profile);
        setOnboardingUser(null);
        setNeedsUsernameSetup(false);
        clearOnboardingState();
        return;
      }

      if (!error && isGoogleUser) {
        setIncompleteGoogleState(session, session.user);
        return;
      }
      // A missing row or transient PostgREST/RLS failure is not evidence that
      // the Auth session is invalid. Keep the authenticated user and retry via
      // refreshProfile instead of destroying the local session.
      if (error) console.error('[AuthContext] Profile hydration failed; keeping valid Auth session:', error);
    } catch (err) {
      if (!isLatest()) return;
      console.error('[AuthContext] Error fetching profile for session:', err);
      setProfile(null);
      setNeedsUsernameSetup(false);
      setOnboardingUser(null);
      // A profile read failure is not proof of an incomplete account. Keep
      // the valid Auth session and let profile-specific screens retry.
    }
  }, [clearOnboardingState, isGoogleSession, isProfileCompleteForSession, setIncompleteGoogleState]);

  useEffect(() => {
    let isMounted = true;
    let authEventReceived = false;

    // Subscribe first so a sign-in/sign-out during getSession cannot be lost.
    // Defer async profile work outside Supabase's auth callback/lock.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      authEventReceived = true;
      authEventSequenceRef.current += 1;
      setInitializationError(false);
      queueMicrotask(() => {
        if (!isMounted) return;
        const hydration = handleSession(nextSession);
        // INITIAL_SESSION is a reliable Supabase bootstrap signal and avoids
        // blocking first render on a second getSession/profile round trip.
        setLoading(false);
        void hydration.catch((error) => console.error('[AuthContext] Error handling auth state change:', error));
      });
    });

    const initAuth = async () => {
      const sequenceAtStart = authEventSequenceRef.current;
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!isMounted || sequenceAtStart !== authEventSequenceRef.current) return;
        setInitializationError(false);
        const hydration = handleSession(session);
        // Authentication is known from Supabase now; do not make profile I/O
        // hold the whole application behind its auth splash.
        if (isMounted) setLoading(false);
        await hydration;
      } catch (error) {
        if (isMounted) {
          console.error('[AuthContext] Error initializing auth:', error);
          // A bootstrap error is not proof that the user has signed out.
          // Keep protected routes gated and allow a deliberate retry.
          if (sequenceAtStart === authEventSequenceRef.current) setInitializationError(true);
        }
      } finally {
        if (isMounted && !authEventReceived) setLoading(false);
      }
    };

    void initAuth();

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [handleSession, initializationAttempt]);

  const getAppBaseUrl = useCallback(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_SITE_URL) {
      return import.meta.env.VITE_PUBLIC_SITE_URL as string;
    }
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_URL) {
      return import.meta.env.VITE_APP_URL as string;
    }
    return 'https://makwin.art';
  }, []);

  const signInWithGoogle = async () => {
    const redirectTo = `${getAppBaseUrl()}/galeria?makwin_oauth=google`;
    try {
      window.sessionStorage.setItem(googleOAuthPendingKey, 'true');
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) throw error;
    } catch (error) {
      window.sessionStorage.removeItem(googleOAuthPendingKey);
      throw error;
    }
  };

  // Google's own button on our page hands back a signed token; Supabase opens the
  // same account with it, so Google's window can name makwin.art instead of Supabase.
  const signInWithGoogleToken = async (token: string, nonce: string) => {
    try {
      window.sessionStorage.setItem(googleOAuthPendingKey, 'true');
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce });
      if (error) throw error;
      track('inicio-sesion', { metodo: 'google' });
    } catch (error) {
      // Never leave someone stuck: if Supabase refuses the token, take the old road.
      console.warn('[AuthContext] Google token sign-in failed, using redirect:', error);
      await signInWithGoogle();
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      window.sessionStorage.removeItem(googleOAuthPendingKey);
      const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: await captchaToken() } });

      if (error) {
        // Si falla el login, verificamos si el email existe
        if (error.message.includes('Invalid login credentials')) {
          try {
            const response = await fetch('/api/check-email-exists', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email }),
            });
            // A refused check (too many tries, server trouble) says nothing about the account.
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const { exists } = await response.json();

            if (!exists) {
              return {
                error: 'USER_NOT_FOUND'
              };
            }

            return {
              error: 'INVALID_PASSWORD'
            };
          } catch (err) {
            // Si falla la verificación, devolvemos un mensaje genérico
            return {
              error: 'INVALID_CREDENTIALS'
            };
          }
        }

        return { error: error.message };
      }
      track('inicio-sesion', { metodo: 'email' });
      return { error: null };
    } catch (err: any) {
      return { error: err.message || 'Error durante el login' };
    }
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    username: string,
    displayName: string,
    language: 'es' | 'en' = 'es'
  ) => {
    if (isReservedUsername(username)) return { error: 'USERNAME_TAKEN' };
    // Check username uniqueness first
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username.toLowerCase())
      .maybeSingle();

    if (existing) return { error: 'USERNAME_TAKEN' };

    const redirectTo = `${getAppBaseUrl()}/login`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        captchaToken: await captchaToken(language),
        data: { username: username.toLowerCase(), display_name: displayName, language_preference: language },
      },
    });

    if (error) return { error: error.message };

    // Create profile manually (trigger handles it too but we ensure it's there)
    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        username: username.toLowerCase(),
        display_name: displayName,
        avatar_url: DEFAULT_USER_AVATAR,
        google_setup_completed: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
    }

    track('registro', { metodo: 'email', ...cardOrigin() });
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setNeedsUsernameSetup(false);
    setOnboardingUser(null);
    setUser(null);
    setSession(null);
    // Clean up onboarding flag from sessionStorage only
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem('makwin-onboarding-incomplete');
        window.sessionStorage.removeItem(googleOAuthPendingKey);
      }
    } catch (err) {
      console.warn('[AuthContext] Error clearing sessionStorage on signOut:', err);
    }
  };

  const resetPassword = async (email: string) => {
    const redirectTo = `${getAppBaseUrl()}/reset-password`;

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
      captchaToken: await captchaToken(),
    });
    return { error: error?.message ?? null };
  };

  const patchProfile = useCallback((updates: Partial<Profile>) => {
    setProfile((current) => (current ? { ...current, ...updates } : current));
  }, []);

  const updateProfile = async (updates: Partial<Pick<Profile, 'username' | 'display_name' | 'bio' | 'website' | 'avatar_url' | 'instagram_url' | 'tiktok_url'>>) => {
    if (!user) return { error: 'NO_SESSION' };

    // Validate username uniqueness if changing
    if (updates.username && updates.username !== profile?.username) {
      if (isReservedUsername(updates.username)) return { error: 'USERNAME_TAKEN' };
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', updates.username.toLowerCase())
        .maybeSingle();
      if (existing) return { error: 'USERNAME_TAKEN' };
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        username: updates.username ? updates.username.toLowerCase() : undefined,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);
    if (!error) await fetchProfile(user.id);
    return { error: error?.message ?? null };
  };

  const completeGoogleSignUp = async (username: string, password: string, displayName: string) => {
    const effectiveUser = user ?? onboardingUser;
    if (!effectiveUser?.id) return { error: 'NO_SESSION' };

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session || sessionData.session.user.id !== effectiveUser.id) {
      return { error: 'NO_SESSION' };
    }

    const uname = normalizeUsername(username);
    if (!isValidUsername(uname)) return { error: 'INVALID_USERNAME' };
    if (isReservedUsername(uname)) return { error: 'USERNAME_TAKEN' };
    const safeDisplayName = String(displayName || '').trim();
    const googleAvatar = (effectiveUser.user_metadata?.avatar_url as string | undefined) || DEFAULT_USER_AVATAR;

    try {
      const { data: taken, error: usernameQueryError } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', uname)
        .maybeSingle();

      if (usernameQueryError) {
        console.error('[AuthContext] Username uniqueness check failed:', usernameQueryError);
        return { error: 'USERNAME_CHECK_FAILED' };
      }

      if (taken && taken.id !== effectiveUser.id) {
        return { error: 'USERNAME_TAKEN' };
      }

      const passwordPolicyError = getPasswordPolicyError(password);
      if (passwordPolicyError) {
        return { error: passwordPolicyError };
      }

      // Prefer setting password via server-side admin endpoint to avoid triggering provider emails
      // and to ensure a stable admin-side operation. Use the current client access token to validate identity.
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const accessToken = session?.access_token || '';

        if (!accessToken) {
          throw new Error('No se pudo completar la configuración porque no hay un token de acceso para actualizar la contraseña. Inténtalo otra vez.');
        }

        const resp = await fetch('/api/admin-set-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ userId: effectiveUser.id, password }),
        });

        if (!resp.ok) {
          const payload = await resp.json().catch(() => ({}));
          const message = payload?.error || payload?.message || 'No se pudo completar la configuración de la contraseña.';
          throw new Error(message);
        }

        // After updating password, Supabase may rotate/refresh the session. Wait briefly for the client
        // session to reflect the current user so subsequent DB writes use a stable auth token.
        const waitForSessionMatch = async (userId: string, timeoutMs = 5000) => {
          const start = Date.now();
          while (Date.now() - start < timeoutMs) {
            try {
              const { data: { session } } = await supabase.auth.getSession();
              if (session && session.user && session.user.id === userId) return true;
            } catch (e) {
              // ignore and retry
            }
            // small delay
            await new Promise((r) => setTimeout(r, 300));
          }
          return false;
        };

        try {
          await waitForSessionMatch(effectiveUser.id, 5000);
        } catch (e) {
          // non-fatal - proceed anyway, we'll handle DB errors below
          console.warn('[AuthContext] waitForSessionMatch error:', e);
        }
      } catch (err) {
        console.warn('[AuthContext] Failed to set password:', err);
        throw err;
      }

            const profilePayload = {
        id: effectiveUser.id,
        username: uname,
        display_name: safeDisplayName,
        avatar_url: googleAvatar,
        google_setup_completed: true,
        updated_at: new Date().toISOString(),
      };

      // Wrap DB write calls with a short timeout so the UI cannot remain forever in a loading state
      const withTimeout = async (promise: any, timeoutMs = 7000): Promise<any> => {
        return await Promise.race([
          promise,
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
        ] as any);
      };

      const { data: existingProfile, error: existingProfileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', effectiveUser.id)
        .maybeSingle();

      if (existingProfileError && !String(existingProfileError.message).toLowerCase().includes('not found')) {
        console.error('[AuthContext] Checking existing profile before onboarding completion failed:', existingProfileError);
      }

      let nextProfile: Profile | null = null;

      if (existingProfile) {
        try {
          const { data: updatedProfile, error: updateError } = await withTimeout(
            supabase
              .from('profiles')
              .update(profilePayload)
              .eq('id', effectiveUser.id)
              .select('*')
              .single(),
            7000
          );

          if (updateError) {
            if (isUsernameUniqueViolation(updateError)) {
              return { error: 'USERNAME_TAKEN' };
            }
            return { error: updateError.message || 'No se pudo guardar el perfil.' };
          }

          nextProfile = (updatedProfile as any) as Profile;
        } catch (err: any) {
          console.error('[AuthContext] Profile update timeout or error:', err);
          return { error: err?.message || 'No se pudo guardar el perfil (timeout).' };
        }
      } else {
        try {
          const { data: insertedProfile, error: insertError } = await withTimeout(
            supabase
              .from('profiles')
              .insert(profilePayload)
              .select('*')
              .single(),
            7000
          );

          if (insertError) {
            if (isUsernameUniqueViolation(insertError)) {
              return { error: 'USERNAME_TAKEN' };
            }
            return { error: insertError.message || 'No se pudo guardar el perfil.' };
          }

          nextProfile = (insertedProfile as any) as Profile;
        } catch (err: any) {
          console.error('[AuthContext] Profile insert timeout or error:', err);
          return { error: err?.message || 'No se pudo guardar el perfil (timeout).' };
        }
      }

      const resolvedProfile: Profile = nextProfile ?? {
        ...profilePayload,
        bio: null,
        website: null,
        instagram_url: null,
        tiktok_url: null,
        is_verified: false,
        is_banned: false,
        last_name_change: null,
        last_username_change: null,
        created_at: new Date().toISOString(),
      } as unknown as Profile;

      setProfile(resolvedProfile);
      setNeedsUsernameSetup(false);
      setOnboardingUser(null);
      clearOnboardingState();
      track('registro', { metodo: 'google', ...cardOrigin() });

      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem('makwin-last-google-auth', effectiveUser.id);
          window.sessionStorage.removeItem(googleOAuthPendingKey);
        } catch (e) {
          console.warn('[AuthContext] Error saving onboarding state marker:', e);
        }
      }

      return { error: null };
    } catch (err: any) {
      console.error('[AuthContext] completeGoogleSignUp error:', err);
      return { error: err?.message || 'Error completando la configuración' };
    }
  };

  return (
    <AuthContext.Provider value={{
      user, session, profile, loading, initializationError, retryInitialization, needsUsernameSetup,
      signInWithGoogle, signInWithGoogleToken, signInWithEmail, signUpWithEmail,
      signOut, resetPassword, updateProfile, refreshProfile, patchProfile, completeGoogleSignUp,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
