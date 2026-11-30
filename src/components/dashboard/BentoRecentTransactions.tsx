/**
 * BentoRecentTransactions — Staggered recent transactions feed.
 * Widget #4 in the dashboard bento grid.
 *
 * Features:
 * - Staggered entrance animation (up to 5 items, 30ms stagger)
 * - Swipe-to-edit / swipe-to-delete on mobile (via SwipeRow)
 * - Empty state: icon + sentence + black pill CTA
 */
import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Receipt, ArrowRight } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { Transaction } from '../../types';
import { Money } from '../common/Money';
import { SwipeRow } from '../common/SwipeRow';
import { translations } from '../../i18n/translations';
import { formatDate, isTransactionInMonth } from '../../utils/formatters';
import { getCategoryName, getIncomeSourceName } from '../../utils/i18nHelpers';
import { getCategoryIcon } from '../../utils/icons';
import { getCategoryVisualColor } from '../../utils/categoryColor';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations } from '../../motion/tokens';
import { BentoSkeleton } from './BentoSkeleton';

const STAGGER_DELAY = 0.03; // 30ms per item

interface Props {
  selectedMonth: string;
  isLoading?: boolean;
  onViewAll?: () => void;
  onEdit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
}

export const BentoRecentTransactions: React.FC<Props> = ({
  selectedMonth,
  isLoading,
  onViewAll,
  onEdit,
  onDelete,
}) => {
  const {
    transactions = [],
    categories = [],
    incomeSources = [],
    language,
    setActiveScreen,
    deleteTransaction,
    showToast,
  } = useAppStore();
  const t = translations[language].dashboard;
  const tCommon = translations[language].common;
  const reduced = useMotionPrefs();

  const recent = useMemo(() => {
    const inMonth = (transactions ?? []).filter(
      (tx) => isTransactionInMonth(tx?.date, selectedMonth) && tx.type !== 'transfer'
    );
    return [...inMonth]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [transactions, selectedMonth]);

  if (isLoading) {
    return <BentoSkeleton contentHeight={120} rows={0} />;
  }

  const handleEdit = (tx: Transaction) => {
    if (onEdit) {
      onEdit(tx);
    } else {
      setActiveScreen('history');
    }
  };

  const handleDelete = (tx: Transaction) => {
    if (onDelete) {
      onDelete(tx);
    } else {
      deleteTransaction(tx.id);
      showToast({ message: tCommon.delete });
    }
  };

  return (
    <motion.section
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={reduced ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: motionDurations.base, delay: 0.1 }}
      className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 min-w-0"
      aria-label={t.recentTransactions}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-[13px] font-semibold text-muted truncate">
          {t.recentTransactions}
        </h2>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-content transition-colors shrink-0 cursor-pointer"
          >
            <span>{t.seeAllTransactions}</span>
            <ArrowRight className="h-3 w-3 rtl:rotate-180" />
          </button>
        )}
      </div>

      {recent.length > 0 ? (
        <ul className="space-y-1.5" role="list">
          <AnimatePresence>
            {recent.map((tx, index) => {
              const cat = categories.find((c) => c.id === tx.categoryId);
              const src = incomeSources.find((s) => s.id === tx.sourceId);
              const label = cat
                ? getCategoryName(cat, language)
                : src
                ? getIncomeSourceName(src, language)
                : t.recentTransactions;
              const IconComp = getCategoryIcon(cat?.icon || src?.icon || 'Wallet');
              const color = getCategoryVisualColor(cat?.id);
              const isExpense = tx.type === 'expense' || tx.type === 'contribution';

              return (
                <motion.li
                  key={tx.id}
                  initial={reduced ? false : { opacity: 0, x: language === 'ar' ? 8 : -8 }}
                  animate={reduced ? undefined : { opacity: 1, x: 0 }}
                  exit={reduced ? undefined : { opacity: 0, x: language === 'ar' ? -8 : 8 }}
                  transition={{ duration: motionDurations.fast, delay: Math.min(index, 5) * STAGGER_DELAY }}
                >
                  <SwipeRow
                    onEdit={() => handleEdit(tx)}
                    onDelete={() => handleDelete(tx)}
                    className="rounded-xl"
                  >
                    <div
                      onClick={() => handleEdit(tx)}
                      className="flex items-center gap-3 rounded-xl bg-surface dark:bg-zinc-950/90 px-2.5 py-2 hover:bg-surface-raised/60 dark:hover:bg-white/[0.06] transition-colors cursor-pointer select-none"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                        style={{ background: `${color}1A`, color }}
                      >
                        <IconComp className="h-4 w-4" strokeWidth={2} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-content truncate">{label}</p>
                        <p className="text-[10px] text-muted truncate">
                          {tx.note ? `${tx.note} · ` : ''}
                          {formatDate(tx.date, language)}
                        </p>
                      </div>

                      <Money
                        amount={tx.amount}
                        showSign={!isExpense}
                        prefix={isExpense ? '−\u00A0' : '+\u00A0'}
                        className={`text-xs font-bold tabular-nums shrink-0 ${
                          isExpense ? 'text-negative' : 'text-positive'
                        }`}
                      />
                    </div>
                  </SwipeRow>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 py-5 px-4 rounded-xl border border-dashed border-border-subtle dark:border-white/[0.08]">
          <Receipt className="h-5 w-5 text-muted" aria-hidden="true" />
          <p className="text-[11px] text-muted text-center">
            {t.noExpensesThisMonth}
          </p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('flouss:quick-add', { detail: { type: 'expense' } }))}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-content px-3.5 py-1 text-[11px] font-semibold text-surface transition-opacity hover:opacity-85 cursor-pointer"
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>{tCommon.addExpense}</span>
          </button>
        </div>
      )}
    </motion.section>
  );
};
