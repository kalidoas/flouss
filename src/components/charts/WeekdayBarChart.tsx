/**
 * WeekdayBarChart — Bar chart showing expense totals by day of the week.
 * Rounded bars, colored by intensity.
 * Empty state: dashed baseline + sentence + CTA.
 */
import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { PlusCircle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { translations } from '../../i18n/translations';
import { Language } from '../../types';
import { isTransactionInMonth } from '../../utils/formatters';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations } from '../../motion/tokens';

const DAY_KEYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_KEYS_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const DAY_KEYS_AR = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

function getDayLabels(language: Language): string[] {
  if (language === 'ar') return DAY_KEYS_AR;
  if (language === 'fr') return DAY_KEYS_FR;
  return DAY_KEYS_EN;
}

interface DayBar {
  day: string;
  amount: number;
  opacity: number;
}

interface Props {
  selectedMonth: string;
  language: Language;
}

const RoundedBar = (props: any) => {
  const { x, y, width, height, fill, fillOpacity } = props;
  if (!height || height <= 0) return null;
  const radius = Math.min(5, width / 2, height / 2);
  return (
    <path
      d={`
        M ${x + radius},${y}
        h ${width - 2 * radius}
        a ${radius},${radius} 0 0 1 ${radius},${radius}
        v ${height - radius}
        h ${-width}
        v ${-(height - radius)}
        a ${radius},${radius} 0 0 1 ${radius},${-radius}
        z
      `}
      fill={fill}
      fillOpacity={fillOpacity}
    />
  );
};

export const WeekdayBarChart: React.FC<Props> = ({ selectedMonth, language }) => {
  const { transactions = [] } = useAppStore();
  const reduced = useMotionPrefs();
  const t = translations[language] as Record<string, any>;
  const dayLabels = getDayLabels(language);

  const data: DayBar[] = useMemo(() => {
    const totals = new Array(7).fill(0);
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      if (!isTransactionInMonth(tx.date, selectedMonth)) continue;
      const d = new Date(tx.date);
      const dow = d.getDay();
      totals[dow] += Number(tx.amount) || 0;
    }
    const max = Math.max(...totals, 1);
    return totals.map((amount, i) => {
      const intensity = amount / max;
      return {
        day: dayLabels[i],
        amount: Math.round(amount * 100) / 100,
        opacity: Math.max(0.25, Math.min(1, 0.25 + intensity * 0.75)),
      };
    });
  }, [transactions, selectedMonth, dayLabels]);

  const hasData = data.some((d) => d.amount > 0);

  const tooltipStyle = {
    background: 'var(--surface, #fff)',
    border: '1px solid var(--border, rgba(0,0,0,0.08))',
    borderRadius: '10px',
    fontSize: '11px',
    padding: '6px 10px',
  };

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center h-36 rounded-xl border border-dashed border-border-subtle dark:border-white/[0.08] gap-2.5 px-4">
        <svg width="200" height="36" viewBox="0 0 200 36" aria-hidden="true" className="text-muted opacity-50">
          <line x1="0" y1="32" x2="200" y2="32" stroke="currentColor" strokeDasharray="4 4" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect
              key={i}
              x={i * 28 + 4}
              y={22}
              width={18}
              height={10}
              rx={3}
              fill="currentColor"
              fillOpacity={0.25}
            />
          ))}
        </svg>
        <p className="text-[11px] text-muted text-center">
          {t.analytics?.weekdayEmpty ?? t.dashboard?.noExpensesThisMonth ?? 'No expenses this month.'}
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
    <div className="h-36 w-full" aria-label={t.analytics?.weekdayTitle ?? t.stats?.title ?? 'Spending by weekday'}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fill: 'currentColor' }}
            className="text-muted"
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: 'var(--surface-2)', opacity: 0.5 }}
            formatter={(value: number) => [`${Math.round(value).toLocaleString()} MAD`]}
          />
          <Bar
            dataKey="amount"
            radius={[5, 5, 0, 0]}
            shape={<RoundedBar />}
            isAnimationActive={!reduced}
            animationDuration={motionDurations.slow * 1000}
          >
            {data.map((entry, index) => (
              <Cell key={index} fill="var(--negative)" fillOpacity={entry.opacity} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
