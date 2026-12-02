import React, { Suspense, lazy } from 'react';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { AppearanceProvider } from './context/AppearanceContext';
import { isHashRoutingEnabled } from './lib/publicUrl';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';

/*
 * Tách code theo route.
 *
 * Trước đây App import tĩnh cả 7 trang, và cả 6 trang trong số đó đều import
 * `WebGLBackdrop` — nên three.js (~900KB chưa nén) nằm trong bundle đầu
 * tiên của MỌI lượt truy cập, kể cả người chỉ mở trang chủ rồi đi.
 *
 * LandingPage vẫn nạp ngay vì đó là trang được mở nhiều nhất và phải vẽ
 * xong trong nhịp đầu; three.js bên trong nó đã được hoãn riêng (xem
 * useDeferredRichBackdrop trong LandingPage).
 */
const StudioPage = lazy(() => import('./pages/StudioPage').then((m) => ({ default: m.StudioPage })));
const GiftViewerPage = lazy(() =>
  import('./pages/GiftViewerPage').then((m) => ({ default: m.GiftViewerPage }))
);
const ContributePage = lazy(() =>
  import('./pages/ContributePage').then((m) => ({ default: m.ContributePage }))
);
const BespokePage = lazy(() =>
  import('./pages/BespokePage').then((m) => ({ default: m.BespokePage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const LegalPage = lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })));
const PartnerPortalPage = lazy(() =>
  import('./pages/PartnerPortalPage').then((m) => ({ default: m.PartnerPortalPage }))
);

/**
 * Khoảng trống giữ chỗ khi đang tải route. Không có spinner: một vòng xoay
 * xuất hiện rồi biến mất trong 200ms chỉ làm trang giật.
 */
const RouteFallback: React.FC = () => <div className="min-h-[60dvh]" aria-busy="true" />;

export const App: React.FC = () => {
  const RouterComponent = isHashRoutingEnabled() ? HashRouter : BrowserRouter;

  return (
    <AppearanceProvider>
      <I18nProvider>
        <RouterComponent>
          <div className="flex min-h-[100dvh] flex-col">
            <Navbar />
            <main className="flex-1">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/studio" element={<StudioPage />} />
                  <Route path="/g/:slug" element={<GiftViewerPage />} />
                  <Route path="/contribute/:slug" element={<ContributePage />} />
                  <Route path="/bespoke" element={<BespokePage />} />
                  <Route path="/partner" element={<PartnerPortalPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/legal/:doc" element={<LegalPage />} />
                  <Route path="*" element={<LandingPage />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
          </div>
        </RouterComponent>
      </I18nProvider>
    </AppearanceProvider>
  );
};

export default App;
