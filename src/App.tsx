import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import UserProvider from './context';
import { NotificationProvider } from './context/NotificationContext';
import { MaintenanceProvider } from './context/MaintenanceContext';
import Notification from './components/ui/Notification';
import MaintenanceOverlay from './components/ui/MaintenanceOverlay';
import MaintenanceAdminPanel from './components/ui/MaintenanceAdminPanel';
import FirstRunGate from './components/ui/FirstRunGate';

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
const HotkeyTest = React.lazy(() => import('./components/pages/HotkeyTest'));
const Profile = React.lazy(() => import('./components/pages/Profile'));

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
  { path: '/hotkey-test', component: HotkeyTest },
  { path: '/profile', component: Profile },
];

// Внутренний компонент для использования контекстов
const AppContent: React.FC = () => {
  return (
    <>
      <Notification />
      <MaintenanceOverlay />
      <MaintenanceAdminPanel />
      <FirstRunGate>
        <BrowserRouter>
          <Suspense fallback={null}>
            <Routes>
              {routes.map(({ path, component: Component }, index) => (
                <Route key={index} path={path} element={<Component />} />
              ))}
            </Routes>
          </Suspense>
        </BrowserRouter>
      </FirstRunGate>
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
