import { cn } from '../ui/utils';

export interface Stat {
  value: string;
  label: string;
}

interface StatGroupProps {
  stats: Stat[];
  className?: string;
}

export function StatGroup({ stats, className }: StatGroupProps) {
  return (
    <div className={cn('flex gap-7', className)}>
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={cn(
            'pl-4',
            i === 0 ? 'border-l-0 pl-0' : 'border-l border-border'
          )}
        >
          <div className="font-serif text-[28px] font-medium leading-none">{s.value}</div>
          <div className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            {s.label}
          </div>
        </div>
      ))}
    </div>
  );
}
