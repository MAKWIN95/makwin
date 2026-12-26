// Inter is served from MAKWIN itself, so opening the site never contacts Google.
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "./global.css";

import TabBar from "./components/TabBar";
import NavDrawer from "./components/NavDrawer";
import SaveToast from "./components/SaveToast";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType, useParams, type Location } from "react-router-dom";
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";

// Global components
import GlobalStars from "./components/GlobalStars";
import SomethingBroke from "./components/SomethingBroke";

// Pages
import Gallery from "./pages/Gallery";
import WorkDetail from "./pages/WorkDetail";
import UploadWork from "./pages/UploadWork";
import UserProfile from "./pages/UserProfile";
import Saved from "./pages/Saved";
import Notifications from "./pages/Notifications";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Settings from "./pages/Settings";
import Following from "./pages/Following";
import NotFound from "./pages/NotFound";
import Legal from "./pages/Legal";
// Only whoever opens one of these downloads it: the first visit carries what everybody uses.
const Portfolio = lazy(() => import("./pages/Portfolio"));
const Marketplace = lazy(() => import("./pages/Marketplace"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Admin = lazy(() => import("./pages/Admin"));
import { startAnalytics } from "@/lib/analytics";
import { LEGAL_DOCS } from "@/lib/legal-texts";
import { titleForPath } from "@/lib/page-title";

// Global UI
import { I18nProvider, useI18n } from "@/lib/i18n";
import Onboarding from '@/components/Onboarding';
import GoogleOnboardingPage from '@/pages/GoogleOnboarding';
import { AuthProvider, useAuth } from "@/lib/AuthContext";
import { guardarAccesoEnCuenta } from "@/lib/acceso-cuenta";
import { WorksProvider } from "@/lib/WorksContext";
import { FollowProvider } from "@/lib/FollowContext";
import { PageShown, rememberHeader } from "@/lib/header-morph";
import { rememberReturn } from "@/lib/return-to";
import { swapToNewerVersionIfReady, watchForUpdates } from "@/lib/app-update";

const BeatsPage = () => {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const handleHashChange = () => {
      setHash(window.location.hash);
    };
    
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  return (
    <div className="w-full h-screen bg-black">
      <iframe
        title="MKWN Beats"
        src={`/public/beats/index.html${hash}`}
        className="w-full h-screen border-none"
      />
    </div>
  );
};

// Wrapper that waits for auth to be ready
const AppLayout = () => {
  // Inside before the opening and signed in: the account keeps the access (v1.1.45).
  const { session } = useAuth();
  useEffect(() => {
    guardarAccesoEnCuenta(session?.user?.id, session?.access_token);
  }, [session?.user?.id, session?.access_token]);

  // No "save image" on long press or right click, and no dragging a work out of the page.
  useEffect(() => {
    const keepWork = (event: Event) => {
      if ((event.target as Element).closest?.('img, video')) event.preventDefault();
    };
    // Holding a work only presses it: while the finger is on it, nothing on the page can be
    // selected, or the phone would reach for the nearest text and offer to copy it.
    const root = document.documentElement;
    const notePress = (event: Event) => {
      if ((event.target as Element).closest?.('a:has(img), a:has(video), .thumb-press, .thumb-strip, img, video')) root.classList.add('holding-work');
    };
    const letGo = () => {
      setTimeout(() => root.classList.remove('holding-work'), 0);
    };
    document.addEventListener('contextmenu', keepWork);
    document.addEventListener('dragstart', keepWork);
    document.addEventListener('touchstart', notePress, { passive: true, capture: true });
    document.addEventListener('touchend', letGo, { capture: true });
    document.addEventListener('touchcancel', letGo, { capture: true });
    return () => {
      document.removeEventListener('contextmenu', keepWork);
      document.removeEventListener('dragstart', keepWork);
      document.removeEventListener('touchstart', notePress, { capture: true });
      document.removeEventListener('touchend', letGo, { capture: true });
      document.removeEventListener('touchcancel', letGo, { capture: true });
    };
  }, []);

  return (
    <div className="relative w-full">
      {/* Routes wrapper */}
      <RoutesWrapper />
    </div>
  );
};

// Each work is a page of its own, also when you go from one straight to another.
const WorkPage = () => {
  const { id } = useParams();
  return <WorkDetail key={id} />;
};

// makwin.art/portfolio takes you to your own; without an account, to sign in.
const MyPortfolio = () => {
  const { user, profile, loading } = useAuth();
  if (loading || (user && !profile)) return null;
  return <Navigate to={profile ? `/p/${profile.username}` : "/login"} replace />;
};

const RoutesWrapper = () => {
  const { loading, initializationError, retryInitialization, needsUsernameSetup } = useAuth();
  const { language } = useI18n();
  const location = useLocation();
  const navigationType = useNavigationType();

  // Moving to another page is the moment to open a newer version, if one went live
  // meanwhile: nothing on the page being left can be lost.
  // Going back to the gallery is the exception: it keeps exactly where you were, so the
  // swap waits for the next page.
  const pathSeen = useRef(location.pathname);
  useLayoutEffect(() => {
    if (pathSeen.current === location.pathname) return;
    pathSeen.current = location.pathname;
    const backToGallery = navigationType === 'POP' && (location.pathname === '/' || location.pathname === '/galeria');
    if (!backToGallery) swapToNewerVersionIfReady();
  }, [location.pathname, navigationType]);

  // Fixed pages name themselves here; a work, a profile or a legal text names itself once loaded.
  useEffect(() => {
    const title = titleForPath(location.pathname, language, LEGAL_DOCS.map((doc) => `/${doc}`));
    if (title) document.title = title;
  }, [location.pathname, language]);

  // Read while the old page is still on screen: the next header starts from this one.
  const lastPath = useRef(location.pathname);
  if (lastPath.current !== location.pathname) {
    lastPath.current = location.pathname;
    rememberHeader();
  }

  // The gallery stays alive once visited, so coming back finds it exactly as it was.
  // Its address is held while it is out of sight, or it would react to the other pages'.
  const onGallery = location.pathname === '/' || location.pathname === '/galeria';
  const galleryLocation = useRef<Location | null>(null);
  if (onGallery) galleryLocation.current = location;
  const wasOnGallery = useRef(onGallery);
  const galleryScroll = useRef(0);
  if (wasOnGallery.current && !onGallery) galleryScroll.current = window.scrollY;

  useLayoutEffect(() => {
    if (onGallery && !wasOnGallery.current) {
      window.scrollTo(0, navigationType === 'POP' ? galleryScroll.current : 0);
    }
    wasOnGallery.current = onGallery;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onGallery]);

  // Track last page for redirect after settings changes
  useEffect(() => {
    const publicPages = ['/', '/galeria', '/merch', '/marketplace', '/favoritos', '/siguiendo'];
    if (publicPages.some(p => location.pathname.startsWith(p))) {
      try {
        sessionStorage.setItem('lastPage', location.pathname);
      } catch (e) {}
    }
  }, [location.pathname]);
  
  // Public pages can render while Supabase restores a persisted session. Keep
  // protected routes gated until Auth has a definitive result; profile loading
  // is already independent and must not hold up the public gallery.
  const requiresAuthResolution = ['/subir-obra', '/favoritos', '/notificaciones', '/siguiendo', '/configuracion', '/completar-perfil']
    .some((route) => location.pathname === route || location.pathname.startsWith(`${route}/`));
  if (loading && requiresAuthResolution) {
    return (
      <div className="w-screen h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-sm mb-4">{language === 'es' ? 'Cargando autenticación…' : 'Loading authentication…'}</div>
          <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  if (initializationError && requiresAuthResolution) {
    return (
      <div role="alert" className="min-h-screen bg-black flex flex-col items-center justify-center gap-4 px-6 text-center text-white">
        <p>{language === 'es' ? 'No se pudo comprobar la sesión. Tu cuenta no se ha cerrado.' : 'We could not verify your session. You have not been signed out.'}</p>
        <button type="button" onClick={retryInitialization} className="rounded-lg border border-white/40 px-4 py-2 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          {language === 'es' ? 'Reintentar' : 'Try again'}
        </button>
      </div>
    );
  }

  // If the user needs to complete onboarding, force the onboarding page
  if (needsUsernameSetup && !location.pathname.startsWith('/completar-perfil') && !LEGAL_DOCS.some((doc) => location.pathname === `/${doc}`)) {
    // The page they were on its way to is waited for: choosing a username is only a stop.
    rememberReturn(location.pathname + location.search);
    return <Navigate to="/completar-perfil" replace />;
  }

  return (
    <>
    {galleryLocation.current && (
      <div style={onGallery ? undefined : { display: 'none' }}>
        <SomethingBroke where={location.pathname} es={language === 'es'}>
        <PageShown.Provider value={onGallery}>
          <Routes location={galleryLocation.current}>
            <Route path="*" element={<Gallery />} />
          </Routes>
        </PageShown.Provider>
        </SomethingBroke>
      </div>
    )}
    <SomethingBroke where={location.pathname} es={language === 'es'}>
    <Suspense fallback={null}>
    <Routes>
      {/* Main: Gallery is now home, kept alive above */}
      <Route path="/" element={null} />
      <Route path="/galeria" element={null} />
      <Route path="/marketplace" element={<Marketplace />} />

      {/* Onboarding for Google users */}
      <Route path="/completar-perfil" element={<GoogleOnboardingPage />} />

      <Route path="/work/:id" element={<WorkPage />} />

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Register />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Authenticated */}
      <Route path="/subir-obra" element={<UploadWork />} />
      <Route path="/favoritos" element={<Saved />} />
      <Route path="/notificaciones" element={<Notifications />} />
      <Route path="/siguiendo" element={<Following />} />
      <Route path="/configuracion" element={<Settings />} />
      <Route path="/u/:username" element={<UserProfile />} />
      <Route path="/p/:username" element={<Portfolio />} />
      <Route path="/portfolio" element={<MyPortfolio />} />
      <Route path="/beats/*" element={<BeatsPage />} />

      {/* Legacy redirects */}
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="/enviar-obra" element={<Navigate to="/subir-obra" replace />} />
      <Route path="/obras-enviadas" element={<Navigate to="/" replace />} />
      {/* Hidden until there are real T-shirts to sell: the page stays in pages/Merch.tsx */}
      <Route path="/merch/*" element={<Navigate to="/" replace />} />
      <Route path="/admin" element={<Admin />} />
      {LEGAL_DOCS.map((doc) => <Route key={doc} path={`/${doc}`} element={<Legal doc={doc} />} />)}

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
    </SomethingBroke>
    <TabBar />
    <NavDrawer />
    <SaveToast />
    </>
  );
};

const App = () => {
  useEffect(() => { watchForUpdates(); }, []);

  return (
    <I18nProvider>
      <AuthProvider>
        <FollowProvider>
          <WorksProvider>
            <Sonner />
            <BrowserRouter>
              <GlobalStars />
              <AppLayout />
            </BrowserRouter>
          </WorksProvider>
        </FollowProvider>
      </AuthProvider>
    </I18nProvider>
  );
};

startAnalytics();
createRoot(document.getElementById("root")!).render(<App />);
