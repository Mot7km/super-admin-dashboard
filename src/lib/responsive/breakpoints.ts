export type DeviceClass = 'mobile' | 'tablet' | 'desktop';
export type ViewportSubTier = 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

export interface ViewportState {
  device: DeviceClass;
  tier: ViewportSubTier;
  canHover: boolean;
  isTouch: boolean;
  reducedMotion: boolean;
}

export const VIEWPORT_QUERIES = {
  tabletMin: '(min-width: 768px)',
  desktopMin: '(min-width: 1024px)',
  canHover: '(hover: hover) and (pointer: fine)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
} as const;

export function resolveDeviceClass(width: number): DeviceClass {
  if (width >= 1024) return 'desktop';
  if (width >= 768) return 'tablet';
  return 'mobile';
}

export function resolveSubTier(width: number): ViewportSubTier {
  if (width < 768) {
    if (width >= 640) return 'xxl';
    if (width >= 480) return 'xl';
    if (width >= 414) return 'lg';
    if (width >= 375) return 'md';
    return 'sm';
  }
  if (width < 1024) {
    if (width >= 1000) return 'xxl';
    if (width >= 960) return 'xl';
    if (width >= 900) return 'lg';
    if (width >= 820) return 'md';
    return 'sm';
  }
  if (width >= 2560) return 'xxl';
  if (width >= 1920) return 'xl';
  if (width >= 1440) return 'lg';
  if (width >= 1280) return 'md';
  return 'sm';
}
