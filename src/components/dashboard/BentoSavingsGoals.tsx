/**
 * BentoSavingsGoals — Swipeable carousel of active savings goals.
 * Widget #3 in the dashboard bento grid.
 */
import React, { useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { PiggyBank, ChevronLeft, ChevronRight, Target } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { Money } from '../common/Money';
import { translations } from '../../i18n/translations';
import { calculateGoalProgress } from '../../utils/calculations';
import { getCategoryName } from '../../utils/i18nHelpers';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations, motionEasings } from '../../motion/tokens';
import { BentoSkeleton } from './BentoSkeleton';

interface Props {
  isLoading?: boolean;
}

export const BentoSavingsGoals: React.FC<Props> = ({ isLoading }) => {
  const { categories = [], transactions = [], language } = useAppStore();
  const t = translations[language].dashboard;
  const tCommon = translations[language].common;
  const reduced = useMotionPrefs();
  const scrollRef = useRef<HTMLDivElement>(null);

  const goals = useMemo(
    () =>
      categories
        .filter((c) => c.isGoal && !c.isArchived)
        .map((c) => ({
          ...c,
          progress: calculateGoalProgress(c, transactions),
          name: getCategoryName(c, language),
        })),
    [categories, transactions, language]
  );

  if (isLoading) {
    return <BentoSkeleton contentHeight={88} rows={1} />;
  }

  const scroll = (dir: 'prev' | 'next') => {
    if (!scrollRef.current) return;
    const isRtl = language === 'ar';
    const delta = scrollRef.current.offsetWidth * 0.8;
    const offset = dir === 'prev' ? (isRtl ? delta : -delta) : (isRtl ? -delta : delta);
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <motion.section
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={reduced ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: motionDurations.base, ease: motionEasings.easeOut, delay: 0.08 }}
      className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 min-w-0"
      aria-label={t.topGoals}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <PiggyBank className="h-4 w-4 text-muted shrink-0" aria-hidden="true" />
          <h2 className="text-[13px] font-semibold text-muted truncate">
            {t.topGoals}
          </h2>
        </div>
        {goals.length > 1 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => scroll('prev')}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-raised dark:bg-white/[0.06] hover:bg-surface-raised/80 text-muted transition-colors cursor-pointer"
              aria-label={tCommon.back}
            >
              <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => scroll('next')}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-raised dark:bg-white/[0.06] hover:bg-surface-raised/80 text-muted transition-colors cursor-pointer"
              aria-label={(tCommon as Record<string, string>).next ?? 'Next'}
            >
              <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </button>
          </div>
        )}
      </div>

      {goals.length > 0 ? (
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-1 -mx-1 px-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {goals.map((goal, index) => (
            <motion.div
              key={goal.id}
              initial={reduced ? false : { opacity: 0, x: language === 'ar' ? -12 : 12 }}
              animate={reduced ? undefined : { opacity: 1, x: 0 }}
              transition={{ duration: motionDurations.base, delay: index * 0.04 }}
              className="snap-center shrink-0 w-[min(210px,78vw)] rounded-xl border border-border-subtle dark:border-white/[0.08] bg-surface-raised/40 dark:bg-white/[0.03] p-3.5"
            >
              <div className="flex items-center gap-2 mb-2 min-w-0">
                <div
                  className="h-7 w-7 shrink-0 rounded-lg flex items-center justify-center text-sm"
                  style={{ background: `${goal.color}22`, color: goal.color }}
                >
                  <Target className="h-3.5 w-3.5" />
                </div>
                <p className="text-[11px] font-semibold text-content truncate">{goal.name}</p>
              </div>

              <div className="h-1.5 w-full rounded-full bg-surface dark:bg-white/[0.08] overflow-hidden mb-2" aria-hidden="true">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: goal.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, goal.progress.progressPercent)}%` }}
                  transition={reduced ? { duration: 0 } : { duration: motionDurations.slow, ease: motionEasings.easeOut, delay: index * 0.06 }}
                />
              </div>

              <div className="flex items-baseline justify-between gap-1 min-w-0">
                <Money
                  amount={goal.progress.savedAmount}
                  className="text-xs font-bold tabular-nums text-content"
                />
                <span className="text-[10px] text-muted tabular-nums shrink-0">
                  {Math.round(goal.progress.progressPercent)}%
                </span>
              </div>
              {goal.targetAmount && (
                <p className="text-[10px] text-muted mt-0.5 truncate">
                  <Money amount={goal.targetAmount} className="font-semibold text-muted text-[10px]" />
                </p>
              )}
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-5 px-4 rounded-xl border border-dashed border-border-subtle dark:border-white/[0.08]">
          <PiggyBank className="h-5 w-5 text-muted" aria-hidden="true" />
          <p className="text-[11px] text-muted text-center">
            {(t as Record<string, string>).noGoalsYet ?? t.emptyStepBudget}
          </p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('flouss:quick-add', { detail: { type: 'contribution' } }))}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-content px-3.5 py-1 text-[11px] font-semibold text-surface transition-opacity hover:opacity-85 cursor-pointer"
          >
            <PiggyBank className="h-3.5 w-3.5" />
            <span>{t.addContribution}</span>
          </button>
        </div>
      )}
    </motion.section>
  );
};
