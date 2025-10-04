// src/hooks/useInvoiceFilters.ts
import { useState, useMemo } from 'react';
import { Invoice, Customer } from '../types';
import { isWithinInterval, isAfter } from 'date-fns';

export const useInvoiceFilters = (invoices: Invoice[], customers?: Customer[]) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateRange, setDateRange] = useState<{
    start: Date | null;
    end: Date | null;
  }>({ start: null, end: null });

  const filteredInvoices = useMemo(() => {
    const paymentStatuses = ['paid', 'partially_paid', 'pending', 'overdue'];
    const approvalStatuses = ['Pending', 'Approved', 'Rejected'];

    const q = (searchQuery || '').trim().toLowerCase();
    // allow searching by "AIE-INV-XXXX" or just the raw id fragment
    const normalizedIdQuery = q.replace(/^aie[-\s]?inv[-\s]?/i, '');

    return invoices.filter((invoice) => {
      // --- Search by customer, claim #, category, custom category, phone, badge ---
      const cust = customers?.find((c) => c.id === invoice.customerId);

      // text fields to search
      const haystack: Array<string | number | undefined | null> = [
        invoice.customerName,          // stored on invoice
        cust?.fullName,                // canonical name
        cust?.badgeNumber,             // badge number (customer "number")
        cust?.mobile,                  // phone
        cust?.email,                   // email (nice bonus)
        invoice.id,                    // raw doc id
        invoice.category,
        invoice.customCategory,
      ];

      const matchesSearch =
        q === '' ||
        haystack.some((val) =>
          val != null && String(val).toLowerCase().includes(q)
        ) ||
        // also match last 6–10 chars of id if user types only the tail
        (normalizedIdQuery &&
          invoice.id.toLowerCase().includes(normalizedIdQuery));

      // --- Category filter ---
      const matchesCategoryFilter =
        categoryFilter === 'all' || invoice.category === categoryFilter;

      // --- Date range filter ---
      let matchesDateRange = true;
      if (dateRange.start && dateRange.end) {
        matchesDateRange = isWithinInterval(invoice.date, {
          start: dateRange.start,
          end: dateRange.end,
        });
      }

      // --- Status filter (payment + approval, with overdue special-case) ---
      let matchesStatus = true;
      if (statusFilter !== 'all') {
        if (paymentStatuses.includes(statusFilter)) {
          if (statusFilter === 'overdue') {
            matchesStatus =
              invoice.paymentStatus !== 'paid' && isAfter(new Date(), invoice.dueDate);
          } else {
            matchesStatus = invoice.paymentStatus === statusFilter;
          }
        } else if (approvalStatuses.includes(statusFilter)) {
          matchesStatus = invoice.approvalStatus === statusFilter;
        }
      }

      return matchesSearch && matchesStatus && matchesCategoryFilter && matchesDateRange;
    });
  }, [invoices, customers, searchQuery, statusFilter, categoryFilter, dateRange]);

  return {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    dateRange,
    setDateRange,
    filteredInvoices,
  };
};
