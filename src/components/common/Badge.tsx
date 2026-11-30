import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'amber' | 'rose' | 'blue' | 'purple' | 'slate';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'slate',
  size = 'sm',
  icon,
  className = '',
}) => {
  const variantStyles = {
    emerald:
      'bg-positive/10 text-positive dark:bg-positive/15 dark:text-positive border-positive/20 dark:border-positive/25',
    amber:
      'bg-warning/10 text-warning dark:bg-warning/15 dark:text-warning border-warning/20 dark:border-warning/25',
    rose:
      'bg-negative/10 text-negative dark:bg-negative/15 dark:text-negative border-negative/20 dark:border-negative/25',
    blue:
      'bg-info/10 text-info dark:bg-info/15 dark:text-info border-info/20 dark:border-info/25',
    purple:
      'bg-accent/10 text-accent dark:bg-accent/15 dark:text-accent border-accent/20 dark:border-accent/25',
    slate:
      'bg-surface-3 text-muted dark:bg-surface-3 text-muted border-border',
  };

  const sizeStyles = {
    sm: 'text-xs font-medium px-2 py-1 rounded-full',
    md: 'text-sm font-medium px-2.5 py-1 rounded-full',
  };

  return (
    <span
      className={`inline-flex min-h-6 items-center gap-1 border ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};

export const Chip = Badge;
