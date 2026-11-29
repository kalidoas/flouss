/**
 * Safe-to-Spend utility
 * Pure function: given balance, subscriptions, and an optional "now" date,
 * returns the amount safely available to spend per day for the rest of the month.
 *
 * Formula:
 *   safe = max(0, balance - sumOf(unpaid bills due before month-end))
 *   dailySafe = safe / daysLeft
 *
 * Returns null for dailySafe when balance <= 0 or daysLeft < 1.
 */

export interface SafeToSpendInput {
  balance: number;
  /** Each bill: amount in MAD, optional nextDueDate (YYYY-MM-DD), optional paid flag */
  bills: Array<{
    amount: number;
    nextDueDate?: string | null;
    isPaid?: boolean;
  }>;
  now?: Date;
}

export interface SafeToSpendResult {
  /** Available balance after reserving upcoming bills. Never negative. */
  safeBalance: number;
  /** Amount per day for the rest of the month. null when unavailable. */
  dailySafe: number | null;
  /** Number of calendar days remaining (including today). Min 1. */
  daysLeft: number;
  /** Sum of unpaid bills due on or before the last day of the month. */
  reservedForBills: number;
}

/**
 * Compute safe-to-spend metrics.
 * Side-effect-free, deterministic given the same inputs.
 */
export function computeSafeToSpend(input: SafeToSpendInput): SafeToSpendResult {
  const now = input.now ?? new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-based
  const today = now.getDate();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - today + 1);

  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;
  const todayStr = `${monthStr}-${String(today).padStart(2, '0')}`;
  const lastDayStr = `${monthStr}-${String(daysInMonth).padStart(2, '0')}`;

  // Sum bills due in the remainder of this month that are not yet paid
  let reservedForBills = 0;
  for (const bill of input.bills) {
    if (bill.isPaid) continue;
    if (!bill.nextDueDate) continue;
    // Bill due today through end of month
    if (bill.nextDueDate >= todayStr && bill.nextDueDate <= lastDayStr) {
      reservedForBills += Math.max(0, Number(bill.amount) || 0);
    }
  }

  const safeBalance = Math.max(0, input.balance - reservedForBills);

  if (input.balance <= 0) {
    return { safeBalance: 0, dailySafe: null, daysLeft, reservedForBills };
  }

  if (safeBalance <= 0) {
    return { safeBalance: 0, dailySafe: null, daysLeft, reservedForBills };
  }

  const dailySafe = Math.round((safeBalance / daysLeft) * 100) / 100;
  return { safeBalance, dailySafe, daysLeft, reservedForBills };
}
