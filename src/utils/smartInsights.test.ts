import { describe, it, expect } from 'vitest';
import { computeSmartInsights } from './smartInsights';
import type { SmartInsightsInput } from './smartInsights';

const BASE: SmartInsightsInput = {
  transactions: [],
  subscriptions: [],
  categories: [],
  debts: [],
  balance: 5000,
  month: '2026-11',
  prevMonth: '2026-10',
};

function makeTx(opts: { type: string; amount: number; date: string; categoryId?: string }) {
  return {
    id: Math.random().toString(36).slice(2),
    type: opts.type as 'expense' | 'income',
    amount: opts.amount,
    date: opts.date,
    categoryId: opts.categoryId,
    createdAt: opts.date,
  };
}

describe('computeSmartInsights', () => {
  it('returns empty array with no data', () => {
    expect(computeSmartInsights(BASE)).toEqual([]);
  });

  it('detects overspending vs previous month', () => {
    const input: SmartInsightsInput = {
      ...BASE,
      categories: [{ id: 'cat1', name: 'Food', icon: '🍔', color: '#f00', isGoal: false, isArchived: false, createdAt: '' }],
      transactions: [
        makeTx({ type: 'expense', amount: 500, date: '2026-10-10', categoryId: 'cat1' }),
        makeTx({ type: 'expense', amount: 800, date: '2026-11-10', categoryId: 'cat1' }),
      ],
    };
    const results = computeSmartInsights(input);
    expect(results.some((r) => r.key === 'spendingUpCategory')).toBe(true);
    const insight = results.find((r) => r.key === 'spendingUpCategory')!;
    expect(insight.sentiment).toBe('warning');
    expect(insight.params?.category).toBe('Food');
  });

  it('detects overdue debts', () => {
    const input: SmartInsightsInput = {
      ...BASE,
      debts: [
        {
          id: 'd1',
          personName: 'Alice',
          type: 'lend',
          totalAmount: 1000,
          paidAmount: 0,
          dueDate: '2026-01-01', // past
          isSettled: false,
          createdAt: '',
        },
      ],
    };
    const results = computeSmartInsights(input);
    expect(results.some((r) => r.key === 'overdueDebts')).toBe(true);
  });

  it('settled debts are ignored', () => {
    const input: SmartInsightsInput = {
      ...BASE,
      debts: [
        {
          id: 'd1',
          personName: 'Bob',
          type: 'borrow',
          totalAmount: 500,
          paidAmount: 500,
          dueDate: '2026-01-01',
          isSettled: true,
          createdAt: '',
        },
      ],
    };
    const results = computeSmartInsights(input);
    expect(results.some((r) => r.key === 'overdueDebts')).toBe(false);
  });

  it('reports good savings rate when >= 20%', () => {
    const input: SmartInsightsInput = {
      ...BASE,
      transactions: [
        makeTx({ type: 'income', amount: 10000, date: '2026-11-01' }),
        makeTx({ type: 'expense', amount: 7000, date: '2026-11-05' }),
      ],
    };
    const results = computeSmartInsights(input);
    expect(results.some((r) => r.key === 'goodSavingsRate')).toBe(true);
    const insight = results.find((r) => r.key === 'goodSavingsRate')!;
    expect(Number(insight.params?.percent)).toBe(30);
  });

  it('capped at 4 insights maximum', () => {
    // Build many triggering conditions
    const input: SmartInsightsInput = {
      ...BASE,
      categories: [
        { id: 'c1', name: 'Transport', icon: '🚗', color: '#00f', isGoal: false, isArchived: false, createdAt: '', monthlyBudget: 100 },
        { id: 'c2', name: 'Food', icon: '🍔', color: '#f00', isGoal: false, isArchived: false, createdAt: '' },
      ],
      debts: [
        { id: 'd1', personName: 'A', type: 'lend', totalAmount: 100, paidAmount: 0, dueDate: '2025-01-01', isSettled: false, createdAt: '' },
        { id: 'd2', personName: 'B', type: 'lend', totalAmount: 100, paidAmount: 0, dueDate: '2025-01-01', isSettled: false, createdAt: '' },
      ],
      subscriptions: [
        { id: 's1', name: 'Netflix', amount: 100, billingDay: 1, category: 'sub', paidMonths: [], createdAt: '', nextDueDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10) },
      ],
      transactions: [
        makeTx({ type: 'expense', amount: 500, date: '2026-10-10', categoryId: 'c2' }),
        makeTx({ type: 'expense', amount: 900, date: '2026-11-10', categoryId: 'c2' }),
        makeTx({ type: 'income', amount: 10000, date: '2026-11-01' }),
        makeTx({ type: 'expense', amount: 2000, date: '2026-11-05' }),
      ],
    };
    const results = computeSmartInsights(input);
    expect(results.length).toBeLessThanOrEqual(4);
  });
});
