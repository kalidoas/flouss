/**
 * ProgressBar — Animated horizontal progress bar.
 * Respects prefers-reduced-motion.
 */
import React from 'react';
import { motion } from 'framer-motion';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations, motionEasings } from '../../motion/tokens';

interface Props {
  /** Progress 0–100 */
  percent: number;
  /** Height in px (default: 6) */
  height?: number;
  /** Fill color (default: positive) */
  color?: string;
  /** Track color (default: surface-raised) */
  trackColor?: string;
  className?: string;
  /** Delay before animation starts (seconds) */
  delay?: number;
}

export const ProgressBar: React.FC<Props> = ({
  percent,
  height = 6,
  color = 'var(--color-positive)',
  trackColor = 'var(--color-surface-raised)',
  className = '',
  delay = 0,
}) => {
  const reduced = useMotionPrefs();
  const pct = Math.min(100, Math.max(0, percent));

  return (
    <div
      className={`w-full overflow-hidden rounded-full ${className}`}
      style={{ height, background: trackColor }}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={
          reduced
            ? { duration: 0 }
            : {
                duration: motionDurations.slow,
                ease: motionEasings.easeOut,
                delay,
              }
        }
      />
    </div>
  );
};
