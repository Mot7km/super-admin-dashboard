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
          { path: 'expenses', element: lazyPage(() => import('./pages/ExpensesPage')) },

          // P1: Operations & Growth
          { path: 'ai-imports', element: lazyPage(() => import('./pages/AiImportsPage')) },
          { path: 'growth', element: lazyPage(() => import('./pages/GrowthPage')) },
          { path: 'social', element: lazyPage(() => import('./pages/SocialMediaPage')) },
          { path: 'support', element: lazyPage(() => import('./pages/SupportPage')) },

          // P2: Governance & Team
          { path: 'security', element: lazyPage(() => import('./pages/SecurityPage')) },

          // Website CMS & Ops (mot7km.store)
          { path: 'website/settings', element: lazyPage(() => import('./pages/WebsiteSettingsPage')) },
          { path: 'website/templates', element: lazyPage(() => import('./pages/DemoTemplatesPage')) },
          { path: 'website/blog', element: lazyPage(() => import('./pages/BlogCmsPage')) },
          { path: 'website/features', element: lazyPage(() => import('./pages/FeaturesRoadmapPage')) },
          { path: 'website/content', element: lazyPage(() => import('./pages/FaqAboutPage')) },
          { path: 'website/seo-media', element: lazyPage(() => import('./pages/SeoMediaPage')) },
          { path: 'website/leads', element: lazyPage(() => import('./pages/LeadsCrmPage')) },
          { path: 'website/legal', element: lazyPage(() => import('./pages/LegalCmsPage')) },
          { path: 'compliance/deletions', element: lazyPage(() => import('./pages/DeletionQueuePage')) },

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
