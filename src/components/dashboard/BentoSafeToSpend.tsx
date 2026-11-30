/**
 * BentoSafeToSpend — Safe-to-Spend widget for the dashboard bento grid.
 * Shows remaining budget / days left with an animated progress arc.
 */
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, PlusCircle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { Money } from '../common/Money';
import { translations } from '../../i18n/translations';
import { selectDashboardFinancials } from '../../utils/calculations';
import { calculateNextDueDate } from '../../utils/subscriptions';
import { computeSafeToSpend } from '../../utils/safeToSpend';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations, motionEasings, motionSprings } from '../../motion/tokens';
import { BentoSkeleton } from './BentoSkeleton';

interface Props {
  selectedMonth: string;
  isLoading?: boolean;
}

export const BentoSafeToSpend: React.FC<Props> = ({ selectedMonth, isLoading }) => {
  const { initialBalance = null, transactions = [], subscriptions = [], language, setActiveScreen } = useAppStore();
  const t = translations[language].dashboard;
  const reduced = useMotionPrefs();

  const summary = useMemo(
    () => selectDashboardFinancials(initialBalance, transactions, selectedMonth),
    [initialBalance, transactions, selectedMonth]
  );

  const safeData = useMemo(() => {
    const bills = subscriptions.map((s) => ({
      amount: s.amount,
      nextDueDate: s.nextDueDate ?? calculateNextDueDate(s),
      isPaid: Boolean(s.paidMonths?.includes(selectedMonth)),
    }));
    return computeSafeToSpend({ balance: summary.balance, bills });
  }, [summary.balance, subscriptions, selectedMonth]);

  if (isLoading) {
    return <BentoSkeleton contentHeight={64} rows={1} />;
  }

  const hasData = summary.balance > 0;
  const percent =
    safeData.dailySafe !== null
      ? Math.min(100, Math.round((safeData.safeBalance / Math.max(1, summary.balance)) * 100))
      : 0;

  const r = 24;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - percent / 100);

  return (
    <motion.section
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={reduced ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: motionDurations.base, ease: motionEasings.easeOut, delay: 0.04 }}
      className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 min-w-0"
      aria-label={t.safeToSpend}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <ShieldCheck className="h-4 w-4 text-muted shrink-0" aria-hidden="true" />
        <h2 className="text-[13px] font-semibold text-muted truncate">
          {t.safeToSpend}
        </h2>
      </div>

      {hasData ? (
        <div className="flex items-center gap-4 min-w-0">
          {/* Arc */}
          <div className="relative shrink-0" aria-hidden="true">
            <svg width="64" height="64" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={r}
                fill="none"
                strokeWidth="5"
                className="stroke-surface-raised dark:stroke-white/[0.08]"
              />
              <motion.circle
                cx="32"
                cy="32"
                r={r}
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                className="stroke-positive"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={reduced ? { duration: 0 } : { ...motionSprings.gentle, duration: motionDurations.slow }}
                style={{ transformOrigin: '32px 32px', transform: 'rotate(-90deg)' }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold tabular-nums text-content">
              {percent}%
            </span>
          </div>

          {/* Values */}
          <div className="min-w-0 flex-1">
            {safeData.dailySafe !== null ? (
              <>
                <Money
                  amount={safeData.dailySafe}
                  className="text-lg sm:text-xl font-bold tabular-nums text-content block truncate"
                />
                <p className="text-[11px] text-muted mt-0.5 truncate">
                  {t.perDay} · {safeData.daysLeft} {t.daysLeft}
                </p>
                <p className="text-[10px] text-muted mt-1 truncate">
                  {t.remainingAfterBills}:{' '}
                  <Money amount={safeData.safeBalance} className="font-semibold text-content text-[10px]" />
                </p>
              </>
            ) : (
              <p className="text-xs text-muted">
                {t.remainingAfterBills}: <Money amount={0} className="font-semibold text-content" />
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-4 px-4 rounded-xl border border-dashed border-border-subtle dark:border-white/[0.08]">
          <ShieldCheck className="h-5 w-5 text-muted" aria-hidden="true" />
          <p className="text-[11px] text-muted text-center">
            {t.emptyDescription}
          </p>
          <button
            type="button"
            onClick={() => setActiveScreen('settings')}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-content px-3.5 py-1 text-[11px] font-semibold text-surface transition-opacity hover:opacity-85 cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{t.addInitialBalance}</span>
          </button>
        </div>
      )}
    </motion.section>
  );
};
