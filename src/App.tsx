import React from 'react';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { AppearanceProvider } from './context/AppearanceContext';
import { isHashRoutingEnabled } from './lib/publicUrl';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { StudioPage } from './pages/StudioPage';
import { GiftViewerPage } from './pages/GiftViewerPage';
import { BespokePage } from './pages/BespokePage';
import { DashboardPage } from './pages/DashboardPage';
import { ContributePage } from './pages/ContributePage';
import { PartnerPortalPage } from './pages/PartnerPortalPage';

export const App: React.FC = () => {
  const RouterComponent = isHashRoutingEnabled() ? HashRouter : BrowserRouter;

  return (
    <AppearanceProvider>
      <I18nProvider>
        <RouterComponent>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/studio" element={<StudioPage />} />
                <Route path="/g/:slug" element={<GiftViewerPage />} />
                <Route path="/contribute/:slug" element={<ContributePage />} />
                <Route path="/bespoke" element={<BespokePage />} />
                <Route path="/partner" element={<PartnerPortalPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="*" element={<LandingPage />} />
              </Routes>
            </main>
          </div>
        </RouterComponent>
      </I18nProvider>
    </AppearanceProvider>
  );
};

export default App;
