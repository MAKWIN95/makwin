import { useAuth } from '@/lib/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

/**
 * Hook que requiere autenticación completa (no onboarding incompleto).
 * Si el usuario no está autenticado o está en onboarding, redirige a login.
 * 
 * Con `{ guests: true }` la página se puede mirar sin cuenta: devuelve si quien mira no
 * ha iniciado sesión, y la página enseña su versión para invitados en vez de echarle.
 * 
 * Uso en componentes:
 * export default function ProtectedPage() {
 *   useRequireAuth();
 *   // Rest of component
 * }
 */
export function useRequireAuth({ guests = false }: { guests?: boolean } = {}): { guest: boolean } {
  const { user, needsUsernameSetup, loading, initializationError } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Skip check while loading
    if (loading || initializationError) return;

      // Redirect to login if not authenticated
    if (!user) {
      if (guests) return;
      navigate('/login', { replace: true });
      return;
    }

    // If the user is in onboarding flow, force onboarding page
    if (needsUsernameSetup) {
      navigate('/completar-perfil', { replace: true });
    }
  }, [user, needsUsernameSetup, loading, initializationError, navigate, guests]);

  return { guest: guests && !loading && !user };
}
