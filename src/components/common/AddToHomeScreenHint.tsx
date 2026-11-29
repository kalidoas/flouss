/**
 * AddToHomeScreenHint — iOS Safari "Add to Home Screen" hint banner.
 * Shows only on iOS Safari when NOT already installed as a PWA.
 * Explains that push notifications require PWA installation.
 */
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, X, Smartphone } from 'lucide-react';
import { translations } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';
import { useMotionPrefs } from '../../motion/useMotionPrefs';
import { motionDurations, motionEasings } from '../../motion/tokens';

/** Detect iOS Safari (not Chrome/Firefox on iOS, not PWA standalone) */
function isIOSSafariNotInstalled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIOS = /iP(hone|ad|od)/.test(ua);
  if (!isIOS) return false;
  // If already in standalone/PWA mode
  if ((navigator as any).standalone) return false;
  // If not Safari (Chrome on iOS still has 'Safari' but also has 'CriOS')
  if (/CriOS|FxiOS|OPiOS/.test(ua)) return false;
  return true;
}

const DISMISSED_KEY = 'flouss_a2hs_dismissed';

export const AddToHomeScreenHint: React.FC = () => {
  const { language } = useAppStore();
  const t = translations[language] as Record<string, any>;
  const reduced = useMotionPrefs();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isIOSSafariNotInstalled()) return;
    // Don't show if dismissed in this session
    if (sessionStorage.getItem(DISMISSED_KEY)) return;
    // Slight delay so it doesn't pop immediately on load
    const timer = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => {
    setVisible(false);
    sessionStorage.setItem(DISMISSED_KEY, '1');
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={reduced ? undefined : { opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: 24 }}
          transition={{ duration: motionDurations.medium, ease: motionEasings.easeOut }}
          className="fixed bottom-24 inset-x-4 z-50 mx-auto max-w-sm"
          role="dialog"
          aria-label={(t.pwa as any)?.addToHomeScreen ?? 'Add to Home Screen'}
        >
          <div className="relative rounded-2xl border border-border-subtle bg-surface/95 backdrop-blur-xl p-4 shadow-xl">
            {/* Close */}
            <button
              type="button"
              onClick={dismiss}
              className="absolute end-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-surface-raised transition-colors"
              aria-label={(t.common as any)?.close ?? 'Close'}
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-3 pe-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Smartphone className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-content">
                  {(t.pwa as any)?.addToHomeScreenTitle ?? 'Install Flouss'}
                </p>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  {(t.pwa as any)?.addToHomeScreenBody ??
                    'Tap the Share button, then "Add to Home Screen" to get push notifications and a faster experience.'}
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <Share2 className="h-4 w-4 text-accent shrink-0" />
                  <span className="text-xs text-muted">
                    {(t.pwa as any)?.addToHomeScreenStep ?? 'Share → Add to Home Screen'}
                  </span>
                </div>
              </div>
            </div>

            {/* Triangle pointer */}
            <div
              className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 h-5 w-5 rotate-45 rounded-sm border-b border-e border-border-subtle bg-surface/95"
              aria-hidden="true"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
