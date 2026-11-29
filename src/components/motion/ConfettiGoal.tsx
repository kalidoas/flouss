/**
 * ConfettiGoal — Triggers canvas-confetti when a savings goal is completed.
 * Respects prefers-reduced-motion (skips confetti, still fires callback).
 *
 * Usage:
 *   <ConfettiGoal trigger={goalPercent >= 100} onComplete={() => { ... }} />
 */
import { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useMotionPrefs } from '../../motion/useMotionPrefs';

interface Props {
  /** Set to true to fire confetti */
  trigger: boolean;
  /** Called once after confetti fires */
  onComplete?: () => void;
  /** Confetti color palette (optional) */
  colors?: string[];
}

const DEFAULT_COLORS = ['#f97316', '#22c55e', '#3b82f6', '#a855f7', '#fbbf24'];

export const ConfettiGoal: React.FC<Props> = ({
  trigger,
  onComplete,
  colors = DEFAULT_COLORS,
}) => {
  const reduced = useMotionPrefs();
  const fired = useRef(false);

  useEffect(() => {
    if (!trigger || fired.current) return;
    fired.current = true;

    if (!reduced) {
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { x: 0.5, y: 0.6 },
        colors,
        scalar: 0.9,
      });
    }

    onComplete?.();
  }, [trigger, reduced, colors, onComplete]);

  // Reset when trigger goes false (e.g. different goal selected)
  useEffect(() => {
    if (!trigger) fired.current = false;
  }, [trigger]);

  return null;
};

// re-export for convenience
import React from 'react';
export default ConfettiGoal;
