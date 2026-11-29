/**
 * PageFade — Page-level fade + 8px translate entrance animation.
 * Wraps page content; respects prefers-reduced-motion.
 */
import React from 'react';
import { motion } from 'framer-motion';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations, motionEasings } from '../../motion/tokens';

interface Props {
  children: React.ReactNode;
  className?: string;
  /** Delay before entrance starts (seconds) */
  delay?: number;
}

export const PageFade: React.FC<Props> = ({ children, className = '', delay = 0 }) => {
  const reduced = useMotionPrefs();

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={reduced ? undefined : { opacity: 1, y: 0 }}
      exit={reduced ? undefined : { opacity: 0, y: -4 }}
      transition={
        reduced
          ? { duration: 0 }
          : {
              duration: motionDurations.medium,
              ease: motionEasings.easeOut,
              delay,
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};
