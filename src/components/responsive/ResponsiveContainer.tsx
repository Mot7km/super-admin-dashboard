import type { FC, ReactNode } from 'react';

export type ResponsiveContainerSize = 'narrow' | 'default' | 'wide' | 'stage' | 'full';

export interface ResponsiveContainerProps {
  children: ReactNode;
  size?: ResponsiveContainerSize;
  padded?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<ResponsiveContainerSize, string> = {
  narrow: 'max-w-[60rem]',
  default: 'max-w-[var(--container-max)]',
  wide: 'max-w-[var(--container-max)]',
  stage: 'max-w-[var(--container-max)]',
  full: 'max-w-full',
};

export const ResponsiveContainer: FC<ResponsiveContainerProps> = ({
  children,
  size = 'default',
  padded = true,
  className = '',
}) => (
  <div
    className={`mx-auto w-full ${SIZE_CLASSES[size]} ${
      padded ? 'px-4 sm:px-5 lg:px-6' : ''
    } ${className}`}
  >
    {children}
  </div>
);

export default ResponsiveContainer;
