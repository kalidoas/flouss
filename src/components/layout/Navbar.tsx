import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../../store/useAppStore';
import { ScreenId } from '../../types';
import { translations } from '../../i18n/translations';
import { playHapticFeedback, triggerHaptic } from '../../utils/haptics';
import { UserProfileModal } from '../profile/UserProfileModal';
import { BottomSheet } from '../common/BottomSheet';
import { LogoutConfirmModal } from '../common/LogoutConfirmModal';
import {
  LayoutDashboard, TrendingDown, Plus, CheckSquare, BarChart3, Layers,
  TrendingUp, History, Settings, FileText, HandCoins, CreditCard, LogOut, User, Moon, Sun, Wallet,
} from 'lucide-react';
import { DynamicIsland } from './DynamicIsland';
import { Language } from '../../types';

interface NavbarProps {
  onQuickAdd: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onQuickAdd }) => {
  const { activeScreen, setActiveScreen, language, setLanguage, accounts, activeAccountId, firebaseUser, isDarkMode, toggleTheme } = useAppStore();
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isOmniFabOpen, setIsOmniFabOpen] = useState(false);
  const t = translations[language].nav;
  const tCommon = translations[language].common;

  useEffect(() => {
    const openMore = () => setIsMoreMenuOpen(true);
    window.addEventListener('flouss:open-more', openMore);
    return () => window.removeEventListener('flouss:open-more', openMore);
  }, []);

  const activeAccount = (accounts || []).find((account) => account.id === activeAccountId)
    || (accounts || [])[0]
    || (firebaseUser ? { id: firebaseUser.uid, name: firebaseUser.displayName || 'User', email: firebaseUser.email || '', avatarColor: 'bg-info' } : null);

  const items: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: language === 'ar' ? 'الرئيسية' : language === 'fr' ? 'Accueil' : 'Home', icon: LayoutDashboard },
    { id: 'history', label: t.history, icon: History },
  ];

  const moreScreens: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'accounts', label: t.accounts, icon: Wallet },
    { id: 'stats', label: t.stats, icon: BarChart3 },
    { id: 'categories', label: t.categories, icon: Layers },
    { id: 'income', label: t.income, icon: TrendingUp },
    { id: 'expenses', label: t.expenses, icon: TrendingDown },
    { id: 'tasks', label: t.tasks, icon: CheckSquare },
    { id: 'notes', label: t.notes, icon: FileText },
    { id: 'debts', label: t.debts, icon: HandCoins },
    { id: 'subscriptions', label: t.subscriptions, icon: CreditCard },
    { id: 'settings', label: t.settings, icon: Settings },
  ];

  return (
    <>
      <nav aria-label={language === 'ar' ? 'التنقل الرئيسي' : language === 'fr' ? 'Navigation principale' : 'Main navigation'} className="md:hidden fixed bottom-0 inset-x-0 z-[100] pb-[env(safe-area-inset-bottom)] bg-surface border-t border-border">
        <div className="flex items-center justify-around h-16">
          {items.map((item) => {
            const Icon = item.icon;
            const selected = activeScreen === item.id;
            return (
              <button key={item.id} type="button" aria-current={selected ? 'page' : undefined} onClick={() => { playHapticFeedback('light'); setActiveScreen(item.id); }} className={`flex flex-col items-center justify-center gap-1 ${selected ? 'text-accent' : 'text-muted'}`}>
                <Icon className="h-6 w-6" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}

          {/* Centered Add Button */}
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label={tCommon.quickAdd}
            title={tCommon.quickAdd}
            data-testid="global-quick-add"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-content text-canvas shadow-lg"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>

          <button onClick={() => setIsMoreMenuOpen(true)} className="flex flex-col items-center justify-center gap-1 text-muted">
            <Settings className="h-6 w-6" />
            <span className="text-[10px] font-medium">{t.settings}</span>
          </button>
        </div>
      </nav>

      <BottomSheet isOpen={isMoreMenuOpen} onClose={() => setIsMoreMenuOpen(false)} title={t.morePages}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {moreScreens.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" onClick={() => { setActiveScreen(item.id); setIsMoreMenuOpen(false); }} className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-start text-sm text-content hover:bg-surface-2">
                  <Icon className="h-4 w-4 shrink-0" /> <span className="min-w-0 break-words">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </BottomSheet>
      <UserProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
      <LogoutConfirmModal isOpen={isLogoutModalOpen} onClose={() => setIsLogoutModalOpen(false)} />
    </>
  );
};
