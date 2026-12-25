import { Link, useLocation } from 'react-router-dom';
import { useI18n } from '@/lib/i18n';
import { rememberReturn } from '@/lib/return-to';

/** For someone looking around without an account: the two ways in, and back here afterwards. */
export default function GuestActions({ explore = false }: { explore?: boolean }) {
  const { language } = useI18n();
  const { pathname } = useLocation();
  const es = language === 'es';
  return (
    <div className="guest-actions">
      <Link to="/login" state={{ returnTo: pathname }} onClick={() => rememberReturn(pathname)} className="glass-button glass-button--primary">
        {es ? 'Iniciar sesión' : 'Sign in'}
      </Link>
      {explore ? (
        <Link to="/" className="glass-button">{es ? 'Seguir mirando' : 'Keep looking'}</Link>
      ) : (
        <Link to="/registro" state={{ returnTo: pathname }} onClick={() => rememberReturn(pathname)} className="glass-button">{es ? 'Crear cuenta' : 'Create account'}</Link>
      )}
    </div>
  );
}
