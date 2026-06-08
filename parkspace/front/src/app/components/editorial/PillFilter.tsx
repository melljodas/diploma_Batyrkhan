import { ReactNode } from 'react';
import { cn } from '../ui/utils';

interface PillFilterProps {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}

export function PillFilter({ active = false, onClick, children, className }: PillFilterProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3.5 py-1.5 rounded-full border text-[13px] transition-colors duration-150',
        active
          ? 'bg-[var(--primary-soft)] border-[var(--primary-line)] text-[var(--primary-deep)]'
          : 'bg-background border-border text-foreground-2 hover:border-[var(--primary-line)]',
        className
      )}
    >
      {children}
    </button>
  );
}
