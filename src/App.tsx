/**
 * Root SPA controller for Renesh Computer.
 * Coordinates client-side navigation across Services, About, Training, Certificate Verification,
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
import { WhatsAppFloatingButton } from './components/WhatsAppButton.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ApiDocsPage } from './pages/ApiDocsPage.tsx';
import { JobsPage } from './pages/JobsPage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { ToolsPage } from './pages/ToolsPage.tsx';
import { TrainingAndVerifyPage } from './pages/TrainingAndVerifyPage.tsx';
import type { PublicOverviewResponse, ServiceItem, TrainingTopic } from './shared/types.ts';

function resolveRouteFromPath(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/about') return 'about';
  if (clean === '/tools') return 'tools';
  if (clean === '/training') return 'training';
  if (clean === '/verify') return 'verify';
  if (clean === '/jobs') return 'jobs';
  if (clean === '/docs') return 'docs';
  if (clean === '/admin') return 'admin';
  return 'services';
}

function pathForRoute(route: PageRoute): string {
  switch (route) {
    case 'about':
      return '/about';
    case 'tools':
      return '/tools';
    case 'training':
      return '/training';
    case 'verify':
      return '/verify';
    case 'jobs':
      return '/jobs';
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

  // Admin session persisted in localStorage so page reloads do not auto-logout
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('renesh_admin_token');
    } catch {
      return null;
    }
  });
  const [adminEmail, setAdminEmail] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('renesh_admin_email');
    } catch {
      return null;
    }
  });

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
      setError('এই মুহূর্তে তথ্য লোড করা যাচ্ছে না। অনুগ্রহ করে পেজটি রিলোড করুন।');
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
    try {
      if (token) {
        window.localStorage.setItem('renesh_admin_token', token);
        if (email) {
          window.localStorage.setItem('renesh_admin_email', email);
        }
      } else {
        window.localStorage.removeItem('renesh_admin_token');
        window.localStorage.removeItem('renesh_admin_email');
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const practiceName = overview?.settings.practiceName || 'রেনেশ কম্পিউটার';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#1A1A19]">
      <Header
        practiceName={practiceName}
        logoImageUrl={overview?.settings.logoImageUrl || ''}
        logoWidth={overview?.settings.logoWidth ?? 240}
        logoHeight={overview?.settings.logoHeight ?? 48}
        currentRoute={route}
        onNavigate={navigate}
      />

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

        {route === 'about' && <AboutPage />}

        {route === 'tools' && <ToolsPage />}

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

        {route === 'jobs' && <JobsPage />}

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

      {route !== 'admin' && (
        <WhatsAppFloatingButton phoneNumber={overview?.settings.whatsappNumber} />
      )}
    </div>
  );
}
