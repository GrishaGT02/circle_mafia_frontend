import React, { Suspense } from 'react'
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { createRoot } from 'react-dom/client'
import './index.css'
// Lazy loading страниц уменьшает initial bundle и ускоряет cold start
const Index = React.lazy(() => import('./components/pages/Index'));
const Home = React.lazy(() => import('./components/pages/Home'));
const Wallet = React.lazy(() => import('./components/pages/Wallet'));
const Referral = React.lazy(() => import('./components/pages/Referral'));
const DirectReferral = React.lazy(() => import('./components/pages/DirectReferrals'));
const Game = React.lazy(() => import('./components/pages/Game'));
// Service pages (lazy): лёгкие контентные экраны, открываются из Footer
const Privacy = React.lazy(() => import('./components/pages/Privacy'));
const Cookies = React.lazy(() => import('./components/pages/Cookies'));
const Terms = React.lazy(() => import('./components/pages/Terms'));
const FAQ = React.lazy(() => import('./components/pages/Faq'));
import UserProvider from './context';
import { NotificationProvider } from './context/NotificationContext';
import Notification from './components/ui/Notification';
//import NotificationTester from './components/ui/NotificationTester/index';


const routes = [
  // { path: "", component: Index },
  { path: "/", component: Index },
  // { path: "/circle_mafia_frontend/", component: Index },
  { path: "/home", component: Home },
  { path: "/wallet", component: Wallet },
  { path: "/referral", component: Referral },
  { path: "/referral/direct", component: DirectReferral },
  { path: "/game", component: Game },
  // Footer links -> внутренние роуты SPA
  { path: "/privacy", component: Privacy },
  { path: "/cookies", component: Cookies },
  { path: "/terms", component: Terms },
  { path: "/faq", component: FAQ },
];

const App: React.FC = () => {
  return (
    <NotificationProvider>
      <UserProvider>
        <Notification />
        {/* NotificationTester is a component to test notifications by pressing 'G' key */}
        {/*<NotificationTester />*/}
        <BrowserRouter>
          <Suspense fallback={null}>
            <Routes>
              {routes.map(({ path, component: Component }, index) => (
                <Route key={index} path={path} element={<Component />} />
              ))}
            </Routes>
          </Suspense>
        </BrowserRouter>
      </UserProvider>
    </NotificationProvider>
  );
}


createRoot(document.getElementById('root')!).render(
  // <StrictMode>
  <App />
  // </StrictMode>,
)
