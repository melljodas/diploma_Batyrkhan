import { ReactNode, ElementType } from 'react';
import { cn } from '../ui/utils';

interface SerifTitleProps {
  as?: ElementType;
  children: ReactNode;
  className?: string;
}

export function SerifTitle({ as: Tag = 'h2', children, className }: SerifTitleProps) {
  return (
    <Tag
      className={cn(
        'font-serif font-medium leading-[1.15] tracking-[-0.015em] text-foreground',
        className
      )}
    >
      {children}
    </Tag>
  );
}
