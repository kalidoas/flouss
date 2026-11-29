import { test, expect } from '@playwright/test';

const LOCALES = ['ar', 'fr', 'en'] as const;
const THEMES = ['light', 'dark'] as const;

const prepareDemoStorage = ({ locale, theme }: { locale: string; theme: string }) => {
  localStorage.setItem('flouss_manual_language_selected', 'true');
  localStorage.setItem('flouss_app_storage_v2', JSON.stringify({ state: { language: locale }, version: 2 }));
  localStorage.setItem('flouss_theme', theme);
  (window as any).__DEMO__ = { locale, theme };

  const FORBIDDEN = new Set(['loading', 'signedOut', 'welcome', 'initialBalance', 'needsEmailVerif', 'locked']);
  const sanitize = (patch: any) => {
    if (!patch || typeof patch !== 'object') return patch;
    if (patch.authGate && FORBIDDEN.has(patch.authGate)) patch.authGate = 'app';
    return patch;
  };

  const wrap = () => {
    const store = (window as any).useAppStore;
    if (!store || store.__demoWrapped) return;
    const origSetState = store.setState.bind(store);
    const origSet = store.set.bind(store);
    store.setState = (patch: any, replace?: boolean) =>
      origSetState(
        typeof patch === 'function' ? (state: any) => sanitize(patch(state) || {}) : sanitize(patch),
        replace,
      );
    store.set = (patch: any, replace?: boolean) =>
      origSet(
        typeof patch === 'function' ? (state: any) => sanitize(patch(state) || {}) : sanitize(patch),
        replace,
      );
    store.__demoWrapped = true;
  };

  wrap();
  const iv = setInterval(() => {
    wrap();
    const s = (window as any).useAppStore?.getState?.();
    if (s && (FORBIDDEN.has(s.authGate) || s.authGate !== 'app')) {
      (window as any).useAppStore.setState({ authGate: 'app' });
    }
  }, 50);
  (window as any).__DEMO__IV = iv;
};

const applyDemoState = ({ locale, theme, screen }: { locale: string; theme: string; screen: string }) => {
  const appStore = (window as any).useAppStore;
  const nowMonth = new Date().toISOString().slice(0, 7);
  appStore?.setState?.({
    authGate: 'app',
    loadingAuth: false,
    hasSeenWelcome: true,
    hasSetInitialBalance: true,
    isPinVerified: true,
    isPinUnlocked: true,
    firebaseUser: { uid: 'demo_user_1', email: 'demo@flouss.live', emailVerified: true },
    userProfile: {
      uid: 'demo_user_1',
      email: 'demo@flouss.live',
      displayName: 'Demo',
      hasSeenWelcome: true,
      hasSetInitialBalance: true,
      hasPin: false,
      language: locale,
      currency: 'MAD',
    },
    activeScreen: screen,
    hideBalance: false,
    isBalanceHidden: false,
    initialBalance: 6200,
    categories: [
      { id: 'food', name: locale === 'ar' ? 'الطعام' : locale === 'fr' ? 'Alimentation' : 'Food', color: '#16a34a', icon: 'ShoppingBasket', isGoal: false, isArchived: false, createdAt: '2026-01-01' },
      { id: 'transport', name: locale === 'ar' ? 'النقل' : locale === 'fr' ? 'Transport' : 'Transport', color: '#0284c7', icon: 'Bus', isGoal: false, isArchived: false, createdAt: '2026-01-01' },
      { id: 'goal-1', name: locale === 'ar' ? 'صندوق الطوارئ' : locale === 'fr' ? 'Fonds urgence' : 'Emergency Fund', color: '#f97316', icon: 'PiggyBank', isGoal: true, targetAmount: 10000, isArchived: false, createdAt: '2026-01-01' },
    ],
    transactions: [
      { id: 'demo-income', type: 'income', amount: 9400, categoryId: null, date: `${nowMonth}-03`, note: locale === 'ar' ? 'الراتب' : locale === 'fr' ? 'Salaire' : 'Salary', createdAt: `${nowMonth}-03T12:00:00.000Z` },
      { id: 'demo-food', type: 'expense', amount: 285.5, categoryId: 'food', date: `${nowMonth}-21`, note: locale === 'ar' ? 'مشتريات الأسبوع' : locale === 'fr' ? 'Courses' : 'Weekly groceries', createdAt: `${nowMonth}-21T12:00:00.000Z` },
      { id: 'demo-goal', type: 'contribution', amount: 3500, categoryId: 'goal-1', date: `${nowMonth}-10`, note: 'Savings', createdAt: `${nowMonth}-10T12:00:00.000Z` },
    ],
  });
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = locale;
};

const openDemoPage = async (page: import('@playwright/test').Page, locale: string, theme: string, screen: string) => {
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForFunction(() => Boolean((window as any).useAppStore), undefined, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => {
    const store = (window as any).useAppStore;
    if (store) store.getState().initAuthSession = async () => undefined;
  }).catch(() => {});
  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    await page.evaluate(applyDemoState, { locale, theme, screen }).catch(() => {});
    await page.waitForTimeout(120);
    const mounted = await page.evaluate((target) => {
      const state = (window as any).useAppStore?.getState?.();
      const appShell = Boolean(document.querySelector('nav, aside'));
      return state?.authGate === 'app' && appShell && state?.activeScreen === target;
    }, screen).catch(() => false);
    if (mounted) break;
  }
  await page.waitForTimeout(600);
};

test.describe('feat-v2-features visual verification', () => {
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      test(`dashboard bento ${locale}/${theme}`, async ({ page }) => {
        await page.addInitScript(prepareDemoStorage, { locale, theme });
        const isWebkit = test.info().project.name === 'webkit-iphone';
        await page.setViewportSize(isWebkit ? { width: 393, height: 852 } : { width: 1280, height: 800 });
        await openDemoPage(page, locale, theme, 'dashboard');
        const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(hasOverflow).toBe(false);
        await page.screenshot({
          path: `qa/feat-v2-features/${test.info().project.name}-dashboard-${locale}-${theme}.png`,
          fullPage: true,
        });
      });
    }
  }
});
