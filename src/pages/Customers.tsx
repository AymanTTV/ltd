// src/pages/Customers.tsx
import React, { useMemo, useState } from 'react';
import { useCustomers } from '../hooks/useCustomers';
import { useCustomerFilters, STATUSES } from '../hooks/useCustomerFilters';
import CustomerTable from '../components/customers/CustomerTable';
import CustomerFilters from '../components/customers/CustomerFilters';
import CustomerForm from '../components/customers/CustomerForm';
import CustomerDetails from '../components/customers/CustomerDetails';
import Modal from '../components/ui/Modal';
import { Customer } from '../types/customer';
import {
  handleCustomerExport,
  handleCustomerImport
} from '../utils/customerHelpers';
import { Plus, Download, Upload, CheckCircle } from 'lucide-react';
import { usePermissions } from '../hooks/usePermissions';
import { doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import {
  generateAndUploadDocument,
  getCompanyDetails
} from '../utils/documentGenerator';
import { CustomerDocument } from '../components/pdf/documents';
import { format } from 'date-fns'

const Customers: React.FC = () => {
  const { customers, loading, refetch } = useCustomers(); // ✅ has refetch
  const { user } = useAuth();
  const { can } = usePermissions();

  // 🔹 NEW: manager-only filter state
  const [showRegisteredOnly, setShowRegisteredOnly] = useState(false);

  const {
    searchQuery,
    setSearchQuery,
    filterExpired,
    setFilterExpired,
    filterSoonExpiring,
    setFilterSoonExpiring,
    ageRange,
    setAgeRange,
    filterLicenseType,
    setFilterLicenseType,
    filterOriginalRegion,
    setFilterOriginalRegion,
    filterStatus,
    approvalFilter,
    setApprovalFilter,
    setFilterStatus,
    filteredCustomers,
  } = useCustomerFilters(customers);

  const [showForm, setShowForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);
  const [approvingCustomer, setApprovingCustomer] = useState<Customer | null>(null);
  const [rejectingCustomer, setRejectingCustomer]   = useState<Customer | null>(null);

  // 🔹 NEW: what counts as “registered”
  // Replace your current isRegistered with this:
const isRegistered = (c: Customer) => {
  const boolTrue = (v: any) => v === true || v === 'true';

  return Boolean(
    boolTrue((c as any).registered) ||              // if you ever set this
    boolTrue((c as any).hasAccount) ||              // legacy flag
    boolTrue((c as any).accountCreated) ||          // ✅ what your table uses for the blue check
    (c as any).authUid ||                           // linked auth uid
    (c as any).accountStatus === 'active' ||        // active account status
    (c as any).registrationDate || (c as any).registeredAt // timestamps you might store
  );
};


  // 🔹 NEW: apply the extra filter (manager only)
  const displayCustomers = useMemo(() => {
    if (user?.role === 'manager' && showRegisteredOnly) {
      return filteredCustomers.filter(isRegistered);
    }
    return filteredCustomers;
  }, [filteredCustomers, showRegisteredOnly, user?.role]);

  const registeredCount = useMemo(
    () => filteredCustomers.filter(isRegistered).length,
    [filteredCustomers]
  );

  const handleDelete = async (c: Customer) => {
    try {
      await deleteDoc(doc(db, 'customers', c.id));
      toast.success('Member deleted successfully');
      setDeletingCustomer(null);
      await refetch();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete member');
    }
  };

  const handleGenerateDocument = async (c: Customer) => {
    try {
      const companyDetails = await getCompanyDetails();
      const url = await generateAndUploadDocument(
        CustomerDocument,
        c,
        'customers',
        c.id,
        'customers',
        companyDetails
      );
      toast.success('Document generated successfully');

      if (url) {
        window.open(url, '_blank');
      }

      await refetch();
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate document');
    }
  };

  const handleApprove = async (c: Customer) => {
    try {
      const updates = c.pendingUpdates!
      await updateDoc(doc(db, 'customers', c.id), {
        ...updates,
        pendingUpdates: {},
        pendingApproval: false,
      })
      toast.success('Member update approved')
      setApprovingCustomer(null)
      await refetch()
    } catch (err) {
      console.error(err)
      toast.error('Approval failed')
    }
  }

  const handleReject = async (c: Customer) => {
    try {
      await updateDoc(doc(db, 'customers', c.id), {
        pendingUpdates: {},
        pendingApproval: false,
      })
      toast.success('Member update rejected')
      setRejectingCustomer(null)
      await refetch()
    } catch (err) {
      console.error(err)
      toast.error('Rejection failed')
    }
  }

  const handleViewDocument = (url: string) => {
    window.open(url, '_blank');
  };

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await handleCustomerImport(file);
      toast.success('Import completed! Refresh to see new members');
    } catch (err) {
      console.error(err);
      toast.error('Import failed');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Members</h1>

        <div className="flex items-center gap-2">
          {/* 🔹 NEW: Manager-only registered toggle */}
          {user?.role === 'manager' && (
            <label className="inline-flex items-center gap-2 mr-2">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={showRegisteredOnly}
                onChange={(e) => setShowRegisteredOnly(e.target.checked)}
              />
              <span className="text-sm font-medium">Show registered only</span>
              {showRegisteredOnly && (
                <span className="ml-2 inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
                  <CheckCircle className="h-3 w-3" />
                  {registeredCount} registered
                </span>
              )}
            </label>
          )}

          {user?.role === 'manager' && (
            <button
              onClick={() => handleCustomerExport(customers)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <Download className="h-5 w-5 mr-2" />
              Export
            </button>
          )}

          {can('customers', 'create') && (
            <>
              <label className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer">
                <Upload className="h-5 w-5 mr-2" />
                Import
                <input
                  type="file"
                  accept=".xlsx"
                  className="hidden"
                  onChange={onImport}
                />
              </label>
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-600"
              >
                <Plus className="h-5 w-5 mr-2" />
                Add Member
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters (unchanged UI) */}
      <CustomerFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={filterStatus}
        onStatusChange={setFilterStatus}
        filterLicenseType={filterLicenseType}
        onLicenseTypeChange={setFilterLicenseType}
        filterOriginalRegion={filterOriginalRegion}
        onRegionChange={setFilterOriginalRegion}
        ageRange={ageRange || [0, 0]}
        onAgeRangeFilter={setAgeRange}
        filterExpired={filterExpired}
        onFilterExpired={setFilterExpired}
        filterSoonExpiring={filterSoonExpiring}
        approvalFilter={approvalFilter}
        onApprovalFilterChange={setApprovalFilter}
        onFilterSoonExpiring={setFilterSoonExpiring}
      />

      {/* Table */}
      <CustomerTable
        customers={displayCustomers}
        onView={setSelectedCustomer}
        onEdit={setEditingCustomer}
        onDelete={setDeletingCustomer}
        onGenerateDocument={handleGenerateDocument}
        onViewDocument={handleViewDocument}
        onApprove={setApprovingCustomer}
        onReject={setRejectingCustomer}
      />

      {/* Modals */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title="Add New Member"
        size="xl"
      >
        <CustomerForm onClose={() => setShowForm(false)} onSuccess={refetch} />
      </Modal>

      <Modal
        isOpen={!!editingCustomer}
        onClose={() => setEditingCustomer(null)}
        title="Edit Member"
        size="xl"
      >
        {editingCustomer && (
          <CustomerForm
            customer={editingCustomer}
            onClose={() => setEditingCustomer(null)}
            onSuccess={refetch}
          />
        )}
      </Modal>

      <Modal
        isOpen={!!selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
        title="Member Details"
        size="lg"
      >
        {selectedCustomer && <CustomerDetails customer={selectedCustomer} />}
      </Modal>

      <Modal
        isOpen={!!approvingCustomer}
        onClose={() => setApprovingCustomer(null)}
        title="Approve Member Update"
      >
        {approvingCustomer && (
          <div className="space-y-6">
            {'photoUrl' in approvingCustomer.pendingUpdates! && (
              <div className="flex items-center space-x-8">
                <div>
                  <p className="text-sm font-medium">Current Photo</p>
                  {approvingCustomer.photoUrl ? (
                    <img
                      src={approvingCustomer.photoUrl}
                      className="h-24 w-24 rounded-full object-cover border"
                    />
                  ) : (
                    <div className="h-24 w-24 rounded-full bg-gray-200 border" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">New Photo</p>
                  <img
                    src={approvingCustomer.pendingUpdates!.photoUrl as string}
                    className="h-24 w-24 rounded-full object-cover border"
                  />
                </div>
              </div>
            )}

            {'signature' in approvingCustomer.pendingUpdates! && (
              <div className="flex items-start space-x-8">
                <div>
                  <p className="text-sm font-medium">Current Signature</p>
                  {approvingCustomer.signature ? (
                    <img
                      src={approvingCustomer.signature}
                      alt="old signature"
                      className="border h-24 w-64 object-contain"
                    />
                  ) : (
                    <div className="h-24 w-64 border bg-gray-100" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">New Signature</p>
                  <img
                    src={approvingCustomer.pendingUpdates!.signature as string}
                    alt="new signature"
                    className="border h-24 w-64 object-contain"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-4">
              {Object.entries(approvingCustomer.pendingUpdates!)
                .filter(
                  ([field]) => field !== 'photoUrl' && field !== 'signature'
                )
                .map(([field, newVal]) => {
                  const oldVal = (approvingCustomer as any)[field]
                  let displayOld = oldVal
                  let displayNew = newVal

                  if ((oldVal && (oldVal as any).toDate) || field === 'dateOfBirth') {
                    const oldDate = (oldVal as any)?.toDate
                      ? (oldVal as any).toDate()
                      : new Date(oldVal as any)
                    displayOld = format(oldDate, 'dd/MM/yyyy')
                    const nv = (newVal as any)?.toDate
                      ? (newVal as any).toDate()
                      : newVal
                    displayNew = format(new Date(nv as any), 'dd/MM/yyyy')
                  }

                  return (
                    <div key={field} className="flex justify-between items-center">
                      <span className="capitalize text-gray-700">
                        {field.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                      <div className="text-right">
                        <p className="text-xs text-gray-500 line-through">
                          {String(displayOld)}
                        </p>
                        <p className="text-sm font-medium">
                          {String(displayNew)}
                        </p>
                      </div>
                    </div>
                  )
                })}
            </div>

            {approvingCustomer.pendingUpdates!.reason && (
              <div>
                <p className="text-sm font-medium">Reason for change</p>
                <p className="italic text-gray-600">
                  {approvingCustomer.pendingUpdates!.reason as string}
                </p>
              </div>
            )}

            <div className="mt-6 flex justify-end space-x-2">
              <button
                onClick={() => setApprovingCustomer(null)}
                className="px-4 py-2 border rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={() => handleApprove(approvingCustomer)}
                className="px-4 py-2 bg-green-600 text-white rounded-md"
              >
                Approve
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={!!rejectingCustomer}
        onClose={() => setRejectingCustomer(null)}
        title="Reject Member Update"
      >
        <p>Are you sure you want to reject this update?</p>
        <div className="mt-4 flex justify-end space-x-2">
          <button
            onClick={() => setRejectingCustomer(null)}
            className="px-4 py-2 border rounded"
          >
            Cancel
          </button>
          <button
            onClick={() => rejectingCustomer && handleReject(rejectingCustomer)}
            className="px-4 py-2 bg-red-600 text-white rounded"
          >
            Reject
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={!!deletingCustomer}
        onClose={() => setDeletingCustomer(null)}
        title="Delete Member"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            Are you sure you want to delete this member? This action cannot be undone.
          </p>
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setDeletingCustomer(null)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={() => deletingCustomer && handleDelete(deletingCustomer)}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700"
            >
              Delete Member
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Customers;
