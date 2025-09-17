import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import UserProvider from './context';
import { NotificationProvider } from './context/NotificationContext';
import { MaintenanceProvider } from './context/MaintenanceContext';
import Notification from './components/ui/Notification';
import MaintenanceOverlay from './components/ui/MaintenanceOverlay';
import { useMaintenanceShortcut, MaintenanceAdminPanel } from './hooks/useMaintenanceShortcut';

// Lazy pages
const Index = React.lazy(() => import('./components/pages/Index'));
const Home = React.lazy(() => import('./components/pages/Home'));
const Wallet = React.lazy(() => import('./components/pages/Wallet'));
const Referral = React.lazy(() => import('./components/pages/Referral'));
const DirectReferral = React.lazy(() => import('./components/pages/DirectReferrals'));
const Game = React.lazy(() => import('./components/pages/Game'));
const Privacy = React.lazy(() => import('./components/pages/Privacy'));
const Cookies = React.lazy(() => import('./components/pages/Cookies'));
const Terms = React.lazy(() => import('./components/pages/Terms'));
const FAQ = React.lazy(() => import('./components/pages/Faq'));

const routes = [
  { path: '/', component: Index },
  { path: '/home', component: Home },
  { path: '/wallet', component: Wallet },
  { path: '/referral', component: Referral },
  { path: '/referral/direct', component: DirectReferral },
  { path: '/game', component: Game },
  { path: '/privacy', component: Privacy },
  { path: '/cookies', component: Cookies },
  { path: '/terms', component: Terms },
  { path: '/faq', component: FAQ },
];

// Внутренний компонент для использования хуков maintenance
const AppContent: React.FC = () => {
  const {
    showAdminPanel,
    setShowAdminPanel,
    maintenanceState,
    enableMaintenance,
    disableMaintenance,
    updateMaintenanceMessage,
    updateMaintenanceUntil
  } = useMaintenanceShortcut();

  return (
    <>
      <Notification />
      <MaintenanceOverlay />
      <MaintenanceAdminPanel
        show={showAdminPanel}
        onClose={() => setShowAdminPanel(false)}
        state={maintenanceState}
        onEnable={enableMaintenance}
        onDisable={disableMaintenance}
        onUpdateMessage={updateMaintenanceMessage}
        onUpdateUntil={updateMaintenanceUntil}
      />
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            {routes.map(({ path, component: Component }, index) => (
              <Route key={index} path={path} element={<Component />} />
            ))}
          </Routes>
        </Suspense>
      </BrowserRouter>
    </>
  );
};

const App: React.FC = () => {
  return (
    <NotificationProvider>
      <MaintenanceProvider>
        <UserProvider>
          <AppContent />
        </UserProvider>
      </MaintenanceProvider>
    </NotificationProvider>
  );
};

export default App;
