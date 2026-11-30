/**
 * SmartInsightsBanner — Displays up to 4 auto-generated financial insight messages.
 * Uses computeSmartInsights() — pure function, no AI claims.
 */
import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, AlertTriangle, Info, AlertCircle, Sparkles } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { selectDashboardFinancials } from '../../utils/calculations';
import { computeSmartInsights, InsightMessage } from '../../utils/smartInsights';
import { translations } from '../../i18n/translations';
import { Language } from '../../types';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations } from '../../motion/tokens';

interface Props {
  selectedMonth: string;
  language: Language;
}

function getSentimentStyles(sentiment: InsightMessage['sentiment']) {
  switch (sentiment) {
    case 'positive':
      return {
        icon: TrendingUp,
        bg: 'bg-positive/10 dark:bg-positive/15',
        border: 'border-positive/20',
        icon_class: 'text-positive',
      };
    case 'warning':
      return {
        icon: AlertTriangle,
        bg: 'bg-accent/10 dark:bg-accent/15',
        border: 'border-accent/20',
        icon_class: 'text-accent',
      };
    case 'negative':
      return {
        icon: AlertCircle,
        bg: 'bg-negative/10 dark:bg-negative/15',
        border: 'border-negative/20',
        icon_class: 'text-negative',
      };
    default:
      return {
        icon: Info,
        bg: 'bg-surface-raised dark:bg-surface-raised',
        border: 'border-border-subtle',
        icon_class: 'text-muted',
      };
  }
}

/** Interpolate params into a message template: "spent {percent}% more on {category}" */
function interpolate(template: string, params?: Record<string, string>): string {
  if (!params) return template;
  return Object.entries(params).reduce(
    (s, [k, v]) => s.replace(new RegExp(`\\{${k}\\}`, 'g'), v),
    template
  );
}

export const SmartInsightsBanner: React.FC<Props> = ({ selectedMonth, language }) => {
  const { transactions = [], subscriptions = [], categories = [], debts = [], initialBalance = null } = useAppStore();
  const reduced = useMotionPrefs();
  const t = translations[language] as Record<string, any>;

  const balance = useMemo(
    () => selectDashboardFinancials(initialBalance, transactions, selectedMonth).balance,
    [initialBalance, transactions, selectedMonth]
  );

  const insights = useMemo(
    () =>
      computeSmartInsights({
        transactions,
        subscriptions,
        categories,
        debts: debts ?? [],
        balance,
        month: selectedMonth,
      }),
    [transactions, subscriptions, categories, debts, balance, selectedMonth]
  );

  if (insights.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border-subtle dark:border-white/[0.08] bg-surface dark:bg-white/[0.04] dark:backdrop-blur-md p-5 min-w-0">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="h-4 w-4 text-muted shrink-0" />
        <h2 className="text-[13px] font-semibold text-muted">
          {(t.analytics as any)?.smartInsights ?? (t.stats as any)?.smartInsights ?? 'Smart Insights'}
        </h2>
      </div>

      <ul className="space-y-2" role="list">
        <AnimatePresence>
          {insights.map((insight, index) => {
            const styles = getSentimentStyles(insight.sentiment);
            const Icon = styles.icon;
            // Look up the message template from translations
            const msgTemplate =
              ((t.insights as any)?.[insight.key] as string) ??
              ((t.analytics as any)?.[insight.key] as string) ??
              insight.key;
            const message = interpolate(msgTemplate, insight.params);

            return (
              <motion.li
                key={`${insight.key}-${index}`}
                initial={reduced ? false : { opacity: 0, y: 4 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: motionDurations.fast, delay: index * 0.04 }}
                className={`flex items-start gap-3 rounded-xl border p-3 ${styles.bg} ${styles.border}`}
              >
                <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${styles.icon_class}`} />
                <p className="text-xs text-content leading-relaxed">{message}</p>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
};
