// src/components/finance/FinancialSummary.tsx
import React from 'react';
import { Wallet, TrendingUp, TrendingDown, DollarSign, CreditCard, RotateCcw } from 'lucide-react';
import { useFormattedDisplay } from '../../hooks/useFormattedDisplay';
import { usePermissions } from '../../hooks/usePermissions';
import { Transaction } from '../../types';

interface FinancialSummaryProps {
  transactions: Transaction[];
  forceShow?: boolean;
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

  // 1. Strictly categorized income (Pure cash in for fully paid new charges)
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  // 2. Total Expenses
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  // 3. Current Outstanding (Unpaid or Partially Paid)
  const totalOutstanding = transactions
    .filter(t => t.type === 'outstanding' && t.paymentStatus !== 'paid')
    .reduce((sum, t) => sum + (t.remainingAmount ?? t.amount ?? 0), 0);

  // 4. Current In-Credit Balance (Remaining unused credit available to customers)
  // Uses remainingAmount so USED credit drops to £0 and stops counting
  const totalInCredit = transactions
    .filter(t => t.type === 'in-credit')
    .reduce((sum, t) => sum + (t.remainingAmount ?? 0), 0);

  // 5. Total Refunds Out
  const totalRefunds = transactions
    .filter(t => t.type === 'refund')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  // --- NEW CALCULATIONS FOR ACCURATE BALANCE ---
  
  // A. Cash received to put customers in credit originally
  const totalInCreditReceived = transactions
    .filter(t => t.type === 'in-credit')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  // B. Real cash paid towards outstanding balances (excluding in-credit usage)
  const totalRealCashPaidOnOutstanding = transactions
    .filter(t => t.type === 'outstanding')
    .reduce((sum, t) => {
      // If there is a detailed payment history, sum ONLY the non-credit payments
      if (t.payments && t.payments.length > 0) {
        const cashPayments = t.payments
          .filter(p => p.method !== 'in-credit')
          .reduce((pSum, p) => pSum + (p.amount || 0), 0);
        return sum + cashPayments;
      }
      // Fallback: if no payments array exists (legacy data), assume paidAmount was real cash
      return sum + (t.paidAmount || 0);
    }, 0);

  // Accurate Balance: 
  // Cash In (Income + Original In-Credit Cash + Real Cash Paid on Outstanding) 
  // MINUS Cash Out (Expenses + Refunds)
  const balance = totalIncome + totalInCredit - totalExpenses - totalRefunds;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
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