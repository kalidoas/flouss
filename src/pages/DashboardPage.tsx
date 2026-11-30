import React, { useMemo, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { translations } from '../i18n/translations';
import { Plus, Eye, EyeOff, Wallet, PiggyBank, ReceiptText, ChevronRight } from 'lucide-react';
import { Money } from '../components/common/Money';
import { selectDashboardFinancials } from '../utils/calculations';
import { getCurrentMonthStr } from '../utils/formatters';
import { useDashboardHeader } from '../components/layout/DashboardHeaderContext';

export const DashboardPage: React.FC = () => {
  const {
    initialBalance = null,
    transactions = [],
    language,
    isBalanceHidden,
    toggleHideBalance,
  } = useAppStore();
  
  const txList = transactions || [];
  const { selectedMonth } = useDashboardHeader();
  const safeMonth = selectedMonth || getCurrentMonthStr();
  const t = translations[language].dashboard;

  const summary = useMemo(
    () => selectDashboardFinancials(initialBalance, txList, selectedMonth),
    [initialBalance, txList, selectedMonth]
  );

  const isHidden = Boolean(isBalanceHidden);

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6 pb-24 md:pb-6 animate-page min-h-screen">
      {/* Top Hero Card */}
      <div className="rounded-3xl p-6 text-white shadow-xl relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #124734 0%, #1E6B4E 100%)' }}>
        <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-emerald-200">Available balance</p>
              <div className="flex items-center gap-3 mt-1">
                 <h2 className="text-4xl font-bold tabular-nums">
                    {isHidden ? '•••• MAD' : <Money amount={summary.balance} />}
                 </h2>
                 <button onClick={toggleHideBalance} className="text-emerald-300 hover:text-white">
                    {isHidden ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                 </button>
              </div>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-white/20 text-xs text-white backdrop-blur-sm">
                +0% this month
              </span>
            </div>
            {/* Animated Amber Circular Budget Gauge */}
            <div className="w-16 h-16 rounded-full border-4 border-amber-500 flex items-center justify-center">
              <span className="text-xs font-bold text-amber-500">80%</span>
            </div>
        </div>
      </div>

      {/* 12-Column Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-5">
        {/* Left (7 cols): Cashflow Pulse */}
        <div className="lg:col-span-7 rounded-3xl p-6 bg-white border border-border shadow-sm">
           <h3 className="text-lg font-semibold text-gray-900">Cashflow Pulse</h3>
           <div className="h-40 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-xl mt-4">
              <span className="text-gray-400">Cashflow Pulse SVG wave</span>
           </div>
           <button className="mt-4 flex items-center gap-2 w-full justify-center py-2.5 rounded-full bg-[#124734] text-white font-semibold hover:bg-[#1E6B4E]">
              <Plus className="w-4 h-4" /> Add my first expense
           </button>
        </div>
        
        {/* Right (5 cols): Emergency Fund + Wallet & Bills */}
        <div className="lg:col-span-5 flex flex-col gap-4">
           {/* Card 1: Emergency Fund */}
           <div className="rounded-3xl p-6 bg-[#13382B] text-white">
              <h3 className="font-semibold">Emergency Fund</h3>
              <div className="mt-4 h-2 w-full bg-white/20 rounded-full overflow-hidden">
                 <div className="h-full bg-amber-500 w-[20%]"></div>
              </div>
              <p className="mt-2 text-sm">0 / 10,000 MAD</p>
              <button className="mt-4 w-full py-2 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20">
                 + Quick deposit
              </button>
           </div>
           
           {/* Card 2: Wallet & Bills */}
           <div className="rounded-3xl p-6 bg-gray-50 border border-gray-200">
              <h3 className="font-semibold text-gray-900">Wallet & Bills</h3>
              <div className="mt-4 space-y-3">
                 <div className="flex justify-between items-center text-sm text-gray-600">
                    <span>Accounts</span> <ChevronRight className="w-4 h-4" />
                 </div>
                 <div className="flex justify-between items-center text-sm text-gray-600">
                    <span>Subscriptions</span> <ChevronRight className="w-4 h-4" />
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};
