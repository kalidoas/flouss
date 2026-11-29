import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { Money } from '../common/Money';
import { AdjustBalanceModal } from './AdjustBalanceModal';
import { AddContributionModal } from '../transactions/AddContributionModal';
import { BalanceSparkline, buildBalanceSeries } from './BalanceSparkline';
import { selectDashboardFinancials } from '../../utils/calculations';
import { selectDailyBudgetKpi } from '../../utils/dashboardKpis';
import { getCurrentMonthStr, getIntlLocale, isTransactionInMonth } from '../../utils/formatters';
import { getNetPresentation } from '../../utils/dashboard';
import { translations } from '../../i18n/translations';
import { ArrowDownRight, ArrowUpRight, Compass, Eye, EyeOff, Pencil, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react';
import { GrainyHeroBackdrop } from '../backgrounds/GrainyHeroBackdrop';
import { Coin3D } from '../../motion/Coin3D';
import { useMotionPrefs } from '../../motion/useMotionPrefs';

export type DisplayCurrency = 'MAD' | 'EUR' | 'USD';

/** Static display-only conversion rates from MAD. */
export const STATIC_FX_RATES: Record<DisplayCurrency, number> = {
  MAD: 1,
  EUR: 0.092,
  USD: 0.1,
} as const;

const DISPLAY_CURRENCIES: readonly DisplayCurrency[] = ['MAD', 'EUR', 'USD'];

interface Props {
  selectedMonth: string;
  emptyState?: boolean;
}

export const DashboardHero: React.FC<Props> = ({ selectedMonth, emptyState = false }) => {
  const {
    initialBalance = null,
    transactions = [],
    subscriptions = [],
    language,
    isBalanceHidden,
    hideBalance,
    toggleHideBalance,
  } = useAppStore();
  const txList = transactions || [];
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [contributionOpen, setContributionOpen] = useState(false);
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>('MAD');
  const [coinReady, setCoinReady] = useState(false);
  const [tiltPermissionNeeded, setTiltPermissionNeeded] = useState(false);
  const [tiltActive, setTiltActive] = useState(false);

  const balanceCardRef = useRef<HTMLDivElement>(null);
  const hasAnimatedOnce = useRef(false);
  const reducedMotion = useMotionPrefs();

  const t = translations[language].dashboard;
  const tCommon = translations[language].common;
  const tWallet = translations[language].walletCard;
  const currentMonth = getCurrentMonthStr();
  const safeMonth = selectedMonth || currentMonth;
  const today = new Date();
  const isCurrentMonth = safeMonth === currentMonth;
  const isHidden = Boolean(isBalanceHidden ?? hideBalance);

  const summary = useMemo(
    () => selectDashboardFinancials(initialBalance, txList, safeMonth),
    [initialBalance, txList, safeMonth]
  );
  const dailyBudget = useMemo(
    () => selectDailyBudgetKpi(summary.balance, subscriptions),
    [summary.balance, subscriptions]
  );
  const series = useMemo(
    () => buildBalanceSeries(initialBalance, txList, safeMonth, currentMonth, today),
    [initialBalance, txList, safeMonth, currentMonth]
  );
  const openingBalance = series.length ? series[0].balance - series[0].change : 0;
  const delta = summary.balance - openingBalance;
  const deltaPercent = openingBalance !== 0 ? Math.round((delta / Math.abs(openingBalance)) * 100) : 0;
  const deltaPositive = delta >= 0;

  const convertedBalance = summary.balance * STATIC_FX_RATES[displayCurrency];
  const [odometerValue, setOdometerValue] = useState<number>(convertedBalance);

  // Odometer count-up once on first non-zero balance reveal
  useEffect(() => {
    if (reducedMotion || emptyState || !Number.isFinite(convertedBalance) || convertedBalance === 0) {
      setOdometerValue(convertedBalance);
      return;
    }
    if (hasAnimatedOnce.current) {
      setOdometerValue(convertedBalance);
      return;
    }
    hasAnimatedOnce.current = true;
    const duration = 320;
    let raf = 0;
    const startTime = performance.now();
    setOdometerValue(0);
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setOdometerValue(convertedBalance * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setOdometerValue(convertedBalance);
      }
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      setOdometerValue(convertedBalance);
    };
  }, [convertedBalance, reducedMotion, emptyState]);

  // Lazy-mount 3D coin after first paint
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      const timer = setTimeout(() => {
        if (!cancelled) setCoinReady(true);
      }, 60);
      return () => clearTimeout(timer);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, []);

  // DeviceOrientation tilt on mobile (with iOS permission detection)
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE.requestPermission === 'function') {
      setTiltPermissionNeeded(true);
      return;
    }
    setTiltActive(true);
  }, [reducedMotion]);

  useEffect(() => {
    if (!tiltActive || reducedMotion) return;
    const onOrientation = (event: DeviceOrientationEvent) => {
      const card = balanceCardRef.current;
      if (!card || event.beta === null || event.gamma === null) return;
      const tiltX = Math.max(-5, Math.min(5, ((event.beta - 40) / 45) * 5));
      const tiltY = Math.max(-6, Math.min(6, (event.gamma / 45) * 6));
      card.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
      card.style.setProperty('--shine-x', `${50 + tiltY * 5}%`);
      card.style.setProperty('--shine-y', `${50 - tiltX * 5}%`);
    };
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [tiltActive, reducedMotion]);

  const requestTiltPermission = async () => {
    try {
      const DOE = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DOE?.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setTiltActive(true);
          setTiltPermissionNeeded(false);
        }
      }
    } catch {
      setTiltPermissionNeeded(false);
    }
  };

  const selectedTransactions = useMemo(
    () => txList.filter((transaction) => isTransactionInMonth(transaction?.date, safeMonth)),
    [txList, safeMonth]
  );
  const incomeCount = selectedTransactions.filter((transaction) => transaction?.type === 'income').length;
  const expenseCount = selectedTransactions.filter((transaction) => transaction?.type === 'expense').length;
  const netPresentation = getNetPresentation(summary.net);
  const netCaption = t[netPresentation.caption];

  const quickAdd = (type: 'income' | 'expense') =>
    window.dispatchEvent(new CustomEvent('flouss:quick-add', { detail: { type } }));

  useEffect(() => {
    const card = balanceCardRef.current;
    if (!card || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      card.classList.toggle('is-visible', entry.isIntersecting);
    }, { threshold: 0.2 });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  const handleBalancePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const card = balanceCardRef.current;
    if (!card) return;
    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    card.style.setProperty('--tilt-x', `${(0.5 - y) * 5}deg`);
    card.style.setProperty('--tilt-y', `${(x - 0.5) * 7}deg`);
    card.style.setProperty('--shine-x', `${x * 100}%`);
    card.style.setProperty('--shine-y', `${y * 100}%`);
  };

  const resetBalancePointer = () => {
    const card = balanceCardRef.current;
    if (!card) return;
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
    card.style.setProperty('--shine-x', '82%');
    card.style.setProperty('--shine-y', '24%');
  };

  const formattedFxBalance = useMemo(() => {
    if (displayCurrency === 'MAD') return null;
    const safeVal = Math.abs(odometerValue) < 0.005 ? 0 : odometerValue;
    const locale = getIntlLocale(language);
    const numStr = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.abs(safeVal));
    const sign = safeVal < 0 ? '−' : '';
    return `${sign}${numStr}\u00A0${displayCurrency}`;
  }, [displayCurrency, odometerValue, language]);

  return (
    <div className="relative z-0 min-w-0">
      {/* Hero Balance Card */}
      <div
        ref={balanceCardRef}
        data-spotlight="true"
        onPointerMove={handleBalancePointerMove}
        onPointerLeave={resetBalancePointer}
        className="spotlight-card flouss-balance-hero group relative isolate overflow-hidden rounded-[24px] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 sm:p-6 border border-border-subtle dark:border-white/[0.08] shadow-xs min-w-0 min-h-[220px] sm:min-h-[250px]"
      >
        <GrainyHeroBackdrop />
        {coinReady && <Coin3D />}
        <div className="relative z-10 flex flex-col gap-2 min-w-0">
          {/* Header: Title + Privacy Toggle + Tilt/Edit */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <h1 className="text-[13px] sm:text-xs font-semibold text-muted truncate leading-tight">
              {t.totalBalance}
            </h1>
            <div className="flex items-center gap-1 shrink-0">
              {/* Privacy blur toggle */}
              <button
                type="button"
                onClick={toggleHideBalance}
                aria-label={isHidden ? tCommon.showAmounts : tCommon.hideAmounts}
                title={isHidden ? tCommon.showAmounts : tCommon.hideAmounts}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted hover:text-content hover:bg-surface-raised dark:hover:bg-white/[0.08] transition-all active:scale-95 duration-200 cursor-pointer"
              >
                {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>

              {/* iOS DeviceOrientation permission prompt button */}
              {tiltPermissionNeeded && !tiltActive && (
                <button
                  type="button"
                  onClick={requestTiltPermission}
                  aria-label="Enable 3D tilt"
                  title="Enable 3D tilt"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted hover:text-content hover:bg-surface-raised dark:hover:bg-white/[0.08] transition-all active:scale-95 duration-200 cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" />
                </button>
              )}

              {!emptyState && isCurrentMonth && (
                <button
                  type="button"
                  onClick={() => setAdjustOpen(true)}
                  aria-label={tWallet.adjustBalance}
                  title={tWallet.adjustBalance}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted hover:text-content hover:bg-surface-raised dark:hover:bg-white/[0.08] transition-all active:scale-95 duration-200 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Balance Amount (odometer count-up once + privacy blur) */}
          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-1 min-w-0 mt-4 sm:mt-5">
            {displayCurrency === 'MAD' ? (
              <Money
                amount={odometerValue}
                className="max-w-full text-[clamp(1.6rem,9vw,3.625rem)] sm:text-[52px] lg:text-[58px] font-bold leading-none tracking-[-0.055em] tabular-nums text-content min-w-0"
              />
            ) : (
              <span
                dir="ltr"
                style={{ unicodeBidi: 'isolate' }}
                className={`max-w-full text-[clamp(1.6rem,9vw,3.625rem)] sm:text-[52px] lg:text-[58px] font-bold leading-none tracking-[-0.055em] tabular-nums text-content min-w-0 transition-[filter,opacity] duration-200 ${
                  isHidden ? 'privacy-blur select-none pointer-events-none' : ''
                }`}
              >
                {formattedFxBalance}
              </span>
            )}
          </div>

          {/* Delta Chip + Display Currency Switcher */}
          <div className="flex items-center justify-between flex-wrap gap-2 min-w-0 mt-1">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                deltaPositive
                  ? 'border-accent-500/20 bg-accent-500/10 text-positive'
                  : 'border-negative-500/20 bg-negative-500/10 text-negative'
              }`}
            >
              {deltaPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              <span>{delta > 0 ? '+' : ''}{deltaPercent}% {t.deltaThisMonth}</span>
            </span>

            {/* Currency switcher (display only, static rates) */}
            <div
              className="inline-flex items-center rounded-full border border-border-subtle dark:border-white/[0.08] bg-surface-raised/60 dark:bg-white/[0.04] p-0.5"
              role="group"
              aria-label="Currency"
            >
              {DISPLAY_CURRENCIES.map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setDisplayCurrency(cur)}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                    displayCurrency === cur
                      ? 'bg-content text-surface'
                      : 'text-muted hover:text-content'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>

          {!emptyState && dailyBudget.dailyBudget !== null && (
            <p className="flex min-w-0 flex-wrap items-baseline gap-x-1 text-xs font-medium text-muted">
              <Money amount={dailyBudget.remainingAfterBills} className="font-semibold text-content" />
              <span>{t.remainingAfterBills}</span>
              <span aria-hidden="true">· ~</span>
              <Money amount={dailyBudget.dailyBudget} className="font-semibold text-content" />
              <span>{t.perDay}</span>
            </p>
          )}
        </div>
      </div>

      {!emptyState && <>
      {/* Quick Actions (compact) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5 pt-3 w-full min-w-0">
        <button
          type="button"
          onClick={() => quickAdd('income')}
          className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-border-strong bg-surface/70 hover:bg-surface-raised px-2 py-2 text-[11px] sm:text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer min-w-0"
        >
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-positive" />
          <span className="truncate text-muted">{tCommon.addIncome}</span>
        </button>
        <button
          type="button"
          onClick={() => quickAdd('expense')}
          className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-border-strong bg-surface/70 hover:bg-surface-raised px-2 py-2 text-[11px] sm:text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer min-w-0"
        >
          <ArrowDownRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{tCommon.addExpense}</span>
        </button>
        <button
          type="button"
          onClick={() => setContributionOpen(true)}
          className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-accent-500/10 hover:bg-accent-500/15 border border-accent-500/20 text-accent-600 dark:text-accent-400 px-2 py-2 text-[11px] sm:text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer min-w-0"
        >
          <PiggyBank className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{tWallet.saveGoal}</span>
        </button>
      </div>

      {/* Embedded Sparkline (Full Card Width) */}
      <div className="relative z-10 -mx-4 sm:-mx-5 mt-2">
        <BalanceSparkline
          initialBalance={initialBalance}
          transactions={transactions}
          selectedMonth={selectedMonth}
          currentMonth={currentMonth}
          language={language}
          chartLabel={t.chartBalanceTrend}
          balanceLabel={t.totalBalance}
          changeLabel={t.dailyChange}
        />
      </div>

      {/* Three Stat Tiles (Income, Expenses, Net) Inside the Hero Card */}
      <div className="grid grid-cols-3 divide-x divide-border-subtle dark:divide-white/10 rtl:divide-x-reverse pt-2.5 border-t border-border-subtle dark:border-white/10 -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 px-4 sm:px-5 pb-3 sm:pb-4 bg-surface-raised/40 dark:bg-white/[0.02]">
        {/* Income */}
        <div className="pe-1.5 sm:pe-2 first:ps-0 min-w-0">
          <p className="text-[10px] font-medium text-muted truncate leading-tight">
            {t.incomeThisMonth}
          </p>
          <Money
            amount={summary.income}
            showSign={true}
            className="mt-0.5 block max-w-full truncate text-xs sm:text-sm font-bold tracking-tight tabular-nums text-positive leading-tight"
          />
          <p className="mt-0.5 text-[9px] text-muted truncate leading-tight">
            {t.incomeCount ? t.incomeCount.replace('{count}', String(incomeCount)) : `${incomeCount}`}
          </p>
        </div>

        {/* Expenses */}
        <div className="px-1.5 sm:px-2 min-w-0">
          <p className="text-[10px] font-medium text-muted truncate leading-tight">
            {t.expensesThisMonth}
          </p>
          <Money
            amount={summary.expenses}
            prefix="− "
            showSign={false}
            className="mt-0.5 block max-w-full truncate text-xs sm:text-sm font-bold tracking-tight tabular-nums text-negative leading-tight"
          />
          <p className="mt-0.5 text-[9px] text-muted truncate leading-tight">
            {t.expenseCount ? t.expenseCount.replace('{count}', String(expenseCount)) : `${expenseCount}`}
          </p>
        </div>

        {/* Net */}
        <div className="ps-1.5 sm:ps-2 last:pe-0 min-w-0">
          <p className="text-[10px] font-medium text-muted truncate leading-tight">
            {t.netLabel}
          </p>
          <Money
            amount={summary.net}
            showSign={true}
            className={`mt-0.5 block max-w-full truncate text-xs sm:text-sm font-bold tracking-tight tabular-nums leading-tight ${
              summary.net >= 0 ? 'text-accent-500 dark:text-accent-300' : 'text-negative'
            }`}
          />
          <p className="mt-0.5 text-[9px] text-muted truncate leading-tight">
            {netCaption}
          </p>
        </div>
      </div>
      </>}

      {/* Modals */}
      <AdjustBalanceModal
        isOpen={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        currentBalance={summary.balance}
      />
      <AddContributionModal
        isOpen={contributionOpen}
        onClose={() => setContributionOpen(false)}
      />
    </div>
  );
};
