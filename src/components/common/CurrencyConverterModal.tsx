import React, { useState } from 'react';
import { translations } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const CurrencyConverterModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { language } = useAppStore();
  const t = translations[language].common;
  const [amount, setAmount] = useState('');
  
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-surface p-6 rounded-2xl w-full max-w-sm border border-border">
        <h2 className="text-lg font-bold mb-4">Currency Converter</h2>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="MAD amount"
          className="w-full p-3 rounded-xl bg-surface-raised mb-4"
        />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg bg-border">Close</button>
        </div>
      </div>
    </div>
  );
};
