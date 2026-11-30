import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  remaining: number;
  percentage: number;
}

export const BudgetRing: React.FC<Props> = ({ remaining, percentage }) => {
  const radius = 30;
  const stroke = 6;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center w-20 h-20">
      <svg className="absolute inset-0 w-full h-full transform -rotate-90">
        <circle
          className="text-surface-raised"
          strokeWidth={stroke}
          stroke="currentColor"
          fill="transparent"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <motion.circle
          className="text-amber-500"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
      <div className="text-center">
        <div className="text-xs font-bold text-content">{percentage}%</div>
      </div>
    </div>
  );
};
