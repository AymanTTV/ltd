// src/components/finance/FinancialSummary.tsx
import React from 'react';
import { Wallet, TrendingUp, TrendingDown, DollarSign, CreditCard, RotateCcw } from 'lucide-react';
import { useFormattedDisplay } from '../../hooks/useFormattedDisplay';
import { usePermissions } from '../../hooks/usePermissions';
import { Transaction } from '../../types';

interface FinancialSummaryProps {
  transactions: Transaction[];
  forceShow?: boolean; // NEW
}

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string | number;
}> = ({ icon, label, value }) => (
  <div className="bg-white rounded-lg shadow-sm p-4 sm:p-5">
    <div className="flex items-center">
      {icon}
      <div className="ml-3 sm:ml-4">
        <p className="text-xs sm:text-sm font-medium text-gray-500">{label}</p>
        <p className="text-lg sm:text-2xl font-semibold text-gray-900">{value}</p>
      </div>
    </div>
  </div>
);

const FinancialSummary: React.FC<FinancialSummaryProps> = ({ transactions, forceShow }) => {
  const { formatCurrency } = useFormattedDisplay();
  const { can } = usePermissions();

  if (!can('finance', 'cards') && !forceShow) return null;

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const totalOutstanding = transactions
    .filter(t => t.type === 'outstanding' && t.paymentStatus !== 'paid')
    .reduce((sum, t) => sum + (t.remainingAmount ?? t.amount ?? 0), 0);

  const totalInCredit = transactions
    .filter(t => t.type === 'in-credit')
    .reduce((sum, t) => sum + (t.remainingAmount ?? 0), 0);

  const totalRefunds = transactions
    .filter(t => t.type === 'refund')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const balance = totalIncome - totalExpenses;

  return (
    <div className="grid grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-6">
      <StatCard
        icon={<CreditCard className="w-7 h-7 sm:w-8 sm:h-8 text-blue-500" />}
        label="In-Credit"
        value={formatCurrency(totalInCredit)}
      />
      <StatCard
        icon={<Wallet className="w-7 h-7 sm:w-8 sm:h-8 text-orange-500" />}
        label="Outstanding"
        value={formatCurrency(totalOutstanding)}
      />
      <StatCard
        icon={<TrendingUp className="w-7 h-7 sm:w-8 sm:h-8 text-green-500" />}
        label="Total Income"
        value={formatCurrency(totalIncome)}
      />
      <StatCard
        icon={<TrendingDown className="w-7 h-7 sm:w-8 sm:h-8 text-red-500" />}
        label="Total Expenses"
        value={formatCurrency(totalExpenses)}
      />
      <StatCard
        icon={<DollarSign className="w-7 h-7 sm:w-8 sm:h-8 text-indigo-500" />}
        label="Balance"
        value={formatCurrency(balance)}
      />
      <StatCard
        icon={<RotateCcw className="w-7 h-7 sm:w-8 sm:h-8 text-red-500" />}
        label="Refunds"
        value={formatCurrency(totalRefunds)}
      />
    </div>
  );
};

export default FinancialSummary;
