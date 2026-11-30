import { test, expect } from '@playwright/test';

const LOCALES = ['ar', 'fr', 'en'] as const;
const THEMES = ['light', 'dark'] as const;

const prepareDemoStorage = ({ locale, theme }: { locale: string; theme: string }) => {
  localStorage.setItem('flouss_manual_language_selected', 'true');
  localStorage.setItem('flouss_app_storage_v2', JSON.stringify({ state: { language: locale }, version: 2 }));
  localStorage.setItem('flouss_theme', theme);

  const blockedGates = new Set(['loading', 'signedOut', 'welcome', 'initialBalance', 'needsEmailVerif', 'locked']);
  const sanitize = (patch: any) => {
    if (patch && typeof patch === 'object' && blockedGates.has(patch.authGate)) patch.authGate = 'app';
    return patch;
  };
  const wrapStore = () => {
    const store = (window as any).useAppStore;
    if (!store || store.__accountsDemoWrapped) return;
    const originalSetState = store.setState.bind(store);
    store.setState = (patch: any, replace?: boolean) => originalSetState(
      typeof patch === 'function' ? (state: any) => sanitize(patch(state) || {}) : sanitize(patch),
      replace,
    );
    store.__accountsDemoWrapped = true;
  };
  wrapStore();
  window.setInterval(() => {
    wrapStore();
    const store = (window as any).useAppStore;
    const state = store?.getState?.();
    if (state && state.authGate !== 'app') store.setState({ authGate: 'app' });
  }, 50);
};

const seedAccountsPage = ({ locale, theme }: { locale: string; theme: string }) => {
  const store = (window as any).useAppStore;
  store?.setState?.({
    authGate: 'app',
    loadingAuth: false,
    hasSeenWelcome: true,
    hasSetInitialBalance: true,
    isPinVerified: true,
    isPinUnlocked: true,
    firebaseUser: { uid: 'accounts-demo', email: 'demo@flouss.live', emailVerified: true },
    activeAccountId: 'accounts-demo',
    userProfile: { uid: 'accounts-demo', email: 'demo@flouss.live', displayName: 'Demo', hasSeenWelcome: true, hasSetInitialBalance: true, hasPin: false, language: locale, currency: 'MAD' },
    language: locale,
    activeScreen: 'accounts',
    initialBalance: 5000,
    balance: 5000,
    financialAccounts: [
      { id: 'cash-demo', name: '', type: 'cash', openingBalance: 5000, isPrimary: true, createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'bank-demo', name: locale === 'ar' ? 'البنك اليومي' : locale === 'fr' ? 'Compte courant' : 'Daily account', type: 'bank', openingBalance: 750, createdAt: '2026-01-02T00:00:00.000Z' },
      { id: 'wallet-demo', name: locale === 'ar' ? 'المحفظة' : locale === 'fr' ? 'Portefeuille' : 'Wallet', type: 'wallet', openingBalance: 230, createdAt: '2026-01-03T00:00:00.000Z' },
    ],
    transactions: [],
    categories: [],
    incomeSources: [],
  });
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = locale;
};

test.describe('Accounts wallet transfer', () => {
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      test(`stacked wallets and transfer feedback ${locale}/${theme}`, async ({ page }) => {
        const isWebkit = test.info().project.name === 'webkit-iphone';
        await page.setViewportSize(isWebkit ? { width: 393, height: 852 } : { width: 1280, height: 800 });
        await page.addInitScript(prepareDemoStorage, { locale, theme });
        await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 20000 });
        await page.waitForFunction(() => Boolean((window as any).useAppStore), undefined, { timeout: 15000 });
        await page.evaluate(() => {
          const store = (window as any).useAppStore;
          if (store) store.getState().initAuthSession = async () => undefined;
        });

        const deadline = Date.now() + 12000;
        while (Date.now() < deadline) {
          await page.evaluate(seedAccountsPage, { locale, theme });
          if (await page.getByText('Daily account', { exact: true }).count().catch(() => 0)) break;
          if (await page.getByText('Compte courant', { exact: true }).count().catch(() => 0)) break;
          if (await page.getByText('البنك اليومي', { exact: true }).count().catch(() => 0)) break;
          await page.waitForTimeout(120);
        }

        const transferTrigger = page.getByRole('button', { name: /transfer|transférer|حوّل/i });
        await expect(transferTrigger).toBeVisible({ timeout: 10000 });
        await expect(page.getByRole('heading', { name: locale === 'ar' ? 'المحفظة' : locale === 'fr' ? 'Portefeuille' : 'Wallet', exact: true })).toBeVisible();
        await transferTrigger.click();

        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();
        for (const digit of ['1', '0', '0']) {
          await dialog.locator('button').filter({ hasText: new RegExp(`^${digit}$`) }).click();
        }
        const sourceFeedback = page.getByTestId('transfer-feedback-cash-demo');
        const destinationFeedback = page.getByTestId('transfer-feedback-bank-demo');
        await dialog.getByRole('button', { name: /transfer|transférer|حوّل/i }).click();
        await expect(sourceFeedback).toBeVisible({ timeout: 1800 });
        await expect(destinationFeedback).toBeVisible({ timeout: 1800 });
        await expect(dialog).toBeHidden();
        await expect(dialog).toHaveCount(0);
        await page.screenshot({
          path: `qa/feat-v2-features/${test.info().project.name}-accounts-${locale}-${theme}.png`,
        });
      });
    }
  }
});
