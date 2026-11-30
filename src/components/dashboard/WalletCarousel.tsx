import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Money } from '../common/Money';

interface WalletCardProps {
  id: string;
  name: string;
  balance: number;
  color: string;
}

const cards: WalletCardProps[] = [
  { id: '1', name: 'Cash Wallet', balance: 1250, color: 'bg-emerald-900' },
  { id: '2', name: 'Bank Account', balance: 15400, color: 'bg-stone-900' },
  { id: '3', name: 'Savings Vault', balance: 45000, color: 'bg-amber-900' },
];

export const WalletCarousel: React.FC = () => {
  return (
    <div className="flex gap-4 overflow-x-auto p-4 mask-fade-right">
      {cards.map((card, i) => (
        <motion.div
          key={card.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.1 }}
          className={`${card.color} text-white p-6 rounded-2xl min-w-[240px] shadow-lg`}
        >
          <div className="text-xs opacity-70 mb-1">{card.name}</div>
          <div className="text-xl font-bold"><Money amount={card.balance} /></div>
          <div className="mt-4 text-xs tracking-widest opacity-50">**** **** **** 1234</div>
        </motion.div>
      ))}
    </div>
  );
};
