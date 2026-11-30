/**
 * BentoMonthlyPulse — Sparkline income vs expenses for the current month.
 * Widget #1 in the dashboard bento grid.
 */
import React, { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { TrendingDown, TrendingUp, PlusCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAppStore } from '../../store/useAppStore';
import { Money } from '../common/Money';
import { translations } from '../../i18n/translations';
import { selectFinancialSummary } from '../../utils/calculations';
import { isTransactionInMonth } from '../../utils/formatters';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations, motionEasings } from '../../motion/tokens';
import { BentoSkeleton } from './BentoSkeleton';

interface Props {
  selectedMonth: string;
  isLoading?: boolean;
}

interface DayPoint {
  day: number;
  income: number;
  expenses: number;
}

function buildDailyPulse(
  transactions: ReturnType<typeof useAppStore.getState>['transactions'],
  month: string
): DayPoint[] {
  const txInMonth = (transactions ?? []).filter((t) =>
    isTransactionInMonth(t?.date, month)
  );
  const [yStr, mStr] = month.split('-');
  const days = new Date(Number(yStr), Number(mStr), 0).getDate() || 30;
  const result: DayPoint[] = Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    income: 0,
    expenses: 0,
  }));
  for (const t of txInMonth) {
    const d = new Date(t.date);
    const dayIdx = d.getDate() - 1;
    if (dayIdx < 0 || dayIdx >= days) continue;
    if (t.type === 'income') result[dayIdx].income += Number(t.amount) || 0;
    if (t.type === 'expense') result[dayIdx].expenses += Number(t.amount) || 0;
  }
  for (let i = 1; i < result.length; i++) {
    result[i].income += result[i - 1].income;
    result[i].expenses += result[i - 1].expenses;
  }
  return result;
}

export const BentoMonthlyPulse: React.FC<Props> = ({ selectedMonth, isLoading }) => {
  const { transactions = [], language } = useAppStore();
  const t = translations[language].dashboard;
  const tCommon = translations[language].common;
  const reduced = useMotionPrefs();

  const summary = useMemo(
    () => selectFinancialSummary(transactions, { month: selectedMonth }),
    [transactions, selectedMonth]
  );

  const chartData = useMemo(
    () => buildDailyPulse(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const hasData = summary.income > 0 || summary.expenses > 0;
  const pulseTitle = (t as Record<string, string>).monthlyPulse ?? t.chartBalanceTrend;
  const emptyText = (t as Record<string, string>).monthlyPulseEmpty ?? t.noExpensesThisMonth;

  if (isLoading) {
    return <BentoSkeleton contentHeight={96} />;
  }

  return (
    <motion.section
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={reduced ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: motionDurations.base, ease: motionEasings.easeOut }}
      className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 min-w-0"
      aria-label={pulseTitle}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3 min-w-0">
        <h2 className="text-[13px] font-semibold text-muted truncate">
          {pulseTitle}
        </h2>
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums shrink-0 ${
            summary.net >= 0 ? 'text-positive' : 'text-negative'
          }`}
        >
          {summary.net >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          <Money amount={Math.abs(summary.net)} className="text-inherit" />
        </span>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="min-w-0">
          <p className="text-[10px] text-muted truncate">{t.incomeThisMonth}</p>
          <Money amount={summary.income} className="text-sm font-bold text-positive tabular-nums" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] text-muted truncate">{t.expensesThisMonth}</p>
          <Money amount={summary.expenses} className="text-sm font-bold text-negative tabular-nums" />
        </div>
      </div>

      {/* Chart or Empty State */}
      {hasData ? (
        <div className="h-20 -mx-1" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 2, right: 2, bottom: 0, left: 2 }}>
              <defs>
                <linearGradient id="pulseIncome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--positive)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--positive)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="pulseExpenses" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--negative)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--negative)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" hide />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '10px',
                  fontSize: '11px',
                  padding: '6px 10px',
                }}
                formatter={(value: number) => [`${Math.round(value)} MAD`]}
                labelFormatter={(l) => `${l}`}
              />
              <Area
                type="monotone"
                dataKey="income"
                stroke="var(--positive)"
                strokeWidth={1.75}
                fill="url(#pulseIncome)"
                dot={false}
                isAnimationActive={!reduced}
                animationDuration={motionDurations.slow * 1000}
              />
              <Area
                type="monotone"
                dataKey="expenses"
                stroke="var(--negative)"
                strokeWidth={1.75}
                fill="url(#pulseExpenses)"
                dot={false}
                isAnimationActive={!reduced}
                animationDuration={motionDurations.slow * 1000}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-subtle dark:border-white/[0.08] py-4 px-4">
          <TrendingUp className="h-5 w-5 text-muted" aria-hidden="true" />
          <p className="text-[11px] text-muted text-center">{emptyText}</p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('flouss:quick-add', { detail: { type: 'expense' } }))}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-content px-3.5 py-1 text-[11px] font-semibold text-surface transition-opacity hover:opacity-85 cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{tCommon.addExpense}</span>
          </button>
        </div>
      )}
    </motion.section>
  );
};
