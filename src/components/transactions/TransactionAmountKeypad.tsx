import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Delete } from 'lucide-react';
import { Language } from '../../types';
import { playHapticFeedback } from '../../utils/haptics';

interface TransactionAmountKeypadProps {
  amount: string;
  onChange: (value: string) => void;
  currency: string;
  language: Language;
}

const keys = [
  ['1', '2', '3', '+'],
  ['4', '5', '6', '-'],
  ['7', '8', '9', '*'],
  ['.', '0', 'backspace', '/'],
];

const precedence = (operator: string) => operator === '+' || operator === '-' ? 1 : 2;

export function evaluateAmountExpression(expression: string): number | null {
  const normalized = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s/g, '');
  const tokens = normalized.match(/(?:\d+(?:\.\d*)?|\.\d+)|[+*/-]/g);
  if (!tokens || tokens.join('') !== normalized || !/^\d/.test(tokens[0]) || !/\d$/.test(normalized)) return null;

  const values: number[] = [];
  const operators: string[] = [];
  let expectingNumber = true;

  for (const token of tokens) {
    if (/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      if (!expectingNumber) return null;
      const value = Number(token);
      if (!Number.isFinite(value)) return null;
      values.push(value);
      expectingNumber = false;
      continue;
    }

    if (expectingNumber) return null;
    while (operators.length && precedence(operators[operators.length - 1]) >= precedence(token)) {
      const right = values.pop()!;
      const left = values.pop()!;
      const operator = operators.pop()!;
      values.push(operator === '+' ? left + right : operator === '-' ? left - right : operator === '*' ? left * right : left / right);
    }
    operators.push(token);
    expectingNumber = true;
  }

  if (expectingNumber) return null;
  while (operators.length) {
    const right = values.pop()!;
    const left = values.pop()!;
    const operator = operators.pop()!;
    values.push(operator === '+' ? left + right : operator === '-' ? left - right : operator === '*' ? left * right : left / right);
  }
  const result = values[0];
  return Number.isFinite(result) ? Math.round(result * 100) / 100 : null;
}

export const TransactionAmountKeypad: React.FC<TransactionAmountKeypadProps> = ({
  amount,
  onChange,
  currency,
  language,
}) => {
  const reduceMotion = useReducedMotion();
  const result = evaluateAmountExpression(amount);
  const hasCalculation = /[+*/-]/.test(amount) && result !== null;
  const labels = language === 'ar'
    ? { clear: 'مسح المبلغ', backspace: 'حذف آخر رقم', result: 'الناتج' }
    : language === 'fr'
      ? { clear: 'Effacer le montant', backspace: 'Supprimer le dernier chiffre', result: 'Résultat' }
      : { clear: 'Clear amount', backspace: 'Delete last digit', result: 'Result' };

  const tapMotion = reduceMotion ? { scale: 1 } : { scale: 0.94 };
  const tapTransition = reduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 480, damping: 24 };

  const pressKey = (key: string) => {
    playHapticFeedback('light');
    if (key === 'backspace') {
      onChange(amount.slice(0, -1));
      return;
    }
    if (key === '.') {
      const operands = amount.split(/[+\-*/]/);
      const currentOperand = operands[operands.length - 1] || '';
      if (currentOperand.includes('.')) return;
      onChange(`${amount}${currentOperand ? '.' : '0.'}`);
      return;
    }
    if (/^[+\-*/]$/.test(key)) {
      if (!amount || /[+\-*/.]$/.test(amount)) return;
      onChange(`${amount}${key}`);
      return;
    }
    if (amount.length >= 24) return;
    onChange(`${amount}${key}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-[320px] flex-col gap-2 sm:gap-1">
      <div className="flex min-h-12 items-center justify-between rounded-2xl border border-border-subtle bg-surface px-4 py-2 sm:min-h-9 sm:rounded-xl sm:py-1">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2" dir="ltr">
            <span dir="ltr" className="truncate text-2xl font-black tabular-nums tracking-tight text-content sm:text-2xl">{amount || '0'}</span>
            <span className="text-xs font-bold uppercase tracking-wider text-muted">{currency}</span>
          </div>
          {hasCalculation && <p aria-live="polite" className="text-xs font-medium text-muted">{labels.result}: {result}</p>}
        </div>
        {amount && (
          <button type="button" aria-label={labels.clear} onClick={() => onChange('')} className="flex min-h-9 min-w-9 items-center justify-center rounded-xl text-muted hover:bg-surface-raised hover:text-content">
            <Delete className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="grid grid-cols-4 gap-1.5 sm:gap-0.5" dir="ltr">
        {keys.flat().map((key) => (
          <motion.button
            key={key}
            type="button"
            whileTap={tapMotion}
            transition={tapTransition}
            onClick={() => pressKey(key)}
            aria-label={key === 'backspace' ? labels.backspace : key}
            className={`flex min-h-9 items-center justify-center rounded-xl border border-border-subtle font-semibold tabular-nums text-content transition-colors select-none sm:min-h-7 sm:rounded-lg ${
              /^[+\-*/]$/.test(key)
                ? 'bg-surface-raised text-accent hover:bg-surface-2'
                : 'bg-surface hover:bg-surface-raised'
            }`}
          >
            {key === 'backspace' ? <Delete className="h-4 w-4" /> : key === '*' ? '×' : key === '/' ? '÷' : key === '-' ? '−' : key}
          </motion.button>
        ))}
      </div>
    </div>
  );
};
