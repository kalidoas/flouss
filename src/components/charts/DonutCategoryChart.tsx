/**
 * DonutCategoryChart — Donut chart grouping expenses by category.
 * Tap/click a slice to drill into subcategories.
 * Empty state: dashed circle + sentence + CTA.
 */
import React, { useMemo, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Sector } from 'recharts';
import { ChevronLeft } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { Transaction, Category, Language } from '../../types';
import { translations } from '../../i18n/translations';
import { getCategoryName, getSubCategoryName } from '../../utils/i18nHelpers';
import { getCategoryVisualColor } from '../../utils/categoryColor';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations } from '../../motion/tokens';

interface SliceData {
  name: string;
  value: number;
  color: string;
  categoryId: string;
}

interface Props {
  selectedMonth: string;
  language: Language;
}

function buildCategorySlices(
  transactions: Transaction[],
  categories: Category[],
  month: string,
  language: Language
): SliceData[] {
  const expensesInMonth = transactions.filter(
    (t) => t.type === 'expense' && t.date?.startsWith(month)
  );
  const totals = new Map<string, number>();
  for (const t of expensesInMonth) {
    const id = t.categoryId ?? 'uncategorized';
    totals.set(id, (totals.get(id) ?? 0) + (Number(t.amount) || 0));
  }
  return Array.from(totals.entries())
    .filter(([, v]) => v > 0)
    .map(([id, value]) => {
      const cat = categories.find((c) => c.id === id);
      return {
        name: cat ? getCategoryName(cat, language) : id,
        value: Math.round(value * 100) / 100,
        color: cat ? getCategoryVisualColor(cat.color) : '#888',
        categoryId: id,
      };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

function buildSubCategorySlices(
  transactions: Transaction[],
  category: Category,
  month: string,
  language: Language
): SliceData[] {
  const inMonth = transactions.filter(
    (t) =>
      t.type === 'expense' &&
      t.date?.startsWith(month) &&
      t.categoryId === category.id
  );
  const totals = new Map<string, number>();
  for (const t of inMonth) {
    const id = t.subCategoryId ?? '__none__';
    totals.set(id, (totals.get(id) ?? 0) + (Number(t.amount) || 0));
  }
  return Array.from(totals.entries())
    .filter(([, v]) => v > 0)
    .map(([id, value]) => {
      const sub = category.subcategories?.find((s) => s.id === id);
      const name = sub
        ? getSubCategoryName(sub, language)
        : id === '__none__'
        ? (getCategoryName(category, language))
        : id;
      return {
        name,
        value: Math.round(value * 100) / 100,
        color: getCategoryVisualColor(category.color),
        categoryId: id,
      };
    })
    .sort((a, b) => b.value - a.value);
}

export const DonutCategoryChart: React.FC<Props> = ({ selectedMonth, language }) => {
  const { transactions = [], categories = [] } = useAppStore();
  const reduced = useMotionPrefs();
  const t = translations[language] as Record<string, any>;
  const [drillCategoryId, setDrillCategoryId] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const topSlices = useMemo(
    () => buildCategorySlices(transactions, categories, selectedMonth, language),
    [transactions, categories, selectedMonth, language]
  );

  const drilledCategory = drillCategoryId
    ? categories.find((c) => c.id === drillCategoryId) ?? null
    : null;

  const drillSlices = useMemo(() => {
    if (!drilledCategory) return [];
    return buildSubCategorySlices(transactions, drilledCategory, selectedMonth, language);
  }, [drilledCategory, transactions, selectedMonth, language]);

  const slices = drillCategoryId ? drillSlices : topSlices;
  const hasData = slices.length > 0;
  const total = slices.reduce((s, d) => s + d.value, 0);

  const handlePieClick = (data: SliceData) => {
    if (!drillCategoryId && drilledCategory === null) {
      // Check if this category has subcategories
      const cat = categories.find((c) => c.id === data.categoryId);
      if (cat?.subcategories && cat.subcategories.length > 0) {
        setDrillCategoryId(data.categoryId);
        return;
      }
    }
    // No subcategories, toggle back
    setDrillCategoryId(null);
  };

  const tooltipStyle = {
    background: 'var(--surface, #fff)',
    border: '1px solid var(--border, rgba(0,0,0,0.08))',
    borderRadius: '12px',
    fontSize: '11px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    padding: '6px 10px',
  };

  return (
    <div className="min-w-0">
      {/* Drill header */}
      {drillCategoryId && drilledCategory && (
        <button
          type="button"
          onClick={() => setDrillCategoryId(null)}
          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-content transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {getCategoryName(drilledCategory, language)}
        </button>
      )}

      {hasData ? (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          {/* Donut */}
          <div className="relative h-44 w-44 shrink-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={72}
                  dataKey="value"
                  paddingAngle={2}
                  isAnimationActive={!reduced}
                  animationDuration={motionDurations.slow * 1000}
                  onClick={(data) => handlePieClick(data as SliceData)}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(-1)}
                >
                  {slices.map((entry, index) => (
                    <Cell
                      key={entry.categoryId}
                      fill={entry.color}
                      opacity={activeIndex === -1 || activeIndex === index ? 1 : 0.5}
                      style={{ cursor: 'pointer' }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value: number, name: string) => [
                    `${Math.round(value).toLocaleString()} MAD (${Math.round((value / total) * 100)}%)`,
                    name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] text-muted">
                {(t.dashboard as any)?.expensesThisMonth ?? 'Total'}
              </span>
              <span className="text-sm font-bold text-content tabular-nums">
                {Math.round(total).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Legend */}
          <ul className="flex-1 min-w-0 space-y-1.5" role="list">
            {slices.map((s) => (
              <li
                key={s.categoryId}
                className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => handlePieClick(s)}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ background: s.color }}
                />
                <span className="text-[11px] text-content truncate flex-1">{s.name}</span>
                <span className="text-[11px] tabular-nums text-muted shrink-0">
                  {Math.round((s.value / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-44 rounded-xl border border-dashed border-border-subtle dark:border-white/[0.08] gap-2.5 px-4">
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" className="text-muted opacity-50">
            <circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" strokeWidth="5" strokeDasharray="6 5" />
          </svg>
          <p className="text-[11px] text-muted text-center">
            {t.analytics?.categoryEmpty ?? t.dashboard?.noExpensesThisMonth ?? 'No expenses to display this month.'}
          </p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('flouss:quick-add', { detail: { type: 'expense' } }))}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-content px-3.5 py-1 text-[11px] font-semibold text-surface transition-opacity hover:opacity-85 cursor-pointer"
          >
            <span>{t.common?.addExpense ?? 'Add expense'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
