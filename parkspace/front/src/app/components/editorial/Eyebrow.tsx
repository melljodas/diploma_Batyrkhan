import { ReactNode } from 'react';
import { cn } from '../ui/utils';

interface EyebrowProps {
  children: ReactNode;
  className?: string;
  tone?: 'accent' | 'muted';
}

export function Eyebrow({ children, className, tone = 'accent' }: EyebrowProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]',
        tone === 'accent' ? 'text-[var(--primary-dark)]' : 'text-muted-foreground',
        className
      )}
    >
      <span className="inline-block w-[18px] h-px bg-[var(--primary)]" />
      {children}
    </div>
  );
}
