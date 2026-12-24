import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

const NotFound = () => {
  const location = useLocation();
  const { t, language } = useI18n();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--background))]">
      <div className="w-full max-w-md px-6">
        {/* One empty frame, a little crooked: the work that was here has been taken down. */}
        <span aria-hidden="true" className="wall-frame wall-frame--crooked mx-auto block w-40" style={{ aspectRatio: '4 / 5', ['--i' as string]: 0 }} />
        <div className="wall-words">
          <h1>{language === 'es' ? 'Aquí no cuelga nada' : 'Nothing hangs here'}</h1>
          <p>{t('songNotFound')}</p>
          <Link to="/" className="glass-button glass-button--primary">{t('returnToHome')}</Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
