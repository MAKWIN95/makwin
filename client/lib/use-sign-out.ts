import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

const STAYS_ON = ['/galeria', '/marketplace', '/merch', '/work/', '/u/'];

/** Signs out from any menu: the page fades out, signs out, and fades back in signed out. */
export function useSignOut(onDone?: () => void) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [leaving, setLeaving] = useState(false);

  const leave = async () => {
    setLeaving(true);
    const page = document.documentElement.style;
    page.transition = 'opacity 0.3s ease-out';
    page.opacity = '0';
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      await signOut();
      const stays = pathname === '/' || STAYS_ON.some((start) => pathname.startsWith(start));
      navigate(stays ? pathname : '/galeria', { replace: true });
    } finally {
      // Whatever happened, the button and the menu are back to normal.
      setLeaving(false);
      onDone?.();
      page.transition = 'opacity 0.3s ease-in';
      page.opacity = '1';
      window.setTimeout(() => { page.transition = ''; page.opacity = ''; }, 320);
    }
  };

  return { leave, leaving, setLeaving };
}
