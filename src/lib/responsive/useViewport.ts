import { useSyncExternalStore } from 'react';
import {
  resolveDeviceClass,
  resolveSubTier,
  VIEWPORT_QUERIES,
  type ViewportState,
} from './breakpoints';

const SERVER_SNAPSHOT: ViewportState = {
  device: 'desktop',
  tier: 'lg',
  canHover: true,
  isTouch: false,
  reducedMotion: false,
};

let cachedSnapshot: ViewportState = SERVER_SNAPSHOT;

function readClientViewport(): ViewportState {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  const width = window.innerWidth;
  const device = resolveDeviceClass(width);
  const tier = resolveSubTier(width);
  const canHover = window.matchMedia(VIEWPORT_QUERIES.canHover).matches;
  const reducedMotion = window.matchMedia(VIEWPORT_QUERIES.reducedMotion).matches;
  const isTouch = !canHover;

  if (
    cachedSnapshot.device === device &&
    cachedSnapshot.tier === tier &&
    cachedSnapshot.canHover === canHover &&
    cachedSnapshot.reducedMotion === reducedMotion
  ) {
    return cachedSnapshot;
  }

  cachedSnapshot = { device, tier, canHover, isTouch, reducedMotion };
  return cachedSnapshot;
}

const BOUNDARY_QUERIES = [
  '(min-width: 375px)',
  '(min-width: 414px)',
  '(min-width: 480px)',
  '(min-width: 640px)',
  '(min-width: 768px)',
  '(min-width: 820px)',
  '(min-width: 900px)',
  '(min-width: 960px)',
  '(min-width: 1000px)',
  '(min-width: 1024px)',
  '(min-width: 1280px)',
  '(min-width: 1440px)',
  '(min-width: 1920px)',
  '(min-width: 2560px)',
  VIEWPORT_QUERIES.canHover,
  VIEWPORT_QUERIES.reducedMotion,
];

function subscribeViewport(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mqls = BOUNDARY_QUERIES.map((q) => window.matchMedia(q));
  const handler = () => callback();
  for (const mql of mqls) {
    mql.addEventListener('change', handler);
  }
  return () => {
    for (const mql of mqls) {
      mql.removeEventListener('change', handler);
    }
  };
}

export function useViewport(): ViewportState {
  return useSyncExternalStore(
    subscribeViewport,
    readClientViewport,
    () => SERVER_SNAPSHOT
  );
}
