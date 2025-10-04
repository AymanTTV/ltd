// src/hooks/useFinances.ts
import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Transaction } from '../types';

interface UseFinancesOptions {
  customerId?: string | null;
}

/**
 * Loads transactions. If `customerId` is provided, the Firestore query
 * is restricted to that customer's records only (server-side).
 */
export const useFinances = (opts: UseFinancesOptions = {}) => {
  const { customerId } = opts;
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const base = collection(db, 'transactions');
    const q = customerId
      ? query(base, where('customerId', '==', customerId), orderBy('date', 'desc'))
      : query(base, orderBy('date', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((doc) => {
          const data = doc.data() as any;
          return {
            id: doc.id,
            ...data,
            date: typeof data.date?.toDate === 'function' ? data.date.toDate() : new Date(data.date),
            createdAt: typeof data.createdAt?.toDate === 'function' ? data.createdAt.toDate() : new Date(data.createdAt || Date.now()),
            updatedAt: typeof data.updatedAt?.toDate === 'function' ? data.updatedAt.toDate() : new Date(data.updatedAt || Date.now()),
            payments: (data.payments || []).map((p: any) => ({
              ...p,
              date: typeof p.date?.toDate === 'function' ? p.date.toDate() : new Date(p.date),
              createdAt: typeof p.createdAt?.toDate === 'function' ? p.createdAt.toDate() : new Date(p.createdAt || Date.now()),
            })),
            refunds: (data.refunds || []).map((p: any) => ({
              ...p,
              date: typeof p.date?.toDate === 'function' ? p.date.toDate() : new Date(p.date),
              createdAt: typeof p.createdAt?.toDate === 'function' ? p.createdAt.toDate() : new Date(p.createdAt || Date.now()),
            })),
          } as Transaction;
        });
        setTransactions(items);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching transactions:', err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [customerId]);

  return { transactions, loading, error, setTransactions };
};
