import { lazy, Suspense, type ComponentType } from 'react';
import { PageLoader } from './PageLoader';

export function lazyPage(loader: () => Promise<{ default: ComponentType }>) {
  const LazyComponent = lazy(loader);
  return (
    <Suspense fallback={<PageLoader />}>
      <LazyComponent />
    </Suspense>
  );
}
