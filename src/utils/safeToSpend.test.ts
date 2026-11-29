import { describe, it, expect } from 'vitest';
import { computeSafeToSpend } from './safeToSpend';

const NOW = new Date('2026-11-15T10:00:00Z'); // mid-month, Nov 2026
// Nov has 30 days; today is 15th → daysLeft = 30 - 15 + 1 = 16

describe('computeSafeToSpend', () => {
  it('returns null dailySafe when balance is zero', () => {
    const result = computeSafeToSpend({ balance: 0, bills: [], now: NOW });
    expect(result.dailySafe).toBeNull();
    expect(result.safeBalance).toBe(0);
  });

  it('returns null dailySafe when balance is negative', () => {
    const result = computeSafeToSpend({ balance: -100, bills: [], now: NOW });
    expect(result.dailySafe).toBeNull();
  });

  it('computes correct daysLeft mid-month', () => {
    const result = computeSafeToSpend({ balance: 3200, bills: [], now: NOW });
    expect(result.daysLeft).toBe(16);
  });

  it('computes correct daysLeft on the last day of month', () => {
    const lastDay = new Date('2026-11-30T12:00:00Z');
    const result = computeSafeToSpend({ balance: 1000, bills: [], now: lastDay });
    expect(result.daysLeft).toBe(1);
  });

  it('reserves unpaid bills due in the rest of the month', () => {
    const result = computeSafeToSpend({
      balance: 3200,
      bills: [
        { amount: 500, nextDueDate: '2026-11-20', isPaid: false },
        { amount: 200, nextDueDate: '2026-11-30', isPaid: false },
      ],
      now: NOW,
    });
    expect(result.reservedForBills).toBe(700);
    expect(result.safeBalance).toBe(2500);
    expect(result.dailySafe).toBe(Math.round((2500 / 16) * 100) / 100);
  });

  it('ignores paid bills', () => {
    const result = computeSafeToSpend({
      balance: 3200,
      bills: [{ amount: 500, nextDueDate: '2026-11-20', isPaid: true }],
      now: NOW,
    });
    expect(result.reservedForBills).toBe(0);
    expect(result.safeBalance).toBe(3200);
  });

  it('ignores bills with no nextDueDate', () => {
    const result = computeSafeToSpend({
      balance: 3200,
      bills: [{ amount: 500, nextDueDate: null, isPaid: false }],
      now: NOW,
    });
    expect(result.reservedForBills).toBe(0);
  });

  it('ignores bills from past months', () => {
    const result = computeSafeToSpend({
      balance: 3200,
      bills: [{ amount: 500, nextDueDate: '2026-10-20', isPaid: false }],
      now: NOW,
    });
    expect(result.reservedForBills).toBe(0);
  });

  it('ignores bills due next month', () => {
    const result = computeSafeToSpend({
      balance: 3200,
      bills: [{ amount: 500, nextDueDate: '2026-12-01', isPaid: false }],
      now: NOW,
    });
    expect(result.reservedForBills).toBe(0);
  });

  it('returns null dailySafe when bills exceed balance', () => {
    const result = computeSafeToSpend({
      balance: 300,
      bills: [{ amount: 500, nextDueDate: '2026-11-20', isPaid: false }],
      now: NOW,
    });
    expect(result.dailySafe).toBeNull();
    expect(result.safeBalance).toBe(0);
  });

  it('uses today as default "now"', () => {
    const result = computeSafeToSpend({ balance: 1000, bills: [] });
    expect(typeof result.daysLeft).toBe('number');
    expect(result.daysLeft).toBeGreaterThanOrEqual(1);
  });

  it('handles no bills gracefully', () => {
    const result = computeSafeToSpend({ balance: 1600, bills: [], now: NOW });
    expect(result.dailySafe).toBe(100); // 1600 / 16
  });
});
