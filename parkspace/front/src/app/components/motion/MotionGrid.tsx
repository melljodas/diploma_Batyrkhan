import { ReactNode, Children } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../ui/utils';

interface MotionGridProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
}

export function MotionGrid({ children, className, stagger = 0.04 }: MotionGridProps) {
  const reduce = useReducedMotion();
  const items = Children.toArray(children);
  return (
    <div className={cn(className)}>
      {items.map((child, i) => (
        <motion.div
          key={i}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: i * stagger, ease: [0.2, 0.7, 0.2, 1] }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
