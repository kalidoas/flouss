/**
 * AreaCashflowChart — 6-month gradient area chart showing income vs expenses.
 * Features: hover crosshair tooltip, animated draw-in, empty state (dashed baseline + sentence + CTA).
 */
import React, { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { PlusCircle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { selectFinancialSummary } from '../../utils/calculations';
import { translations } from '../../i18n/translations';
import { Language } from '../../types';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations } from '../../motion/tokens';

interface MonthSummary {
  monthLabel: string;
  income: number;
  expenses: number;
  net: number;
}

function getLast6Months(): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}

function getMonthLabel(monthStr: string, language: Language): string {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  const locale = language === 'ar' ? 'ar-MA' : language === 'fr' ? 'fr-FR' : 'en-US';
  return d.toLocaleDateString(locale, { month: 'short' });
}

interface Props {
  language: Language;
}

export const AreaCashflowChart: React.FC<Props> = ({ language }) => {
  const { transactions = [] } = useAppStore();
  const reduced = useMotionPrefs();
  const t = translations[language] as Record<string, any>;

  const data: MonthSummary[] = useMemo(() => {
    const months = getLast6Months();
    return months.map((month) => {
      const summary = selectFinancialSummary(transactions, { month });
      return {
        monthLabel: getMonthLabel(month, language),
        income: summary.income,
        expenses: summary.expenses,
        net: summary.net,
      };
    });
  }, [transactions, language]);

  const hasData = data.some((d) => d.income > 0 || d.expenses > 0);

  const tooltipStyle = {
    background: 'var(--surface, #fff)',
    border: '1px solid var(--border, rgba(0,0,0,0.08))',
    borderRadius: '12px',
    fontSize: '12px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    padding: '8px 12px',
  };

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center h-48 rounded-xl border border-dashed border-border-subtle dark:border-white/[0.08] gap-3 px-4">
        <svg width="220" height="44" viewBox="0 0 220 44" aria-hidden="true" className="text-muted opacity-50">
          <line x1="0" y1="36" x2="220" y2="36" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M 8 32 Q 55 18, 110 26 T 212 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
        </svg>
        <p className="text-muted text-xs text-center">
          {t.analytics?.cashflowEmpty ?? t.dashboard?.noExpensesThisMonth ?? 'No data for the past 6 months yet.'}
        </p>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('flouss:quick-add', { detail: { type: 'expense' } }))}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-content px-3.5 py-1 text-[11px] font-semibold text-surface transition-opacity hover:opacity-85 cursor-pointer"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>{t.common?.addExpense ?? 'Add expense'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="h-48 w-full" aria-label={t.analytics?.cashflowTitle ?? t.stats?.title ?? '6-Month Cashflow'}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="areaIncome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--positive)" stopOpacity={0.28} />
              <stop offset="95%" stopColor="var(--positive)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="areaExpenses" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--negative)" stopOpacity={0.22} />
              <stop offset="95%" stopColor="var(--negative)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.6} />
          <XAxis
            dataKey="monthLabel"
            tick={{ fontSize: 11, fill: 'currentColor' }}
            className="text-muted"
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: 'currentColor' }}
            className="text-muted"
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${Math.round(v / 1000)}k`}
            width={36}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1, strokeDasharray: '3 3' }}
            formatter={(value: number, name: string) => [
              `${Math.round(value).toLocaleString()} MAD`,
              name === 'income' ? (t.dashboard?.incomeThisMonth ?? 'Income') : (t.dashboard?.expensesThisMonth ?? 'Expenses'),
            ]}
          />
          <ReferenceLine y={0} stroke="var(--border)" strokeDasharray="2 2" />
          <Area
            type="monotone"
            dataKey="income"
            stroke="var(--positive)"
            strokeWidth={2}
            fill="url(#areaIncome)"
            dot={false}
            activeDot={{ r: 4, fill: 'var(--positive)' }}
            isAnimationActive={!reduced}
            animationDuration={motionDurations.slow * 1000}
          />
          <Area
            type="monotone"
            dataKey="expenses"
            stroke="var(--negative)"
            strokeWidth={2}
            fill="url(#areaExpenses)"
            dot={false}
            activeDot={{ r: 4, fill: 'var(--negative)' }}
            isAnimationActive={!reduced}
            animationDuration={motionDurations.slow * 1000}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
