import { createBrowserRouter, Navigate } from 'react-router';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from './context/AuthContext';
import { Welcome } from './screens/Welcome';
import { Login } from './screens/Login';
import { Home } from './screens/Home';
import { SpotDetails } from './screens/SpotDetails';
import { BookingConfirmation } from './screens/BookingConfirmation';
import { OwnerDashboard } from './screens/OwnerDashboard';
import { AddSpot } from './screens/AddSpot';
import { BookingHistory } from './screens/BookingHistory';
import { Admin } from './screens/Admin';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><span className="text-muted-foreground">{t('common.loading')}</span></div>;
  if (!user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><span className="text-muted-foreground">{t('common.loading')}</span></div>;
  if (!user) return <Navigate to="/" replace />;
  if (!user.isAdmin) return <Navigate to="/home" replace />;
  return <>{children}</>;
}

function GuestRoute({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><span className="text-muted-foreground">{t('common.loading')}</span></div>;
  if (user) return <Navigate to="/home" replace />;
  return <>{children}</>;
}

function CatchAllRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  return <Navigate to={user ? '/home' : '/'} replace />;
}

export const router = createBrowserRouter([
  { path: '/', element: <GuestRoute><Welcome /></GuestRoute> },
  { path: '/auth', element: <GuestRoute><Login /></GuestRoute> },
  { path: '/home', element: <ProtectedRoute><Home /></ProtectedRoute> },
  { path: '/spot/:id', element: <ProtectedRoute><SpotDetails /></ProtectedRoute> },
  { path: '/booking/confirm', element: <ProtectedRoute><BookingConfirmation /></ProtectedRoute> },
  { path: '/owner/dashboard', element: <ProtectedRoute><OwnerDashboard /></ProtectedRoute> },
  { path: '/owner/add-spot', element: <ProtectedRoute><AddSpot /></ProtectedRoute> },
  { path: '/bookings', element: <ProtectedRoute><BookingHistory /></ProtectedRoute> },
  { path: '/admin', element: <AdminRoute><Admin /></AdminRoute> },
  { path: '*', element: <CatchAllRoute /> },
]);
