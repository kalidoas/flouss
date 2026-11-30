import React, { useState, useMemo, useEffect } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { CategoryChipRow } from '../common/CategoryChipRow';
import { CustomDatePicker } from '../common/CustomDatePicker';
import { TransactionAmountKeypad, evaluateAmountExpression } from './TransactionAmountKeypad';
import {
  getTodayDateStr,
  getCurrentTimeStr,
  toIsoDateTime,
} from '../../utils/formatters';
import { translations } from '../../i18n/translations';
import { Transaction } from '../../types';
import { Check, Pencil } from 'lucide-react';

interface AddIncomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSourceId?: string;
  transactionToEdit?: Transaction | null;
}

export const AddIncomeModal: React.FC<AddIncomeModalProps> = ({
  isOpen,
  onClose,
  defaultSourceId,
  transactionToEdit,
}) => {
  const { incomeSources, financialAccounts, addTransaction, updateTransaction, language } = useAppStore();
  const t = translations[language].common;
  const tAccounts = translations[language].accounts;

  const [amountStr, setAmountStr] = useState('');
  const [sourceId, setSourceId] = useState(defaultSourceId || '');
  const [financialAccountId, setFinancialAccountId] = useState('');
  const [subSourceId, setSubSourceId] = useState<string | null>(null);
  const [date, setDate] = useState(getTodayDateStr());
  const [time, setTime] = useState(getCurrentTimeStr());
  const [note, setNote] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringDay] = useState<number>(new Date().getDate());
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (transactionToEdit) {
        setAmountStr(transactionToEdit.amount.toString());
        setSourceId(transactionToEdit.sourceId || defaultSourceId || '');
        setFinancialAccountId(transactionToEdit.accountId || financialAccounts.find((account) => account.isPrimary)?.id || '');
        setSubSourceId(transactionToEdit.incomeSubSourceId || null);
        setDate(transactionToEdit.date.slice(0, 10));
        setTime(transactionToEdit.date.slice(11, 16) || getCurrentTimeStr());
        setNote(transactionToEdit.note || '');
        setIsRecurring(Boolean(transactionToEdit.isRecurring));
        setError('');
      } else {
        setSourceId(defaultSourceId || '');
        setFinancialAccountId(financialAccounts.find((account) => account.isPrimary)?.id || '');
        setSubSourceId(null);
        setIsRecurring(false);
        setError('');
        setAmountStr('');
        setNote('');
        setDate(getTodayDateStr());
        setTime(getCurrentTimeStr());
      }
    }
  }, [isOpen, defaultSourceId, transactionToEdit, financialAccounts]);

  useEffect(() => {
    if (incomeSources.length && !sourceId) {
      setSourceId(incomeSources[0].id);
    }
  }, [incomeSources, sourceId]);

  const numericAmount = evaluateAmountExpression(amountStr) ?? 0;

  const selectedSource = useMemo(
    () => incomeSources.find((s) => s.id === sourceId),
    [incomeSources, sourceId]
  );

  const availableSubSources = selectedSource?.subcategories || [];

  const handleSelectSource = (id: string) => {
    setSourceId(id);
    setSubSourceId(null);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) {
      setError(t.amountRequired);
      return;
    }
    if (!sourceId) {
      setError(t.sourceRequired);
      return;
    }

    const isoDate = toIsoDateTime(date, time);

    if (transactionToEdit) {
      updateTransaction(transactionToEdit.id, {
        amount: numericAmount,
        sourceId,
        incomeSubSourceId: subSourceId || undefined,
        date: isoDate,
        note: note.trim() || undefined,
        accountId: financialAccountId || undefined,
        isRecurring,
        recurringDay: isRecurring ? recurringDay : undefined,
      });
    } else {
      addTransaction({
        id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        type: 'income',
        amount: numericAmount,
        sourceId,
        incomeSubSourceId: subSourceId || undefined,
        date: isoDate,
        note: note.trim() || undefined,
        accountId: financialAccountId || undefined,
        isRecurring,
        recurringDay: isRecurring ? recurringDay : undefined,
        createdAt: new Date().toISOString(),
      });
    }

    setAmountStr('');
    setNote('');
    setSubSourceId(null);
    setIsRecurring(false);
    setError('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={transactionToEdit ? t.transactionTitleIncomeEdit : t.transactionTitleIncome}
      subtitle={transactionToEdit ? t.transactionSubtitleIncomeEdit : t.transactionSubtitleIncome}
      maxWidth="md"
      className="sm:[&>div.overflow-y-auto]:!p-3"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:gap-0.5">
        {/* 1. Large Amount Readout with tactile In-App Keypad */}
        <TransactionAmountKeypad
          amount={amountStr}
          onChange={(val) => {
            setAmountStr(val);
            setError('');
          }}
          currency={translations[language].currency}
          language={language}
        />

        {error && <p className="text-xs font-semibold text-negative">{error}</p>}

        {/* 2. One-Row Income Source Chips */}
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-muted uppercase tracking-wider block">
            {t.source}
          </span>
          <div className="overflow-hidden" style={{ maskImage: 'linear-gradient(to right, transparent, black 1rem, black calc(100% - 1rem), transparent)', WebkitMaskImage: 'linear-gradient(to right, transparent, black 1rem, black calc(100% - 1rem), transparent)' }}>
            <CategoryChipRow
              incomeSources={incomeSources}
              selectedId={sourceId}
              onSelect={handleSelectSource}
              language={language}
              type="income"
            />
          </div>
        </div>

        {financialAccounts.length > 1 && (
          <label className="block space-y-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">{tAccounts.accountType}</span>
            <select value={financialAccountId} onChange={(event) => setFinancialAccountId(event.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-surface-3 px-3 text-sm text-content">
              {financialAccounts.map((account) => <option key={account.id} value={account.id}>{account.isPrimary ? tAccounts.cash : account.name}</option>)}
            </select>
          </label>
        )}

        {/* Optional Subsource Chips */}
        {availableSubSources.length > 0 && (
          <div className="grid grid-flow-col grid-rows-2 auto-cols-max gap-1.5 overflow-x-auto no-scrollbar py-1">
            {availableSubSources.map((sub) => {
              const isSelected = subSourceId === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSubSourceId(isSelected ? null : sub.id)}
                  className={`min-h-[36px] whitespace-nowrap px-3 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-positive text-accent-contrast font-bold'
                      : 'bg-surface-raised border border-border-subtle text-muted hover:text-content'
                  }`}
                >
                  {sub.name}
                </button>
              );
            })}
          </div>
        )}

        {/* 3. Reused Date & Time Picker */}
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-muted uppercase tracking-wider block">
            {t.date} & {t.time}
          </span>
          <CustomDatePicker
            value={date}
            onChange={(d) => setDate(d)}
            includeTime={true}
            timeValue={time}
            onTimeChange={(tm) => setTime(tm)}
          />
        </div>

        {/* 4. Optional Note Input */}
        <label className="block rounded-2xl border border-border-subtle bg-surface px-3.5 py-2">
          <span className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold text-muted">
            <Pencil className="h-3 w-3" />
            {t.note}
          </span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.notePlaceholderIncome}
            className="min-h-9 w-full bg-transparent text-xs text-content placeholder:text-muted focus:outline-none"
          />
        </label>

        {/* 5. Sticky Full-Width Save Button */}
        <div className="sticky bottom-0 bg-surface/95 dark:bg-[bg-bg]/95 pt-2 border-t border-border-subtle dark:border-border/10 backdrop-blur-md" style={{ paddingBlockEnd: 'max(env(safe-area-inset-bottom), 0.75rem)' }}>
          <Button
            type="submit"
            variant="income"
            fullWidth
            icon={<Check className="w-4 h-4 stroke-[2.5]" />}
            className="min-h-[48px] text-sm font-bold bg-positive hover:bg-positive !text-accent-contrast"
          >
            {t.saveIncome}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
