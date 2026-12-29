import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import HomePage from '@/pages/HomePage';
import FacilitiesPage from '@/pages/FacilitiesPage';
import FacilityDetailPage from '@/pages/FacilityDetailPage';
import DoctorsPage from '@/pages/DoctorsPage';
import PharmaciesPage from '@/pages/PharmaciesPage';
import DiagnosticsPage from '@/pages/DiagnosticsPage';
import EmergencyPage from '@/pages/EmergencyPage';
import BloodBankPage from '@/pages/BloodBankPage';
import AuthPage from '@/pages/AuthPage';
import DashboardPage from '@/pages/DashboardPage';
import AdminPage from '@/pages/AdminPage';
import AboutPage from '@/pages/AboutPage';

const MapExplorerPage = lazy(() => import('@/pages/MapExplorerPage'));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
      Loading page...
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
          <Header />
          <main className="flex-1">
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/facilities" element={<FacilitiesPage />} />
                <Route path="/facilities/:id" element={<FacilityDetailPage />} />
                <Route path="/map" element={<MapExplorerPage />} />
                <Route path="/doctors" element={<DoctorsPage />} />
                <Route path="/pharmacies" element={<PharmaciesPage />} />
                <Route path="/diagnostics" element={<DiagnosticsPage />} />
                <Route path="/blood-bank" element={<BloodBankPage />} />
                <Route path="/emergency" element={<EmergencyPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<HomePage />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
      </HashRouter>
    </AppProvider>
  );
}
