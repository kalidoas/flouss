/**
 * ProgressRing — Animated circular progress ring.
 * Respects prefers-reduced-motion.
 */
import React from 'react';
import { motion } from 'framer-motion';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations, motionEasings } from '../../motion/tokens';

interface Props {
  /** Progress 0–100 */
  percent: number;
  /** Ring size in px (default 48) */
  size?: number;
  /** Ring stroke width (default 4) */
  strokeWidth?: number;
  /** Color of the progress arc (default: currentColor) */
  color?: string;
  /** Color of the track (default: surface-raised) */
  trackColor?: string;
  /** Children rendered in the center */
  children?: React.ReactNode;
  className?: string;
}

export const ProgressRing: React.FC<Props> = ({
  percent,
  size = 48,
  strokeWidth = 4,
  color = 'var(--color-positive)',
  trackColor = 'var(--color-surface-raised)',
  children,
  className = '',
}) => {
  const reduced = useMotionPrefs();
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, percent)) / 100);

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${Math.round(percent)}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        {/* Progress */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={
            reduced
              ? { duration: 0 }
              : {
                  duration: motionDurations.slow,
                  ease: motionEasings.easeOut,
                }
          }
          style={{
            transformOrigin: `${size / 2}px ${size / 2}px`,
            transform: 'rotate(-90deg)',
          }}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
};
