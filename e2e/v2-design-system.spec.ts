import { expect, test } from '@playwright/test';

const LOCALES = ['en', 'ar'] as const;
const THEMES = ['light', 'dark'] as const;
const SCREENS = ['dashboard', 'income', 'expenses', 'categories', 'history'] as const;

const prepareDemo = ({ locale, theme }: { locale: string; theme: string }) => {
  localStorage.setItem('flouss_manual_language_selected', 'true');
  localStorage.setItem('flouss_app_storage_v2', JSON.stringify({ state: { language: locale }, version: 2 }));
  localStorage.setItem('flouss_theme', theme);
  const forbidden = new Set(['loading', 'signedOut', 'welcome', 'initialBalance', 'needsEmailVerif', 'locked']);
  const sanitize = (patch: any) => {
    if (patch && typeof patch === 'object' && forbidden.has(patch.authGate)) patch.authGate = 'app';
    return patch;
  };
  const wrapStore = () => {
    const store = (window as any).useAppStore;
    if (!store || store.__designDemoWrapped) return;
    const setState = store.setState.bind(store);
    store.setState = (patch: any, replace?: boolean) => setState(
      typeof patch === 'function' ? (state: any) => sanitize(patch(state) || {}) : sanitize(patch), replace,
    );
    store.__designDemoWrapped = true;
  };
  wrapStore();
  window.setInterval(() => {
    wrapStore();
    const store = (window as any).useAppStore;
    if (store?.getState?.().authGate !== 'app') store?.setState?.({ authGate: 'app' });
  }, 50);
};

const seedScreen = ({ locale, theme, screen }: { locale: string; theme: string; screen: string }) => {
  const localized = (en: string, ar: string) => locale === 'ar' ? ar : en;
  const store = (window as any).useAppStore;
  store?.setState?.({
    authGate: 'app', loadingAuth: false, hasSeenWelcome: true, hasSetInitialBalance: true,
    isPinVerified: true, isPinUnlocked: true,
    firebaseUser: { uid: 'design-demo', email: 'demo@flouss.live', displayName: 'khalid', emailVerified: true },
    accounts: [],
    activeAccountId: 'design-demo', activeScreen: screen, language: locale,
    userProfile: { uid: 'design-demo', email: 'demo@flouss.live', displayName: 'Design Demo', hasSeenWelcome: true, hasSetInitialBalance: true, hasPin: false, language: locale, currency: 'MAD' },
    hideBalance: false, isBalanceHidden: false, initialBalance: 6200, balance: 6200,
    categories: [
      { id: 'food', name: localized('Food', 'الطعام'), type: 'expense', color: '#16a34a', icon: 'ShoppingBasket' },
      { id: 'transport', name: localized('Transport', 'النقل'), type: 'expense', color: '#0284c7', icon: 'Bus' },
      { id: 'savings', name: localized('Savings', 'الادخار'), type: 'goal', color: '#8b5cf6', icon: 'PiggyBank', isGoal: true, goalAmount: 5000, currentAmount: 1200 },
    ],
    incomeSources: [{ id: 'salary', name: localized('Salary', 'الراتب'), type: 'salary' }],
    transactions: [
      { id: 'income-demo', type: 'income', amount: 9400, sourceId: 'salary', date: '2026-11-03', description: localized('Salary', 'الراتب'), createdAt: '2026-11-03T12:00:00.000Z' },
      { id: 'expense-food', type: 'expense', amount: 285.5, categoryId: 'food', category: localized('Food', 'الطعام'), date: '2026-11-21', description: localized('Weekly groceries', 'مشتريات الأسبوع'), createdAt: '2026-11-21T12:00:00.000Z' },
      { id: 'expense-transport', type: 'expense', amount: 40, categoryId: 'transport', category: localized('Transport', 'النقل'), date: '2026-11-23', description: localized('Commute', 'تنقلات'), createdAt: '2026-11-23T12:00:00.000Z' },
    ],
  });
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = locale;
};

test.describe('V2 design system pages', () => {
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      test(`dashboard and finance pages ${locale}/${theme}`, async ({ page }) => {
        const mobile = test.info().project.name === 'webkit-iphone';
        await page.setViewportSize(mobile ? { width: 393, height: 852 } : { width: 1280, height: 800 });
        await page.addInitScript(prepareDemo, { locale, theme });
        await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 20000 });
        await page.waitForFunction(() => Boolean((window as any).useAppStore), undefined, { timeout: 15000 });
        await page.evaluate(() => {
          const store = (window as any).useAppStore;
          if (store) store.getState().initAuthSession = async () => undefined;
        });
        const folder = 'qa/feat-v2-design-system';
        const headings: Record<Exclude<typeof SCREENS[number], 'dashboard'>, RegExp> = locale === 'ar'
          ? { income: /إدارة المداخيل/, expenses: /تفاصيل المصاريف/, categories: /الفئات وأهداف الادخار/, history: /سجل المعاملات/ }
          : { income: /Income Management/, expenses: /Expenses Details/, categories: /Categories & Goals/, history: /Transaction History/ };
        for (const screen of SCREENS) {
          await page.evaluate(seedScreen, { locale, theme, screen });
          await expect(page.locator('[data-testid="global-quick-add"]:visible')).toHaveCount(1);
          if (screen === 'dashboard') {
            await expect(page.locator('main .animate-page')).toBeVisible({ timeout: 10000 });
          } else {
            await expect(page.getByRole('heading', { name: headings[screen] })).toBeVisible({ timeout: 10000 });
          }
          await page.waitForFunction(({ expectedScreen, expectedTheme }) => {
            const store = (window as any).useAppStore;
            const main = document.querySelector('main');
            const pageContent = main?.querySelector('.animate-page');
            return store?.getState?.().activeScreen === expectedScreen
              && store?.getState?.().authGate === 'app'
              && (main?.innerText.trim().length || 0) > 100
              && (!pageContent || getComputedStyle(pageContent).opacity === '1')
              && document.documentElement.classList.contains('dark') === (expectedTheme === 'dark');
          }, { expectedScreen: screen === 'history' ? 'history' : screen, expectedTheme: theme }, { timeout: 10000 });
          if (mobile && screen === 'history') {
            await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
          }
          await page.waitForTimeout(450);
          if (screen === 'income') await expect(page.getByText(/9\s*400/).first()).toBeVisible();
          if (screen === 'income') {
            await expect(page.getByRole('button', { name: locale === 'ar' ? 'تحصيل' : 'Receive', exact: true })).toHaveCount(1);
            await expect(page.getByRole('button', { name: /Add Income|إضافة مدخول|تسجيل مدخول/ })).toHaveCount(0);
          }
          if (screen === 'expenses') await expect(page.getByText('2', { exact: true }).first()).toBeVisible();
          await page.screenshot({ path: `${folder}/${test.info().project.name}-${screen}-${locale}-${theme}.png` });
        }
      });
    }
  }
});
