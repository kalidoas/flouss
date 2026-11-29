/**
 * AnalyticsPage — Full analytics/reports page.
 * Owned by this agent (pages/Analytics*).
 *
 * Sections:
 * 1. Flat stat cards (income, expenses, net, savings rate)
 * 2. 6-Month cashflow area chart
 * 3. Category donut (drill-down)
 * 4. Weekday bar chart
 * 5. Smart Insights banner
 *
 * Each chart has an empty state.
 * Month picker at the top.
 */
import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  BarChart2,
  PieChart,
  Calendar,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Money } from '../components/common/Money';
import { translations } from '../i18n/translations';
import { selectMonthlyFinancialKpis } from '../utils/dashboardKpis';
import { GlassMonthPicker } from '../components/common/GlassMonthPicker';
import { getCurrentMonthStr } from '../utils/formatters';
import { AreaCashflowChart } from '../components/charts/AreaCashflowChart';
import { DonutCategoryChart } from '../components/charts/DonutCategoryChart';
import { WeekdayBarChart } from '../components/charts/WeekdayBarChart';
import { SmartInsightsBanner } from '../components/charts/SmartInsightsBanner';
import { useMotionPrefs } from '../motion/useMotionPrefs';
import { motionDurations, motionEasings } from '../motion/tokens';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  delay?: number;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, trend, delay = 0 }) => {
  const reduced = useMotionPrefs();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={reduced ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: motionDurations.base, ease: motionEasings.easeOut, delay }}
      className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-4 min-w-0"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-muted">{icon}</span>
        {trend && trend !== 'neutral' && (
          <span className={trend === 'up' ? 'text-positive' : 'text-negative'}>
            {trend === 'up' ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" />
            )}
          </span>
        )}
      </div>
      <div className="mt-1">{value}</div>
      <p className="text-[10px] text-muted mt-0.5 truncate">{label}</p>
    </motion.div>
  );
};

export const AnalyticsPage: React.FC = () => {
  const { initialBalance = null, transactions = [], language } = useAppStore();
  const t = translations[language];
  const tStats = t.stats;
  const reduced = useMotionPrefs();
  const currentMonth = getCurrentMonthStr();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const monthOptions = useMemo(() => {
    const opts = [];
    const now = new Date();
    const locale = language === 'ar' ? 'ar-MA' : language === 'fr' ? 'fr-FR' : 'en-US';
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
      opts.push({ value: val, label });
    }
    return opts;
  }, [language]);

  const kpis = useMemo(
    () => selectMonthlyFinancialKpis(initialBalance, transactions, selectedMonth),
    [initialBalance, transactions, selectedMonth]
  );

  return (
    <div className="mx-auto w-full max-w-5xl pb-28 sm:pb-32 space-y-6 min-w-0">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-content">
            {tStats.title ?? t.nav.stats}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {tStats.subtitle ?? (tStats as any).smartInsightsSubtitle}
          </p>
        </div>
        <GlassMonthPicker
          value={selectedMonth}
          onChange={setSelectedMonth}
          options={monthOptions}
        />
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label={t.dashboard.incomeThisMonth}
          value={
            <Money
              amount={kpis.income}
              className="text-lg font-bold tabular-nums text-positive"
            />
          }
          icon={<TrendingUp className="h-4 w-4" />}
          trend="up"
          delay={0}
        />
        <StatCard
          label={t.dashboard.expensesThisMonth}
          value={
            <Money
              amount={kpis.expenses}
              className="text-lg font-bold tabular-nums text-negative"
            />
          }
          icon={<TrendingDown className="h-4 w-4" />}
          trend="down"
          delay={0.03}
        />
        <StatCard
          label={t.dashboard.netLabel}
          value={
            <Money
              amount={kpis.net}
              showSign
              className={`text-lg font-bold tabular-nums ${kpis.net >= 0 ? 'text-positive' : 'text-negative'}`}
            />
          }
          icon={<Wallet className="h-4 w-4" />}
          trend={kpis.net >= 0 ? 'up' : 'down'}
          delay={0.06}
        />
        <StatCard
          label={(tStats as any).savingsRate ?? 'Savings Rate'}
          value={
            kpis.savingsRate !== null ? (
              <span className="text-lg font-bold tabular-nums text-content">
                {kpis.savingsRate}%
              </span>
            ) : (
              <span className="text-lg font-bold text-muted">—</span>
            )
          }
          icon={<PiggyBank className="h-4 w-4" />}
          trend={kpis.savingsRate !== null && kpis.savingsRate >= 20 ? 'up' : 'neutral'}
          delay={0.09}
        />
      </div>

      {/* 6-Month Cashflow */}
      <motion.section
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={reduced ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: motionDurations.base, delay: 0.12 }}
        className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 min-w-0"
        aria-labelledby="cashflow-heading"
      >
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-4 w-4 text-muted shrink-0" />
          <h2 id="cashflow-heading" className="text-sm font-semibold text-content">
            {(tStats as any).cashflowTitle ?? '6-Month Cashflow'}
          </h2>
        </div>
        <AreaCashflowChart language={language} />
      </motion.section>

      {/* Category Donut */}
      <motion.section
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={reduced ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: motionDurations.base, delay: 0.15 }}
        className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 min-w-0"
        aria-labelledby="category-heading"
      >
        <div className="flex items-center gap-2 mb-4">
          <PieChart className="h-4 w-4 text-muted shrink-0" />
          <h2 id="category-heading" className="text-sm font-semibold text-content">
            {(tStats as any).spendByCategory ?? t.dashboard.spendingBreakdown}
          </h2>
        </div>
        <DonutCategoryChart selectedMonth={selectedMonth} language={language} />
      </motion.section>

      {/* Weekday Bars */}
      <motion.section
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={reduced ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: motionDurations.base, delay: 0.18 }}
        className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 min-w-0"
        aria-labelledby="weekday-heading"
      >
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 className="h-4 w-4 text-muted shrink-0" />
          <h2 id="weekday-heading" className="text-sm font-semibold text-content">
            {(tStats as any).weekdayTitle ?? 'Spending by Weekday'}
          </h2>
        </div>
        <WeekdayBarChart selectedMonth={selectedMonth} language={language} />
      </motion.section>

      {/* Smart Insights */}
      <SmartInsightsBanner selectedMonth={selectedMonth} language={language} />
    </div>
  );
};
