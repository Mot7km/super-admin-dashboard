import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '../../src/components/layout/AppLayout';
import ProtectedRoute from '../../src/components/common/ProtectedRoute';
import { lazyPage } from '../../src/components/common/lazyPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: lazyPage(() => import('./pages/LoginPage')),
  },
  {
    path: '/',
    element: <ProtectedRoute />,
    errorElement: lazyPage(() => import('./pages/NotFoundPage')),
    children: [
      {
        element: <AppLayout />,
        children: [
          // P0: Core Command Center
          { index: true, element: lazyPage(() => import('./pages/HomePage')) },
          { path: 'payments', element: lazyPage(() => import('./pages/PaymentsPage')) },
          { path: 'tenants', element: lazyPage(() => import('./pages/BusinessesPage')) },
          { path: 'tenants/:id', element: lazyPage(() => import('./pages/BusinessesPage')) },
          { path: 'plans', element: lazyPage(() => import('./pages/SubscriptionsPage')) },

          // P1: Operations & Growth
          { path: 'ai-imports', element: lazyPage(() => import('./pages/AiImportsPage')) },
          { path: 'growth', element: lazyPage(() => import('./pages/GrowthPage')) },
          { path: 'support', element: lazyPage(() => import('./pages/SupportPage')) },

          // P2: Governance & Team
          { path: 'security', element: lazyPage(() => import('./pages/SecurityPage')) },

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
    element: lazyPage(() => import('./pages/NotFoundPage')),
  },
]);
