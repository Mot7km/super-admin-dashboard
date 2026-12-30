import type { FC, ReactNode } from 'react';

export interface LtrNumberProps {
  children: ReactNode;
  variant?: 'mono' | 'display';
  className?: string;
}

export const LtrNumber: FC<LtrNumberProps> = ({
  children,
  variant = 'mono',
  className = '',
}) => (
  <span
    dir="ltr"
    className={`inline-block [unicode-bidi:isolate] ${
      variant === 'mono' ? 'num-mono' : 'num-display'
    } ${className}`}
  >
    {children}
  </span>
);

export default LtrNumber;
