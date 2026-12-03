/**
 * Root SPA controller for Renesa Computer.
 * Coordinates client-side navigation across Services, Training & Certificate Verification,
 * Swagger API Documentation, and the protected Admin Dashboard.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  fetchPublicOverview,
  fetchPublicServices,
  fetchPublicTopics,
} from './client/api.ts';
import { Footer } from './components/Footer.tsx';
import { Header, type PageRoute } from './components/Header.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { ApiDocsPage } from './pages/ApiDocsPage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { TrainingAndVerifyPage } from './pages/TrainingAndVerifyPage.tsx';
import type { PublicOverviewResponse, ServiceItem, TrainingTopic } from './shared/types.ts';

function resolveRouteFromPath(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/training') return 'training';
  if (clean === '/verify') return 'verify';
  if (clean === '/docs') return 'docs';
  if (clean === '/admin') return 'admin';
  return 'services';
}

function pathForRoute(route: PageRoute): string {
  switch (route) {
    case 'training':
      return '/training';
    case 'verify':
      return '/verify';
    case 'docs':
      return '/docs';
    case 'admin':
      return '/admin';
    default:
      return '/';
  }
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() => resolveRouteFromPath(window.location.pathname));
  const [verifyCode, setVerifyCode] = useState<string>('');

  // Public content state
  const [overview, setOverview] = useState<PublicOverviewResponse | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [topics, setTopics] = useState<TrainingTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Admin session held strictly in React memory (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const loadPublicData = useCallback(async () => {
    setError(null);
    try {
      const [overviewData, servicesData, topicsData] = await Promise.all([
        fetchPublicOverview(),
        fetchPublicServices(),
        fetchPublicTopics(),
      ]);
      setOverview(overviewData);
      setServices(servicesData);
      setTopics(topicsData);
    } catch {
      setError('Unable to load practice catalog right now. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextRoute: PageRoute) => {
    setRoute(nextRoute);
    const nextPath = pathForRoute(nextRoute);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuickVerify = useCallback(
    (code: string) => {
      setVerifyCode(code);
      navigate('verify');
    },
    [navigate]
  );

  const handleAdminSessionChange = useCallback((token: string | null, email: string | null) => {
    setAdminToken(token);
    setAdminEmail(email);
  }, []);

  const practiceName = overview?.settings.practiceName || 'Renesa Computer';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#1A1A19]">
      <Header practiceName={practiceName} currentRoute={route} onNavigate={navigate} />

      <div className="flex-1">
        {route === 'services' && (
          <ServicesPage
            overview={overview}
            services={services}
            topics={topics}
            loading={loading}
            error={error}
            onNavigate={navigate}
            onQuickVerify={handleQuickVerify}
          />
        )}

        {(route === 'training' || route === 'verify') && (
          <TrainingAndVerifyPage
            topics={topics}
            overview={overview}
            loading={loading}
            error={error}
            focusSection={route === 'verify' ? 'verify' : 'training'}
            initialVerifyCode={verifyCode}
          />
        )}

        {route === 'docs' && <ApiDocsPage />}

        {route === 'admin' && (
          <AdminDashboardPage
            token={adminToken}
            adminEmail={adminEmail}
            onSessionChange={handleAdminSessionChange}
            onPublicDataMutated={loadPublicData}
          />
        )}
      </div>

      <Footer settings={overview?.settings || null} onNavigate={navigate} />
    </div>
  );
}
