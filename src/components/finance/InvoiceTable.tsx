// src/components/finance/InvoiceTable.tsx
import React from 'react';
import { DataTable } from '../DataTable/DataTable';
import { Invoice, Customer, User } from '../../types';
import { Eye, FileText, Edit, Trash2, CheckCircle, AlertTriangle } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';
import { format } from 'date-fns';
import { usePermissions } from '../../hooks/usePermissions';
import { useFormattedDisplay } from '../../hooks/useFormattedDisplay';
import { useAuth } from '../../context/AuthContext';

interface InvoiceTableProps {
  invoices: Invoice[];
  customers: Customer[];
  users: User[];
  onView: (invoice: Invoice) => void;
  onEdit: (invoice: Invoice) => void;
  onDelete: (invoice: Invoice) => void;
  onRecordPayment: (invoice: Invoice) => void;
  onDeletePayment: (invoice: Invoice, paymentId: string) => void;
  onGenerateDocument: (invoice: Invoice) => void;
  onViewDocument: (invoice: Invoice) => void;
  onApprove: (invoice: Invoice) => void;
}

// Defensive date normalizer (covers Date, Firestore Timestamp, string)
const toJsDate = (v: any): Date => {
  if (!v) return new Date(NaN);
  if (v instanceof Date) return v;
  if (typeof v?.toDate === 'function') return v.toDate();
  const d = new Date(v);
  return isNaN(d.getTime()) ? new Date(NaN) : d;
};

// Days between two values (handles invalid dates)
const daysBetween = (start: any, end: any): number => {
  const s = toJsDate(start).getTime();
  const e = toJsDate(end).getTime();
  if (isNaN(s) || isNaN(e)) return NaN;
  const diff = e - s;
  if (diff <= 0) return 0; // treat negative as 0, still "under 90"
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const InvoiceTable: React.FC<InvoiceTableProps> = ({
  invoices,
  customers,
  users,
  onView,
  onEdit,
  onDelete,
  onRecordPayment,
  onDeletePayment,
  onGenerateDocument,
  onViewDocument,
  onApprove,
}) => {
  const { can } = usePermissions();
  const { user: currentUser } = useAuth();
  const { formatCurrency } = useFormattedDisplay();

  // Overdue: unpaid and past due date (valid date only)
  const isOverdue = (invoice: Invoice): boolean => {
    const due = toJsDate(invoice.dueDate);
    if (isNaN(due.getTime())) return false;
    return invoice.paymentStatus !== 'paid' && new Date() > due;
  };

  // Overdue first, then earliest due date first; invalid dates at the end
  const sortedInvoices = [...invoices].sort((a, b) => {
    const aOverdue = isOverdue(a);
    const bOverdue = isOverdue(b);

    if (aOverdue && !bOverdue) return -1;
    if (!aOverdue && bOverdue) return 1;

    const aDue = toJsDate(a.dueDate).getTime();
    const bDue = toJsDate(b.dueDate).getTime();
    const aVal = isNaN(aDue) ? Number.POSITIVE_INFINITY : aDue;
    const bVal = isNaN(bDue) ? Number.POSITIVE_INFINITY : bDue;
    return aVal - bVal;
  });

  const columns = [
    {
      header: 'Customer',
      cell: ({ row }: { row: { original: Invoice }}) => {
        const customer = customers.find(c => c.id === row.original.customerId);
        return (
          <div>
            <div className="font-medium">{row.original.customerName || customer?.fullName}</div>
            <div className="text-sm text-gray-500">{row.original.customerPhone || customer?.mobile}</div>
          </div>
        );
      },
    },
    {
      header: 'Approval',
      cell: ({ row }: { row: { original: Invoice }}) => {
        const inv = row.original;
        const { approvalStatus } = inv;

        // compute 90-day rule from claim start date (inv.date) to due date
        const diffDays = daysBetween(inv.date, inv.dueDate);
        const isUnder90 = isNaN(diffDays) ? false : diffDays < 90;

        let badgeColor = '';
        if (approvalStatus === 'Approved') badgeColor = 'bg-green-100 text-green-800';
        else if (approvalStatus === 'Rejected') badgeColor = 'bg-red-100 text-red-800';
        else badgeColor = 'bg-yellow-100 text-yellow-800';

        return (
          <div className="space-y-1">
            <StatusBadge status={approvalStatus || 'Pending'} className={badgeColor} />
            {isUnder90 && (
              <div className="flex items-center gap-1 text-xs text-red-700">
                <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                <span>Claim is less than 3 months</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      header: 'Payment Status',
      cell: ({ row }: { row: { original: Invoice }}) => {
        const inv = row.original;
        const overdue = isOverdue(inv);
        return (
          <StatusBadge
            status={overdue ? 'overdue' : inv.paymentStatus}
            className={overdue ? 'bg-red-100 text-red-800' : ''}
          />
        );
      },
    },
    {
      header: 'Amount',
      cell: ({ row }: { row: { original: Invoice }}) => {
        const inv = row.original;
        return (
          <div className="text-sm space-y-1">
            <div>Total: {formatCurrency(inv.total)}</div>
            <div className="text-green-600">Paid: {formatCurrency(inv.paidAmount)}</div>
            <div className="text-amber-600">Owing: {formatCurrency(inv.remainingAmount)}</div>
          </div>
        );
      },
    },
    {
      header: 'Due Date',
      cell: ({ row }: { row: { original: Invoice }}) => {
        const d = toJsDate(row.original.dueDate);
        return isNaN(d.getTime()) ? '—' : format(d, 'dd/MM/yyyy');
      },
    },
    {
      header: 'Actions',
      cell: ({ row }: { row: { original: Invoice }}) => {
        const invoice = row.original;
        const hasVoted = invoice.approvals?.some(v => v.userId === currentUser?.id);

        return (
          <div className="flex items-center space-x-2">
            <button
              onClick={(e) => { e.stopPropagation(); onView(invoice); }}
              className="text-gray-600 hover:text-blue-600"
              title="View Details"
            >
              <Eye className="h-4 w-4" />
            </button>

            {can('finance', 'update') && !hasVoted && (
              <button
                onClick={(e) => { e.stopPropagation(); onApprove(invoice); }}
                className="text-gray-600 hover:text-green-600"
                title="Approve/Reject Claim"
              >
                <CheckCircle className="h-4 w-4" />
              </button>
            )}

            {can('finance', 'update') && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); onEdit(invoice); }}
                  className="text-gray-600 hover:text-blue-600"
                  title="Edit Claim"
                >
                  <Edit className="h-4 w-4" />
                </button>
                {invoice.approvalStatus === 'Approved' && invoice.remainingAmount > 0 && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onRecordPayment(invoice); }}
                    className="text-primary hover:text-primary-600"
                    title="Record Payment"
                  >
                    <span className="font-bold text-lg">£</span>
                  </button>
                )}
              </>
            )}

            {/* Generate Document Button */}
            <button
              onClick={(e) => { e.stopPropagation(); onGenerateDocument(invoice); }}
              className="text-gray-600 hover:text-green-600"
              title="Generate PDF"
            >
              <FileText className="h-4 w-4" />
            </button>

            {/* View Document Button */}
            {invoice.documentUrl && (
              <button
                onClick={(e) => { e.stopPropagation(); onViewDocument(invoice); }}
                className="text-gray-600 hover:text-blue-600"
                title="View PDF"
              >
                <Eye className="h-4 w-4" />
              </button>
            )}

            {can('finance', 'delete') && (
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(invoice); }}
                className="text-gray-600 hover:text-red-600"
                title="Delete Claim"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={sortedInvoices}
      onRowClick={onView}
      rowClassName={(inv: Invoice) => (isOverdue(inv) ? 'bg-red-50/50' : '')}
    />
  );
};

export default InvoiceTable;
