/**
 * Smart Insights utility
 * Pure function: given financial data, returns an array of insight objects
 * (message key + params) for display in the UI.
 *
 * Rules are deterministic and testable — no AI, no randomness.
 * Message keys must exist in the translation dictionaries (see tokens needed report).
 */

import { Transaction, SubscriptionItem, Category, DebtItem } from '../types';
import { isTransactionInMonth } from './formatters';

export interface InsightMessage {
  /** Translation key path under translations[lang].insights.* */
  key: string;
  /** Named params for interpolation e.g. { amount: '450', percent: '32' } */
  params?: Record<string, string>;
  /** Sentiment drives icon/color in the UI */
  sentiment: 'positive' | 'warning' | 'info' | 'negative';
}

export interface SmartInsightsInput {
  transactions: Transaction[];
  subscriptions: SubscriptionItem[];
  categories: Category[];
  debts: DebtItem[];
  balance: number;
  /** Current month as YYYY-MM */
  month: string;
  /** Previous month as YYYY-MM, used for trend comparisons */
  prevMonth?: string;
}

/**
 * Compute up to 4 actionable insight messages.
 * Returns an empty array when there is insufficient data.
 * Side-effect-free — safe to call in render.
 */
export function computeSmartInsights(input: SmartInsightsInput): InsightMessage[] {
  const { transactions, subscriptions, categories, debts, balance, month } = input;
  const prevMonth = input.prevMonth ?? getPrevMonth(month);
  const insights: InsightMessage[] = [];

  // 1. Overspending on a category vs last month
  const curExpenses = transactions.filter(
    (t) => t.type === 'expense' && isTransactionInMonth(t.date, month)
  );
  const prevExpenses = transactions.filter(
    (t) => t.type === 'expense' && isTransactionInMonth(t.date, prevMonth)
  );

  const curByCategory = groupByCategory(curExpenses);
  const prevByCategory = groupByCategory(prevExpenses);

  for (const [catId, curAmount] of curByCategory) {
    const prevAmount = prevByCategory.get(catId) ?? 0;
    if (prevAmount > 0 && curAmount > prevAmount * 1.3) {
      const cat = categories.find((c) => c.id === catId);
      const pct = Math.round(((curAmount - prevAmount) / prevAmount) * 100);
      insights.push({
        key: 'spendingUpCategory',
        params: {
          category: cat?.name ?? catId,
          percent: String(pct),
        },
        sentiment: 'warning',
      });
      break; // only the top overspend
    }
  }

  // 2. Budget pace warning (> 80% of monthly budget used before month mid-point)
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const dayOfMonth = today.getDate();
  const monthProgress = dayOfMonth / daysInMonth;

  if (monthProgress < 0.5 && insights.length < 4) {
    for (const cat of categories) {
      if (!cat.monthlyBudget || cat.monthlyBudget <= 0) continue;
      const spent = curByCategory.get(cat.id) ?? 0;
      const pct = Math.round((spent / cat.monthlyBudget) * 100);
      if (pct > 80) {
        insights.push({
          key: 'budgetPaceWarning',
          params: {
            category: cat.name,
            percent: String(pct),
          },
          sentiment: 'negative',
        });
        break;
      }
    }
  }

  // 3. Overdue debts
  if (insights.length < 4) {
    const todayStr = today.toISOString().slice(0, 10);
    const overdueDebts = debts.filter(
      (d) => !d.isSettled && d.dueDate && d.dueDate < todayStr
    );
    if (overdueDebts.length > 0) {
      insights.push({
        key: 'overdueDebts',
        params: { count: String(overdueDebts.length) },
        sentiment: 'negative',
      });
    }
  }

  // 4. Positive: savings rate >= 20%
  if (insights.length < 4) {
    const curIncome = transactions
      .filter((t) => t.type === 'income' && isTransactionInMonth(t.date, month))
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const curExpenseTotal = curExpenses.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    if (curIncome > 0) {
      const savingsRate = Math.round(((curIncome - curExpenseTotal) / curIncome) * 100);
      if (savingsRate >= 20) {
        insights.push({
          key: 'goodSavingsRate',
          params: { percent: String(savingsRate) },
          sentiment: 'positive',
        });
      }
    }
  }

  // 5. Upcoming subscription renewals this week
  if (insights.length < 4) {
    const todayStr = today.toISOString().slice(0, 10);
    const weekLater = new Date(today.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
    const upcoming = subscriptions.filter((s) => {
      const due = s.nextDueDate ?? '';
      return due >= todayStr && due <= weekLater;
    });
    if (upcoming.length > 0) {
      const totalDue = upcoming.reduce((s, sub) => s + (Number(sub.amount) || 0), 0);
      insights.push({
        key: 'upcomingRenewals',
        params: {
          count: String(upcoming.length),
          total: String(Math.round(totalDue * 100) / 100),
        },
        sentiment: 'info',
      });
    }
  }

  return insights.slice(0, 4);
}

// --- helpers ---

function groupByCategory(txs: Transaction[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of txs) {
    const id = t.categoryId ?? 'uncategorized';
    map.set(id, (map.get(id) ?? 0) + (Number(t.amount) || 0));
  }
  return map;
}

function getPrevMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}
