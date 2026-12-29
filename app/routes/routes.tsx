import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '../../src/components/layout/AppLayout';
import ProtectedRoute from '../../src/components/common/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import PaymentsPage from './pages/PaymentsPage';
import BusinessesPage from './pages/BusinessesPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import AiImportsPage from './pages/AiImportsPage';
import GrowthPage from './pages/GrowthPage';
import SupportPage from './pages/SupportPage';
import SecurityPage from './pages/SecurityPage';
import NotFoundPage from './pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: <ProtectedRoute />,
    errorElement: <NotFoundPage />,
    children: [
      {
        element: <AppLayout />,
        children: [
          // P0: Core Command Center
          { index: true, element: <HomePage /> },
          { path: 'payments', element: <PaymentsPage /> },
          { path: 'tenants', element: <BusinessesPage /> },
          { path: 'tenants/:id', element: <BusinessesPage /> },
          { path: 'plans', element: <SubscriptionsPage /> },

          // P1: Operations & Growth
          { path: 'ai-imports', element: <AiImportsPage /> },
          { path: 'growth', element: <GrowthPage /> },
          { path: 'support', element: <SupportPage /> },

          // P2: Governance & Team
          { path: 'security', element: <SecurityPage /> },

          // Clean redirects for legacy bookmarks
          { path: 'overview', element: <Navigate to="/" replace /> },
          { path: 'businesses', element: <Navigate to="/tenants" replace /> },
          { path: 'businesses/:id', element: <Navigate to="/tenants" replace /> },
          { path: 'subscriptions', element: <Navigate to="/plans" replace /> },
          { path: 'audit-logs', element: <Navigate to="/security" replace /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
