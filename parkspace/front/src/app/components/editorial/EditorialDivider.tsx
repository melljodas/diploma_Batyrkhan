import { ReactNode } from 'react';
import { cn } from '../ui/utils';

interface EditorialDividerProps {
  children: ReactNode;
  className?: string;
}

export function EditorialDivider({ children, className }: EditorialDividerProps) {
  return (
    <section className={cn('pt-7 mt-7 border-t border-border', className)}>
      {children}
    </section>
  );
}
