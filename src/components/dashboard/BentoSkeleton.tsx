/**
 * BentoSkeleton — reusable skeleton wrapper for dashboard bento widgets.
 * Shows a shimmer placeholder with the correct bento card shape.
 */
import React from 'react';

interface Props {
  className?: string;
  rows?: number;
  /** Height of the main content area (default: 80px) */
  contentHeight?: number;
}

export const BentoSkeleton: React.FC<Props> = ({
  className = '',
  rows = 2,
  contentHeight = 80,
}) => {
  return (
    <div
      className={`rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 animate-pulse min-w-0 ${className}`}
      aria-hidden="true"
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="h-4 w-32 rounded-full bg-surface-raised dark:bg-white/[0.08]" />
        <div className="h-3 w-16 rounded-full bg-surface-raised dark:bg-white/[0.08]" />
      </div>
      {/* Main content area */}
      <div
        className="rounded-xl bg-surface-raised dark:bg-white/[0.06] mb-3"
        style={{ height: contentHeight }}
      />
      {/* Sub rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-3 rounded-full bg-surface-raised dark:bg-white/[0.06] mb-2"
          style={{ width: `${80 - i * 15}%` }}
        />
      ))}
    </div>
  );
};
