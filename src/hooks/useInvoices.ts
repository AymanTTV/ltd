// src/hooks/useInvoices.ts
import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Invoice } from '../types';

interface UseInvoicesOptions {
  customerId?: string | null;
}

// Normalize any Firestore Timestamp/string/Date to a real JS Date
const toJsDate = (v: any): Date => {
  if (!v) return new Date(NaN);
  if (v instanceof Date) return v;
  if (typeof v?.toDate === 'function') return v.toDate(); // Firestore Timestamp
  const d = new Date(v);
  return isNaN(d.getTime()) ? new Date(NaN) : d;
};

export const useInvoices = (opts: UseInvoicesOptions = {}) => {
  const { customerId } = opts;
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const base = collection(db, 'invoices');
    // Only filter by customerId if provided; otherwise pull all (admin view)
    const q = customerId
      ? query(base, where('customerId', '==', customerId), orderBy('date', 'desc'))
      : query(base, orderBy('date', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const invoiceData: Invoice[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as any;

          const normalizedPayments = (data.payments || []).map((p: any) => ({
            ...p,
            date: toJsDate(p.date),
            createdAt: toJsDate(p.createdAt) || new Date(),
          }));

          const date = toJsDate(data.date);
          const dueDate = data.dueDate ? toJsDate(data.dueDate) : date; // fallback to date if missing/invalid

          return {
            id: docSnap.id,
            ...data,
            date,
            dueDate,
            createdAt: toJsDate(data.createdAt) || new Date(),
            updatedAt: toJsDate(data.updatedAt) || new Date(),
            payments: normalizedPayments,
          } as Invoice;
        });

        setInvoices(invoiceData);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching invoices:', error);
        setInvoices([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [customerId]);

  return { invoices, loading };
};
